// Comunicación con Apps Script, sincronización y utilidades compartidas.
(function () {
  'use strict';

  const CFG = window.CONFIG;
  const JUEGOS = {
    mas: { nombre: '¿Quién es más probable que...?', corto: 'Más probable', icono: '👉', nota: 'Voten en secreto por alguien de la mesa',
      pasos: ['Sale una pregunta: ¿quién es más probable que…?', 'Cada quien vota en secreto por alguien de la mesa.', 'Ganan 100 puntos quienes votaron por la persona más señalada.'] },
    impostor: { nombre: 'El Impostor', corto: 'El Impostor', icono: '🎭', nota: 'Todos saben la palabra menos uno',
      pasos: ['Todos ven la misma palabra, menos una persona: el impostor.', 'Por turnos, cada quien dice una pista corta sin regalar la palabra.', 'Voten. Si lo atrapan, cada quien gana 100. Si se escapa, gana 250.'] },
    locas: { nombre: 'Respuestas Locas', corto: 'Respuestas Locas', icono: '🃏', nota: 'Pónganle el peor final a la frase',
      pasos: ['Sale una frase con un espacio en blanco.', 'Elige la carta con el final más absurdo.', 'Voten por la mejor. Cada voto recibido vale 100 puntos.'] },
    mimica: { nombre: 'Mímica', corto: 'Mímica', icono: '🙌', nota: '60 segundos sin hablar. Desde 2 personas', minimo: 2,
      pasos: ['Una persona actúa las palabras de su celular, sin hablar.', 'Los demás gritan la respuesta. Tiene 60 segundos.', 'A distancia, háganlo por videollamada.'] },
    trivia: { nombre: 'Trivia', corto: 'Trivia', icono: '🧠', nota: 'Cultura general contra reloj',
      pasos: ['Sale una pregunta con cuatro opciones.', 'Tienes 25 segundos para contestar.', 'Acertar vale 100, y quien acierta primero suma 50 más.'] },
    conoces: { nombre: '¿Qué tanto me conoces?', corto: '¿Me conoces?', icono: '💛', nota: 'Adivinen qué contestaría esa persona',
      pasos: ['La pregunta es sobre una persona de la mesa, que contesta con la verdad.', 'Los demás adivinan qué va a contestar.', 'Adivinar vale 100. Esa persona gana 50 por cada acierto, hasta 200.'] },
    ojo: { nombre: 'Al Ojo', corto: 'Al Ojo', icono: '🎯', nota: 'Nadie sabe el número: gana el más cercano',
      pasos: ['La respuesta es un número que casi nadie sabe.', 'Escribe tu mejor cálculo.', 'El más cercano gana 150, o 250 si es exacto.'] },
    cuento: { nombre: 'Puro Cuento', corto: 'Puro Cuento', icono: '🤥', nota: 'Inventen una mentira y descubran la verdad',
      pasos: ['Sale un dato real al que le falta una parte.', 'Inventa una mentira que suene verdadera.', 'Descubrir la verdad vale 100. Cada persona que caiga en tu mentira, 50.'] },
    emojis: { nombre: 'Adivina con Emojis', corto: 'Emojis', icono: '🧩', nota: 'Película, dicho o comida. Gana el más rápido',
      pasos: ['Los emojis esconden una película, un dicho o una comida.', 'Escribe la respuesta. Puedes intentar las veces que quieras.', 'Entre más rápido, más puntos: 150, 125, 100 y 75.'] },
    adivinanza: { nombre: 'Adivinanzas', corto: 'Adivinanzas', icono: '🦉', nota: 'Las de siempre, contra reloj',
      pasos: ['Sale una adivinanza de las de siempre.', 'Escribe la respuesta. A media ronda aparecen ayudas.', 'Entre más rápido, más puntos: 150, 125, 100 y 75.'] },
    prefieres: { nombre: '¿Qué prefieres?', corto: '¿Qué prefieres?', icono: '⚖️', nota: 'Dos opciones. Suma quien elija con la mayoría',
      pasos: ['Salen dos opciones y hay que elegir una.', 'Contesta lo que de verdad prefieras.', 'Quedar con la mayoría vale 100. Si hay empate, 50 para cada quien.'] },
    prohibida: { nombre: 'Palabra Prohibida', corto: 'Palabra Prohibida', icono: '🚫', nota: 'Describe sin decir las palabras vetadas. Desde 2', minimo: 2,
      pasos: ['Una persona describe una palabra sin decirla, ni las cuatro prohibidas.', 'Los demás adivinan. Alguien vigila que no haga trampa.', 'Cada acierto vale 100 y cada falta quita 50.'] },
    basta: { nombre: '¡Basta!', corto: '¡Basta!', icono: '✋', nota: 'Una letra, cinco categorías y a correr',
      pasos: ['Sale una letra y cinco categorías.', 'Escribe una palabra para cada una. Si las completas, grita ¡BASTA!', 'Respuesta única, 50 puntos. Repetida, 25.'] }
  };
  const PAQUETES = {
    '': '🎲 General', amigos: '🍻 Amigos', familia: '🏡 Familia', ninos: '🧒 Niños', trabajo: '💼 Trabajo', pareja: '💞 Pareja', fiestas: '🎄 Navidad y Año Nuevo'
  };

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
  const finLectura = (r) => (r && r.lectura && r.respuestas ? r.lectura.desde + r.lectura.cada * r.respuestas.length : 0);

  /** Personas (sin bots) que están jugando, y a qué juegos les alcanza. */
  const personas = (players) => players.filter((p) => p.joined && !p.bot && !p.paused).length;
  const alcanza = (juego, n) => n >= (JUEGOS[juego].minimo || 1);
  function juegoAlAzar(n, menos) {
    const posibles = Object.keys(JUEGOS).filter((k) => k !== menos && alcanza(k, n));
    return posibles[Math.floor(Math.random() * posibles.length)];
  }

  /** Adivinanza en versos: en la hoja se separan con /. */
  const versos = (t) => String(t).split(/\s*\/\s*/).map(esc).join('<br>');

  /** Número con separador de miles; los años van sin separar. */
  const numero = (n, unidad) => (/^año$/i.test(unidad) ? String(n) : Number(n).toLocaleString('es-GT', { maximumFractionDigits: 2 }));

  // ── Mesa: cada partida tiene su código, y su enlace lo lleva en ?sala= ──
  const CLAVE_MESA = 'ndj_mesa';
  const limpiarCodigo = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const sala = limpiarCodigo(new URLSearchParams(location.search).get('sala'));
  const enlaceMesa = () => `${location.origin}${location.pathname}?sala=${sala}`;
  function qr() {
    try {
      const q = window.qrcode(0, 'M');
      q.addData(enlaceMesa());
      q.make();
      return q.createSvgTag({ scalable: true, margin: 2 });
    } catch (e) {
      return '<p>No cargó el código QR. Usen el enlace o el código de la mesa.</p>';
    }
  }
  /** La última partida abierta en este aparato, como pantalla o como celular, por si se cerró sin querer. */
  function mesaReciente() {
    try { const m = JSON.parse(localStorage.getItem(CLAVE_MESA)); return m && Date.now() - m.t < 12 * 3600000 && limpiarCodigo(m.sala) ? { sala: limpiarCodigo(m.sala), vista: m.vista || 'pantalla' } : null; } catch (e) { return null; }
  }
  function recordarMesa(codigo, vista) {
    try { if (codigo) localStorage.setItem(CLAVE_MESA, JSON.stringify({ sala: codigo, vista, t: Date.now() })); else localStorage.removeItem(CLAVE_MESA); } catch (e) { /* modo privado */ }
  }

  /** Ventana con el QR y el enlace de esta mesa, para invitar desde cualquier celular. */
  function invitar() {
    const d = $('#invitar');
    d.innerHTML = `<div class="invitar-caja"><h2>Inviten a esta mesa</h2><div class="qr">${qr()}</div>
      <p class="codigo" aria-label="Código ${sala.split('').join(' ')}">${sala}</p>
      <button class="btn btn-principal" data-compartir>Compartir enlace</button><button class="btn btn-borde" data-cerrar>Cerrar</button></div>`;
    d.onclick = async (e) => {
      if (e.target === d || e.target.closest('[data-cerrar]')) { d.close(); return; }
      if (!e.target.closest('[data-compartir]')) return;
      try {
        if (navigator.share) await navigator.share({ title: 'Noche de Juegos', text: `Entra a mi mesa ${sala}`, url: enlaceMesa() });
        else { await navigator.clipboard.writeText(enlaceMesa()); d.close(); toast('Enlace copiado.'); }
      } catch (err) {
        if (err.name !== 'AbortError') { d.close(); toast(`Copia este enlace: ${enlaceMesa()}`); }
      }
    };
    d.showModal();
  }

  /** Pregunta un texto corto en una ventana propia. Devuelve null si se cancela. */
  function pedirTexto(titulo, valor, largo) {
    const d = $('#invitar');
    d.innerHTML = `<form method="dialog" class="invitar-caja libre"><h2>${esc(titulo)}</h2><input maxlength="${largo}" autocomplete="off" aria-label="${esc(titulo)}" value="${esc(valor)}">
      <button class="btn btn-principal" value="si">Guardar</button><button class="btn btn-borde" value="no" formnovalidate>Cancelar</button></form>`;
    d.onclick = (e) => { if (e.target === d) d.close('no'); };
    d.returnValue = 'no';
    d.showModal();
    $('input', d).select();
    return new Promise((ok) => d.addEventListener('close', () => { const t = $('input', d); ok(d.returnValue === 'si' && t ? t.value.trim() : null); }, { once: true }));
  }

  /** Un juego como carta de lotería: el mismo color y dibujo en la baraja, la tele y el celular. */
  const naipe = (k, atributos = '') => `<button class="naipe g-${k}" ${atributos}><span>${JUEGOS[k].icono}</span><strong>${esc(JUEGOS[k].corto)}</strong></button>`;
  const pasos = (k) => `<ol class="pasos">${JUEGOS[k].pasos.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`;
  function verReglas(k) {
    const d = $('#invitar');
    d.innerHTML = `<div class="invitar-caja"><h2>${JUEGOS[k].icono} ${esc(JUEGOS[k].nombre)}</h2>${pasos(k)}<button class="btn btn-principal" data-cerrar>Entendido</button></div>`;
    d.onclick = (e) => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); };
    d.showModal();
  }
  /** El color del juego inunda toda la pantalla; sin juego vuelve el azul de la casa. */
  function pintarFondo(juego) {
    if (document.body.dataset.juego === (juego || '')) return;
    document.body.dataset.juego = juego || '';
    $('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--fondo').trim();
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
    const q = new URLSearchParams(Object.assign({ sala }, params, { t: Date.now() }));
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
          body: JSON.stringify(Object.assign({ sala }, cuerpo))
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
  function crearSync({ params, alCambiar, alConectar, alPerderMesa }) {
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
        if (datos.sinMesa) { activo = false; enVuelo = false; alPerderMesa(datos.error); return; }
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
  /** Abre una vista de una mesa. Sin mesa, vuelve a la portada. */
  function abrir(codigo, vista) {
    const w = window.parent !== window ? window.parent : window;
    w.location.href = `${w.location.pathname}${codigo ? `?sala=${codigo}` : ''}${vista ? `#${vista}` : ''}`;
  }

  /** Portada: abrir una mesa nueva, entrar con un código o volver a la última pantalla. */
  function prepararEntrada(aviso) {
    const poner = (texto) => { const a = $('#entrada-aviso'); a.textContent = texto; a.hidden = !texto; };
    $('#entrada').hidden = false;
    poner(aviso || '');
    const previa = mesaReciente();
    const volver = $('#volver-mesa');
    volver.hidden = !previa;
    volver.textContent = previa ? `Volver a mi partida ${previa.sala}` : '';
    volver.onclick = () => abrir(previa.sala, previa.vista);
    const campo = $('#codigo');
    const modo = $('#modo-pantalla');
    const entrar = () => abrir(campo.value, modo.getAttribute('aria-pressed') === 'true' ? 'pantalla' : 'jugador');
    // Con el código completo entra solo: no hay que buscar otro botón.
    campo.addEventListener('input', () => {
      campo.value = limpiarCodigo(campo.value);
      if (campo.value.length === 6) { campo.blur(); poner('Entrando a la partida…'); entrar(); }
    });
    modo.addEventListener('click', () => {
      const si = modo.getAttribute('aria-pressed') !== 'true';
      modo.setAttribute('aria-pressed', String(si));
      modo.textContent = si ? 'Cancelar' : 'Conectar esta pantalla a una partida';
      $('#form-codigo label').textContent = si ? 'Código de la partida que se verá aquí' : '¿Tienes un código?';
      campo.focus();
    });
    $('#form-codigo').addEventListener('submit', (e) => {
      e.preventDefault();
      poner('El código tiene 6 letras y números. Pídeselo a quien creó la partida.');
      campo.focus();
    });
    $$('#entrada [data-crear]').forEach((b) => b.addEventListener('click', async () => {
      const botones = $$('#entrada button');
      botones.forEach((x) => { x.disabled = true; });
      poner('Preparando la mesa…');
      try {
        const d = await post({ action: 'crear' });
        // Un servidor anterior a las mesas no devuelve código.
        if (!d.sala) throw new Error('El servidor todavía no admite varias mesas. Publica la nueva versión de Code.gs.');
        abrir(d.sala, b.dataset.crear);
      } catch (e) {
        poner(e.message);
        botones.forEach((x) => { x.disabled = false; });
      }
    }));
  }

  /** La mesa del enlace ya no existe: portada con el motivo. */
  function perderMesa(motivo) {
    const previa = mesaReciente();
    if (previa && previa.sala === sala) recordarMesa('');
    try { sessionStorage.setItem('ndj_aviso', motivo); } catch (e) { /* modo privado */ }
    abrir('', '');
  }

  function arrancar() {
    $$('.abanico').forEach((f) => { f.innerHTML = ['trivia', 'mimica', 'impostor', 'basta', 'conoces'].map((k) => `<div class="naipe g-${k}"><span>${JUEGOS[k].icono}</span><strong>${esc(JUEGOS[k].corto)}</strong></div>`).join(''); });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ir]');
      if (b) abrir('', '');
      if (e.target.closest('[data-invitar]')) invitar();
      const reglas = e.target.closest('[data-reglas]');
      if (reglas) verReglas(reglas.dataset.reglas);
    });
    // iOS: sin zoom por pellizco ni menús al mantener presionado.
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    const configurado = /^https?:\/\//.test(CFG.API_URL);
    // El enlace del QR solo trae la mesa: abre directo el celular.
    const vista = sala ? location.hash.slice(1) || 'jugador' : '';
    if (sala && ['pantalla', 'jugador'].includes(vista) && window.parent === window) recordarMesa(sala, vista);
    if (configurado && vista === 'pantalla') { document.documentElement.classList.add('en-pantalla'); $('#host').hidden = false; window.NDJ.host.iniciar(); return; }
    if (configurado && vista === 'jugador') { $('#player').hidden = false; window.NDJ.player.iniciar(); return; }
    if (configurado && vista === 'solo') {
      document.body.className = 'solo';
      document.body.innerHTML = `<iframe src="?v=p&sala=${sala}#pantalla" title="Pantalla principal" allow="autoplay; screen-wake-lock"></iframe><iframe src="?v=j&sala=${sala}#jugador" title="Tu celular"></iframe>`;
      return;
    }
    let aviso = '';
    try { aviso = sessionStorage.getItem('ndj_aviso') || ''; sessionStorage.removeItem('ndj_aviso'); } catch (e) { /* modo privado */ }
    prepararEntrada(aviso);
    if (!configurado) {
      const a = $('#entrada-aviso');
      a.textContent = 'Falta conectar la hoja: pega la URL de tu aplicación web en js/config.js. Los pasos están en README.md.';
      a.hidden = false;
      $$('#entrada button').forEach((b) => { b.disabled = true; });
    }
  }

  /** Cuenta regresiva del mix, en los elementos [data-auto] de la pantalla o del celular. */
  function cuentaMix(plan) {
    const seg = plan && plan.sigueEn ? Math.max(0, Math.ceil((plan.sigueEn - ahora()) / 1000)) : null;
    const texto = seg === null ? '' : seg > 0 ? ` en ${seg}` : ' ya';
    $$('[data-auto]').forEach((el) => { if (el.textContent !== texto) el.textContent = texto; });
  }

  window.NDJ = {
    naipe, pasos, pintarFondo, cuentaMix, finLectura, JUEGOS, PAQUETES, pedirTexto, personas, alcanza, juegoAlAzar, $, $$, esc, esperar, completar, toast, ahora, numero, versos, sala, qr, enlaceMesa, perderMesa,
    api: { get, post, crearSync }, pintarConexion, mantenerDespierto
  };
  document.addEventListener('DOMContentLoaded', arrancar);
})();
