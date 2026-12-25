/**
 * NOCHE DE JUEGOS - Backend (Google Apps Script + Google Sheets)
 *
 * 1. Pega este archivo y Contenido.gs en Extensiones > Apps Script de tu hoja.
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
const DURACION_MS = { impostor: 180000, mimica: 60000, trivia: 25000, ojo: 40000, emojis: 30000 };
const AVANCE_MIX_MS = 18000;     // suspenso (unos 8 s) más 10 s para ver el resultado
const REANUDAR_MIX_MS = 5000;
const EMOJIS = ['😂', '🥁', '🦗', '👏'];
const MARCA_PARTIDA = 'PARTIDA_NUEVA';
const VERSION_CONTENIDO = '2';
const VERSION_LOCAS = '2';       // al cambiarla se reinstalan solo las dos pestañas de Respuestas Locas
const PESTANAS_LOCAS = ['RespuestasLocas_Preguntas', 'RespuestasLocas_Cartas'];
const PESTANAS_NUEVAS = ['Prefieres', 'AOjo', 'Emojis'];
const VERSION_NUEVAS = '1';      // al cambiarla se crean solas las pestañas que falten de esa lista
const TIPOS_LOCAS = ['cosa', 'hacer', 'dicho'];
const LARGO_NOMBRE = 14;
const EN_LINEA_MS = 25000;
const LUGAR_LIBRE_MS = 120000;   // tras este tiempo sin señal, otro celular puede retomar el nombre
const MESA_CON_BOTS = 4;
const BOT_ACIERTA_IMPOSTOR = 0.45;
const BOT_ACIERTA_TRIVIA = 0.5;
const AVATARES = ['🦊', '🐙', '🦉', '🐸', '🐼', '🦁', '🐯', '🐨', '🦄', '🐵', '🐧'];
const BOTS = [
  ['Don Tornillo', '🤖'], ['Tía Wifi', '👾'], ['Lady Tostada', '🍞'], ['Señor Pixel', '👽'],
  ['Abuela Turbo', '🚀'], ['Doctor Waffle', '🧇'], ['Sir Calcetín', '🧦'], ['Profe Enchufe', '🔌'],
  ['Chispitas', '⚡'], ['Capitán Queso', '🧀']
];

const FASE_INICIAL = {
  mas: 'VOTING', impostor: 'ROLES', locas: 'PICKING', mimica: 'READY', trivia: 'ANSWERING',
  prefieres: 'VOTING', ojo: 'ANSWERING', emojis: 'ANSWERING'
};
const NOMBRE_JUEGO = {
  mas: 'Más probable', impostor: 'El Impostor', locas: 'Respuestas Locas',
  mimica: 'Mímica', trivia: 'Trivia', prefieres: '¿Qué prefieres?', ojo: 'A ojo', emojis: 'Emojis'
};
/** Juegos de cuatro opciones con una correcta: comparten reglas y puntos. */
const DE_OPCIONES = ['trivia', 'emojis'];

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
  if (props.CONTENIDO !== VERSION_CONTENIDO) {
    // Primera vez con esta versión: instala el banco de contenido y empieza una partida limpia.
    instalar_(true);
    hoja_('Historial').appendRow([new Date(), MARCA_PARTIDA, '', '']);
    PropertiesService.getScriptProperties().setProperties({ CONTENIDO: VERSION_CONTENIDO, LOCAS: VERSION_LOCAS });
    return estadoNuevo_();
  }
  const locasNuevas = props.LOCAS !== VERSION_LOCAS;
  if (locasNuevas) {
    instalar_(true, PESTANAS_LOCAS);
    PropertiesService.getScriptProperties().setProperty('LOCAS', VERSION_LOCAS);
  }
  if (props.NUEVAS !== VERSION_NUEVAS) {
    // Juegos agregados después: crea sus pestañas sin tocar las demás ni la partida.
    instalar_(false, PESTANAS_NUEVAS);
    PropertiesService.getScriptProperties().setProperty('NUEVAS', VERSION_NUEVAS);
  }
  const partes = Number(props.ST_N || 0);
  if (!partes) return estadoNuevo_();
  let texto = '';
  for (let i = 0; i < partes; i++) texto += props['ST_' + i] || '';
  try {
    // Completa los campos que falten si la partida empezó con una versión anterior.
    return Object.assign({ cartasUsadas: [], joined: [], paused: [] }, JSON.parse(texto), locasNuevas ? { cartasUsadas: [] } : {});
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
  if (vencido_(st) || botsListos_(st)) {
    st = mutar_(function (s) {
      if (botsListos_(s)) moverBots_(s);
      else if (vencido_(s)) avanzar_(s, 'tiempo');
      else return false;
    });
  }
  if (tocaSeguir_(st)) st = seguirMix_();
  return st;
}

/** En un mix, el resultado pasa solo a la siguiente ronda (o al podio). */
function tocaSeguir_(st) {
  return !!(st.phase === 'REVEAL' && st.plan && st.plan.mix && st.r && st.r.sigueEn && Date.now() > st.r.sigueEn);
}

function seguirMix_() {
  try {
    return mutar_(function (s) {
      if (!tocaSeguir_(s)) return false;
      return accionHost_(s, { action: 'next', rid: s.rid, phase: s.phase });
    });
  } catch (err) {
    if (err && err.ocupado) throw err;
    // Si la ronda no se pudo preparar, queda en pausa: quien tiene el control verá el motivo al tocar Sigue.
    console.error(err && err.stack ? err.stack : err);
    return mutar_(function (s) {
      if (!tocaSeguir_(s)) return false;
      s.r.sigueEn = null;
      s.r.pausa = true;
    });
  }
}

function vencido_(st) {
  return !!(st.r && st.r.endsAt && Date.now() > st.r.endsAt + MARGEN_CIERRE_MS);
}

function estadoNuevo_() {
  return {
    v: 0, game: null, phase: 'LOBBY', rid: 0, ronda: 0,
    players: leerJugadores_(), joined: [], paused: [], ultimoActor: null, cartasUsadas: [], r: null, podio: null
  };
}

// ───────────────────────── Vistas (qué ve cada quien) ─────────────────────────

function leerVista_(role, playerId) {
  if (role === 'host') return vistaHost_(leerEstado_());
  if (role === 'player') {
    if (!playerId) throw aviso_('Falta indicar el jugador.');
    marcarVisto_(playerId);
    return vistaJugador_(leerEstado_(), playerId);
  }
  throw aviso_('Rol no válido.');
}

function marcarVisto_(id) {
  CacheService.getScriptCache().put('VISTO_' + id, String(Date.now()), LUGAR_LIBRE_MS / 1000);
}

function vistos_(st) {
  const claves = st.players.map(function (p) { return 'VISTO_' + p.id; });
  return CacheService.getScriptCache().getAll(claves.concat('REAC'));
}

function enLinea_(vistos, p) {
  return !!p.bot || Date.now() - Number(vistos['VISTO_' + p.id] || 0) < EN_LINEA_MS;
}

/** Persona que maneja la partida desde su celular, o null si nadie la maneja. */
function controlDe_(st) {
  return st.players.filter(function (p) { return p.id === st.control && !p.bot; })[0] || null;
}

function sonido_(st) {
  return Object.assign({ musica: true, voces: true, volumen: 4 }, st.sonido);
}

function vistaHost_(st) {
  const vistos = vistos_(st);
  const control = controlDe_(st);
  const r = st.r;
  let pub = null;

  if (r) {
    pub = {
      jugadores: r.jugadores, respondieron: respondieron_(st), esperados: esperados_(st),
      endsAt: r.endsAt || null, total: r.total || null
    };
    const fin = st.phase === 'REVEAL';
    if (st.game === 'mas') pub.pregunta = r.pregunta;
    if (st.game === 'impostor') {
      pub.categoria = r.categoria;
      pub.orden = r.orden;
      pub.pistas = {};
      r.vistos.forEach(function (id) { if (r.pistas[id]) pub.pistas[id] = r.pistas[id]; });
    }
    if (st.game === 'locas') {
      pub.pregunta = r.pregunta;
      if (st.phase === 'VOTING') {
        pub.respuestas = r.subs.map(function (s) { return s.texto; });
        pub.lectura = r.lectura || null;
      }
    }
    if (st.game === 'mimica') {
      pub.actor = r.actor;
      pub.aciertos = r.aciertos.length;
    }
    if (DE_OPCIONES.indexOf(st.game) >= 0) {
      pub.categoria = r.categoria;
      pub.pregunta = r.pregunta;
      pub.opciones = r.opciones;
    }
    if (st.game === 'prefieres') pub.opciones = r.opciones;
    if (st.game === 'ojo') { pub.pregunta = r.pregunta; pub.unidad = r.unidad; }
    if (fin) pub.res = r.res;
  }

  return {
    ok: true, now: Date.now(), v: st.v, game: st.game, phase: st.phase, rid: st.rid, ronda: st.ronda,
    juegos: Object.keys(FASE_INICIAL),
    players: st.players.map(function (p) {
      return {
        id: p.id, nombre: p.nombre, avatar: p.avatar, audio: p.audio, puntos: p.puntos,
        joined: st.joined.indexOf(p.id) >= 0, paused: st.paused.indexOf(p.id) >= 0,
        bot: !!p.bot,
        online: enLinea_(vistos, p)
      };
    }),
    control: control ? control.id : null, sonido: sonido_(st), plan: vistaPlan_(st),
    r: pub, podio: st.phase === 'PODIUM' ? st.podio : null,
    reacciones: vistos.REAC ? JSON.parse(vistos.REAC) : [],
    avisoHoja: !!st.avisoHoja
  };
}

function vistaJugador_(st, id) {
  const vistos = vistos_(st);
  const control = controlDe_(st);
  const base = {
    ok: true, now: Date.now(), v: st.v, game: st.game, phase: st.phase, rid: st.rid,
    juegos: Object.keys(FASE_INICIAL),
    players: st.players.map(function (p) {
      return {
        id: p.id, nombre: p.nombre, avatar: p.avatar, puntos: p.puntos, bot: !!p.bot,
        joined: st.joined.indexOf(p.id) >= 0, paused: st.paused.indexOf(p.id) >= 0,
        online: p.id === id || enLinea_(vistos, p)
      };
    }),
    control: control ? control.id : null, plan: vistaPlan_(st),
    yo: {
      id: id,
      existe: st.players.some(function (p) { return p.id === id; }),
      joined: st.joined.indexOf(id) >= 0, paused: st.paused.indexOf(id) >= 0,
      enRonda: !!st.r && st.r.jugadores.indexOf(id) >= 0
    },
    r: null
  };
  const r = st.r;
  if (control && control.id === id) {
    // Solo datos que ya se ven en la pantalla principal: nada de roles ni votos.
    const ya = respondieron_(st);
    base.mando = {
      sonido: sonido_(st), actor: r && r.actor || null, enRonda: r ? r.jugadores : [],
      faltan: esperados_(st).filter(function (x) { return ya.indexOf(x) < 0; })
    };
  }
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
    if (pub.esImpostor) pub.pista = r.pista;
    pub.empieza = r.orden[0];
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'locas') {
    pub.pregunta = r.pregunta;
    if (st.phase === 'PICKING') {
      pub.cartas = r.manos[id];
      pub.miCarta = valor_(r.elegidas, id);
    } else if (st.phase === 'VOTING') {
      pub.respuestas = r.subs.map(function (s) { return { texto: s.texto, mia: s.id === id }; });
      pub.lectura = r.lectura || null;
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
  if (DE_OPCIONES.indexOf(st.game) >= 0) {
    pub.categoria = r.categoria;
    pub.pregunta = r.pregunta;
    pub.opciones = r.opciones;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'prefieres') {
    pub.opciones = r.opciones;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'ojo') {
    pub.pregunta = r.pregunta;
    pub.unidad = r.unidad;
    pub.miVoto = valor_(r.votos, id);
  }
  if (fin) {
    pub.gane = r.res.puntos[id] || 0;
    if (DE_OPCIONES.indexOf(st.game) >= 0 || st.game === 'ojo') pub.correcta = r.res.correcta;
    if (st.game === 'impostor') pub.atrapado = r.res.atrapado;
  }
  base.r = pub;
  return base;
}

function valor_(mapa, id) {
  return mapa && mapa[id] !== undefined ? mapa[id] : null;
}

/** Lo que necesita el celular para elegir nombre y avatar. */
function listaJugadores_() {
  const st = leerEstado_();
  return {
    ok: true, avatares: AVATARES, largo: LARGO_NOMBRE,
    ocupados: st.players.filter(function (p) { return st.joined.indexOf(p.id) >= 0; })
      .map(function (p) { return { id: p.id, nombre: p.nombre, avatar: p.avatar }; })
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
      podar_(st);
      st.game = b.game;
      // Sin "rondas" se juega sin límite.
      st.plan = b.rondas ? { mix: false, i: 0, cola: Array(rondas_(b.rondas)).fill(b.game) } : null;
      iniciarRonda_(st);
      return;
    case 'mix':
      if (!vigente) return false;
      podar_(st);
      st.plan = { mix: true, i: 0, cola: colaMix_(st, rondas_(b.rondas)) };
      st.game = st.plan.cola[0];
      iniciarRonda_(st);
      return;
    case 'next':
      if (!vigente || st.phase !== 'REVEAL') return false;
      if (st.plan) {
        const i = siguienteDelPlan_(st);
        if (i < 0) return accionHost_(st, Object.assign({}, b, { action: st.plan.mix ? 'podium' : 'menu' }));
        st.plan.i = i;
        st.game = st.plan.cola[i];
      }
      iniciarRonda_(st);
      return;
    case 'pausa':
      if (!vigente || st.phase !== 'REVEAL' || !st.plan || !st.plan.mix) return false;
      st.r.pausa = !!b.valor;
      st.r.sigueEn = b.valor ? null : Date.now() + REANUDAR_MIX_MS;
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
    case 'sonido': {
      const s = sonido_(st);
      if (b.que === 'volumen') s.volumen = Math.max(0, Math.min(4, Math.round(Number(b.valor)) || 0));
      else if (b.que === 'musica' || b.que === 'voces') s[b.que] = !!b.valor;
      else return false;
      st.sonido = s;
      return;
    }
    case 'bot':
      if (st.phase !== 'LOBBY') return false;
      if (b.quitar) {
        const bots = st.players.filter(function (p) { return p.bot; });
        if (!bots.length) return false;
        quitarJugador_(st, bots[bots.length - 1].id);
        return;
      }
      if (st.joined.length >= MAX_JUGADORES) throw aviso_('La mesa está llena: caben ' + MAX_JUGADORES + '.');
      if (!agregarBot_(st, false)) return false;
      return;
    case 'menu':
      st.game = null; st.phase = 'LOBBY'; st.r = null; st.podio = null; st.plan = null; st.rid++;
      podar_(st);
      return;
    case 'podium':
      st.game = null; st.phase = 'PODIUM'; st.r = null; st.plan = null; st.rid++;
      st.podio = { titulos: calcularTitulos_(st) };
      return;
    case 'reset':
      podar_(st);
      st.players = st.players.filter(function (p) { return !p.bot; });
      st.players.forEach(function (p) { p.puntos = 0; });
      st.cartasUsadas = [];
      st.game = null; st.phase = 'LOBBY'; st.r = null; st.podio = null; st.plan = null;
      st.ronda = 0; st.rid++; st.ultimoActor = null; st.paused = [];
      st.joined = []; // los celulares que sigan abiertos se vuelven a unir solos
      pendientes_.push(function () {
        escribirJugadores_(st.players);
        hoja_('Historial').appendRow([new Date(), MARCA_PARTIDA, '', '']);
      });
      return;
    default:
      throw aviso_('Acción no válida.');
  }
}

function accionJugador_(st, b, llegada) {
  if (b.action === 'register') { registrar_(st, b); return; }
  const id = b.playerId;
  if (!st.players.some(function (p) { return p.id === id; })) {
    throw aviso_('Ese jugador ya no está en la lista.');
  }
  if (b.action === 'join') {
    if (st.joined.indexOf(id) >= 0) return false;
    st.joined.push(id);
    darControlSiFalta_(st, id);
    return;
  }
  if (b.action === 'tomarControl') {
    const dueno = controlDe_(st);
    if (dueno && dueno.id === id) return false;
    if (dueno && enLinea_(vistos_(st), dueno)) throw aviso_('El control lo tiene ' + dueno.nombre + '.');
    st.control = id;
    return;
  }
  if (b.action === 'mando') {
    const dueno = controlDe_(st);
    if (!dueno || dueno.id !== id) throw aviso_(dueno ? 'Ahora el control lo tiene ' + dueno.nombre + '.' : 'Primero toma el control.');
    if (b.cmd === 'ceder') {
      const nuevo = st.players.filter(function (p) { return p.id === b.target && !p.bot && st.joined.indexOf(p.id) >= 0; })[0];
      if (!nuevo) return false;
      st.control = nuevo.id;
      return;
    }
    return accionHost_(st, Object.assign({}, b, { action: b.cmd }));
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

  let v = b.value;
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
  if (DE_OPCIONES.indexOf(st.game) >= 0 && ['A', 'B', 'C', 'D'].indexOf(v) < 0) return false;
  if (st.game === 'prefieres' && ['A', 'B'].indexOf(v) < 0) return false;
  if (st.game === 'ojo') {
    v = v === '' || v === null ? NaN : Math.round(Number(v));
    if (!isFinite(v) || v < 0 || v > 999999999) throw aviso_('Escribe un número de hasta 9 cifras.');
  }
  r.votos[id] = v;
  r.ts[id] = llegada;
  revisarAvance_(st);
}

/** La primera persona que entra maneja la partida; si se fue hace rato, la toma quien llegue. */
function darControlSiFalta_(st, id) {
  const dueno = controlDe_(st);
  if (!dueno || !CacheService.getScriptCache().get('VISTO_' + dueno.id)) st.control = id;
}

function claveNombre_(n) {
  return String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]/g, '');
}

/** Entra a la mesa con nombre y avatar propios, o cambia los que ya tenía. */
function registrar_(st, b) {
  const nombre = String(b.nombre || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  // Solo letras, números, espacios y . ' - (además evita fórmulas al guardar en la hoja).
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .'-]*$/u.test(nombre) || !claveNombre_(nombre)) {
    throw aviso_('Escribe un nombre con letras o números.');
  }
  if (nombre.length > LARGO_NOMBRE) throw aviso_('Ese nombre es muy largo. Máximo ' + LARGO_NOMBRE + ' letras.');
  if (AVATARES.indexOf(b.avatar) < 0) throw aviso_('Elige un avatar.');

  const cache = CacheService.getScriptCache();
  const enMesa = function (p) { return st.joined.indexOf(p.id) >= 0; };
  const mismo = st.players.filter(function (p) { return claveNombre_(p.nombre) === claveNombre_(nombre); })[0];
  let yo = st.players.filter(function (p) { return p.id === b.playerId && !p.bot; })[0];

  if (mismo && (!yo || mismo.id !== yo.id)) {
    const ocupado = mismo.bot || (enMesa(mismo) && cache.get('VISTO_' + mismo.id));
    if (ocupado) throw aviso_('Ya hay alguien que se llama ' + mismo.nombre + '. Usa otro nombre.');
    if (!yo) yo = mismo; // vuelve desde otro celular: conserva sus puntos
    else quitarJugador_(st, mismo.id);
  }
  const conAvatar = st.players.filter(function (p) {
    return p.avatar === b.avatar && enMesa(p) && (!yo || p.id !== yo.id);
  })[0];
  if (conAvatar) throw aviso_('Ese avatar ya lo tiene ' + conAvatar.nombre + '. Elige otro.');

  if (!yo) {
    const personas = st.players.filter(function (p) { return !p.bot && enMesa(p); }).length;
    if (personas >= MAX_JUGADORES) throw aviso_('La mesa está llena: caben ' + MAX_JUGADORES + ' personas.');
    podar_(st);
    yo = { id: 'j' + Utilities.getUuid().slice(0, 8), puntos: 0 };
    st.players.push(yo);
  }
  yo.nombre = nombre;
  yo.avatar = b.avatar;
  yo.audio = 'nombre_' + claveNombre_(nombre) + '.mp3';
  if (!enMesa(yo)) st.joined.push(yo.id);
  b.playerId = yo.id;
  marcarVisto_(yo.id);
  darControlSiFalta_(st, yo.id);
  const copia = st.players;
  pendientes_.push(function () { escribirJugadores_(copia); });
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

function rondas_(n) {
  return Math.max(1, Math.min(10, Math.round(Number(n)) || 2));
}

function humanos_(st) {
  return activos_(st).filter(function (p) { return !p.bot; }).length;
}

/** Vueltas a todos los juegos en orden distinto, sin repetir el mismo dos veces seguidas. */
function colaMix_(st, vueltas) {
  const juegos = Object.keys(FASE_INICIAL).filter(function (j) { return j !== 'mimica' || humanos_(st) >= 2; });
  let cola = [];
  for (let v = 0; v < vueltas; v++) {
    const vuelta = mezclar_(juegos.slice());
    if (cola.length && vuelta[0] === cola[cola.length - 1]) vuelta.push(vuelta.shift());
    cola = cola.concat(vuelta);
  }
  // La última vale doble: no puede ser Mímica, donde solo suma quien actúa.
  const u = cola.length - 1;
  if (cola[u] === 'mimica') { cola[u] = cola[u - 1]; cola[u - 1] = 'mimica'; }
  return cola;
}

/** Posición de la siguiente ronda, o -1 si ya terminó. Salta Mímica si ya no alcanza la gente. */
function siguienteDelPlan_(st) {
  for (let i = st.plan.i + 1; i < st.plan.cola.length; i++) {
    if (st.plan.cola[i] !== 'mimica' || humanos_(st) >= 2) return i;
  }
  return -1;
}

/** Lo que se muestra del plan: en qué ronda van y qué juego sigue. */
function vistaPlan_(st) {
  if (!st.plan || !st.r) return null;
  const i = siguienteDelPlan_(st);
  return {
    mix: st.plan.mix, n: st.plan.i + 1, total: st.plan.cola.length, sigue: i < 0 ? null : st.plan.cola[i],
    doble: esDoble_(st, st.plan.i), sigueDoble: esDoble_(st, i),
    sigueEn: st.r.sigueEn || null, pausa: !!st.r.pausa
  };
}

/** La última ronda de un mix vale doble. */
function esDoble_(st, i) {
  return !!st.plan && st.plan.mix && i === st.plan.cola.length - 1;
}

function iniciarRonda_(st) {
  ajustarMesa_(st);
  const jugadores = activos_(st).filter(function (p) { return st.game !== 'mimica' || !p.bot; })
    .map(function (p) { return p.id; });
  const r = { jugadores: jugadores, votos: {}, ts: {} };

  if (st.game === 'mas') {
    r.pregunta = tomar_('MasProbable', 1, true)[0].pregunta;
  } else if (st.game === 'impostor') {
    const f = tomar_('Impostor', 1, true)[0];
    r.categoria = f.categoria;
    r.palabra = f.palabra;
    r.impostor = azar_(jugadores);
    r.vistos = [];
    r.pista = f.pista || 'Escucha a los demás antes de hablar';
    const primero = Math.floor(Math.random() * jugadores.length);
    r.orden = jugadores.slice(primero).concat(jugadores.slice(0, primero));
    r.pistas = pistasDeBots_(st, f, jugadores, r.impostor);
    reloj_(r, DURACION_MS.impostor);
  } else if (st.game === 'locas') {
    const f = tomar_('RespuestasLocas_Preguntas', 1, true)[0];
    const personas = jugadores.filter(function (id) { return !esBot_(st, id); });
    const alguien = azar_(personas.length ? personas : jugadores);
    const nombre = st.players.filter(function (p) { return p.id === alguien; })[0].nombre;
    r.pregunta = f.pregunta.split('{jugador}').join(nombre);
    r.manos = repartir_(st, jugadores, tipoLocas_(f));
    r.elegidas = {};
  } else if (st.game === 'mimica') {
    r.actor = siguienteActor_(st, jugadores);
    r.aciertos = [];
    r.idx = 0;
  } else if (st.game === 'prefieres') {
    const f = tomar_('Prefieres', 1, true)[0];
    r.opciones = { A: f.opcion_a, B: f.opcion_b };
  } else if (st.game === 'ojo') {
    const f = tomar_('AOjo', 1, true)[0];
    r.pregunta = f.pregunta;
    r.unidad = f.unidad || '';
    // Se aceptan separadores de miles: 1,440 o 1 440.
    const digitos = String(f.respuesta).replace(/[^0-9]/g, '');
    if (!digitos) throw aviso_('En la pestaña AOjo, "' + f.pregunta + '" necesita un número en la columna respuesta.');
    r.correcta = Number(digitos);
    reloj_(r, DURACION_MS.ojo);
  } else if (DE_OPCIONES.indexOf(st.game) >= 0) {
    const f = tomar_(st.game === 'emojis' ? 'Emojis' : 'Trivia', 1, true)[0];
    r.categoria = f.categoria;
    r.pregunta = st.game === 'emojis' ? f.emojis : f.pregunta;
    r.opciones = { A: f.opcion_a, B: f.opcion_b, C: f.opcion_c, D: f.opcion_d };
    r.correcta = f.correcta.trim().toUpperCase().charAt(0);
    reloj_(r, DURACION_MS[st.game]);
  }
  st.r = r;
  st.podio = null;
  st.phase = FASE_INICIAL[st.game];
  st.rid++;
  st.ronda++;
  if (st.game !== 'mimica') programarBots_(st);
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
  r.bots = {};
  if (st.phase === 'ROLES') {
    r.endsAt = null; r.total = null;
    st.phase = 'VOTING';
  } else if (st.phase === 'PICKING') {
    r.subs = mezclar_(Object.keys(r.elegidas).map(function (id) {
      return { id: id, texto: r.manos[id][r.elegidas[id]] };
    }));
    r.manos = {};
    if (r.subs.length < 2) cerrarRonda_(st, motivo);
    else {
      // La pantalla lee la frase con cada remate, uno por uno, antes de votar.
      const n = r.subs.length;
      r.lectura = { desde: Date.now() + MARGEN_INICIO_MS, cada: n <= 4 ? 4200 : n <= 6 ? 3600 : 3000 };
      st.phase = 'VOTING';
    }
  } else if (st.phase === 'READY') {
    r.palabras = tomar_('Mimica', PALABRAS_POR_TURNO, false);
    st.ultimoActor = r.actor;
    reloj_(r, DURACION_MS.mimica);
    st.phase = 'ACTING';
  } else if (st.phase !== 'REVEAL') {
    cerrarRonda_(st, motivo);
  }
  if (st.phase === 'VOTING') programarBots_(st);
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

  if (st.game === 'prefieres') {
    res.votos = r.votos;
    res.conteo = { A: 0, B: 0 };
    Object.keys(r.votos).forEach(function (id) { res.conteo[r.votos[id]]++; });
    res.top = maximos_(res.conteo);
    stats.rebelde = {};
    Object.keys(r.votos).forEach(function (id) {
      // Con empate nadie se salió con la suya: puntos a la mitad para todos.
      if (res.top.length === 2) sumar(id, 50);
      else if (r.votos[id] === res.top[0]) sumar(id, 100);
      else stats.rebelde[id] = 1;
    });
    resumen = r.opciones.A + ' / ' + r.opciones.B;
  }

  if (st.game === 'ojo') {
    res.correcta = r.correcta;
    res.lista = Object.keys(r.votos).map(function (id) {
      return { id: id, valor: r.votos[id], dif: Math.abs(r.votos[id] - r.correcta) };
    }).sort(function (a, b) { return a.dif - b.dif; });
    // El más cercano suma 200 (300 si le atina exacto) y el segundo lugar, 100.
    const difs = res.lista.map(function (x) { return x.dif; }).filter(function (d, i, t) { return t.indexOf(d) === i; });
    stats.ojo = {};
    res.lista.forEach(function (x) {
      if (x.dif === difs[0]) { sumar(x.id, x.dif ? 200 : 300); stats.ojo[x.id] = 1; }
      else if (x.dif === difs[1]) sumar(x.id, 100);
    });
  }

  if (DE_OPCIONES.indexOf(st.game) >= 0) {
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

  if (esDoble_(st, st.plan && st.plan.i)) Object.keys(puntos).forEach(function (id) { puntos[id] *= 2; });
  const liderAntes = lider_(st.players);
  st.players.forEach(function (p) { p.puntos += puntos[p.id] || 0; });
  const liderAhora = lider_(st.players);
  res.puntos = puntos;
  res.ganadores = maximos_(puntos);
  res.cambioLider = !!(liderAntes && liderAhora && liderAntes !== liderAhora);
  res.lider = liderAhora;

  r.res = res;
  r.endsAt = null;
  if (st.plan && st.plan.mix) r.sigueEn = Date.now() + AVANCE_MIX_MS;
  st.phase = 'REVEAL';

  const fila = [
    new Date(), NOMBRE_JUEGO[st.game], res.ganadores.join(','),
    JSON.stringify({ ronda: st.ronda, tema: resumen, puntos: puntos, stats: stats })
  ];
  const copia = st.players;
  pendientes_.push(function () {
    escribirJugadores_(copia);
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

/** Tipo de una frase o carta. Lo que no tenga uno válido cuenta como "cosa". */
function tipoLocas_(f) {
  const t = String(f.tipo || '').toLowerCase();
  return TIPOS_LOCAS.indexOf(t) >= 0 ? t : TIPOS_LOCAS[0];
}

/** Cinco cartas por persona, todas del tipo que le queda a la frase. */
function repartir_(st, jugadores, tipo) {
  const cartas = tabla_('RespuestasLocas_Cartas').filas.filter(function (f) {
    return tipoLocas_(f) === tipo;
  }).filter(function (f, i, todas) {
    return todas.findIndex(function (x) { return x.respuesta === f.respuesta; }) === i;
  });
  if (cartas.length < CARTAS_POR_MANO) {
    throw aviso_('La pestaña RespuestasLocas_Cartas necesita al menos ' + CARTAS_POR_MANO + ' cartas distintas de tipo "' + tipo + '".');
  }
  // Primero salen las cartas que no se han repartido esta noche.
  let mazo = mezclar_(cartas.filter(function (f) { return st.cartasUsadas.indexOf(f._fila) < 0; }));
  const manos = {};
  let enMesa = [];
  jugadores.forEach(function (id) {
    if (mazo.length < CARTAS_POR_MANO) {
      // Se acabaron las de este tipo: vuelven las ya usadas, dejando al final las que alguien tiene en la mano.
      const deEsteTipo = cartas.map(function (f) { return f._fila; });
      st.cartasUsadas = st.cartasUsadas.filter(function (n) { return deEsteTipo.indexOf(n) < 0; });
      const resto = cartas.filter(function (f) { return mazo.indexOf(f) < 0; });
      mazo = mazo.concat(
        mezclar_(resto.filter(function (f) { return enMesa.indexOf(f) < 0; })),
        mezclar_(resto.filter(function (f) { return enMesa.indexOf(f) >= 0; }))
      );
    }
    const mano = mazo.splice(0, CARTAS_POR_MANO);
    enMesa = enMesa.concat(mano);
    st.cartasUsadas = st.cartasUsadas.concat(mano.map(function (f) { return f._fila; }));
    manos[id] = mano.map(function (f) { return f.respuesta; });
  });
  return manos;
}

// ───────────────────────── Bots ─────────────────────────

function esBot_(st, id) {
  return st.players.some(function (p) { return p.id === id && p.bot; });
}

function activos_(st) {
  return st.players.filter(function (p) {
    return st.joined.indexOf(p.id) >= 0 && st.paused.indexOf(p.id) < 0;
  });
}

function agregarBot_(st, auto) {
  const libres = BOTS.filter(function (b) {
    return !st.players.some(function (p) { return claveNombre_(p.nombre) === claveNombre_(b[0]); });
  });
  if (!libres.length) return false;
  const b = azar_(libres);
  const id = 'bot' + (BOTS.indexOf(b) + 1);
  st.players.push({ id: id, nombre: b[0], avatar: b[1], audio: '', puntos: 0, bot: true, auto: !!auto });
  st.joined.push(id);
  return true;
}

function quitarJugador_(st, id) {
  const fuera = function (x) { return x !== id; };
  st.players = st.players.filter(function (p) { return p.id !== id; });
  st.joined = st.joined.filter(fuera);
  st.paused = st.paused.filter(fuera);
}

/** Completa la mesa con bots si hay menos de 3 jugadores y los retira cuando ya no hacen falta. */
function ajustarMesa_(st) {
  const humanos = activos_(st).filter(function (p) { return !p.bot; }).length;
  if (!humanos) throw aviso_('Falta al menos una persona. Entren escaneando el código.');
  if (st.game === 'mimica') {
    if (humanos < 2) throw aviso_('Mímica necesita al menos 2 personas: una actúa y otra adivina.');
    return;
  }
  const manuales = activos_(st).filter(function (p) { return p.bot && !p.auto; }).length;
  if (humanos + manuales >= MIN_JUGADORES) {
    st.players.filter(function (p) { return p.auto; }).forEach(function (p) { quitarJugador_(st, p.id); });
  } else {
    while (activos_(st).length < MESA_CON_BOTS && agregarBot_(st, true));
  }
  while (st.joined.length > MAX_JUGADORES) {
    const bot = st.players.filter(function (p) { return p.bot; }).pop();
    if (!bot) break;
    quitarJugador_(st, bot.id);
  }
}

/** Fija a qué hora responderá cada bot en la fase que empieza. */
function programarBots_(st) {
  const r = st.r;
  r.bots = {};
  const rango = {
    VOTING: [2500, 9000], PICKING: [3000, 9000], ANSWERING: [5000, 17000]
  }[st.phase];
  esperados_(st).filter(function (id) { return esBot_(st, id); }).forEach(function (id) {
    // En El Impostor dan su pista siguiendo el orden de la ronda.
    const espera = st.phase === 'ROLES'
      ? 9000 + r.orden.indexOf(id) * 6000
      : rango[0] + Math.random() * (rango[1] - rango[0]);
    const lectura = st.phase === 'VOTING' && r.lectura ? r.lectura.desde + r.lectura.cada * r.subs.length - Date.now() : 0;
    r.bots[id] = Math.round(Date.now() + lectura + espera);
  });
}

function botsListos_(st) {
  const bots = st.r && st.r.bots;
  return !!bots && Object.keys(bots).some(function (id) { return bots[id] <= Date.now(); });
}

function moverBots_(st) {
  const r = st.r;
  const listos = Object.keys(r.bots).filter(function (id) { return r.bots[id] <= Date.now(); });
  listos.forEach(function (id) {
    const hora = r.bots[id];
    delete r.bots[id];
    if (esperados_(st).indexOf(id) < 0) return;
    const otros = r.jugadores.filter(function (x) { return x !== id; });
    if (st.phase === 'ROLES') { r.vistos.push(id); return; }
    if (st.phase === 'PICKING') { r.elegidas[id] = Math.floor(Math.random() * r.manos[id].length); return; }
    if (st.game === 'mas') r.votos[id] = azar_(r.jugadores);
    if (st.game === 'impostor') {
      r.votos[id] = id !== r.impostor && Math.random() < BOT_ACIERTA_IMPOSTOR ? r.impostor : azar_(otros);
    }
    if (st.game === 'locas') {
      const ajenas = r.subs.map(function (s, i) { return i; }).filter(function (i) { return r.subs[i].id !== id; });
      r.votos[id] = azar_(ajenas);
    }
    if (st.game === 'prefieres') r.votos[id] = azar_(['A', 'B']);
    if (st.game === 'ojo') r.votos[id] = Math.max(0, Math.round(r.correcta * (0.5 + Math.random() * 1.1)));
    if (DE_OPCIONES.indexOf(st.game) >= 0) {
      const malas = ['A', 'B', 'C', 'D'].filter(function (l) { return l !== r.correcta; });
      r.votos[id] = Math.random() < BOT_ACIERTA_TRIVIA ? r.correcta : azar_(malas);
    }
    r.ts[id] = hora;
  });
  revisarAvance_(st);
}

/** Pistas de los bots: los inocentes usan asociaciones de la palabra; el impostor improvisa con otra. */
function pistasDeBots_(st, f, jugadores, impostor) {
  const separar = function (t) {
    return mezclar_(String(t || '').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return x; }));
  };
  const buenas = separar(f.asociaciones);
  const pistas = {};
  let n = 0;
  jugadores.filter(function (id) { return esBot_(st, id); }).forEach(function (id) {
    if (id === impostor) {
      const parecidas = tabla_('Impostor').filas.filter(function (x) {
        return x.categoria === f.categoria && x.palabra !== f.palabra && x.asociaciones;
      });
      const falsas = parecidas.length ? separar(azar_(parecidas).asociaciones) : [];
      pistas[id] = falsas.filter(function (x) { return buenas.indexOf(x) < 0; })[0] || 'eso mismo';
    } else {
      pistas[id] = buenas.length ? buenas[n++ % buenas.length] : 'lo de siempre';
    }
  });
  return pistas;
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
    ['detective', 'Olfato de Detective', function (n) { return veces(n, 'impostor detectado', 'impostores detectados'); }],
    ['ojo', 'Ojo de Águila', function (n) { return veces(n, 'cálculo ganador', 'cálculos ganadores'); }],
    ['rebelde', 'Espíritu Rebelde', function (n) { return veces(n, 'vez contra la mayoría', 'veces contra la mayoría'); }]
  ];
  const vigentes = st.players.map(function (p) { return p.id; });
  // En la pantalla caben seis: si hay más, se sortean.
  return mezclar_(defs.map(function (d) {
    const mapa = {};
    Object.keys(totales[d[0]] || {}).forEach(function (id) {
      if (vigentes.indexOf(id) >= 0) mapa[id] = totales[d[0]][id];
    });
    const ids = maximos_(mapa);
    return ids.length ? { titulo: d[1], ids: ids, detalle: d[2](mapa[ids[0]]) } : null;
  }).filter(function (t) { return t; })).slice(0, 6);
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

/** Quita de la lista a quienes ya no están en la mesa y no tienen puntos que mostrar. */
function podar_(st) {
  st.players = st.players.filter(function (p) { return st.joined.indexOf(p.id) >= 0 || p.puntos > 0; });
}

/** Reescribe la pestaña Jugadores con las personas de la partida (los bots no se guardan). */
function escribirJugadores_(players) {
  const h = hoja_('Jugadores');
  if (h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, h.getLastColumn()).clearContent();
  const filas = players.filter(function (p) { return !p.bot; }).map(function (p) {
    return [p.id, p.nombre, p.avatar, p.audio, p.puntos];
  });
  if (!filas.length) return;
  h.getRange(2, 1, filas.length, 4).setNumberFormat('@');
  h.getRange(2, 1, filas.length, 5).setValues(filas);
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

/** Crea las pestañas que falten. No toca las que ya existen. */
function setupSheet() {
  conCandado_(function () {
    const props = PropertiesService.getScriptProperties();
    const creadas = instalar_(false);
    // Las pestañas de Locas de una versión anterior las cambia cargar_().
    props.setProperty('CONTENIDO', VERSION_CONTENIDO);
    if (creadas.indexOf(PESTANAS_LOCAS[0]) >= 0 && creadas.indexOf(PESTANAS_LOCAS[1]) >= 0) props.setProperty('LOCAS', VERSION_LOCAS);
    console.log(creadas.length ? 'Pestañas creadas: ' + creadas.join(', ') : 'Todas las pestañas ya existían.');
  });
  limpiarEstado();
}

/**
 * Escribe las pestañas con el banco de Contenido.gs.
 * Con reemplazar = true renueva el contenido de los juegos y vacía Jugadores; Historial se conserva.
 */
function instalar_(reemplazar, solo) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const defs = datosIniciales_();
  const hechas = [];
  (solo || Object.keys(defs)).forEach(function (nombre) {
    let h = libro.getSheetByName(nombre);
    if (h && (!reemplazar || nombre === 'Historial')) return;
    if (h) {
      h.getRange(1, 1, Math.max(1, h.getLastRow()), Math.max(1, h.getLastColumn())).clearDataValidations();
      h.clear();
    } else {
      h = libro.insertSheet(nombre, libro.getNumSheets());
    }
    escribirPestana_(h, defs[nombre]);
    hechas.push(nombre);
  });
  SpreadsheetApp.flush();
  return hechas;
}

function escribirPestana_(h, def) {
  const cab = def.cab;
  const filas = def.filas;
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
  cab.forEach(function (c, j) { h.setColumnWidth(j + 1, def.anchos[j]); });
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
  /** { categoría: ['a|b', ...] } -> [[categoría, 'a', 'b'], ...] */
  const porCategoria = function (banco) {
    return Object.keys(banco).reduce(function (todas, cat) {
      return todas.concat(banco[cat].map(function (l) { return [cat].concat(l.split('|')); }));
    }, []);
  };
  /** { tipo: ['texto', ...] } -> [['texto', tipo], ...] */
  const conTipo = function (banco) {
    return TIPOS_LOCAS.reduce(function (todas, tipo) {
      return todas.concat(banco[tipo].map(function (t) { return [t, tipo]; }));
    }, []);
  };
  return {
    Jugadores: { cab: ['id', 'nombre', 'avatar', 'audio_nombre', 'puntos'], anchos: [90, 160, 80, 200, 80], filas: [] },
    MasProbable: { cab: ['id', 'pregunta', 'usada'], anchos: [60, 620, 80], filas: conId('m', BANCO_MAS) },
    Impostor: {
      cab: ['id', 'categoria', 'palabra', 'pista', 'asociaciones', 'usada'], anchos: [60, 170, 200, 400, 400, 80],
      filas: conId('i', porCategoria(BANCO_IMPOSTOR))
    },
    RespuestasLocas_Preguntas: { cab: ['id', 'pregunta', 'tipo', 'usada'], anchos: [60, 620, 90, 80], filas: conId('q', conTipo(BANCO_LOCAS_PREGUNTAS)) },
    RespuestasLocas_Cartas: {
      cab: ['id', 'respuesta', 'tipo'], anchos: [60, 520, 90],
      filas: conTipo(BANCO_LOCAS_CARTAS).map(function (c, i) { return ['c' + (i + 1)].concat(c); })
    },
    Mimica: { cab: ['id', 'categoria', 'palabra', 'usada'], anchos: [60, 180, 340, 80], filas: conId('w', porCategoria(BANCO_MIMICA)) },
    Trivia: {
      cab: ['id', 'categoria', 'pregunta', 'opcion_a', 'opcion_b', 'opcion_c', 'opcion_d', 'correcta', 'usada'],
      anchos: [60, 140, 460, 160, 160, 160, 160, 80, 80],
      filas: conId('t', porCategoria(BANCO_TRIVIA).map(function (f) {
        const opciones = mezclar_(f.slice(2));
        return [f[0], f[1]].concat(opciones, 'ABCD'.charAt(opciones.indexOf(f[2])));
      }))
    },
    Prefieres: {
      cab: ['id', 'opcion_a', 'opcion_b', 'usada'], anchos: [60, 380, 380, 80],
      filas: conId('p', BANCO_PREFIERES.map(function (l) { return l.split('|'); }))
    },
    AOjo: {
      cab: ['id', 'pregunta', 'respuesta', 'unidad', 'usada'], anchos: [60, 560, 110, 140, 80],
      filas: conId('n', BANCO_OJO.map(function (l) { return l.split('|'); }))
    },
    Emojis: {
      cab: ['id', 'categoria', 'emojis', 'opcion_a', 'opcion_b', 'opcion_c', 'opcion_d', 'correcta', 'usada'],
      anchos: [60, 140, 200, 220, 220, 220, 220, 80, 80],
      filas: conId('e', porCategoria(BANCO_EMOJIS).map(function (f) {
        const opciones = mezclar_(f.slice(2));
        return [f[0], f[1]].concat(opciones, 'ABCD'.charAt(opciones.indexOf(f[2])));
      }))
    },
    Frases_Host: { cab: ['evento', 'texto'], anchos: [180, 620], filas: BANCO_FRASES },
    Historial: { cab: ['timestamp', 'juego', 'ganador_id', 'detalle'], anchos: [160, 160, 120, 620], filas: [] }
  };
}
