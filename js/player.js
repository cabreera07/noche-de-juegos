// Celular: elegir perfil, controles privados de cada fase y reacciones.
(function () {
  'use strict';

  const { JUEGOS, $, $$, esc, completar, toast, ahora, api, mando, cuentaMix, finLectura, numero, versos, sala, perderMesa } = window.NDJ;
  const CLAVE = 'ndj_jugador';
  // Deja que la pantalla principal revele primero; sin ella basta un momento de suspenso.
  const retrasoPodio = () => (S.pantalla ? 13500 : 2500);
  const retrasoResultado = () => (S.pantalla ? 6500 : 1800);
  const escenas = window.NDJ.crearEscenas();
  const { jugador, color, ficha, turnos, lectura } = escenas;
  const reaccionesVistas = new Set();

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
  let borrador = { k: '', texto: '' }; // lo que va escribiendo, por si hay que corregirlo
  let leyendo = false;          // la pantalla está leyendo los remates de Respuestas Locas

  // En otra mesa se conserva el nombre y el avatar, pero se entra como alguien nuevo.
  function leerGuardado() { try { const g = JSON.parse(localStorage.getItem(CLAVE)); return !g || !g.nombre ? {} : g.sala === sala ? g : { nombre: g.nombre, avatar: g.avatar }; } catch (e) { return {}; } }
  function guardar(perfil) { try { localStorage.setItem(CLAVE, JSON.stringify(perfil)); } catch (e) { /* modo privado */ } }

  const clave = () => `${S.rid}:${S.phase}`;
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
      if (d.sinMesa) { perderMesa(d.error); return; }
      if (!d.ok) throw new Error(d.error);
      const otros = d.ocupados.filter((p) => p.id !== yo.id);
      const dueno = (a) => otros.find((p) => p.avatar === a);
      const libres = d.avatares.filter((a) => !dueno(a));
      const elegido = libres.includes(yo.avatar) ? yo.avatar : libres[Math.floor(Math.random() * libres.length)];
      $('#player-main').innerHTML = `<form id="registro" class="registro" novalidate>
        <p class="mesa-codigo">Mesa <b>${esc(sala)}</b></p><label for="nombre">¿Cómo te llamas?</label>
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
    yo = { id: d.yo.id, nombre, avatar, sala };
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

  /** Emojis y Adivinanzas: se puede intentar muchas veces, así que el campo se queda abierto. */
  async function intentar(f, valor) {
    const k = clave();
    const campo = $('input', f);
    const boton = $('button', f);
    const aviso = $('.error', f);
    if (boton.disabled) return;
    boton.disabled = true;
    aviso.textContent = '';
    try {
      const cuerpo = f.dataset.libre === 'pista' ? { action: 'pista', texto: valor } : { action: 'answer', value: valor };
      sync.aplicar(await api.post(Object.assign({ role: 'player', playerId: yo.id, rid: S.rid, phase: S.phase }, cuerpo)));
    } catch (e) {
      if (!S || clave() !== k) return;
      aviso.textContent = e.message;
      if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
      campo.select();
    } finally {
      boton.disabled = false;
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
    const n = S.r.faltan - ((S.r.miVoto ?? S.r.miCarta ?? S.r.miTexto ?? null) === null ? 1 : 0);
    return mensaje('✅', texto, n > 0 ? (n === 1 ? 'Falta 1 persona.' : `Faltan ${n} personas.`) : 'Ya casi.');
  }

  function resultado() {
    const r = S.r;
    if (Date.now() < reveladoEn.en) return mensaje('🥁', S.pantalla ? 'Mira la pantalla' : 'Redoble', 'Viene el resultado.');
    const mios = jugador(yo.id).puntos;
    const lugar = S.players.filter((p) => p.puntos > mios).length + 1;
    const vas = mios ? `Vas en ${lugar}.º lugar.` : '';
    let nota = '';
    if (S.game === 'ojo' && r.miVoto !== null) nota = `Dijiste ${esc(numero(r.miVoto, r.unidad))}. `;
    if (S.game === 'impostor' && r.esImpostor) nota = r.atrapado ? 'Te atraparon. ' : 'Te saliste con la tuya. ';
    // El resultado completo va también aquí: quien juega a distancia no ve la pantalla.
    return `<div class="mi-resultado ${r.gane ? 'gana' : ''}"><strong>${r.gane ? `+${r.gane}` : '🫠'}</strong><p><b>${r.gane ? (S.plan && S.plan.doble ? 'Puntos dobles para ti' : 'Puntos para ti') : 'Esta vez, nada'}</b><br>${nota}${vas}</p></div>
      <div class="escena-movil">${escenas.ESCENAS[S.game](r)}</div>`;
  }

  function contenido() {
    const r = S.r;
    if (S.phase === 'LOBBY') {
      const mesa = `<div class="en-mesa" aria-label="En la mesa">${S.players.filter((p) => p.joined).map((p) => ficha(p.id)).join('')}</div>`;
      if (S.mando) return mesa + mando.lobby(S);
      const c = S.players.find((p) => p.id === S.control);
      return mensaje('🎉', 'Ya estás dentro', c && c.online ? `${esc(c.nombre)} elige el juego desde su celular.` : 'Alguien tiene que tomar el control para empezar.')
        + mesa + '<button class="btn btn-borde" data-invitar>📲 Invitar a más personas</button>';
    }
    if (S.phase === 'PODIUM') {
      if (Date.now() < podioEn) return mensaje('🥁', 'Y el primer lugar es para...', S.pantalla ? 'Mira la pantalla principal.' : '');
      const lugar = S.players.filter((p) => p.puntos > jugador(yo.id).puntos).length + 1;
      return mensaje(['🥇', '🥈', '🥉'][lugar - 1] || '🎈', `Quedaste en ${lugar}.º lugar`, `${jugador(yo.id).puntos} puntos.`) + `<div class="escena-movil">${escenas.escenaPodio()}</div>`;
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
        <p class="nota">${r.empieza === yo.id ? '<b>Tú empiezas.</b> Di una pista corta.' : `Empieza ${esc(jugador(r.empieza).nombre)}.`} Suelta para ocultar tu rol. <span data-reloj></span></p>
        <div data-turnos></div>
        ${r.miPista ? '' : `<form class="libre" data-libre="pista" novalidate><label for="libre">¿Juegan a distancia? Escribe tu pista en tu turno</label>
        <input id="libre" type="text" maxlength="${r.largo}" autocomplete="off" enterkeyhint="send"><p class="error" role="alert"></p><button class="btn btn-borde">Mandar pista</button></form>`}`;
      if (voto !== null) return espera(`Acusaste a ${esc(jugador(voto).nombre)}`);
      return `<p class="pregunta-movil">¿Quién es el impostor?</p>${Object.keys(r.pistas).length ? turnos(r) : ''}${botonesJugadores(r.jugadores.filter((id) => id !== yo.id))}`;
    }
    if (S.game === 'locas') {
      if (S.phase === 'PICKING') {
        const c = r.miCarta !== null ? r.miCarta : enviado;
        if (c !== null) return `<p class="pregunta-movil">${completar(r.pregunta, r.cartas[c])}</p>${espera('Carta enviada')}`;
        return `<p class="pregunta-movil">${completar(r.pregunta)}</p><div class="mano">${r.cartas.map((t, i) => `<button class="carta" data-valor="${i}" data-num>${esc(t)}</button>`).join('')}</div>`;
      }
      if (voto !== null) return espera('Voto enviado');
      if (leyendo) return `<div class="escena-movil lectura">${escenas.ESCENAS.locas(paraEscena().r)}<p class="nota">Lean cada final en voz alta. Después votas aquí.</p></div>`;
      if (!r.respuestas.some((x) => !x.mia)) return mensaje('🃏', 'Solo está tu carta', 'Esta vez no puedes votar.');
      return `<p class="pregunta-movil">${completar(r.pregunta)}</p><div class="mano">${r.respuestas.map((x, i) => `
        <button class="carta" data-valor="${i}" data-num ${x.mia ? 'disabled' : ''}>${esc(x.texto)}${x.mia ? '<small>Esta es la tuya</small>' : ''}</button>`).join('')}</div>`;
    }
    if (S.game === 'mimica') {
      if (!r.soyActor) return mensaje(esc(jugador(r.actor).avatar), S.phase === 'READY' ? `Se prepara ${esc(jugador(r.actor).nombre)}` : `Adivina lo que hace ${esc(jugador(r.actor).nombre)}`, S.phase === 'READY' ? '' : 'Grita la respuesta. A distancia, háganlo por videollamada.');
      if (S.phase === 'READY') return `${mensaje('🙌', 'Te toca actuar', 'Sin hablar y sin hacer sonidos. Solo tú verás las palabras.')}<button class="btn btn-principal btn-enorme" data-accion="listo">¡Estoy listo!</button>`;
      const w = palabraActual();
      return `<div class="actor"><div class="actor-info"><span data-reloj></span><span>${palabra.hechas} ${palabra.hechas === 1 ? 'acierto' : 'aciertos'}</span></div>
        <div class="actor-palabra">${w ? `<small>${esc(w.categoria)}</small><strong>${esc(w.palabra)}</strong>` : '<small>Cargando la siguiente</small>'}</div>
        <button class="btn btn-si" data-palabra="si" ${w ? '' : 'disabled'}>✅ Acertaron</button>
        <button class="btn btn-borde" data-palabra="no" ${w ? '' : 'disabled'}>⏭️ Pasar</button></div>`;
    }
    if (S.game === 'trivia') {
      if (voto !== null) return espera(`Marcaste ${voto}: ${esc(r.opciones[voto])}`);
      return `<p class="pregunta-movil">${esc(r.pregunta)} <span class="reloj-movil" data-reloj></span></p>
        <div class="botones-trivia">${['A', 'B', 'C', 'D'].map((l) => `<button class="opcion op-${l}" data-valor="${l}"><strong>${l}</strong><span>${esc(r.opciones[l])}</span></button>`).join('')}</div>`;
    }
    if (S.game === 'conoces') {
      const mio = r.sobre === yo.id;
      if (voto !== null) return espera(`${mio ? 'Contestaste' : 'Crees que dirá'}: ${esc(r.opciones[voto])}`);
      return `<p class="pregunta-movil"><b>${mio ? 'Es sobre ti. Contesta con la verdad.' : `¿Qué contestará ${esc(jugador(r.sobre).avatar)} ${esc(jugador(r.sobre).nombre)}?`}</b> <span class="reloj-movil" data-reloj></span><br>${esc(r.pregunta)}</p>
        <div class="botones-trivia">${['A', 'B', 'C', 'D'].map((l) => `<button class="opcion op-${l}" data-valor="${l}"><strong>${l}</strong><span>${esc(r.opciones[l])}</span></button>`).join('')}</div>`;
    }
    if (S.game === 'ojo') {
      if (voto !== null) return espera(`Dijiste ${esc(numero(voto, r.unidad))}`);
      return `<p class="pregunta-movil">${esc(r.pregunta)} <span class="reloj-movil" data-reloj></span></p>
        <form class="libre" data-libre="numero" novalidate><label for="libre">${/^año$/i.test(r.unidad) ? 'Tu año' : `Tu cálculo, en ${esc(r.unidad)}`}</label>
        <input id="libre" type="text" inputmode="decimal" maxlength="15" autocomplete="off" enterkeyhint="send"><button class="btn btn-principal">Enviar</button></form>`;
    }
    if (S.game === 'emojis' || S.game === 'adivinanza') {
      if (voto !== null) return espera(voto ? '¡Le atinaste!' : 'Te rendiste');
      return `<p class="pregunta-movil">${r.categoria ? `<b>${esc(r.categoria)}</b> ` : ''}<span class="reloj-movil" data-reloj></span></p>
        ${S.game === 'emojis' ? `<p class="emojis">${esc(r.pregunta)}</p>` : `<p class="pregunta-movil verso">${versos(r.pregunta)}</p>`}<p class="ayuda" data-ayuda></p>
        <form class="libre" data-libre="intento" novalidate><label for="libre">¿Qué es? Puedes intentar las veces que quieras</label>
        <input id="libre" type="text" maxlength="100" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><p class="error" role="alert"></p><button class="btn btn-principal">Responder</button></form>
        <button class="btn-texto" data-accion="rendirse">Me rindo</button>`;
    }
    if (S.game === 'cuento') {
      if (S.phase === 'WRITING') {
        const t = r.miTexto !== null && r.miTexto !== undefined ? r.miTexto : enviado;
        if (t !== null) return `<p class="pregunta-movil">${completar(r.pregunta, t)}</p>${espera('Mentira enviada')}`;
        return `<p class="pregunta-movil">${completar(r.pregunta)} <span class="reloj-movil" data-reloj></span></p>
          <form class="libre" data-libre="texto" novalidate><label for="libre">Inventa algo que suene verdadero</label>
          <input id="libre" type="text" maxlength="${r.largo}" autocomplete="off" autocapitalize="sentences" enterkeyhint="send"><button class="btn btn-principal">Enviar mi mentira</button></form>`;
      }
      if (voto !== null) return espera('Voto enviado');
      return `<p class="pregunta-movil"><b>¿Cuál es la verdad?</b><br>${completar(r.pregunta)}</p><div class="mano">${r.respuestas.map((x, i) => `
        <button class="carta" data-valor="${i}" data-num ${x.mia ? 'disabled' : ''}>${esc(x.texto)}${x.mia ? '<small>Esta la inventaste tú</small>' : ''}</button>`).join('')}</div>`;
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

  /** El estado con la forma que esperan las escenas de la pantalla principal. */
  function paraEscena() {
    return S.r && S.r.respuestas ? Object.assign({}, S, { r: Object.assign({}, S.r, { respuestas: S.r.respuestas.map((x) => x.texto) }) }) : S;
  }

  function pintar() {
    if (!S) return;
    escenas.usar(paraEscena());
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
      prepararLibre();
      relojes();
    }
    escenas.ponerAyuda($('#player-main'));
    // El orden y las pistas llegan durante la ronda: van aparte para no destapar el rol ni cortar lo que se escribe.
    const caja = $('[data-turnos]');
    if (caja) { const t = turnos(S.r); if (caja.dataset.html !== t) { caja.innerHTML = t; caja.dataset.html = t; } }
    const r = S.r;
    const voto = r && (r.miVoto !== null && r.miVoto !== undefined || r.miCarta !== null && r.miCarta !== undefined || r.miTexto !== null && r.miTexto !== undefined);
    // Mientras decide, su respuesta ocupa toda la pantalla; las reacciones vuelven al contestar.
    const decide = !!r && !S.yo.paused && !voto && !(envio && envio.k === clave()) && !leyendo
      && ['VOTING', 'PICKING', 'ANSWERING', 'WRITING'].includes(S.phase) && !!$('#player-main [data-valor], #player-main [data-libre]');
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

  /** Convierte lo escrito en número: "1,500" y "1.500" son mil quinientos; "2,5" es dos y medio. */
  function leerNumero(t) {
    let s = t.replace(/\s/g, '');
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
    s = s.replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
  }

  function prepararLibre() {
    const f = $('#player-main [data-libre]');
    if (!f) return;
    const campo = $('input', f);
    const k = clave();
    if (borrador.k === k) campo.value = borrador.texto;
    campo.addEventListener('input', () => { borrador = { k, texto: campo.value }; });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const texto = campo.value.trim();
      const valor = f.dataset.libre === 'numero' ? leerNumero(texto) : texto;
      if (valor === null || valor === '') { toast(f.dataset.libre === 'numero' ? 'Escribe solo un número.' : 'Escribe algo primero.'); campo.focus(); return; }
      if (['intento', 'pista'].includes(f.dataset.libre)) { intentar(f, valor); return; }
      campo.blur();
      responder(valor);
    });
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
    if (S && leyendo && ahora() < finLectura(S.r)) pintar();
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
      podioEn = Date.now() + retrasoPodio();
      setTimeout(pintar, retrasoPodio() + 30);
    }
    if (S && nuevo.mando && !S.mando) { toast('Ahora tienes el control de la partida.'); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); }
    const primera = !S;
    S = nuevo;
    escenas.usar(paraEscena());
    // Sin pantalla principal, las reacciones de todos se ven en cada celular.
    S.reacciones.forEach((x) => { if (!reaccionesVistas.has(x.k)) { reaccionesVistas.add(x.k); if (!primera && !S.pantalla) escenas.flotar(x); } });
    if (!S.yo.joined) unirse();
    const k = clave();
    if (S.phase === 'REVEAL' && reveladoEn.k !== k) {
      reveladoEn = { k, en: Date.now() + retrasoResultado() };
      setTimeout(pintar, retrasoResultado() + 30);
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
    if (!b || b.disabled || b.closest('form[data-libre]')) return;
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
    else if (b.dataset.accion === 'rendirse') responder(false);
    else if (b.dataset.palabra) marcarPalabra(b.dataset.palabra === 'si');
    else if (b.dataset.accion === 'listo') {
      b.disabled = true;
      api.post({ role: 'player', action: 'ready', playerId: yo.id, rid: S.rid, phase: S.phase })
        .then((d) => sync.aplicar(d)).catch((err) => { b.disabled = false; toast(err.message); });
    }
  }

  function iniciar() {
    $('#player').addEventListener('click', alTocar);
    document.addEventListener('pointerdown', () => window.NDJ.mantenerDespierto(), { once: true });
    sync = api.crearSync({
      params: () => ({ action: 'state', role: 'player', playerId: yo.id }),
      alCambiar,
      alPerderMesa: perderMesa,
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
