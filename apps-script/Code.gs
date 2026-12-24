/**
 * NOCHE DE JUEGOS - Backend (Google Apps Script + Google Sheets)
 *
 * 1. Pega este archivo en Extensiones > Apps Script de tu hoja.
 * 2. Ejecuta setupSheet() una vez.
 * 3. Implementar > Nueva implementación > Aplicación web
 *    (Ejecutar como: Yo / Acceso: Cualquier persona).
 *
 * El estado en vivo se guarda en PropertiesService (fuente de verdad) y se copia a
 * CacheService, que es de donde leen los celulares al sincronizar. Así el sondeo
 * constante no consume la cuota diaria de lecturas de PropertiesService.
 */

// ───────────────────────── Configuración ─────────────────────────

const MIN_JUGADORES = 3;
const MAX_JUGADORES = 10;
const CARTAS_POR_MANO = 5;
const PALABRAS_POR_TURNO = 30;
const COOLDOWN_REACCION_MS = 2000;
const MARGEN_INICIO_MS = 1500;   // compensa lo que tarda la ronda en llegar a los celulares
const MARGEN_CIERRE_MS = 800;    // tolera respuestas enviadas en el último instante
const DURACION_MS = { impostor: 180000, mimica: 60000, trivia: 25000 };
const EMOJIS = ['😂', '🥁', '🦗', '👏'];
const MARCA_PARTIDA = 'PARTIDA_NUEVA';

const FASE_INICIAL = {
  mas: 'VOTING', impostor: 'ROLES', locas: 'PICKING', mimica: 'READY', trivia: 'ANSWERING'
};
const NOMBRE_JUEGO = {
  mas: 'Más probable', impostor: 'El Impostor', locas: 'Respuestas Locas',
  mimica: 'Mímica', trivia: 'Trivia'
};

/** Escrituras a Sheets que se ejecutan después de publicar el nuevo estado. */
let pendientes_ = [];

// ───────────────────────── Entradas HTTP ─────────────────────────

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'state') return json_(leerVista_(p.role, p.playerId));
    if (p.action === 'players') return json_(listaJugadores_());
    if (p.action === 'phrases') return json_({ ok: true, frases: leerFrases_() });
    return json_({ ok: true, app: 'Noche de Juegos', mensaje: 'El backend está funcionando.' });
  } catch (err) {
    return json_(error_(err));
  }
}

function doPost(e) {
  const llegada = Date.now(); // se toma antes de esperar el candado: decide quién fue más rápido
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.action === 'react') return json_(reaccionar_(b, llegada));
    const st = mutar_(function (estado) { return ejecutar_(estado, b, llegada); });
    return json_(b.role === 'host' ? vistaHost_(st) : vistaJugador_(st, b.playerId));
  } catch (err) {
    return json_(error_(err));
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Error con mensaje pensado para mostrarse en pantalla. */
function aviso_(mensaje) {
  const err = new Error(mensaje);
  err.visible = true;
  return err;
}

function error_(err) {
  if (err && err.ocupado) return { ok: false, retry: true, error: 'Servidor ocupado, reintentando.' };
  if (!err || !err.visible) console.error(err && err.stack ? err.stack : err);
  return { ok: false, error: err && err.message ? err.message : String(err) };
}

// ───────────────────────── Almacenamiento ─────────────────────────

function conCandado_(fn) {
  const candado = LockService.getScriptLock();
  if (!candado.tryLock(12000)) {
    const err = new Error('ocupado');
    err.ocupado = true;
    throw err;
  }
  try {
    return fn();
  } finally {
    candado.releaseLock();
  }
}

/** Lee desde PropertiesService. Llamar siempre con el candado tomado. */
function cargar_() {
  const props = PropertiesService.getScriptProperties().getProperties();
  const partes = Number(props.ST_N || 0);
  if (!partes) return estadoNuevo_();
  let texto = '';
  for (let i = 0; i < partes; i++) texto += props['ST_' + i] || '';
  try {
    return JSON.parse(texto);
  } catch (err) {
    console.error('Estado ilegible, se crea uno nuevo desde la hoja.');
    return estadoNuevo_();
  }
}

/** Guarda en trozos de 3000 caracteres: cada propiedad admite 9 KB como máximo. */
function guardar_(st) {
  st.v = Math.max((st.v || 0) + 1, Date.now());
  const texto = JSON.stringify(st);
  const datos = {};
  let n = 0;
  for (let i = 0; i < texto.length; i += 3000) datos['ST_' + n++] = texto.slice(i, i + 3000);
  datos.ST_N = String(n);
  PropertiesService.getScriptProperties().setProperties(datos);
  CacheService.getScriptCache().put('ST', texto, 21600);
}

function mutar_(fn) {
  return conCandado_(function () {
    pendientes_ = [];
    const st = cargar_();
    if (fn(st) !== false) {
      st.avisoHoja = false;
      guardar_(st);
      if (pendientes_.length) {
        try {
          pendientes_.forEach(function (tarea) { tarea(); });
          SpreadsheetApp.flush();
        } catch (err) {
          console.error(err && err.stack ? err.stack : err);
          st.avisoHoja = true;
          guardar_(st);
        }
      }
    }
    return st;
  });
}

/** Lectura rápida para el sondeo: caché primero y candado solo si hace falta. */
function leerEstado_() {
  const guardado = CacheService.getScriptCache().get('ST');
  let st = guardado ? JSON.parse(guardado) : null;
  if (!st) st = conCandado_(function () { const s = cargar_(); guardar_(s); return s; });
  if (vencido_(st)) {
    st = mutar_(function (s) {
      if (!vencido_(s)) return false;
      avanzar_(s, 'tiempo');
    });
  }
  return st;
}

function vencido_(st) {
  return !!(st.r && st.r.endsAt && Date.now() > st.r.endsAt + MARGEN_CIERRE_MS);
}

function estadoNuevo_() {
  return {
    v: 0, game: null, phase: 'LOBBY', rid: 0, ronda: 0,
    players: leerJugadores_(), joined: [], paused: [], ultimoActor: null, r: null, podio: null
  };
}

// ───────────────────────── Vistas (qué ve cada quien) ─────────────────────────

function leerVista_(role, playerId) {
  if (role === 'host') return vistaHost_(leerEstado_());
  if (role === 'player') {
    if (!playerId) throw aviso_('Falta indicar el jugador.');
    CacheService.getScriptCache().put('VISTO_' + playerId, '1', 25);
    return vistaJugador_(leerEstado_(), playerId);
  }
  throw aviso_('Rol no válido.');
}

function vistaHost_(st) {
  const cache = CacheService.getScriptCache();
  const claves = st.players.map(function (p) { return 'VISTO_' + p.id; });
  const vistos = cache.getAll(claves.concat('REAC'));
  const r = st.r;
  let pub = null;

  if (r) {
    pub = {
      jugadores: r.jugadores, respondieron: respondieron_(st), esperados: esperados_(st),
      endsAt: r.endsAt || null, total: r.total || null
    };
    const fin = st.phase === 'REVEAL';
    if (st.game === 'mas') pub.pregunta = r.pregunta;
    if (st.game === 'impostor') pub.categoria = r.categoria;
    if (st.game === 'locas') {
      pub.pregunta = r.pregunta;
      if (st.phase === 'VOTING') pub.respuestas = r.subs.map(function (s) { return s.texto; });
    }
    if (st.game === 'mimica') {
      pub.actor = r.actor;
      pub.aciertos = r.aciertos.length;
    }
    if (st.game === 'trivia') {
      pub.categoria = r.categoria;
      pub.pregunta = r.pregunta;
      pub.opciones = r.opciones;
    }
    if (fin) pub.res = r.res;
  }

  return {
    ok: true, now: Date.now(), v: st.v, game: st.game, phase: st.phase, rid: st.rid, ronda: st.ronda,
    players: st.players.map(function (p) {
      return {
        id: p.id, nombre: p.nombre, avatar: p.avatar, audio: p.audio, puntos: p.puntos,
        joined: st.joined.indexOf(p.id) >= 0, paused: st.paused.indexOf(p.id) >= 0,
        online: !!vistos['VISTO_' + p.id]
      };
    }),
    r: pub, podio: st.phase === 'PODIUM' ? st.podio : null,
    reacciones: vistos.REAC ? JSON.parse(vistos.REAC) : [],
    avisoHoja: !!st.avisoHoja
  };
}

function vistaJugador_(st, id) {
  const base = {
    ok: true, now: Date.now(), v: st.v, game: st.game, phase: st.phase, rid: st.rid,
    players: st.players.map(function (p) {
      return { id: p.id, nombre: p.nombre, avatar: p.avatar, puntos: p.puntos };
    }),
    yo: {
      existe: st.players.some(function (p) { return p.id === id; }),
      joined: st.joined.indexOf(id) >= 0, paused: st.paused.indexOf(id) >= 0,
      enRonda: !!st.r && st.r.jugadores.indexOf(id) >= 0
    },
    r: null
  };
  const r = st.r;
  if (!r || !base.yo.enRonda) return base;

  const pub = { jugadores: r.jugadores, endsAt: r.endsAt || null, total: r.total || null };
  const fin = st.phase === 'REVEAL';
  pub.faltan = esperados_(st).length - respondieron_(st).filter(function (x) {
    return esperados_(st).indexOf(x) >= 0;
  }).length;

  if (st.game === 'mas') {
    pub.pregunta = r.pregunta;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'impostor') {
    pub.categoria = r.categoria;
    pub.esImpostor = r.impostor === id;
    pub.palabra = r.impostor === id ? null : r.palabra;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'locas') {
    pub.pregunta = r.pregunta;
    if (st.phase === 'PICKING') {
      pub.cartas = r.manos[id];
      pub.miCarta = valor_(r.elegidas, id);
    } else if (st.phase === 'VOTING') {
      pub.respuestas = r.subs.map(function (s) { return { texto: s.texto, mia: s.id === id }; });
      pub.miVoto = valor_(r.votos, id);
    }
  }
  if (st.game === 'mimica') {
    pub.actor = r.actor;
    pub.soyActor = r.actor === id;
    pub.aciertos = r.aciertos.length;
    if (pub.soyActor && st.phase === 'ACTING') {
      // Se adelantan las siguientes palabras para que el cambio sea instantáneo en el celular.
      pub.idx = r.idx;
      pub.palabras = [0, 1, 2, 3].map(function (n) {
        const w = r.palabras[(r.idx + n) % r.palabras.length];
        return { categoria: w.categoria, palabra: w.palabra };
      });
    }
  }
  if (st.game === 'trivia') {
    pub.categoria = r.categoria;
    pub.pregunta = r.pregunta;
    pub.opciones = r.opciones;
    pub.miVoto = valor_(r.votos, id);
  }
  if (fin) {
    pub.gane = r.res.puntos[id] || 0;
    if (st.game === 'trivia') pub.correcta = r.res.correcta;
    if (st.game === 'impostor') pub.atrapado = r.res.atrapado;
  }
  base.r = pub;
  return base;
}

function valor_(mapa, id) {
  return mapa && mapa[id] !== undefined ? mapa[id] : null;
}

function listaJugadores_() {
  // En el lobby se relee la hoja, para que un jugador recién agregado aparezca enseguida.
  let st = leerEstado_();
  if (st.phase === 'LOBBY') st = mutar_(function (s) { recargarJugadores_(s); });
  return {
    ok: true,
    players: st.players.map(function (p) {
      return { id: p.id, nombre: p.nombre, avatar: p.avatar, ocupado: st.joined.indexOf(p.id) >= 0 };
    })
  };
}

// ───────────────────────── Acciones ─────────────────────────

/** Aplica una acción. Devolver false significa "sin cambios". */
function ejecutar_(st, b, llegada) {
  return b.role === 'host' ? accionHost_(st, b) : accionJugador_(st, b, llegada);
}

function accionHost_(st, b) {
  // Si la pantalla actuó sobre una fase que ya cambió (doble toque), no se avanza dos veces.
  const vigente = b.rid === st.rid && b.phase === st.phase;
  switch (b.action) {
    case 'start':
      if (!vigente) return false;
      if (!FASE_INICIAL[b.game]) throw aviso_('Ese juego no existe.');
      recargarJugadores_(st);
      st.game = b.game;
      iniciarRonda_(st);
      return;
    case 'next':
      if (!vigente || st.phase !== 'REVEAL') return false;
      iniciarRonda_(st);
      return;
    case 'advance':
      if (!vigente || !st.r || st.phase === 'REVEAL') return false;
      avanzar_(st, 'manual');
      return;
    case 'setActor':
      if (!vigente || st.phase !== 'READY' || st.r.jugadores.indexOf(b.actor) < 0) return false;
      st.r.actor = b.actor;
      return;
    case 'toggle': {
      const i = st.paused.indexOf(b.target);
      if (i >= 0) st.paused.splice(i, 1);
      else st.paused.push(b.target);
      revisarAvance_(st);
      return;
    }
    case 'menu':
      st.game = null; st.phase = 'LOBBY'; st.r = null; st.podio = null; st.rid++;
      recargarJugadores_(st);
      return;
    case 'podium':
      st.game = null; st.phase = 'PODIUM'; st.r = null; st.rid++;
      st.podio = { titulos: calcularTitulos_(st) };
      return;
    case 'reset':
      recargarJugadores_(st);
      st.players.forEach(function (p) { p.puntos = 0; });
      st.game = null; st.phase = 'LOBBY'; st.r = null; st.podio = null;
      st.ronda = 0; st.rid++; st.ultimoActor = null; st.paused = [];
      st.joined = []; // los celulares que sigan abiertos se vuelven a unir solos
      pendientes_.push(function () {
        escribirPuntos_(st.players);
        hoja_('Historial').appendRow([new Date(), MARCA_PARTIDA, '', '']);
      });
      return;
    default:
      throw aviso_('Acción no válida.');
  }
}

function accionJugador_(st, b, llegada) {
  const id = b.playerId;
  if (!st.players.some(function (p) { return p.id === id; })) {
    throw aviso_('Ese jugador ya no está en la lista.');
  }
  if (b.action === 'join') {
    if (st.joined.indexOf(id) >= 0) return false;
    st.joined.push(id);
    return;
  }
  const r = st.r;
  if (!r || b.rid !== st.rid || b.phase !== st.phase || r.jugadores.indexOf(id) < 0) return false;

  if (b.action === 'ready') {
    if (st.phase !== 'READY' || r.actor !== id) return false;
    avanzar_(st, 'listo');
    return;
  }
  if (b.action === 'word') {
    // El índice evita contar dos veces la misma palabra si el envío se repite.
    if (st.phase !== 'ACTING' || r.actor !== id || b.idx !== r.idx) return false;
    if (llegada > r.endsAt + MARGEN_CIERRE_MS) return false;
    if (b.ok) r.aciertos.push(r.palabras[r.idx % r.palabras.length].palabra);
    r.idx++;
    return;
  }
  if (b.action !== 'answer') throw aviso_('Acción no válida.');

  const v = b.value;
  if (st.game === 'impostor' && st.phase === 'ROLES') {
    if (r.vistos.indexOf(id) >= 0) return false;
    r.vistos.push(id);
    return;
  }
  if (st.game === 'locas' && st.phase === 'PICKING') {
    if (r.elegidas[id] !== undefined || !r.manos[id] || r.manos[id][v] === undefined) return false;
    r.elegidas[id] = Number(v);
    revisarAvance_(st);
    return;
  }
  if (st.phase !== 'VOTING' && st.phase !== 'ANSWERING') return false;
  if (r.votos[id] !== undefined) return false;
  if (st.game === 'mas' && r.jugadores.indexOf(v) < 0) return false;
  if (st.game === 'impostor' && (r.jugadores.indexOf(v) < 0 || v === id)) return false;
  if (st.game === 'locas' && (!r.subs[v] || r.subs[v].id === id)) return false;
  if (st.game === 'trivia' && ['A', 'B', 'C', 'D'].indexOf(v) < 0) return false;
  r.votos[id] = v;
  r.ts[id] = llegada;
  revisarAvance_(st);
}

function reaccionar_(b, ahora) {
  if (EMOJIS.indexOf(b.emoji) < 0) throw aviso_('Reacción no válida.');
  return conCandado_(function () {
    const props = PropertiesService.getScriptProperties();
    const todas = JSON.parse(props.getProperty('REAC') || '[]');
    const lista = todas.filter(function (x) { return ahora - x.t < 10000; });
    const reciente = lista.some(function (x) {
      return x.p === b.playerId && ahora - x.t < COOLDOWN_REACCION_MS;
    });
    if (reciente) return { ok: true, espera: true };
    lista.push({ k: Utilities.getUuid().slice(0, 8), p: String(b.playerId).slice(0, 20), e: b.emoji, t: ahora });
    const texto = JSON.stringify(lista.slice(-25));
    props.setProperty('REAC', texto);
    CacheService.getScriptCache().put('REAC', texto, 60);
    return { ok: true };
  });
}

// ───────────────────────── Motor de rondas ─────────────────────────

function iniciarRonda_(st) {
  const jugadores = st.players.map(function (p) { return p.id; }).filter(function (id) {
    return st.joined.indexOf(id) >= 0 && st.paused.indexOf(id) < 0;
  });
  if (jugadores.length < MIN_JUGADORES) {
    throw aviso_('Hacen falta al menos ' + MIN_JUGADORES + ' jugadores conectados. Ahora hay ' + jugadores.length + '.');
  }
  const r = { jugadores: jugadores, votos: {}, ts: {} };

  if (st.game === 'mas') {
    r.pregunta = tomar_('MasProbable', 1, true)[0].pregunta;
  } else if (st.game === 'impostor') {
    const f = tomar_('Impostor', 1, true)[0];
    r.categoria = f.categoria;
    r.palabra = f.palabra;
    r.impostor = azar_(jugadores);
    r.vistos = [];
    reloj_(r, DURACION_MS.impostor);
  } else if (st.game === 'locas') {
    r.pregunta = tomar_('RespuestasLocas_Preguntas', 1, true)[0].pregunta;
    r.manos = repartir_(jugadores);
    r.elegidas = {};
  } else if (st.game === 'mimica') {
    r.actor = siguienteActor_(st, jugadores);
    r.aciertos = [];
    r.idx = 0;
  } else if (st.game === 'trivia') {
    const f = tomar_('Trivia', 1, true)[0];
    r.categoria = f.categoria;
    r.pregunta = f.pregunta;
    r.opciones = { A: f.opcion_a, B: f.opcion_b, C: f.opcion_c, D: f.opcion_d };
    r.correcta = f.correcta.trim().toUpperCase().charAt(0);
    reloj_(r, DURACION_MS.trivia);
  }
  st.r = r;
  st.podio = null;
  st.phase = FASE_INICIAL[st.game];
  st.rid++;
  st.ronda++;
}

function reloj_(r, ms) {
  r.total = ms;
  r.endsAt = Date.now() + ms + MARGEN_INICIO_MS;
}

/** Quiénes deben responder en la fase actual (sin contar a los jugadores en pausa). */
function esperados_(st) {
  const r = st.r;
  if (!r || st.phase === 'REVEAL') return [];
  if (st.game === 'mimica') return st.phase === 'READY' ? [r.actor] : [];
  return r.jugadores.filter(function (id) {
    if (st.paused.indexOf(id) >= 0) return false;
    if (st.game === 'locas' && st.phase === 'VOTING') {
      return r.subs.some(function (s) { return s.id !== id; });
    }
    return true;
  });
}

function respondieron_(st) {
  const r = st.r;
  if (!r || st.phase === 'REVEAL') return [];
  if (st.phase === 'ROLES') return r.vistos;
  if (st.phase === 'PICKING') return Object.keys(r.elegidas);
  return Object.keys(r.votos);
}

function revisarAvance_(st) {
  if (['VOTING', 'PICKING', 'ANSWERING'].indexOf(st.phase) < 0) return;
  const ya = respondieron_(st);
  const faltan = esperados_(st).filter(function (id) { return ya.indexOf(id) < 0; });
  if (!faltan.length && ya.length) avanzar_(st, 'todos');
}

function avanzar_(st, motivo) {
  const r = st.r;
  if (!r) return;
  if (st.phase === 'ROLES') {
    r.endsAt = null; r.total = null;
    st.phase = 'VOTING';
  } else if (st.phase === 'PICKING') {
    r.subs = mezclar_(Object.keys(r.elegidas).map(function (id) {
      return { id: id, texto: r.manos[id][r.elegidas[id]] };
    }));
    r.manos = {};
    if (r.subs.length < 2) cerrarRonda_(st, motivo);
    else st.phase = 'VOTING';
  } else if (st.phase === 'READY') {
    r.palabras = tomar_('Mimica', PALABRAS_POR_TURNO, false);
    st.ultimoActor = r.actor;
    reloj_(r, DURACION_MS.mimica);
    st.phase = 'ACTING';
  } else if (st.phase !== 'REVEAL') {
    cerrarRonda_(st, motivo);
  }
}

function cerrarRonda_(st, motivo) {
  const r = st.r;
  const puntos = {};
  const stats = {};
  const sumar = function (id, n) { puntos[id] = (puntos[id] || 0) + n; };
  const res = { motivo: motivo };
  let resumen = r.pregunta || '';

  if (st.game === 'mas') {
    res.conteo = contar_(r.votos, r.jugadores);
    res.top = maximos_(res.conteo);
    Object.keys(r.votos).forEach(function (id) {
      if (res.top.indexOf(r.votos[id]) >= 0) sumar(id, 100);
    });
    stats.senalado = res.conteo;
  }

  if (st.game === 'impostor') {
    res.conteo = contar_(r.votos, r.jugadores);
    res.top = maximos_(res.conteo);
    res.impostor = r.impostor;
    res.palabra = r.palabra;
    res.expulsado = res.top.length === 1 ? res.top[0] : null;
    res.anulada = !res.top.length; // nadie votó: no hay nada que premiar
    res.atrapado = res.expulsado === r.impostor;
    if (res.atrapado) {
      r.jugadores.forEach(function (id) { if (id !== r.impostor) sumar(id, 100); });
    } else if (!res.anulada) {
      sumar(r.impostor, 250);
      stats.engano = {};
      stats.engano[r.impostor] = 1;
    }
    stats.senalado = res.conteo;
    stats.detective = {};
    Object.keys(r.votos).forEach(function (id) {
      if (r.votos[id] === r.impostor) stats.detective[id] = 1;
    });
    resumen = r.palabra;
  }

  if (st.game === 'locas') {
    const subs = r.subs || [];
    stats.comico = {};
    res.respuestas = subs.map(function (s, i) {
      const votos = Object.keys(r.votos).filter(function (id) { return Number(r.votos[id]) === i; }).length;
      if (votos) { sumar(s.id, votos * 100); stats.comico[s.id] = votos; }
      return { id: s.id, texto: s.texto, votos: votos };
    }).sort(function (a, b) { return b.votos - a.votos; });
  }

  if (st.game === 'mimica') {
    res.actor = r.actor;
    res.palabras = r.aciertos;
    if (r.aciertos.length) sumar(r.actor, r.aciertos.length * 100);
    stats.actor = {};
    stats.actor[r.actor] = r.aciertos.length;
    if (r.palabras) {
      const usadas = r.palabras.slice(0, r.idx + 1);
      pendientes_.push(function () { marcarUsadas_('Mimica', usadas); });
    }
    resumen = r.aciertos.join(', ');
  }

  if (st.game === 'trivia') {
    res.correcta = r.correcta;
    res.votos = r.votos;
    res.acertaron = Object.keys(r.votos)
      .filter(function (id) { return r.votos[id] === r.correcta; })
      .sort(function (a, b) { return r.ts[a] - r.ts[b]; });
    res.rapido = res.acertaron[0] || null;
    stats.cerebro = {};
    res.acertaron.forEach(function (id) { sumar(id, 100); stats.cerebro[id] = 1; });
    if (res.rapido) sumar(res.rapido, 50);
  }

  const liderAntes = lider_(st.players);
  st.players.forEach(function (p) { p.puntos += puntos[p.id] || 0; });
  const liderAhora = lider_(st.players);
  res.puntos = puntos;
  res.ganadores = maximos_(puntos);
  res.cambioLider = !!(liderAntes && liderAhora && liderAntes !== liderAhora);
  res.lider = liderAhora;

  r.res = res;
  r.endsAt = null;
  st.phase = 'REVEAL';

  const fila = [
    new Date(), NOMBRE_JUEGO[st.game], res.ganadores.join(','),
    JSON.stringify({ ronda: st.ronda, tema: resumen, puntos: puntos, stats: stats })
  ];
  const copia = st.players;
  pendientes_.push(function () {
    escribirPuntos_(copia);
    hoja_('Historial').appendRow(fila);
  });
}

function contar_(votos, ids) {
  const c = {};
  ids.forEach(function (id) { c[id] = 0; });
  Object.keys(votos).forEach(function (k) { c[votos[k]] = (c[votos[k]] || 0) + 1; });
  return c;
}

/** Claves con el valor más alto (varias si hay empate, ninguna si todo es cero). */
function maximos_(mapa) {
  const claves = Object.keys(mapa);
  const max = claves.reduce(function (m, k) { return Math.max(m, mapa[k]); }, 0);
  return max > 0 ? claves.filter(function (k) { return mapa[k] === max; }) : [];
}

function lider_(players) {
  const mapa = {};
  players.forEach(function (p) { mapa[p.id] = p.puntos; });
  const top = maximos_(mapa);
  return top.length === 1 ? top[0] : null;
}

function siguienteActor_(st, jugadores) {
  const orden = st.players.map(function (p) { return p.id; });
  const desde = orden.indexOf(st.ultimoActor);
  for (let n = 1; n <= orden.length; n++) {
    const id = orden[(desde + n) % orden.length];
    if (jugadores.indexOf(id) >= 0) return id;
  }
  return jugadores[0];
}

function repartir_(jugadores) {
  const cartas = tabla_('RespuestasLocas_Cartas').filas
    .map(function (f) { return f.respuesta; })
    .filter(function (t, i, todas) { return t && todas.indexOf(t) === i; });
  if (cartas.length < CARTAS_POR_MANO) {
    throw aviso_('La pestaña RespuestasLocas_Cartas necesita al menos ' + CARTAS_POR_MANO + ' cartas distintas.');
  }
  let mazo = mezclar_(cartas);
  const manos = {};
  jugadores.forEach(function (id) {
    // Si el mazo se agota se vuelve a barajar; nunca se repite carta dentro de una mano.
    if (mazo.length < CARTAS_POR_MANO) mazo = mezclar_(cartas);
    manos[id] = mazo.splice(0, CARTAS_POR_MANO);
  });
  return manos;
}

function calcularTitulos_(st) {
  const h = hoja_('Historial');
  const ultima = h.getLastRow();
  if (ultima < 2) return [];
  const desde = Math.max(2, ultima - 499);
  const filas = h.getRange(desde, 1, ultima - desde + 1, 4).getValues();
  const totales = {};
  for (let i = filas.length - 1; i >= 0; i--) {
    if (filas[i][1] === MARCA_PARTIDA) break;
    let stats = {};
    try { stats = JSON.parse(filas[i][3]).stats || {}; } catch (err) { continue; }
    Object.keys(stats).forEach(function (t) {
      totales[t] = totales[t] || {};
      Object.keys(stats[t]).forEach(function (id) {
        totales[t][id] = (totales[t][id] || 0) + stats[t][id];
      });
    });
  }
  const veces = function (n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); };
  const defs = [
    ['senalado', 'El Más Señalado', function (n) { return veces(n, 'dedo apuntándole', 'dedos apuntándole'); }],
    ['engano', 'Maestro del Engaño', function (n) { return veces(n, 'mentira impecable', 'mentiras impecables'); }],
    ['cerebro', 'Cerebro de la Mesa', function (n) { return veces(n, 'respuesta correcta', 'respuestas correctas'); }],
    ['actor', 'Actor Estrella', function (n) { return veces(n, 'palabra a puras señas', 'palabras a puras señas'); }],
    ['comico', 'Comedia Involuntaria', function (n) { return veces(n, 'voto de risa', 'votos de risa'); }],
    ['detective', 'Olfato de Detective', function (n) { return veces(n, 'impostor detectado', 'impostores detectados'); }]
  ];
  const vigentes = st.players.map(function (p) { return p.id; });
  return defs.map(function (d) {
    const mapa = {};
    Object.keys(totales[d[0]] || {}).forEach(function (id) {
      if (vigentes.indexOf(id) >= 0) mapa[id] = totales[d[0]][id];
    });
    const ids = maximos_(mapa);
    return ids.length ? { titulo: d[1], ids: ids, detalle: d[2](mapa[ids[0]]) } : null;
  }).filter(function (t) { return t; });
}

// ───────────────────────── Google Sheets ─────────────────────────

function hoja_(nombre) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  if (!libro) throw aviso_('El script no está vinculado a una hoja. Créalo desde Extensiones > Apps Script.');
  const h = libro.getSheetByName(nombre);
  if (!h) throw aviso_('Falta la pestaña "' + nombre + '". Ejecuta setupSheet() en Apps Script.');
  return h;
}

/** Lee una pestaña como objetos según sus encabezados; _fila es el número de fila real. */
function tabla_(nombre) {
  const datos = hoja_(nombre).getDataRange().getValues();
  const cab = datos.shift().map(function (c) { return String(c).trim(); });
  const filas = datos.map(function (d, i) {
    const f = { _fila: i + 2 };
    cab.forEach(function (c, j) {
      f[c] = c === 'usada' ? /^(true|verdadero)$/i.test(String(d[j])) : String(d[j]).trim();
    });
    return f;
  }).filter(function (f) { return f[cab[1]]; }); // sin contenido en la 2.ª columna = fila vacía
  return { cab: cab, filas: filas };
}

/** Elige filas no usadas al azar. Si no alcanzan, reinicia la columna "usada". */
function tomar_(nombre, cantidad, marcar) {
  const filas = tabla_(nombre).filas;
  if (!filas.length) throw aviso_('La pestaña "' + nombre + '" está vacía. Agrega contenido.');
  let elegidas = mezclar_(filas.filter(function (f) { return !f.usada; })).slice(0, cantidad);
  if (elegidas.length < Math.min(cantidad, filas.length)) {
    const ya = elegidas.map(function (f) { return f._fila; });
    const resto = mezclar_(filas.filter(function (f) { return ya.indexOf(f._fila) < 0; }));
    elegidas = elegidas.concat(resto.slice(0, cantidad - elegidas.length));
    reiniciarUsadas_(nombre);
  }
  if (marcar) marcarUsadas_(nombre, elegidas);
  return elegidas;
}

function columnaUsada_(h) {
  return h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].indexOf('usada') + 1;
}

function reiniciarUsadas_(nombre) {
  const h = hoja_(nombre);
  const col = columnaUsada_(h);
  if (col && h.getLastRow() > 1) h.getRange(2, col, h.getLastRow() - 1, 1).setValue(false);
}

function marcarUsadas_(nombre, filas) {
  const h = hoja_(nombre);
  const col = columnaUsada_(h);
  if (col) filas.forEach(function (f) { h.getRange(f._fila, col).setValue(true); });
}

function leerJugadores_() {
  return tabla_('Jugadores').filas.filter(function (f) { return f.id; }).slice(0, MAX_JUGADORES)
    .map(function (f) {
      return {
        id: f.id, nombre: f.nombre, avatar: f.avatar || '🙂',
        audio: f.audio_nombre || '', puntos: Number(f.puntos) || 0
      };
    });
}

function recargarJugadores_(st) {
  st.players = leerJugadores_();
  const ids = st.players.map(function (p) { return p.id; });
  st.joined = st.joined.filter(function (id) { return ids.indexOf(id) >= 0; });
  st.paused = st.paused.filter(function (id) { return ids.indexOf(id) >= 0; });
}

function escribirPuntos_(players) {
  const h = hoja_('Jugadores');
  const t = tabla_('Jugadores');
  const col = t.cab.indexOf('puntos') + 1;
  t.filas.forEach(function (f) {
    const p = players.filter(function (x) { return x.id === f.id; })[0];
    if (p) h.getRange(f._fila, col).setValue(p.puntos);
  });
}

function leerFrases_() {
  const out = {};
  tabla_('Frases_Host').filas.forEach(function (f) {
    (out[f.evento] = out[f.evento] || []).push(f.texto);
  });
  return out;
}

function mezclar_(lista) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function azar_(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

// ───────────────────────── Instalación ─────────────────────────

/** Crea las 9 pestañas con datos de ejemplo. No toca las que ya existen. */
function setupSheet() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const defs = datosIniciales_();
  const creadas = [];
  Object.keys(defs).forEach(function (nombre) {
    if (libro.getSheetByName(nombre)) return;
    const cab = defs[nombre].cab;
    const filas = defs[nombre].filas;
    const h = libro.insertSheet(nombre, libro.getNumSheets());
    h.getRange(1, 1, 1, cab.length).setValues([cab])
      .setFontWeight('bold').setFontColor('#ffffff').setBackground('#1b2550');
    h.setFrozenRows(1);
    if (filas.length) {
      cab.forEach(function (c, j) {
        // Texto plano: evita que "1/2" se convierta en fecha.
        if (c !== 'usada' && c !== 'puntos') h.getRange(2, j + 1, filas.length, 1).setNumberFormat('@');
      });
      h.getRange(2, 1, filas.length, cab.length).setValues(filas);
      const col = cab.indexOf('usada');
      if (col >= 0) h.getRange(2, col + 1, filas.length, 1).insertCheckboxes();
    }
    cab.forEach(function (c, j) { h.setColumnWidth(j + 1, defs[nombre].anchos[j]); });
    creadas.push(nombre);
  });
  limpiarEstado();
  console.log(creadas.length ? 'Pestañas creadas: ' + creadas.join(', ') : 'Todas las pestañas ya existían.');
}

/** Borra solo la partida en vivo (no la hoja). Útil si algo quedara atorado. */
function limpiarEstado() {
  conCandado_(function () {
    const props = PropertiesService.getScriptProperties();
    Object.keys(props.getProperties()).forEach(function (k) {
      if (k === 'REAC' || /^ST_/.test(k)) props.deleteProperty(k);
    });
    CacheService.getScriptCache().removeAll(['ST', 'REAC']);
  });
}

function datosIniciales_() {
  const conId = function (prefijo, filas) {
    return filas.map(function (f, i) { return [prefijo + (i + 1)].concat(f, false); });
  };
  return {
    Jugadores: {
      cab: ['id', 'nombre', 'avatar', 'audio_nombre', 'puntos'], anchos: [60, 160, 80, 160, 80],
      filas: [
        ['p1', 'Jugador 1', '🦊', 'nombre_p1.mp3', 0],
        ['p2', 'Jugador 2', '🐙', 'nombre_p2.mp3', 0],
        ['p3', 'Jugador 3', '🦉', 'nombre_p3.mp3', 0],
        ['p4', 'Jugador 4', '🐸', 'nombre_p4.mp3', 0]
      ]
    },
    MasProbable: {
      cab: ['id', 'pregunta', 'usada'], anchos: [60, 620, 80],
      filas: conId('m', [
        'llegue tarde a su propia boda y culpe al tráfico',
        'diga "ya voy saliendo" mientras sigue en la cama',
        'se haga pasar por experto en un tema que buscó hace cinco minutos',
        'sobreviva a un apocalipsis solo por pura suerte',
        'termine siendo famoso por un video vergonzoso',
        'conteste un mensaje tres semanas después como si nada',
        'gaste todo su sueldo en algo que usará una sola vez',
        'se pierda usando el GPS',
        'adopte a un animal callejero sin consultarle a nadie',
        'llore con un comercial de televisión',
        'arruine una sorpresa por no saber guardar secretos',
        'discuta con un asistente virtual y pierda',
        'renuncie a su trabajo para abrir una cafetería',
        'se quede dormido en el cine después de elegir la película',
        'lea el chat de grupo completo y no conteste nada',
        'invente una excusa tan buena que todos se la crean',
        'pida "solo una probada" y se acabe tu plato',
        'mande un audio de siete minutos para decir que sí',
        'se una a una secta porque daban comida gratis',
        'vuelva con su ex y lo anuncie como una gran noticia'
      ].map(function (x) { return [x]; }))
    },
    Impostor: {
      cab: ['id', 'categoria', 'palabra', 'usada'], anchos: [60, 200, 240, 80],
      filas: conId('i', [
        ['Lugares', 'Aeropuerto'], ['Lugares', 'Gimnasio'], ['Lugares', 'Sala de espera'],
        ['Lugares', 'Karaoke'], ['Comida', 'Sushi'], ['Comida', 'Aguacate'],
        ['Comida', 'Pizza con piña'], ['Objetos', 'Paraguas'], ['Objetos', 'Control remoto'],
        ['Objetos', 'Maleta'], ['Objetos', 'Espejo'], ['Animales', 'Pingüino'],
        ['Animales', 'Mapache'], ['Animales', 'Pulpo'], ['Profesiones', 'Dentista'],
        ['Profesiones', 'Piloto'], ['Profesiones', 'Detective'], ['Situaciones', 'Primera cita'],
        ['Situaciones', 'Mudanza'], ['Situaciones', 'Entrevista de trabajo']
      ])
    },
    RespuestasLocas_Preguntas: {
      cab: ['id', 'pregunta', 'usada'], anchos: [60, 620, 80],
      filas: conId('q', [
        'Me despidieron el primer día por culpa de una sola cosa: ____.',
        'El secreto de un matrimonio feliz es ____.',
        'Abrí el refrigerador a las tres de la mañana y encontré ____.',
        'Mi terapeuta renunció cuando le mencioné ____.',
        'El nuevo deporte olímpico consiste en esquivar ____.',
        'Lo que nadie se atreve a decir en las reuniones familiares: ____.',
        'La aerolínea perdió mi maleta y a cambio me entregó ____.',
        'En mi testamento les dejo ____.',
        'La clave de mi éxito fue combinar disciplina con ____.',
        'El plan era perfecto hasta que apareció en escena ____.',
        'Mi perfil de citas solo dice: "Busco ____".',
        'El museo cerró su sala principal para exhibir ____.',
        'Los científicos por fin lograron explicar ____.',
        'Mi vecino toca la puerta a medianoche para pedirme ____.',
        'La película ganó el Óscar gracias a su escena con ____.',
        'Para calmar los nervios, imagino ____.',
        'El menú degustación cierra con ____.',
        'Lo primero que rescataría de un incendio es ____.',
        'El profeta lo advirtió: el fin llegará con ____.',
        'Hoy en las noticias: la policía decomisó ____.'
      ].map(function (x) { return [x]; }))
    },
    RespuestasLocas_Cartas: {
      cab: ['id', 'respuesta'], anchos: [60, 520],
      filas: [
        'un audio de once minutos sin ningún punto', 'la suegra con acceso a internet',
        'una deuda emocional a doce meses sin intereses', 'tres mapaches con un plan de negocios',
        'el ex que "solo quería saludar"', 'un taller de liderazgo en domingo',
        'media pizza fría y ninguna explicación', 'un silencio incómodo en el elevador',
        'mi dignidad, usada pero en buen estado', 'un tío hablando de criptomonedas',
        'una silla llena de ropa ni limpia ni sucia', 'el grupo de WhatsApp de los vecinos',
        'un curso de respiración que me dejó sin aire', 'la contraseña del wifi escrita en latín',
        'un gato que claramente me juzga', 'una reunión que pudo ser un correo',
        'el último trozo de pastel, con nombre ajeno', 'una planta de plástico que igual se murió',
        'un karaoke sin control de volumen', 'cuarenta y siete pestañas abiertas',
        'una disculpa redactada por un abogado', 'la foto del pasaporte ampliada a tamaño real',
        'un abrazo que duró demasiado', 'dos horas buscando los lentes que traía puestos',
        'un influencer sin señal', 'la dieta que empieza el lunes',
        'un mariachi en el momento equivocado', 'una hoja de cálculo con mis arrepentimientos',
        'el perro del vecino con abogado propio', 'un cupón vencido y mucha actitud',
        'una galleta de la fortuna pasivo-agresiva', 'mi yo de hace diez años pidiendo explicaciones',
        'un GPS con problemas de confianza', 'el discurso de un padrino con seis copas encima',
        'una llamada de número desconocido', 'un sombrero ridículo usado con total seguridad',
        'cero ahorros y un dron', 'la risa nerviosa de un cirujano',
        'un pato sorprendentemente bien vestido', 'un correo enviado a "todos" por error',
        'una siesta de cuatro horas en horario laboral', 'el historial de búsqueda de un amigo cercano',
        'un tatuaje con falta de ortografía', 'una bolsa llena de otras bolsas',
        'un fantasma que paga renta', 'el manual que nadie leyó',
        'un consejo no solicitado', 'una coreografía ensayada en secreto',
        'cinco kilos de aguacate y un notario', 'un robot aspirador con ansiedad',
        'la cuenta dividida entre los que no pidieron nada', 'un "tenemos que hablar" sin contexto',
        'un doctorado en procrastinación', 'el calcetín que nunca regresó',
        'una cabra con diploma', 'un domingo entero viendo reseñas de licuadoras',
        'el karma, pero con recargos', 'una caja misteriosa que hace ruido',
        'un aplauso lento y sarcástico', 'la versión extendida de una anécdota aburrida'
      ].map(function (t, i) { return ['c' + (i + 1), t]; })
    },
    Mimica: {
      cab: ['id', 'categoria', 'palabra', 'usada'], anchos: [60, 180, 340, 80],
      filas: conId('w', [
        ['Acción', 'Armar un mueble sin instrucciones'], ['Acción', 'Hacer fila en el banco'],
        ['Acción', 'Estacionarse en reversa'], ['Acción', 'Cambiar un pañal'],
        ['Acción', 'Tomarse una selfie'], ['Acción', 'Buscar señal de celular'],
        ['Acción', 'Doblar una sábana ajustable'], ['Acción', 'Matar un mosquito'],
        ['Acción', 'Caminar sobre hielo'], ['Acción', 'Pelar una cebolla'],
        ['Personaje', 'Árbitro de fútbol'], ['Personaje', 'Director de orquesta'],
        ['Personaje', 'Vampiro'], ['Personaje', 'Astronauta'],
        ['Personaje', 'Mesero con demasiados platos'], ['Personaje', 'Estatua viviente'],
        ['Animal', 'Canguro'], ['Animal', 'Flamenco'], ['Animal', 'Cangrejo'], ['Animal', 'Perezoso'],
        ['Objeto', 'Licuadora'], ['Objeto', 'Puerta giratoria'], ['Objeto', 'Lavadora'],
        ['Objeto', 'Semáforo'], ['Película', 'Titanic'], ['Película', 'King Kong'],
        ['Película', 'Rocky'], ['Película', 'Tiburón'],
        ['Situación', 'Primera clase de yoga'], ['Situación', 'Resaca'],
        ['Situación', 'Montaña rusa'], ['Situación', 'Ascensor descompuesto'],
        ['Situación', 'Comer algo muy picante'], ['Situación', 'Despertar tarde para el trabajo'],
        ['Deporte', 'Esgrima'], ['Deporte', 'Boliche']
      ])
    },
    Trivia: {
      cab: ['id', 'categoria', 'pregunta', 'opcion_a', 'opcion_b', 'opcion_c', 'opcion_d', 'correcta', 'usada'],
      anchos: [60, 140, 460, 160, 160, 160, 160, 80, 80],
      filas: conId('t', [
        ['Geografía', '¿Cuál es la capital de Australia?', 'Sídney', 'Canberra', 'Melbourne', 'Perth', 'B'],
        ['Geografía', '¿En qué país está el desierto de Atacama?', 'Perú', 'Argentina', 'Chile', 'Bolivia', 'C'],
        ['Geografía', '¿Cuál es el océano más grande?', 'Atlántico', 'Índico', 'Ártico', 'Pacífico', 'D'],
        ['Ciencia', '¿Cuál es el planeta más grande del sistema solar?', 'Júpiter', 'Saturno', 'Neptuno', 'Urano', 'A'],
        ['Ciencia', '¿Qué símbolo químico corresponde al oro?', 'Or', 'Ag', 'Au', 'Go', 'C'],
        ['Ciencia', '¿Cuántos huesos tiene un adulto promedio?', '186', '206', '226', '246', 'B'],
        ['Ciencia', '¿Qué gas absorben las plantas para la fotosíntesis?', 'Oxígeno', 'Nitrógeno', 'Hidrógeno', 'Dióxido de carbono', 'D'],
        ['Historia', '¿En qué año cayó el Muro de Berlín?', '1989', '1991', '1985', '1979', 'A'],
        ['Historia', '¿Qué civilización construyó Machu Picchu?', 'Maya', 'Azteca', 'Inca', 'Olmeca', 'C'],
        ['Historia', '¿En qué año llegó el ser humano a la Luna?', '1965', '1969', '1972', '1959', 'B'],
        ['Arte', '¿Quién pintó "La noche estrellada"?', 'Claude Monet', 'Pablo Picasso', 'Salvador Dalí', 'Vincent van Gogh', 'D'],
        ['Literatura', '¿Quién escribió "Cien años de soledad"?', 'Gabriel García Márquez', 'Mario Vargas Llosa', 'Julio Cortázar', 'Isabel Allende', 'A'],
        ['Literatura', '¿Qué detective vive en el 221B de Baker Street?', 'Hércules Poirot', 'Sherlock Holmes', 'Philip Marlowe', 'Auguste Dupin', 'B'],
        ['Cine', '¿Quién dirigió "Parque Jurásico"?', 'James Cameron', 'George Lucas', 'Steven Spielberg', 'Ridley Scott', 'C'],
        ['Música', '¿Cuántas teclas tiene un piano estándar?', '66', '76', '96', '88', 'D'],
        ['Música', '¿De qué ciudad inglesa eran los Beatles?', 'Liverpool', 'Mánchester', 'Londres', 'Birmingham', 'A'],
        ['Deportes', '¿Cada cuántos años se juega la Copa Mundial de fútbol?', '2', '4', '5', '6', 'B'],
        ['Animales', '¿Cuántos corazones tiene un pulpo?', '1', '2', '3', '8', 'C'],
        ['Animales', '¿Cuál es el animal terrestre más rápido?', 'León', 'Antílope', 'Caballo', 'Guepardo', 'D'],
        ['Gastronomía', '¿Cuál es el ingrediente principal del hummus?', 'Garbanzo', 'Lenteja', 'Berenjena', 'Haba', 'A']
      ])
    },
    Frases_Host: {
      cab: ['evento', 'texto'], anchos: [180, 620],
      filas: [
        ['lobby', 'Escaneen el código. Es la parte fácil.'],
        ['lobby', 'Los estoy esperando. Sin presión, pero los estoy esperando.'],
        ['esperando_uno', 'Todos viendo a {pendiente} ahorita mismo.'],
        ['esperando_uno', '{pendiente}, tampoco estás firmando un contrato. Dale clic.'],
        ['esperando_varios', 'Piensen lo que quieran. Al final igual se van a arrepentir.'],
        ['victoria_ronda', 'Ronda para {ganador}. +{puntos} pts.'],
        ['victoria_ronda', '{ganador} suma puntos mientras {ultimo} sigue viendo de lejos.'],
        ['victoria_ronda', 'Se la llevó {ganador}. Sin sorpresas.'],
        ['victoria_varios', 'Ronda para {ganador}. +{puntos} pts.'],
        ['victoria_varios', 'Puntos para {ganador}. Qué conveniente ponerse de acuerdo.'],
        ['impostor_inicio', 'Alguien aquí no tiene idea de qué están hablando. Bueno, más de lo normal.'],
        ['impostor_voto', 'Acusen con confianza. Las disculpas son después.'],
        ['impostor_atrapado', '{impostor} no duró ni dos minutos mintiendo.'],
        ['impostor_gana', '{impostor} les vendió humo y todos lo compraron. +250 pts.'],
        ['empate', 'Empate. Qué indecisos.'],
        ['sin_votos', 'Nadie votó. Un éxito rotundo de participación.'],
        ['locas_voto', 'Elijan la mejor. O la menos preocupante.'],
        ['mimica_inicio', 'Le toca a {actor}. 60 segundos, cero excusas.'],
        ['mimica_fin', '{actor} logró {total}. Lo importante es que lo intentó.'],
        ['trivia_fail', 'Cero aciertos. Qué silencio tan incómodo.'],
        ['cambio_lider', '{lider} toma el primer lugar. Disfrútalo mientras dure.'],
        ['podio', 'La noche es de {ganador}. Los demás hicieron acto de presencia.']
      ]
    },
    Historial: {
      cab: ['timestamp', 'juego', 'ganador_id', 'detalle'], anchos: [160, 160, 120, 620], filas: []
    }
  };
}
