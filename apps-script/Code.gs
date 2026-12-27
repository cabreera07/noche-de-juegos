/**
 * NOCHE DE JUEGOS - Backend (Google Apps Script + Google Sheets)
 *
 * 1. Pega este archivo, Contenido.gs y Paquetes.gs en Extensiones > Apps Script de tu hoja.
 * 2. Ejecuta setupSheet() una vez.
 * 3. Implementar > Nueva implementación > Aplicación web
 *    (Ejecutar como: Yo / Acceso: Cualquier persona).
 *
 * El estado en vivo se guarda en PropertiesService (fuente de verdad) y se copia a
 * CacheService, que es de donde leen los celulares al sincronizar. Así el sondeo
 * constante no consume la cuota diaria de lecturas de PropertiesService.
 *
 * Cada mesa es una partida independiente con su código de 6 letras y números. Todas las claves
 * guardadas llevan ese código; sin código se usa la partida única de versiones anteriores.
 */

// ───────────────────────── Configuración ─────────────────────────

const MIN_JUGADORES = 3;
const MAX_JUGADORES = 10;
const CARTAS_POR_MANO = 5;
const PALABRAS_POR_TURNO = 30;
const COOLDOWN_REACCION_MS = 2000;
const MARGEN_INICIO_MS = 1500;   // compensa lo que tarda la ronda en llegar a los celulares
const MARGEN_CIERRE_MS = 800;    // tolera respuestas enviadas en el último instante
const DURACION_MS = { impostor: 180000, mimica: 60000, trivia: 25000, conoces: 35000, ojo: 40000, cuento: 90000, emojis: 60000, adivinanza: 75000, prefieres: 30000, prohibida: 75000, basta: 90000 };
const REVISION_BASTA_MS = 60000;
const CIERRE_BASTA_MS = 10000;    // lo que queda para escribir cuando alguien grita ¡BASTA!
const MARGEN_HOJAS_MS = 8000;     // los celulares mandan solos lo escrito al acabarse el tiempo
const MAX_MESAS = 20;
const MESA_CADUCA_MS = 12 * 3600000;     // sin actividad
const MESA_VACIA_CADUCA_MS = 30 * 60000; // creada y nadie entró
// Sin vocales (no se forman palabras) ni 0 y 1 (se confunden con O e I).
const LETRAS_MESA = 'BCDFGHJKLMNPQRSTVWXZ';
const NUMEROS_MESA = '23456789';
const LARGO_PISTA = 40;
const PUNTOS_CARRERA = [150, 125, 100, 75]; // del cuarto en adelante, 75
const JUEGOS_CARRERA = ['emojis', 'adivinanza'];
const JUEGOS_ACTUADOS = ['mimica', 'prohibida']; // una persona actúa o describe; los bots no participan
const LETRAS_BASTA = 'ABCDEFGLMNOPRSTV';
const CATEGORIAS_BASTA = 5;
const LARGO_BASTA = 25;
const EQUIPOS = [['Fuego', '🔥'], ['Mar', '🌊'], ['Selva', '🌿'], ['Rayo', '⚡']];
/** Paquetes de preguntas. La clave es el valor de la columna "paquete" en minúsculas y sin tildes; vacío = general. */
const PAQUETES = ['amigos', 'familia', 'ninos', 'trabajo', 'pareja', 'fiestas'];
const LARGO_CUENTO = 60;
const MAX_NUMERO = 1e12;
const AVANCE_MIX_MS = 18000;     // suspenso (unos 8 s) más 10 s para ver el resultado
const REANUDAR_MIX_MS = 5000;
const EMOJIS = ['😂', '🥁', '🦗', '👏'];
const MARCA_PARTIDA = 'PARTIDA_NUEVA';
const VERSION_CONTENIDO = '2';
const VERSION_LOCAS = '2';       // al cambiarla se reinstalan solo las dos pestañas de Respuestas Locas
const PESTANAS_LOCAS = ['RespuestasLocas_Preguntas', 'RespuestasLocas_Cartas'];
const VERSION_EXTRA = '2';       // pestañas de los juegos agregados después
const PESTANAS_EXTRA = ['MeConoces', 'AlOjo', 'PuroCuento', 'Emojis', 'Adivinanzas', 'QuePrefieres', 'PalabraProhibida', 'Basta'];
const VERSION_PAQUETES = '1';     // al subirla se agregan a la hoja las filas de paquetes que falten
const TIPOS_LOCAS = ['cosa', 'hacer', 'dicho'];
const LARGO_NOMBRE = 14;
const EN_LINEA_MS = 25000;
const LUGAR_LIBRE_MS = 120000;   // tras este tiempo sin señal, otro celular puede retomar el nombre
const MESA_CON_BOTS = 4;
const BOT_ACIERTA_IMPOSTOR = 0.45;
const BOT_ACIERTA_TRIVIA = 0.5;
const BOT_ACIERTA_CUENTO = 0.35;
const BOT_ACIERTA_CARRERA = 0.55;
const BOT_LLENA_BASTA = 0.7;
const AVATARES = ['🦊', '🐙', '🦉', '🐸', '🐼', '🦁', '🐯', '🐨', '🦄', '🐵', '🐧'];
const BOTS = [
  ['Don Tornillo', '🤖'], ['Tía Wifi', '👾'], ['Lady Tostada', '🍞'], ['Señor Pixel', '👽'],
  ['Abuela Turbo', '🚀'], ['Doctor Waffle', '🧇'], ['Sir Calcetín', '🧦'], ['Profe Enchufe', '🔌'],
  ['Chispitas', '⚡'], ['Capitán Queso', '🧀']
];

const FASE_INICIAL = {
  mas: 'VOTING', impostor: 'ROLES', locas: 'PICKING', mimica: 'READY', trivia: 'ANSWERING',
  conoces: 'ANSWERING', ojo: 'ANSWERING', cuento: 'WRITING',
  emojis: 'ANSWERING', adivinanza: 'ANSWERING', prefieres: 'ANSWERING', prohibida: 'READY', basta: 'WRITING'
};
const NOMBRE_JUEGO = {
  mas: 'Más probable', impostor: 'El Impostor', locas: 'Respuestas Locas',
  mimica: 'Mímica', trivia: 'Trivia', conoces: '¿Qué tanto me conoces?', ojo: 'Al Ojo', cuento: 'Puro Cuento',
  emojis: 'Emojis', adivinanza: 'Adivinanzas', prefieres: '¿Qué prefieres?', prohibida: 'Palabra Prohibida', basta: 'Basta'
};

/** Escrituras a Sheets que se ejecutan después de publicar el nuevo estado. */
let pendientes_ = [];

/** Código de la mesa que atiende esta petición. Cada ejecución de Apps Script atiende una sola. */
let mesa_ = '';

/** Paquete de preguntas de esa mesa ('' = general). */
let paquete_ = '';

function usarMesa_(codigo) {
  const c = String(codigo || '').toUpperCase();
  if (c && !/^[A-Z0-9]{6}$/.test(c)) throw sinMesa_();
  mesa_ = c;
}

function k_(clave) {
  return mesa_ ? mesa_ + '_' + clave : clave;
}

function sinMesa_() {
  const err = aviso_('Esa partida no existe o ya terminó. Revisa el código.');
  err.sinMesa = true;
  return err;
}

// ───────────────────────── Entradas HTTP ─────────────────────────

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    usarMesa_(p.sala);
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
    if (b.action === 'crear') return json_({ ok: true, sala: crearMesa_() });
    usarMesa_(b.sala);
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
  return { ok: false, sinMesa: !!(err && err.sinMesa), error: err && err.message ? err.message : String(err) };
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

/** Abre una mesa nueva y borra las que ya nadie usa. */
function crearMesa_() {
  return conCandado_(function () {
    const almacen = PropertiesService.getScriptProperties();
    const cache = CacheService.getScriptCache();
    const props = almacen.getProperties();
    const mesas = JSON.parse(props.MESAS || '{}');
    const ahora = Date.now();
    Object.keys(mesas).forEach(function (c) {
      const quieta = ahora - mesas[c].t;
      if (quieta < (mesas[c].n ? MESA_CADUCA_MS : MESA_VACIA_CADUCA_MS) || cache.get(c + '_PANTALLA')) return;
      Object.keys(props).forEach(function (k) { if (k.indexOf(c + '_') === 0) almacen.deleteProperty(k); });
      cache.removeAll([c + '_ST', c + '_REAC']);
      delete mesas[c];
    });
    if (Object.keys(mesas).length >= MAX_MESAS) {
      throw aviso_('Ya hay ' + MAX_MESAS + ' partidas abiertas. Prueba de nuevo en un rato.');
    }
    do {
      const letras = LETRAS_MESA.split('');
      const numeros = NUMEROS_MESA.split('');
      mesa_ = mezclar_([letras, letras, letras, numeros, numeros, numeros].map(azar_)).join('');
    } while (mesas[mesa_]);
    mesas[mesa_] = { t: ahora, n: 0 };
    almacen.setProperty('MESAS', JSON.stringify(mesas));
    guardar_(estadoNuevo_());
    return mesa_;
  });
}

/** Lee desde PropertiesService. Llamar siempre con el candado tomado. */
function cargar_() {
  const props = PropertiesService.getScriptProperties().getProperties();
  if (props.CONTENIDO !== VERSION_CONTENIDO) {
    // Primera vez con esta versión: instala el banco de contenido y empieza una partida limpia.
    instalar_(true);
    PropertiesService.getScriptProperties().setProperties({ CONTENIDO: VERSION_CONTENIDO, LOCAS: VERSION_LOCAS, EXTRA: VERSION_EXTRA });
    props.LOCAS = VERSION_LOCAS;
    props.EXTRA = VERSION_EXTRA;
    props.PAQUETES = '';
  }
  if (props.EXTRA !== VERSION_EXTRA) {
    instalar_(false, PESTANAS_EXTRA);
    PropertiesService.getScriptProperties().setProperty('EXTRA', VERSION_EXTRA);
  }
  const locasNuevas = props.LOCAS !== VERSION_LOCAS;
  if (locasNuevas) {
    instalar_(true, PESTANAS_LOCAS);
    PropertiesService.getScriptProperties().setProperty('LOCAS', VERSION_LOCAS);
  }
  if (props.PAQUETES !== VERSION_PAQUETES || locasNuevas) {
    instalarPaquetes_();
    PropertiesService.getScriptProperties().setProperty('PAQUETES', VERSION_PAQUETES);
  }
  const partes = Number(props[k_('ST_N')] || 0);
  if (!partes) {
    if (mesa_) throw sinMesa_();
    return estadoNuevo_();
  }
  let texto = '';
  for (let i = 0; i < partes; i++) texto += props[k_('ST_' + i)] || '';
  try {
    // Completa los campos que falten si la partida empezó con una versión anterior.
    return Object.assign({ cartasUsadas: [], joined: [], paused: [] }, JSON.parse(texto), locasNuevas ? { cartasUsadas: [] } : {});
  } catch (err) {
    console.error('Estado ilegible, se crea uno nuevo.');
    return estadoNuevo_();
  }
}

/** Guarda en trozos de 3000 caracteres: cada propiedad admite 9 KB como máximo. */
function guardar_(st) {
  st.v = Math.max((st.v || 0) + 1, Date.now());
  const texto = JSON.stringify(st);
  const datos = {};
  let n = 0;
  for (let i = 0; i < texto.length; i += 3000) datos[k_('ST_' + n++)] = texto.slice(i, i + 3000);
  datos[k_('ST_N')] = String(n);
  const almacen = PropertiesService.getScriptProperties();
  if (mesa_) anotarActividad_(almacen, datos, st);
  almacen.setProperties(datos);
  CacheService.getScriptCache().put(k_('ST'), texto, 21600);
}

/** Apunta cuándo se usó la mesa (cada 5 minutos basta) para saber cuáles borrar. */
function anotarActividad_(almacen, datos, st) {
  const mesas = JSON.parse(almacen.getProperty('MESAS') || '{}');
  const personas = st.players.filter(function (p) { return !p.bot; }).length;
  const m = mesas[mesa_];
  if (m && !!m.n === !!personas && Date.now() - m.t < 300000) return;
  mesas[mesa_] = { t: Date.now(), n: personas };
  datos.MESAS = JSON.stringify(mesas);
}

function mutar_(fn) {
  return conCandado_(function () {
    pendientes_ = [];
    const st = cargar_();
    paquete_ = st.paquete || '';
    if (fn(st) !== false) {
      repartirEquipos_(st);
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
  const guardado = CacheService.getScriptCache().get(k_('ST'));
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
  return !!(st.r && st.r.endsAt && Date.now() > st.r.endsAt + (st.game === 'basta' && st.phase === 'WRITING' ? MARGEN_HOJAS_MS : MARGEN_CIERRE_MS));
}

function estadoNuevo_() {
  return {
    v: 0, game: null, phase: 'LOBBY', rid: 0, ronda: 0,
    players: [], joined: [], paused: [], ultimoActor: null, cartasUsadas: [], r: null, podio: null
  };
}

// ───────────────────────── Vistas (qué ve cada quien) ─────────────────────────

function leerVista_(role, playerId) {
  if (role === 'host') {
    // Mientras haya una pantalla abierta, la mesa no se borra.
    if (mesa_) CacheService.getScriptCache().put(k_('PANTALLA'), String(Date.now()), 600);
    return vistaHost_(leerEstado_());
  }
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
  const todo = CacheService.getScriptCache().getAll(claves.concat(k_('REAC'), k_('PANTALLA')));
  todo.REAC = todo[k_('REAC')];
  todo.PANTALLA = todo[k_('PANTALLA')];
  return todo;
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
      pub.pistas = pistasVisibles_(st);
    }
    if (st.game === 'locas') {
      pub.pregunta = r.pregunta;
      if (st.phase === 'VOTING') {
        pub.respuestas = r.subs.map(function (s) { return s.texto; });
        pub.lectura = r.lectura || null;
      }
    }
    if (esActuado_(st.game)) Object.assign(pub, vistaActuado_(st));
    if (st.game === 'prefieres') pub.opciones = r.opciones;
    if (st.game === 'basta') Object.assign(pub, vistaBasta_(st));
    if (st.game === 'trivia') {
      pub.categoria = r.categoria;
      pub.pregunta = r.pregunta;
      pub.opciones = r.opciones;
    }
    if (st.game === 'conoces') {
      pub.sobre = r.sobre;
      pub.pregunta = r.pregunta;
      pub.opciones = r.opciones;
    }
    if (st.game === 'ojo') {
      pub.pregunta = r.pregunta;
      pub.unidad = r.unidad;
    }
    if (st.game === 'cuento') {
      pub.pregunta = r.pregunta;
      if (st.phase === 'VOTING') pub.respuestas = r.subs.map(function (s) { return s.texto; });
    }
    if (esCarrera_(st)) Object.assign(pub, vistaCarrera_(st));
    if (fin) pub.res = r.res;
  }

  return {
    ok: true, now: Date.now(), v: st.v, game: st.game, phase: st.phase, rid: st.rid, ronda: st.ronda,
    players: st.players.map(function (p) {
      return {
        id: p.id, nombre: p.nombre, avatar: p.avatar, audio: p.audio, puntos: p.puntos,
        joined: st.joined.indexOf(p.id) >= 0, paused: st.paused.indexOf(p.id) >= 0,
        bot: !!p.bot,
        online: enLinea_(vistos, p)
      };
    }),
    control: control ? control.id : null, sonido: sonido_(st), plan: vistaPlan_(st),
    equipos: st.equipos || null, paquete: st.paquete || '',
    r: pub, podio: st.phase === 'PODIUM' ? st.podio : null,
    reacciones: vistos.REAC ? JSON.parse(vistos.REAC) : [],
    avisoHoja: !!st.avisoHoja
  };
}

function esActuado_(juego) {
  return JUEGOS_ACTUADOS.indexOf(juego) >= 0;
}

function equipoDe_(st, id) {
  return st.equipos && st.equipos.de[id] !== undefined ? st.equipos.de[id] : -1;
}

/** Compañeros de equipo de quien actúa, o vacío si no hay equipos o está solo en el suyo. */
function companeros_(st) {
  const r = st.r;
  const mio = equipoDe_(st, r.actor);
  return mio < 0 ? [] : r.jugadores.filter(function (id) { return id !== r.actor && equipoDe_(st, id) === mio; });
}

/** Quiénes vigilan en Palabra Prohibida: el equipo contrario o, sin equipos, una persona. */
function jueces_(st) {
  const r = st.r;
  if (st.game !== 'prohibida') return [];
  const mios = companeros_(st);
  if (mios.length) return r.jugadores.filter(function (id) { return id !== r.actor && mios.indexOf(id) < 0; });
  return r.jugadores.length < 3 ? [] : [r.jugadores[(r.jugadores.indexOf(r.actor) + 1) % r.jugadores.length]];
}

function aciertos_(r) {
  return r.marcas.filter(function (m) { return m === 'si'; }).length;
}

/** Mímica y Palabra Prohibida: lo que puede ver cualquiera (nunca las palabras). */
function vistaActuado_(st) {
  const r = st.r;
  const jueces = jueces_(st);
  const mios = companeros_(st);
  return {
    actor: r.actor, aciertos: aciertos_(r), jueces: jueces, porEquipo: mios.length > 0,
    adivinan: mios.length ? mios : r.jugadores.filter(function (id) { return id !== r.actor && jueces.indexOf(id) < 0; })
  };
}

function vistaBasta_(st) {
  const r = st.r;
  const pub = { letra: r.letra, cats: r.cats, basta: r.basta || null };
  if (st.phase === 'REVIEW') pub.tablero = r.tablero;
  return pub;
}

/** Pistas de El Impostor que ya se pueden leer: las escritas por personas y las de bots que ya hablaron. */
function pistasVisibles_(st) {
  const r = st.r;
  const out = {};
  Object.keys(r.pistas).forEach(function (id) {
    if (!esBot_(st, id) || r.vistos.indexOf(id) >= 0) out[id] = r.pistas[id];
  });
  return out;
}

function esCarrera_(st) {
  return JUEGOS_CARRERA.indexOf(st.game) >= 0;
}

/** Emojis y Adivinanzas: la ayuda crece con el tiempo (letras en blanco y luego las iniciales). */
function vistaCarrera_(st) {
  const r = st.r;
  const pub = { categoria: r.categoria, pregunta: r.pregunta, ayuda: null };
  if (st.phase !== 'REVEAL') {
    const pasado = 1 - (r.endsAt - Date.now()) / r.total;
    if (pasado > 0.35) {
      pub.ayuda = r.acepta[0].split(' ').map(function (p) {
        return p.split('').map(function (c, i) {
          return !/[\p{L}\p{N}]/u.test(c) || (i === 0 && pasado > 0.65) ? c : '_';
        }).join(' ');
      }).join('   ');
    }
  }
  return pub;
}

function vistaJugador_(st, id) {
  const vistos = vistos_(st);
  const control = controlDe_(st);
  const base = {
    ok: true, now: Date.now(), v: st.v, game: st.game, phase: st.phase, rid: st.rid,
    players: st.players.map(function (p) {
      return {
        id: p.id, nombre: p.nombre, avatar: p.avatar, puntos: p.puntos, bot: !!p.bot,
        joined: st.joined.indexOf(p.id) >= 0, paused: st.paused.indexOf(p.id) >= 0,
        online: p.id === id || enLinea_(vistos, p)
      };
    }),
    control: control ? control.id : null, plan: vistaPlan_(st),
    equipos: st.equipos || null, paquete: st.paquete || '',
    // Sin una pantalla principal abierta, los celulares marcan su propio ritmo.
    pantalla: Date.now() - Number(vistos.PANTALLA || 0) < EN_LINEA_MS,
    reacciones: vistos.REAC ? JSON.parse(vistos.REAC) : [],
    podio: st.phase === 'PODIUM' ? st.podio : null,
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
    pub.orden = r.orden;
    pub.pistas = pistasVisibles_(st);
    pub.miPista = valor_(r.pistas, id);
    pub.largo = LARGO_PISTA;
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
  if (esActuado_(st.game)) {
    Object.assign(pub, vistaActuado_(st));
    pub.soyActor = r.actor === id;
    pub.soyJuez = pub.jueces.indexOf(id) >= 0;
    if ((pub.soyActor || pub.soyJuez) && st.phase === 'ACTING') {
      pub.faltas = r.marcas.filter(function (m) { return m === 'falta'; }).length;
      // Se adelantan las siguientes palabras para que el cambio sea instantáneo en el celular.
      pub.idx = r.idx;
      pub.palabras = [0, 1, 2, 3].map(function (n) {
        const w = r.palabras[(r.idx + n) % r.palabras.length];
        return { categoria: w.categoria, palabra: w.palabra, no: w.no };
      });
    }
  }
  if (st.game === 'prefieres') {
    pub.opciones = r.opciones;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'basta') {
    Object.assign(pub, vistaBasta_(st));
    pub.largo = LARGO_BASTA;
    if (st.phase === 'WRITING') pub.miTexto = r.hojas[id] ? true : null;
    if (st.phase === 'REVIEW') pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'trivia') {
    pub.categoria = r.categoria;
    pub.pregunta = r.pregunta;
    pub.opciones = r.opciones;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'conoces') {
    pub.sobre = r.sobre;
    pub.pregunta = r.pregunta;
    pub.opciones = r.opciones;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'ojo') {
    pub.pregunta = r.pregunta;
    pub.unidad = r.unidad;
    pub.miVoto = valor_(r.votos, id);
  }
  if (st.game === 'cuento') {
    pub.pregunta = r.pregunta;
    if (st.phase === 'WRITING') {
      pub.largo = LARGO_CUENTO;
      pub.miTexto = valor_(r.textos, id);
    } else if (st.phase === 'VOTING') {
      pub.respuestas = r.subs.map(function (s) { return { texto: s.texto, mia: s.ids.indexOf(id) >= 0 }; });
      pub.miVoto = valor_(r.votos, id);
    }
  }
  if (esCarrera_(st)) {
    Object.assign(pub, vistaCarrera_(st));
    pub.miVoto = valor_(r.votos, id); // true: acertó; false: se rindió
  }
  if (fin) {
    pub.res = r.res; // quien juega a distancia ve el resultado completo en su celular
    pub.gane = r.res.puntos[id] || 0;
    if (st.game === 'trivia') pub.correcta = r.res.correcta;
    if (st.game === 'impostor') pub.atrapado = r.res.atrapado;
    if (st.game === 'conoces') pub.elegida = r.res.elegida;
    if (st.game === 'ojo') pub.correcta = r.res.correcta;
    if (st.game === 'cuento') pub.verdad = r.res.verdad;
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
      st.plan = { mix: true, i: 0, cola: colaMix_(st, rondas_(b.rondas), b.juegos) };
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
    case 'paquete':
      if (st.phase !== 'LOBBY' || (b.valor && PAQUETES.indexOf(b.valor) < 0)) return false;
      st.paquete = b.valor || '';
      return;
    case 'equipos': {
      if (st.phase !== 'LOBBY') return false;
      const n = Math.min(EQUIPOS.length, Math.round(Number(b.n)) || 0);
      st.equipos = n < 2 ? null : {
        lista: EQUIPOS.slice(0, n).map(function (e, i) {
          const antes = st.equipos && st.equipos.lista[i];
          return { nombre: antes ? antes.nombre : e[0], icono: e[1], puntos: 0 };
        }),
        de: {}
      };
      st.turnoEq = {};
      return;
    }
    case 'revolver':
      if (st.phase !== 'LOBBY' || !st.equipos) return false;
      st.equipos.de = {};
      return;
    case 'moverEquipo':
      return cambiarEquipo_(st, b.target, equipoDe_(st, b.target) + 1);
    case 'nombreEquipo': {
      const e = st.equipos && st.equipos.lista[b.i];
      if (!e) return false;
      const nombre = limpiarTexto_(b.texto, LARGO_NOMBRE);
      if (!claveNombre_(nombre)) throw aviso_('Escribe un nombre para el equipo.');
      if (st.equipos.lista.some(function (x) { return x !== e && claveNombre_(x.nombre) === claveNombre_(nombre); })) throw aviso_('Ya hay un equipo con ese nombre.');
      e.nombre = nombre;
      return;
    }
    case 'pausa':
      if (!vigente || st.phase !== 'REVEAL' || !st.plan || !st.plan.mix) return false;
      st.r.pausa = !!b.valor;
      st.r.sigueEn = b.valor ? null : Date.now() + REANUDAR_MIX_MS;
      return;
    case 'advance':
      if (!vigente || !st.r || st.phase === 'REVEAL') return false;
      if (st.game === 'basta' && st.phase === 'WRITING' && st.r.endsAt > Date.now() + CIERRE_BASTA_MS) {
        // Unos segundos para que los celulares manden lo que ya estaba escrito.
        apurarBasta_(st.r);
        return;
      }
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
      if (st.equipos) st.equipos.lista.forEach(function (e) { e.puntos = 0; });
      st.cartasUsadas = [];
      st.game = null; st.phase = 'LOBBY'; st.r = null; st.podio = null; st.plan = null;
      st.ronda = 0; st.rid++; st.ultimoActor = null; st.paused = [];
      st.joined = []; // los celulares que sigan abiertos se vuelven a unir solos
      pendientes_.push(function () {
        escribirJugadores_(st.players);
        anotarHistorial_([new Date(), MARCA_PARTIDA, '', '']);
      });
      return;
    default:
      throw aviso_('Acción no válida.');
  }
}

/** Solo entre partidas: a media ronda cambiaría quién adivina y a quién le tocan los puntos. */
function cambiarEquipo_(st, id, a) {
  if (st.phase !== 'LOBBY' || equipoDe_(st, id) < 0 || !Number.isInteger(a) || a < 0) return false;
  st.equipos.de[id] = a % st.equipos.lista.length;
}

/** Quien no tenga equipo entra al que tenga menos gente. */
function repartirEquipos_(st) {
  const eq = st.equipos;
  if (!eq) return;
  Object.keys(eq.de).forEach(function (id) {
    if (!st.players.some(function (p) { return p.id === id; })) delete eq.de[id];
  });
  const cuantos = eq.lista.map(function (_, i) {
    return st.joined.filter(function (id) { return eq.de[id] === i; }).length;
  });
  const sin = st.players.filter(function (p) { return st.joined.indexOf(p.id) >= 0 && eq.de[p.id] === undefined; });
  // Primero las personas, para que los bots no dejen a todas juntas.
  mezclar_(sin.filter(function (p) { return !p.bot; })).concat(sin.filter(function (p) { return p.bot; })).forEach(function (p) {
    const i = cuantos.indexOf(Math.min.apply(null, cuantos));
    eq.de[p.id] = i;
    cuantos[i]++;
  });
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
  if (b.action === 'equipo') return cambiarEquipo_(st, id, b.valor);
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
    if (st.phase !== 'ACTING' || llegada > r.endsAt + MARGEN_CIERRE_MS) return false;
    if (b.falta) {
      // Quien vigila ve la palabra con un poco de retraso: también puede anular la que acaba de pasar.
      if (st.game !== 'prohibida' || (r.actor !== id && jueces_(st).indexOf(id) < 0)) return false;
      if (b.idx === r.idx - 1 && r.marcas[b.idx] !== 'falta') { r.marcas[b.idx] = 'falta'; return; }
    } else if (r.actor !== id) return false;
    if (b.idx !== r.idx) return false;
    r.marcas.push(b.falta ? 'falta' : b.ok ? 'si' : 'no');
    r.idx++;
    return;
  }
  if (b.action === 'pista') {
    // Para jugar El Impostor a distancia: la pista se escribe en vez de decirse.
    if (st.game !== 'impostor' || st.phase !== 'ROLES' || r.pistas[id]) return false;
    const pista = limpiarTexto_(b.texto, LARGO_PISTA);
    if (!claveNombre_(pista)) throw aviso_('Escribe una pista corta.');
    // Al impostor no se le avisa: así no se entera de que dio con la palabra.
    if (id !== r.impostor && claveNombre_(pista).indexOf(claveNombre_(r.palabra)) >= 0) throw aviso_('No puedes decir la palabra.');
    r.pistas[id] = pista;
    if (r.vistos.indexOf(id) < 0) r.vistos.push(id);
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
  if (st.game === 'basta' && st.phase === 'WRITING') {
    if (r.hojas[id]) return false;
    const hoja = r.cats.map(function (_, i) { return limpiarTexto_(Array.isArray(v) ? v[i] : '', LARGO_BASTA); });
    if (b.basta && !r.basta) {
      const mal = hoja.findIndex(function (t) { return !empiezaCon_(t, r.letra); });
      if (mal >= 0) throw aviso_('Para gritar ¡BASTA! falta "' + r.cats[mal] + '" con ' + r.letra + '.');
      r.basta = id;
      apurarBasta_(r);
    }
    r.hojas[id] = hoja;
    revisarAvance_(st);
    return;
  }
  if (st.phase === 'REVIEW') {
    if (r.votos[id] !== undefined || !Array.isArray(v)) return false;
    // Cada tachón es "categoría:jugador". Las propias no se pueden tachar.
    const validas = r.tablero.reduce(function (todas, f, i) {
      return todas.concat(f.celdas.filter(function (c) { return c.id !== id; }).map(function (c) { return i + ':' + c.id; }));
    }, []);
    r.votos[id] = validas.filter(function (x) { return v.indexOf(x) >= 0; });
    revisarAvance_(st);
    return;
  }
  if (st.phase === 'WRITING') {
    if (r.textos[id] !== undefined) return false;
    const texto = limpiarCuento_(v);
    if (!claveNombre_(texto)) throw aviso_('Escribe una respuesta inventada.');
    if (claveNombre_(texto) === claveNombre_(r.verdad)) throw aviso_('¡Esa es la verdadera! Inventa otra para engañarlos.');
    r.textos[id] = texto;
    revisarAvance_(st);
    return;
  }
  if (st.phase !== 'VOTING' && st.phase !== 'ANSWERING') return false;
  if (r.votos[id] !== undefined) return false;
  if (st.game === 'mas' && r.jugadores.indexOf(v) < 0) return false;
  if (st.game === 'impostor' && (r.jugadores.indexOf(v) < 0 || v === id)) return false;
  if (st.game === 'locas' && (!r.subs[v] || r.subs[v].id === id)) return false;
  if ((st.game === 'trivia' || st.game === 'conoces') && ['A', 'B', 'C', 'D'].indexOf(v) < 0) return false;
  if (st.game === 'prefieres' && v !== 'A' && v !== 'B') return false;
  if (st.game === 'cuento' && (!r.subs[v] || r.subs[v].ids.indexOf(id) >= 0)) return false;
  if (st.game === 'ojo' && (typeof v !== 'number' || !isFinite(v) || v < 0 || v > MAX_NUMERO)) {
    throw aviso_('Escribe un número válido.');
  }
  if (esCarrera_(st)) {
    if (llegada > r.endsAt + MARGEN_CIERRE_MS) return false;
    if (v !== false && !aciertaTexto_(v, r.acepta)) throw aviso_('No es esa. ¡Sigue intentando!');
    r.votos[id] = v !== false;
    r.ts[id] = llegada;
    revisarAvance_(st);
    return;
  }
  r.votos[id] = v;
  r.ts[id] = llegada;
  revisarAvance_(st);
}

/** Mismo formato para todas, para que la escritura no delate a nadie. */
function limpiarCuento_(v) {
  return limpiarTexto_(v, LARGO_CUENTO);
}

function limpiarTexto_(v, largo) {
  const t = String(v === null || v === undefined ? '' : v).normalize('NFC').replace(/\s+/g, ' ').trim()
    .slice(0, largo).replace(/[.\s]+$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** ¿Empieza con la letra? Vale con artículo o sin él: "La Paz" sirve para la L y para la P. */
function empiezaCon_(texto, letra) {
  const l = letra.toLowerCase();
  return [texto, texto.replace(/^(el|la|los|las|un|una|unos|unas)\s+/i, '')].some(function (t) { return claveNombre_(t).charAt(0) === l; });
}

/** Compara sin tildes, mayúsculas ni artículos, y perdona una o dos letras mal en respuestas largas. */
function aciertaTexto_(v, acepta) {
  const dicho = sinArticulo_(String(v === null || v === undefined ? '' : v).slice(0, 100));
  if (!dicho) return false;
  return acepta.some(function (a) {
    const bien = sinArticulo_(a);
    const margen = bien.length >= 9 ? 2 : bien.length >= 5 ? 1 : 0;
    return Math.abs(bien.length - dicho.length) <= margen && distancia_(bien, dicho) <= margen;
  });
}

function sinArticulo_(t) {
  const corto = String(t).trim().replace(/^(es\s+)?((el|la|los|las|un|una|unos|unas)\s+)?/i, '');
  return claveNombre_(corto) || claveNombre_(t);
}

function distancia_(a, b) {
  let fila = Array.from({ length: b.length + 1 }, function (_, j) { return j; });
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return fila[b.length];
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
    if (mesa_ && !props.getProperty(k_('ST_N'))) throw sinMesa_();
    const todas = JSON.parse(props.getProperty(k_('REAC')) || '[]');
    const lista = todas.filter(function (x) { return ahora - x.t < 10000; });
    const reciente = lista.some(function (x) {
      return x.p === b.playerId && ahora - x.t < COOLDOWN_REACCION_MS;
    });
    if (reciente) return { ok: true, espera: true };
    lista.push({ k: Utilities.getUuid().slice(0, 8), p: String(b.playerId).slice(0, 20), e: b.emoji, t: ahora });
    const texto = JSON.stringify(lista.slice(-25));
    props.setProperty(k_('REAC'), texto);
    CacheService.getScriptCache().put(k_('REAC'), texto, 60);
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
function colaMix_(st, vueltas, elegidos) {
  const juegos = Object.keys(FASE_INICIAL).filter(function (j) {
    return (!esActuado_(j) || humanos_(st) >= 2) && (!Array.isArray(elegidos) || elegidos.indexOf(j) >= 0);
  });
  if (juegos.length < 2) throw aviso_('Elige al menos 2 juegos para el mix.');
  let cola = [];
  // La última vale doble: conviene que no sea un juego donde solo suma quien actúa.
  for (let intento = 0; intento < 200; intento++) {
    cola = [];
    let bien = true;
    for (let v = 0; v < vueltas; v++) {
      const vuelta = mezclar_(juegos);
      if (vuelta[0] === cola[cola.length - 1]) bien = false;
      cola = cola.concat(vuelta);
    }
    if (bien && !esActuado_(cola[cola.length - 1])) break;
  }
  return cola;
}

/** Posición de la siguiente ronda, o -1 si ya terminó. Salta Mímica y Palabra Prohibida si ya no alcanza la gente. */
function siguienteDelPlan_(st) {
  for (let i = st.plan.i + 1; i < st.plan.cola.length; i++) {
    if (!esActuado_(st.plan.cola[i]) || humanos_(st) >= 2) return i;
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
  repartirEquipos_(st);
  const jugadores = activos_(st).filter(function (p) { return !esActuado_(st.game) || !p.bot; })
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
  } else if (esActuado_(st.game)) {
    r.actor = siguienteEnTurno_(st, jugadores, 'ultimoActor');
    r.marcas = [];
    r.idx = 0;
  } else if (st.game === 'prefieres') {
    const f = tomar_('QuePrefieres', 1, true)[0];
    r.opciones = { A: f.opcion_a, B: f.opcion_b };
    r.pregunta = f.opcion_a + ' o ' + f.opcion_b;
    reloj_(r, DURACION_MS.prefieres);
  } else if (st.game === 'basta') {
    const filas = tomar_('Basta', CATEGORIAS_BASTA, true);
    r.letra = letraNueva_(st);
    r.pregunta = 'Letra ' + r.letra;
    r.cats = filas.map(function (f) { return f.categoria; });
    r.hojas = {};
    r.deBots = {};
    jugadores.filter(function (id) { return esBot_(st, id); }).forEach(function (id) {
      r.deBots[id] = filas.map(function (f) {
        const sirven = String(f.ejemplos || '').split(',').map(function (x) { return x.trim(); })
          .filter(function (x) { return x && empiezaCon_(x, r.letra); });
        return sirven.length && Math.random() < BOT_LLENA_BASTA ? azar_(sirven) : '';
      });
    });
    reloj_(r, DURACION_MS.basta);
  } else if (st.game === 'trivia') {
    const f = tomar_('Trivia', 1, true)[0];
    r.categoria = f.categoria;
    r.pregunta = f.pregunta;
    r.opciones = { A: f.opcion_a, B: f.opcion_b, C: f.opcion_c, D: f.opcion_d };
    r.correcta = f.correcta.trim().toUpperCase().charAt(0);
    reloj_(r, DURACION_MS.trivia);
  } else if (st.game === 'conoces') {
    // Se habla de una persona real: los bots solo adivinan.
    const personas = jugadores.filter(function (id) { return !esBot_(st, id); });
    const f = tomar_('MeConoces', 1, true)[0];
    r.sobre = siguienteEnTurno_(st, personas, 'ultimoSobre');
    anotarTurno_(st, 'ultimoSobre', r.sobre);
    r.pregunta = f.pregunta;
    r.opciones = { A: f.opcion_a, B: f.opcion_b, C: f.opcion_c, D: f.opcion_d };
    reloj_(r, DURACION_MS.conoces);
  } else if (st.game === 'ojo') {
    const f = tomar_('AlOjo', 1, true)[0];
    const n = Number(String(f.respuesta).replace(',', '.'));
    if (!isFinite(n)) throw aviso_('En la pestaña AlOjo, la fila ' + f._fila + ' no tiene un número en "respuesta".');
    r.pregunta = f.pregunta;
    r.unidad = f.unidad;
    r.correcta = n;
    reloj_(r, DURACION_MS.ojo);
  } else if (st.game === 'cuento') {
    const f = tomar_('PuroCuento', 1, true)[0];
    r.pregunta = f.pregunta;
    r.verdad = limpiarCuento_(f.verdad);
    r.mentiras = mezclar_(String(f.mentiras).split('|').map(limpiarCuento_).filter(function (x) { return x; }));
    r.textos = {};
    reloj_(r, DURACION_MS.cuento);
  } else if (esCarrera_(st)) {
    const f = tomar_(st.game === 'emojis' ? 'Emojis' : 'Adivinanzas', 1, true)[0];
    r.categoria = f.categoria || '';
    r.pregunta = f.pregunta;
    r.acepta = [f.respuesta].concat(String(f.tambien || '').split('|')).map(function (x) { return x.trim(); })
      .filter(function (x) { return x; });
    reloj_(r, DURACION_MS[st.game]);
  }
  st.r = r;
  st.podio = null;
  st.phase = FASE_INICIAL[st.game];
  st.rid++;
  st.ronda++;
  if (!esActuado_(st.game)) programarBots_(st);
}

/** Deja solo los últimos segundos para terminar de escribir, también a los bots. */
function apurarBasta_(r) {
  const fin = Date.now() + CIERRE_BASTA_MS;
  if (r.endsAt > fin) { r.total = CIERRE_BASTA_MS; r.endsAt = fin; }
  Object.keys(r.bots).forEach(function (x) { r.bots[x] = Math.min(r.bots[x], Date.now() + 1000 + Math.random() * 5000); });
}

/** Letra para Basta, sin repetir hasta que se acaben. */
function letraNueva_(st) {
  let libres = LETRAS_BASTA.split('').filter(function (l) { return (st.letras || []).indexOf(l) < 0; });
  if (!libres.length) { st.letras = []; libres = LETRAS_BASTA.split(''); }
  const l = azar_(libres);
  st.letras = (st.letras || []).concat(l);
  return l;
}

function reloj_(r, ms) {
  r.total = ms;
  r.endsAt = Date.now() + ms + MARGEN_INICIO_MS;
}

/** Quiénes deben responder en la fase actual (sin contar a los jugadores en pausa). */
function esperados_(st) {
  const r = st.r;
  if (!r || st.phase === 'REVEAL') return [];
  if (esActuado_(st.game)) return st.phase === 'READY' ? [r.actor] : [];
  return r.jugadores.filter(function (id) {
    if (st.paused.indexOf(id) >= 0) return false;
    if (st.phase === 'REVIEW') return !esBot_(st, id);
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
  if (st.phase === 'WRITING') return Object.keys(st.game === 'basta' ? r.hojas : r.textos);
  return Object.keys(r.votos);
}

function revisarAvance_(st) {
  if (['VOTING', 'PICKING', 'ANSWERING', 'WRITING', 'REVIEW'].indexOf(st.phase) < 0) return;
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
  } else if (st.phase === 'WRITING' && st.game === 'basta') {
    r.tablero = armarTablero_(r);
    if (r.tablero.some(function (f) { return f.celdas.some(function (c) { return !c.mala; }); })) {
      reloj_(r, REVISION_BASTA_MS);
      st.phase = 'REVIEW';
    } else cerrarRonda_(st, motivo);
  } else if (st.phase === 'WRITING') {
    r.subs = armarCuentos_(r);
    r.endsAt = null; r.total = null;
    st.phase = 'VOTING';
  } else if (st.phase === 'READY') {
    r.palabras = tomar_(st.game === 'mimica' ? 'Mimica' : 'PalabraProhibida', PALABRAS_POR_TURNO, false).map(function (f) {
      return {
        _fila: f._fila, categoria: f.categoria, palabra: f.palabra,
        no: f.prohibidas ? f.prohibidas.split(',').map(function (x) { return x.trim(); }) : undefined
      };
    });
    anotarTurno_(st, 'ultimoActor', r.actor);
    reloj_(r, DURACION_MS[st.game]);
    st.phase = 'ACTING';
  } else if (st.phase !== 'REVEAL') {
    cerrarRonda_(st, motivo);
  }
  if (st.phase === 'VOTING') programarBots_(st);
}

/** Junta la verdad con lo que inventó la mesa; si faltan opciones, agrega mentiras de la casa. */
function armarCuentos_(r) {
  const subs = [{ texto: r.verdad, ids: [], verdad: true }];
  const buscar = function (texto) {
    return subs.filter(function (s) { return claveNombre_(s.texto) === claveNombre_(texto); })[0];
  };
  Object.keys(r.textos).forEach(function (id) {
    const igual = buscar(r.textos[id]);
    if (igual) igual.ids.push(id); // dos personas inventaron lo mismo: comparten la opción
    else subs.push({ texto: r.textos[id], ids: [id] });
  });
  r.mentiras.forEach(function (m) {
    if (subs.length < 4 && !buscar(m)) subs.push({ texto: m, ids: [] });
  });
  return mezclar_(subs);
}

/** Todas las respuestas de Basta por categoría; las que no empiezan con la letra ya van anuladas. */
function armarTablero_(r) {
  Object.keys(r.deBots).forEach(function (id) { if (!r.hojas[id]) r.hojas[id] = r.deBots[id]; });
  return r.cats.map(function (cat, i) {
    return {
      cat: cat,
      celdas: r.jugadores.filter(function (id) { return r.hojas[id] && r.hojas[id][i]; }).map(function (id) {
        return { id: id, texto: r.hojas[id][i], mala: !empiezaCon_(r.hojas[id][i], r.letra) };
      })
    };
  });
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

  if (esActuado_(st.game)) {
    const n = aciertos_(r);
    res.actor = r.actor;
    res.faltas = r.marcas.filter(function (m) { return m === 'falta'; }).length;
    res.palabras = r.marcas.map(function (m, i) { return m === 'si' ? r.palabras[i % r.palabras.length].palabra : ''; })
      .filter(function (x) { return x; });
    const gano = Math.max(0, n * 100 - res.faltas * 50);
    if (gano) sumar(r.actor, gano);
    const cual = st.game === 'mimica' ? 'actor' : 'describe';
    stats[cual] = {};
    stats[cual][r.actor] = n;
    if (r.palabras) {
      const usadas = r.palabras.slice(0, r.idx + 1);
      const pestana = st.game === 'mimica' ? 'Mimica' : 'PalabraProhibida';
      pendientes_.push(function () { marcarUsadas_(pestana, usadas); });
    }
    resumen = res.palabras.join(', ');
  }

  if (st.game === 'prefieres') {
    const c = contar_(r.votos, ['A', 'B']);
    res.votos = r.votos;
    res.conteo = c;
    res.mayoria = c.A === c.B ? null : c.A > c.B ? 'A' : 'B'; // null: empate (o nadie votó)
    res.acertaron = Object.keys(r.votos).filter(function (id) { return r.votos[id] === res.mayoria; });
    stats.mayoria = {};
    Object.keys(r.votos).forEach(function (id) { if (!res.mayoria) sumar(id, 50); });
    res.acertaron.forEach(function (id) { sumar(id, 100); stats.mayoria[id] = 1; });
  }

  if (st.game === 'basta') {
    res.letra = r.letra;
    res.basta = r.basta || null;
    res.acertaron = [];
    stats.unica = {};
    res.tablero = (r.tablero || armarTablero_(r)).map(function (f, i) {
      const celdas = f.celdas.map(function (c) {
        // La anula más de la mitad de quienes revisaron, sin contar a quien la escribió.
        const jurado = Object.keys(r.votos).filter(function (id) { return id !== c.id; });
        const contra = jurado.filter(function (id) { return r.votos[id].indexOf(i + ':' + c.id) >= 0; }).length;
        return { id: c.id, texto: c.texto, mala: c.mala || contra * 2 > jurado.length };
      });
      celdas.forEach(function (c) {
        if (c.mala) { c.puntos = 0; return; }
        const iguales = celdas.filter(function (x) { return !x.mala && sinArticulo_(x.texto) === sinArticulo_(c.texto); }).length;
        c.puntos = iguales > 1 ? 25 : 50;
        sumar(c.id, c.puntos);
        if (iguales === 1) stats.unica[c.id] = (stats.unica[c.id] || 0) + 1;
      });
      return { cat: f.cat, celdas: celdas };
    });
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

  if (st.game === 'conoces') {
    res.sobre = r.sobre;
    res.votos = r.votos;
    res.elegida = valor_(r.votos, r.sobre); // null: no contestó, ronda sin puntos
    res.acertaron = Object.keys(r.votos).filter(function (id) {
      return id !== r.sobre && res.elegida !== null && r.votos[id] === res.elegida;
    });
    stats.lector = {};
    res.acertaron.forEach(function (id) { sumar(id, 100); stats.lector[id] = 1; });
    if (res.acertaron.length) sumar(r.sobre, Math.min(200, res.acertaron.length * 50));
  }

  if (st.game === 'ojo') {
    res.correcta = r.correcta;
    res.unidad = r.unidad;
    res.lista = Object.keys(r.votos).map(function (id) {
      return { id: id, valor: r.votos[id], dif: Math.abs(r.votos[id] - r.correcta) };
    }).sort(function (a, b) { return a.dif - b.dif; });
    const difs = res.lista.map(function (x) { return x.dif; }).filter(function (d, i, a) { return a.indexOf(d) === i; });
    stats.punteria = {};
    res.lista.forEach(function (x) {
      if (x.dif === difs[0]) { sumar(x.id, x.dif === 0 ? 250 : 150); stats.punteria[x.id] = 1; }
      else if (x.dif === difs[1] && res.lista.length > 2) sumar(x.id, 50);
    });
    res.acertaron = res.lista.filter(function (x) { return x.dif === 0; }).map(function (x) { return x.id; });
  }

  if (esCarrera_(st)) {
    res.respuesta = r.acepta[0];
    res.acertaron = Object.keys(r.votos).filter(function (id) { return r.votos[id]; })
      .sort(function (a, b) { return r.ts[a] - r.ts[b]; });
    stats.veloz = {};
    res.acertaron.forEach(function (id, i) {
      sumar(id, PUNTOS_CARRERA[Math.min(i, PUNTOS_CARRERA.length - 1)]);
      stats.veloz[id] = 1;
    });
  }

  if (st.game === 'cuento') {
    res.verdad = r.verdad;
    res.acertaron = [];
    stats.cuentero = {};
    res.respuestas = (r.subs || []).map(function (s, i) {
      const cayeron = Object.keys(r.votos).filter(function (id) { return Number(r.votos[id]) === i; });
      if (s.verdad) {
        res.acertaron = cayeron;
        cayeron.forEach(function (id) { sumar(id, 100); });
      } else {
        s.ids.forEach(function (id) {
          if (cayeron.length) { sumar(id, cayeron.length * 50); stats.cuentero[id] = cayeron.length; }
        });
      }
      return { ids: s.ids, texto: s.texto, verdad: !!s.verdad, votos: cayeron };
    }).sort(function (a, b) { return b.votos.length - a.votos.length; });
  }

  if (esDoble_(st, st.plan && st.plan.i)) Object.keys(puntos).forEach(function (id) { puntos[id] *= 2; });
  const liderAntes = lider_(st.players);
  st.players.forEach(function (p) { p.puntos += puntos[p.id] || 0; });
  const liderAhora = lider_(st.players);
  res.puntos = puntos;
  res.ganadores = maximos_(puntos);
  res.cambioLider = !!(liderAntes && liderAhora && liderAntes !== liderAhora);
  res.lider = liderAhora;
  if (st.equipos) sumarEquipos_(st, res);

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
    anotarHistorial_(fila);
  });
}

/**
 * Cada equipo suma el promedio de su gente: así es justo aunque no sean la misma cantidad.
 * En Mímica y Palabra Prohibida solo suma una persona por todo el equipo, y cuenta la mitad.
 */
function sumarEquipos_(st, res) {
  const lista = st.equipos.lista;
  const lider = function () {
    const max = Math.max.apply(null, lista.map(function (e) { return e.puntos; }));
    const top = lista.filter(function (e) { return e.puntos === max && max > 0; });
    return top.length === 1 ? top[0].nombre : null;
  };
  const antes = lider();
  res.equipos = lista.map(function (e, i) {
    const suyos = st.r.jugadores.filter(function (id) { return equipoDe_(st, id) === i; });
    const total = suyos.reduce(function (n, id) { return n + (res.puntos[id] || 0); }, 0);
    const suma = Math.round(total / (esActuado_(st.game) ? 2 : Math.max(1, suyos.length)));
    e.puntos += suma;
    return suma;
  });
  res.liderEquipo = lider();
  res.cambioLider = !!(antes && res.liderEquipo && antes !== res.liderEquipo);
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

/** A quién le toca. Con equipos se turnan los equipos y, dentro de cada uno, su gente. */
function siguienteEnTurno_(st, jugadores, clave) {
  const eq = st.equipos;
  if (!eq) return siguienteDespues_(st, jugadores, st[clave]);
  const n = eq.lista.length;
  const desde = equipoDe_(st, st[clave]);
  for (let i = 1; i <= n; i++) {
    const t = (desde + i + n) % n;
    const suyos = jugadores.filter(function (id) { return equipoDe_(st, id) === t; });
    if (suyos.length) return siguienteDespues_(st, suyos, ((st.turnoEq || {})[clave] || {})[t]);
  }
  return jugadores[0];
}

function siguienteDespues_(st, jugadores, ultimo) {
  const orden = st.players.map(function (p) { return p.id; });
  const desde = orden.indexOf(ultimo);
  for (let n = 1; n <= orden.length; n++) {
    const id = orden[(desde + n) % orden.length];
    if (jugadores.indexOf(id) >= 0) return id;
  }
  return jugadores[0];
}

function anotarTurno_(st, clave, id) {
  st[clave] = id;
  if (!st.equipos) return;
  st.turnoEq = st.turnoEq || {};
  st.turnoEq[clave] = st.turnoEq[clave] || {};
  st.turnoEq[clave][equipoDe_(st, id)] = id;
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
  if (esActuado_(st.game)) {
    if (humanos < 2) throw aviso_(NOMBRE_JUEGO[st.game] + ' necesita al menos 2 personas: una ' + (st.game === 'mimica' ? 'actúa' : 'describe') + ' y otra adivina.');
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
    VOTING: [2500, 9000], PICKING: [3000, 9000], ANSWERING: [5000, 17000], WRITING: [8000, 22000]
  }[st.phase];
  if (esCarrera_(st)) { rango[0] = 15000; rango[1] = 45000; }
  if (st.game === 'basta' && rango) { rango[0] = 30000; rango[1] = 65000; }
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
    if (st.phase === 'WRITING' && st.game === 'basta') { r.hojas[id] = r.deBots[id]; return; }
    if (st.phase === 'WRITING') { r.textos[id] = r.mentiras.shift() || 'Nadie lo sabe con certeza'; return; }
    if (st.game === 'mas') r.votos[id] = azar_(r.jugadores);
    if (st.game === 'conoces') r.votos[id] = azar_(['A', 'B', 'C', 'D']);
    if (st.game === 'prefieres') r.votos[id] = azar_(['A', 'B']);
    if (esCarrera_(st)) r.votos[id] = Math.random() < BOT_ACIERTA_CARRERA;
    if (st.game === 'ojo') r.votos[id] = calculoDeBot_(r);
    if (st.game === 'cuento') {
      const ajenas = r.subs.map(function (s, i) { return i; }).filter(function (i) { return r.subs[i].ids.indexOf(id) < 0; });
      const buena = ajenas.filter(function (i) { return r.subs[i].verdad; })[0];
      r.votos[id] = Math.random() < BOT_ACIERTA_CUENTO ? buena : azar_(ajenas);
    }
    if (st.game === 'impostor') {
      r.votos[id] = id !== r.impostor && Math.random() < BOT_ACIERTA_IMPOSTOR ? r.impostor : azar_(otros);
    }
    if (st.game === 'locas') {
      const ajenas = r.subs.map(function (s, i) { return i; }).filter(function (i) { return r.subs[i].id !== id; });
      r.votos[id] = azar_(ajenas);
    }
    if (st.game === 'trivia') {
      const malas = ['A', 'B', 'C', 'D'].filter(function (l) { return l !== r.correcta; });
      r.votos[id] = Math.random() < BOT_ACIERTA_TRIVIA ? r.correcta : azar_(malas);
    }
    r.ts[id] = hora;
  });
  revisarAvance_(st);
}

/** Un cálculo creíble: cerca, pero casi nunca exacto. Los años se fallan por décadas, no por porcentaje. */
function calculoDeBot_(r) {
  const c = r.correcta;
  if (/^año$/i.test(r.unidad)) return Math.round(c + (Math.random() - 0.5) * 80);
  return Math.max(0, Math.round(c * (0.5 + Math.random())));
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
  const desde = Math.max(2, ultima - 1499);
  const filas = h.getRange(desde, 1, ultima - desde + 1, 5).getValues()
    .filter(function (f) { return String(f[4]) === mesa_; });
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
    ['lector', 'Lee la Mente', function (n) { return veces(n, 'gusto adivinado', 'gustos adivinados'); }],
    ['punteria', 'Ojo de Águila', function (n) { return veces(n, 'cálculo ganador', 'cálculos ganadores'); }],
    ['cuentero', 'Puro Cuento', function (n) { return veces(n, 'persona engañada', 'personas engañadas'); }],
    ['veloz', 'Mente Veloz', function (n) { return veces(n, 'acertijo resuelto', 'acertijos resueltos'); }],
    ['describe', 'Pico de Oro', function (n) { return veces(n, 'palabra bien explicada', 'palabras bien explicadas'); }],
    ['unica', 'Diccionario Andante', function (n) { return veces(n, 'respuesta que nadie más tuvo', 'respuestas que nadie más tuvo'); }],
    ['mayoria', 'La Voz del Pueblo', function (n) { return veces(n, 'vez con la mayoría', 'veces con la mayoría'); }]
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

/**
 * Elige filas no usadas al azar: primero las del paquete de la mesa y, si no alcanzan, las generales.
 * Cuando a un grupo ya no le quedan sin usar, se reinicia su columna "usada".
 */
function tomar_(nombre, cantidad, marcar) {
  const filas = tabla_(nombre).filas;
  if (!filas.length) throw aviso_('La pestaña "' + nombre + '" está vacía. Agrega contenido.');
  const de = function (paquete) { return filas.filter(function (f) { return claveNombre_(f.paquete || '') === paquete; }); };
  let grupos = (paquete_ ? [de(paquete_), de('')] : [de('')]).filter(function (g) { return g.length; });
  if (!grupos.length) grupos = [filas];
  let elegidas = [];
  grupos.forEach(function (g) {
    if (elegidas.length >= cantidad) return;
    let libres = g.filter(function (f) { return !f.usada; });
    if (!libres.length) { reiniciarUsadas_(nombre, g); libres = g; }
    elegidas = elegidas.concat(mezclar_(libres).slice(0, cantidad - elegidas.length));
  });
  if (elegidas.length < cantidad) {
    const resto = [].concat.apply([], grupos).filter(function (f) { return elegidas.indexOf(f) < 0; });
    elegidas = elegidas.concat(mezclar_(resto).slice(0, cantidad - elegidas.length));
  }
  if (marcar) marcarUsadas_(nombre, elegidas);
  return elegidas;
}

function columnaUsada_(h) {
  return h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].indexOf('usada') + 1;
}

function reiniciarUsadas_(nombre, filas) {
  const h = hoja_(nombre);
  const col = columnaUsada_(h);
  if (!col) return;
  const rango = h.getRange(2, col, h.getLastRow() - 1, 1);
  const valores = rango.getValues();
  filas.forEach(function (f) { valores[f._fila - 2][0] = false; });
  rango.setValues(valores);
}

function marcarUsadas_(nombre, filas) {
  const h = hoja_(nombre);
  const col = columnaUsada_(h);
  if (col) filas.forEach(function (f) { h.getRange(f._fila, col).setValue(true); });
}

/** Quita de la lista a quienes ya no están en la mesa y no tienen puntos que mostrar. */
function podar_(st) {
  st.players = st.players.filter(function (p) { return st.joined.indexOf(p.id) >= 0 || p.puntos > 0; });
}

/** Agrega la columna "sala" a las hojas creadas antes de que hubiera varias partidas. */
function asegurarColumnaSala_(h, col) {
  if (h.getRange(1, col).getValue() !== 'sala') h.getRange(1, col).setValue('sala').setFontWeight('bold');
}

function anotarHistorial_(fila) {
  const h = hoja_('Historial');
  asegurarColumnaSala_(h, 5);
  h.appendRow(fila.concat(mesa_));
}

/** Actualiza en la pestaña Jugadores a las personas de esta partida, sin tocar las demás (los bots no se guardan). */
function escribirJugadores_(players) {
  const h = hoja_('Jugadores');
  asegurarColumnaSala_(h, 6);
  const total = h.getLastRow() - 1;
  const otras = total > 0 ? h.getRange(2, 1, total, 6).getValues().filter(function (f) {
    return f[0] && String(f[5]) !== mesa_;
  }).slice(-300) : [];
  const filas = otras.concat(players.filter(function (p) { return !p.bot; }).map(function (p) {
    return [p.id, p.nombre, p.avatar, p.audio, p.puntos, mesa_];
  }));
  if (total > 0) h.getRange(2, 1, total, 6).clearContent();
  if (!filas.length) return;
  h.getRange(2, 1, filas.length, 4).setNumberFormat('@');
  h.getRange(2, 1, filas.length, 6).setValues(filas);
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
    props.setProperty('EXTRA', VERSION_EXTRA);
    instalarPaquetes_();
    props.setProperty('PAQUETES', VERSION_PAQUETES);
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

/** Agrega al final de cada pestaña las filas de los paquetes que falten. No toca las que ya están. */
function instalarPaquetes_() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const banco = bancoPaquetes_();
  const defs = datosIniciales_();
  const armar = armadores_();
  Object.keys(armar).forEach(function (nombre) {
    const h = libro.getSheetByName(nombre);
    if (!h) return;
    const cab = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(String);
    if (cab.indexOf('paquete') < 0) {
      cab.push('paquete');
      h.getRange(1, cab.length).setValue('paquete').setFontWeight('bold').setFontColor('#ffffff').setBackground('#1b2550');
    }
    const ultima = Math.max(1, h.getLastRow());
    const ya = h.getRange(1, 1, ultima, 1).getValues().map(function (f) { return String(f[0]); });
    const filas = [];
    PAQUETES.forEach(function (paquete) {
      if (!banco[paquete][nombre]) return;
      armar[nombre](banco[paquete][nombre]).forEach(function (f, i) {
        const id = paquete + '-' + (i + 1);
        if (ya.indexOf(id) >= 0) return;
        const valores = [id].concat(f, false);
        filas.push(cab.map(function (c) {
          if (c === 'paquete') return paquete === 'ninos' ? 'niños' : paquete;
          const j = defs[nombre].cab.indexOf(c);
          return j < 0 ? '' : valores[j];
        }));
      });
    });
    if (!filas.length) return;
    const faltan = ultima + filas.length - h.getMaxRows();
    if (faltan > 0) h.insertRowsAfter(h.getMaxRows(), faltan);
    cab.forEach(function (c, j) {
      const rango = h.getRange(ultima + 1, j + 1, filas.length, 1);
      if (c === 'usada') rango.insertCheckboxes();
      else rango.setNumberFormat('@');
    });
    h.getRange(ultima + 1, 1, filas.length, cab.length).setValues(filas);
  });
  SpreadsheetApp.flush();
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

/** Borra todas las partidas en vivo (no la hoja). Útil si algo quedara atorado. */
function limpiarEstado() {
  conCandado_(function () {
    const props = PropertiesService.getScriptProperties();
    Object.keys(props.getProperties()).forEach(function (k) {
      const m = k.match(/^([A-Z0-9]{6}_)?(REAC|ST_\w+)$/);
      if (!m && k !== 'MESAS') return;
      props.deleteProperty(k);
      if (m) CacheService.getScriptCache().removeAll([(m[1] || '') + 'ST', (m[1] || '') + 'REAC']);
    });
  });
}

/** Cómo se convierte el banco de cada pestaña en filas (sin id ni usada). */
function armadores_() {
  /** { categoría: ['a|b', ...] } -> [[categoría, 'a', 'b'], ...] */
  const porCategoria = function (banco) {
    return Object.keys(banco).reduce(function (todas, cat) {
      return todas.concat(banco[cat].map(function (l) { return [cat].concat(l.split('|')); }));
    }, []);
  };
  const separar = function (banco) { return banco.map(function (l) { return l.split('|'); }); };
  /** Las dos primeras partes en su columna y el resto junto en la tercera, separado por | */
  const conResto = function (banco) {
    return separar(banco).map(function (x) { return [x[0], x[1], x.slice(2).join('|')]; });
  };
  return {
    MasProbable: function (b) { return b.map(function (t) { return [t]; }); },
    Impostor: porCategoria,
    RespuestasLocas_Preguntas: conTipo_,
    Mimica: porCategoria,
    Trivia: function (b) {
      return porCategoria(b).map(function (f) {
        const opciones = mezclar_(f.slice(2));
        return [f[0], f[1]].concat(opciones, 'ABCD'.charAt(opciones.indexOf(f[2])));
      });
    },
    MeConoces: separar,
    AlOjo: separar,
    PuroCuento: conResto,
    Emojis: function (b) { return porCategoria(b).map(function (f) { return [f[1], f[2], f.slice(3).join('|'), f[0]]; }); },
    Adivinanzas: conResto,
    QuePrefieres: separar,
    PalabraProhibida: separar,
    Basta: function (b) { return separar(b).map(function (x) { return [x[0], x[1] || '']; }); }
  };
}

/** { tipo: ['texto', ...] } -> [['texto', tipo], ...] */
function conTipo_(banco) {
  return TIPOS_LOCAS.reduce(function (todas, tipo) {
    return todas.concat((banco[tipo] || []).map(function (t) { return [t, tipo]; }));
  }, []);
}

function datosIniciales_() {
  const armar = armadores_();
  const filas = function (prefijo, nombre, banco) {
    return armar[nombre](banco).map(function (f, i) { return [prefijo + (i + 1)].concat(f, false); });
  };
  return {
    Jugadores: { cab: ['id', 'nombre', 'avatar', 'audio_nombre', 'puntos', 'sala'], anchos: [90, 160, 80, 200, 80, 80], filas: [] },
    MasProbable: { cab: ['id', 'pregunta', 'usada'], anchos: [60, 620, 80], filas: filas('m', 'MasProbable', BANCO_MAS) },
    Impostor: {
      cab: ['id', 'categoria', 'palabra', 'pista', 'asociaciones', 'usada'], anchos: [60, 170, 200, 400, 400, 80],
      filas: filas('i', 'Impostor', BANCO_IMPOSTOR)
    },
    RespuestasLocas_Preguntas: { cab: ['id', 'pregunta', 'tipo', 'usada'], anchos: [60, 620, 90, 80], filas: filas('q', 'RespuestasLocas_Preguntas', BANCO_LOCAS_PREGUNTAS) },
    RespuestasLocas_Cartas: {
      cab: ['id', 'respuesta', 'tipo'], anchos: [60, 520, 90],
      filas: conTipo_(BANCO_LOCAS_CARTAS).map(function (c, i) { return ['c' + (i + 1)].concat(c); })
    },
    Mimica: { cab: ['id', 'categoria', 'palabra', 'usada'], anchos: [60, 180, 340, 80], filas: filas('w', 'Mimica', BANCO_MIMICA) },
    Trivia: {
      cab: ['id', 'categoria', 'pregunta', 'opcion_a', 'opcion_b', 'opcion_c', 'opcion_d', 'correcta', 'usada'],
      anchos: [60, 140, 460, 160, 160, 160, 160, 80, 80], filas: filas('t', 'Trivia', BANCO_TRIVIA)
    },
    MeConoces: {
      cab: ['id', 'pregunta', 'opcion_a', 'opcion_b', 'opcion_c', 'opcion_d', 'usada'], anchos: [60, 460, 200, 200, 200, 200, 80],
      filas: filas('k', 'MeConoces', BANCO_CONOCES)
    },
    AlOjo: { cab: ['id', 'pregunta', 'respuesta', 'unidad', 'usada'], anchos: [60, 560, 120, 140, 80], filas: filas('n', 'AlOjo', BANCO_OJO) },
    // Las mentiras van juntas en una celda, separadas por |
    PuroCuento: { cab: ['id', 'pregunta', 'verdad', 'mentiras', 'usada'], anchos: [60, 560, 260, 620, 80], filas: filas('p', 'PuroCuento', BANCO_CUENTO) },
    // En "tambien" van otras respuestas válidas, separadas por |
    Emojis: { cab: ['id', 'pregunta', 'respuesta', 'tambien', 'categoria', 'usada'], anchos: [60, 200, 320, 420, 120, 80], filas: filas('e', 'Emojis', BANCO_EMOJIS) },
    Adivinanzas: { cab: ['id', 'pregunta', 'respuesta', 'tambien', 'usada'], anchos: [60, 620, 200, 320, 80], filas: filas('a', 'Adivinanzas', BANCO_ADIVINANZAS) },
    QuePrefieres: { cab: ['id', 'opcion_a', 'opcion_b', 'usada'], anchos: [80, 380, 380, 80], filas: filas('f', 'QuePrefieres', bancoPrefieres_()) },
    PalabraProhibida: { cab: ['id', 'palabra', 'prohibidas', 'usada'], anchos: [80, 200, 480, 80], filas: filas('x', 'PalabraProhibida', bancoProhibidas_()) },
    // Los ejemplos solo los usan los bots
    Basta: { cab: ['id', 'categoria', 'ejemplos', 'usada'], anchos: [80, 260, 760, 80], filas: filas('b', 'Basta', bancoBasta_()) },
    Frases_Host: { cab: ['evento', 'texto'], anchos: [180, 620], filas: BANCO_FRASES },
    Historial: { cab: ['timestamp', 'juego', 'ganador_id', 'detalle', 'sala'], anchos: [160, 160, 120, 620, 80], filas: [] }
  };
}
