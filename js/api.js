// Comunicación con Apps Script, sincronización y utilidades compartidas.
(function () {
  'use strict';

  const CFG = window.CONFIG;
  const JUEGOS = {
    mas: { nombre: '¿Quién es más probable que...?', corto: 'Más probable', icono: '👉', nota: 'Voten en secreto por alguien de la mesa' },
    impostor: { nombre: 'El Impostor', corto: 'El Impostor', icono: '🎭', nota: 'Todos saben la palabra menos uno' },
    locas: { nombre: 'Respuestas Locas', corto: 'Respuestas Locas', icono: '🃏', nota: 'Pónganle el peor final a la frase' },
    mimica: { nombre: 'Mímica', corto: 'Mímica', icono: '🙌', nota: '60 segundos sin hablar. Desde 2 personas', minimo: 2 },
    trivia: { nombre: 'Trivia', corto: 'Trivia', icono: '🧠', nota: 'Cultura general contra reloj' },
    prefieres: { nombre: '¿Qué prefieres?', corto: '¿Qué prefieres?', icono: '⚖️', nota: 'Dos opciones: gana la mayoría' },
    ojo: { nombre: 'A ojo', corto: 'A ojo', icono: '🔢', nota: 'Digan un número: gana quien más se acerque' },
    emojis: { nombre: 'Emojis', corto: 'Emojis', icono: '🧩', nota: 'Descifren la película, el cuento o el dicho' }
  };
  const ORIGINALES = ['mas', 'impostor', 'locas', 'mimica', 'trivia'];
  /** Juegos que conoce el servidor. Uno sin actualizar no manda la lista: solo tiene los originales. */
  const disponibles = (estado) => Object.keys(JUEGOS).filter((k) => ((estado && estado.juegos) || ORIGINALES).includes(k));
  const numero = (n) => Number(n).toLocaleString('es-MX');

  const $ = (sel, raiz) => (raiz || document).querySelector(sel);
  const $$ = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));
  const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const esc = (t) => String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Completa el espacio en blanco (____) de una frase. Devuelve HTML seguro. */
  function completar(pregunta, carta) {
    const hueco = carta ? `<mark>${esc(carta)}</mark>` : '<span class="hueco"></span>';
    const partes = String(pregunta).split(/_{2,}/);
    if (partes.length === 1) return carta ? `${esc(pregunta)} ${hueco}` : esc(pregunta);
    // El remate viaja pegado a sus comillas y a su punto, para que no se queden solos en otra línea.
    const [, antes, abre] = partes[0].match(/^([^]*?)([“"¿¡]?)$/);
    if (partes.length === 2 && partes[1].length <= 3) return `${esc(antes)}<span class="final">${esc(abre)}${hueco}${esc(partes[1])}</span>`;
    return partes.map(esc).join(hueco);
  }

  /** Cuándo termina la lectura de remates en la pantalla (0 si no hay). */
  const finLectura = (r) => (r && r.lectura ? r.lectura.desde + r.lectura.cada * r.respuestas.length : 0);

  /** Personas (sin bots) que están jugando, y a qué juegos les alcanza. */
  const personas = (players) => players.filter((p) => p.joined && !p.bot && !p.paused).length;
  const alcanza = (juego, n) => n >= (JUEGOS[juego].minimo || 1);
  function juegoAlAzar(estado, menos) {
    const n = personas(estado.players);
    const posibles = disponibles(estado).filter((k) => k !== menos && alcanza(k, n));
    return posibles[Math.floor(Math.random() * posibles.length)];
  }

  let toastTimer;
  function toast(mensaje) {
    const t = $('#toast');
    t.textContent = mensaje;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 4500);
  }

  // ── Reloj del servidor: se queda con la muestra de menor latencia ──
  let desfase = 0;
  let mejorRtt = Infinity;
  function sincronizarReloj(ahoraServidor, inicio) {
    const fin = Date.now();
    const rtt = fin - inicio;
    if (rtt < mejorRtt) {
      mejorRtt = rtt;
      desfase = ahoraServidor + Math.min(rtt / 2, 200) - fin;
    }
  }
  const ahora = () => Date.now() + desfase;

  // ── Peticiones ──
  async function pedir(url, opciones) {
    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), 20000);
    const inicio = Date.now();
    try {
      const resp = await fetch(url, Object.assign({ redirect: 'follow', signal: corte.signal }, opciones));
      const datos = await resp.json();
      if (datos.now) sincronizarReloj(datos.now, inicio);
      return datos;
    } finally {
      clearTimeout(reloj);
    }
  }

  function get(params) {
    const q = new URLSearchParams(Object.assign({}, params, { t: Date.now() }));
    return pedir(`${CFG.API_URL}?${q}`);
  }

  /** POST con text/plain para no disparar el preflight CORS. Reintenta si falla la red. */
  async function post(cuerpo, intentos = 3) {
    let ultimo = new Error('Sin conexión. Revisa tu internet e inténtalo de nuevo.');
    for (let i = 0; i < intentos; i++) {
      if (i) await esperar(600 * i);
      let datos;
      try {
        datos = await pedir(CFG.API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(cuerpo)
        });
      } catch (e) {
        continue;
      }
      if (datos.ok) return datos;
      ultimo = new Error(datos.error || 'No se pudo completar la acción.');
      if (!datos.retry) break;
    }
    throw ultimo;
  }

  /**
   * Sondeo sin solapamiento: la siguiente petición se agenda cuando termina la anterior.
   * aplicar() descarta respuestas viejas comparando la versión del estado.
   */
  function crearSync({ params, alCambiar, alConectar }) {
    let version = 0;
    let enVuelo = false;
    let timer = null;
    let fallos = 0;
    let activo = false;

    function aplicar(datos) {
      if (!activo || !datos || !datos.ok || !datos.v || datos.v < version) return;
      version = datos.v;
      alCambiar(datos);
    }
    function agendar(ms) {
      clearTimeout(timer);
      if (activo && !document.hidden) timer = setTimeout(ciclo, ms);
    }
    async function ciclo() {
      if (enVuelo || !activo) return;
      enVuelo = true;
      const inicio = Date.now();
      let datos = null;
      try {
        datos = await get(params());
        if (!datos.ok) throw new Error(datos.error);
        fallos = 0;
        alConectar(true);
      } catch (e) {
        datos = null;
        fallos++;
        if (fallos > 1) alConectar(false, e && e.name === 'Error' ? e.message : '');
      }
      enVuelo = false;
      agendar(fallos ? Math.min(CFG.POLL_MS * fallos, 8000) : Math.max(250, CFG.POLL_MS - (Date.now() - inicio)));
      if (datos) aplicar(datos);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) agendar(0); });

    return {
      aplicar,
      iniciar() { activo = true; version = 0; agendar(0); },
      detener() { activo = false; clearTimeout(timer); },
      ya() { agendar(0); }
    };
  }

  function pintarConexion(raiz, ok, mensaje) {
    const el = $('.conexion', raiz);
    if (!el) return;
    el.dataset.estado = ok ? 'ok' : 'mal';
    const texto = ok ? 'Conectado' : (mensaje || 'Sin conexión, reintentando');
    el.setAttribute('aria-label', texto);
    el.title = texto;
  }

  /** Evita que la pantalla se apague durante la partida (si el navegador lo permite). */
  function mantenerDespierto() {
    if (!('wakeLock' in navigator)) return;
    const pedirBloqueo = () => {
      if (!document.hidden) navigator.wakeLock.request('screen').catch(() => {});
    };
    pedirBloqueo();
    document.addEventListener('visibilitychange', pedirBloqueo);
  }

  // ── Navegación entre vistas ──
  function ir(vista) {
    // En el modo de una sola pantalla, esta página vive dentro de un marco.
    const w = window.parent !== window ? window.parent : window;
    w.history.replaceState(null, '', vista ? `#${vista}` : w.location.pathname + w.location.search);
    w.location.reload();
  }

  function arrancar() {
    $$('.cartel-focos').forEach((f) => { f.innerHTML = '<i></i>'.repeat(15); });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ir]');
      if (b) ir(b.dataset.ir);
    });
    // iOS: sin zoom por pellizco ni menús al mantener presionado.
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    const configurado = /^https?:\/\//.test(CFG.API_URL);
    const vista = location.hash.slice(1);
    if (configurado && vista === 'pantalla') { document.documentElement.classList.add('en-pantalla'); $('#host').hidden = false; window.NDJ.host.iniciar(); return; }
    if (configurado && vista === 'jugador') { $('#player').hidden = false; window.NDJ.player.iniciar(); return; }
    if (configurado && vista === 'solo') {
      document.body.className = 'solo';
      document.body.innerHTML = '<iframe src="?v=p#pantalla" title="Pantalla principal" allow="autoplay; screen-wake-lock"></iframe><iframe src="?v=j#jugador" title="Tu celular"></iframe>';
      return;
    }
    $('#entrada').hidden = false;
    if (!configurado) {
      const a = $('#entrada-aviso');
      a.textContent = 'Falta conectar la hoja: pega la URL de tu aplicación web en js/config.js. Los pasos están en README.md.';
      a.hidden = false;
      $$('#entrada [data-ir]').forEach((b) => { b.disabled = true; });
    }
  }

  /** Cuenta regresiva del mix, en los elementos [data-auto] de la pantalla o del celular. */
  function cuentaMix(plan) {
    const seg = plan && plan.sigueEn ? Math.max(0, Math.ceil((plan.sigueEn - ahora()) / 1000)) : null;
    const texto = seg === null ? '' : seg > 0 ? ` en ${seg}` : ' ya';
    $$('[data-auto]').forEach((el) => { if (el.textContent !== texto) el.textContent = texto; });
  }

  window.NDJ = {
    cuentaMix, finLectura, JUEGOS, disponibles, numero, personas, alcanza, juegoAlAzar, $, $$, esc, esperar, completar, toast, ahora, ir,
    api: { get, post, crearSync }, pintarConexion, mantenerDespierto
  };
  document.addEventListener('DOMContentLoaded', arrancar);
})();
