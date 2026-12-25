// Celular: elegir perfil, controles privados de cada fase y reacciones.
(function () {
  'use strict';

  const { JUEGOS, numero, $, $$, esc, completar, toast, ahora, api, mando, cuentaMix, finLectura } = window.NDJ;
  const CLAVE = 'ndj_jugador';
  const RETRASO_PODIO = 13500;
  const RETRASO_RESULTADO = 6500; // deja que la pantalla principal revele primero

  let yo = leerGuardado();
  let S = null;
  let sync = null;
  let firma = '';
  let envio = null;             // { k, valor } respuesta enviada y aún sin confirmar
  let palabra = { rid: 0, idx: 0, hechas: 0 };
  let colaPalabras = Promise.resolve();
  let podioEn = 0;
  let reveladoEn = { k: '', en: 0 };
  let puntosVistos = null;
  let uniendo = false;
  let ultimaReaccion = 0;
  let leyendo = false;          // la pantalla está leyendo los remates de Respuestas Locas

  function leerGuardado() { try { const g = JSON.parse(localStorage.getItem(CLAVE)); return g && g.nombre ? g : {}; } catch (e) { return {}; } }
  function guardar(perfil) { try { localStorage.setItem(CLAVE, JSON.stringify(perfil)); } catch (e) { /* modo privado */ } }

  const clave = () => `${S.rid}:${S.phase}`;
  const jugador = (id) => S.players.find((p) => p.id === id) || { nombre: '¿?', avatar: '❔', puntos: 0 };
  const color = (id) => `var(--j${Math.max(0, S.players.findIndex((p) => p.id === id)) % 10})`;
  const mensaje = (icono, titulo, texto = '') => `<div class="mensaje"><span>${icono}</span><h2>${titulo}</h2>${texto ? `<p>${texto}</p>` : ''}</div>`;

  // ── Nombre y avatar ──
  async function elegirPerfil(aviso = '') {
    sync.detener();
    S = null; firma = '';
    $('#reacciones').hidden = true;
    $('#player').classList.remove('decidiendo', 'hay-mas');
    mando.ocultar();
    $('#player-barra').innerHTML = '';
    $('#player-main').className = 'player-main';
    $('#player-main').innerHTML = mensaje('⏳', 'Preparando tu lugar');
    try {
      const d = await api.get({ action: 'players' });
      if (!d.ok) throw new Error(d.error);
      const otros = d.ocupados.filter((p) => p.id !== yo.id);
      const dueno = (a) => otros.find((p) => p.avatar === a);
      const libres = d.avatares.filter((a) => !dueno(a));
      const elegido = libres.includes(yo.avatar) ? yo.avatar : libres[Math.floor(Math.random() * libres.length)];
      $('#player-main').innerHTML = `<form id="registro" class="registro" novalidate>
        <label for="nombre">¿Cómo te llamas?</label>
        <input id="nombre" name="nombre" maxlength="${d.largo}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Tu nombre" value="${esc(yo.nombre || '')}">
        <fieldset><legend>Elige tu avatar</legend><div class="avatares">${d.avatares.map((a) => `<label class="avatar" title="${dueno(a) ? `Lo tiene ${esc(dueno(a).nombre)}` : ''}">
          <input type="radio" name="avatar" value="${a}" ${a === elegido ? 'checked' : ''} ${dueno(a) ? 'disabled' : ''}><span>${a}</span></label>`).join('')}
          <button type="button" class="avatar" data-accion="azar" aria-label="Avatar al azar"><span>🎲</span></button></div></fieldset>
        <p class="error" role="alert">${esc(aviso)}</p>
        <button class="btn btn-principal btn-entrar">Entrar</button></form>
        <button class="btn-texto" data-ir="">Volver</button>`;
      $('#registro').addEventListener('submit', enviarRegistro);
    } catch (e) {
      const detalle = e.name !== 'Error' ? 'Revisa tu conexión a internet.' : esc(e.message);
      $('#player-main').innerHTML = `${mensaje('📡', 'No se pudo conectar', detalle)}<button class="btn btn-principal" data-accion="reintentar">Reintentar</button>`;
    }
  }

  async function enviarRegistro(e) {
    e.preventDefault();
    const f = e.target;
    const nombre = f.nombre.value.trim();
    const error = $('.error', f);
    if (!nombre) { error.textContent = 'Escribe tu nombre para entrar.'; f.nombre.focus(); return; }
    const b = $('.btn-entrar', f);
    b.disabled = true;
    b.textContent = 'Entrando';
    error.textContent = '';
    try {
      await registrar(nombre, f.avatar.value);
    } catch (err) {
      error.textContent = err.message;
      b.disabled = false;
      b.textContent = 'Entrar';
    }
  }

  async function registrar(nombre, avatar) {
    const d = await api.post({ role: 'player', action: 'register', playerId: yo.id, nombre, avatar });
    yo = { id: d.yo.id, nombre, avatar };
    guardar(yo);
    puntosVistos = null;
    firma = '';
    sync.iniciar();
    sync.aplicar(d);
  }

  async function unirse() {
    if (uniendo) return;
    uniendo = true;
    try { sync.aplicar(await api.post({ role: 'player', action: 'join', playerId: yo.id })); }
    catch (e) { toast(e.message); }
    finally { uniendo = false; }
  }

  /** La mesa se vació (partida nueva): vuelve a entrar con el mismo nombre si sigue libre. */
  async function reingresar() {
    if (uniendo) return;
    uniendo = true;
    sync.detener();
    try { await registrar(yo.nombre, yo.avatar); }
    catch (e) { elegirPerfil(e.message); }
    finally { uniendo = false; }
  }

  // ── Envíos ──
  async function responder(valor) {
    const k = clave();
    if (envio && envio.k === k) return;
    envio = { k, valor };
    if (navigator.vibrate) navigator.vibrate(30);
    pintar();
    try {
      sync.aplicar(await api.post({ role: 'player', action: 'answer', playerId: yo.id, rid: S.rid, phase: S.phase, value: valor }));
    } catch (e) {
      if (envio && envio.k === k) envio = null;
      toast(e.message);
      if (S) pintar();
    }
  }

  function marcarPalabra(ok) {
    const { rid, phase } = S;
    const idx = palabra.idx;
    if (!palabraActual()) return;
    palabra.idx++;
    if (ok) palabra.hechas++;
    if (navigator.vibrate) navigator.vibrate(ok ? 40 : 15);
    pintar();
    // En fila: el servidor espera los índices en orden.
    colaPalabras = colaPalabras
      .then(() => api.post({ role: 'player', action: 'word', playerId: yo.id, rid, phase, idx, ok }))
      .then((d) => sync.aplicar(d))
      .catch((e) => { toast(e.message); palabra.rid = 0; });
  }
  function palabraActual() {
    const r = S.r;
    return r.palabras && r.palabras[palabra.idx - r.idx];
  }

  async function reaccionar(b) {
    if (Date.now() - ultimaReaccion < 2000 || !S) return;
    ultimaReaccion = Date.now();
    const nav = $('#reacciones');
    nav.classList.add('enfriando');
    b.classList.remove('toca'); void b.offsetWidth; b.classList.add('toca');
    setTimeout(() => nav.classList.remove('enfriando'), 2000);
    try { await api.post({ role: 'player', action: 'react', playerId: yo.id, emoji: b.dataset.emoji }, 1); }
    catch (e) { /* una reacción perdida no merece un aviso */ }
  }

  // ── Pantallas ──
  const botonesJugadores = (ids) => `<div class="votos ${ids.length > 6 ? 'muchos' : ''}">${ids.map((id) => `
    <button class="perfil" data-valor="${esc(id)}" style="--c:${color(id)}"><span>${esc(jugador(id).avatar)}</span><strong>${esc(jugador(id).nombre)}</strong></button>`).join('')}</div>`;

  function espera(texto) {
    // La respuesta propia ya no cuenta aunque el servidor aún no la confirme.
    const n = S.r.faltan - ((S.r.miVoto ?? S.r.miCarta ?? null) === null ? 1 : 0);
    return mensaje('✅', texto, n > 0 ? (n === 1 ? 'Falta 1 persona.' : `Faltan ${n} personas.`) : 'Mira la pantalla principal.');
  }

  function resultado() {
    const r = S.r;
    if (Date.now() < reveladoEn.en) return mensaje('🥁', 'Mira la pantalla', 'Viene el resultado.');
    let detalle = '';
    if (S.game === 'ojo') detalle = `Eran ${numero(r.correcta)} ${esc(r.unidad)}.${r.miVoto === null ? '' : ` Tú dijiste ${numero(r.miVoto)}.`}`;
    if (['trivia', 'emojis'].includes(S.game)) detalle = `La respuesta era ${r.correcta}: ${esc(r.opciones[r.correcta])}.`;
    if (S.game === 'impostor') detalle = r.esImpostor ? (r.atrapado ? 'Te atraparon.' : 'Te saliste con la tuya.') : (r.atrapado ? 'Atraparon al impostor.' : 'El impostor se escapó.');
    const mios = jugador(yo.id).puntos;
    const lugar = S.players.filter((p) => p.puntos > mios).length + 1;
    detalle += `${detalle ? '<br>' : ''}${mios ? `Vas en ${lugar}.º lugar.` : ''}`;
    return r.gane ? `<div class="mensaje gana"><strong>+${r.gane}</strong><h2>${S.plan && S.plan.doble ? 'Puntos dobles para ti' : 'Puntos para ti'}</h2><p>${detalle}</p></div>`
      : mensaje('🫠', 'Esta vez, nada', detalle);
  }

  function contenido() {
    const r = S.r;
    if (S.phase === 'LOBBY') {
      if (S.mando) return mando.lobby(S);
      const c = S.players.find((p) => p.id === S.control);
      return mensaje('🎉', 'Ya estás dentro', c && c.online ? `${esc(c.nombre)} elige el juego desde su celular.` : 'Alguien tiene que tomar el control para empezar.');
    }
    if (S.phase === 'PODIUM') {
      if (Date.now() < podioEn) return mensaje('🥁', 'Y el primer lugar es para...', 'Mira la pantalla principal.');
      const lugar = S.players.filter((p) => p.puntos > jugador(yo.id).puntos).length + 1;
      return mensaje(['🥇', '🥈', '🥉'][lugar - 1] || '🎈', `Quedaste en ${lugar}.º lugar`, `${jugador(yo.id).puntos} puntos.`);
    }
    if (S.yo.paused && S.phase !== 'REVEAL') return mensaje('⏸️', 'Estás en pausa', S.mando ? 'Toca Control para volver a jugar.' : 'Pide a quien tiene el control que te incluya.');
    if (!r) return mensaje('👀', 'Ronda en curso', 'Entras en la siguiente.');
    if (S.phase === 'REVEAL') return resultado();

    const enviado = envio && envio.k === clave() ? envio.valor : null;
    const voto = r.miVoto !== null && r.miVoto !== undefined ? r.miVoto : enviado;

    if (S.game === 'mas') {
      if (voto !== null) return espera(`Votaste por ${esc(jugador(voto).nombre)}`);
      return `<p class="pregunta-movil">¿Quién es más probable que ${esc(r.pregunta)}?</p>${botonesJugadores(r.jugadores)}`;
    }
    if (S.game === 'impostor') {
      if (S.phase === 'ROLES') return `<p class="pregunta-movil">Categoría: <b>${esc(r.categoria)}</b></p>
        <button class="rol" id="rol"><span class="rol-tapa"><b>🫣</b>Mantén presionado para ver tu rol</span>
        <span class="rol-secreto ${r.esImpostor ? 'es-impostor' : ''}">${r.esImpostor ? `<strong>ERES EL IMPOSTOR</strong><small>Tu pista:</small><em>${esc(r.pista)}</em>` : `<small>La palabra es</small><strong>${esc(r.palabra)}</strong>`}</span></button>
        <p class="nota">${r.empieza === yo.id ? '<b>Tú empiezas.</b> Di una pista corta.' : `Empieza ${esc(jugador(r.empieza).nombre)}.`} Suelta para ocultar tu rol.</p>`;
      if (voto !== null) return espera(`Acusaste a ${esc(jugador(voto).nombre)}`);
      return `<p class="pregunta-movil">¿Quién es el impostor?</p>${botonesJugadores(r.jugadores.filter((id) => id !== yo.id))}`;
    }
    if (S.game === 'locas') {
      if (S.phase === 'PICKING') {
        const c = r.miCarta !== null ? r.miCarta : enviado;
        if (c !== null) return `<p class="pregunta-movil">${completar(r.pregunta, r.cartas[c])}</p>${espera('Carta enviada')}`;
        return `<p class="pregunta-movil">${completar(r.pregunta)}</p><div class="mano">${r.cartas.map((t, i) => `<button class="carta" data-valor="${i}" data-num>${esc(t)}</button>`).join('')}</div>`;
      }
      if (voto !== null) return espera('Voto enviado');
      if (leyendo) return mensaje('🎤', 'Mira la pantalla', 'Lean cada final en voz alta. Después votas aquí.');
      if (!r.respuestas.some((x) => !x.mia)) return mensaje('🃏', 'Solo está tu carta', 'Esta vez no puedes votar.');
      return `<p class="pregunta-movil">${completar(r.pregunta)}</p><div class="mano">${r.respuestas.map((x, i) => `
        <button class="carta" data-valor="${i}" data-num ${x.mia ? 'disabled' : ''}>${esc(x.texto)}${x.mia ? '<small>Esta es la tuya</small>' : ''}</button>`).join('')}</div>`;
    }
    if (S.game === 'mimica') {
      if (!r.soyActor) return mensaje(esc(jugador(r.actor).avatar), S.phase === 'READY' ? `Se prepara ${esc(jugador(r.actor).nombre)}` : `Adivina lo que hace ${esc(jugador(r.actor).nombre)}`, S.phase === 'READY' ? '' : 'Grita la respuesta. Abajo tienes las reacciones.');
      if (S.phase === 'READY') return `${mensaje('🙌', 'Te toca actuar', 'Sin hablar y sin hacer sonidos. Solo tú verás las palabras.')}<button class="btn btn-principal btn-enorme" data-accion="listo">¡Estoy listo!</button>`;
      const w = palabraActual();
      return `<div class="actor"><div class="actor-info"><span data-reloj></span><span>${palabra.hechas} ${palabra.hechas === 1 ? 'acierto' : 'aciertos'}</span></div>
        <div class="actor-palabra">${w ? `<small>${esc(w.categoria)}</small><strong>${esc(w.palabra)}</strong>` : '<small>Cargando la siguiente</small>'}</div>
        <button class="btn btn-si" data-palabra="si" ${w ? '' : 'disabled'}>✅ Acertaron</button>
        <button class="btn btn-borde" data-palabra="no" ${w ? '' : 'disabled'}>⏭️ Pasar</button></div>`;
    }
    if (S.game === 'prefieres') {
      if (voto !== null) return espera(`Prefieres: ${esc(r.opciones[voto])}`);
      return `<p class="pregunta-movil">¿Qué prefieres?</p><div class="botones-lados">${['A', 'B'].map((l) => `<button class="opcion op-${l}" data-valor="${l}"><span>${esc(r.opciones[l])}</span></button>`).join('<em>o</em>')}</div>
        <p class="nota">Los puntos son para la mayoría.</p>`;
    }
    if (S.game === 'ojo') {
      if (voto !== null) return espera(`Dijiste ${numero(voto)}`);
      return `<p class="pregunta-movil">${esc(r.pregunta)} <span class="reloj-movil" data-reloj></span></p>
        <form id="calculo" class="calculo" novalidate><input name="numero" inputmode="numeric" pattern="[0-9]*" maxlength="9" autocomplete="off" enterkeyhint="send" aria-label="Tu número" placeholder="0"><span>${esc(r.unidad)}</span>
        <button class="btn btn-principal">Enviar</button></form><p class="nota">Gana quien más se acerque.</p>`;
    }
    if (['trivia', 'emojis'].includes(S.game)) {
      if (voto !== null) return espera(`Marcaste ${voto}: ${esc(r.opciones[voto])}`);
      return `<p class="pregunta-movil">${S.game === 'emojis' ? `<b class="acertijo-movil">${esc(r.pregunta)}</b>${esc(r.categoria)} ` : `${esc(r.pregunta)} `}<span class="reloj-movil" data-reloj></span></p>
        <div class="botones-trivia">${['A', 'B', 'C', 'D'].map((l) => `<button class="opcion op-${l}" data-valor="${l}"><strong>${l}</strong><span>${esc(r.opciones[l])}</span></button>`).join('')}</div>`;
    }
    return '';
  }

  function pintarBarra() {
    const p = jugador(yo.id);
    const oculto = S.phase === 'REVEAL' && Date.now() < reveladoEn.en;
    if (!oculto || puntosVistos === null) puntosVistos = oculto ? p.puntos - ((S.r && S.r.gane) || 0) : p.puntos;
    const html = `<span class="ficha" style="--c:${color(yo.id)}"><b>${esc(p.avatar)}</b><span>${esc(p.nombre)}</span></span><strong>${puntosVistos}</strong>
      ${S.mando ? '<button class="btn-control" data-mando="abrir">🎮 Control</button>' : S.r ? '' : '<button class="btn-texto" data-accion="cambiar" aria-label="Cambiar nombre y avatar">✏️ Editar</button>'}<span class="conexion" data-estado="ok" role="status" aria-label="Conectado"></span>`;
    const b = $('#player-barra');
    if (b.dataset.html !== html || !b.innerHTML) { b.innerHTML = html; b.dataset.html = html; }
  }

  function pintar() {
    if (!S) return;
    leyendo = S.phase === 'VOTING' && ahora() < finLectura(S.r);
    pintarBarra();
    const html = contenido();
    // Solo se redibuja si cambió algo: así no se corta un toque ni se destapa el rol.
    if (html !== firma) {
      firma = html;
      const m = $('#player-main');
      m.className = `player-main ${S.game ? `g-${S.game}` : ''}`;
      m.innerHTML = html;
      scrollTo(0, 0);
      prepararRol();
      relojes();
    }
    const r = S.r;
    const voto = r && (r.miVoto !== null && r.miVoto !== undefined || r.miCarta !== null && r.miCarta !== undefined);
    // Mientras decide, su respuesta ocupa toda la pantalla; las reacciones vuelven al contestar.
    const decide = !!r && !S.yo.paused && !voto && !(envio && envio.k === clave()) && !leyendo
      && ['VOTING', 'PICKING', 'ANSWERING'].includes(S.phase) && !!$('#player-main [data-valor], #calculo');
    $('#player').classList.toggle('decidiendo', decide);
    masAbajo();
    mando.pintar(S, {
      oculto: Date.now() < (S.phase === 'PODIUM' ? podioEn : S.phase === 'REVEAL' ? reveladoEn.en : 0),
      libre: !r || S.yo.paused || voto || !!(envio && envio.k === clave()),
      actor: !!(r && r.soyActor)
    });
    cuentaMix(S.plan);
  }

  /** Avisa con un degradado que hay más opciones abajo. */
  function masAbajo() {
    const d = document.documentElement;
    $('#player').classList.toggle('hay-mas', d.scrollHeight - innerHeight - scrollY > 24);
  }

  function prepararRol() {
    const b = $('#rol');
    if (!b) return;
    let desde = 0;
    let visto = false;
    let cierre;
    const ver = (e) => {
      if (e.cancelable && e.type !== 'keydown') e.preventDefault();
      clearTimeout(cierre);
      desde = Date.now();
      b.classList.add('abierto');
      if (!visto) { visto = true; registrarVisto(); }
    };
    // Un toque corto también sirve: deja verlo un instante.
    const ocultar = () => {
      clearTimeout(cierre);
      cierre = setTimeout(() => b.classList.remove('abierto'), Math.max(0, 1300 - (Date.now() - desde)));
    };
    b.addEventListener('pointerdown', ver);
    ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach((n) => b.addEventListener(n, () => { if (b.classList.contains('abierto')) ocultar(); }));
    b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) ver(e); });
    b.addEventListener('keyup', ocultar);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function registrarVisto() {
    api.post({ role: 'player', action: 'answer', playerId: yo.id, rid: S.rid, phase: S.phase, value: 1 })
      .then((d) => sync.aplicar(d)).catch(() => {});
  }

  function relojes() {
    if (S) cuentaMix(S.plan);
    if (S && leyendo && ahora() >= finLectura(S.r)) { if (navigator.vibrate) navigator.vibrate(60); pintar(); }
    if (!S || !S.r || !S.r.endsAt) return;
    const seg = Math.ceil(Math.min(S.r.total, Math.max(0, S.r.endsAt - ahora())) / 1000);
    $$('[data-reloj]').forEach((el) => {
      el.textContent = `${seg} s`;
      el.classList.toggle('urgente', seg <= 10);
    });
  }

  function alCambiar(nuevo) {
    if (nuevo.yo.id !== yo.id) return;
    if (!nuevo.yo.existe) { reingresar(); return; }
    if (S && S.phase !== 'PODIUM' && nuevo.phase === 'PODIUM' && nuevo.players.some((p) => p.puntos)) {
      podioEn = Date.now() + RETRASO_PODIO;
      setTimeout(pintar, RETRASO_PODIO + 30);
    }
    if (S && nuevo.mando && !S.mando) { toast('Ahora tienes el control de la partida.'); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); }
    S = nuevo;
    if (!S.yo.joined) unirse();
    const k = clave();
    if (S.phase === 'REVEAL' && reveladoEn.k !== k) {
      reveladoEn = { k, en: Date.now() + RETRASO_RESULTADO };
      setTimeout(pintar, RETRASO_RESULTADO + 30);
    }
    if (S.r && S.phase === 'ACTING' && S.r.soyActor) {
      if (palabra.rid !== S.rid) palabra = { rid: S.rid, idx: S.r.idx, hechas: S.r.aciertos };
      palabra.idx = Math.max(palabra.idx, S.r.idx);
    }
    $('#reacciones').hidden = false;
    pintar();
  }

  function alTocar(e) {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.mando) { mando.tocar(b); return; }
    if (b.dataset.emoji) { reaccionar(b); return; }
    if (b.dataset.accion === 'cambiar') { mando.ocultar(); elegirPerfil(); return; }
    if (b.dataset.accion === 'azar') {
      const libres = $$('.avatar input:not(:disabled):not(:checked)');
      if (libres.length) libres[Math.floor(Math.random() * libres.length)].checked = true;
      return;
    }
    if (b.dataset.accion === 'reintentar') { elegirPerfil(); return; }
    if (!S) return;
    if (b.dataset.valor !== undefined) responder('num' in b.dataset ? Number(b.dataset.valor) : b.dataset.valor);
    else if (b.dataset.palabra) marcarPalabra(b.dataset.palabra === 'si');
    else if (b.dataset.accion === 'listo') {
      b.disabled = true;
      api.post({ role: 'player', action: 'ready', playerId: yo.id, rid: S.rid, phase: S.phase })
        .then((d) => sync.aplicar(d)).catch((err) => { b.disabled = false; toast(err.message); });
    }
  }

  function enviarCalculo(e) {
    if (e.target.id !== 'calculo') return;
    e.preventDefault();
    const digitos = e.target.numero.value.replace(/\D/g, '');
    if (!digitos) { toast('Escribe un número.'); e.target.numero.focus(); return; }
    e.target.numero.blur();
    responder(Number(digitos));
  }

  function iniciar() {
    $('#player').addEventListener('submit', enviarCalculo);
    $('#player').addEventListener('click', alTocar);
    document.addEventListener('pointerdown', () => window.NDJ.mantenerDespierto(), { once: true });
    sync = api.crearSync({
      params: () => ({ action: 'state', role: 'player', playerId: yo.id }),
      alCambiar,
      alConectar: (ok, m) => window.NDJ.pintarConexion($('#player'), ok, m)
    });
    mando.iniciar({
      enviar: (extra) => api.post(Object.assign({ role: 'player', playerId: yo.id, rid: S.rid, phase: S.phase }, extra)).then((d) => sync.aplicar(d)),
      repintar: pintar
    });
    addEventListener('scroll', masAbajo, { passive: true });
    addEventListener('resize', masAbajo);
    setInterval(relojes, 250);
    if (!yo.id) { elegirPerfil(); return; }
    $('#player-main').innerHTML = mensaje('⏳', 'Entrando');
    sync.iniciar();
  }

  window.NDJ.player = { iniciar };
})();
