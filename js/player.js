// Celular: elegir perfil, controles privados de cada fase y reacciones.
(function () {
  'use strict';

  const { pintarFondo, JUEGOS, PAQUETES, $, $$, esc, completar, toast, ahora, api, mando, cuentaMix, finLectura, numero, versos, sala, perderMesa } = window.NDJ;
  const CLAVE = 'ndj_jugador';
  // Deja que la pantalla principal revele primero; sin ella basta un momento de suspenso.
  const retrasoPodio = () => (S.pantalla ? 13500 : 2500);
  const retrasoResultado = () => (S.pantalla ? 6500 : 1800);
  const escenas = window.NDJ.crearEscenas();
  const { jugador, color, ficha, turnos, lectura, equipoDe, chapa, listaEquipos, sumaEquipos, tablero } = escenas;
  const reaccionesVistas = new Set();

  let yo = leerGuardado();
  let S = null;
  let sync = null;
  let firma = '';
  let envio = null;             // { k, valor } respuesta enviada y aún sin confirmar
  let palabra = { rid: 0, idx: 0, hechas: 0, faltas: 0 };
  let cantada = -1;             // última palabra que esta persona marcó como prohibida
  let hoja = { k: '', v: [], intentos: 0 }; // lo que va escribiendo en Basta
  let tachadas = { k: '', ids: new Set() };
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
    pintarFondo('');
    $('#reacciones').hidden = true;
    $('#player').classList.remove('decidiendo', 'hay-mas', 'eligiendo');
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
        <p class="error" role="alert">${esc(aviso)}</p>
        <button class="btn btn-principal btn-entrar">Entrar</button>
        <fieldset><legend>Si quieres, cambia tu avatar</legend><div class="avatares">${d.avatares.map((a) => `<label class="avatar" title="${dueno(a) ? `Lo tiene ${esc(dueno(a).nombre)}` : ''}">
          <input type="radio" name="avatar" value="${a}" ${a === elegido ? 'checked' : ''} ${dueno(a) ? 'disabled' : ''}><span>${a}</span></label>`).join('')}
          <button type="button" class="avatar" data-accion="azar" aria-label="Avatar al azar"><span>🎲</span></button></div></fieldset>
        </form>
        <button class="btn-texto" data-ir="">Volver</button>`;
      $('#registro').addEventListener('submit', enviarRegistro);
    } catch (e) {
      const detalle = e.name !== 'Error' ? 'Revisa tu conexión a internet.' : esc(e.message);
      $('#player-main').innerHTML = `${mensaje('📡', 'No se pudo conectar', detalle)}<button class="btn btn-principal" data-accion="reintentar">Reintentar</button>`;
    }
  }

  /** Quien ya jugó en este celular entra directo con su nombre; si algo lo impide, sale el formulario. */
  async function entrarDirecto() {
    $('#player-main').innerHTML = mensaje('⏳', `Entrando como ${esc(yo.nombre)}`);
    try {
      const d = await api.get({ action: 'players' });
      if (d.sinMesa) { perderMesa(d.error); return; }
      if (!d.ok) throw new Error(d.error);
      const libres = d.avatares.filter((a) => !d.ocupados.some((p) => p.avatar === a));
      await registrar(yo.nombre, libres.includes(yo.avatar) ? yo.avatar : libres[Math.floor(Math.random() * libres.length)]);
      toast(`Entraste como ${yo.nombre}.`);
    } catch (e) { elegirPerfil(e.name === 'Error' ? e.message : ''); }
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
  async function responder(valor, extra = {}) {
    const k = clave();
    if (envio && envio.k === k) return;
    envio = { k, valor };
    if (navigator.vibrate) navigator.vibrate(30);
    pintar();
    try {
      sync.aplicar(await api.post(Object.assign({ role: 'player', action: 'answer', playerId: yo.id, rid: S.rid, phase: S.phase, value: valor }, extra)));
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

  /** ¿Empieza con la letra de la ronda? Igual que en el servidor: con artículo o sin él. */
  function conLetra(texto) {
    const primera = (t) => t.normalize('NFD').replace(/[^a-z0-9]/gi, '').charAt(0).toUpperCase();
    return [texto, texto.replace(/^(el|la|los|las|un|una|unos|unas)\s+/i, '')].some((t) => primera(t) === S.r.letra);
  }
  function entregarHoja(basta) {
    const v = S.r.cats.map((_, i) => (hoja.k === clave() && hoja.v[i]) || '');
    if (basta && !S.r.basta) {
      const mal = v.findIndex((t) => !conLetra(t));
      if (mal >= 0) { toast(`Falta "${S.r.cats[mal]}" con ${S.r.letra}.`); $$('[data-hoja] input')[mal].focus(); return; }
    }
    if (document.activeElement) document.activeElement.blur();
    responder(v, basta ? { basta: true } : {});
  }
  function prepararHoja() {
    const f = $('#player-main [data-hoja]');
    if (!f) return;
    const k = clave();
    if (hoja.k !== k) hoja = { k, v: [], intentos: 0 };
    const campos = $$('input', f);
    campos.forEach((x, i) => {
      x.value = hoja.v[i] || '';
      const marcar = () => x.classList.toggle('mal', !!x.value.trim() && !conLetra(x.value));
      marcar();
      x.addEventListener('input', () => { hoja.v[i] = x.value; marcar(); });
      // "Siguiente" en el teclado pasa a la próxima categoría en vez de enviar.
      x.addEventListener('keydown', (e) => { if (e.key === 'Enter' && campos[i + 1]) { e.preventDefault(); campos[i + 1].focus(); } });
    });
    f.addEventListener('submit', (e) => { e.preventDefault(); entregarHoja(true); });
  }
  /** Al acabarse el tiempo se manda lo que haya escrito, aunque no haya tocado nada. */
  function entregarSola() {
    if (S.game !== 'basta' || S.phase !== 'WRITING' || !$('[data-hoja]') || ahora() < S.r.endsAt) return;
    if ((envio && envio.k === clave()) || hoja.intentos > 3) return;
    hoja.intentos++;
    entregarHoja(false);
  }
  function marcarFalta(idx) {
    cantada = idx;
    if (navigator.vibrate) navigator.vibrate(60);
    pintar();
    api.post({ role: 'player', action: 'word', playerId: yo.id, rid: S.rid, phase: S.phase, idx, falta: true })
      .then((d) => sync.aplicar(d)).catch((e) => { cantada = -1; toast(e.message); });
  }

  function marcarPalabra(ok, falta) {
    const { rid, phase } = S;
    const idx = palabra.idx;
    if (!palabraActual()) return;
    palabra.idx++;
    if (ok) palabra.hechas++;
    if (navigator.vibrate) navigator.vibrate(ok ? 40 : 15);
    pintar();
    // En fila: el servidor espera los índices en orden.
    colaPalabras = colaPalabras
      .then(() => api.post({ role: 'player', action: 'word', playerId: yo.id, rid, phase, idx, ok, falta }))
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
      ${sumaEquipos()}<div class="escena-movil">${escenas.ESCENAS[S.game](r)}</div>`;
  }

  function contenido() {
    const r = S.r;
    if (S.phase === 'LOBBY') {
      const mesa = `<div class="en-mesa" aria-label="En la mesa">${S.players.filter((p) => p.joined).map((p) => ficha(p.id)).join('')}</div>`;
      if (S.mando) return mando.lobby(S);
      const c = S.players.find((p) => p.id === S.control);
      return mensaje(esc(jugador(yo.id).avatar), 'Ya estás dentro', c && c.online ? `${esc(c.nombre)} elige el juego desde su celular.` : 'Alguien tiene que tomar el control para empezar.')
        + (S.paquete ? `<p class="nota">Preguntas: <b>${esc(PAQUETES[S.paquete])}</b></p>` : '')
        + (S.equipos ? `${listaEquipos()}<button class="btn btn-chico btn-borde" data-accion="miequipo">Cambiarme de equipo</button>` : mesa) + '<button class="btn btn-borde" data-invitar>📲 Invitar a más personas</button>';
    }
    if (S.phase === 'PODIUM') {
      if (Date.now() < podioEn) return mensaje('🥁', 'Y el primer lugar es para...', S.pantalla ? 'Mira la pantalla principal.' : '');
      const mio = S.equipos ? S.equipos.lista[equipoDe(yo.id)] : null;
      if (mio) {
        const n = S.equipos.lista.filter((q) => q.puntos > mio.puntos).length + 1;
        return mensaje(mio.icono, n === 1 ? `¡Ganó ${esc(mio.nombre)}!` : `${esc(mio.nombre)} quedó en ${n}.º lugar`, `Tú sumaste ${jugador(yo.id).puntos} puntos.`) + `<div class="escena-movil">${escenas.escenaPodio()}</div>`;
      }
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
        <p class="nota">${r.empieza === yo.id ? '<b>Tú empiezas.</b> Di una pista corta.' : `Empieza ${esc(jugador(r.empieza).nombre)}.`} Suelta para ocultar tu rol.</p>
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
    if (S.game === 'mimica' || S.game === 'prohibida') {
      const mimica = S.game === 'mimica';
      const quien = esc(jugador(r.actor).nombre);
      const vetadas = (w) => (w.no ? `<ul class="vetadas" aria-label="Palabras prohibidas">${w.no.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
      if (r.soyJuez && S.phase === 'ACTING') {
        const w = r.palabras[0];
        return `<div class="actor"><div class="actor-info"><span>👮 Vigila a ${quien}</span></div>
          <div class="actor-palabra"><strong>${esc(w.palabra)}</strong>${vetadas(w)}</div>
          <button class="btn btn-peligro btn-falta" data-falta="${r.idx}" ${cantada === r.idx ? 'disabled' : ''}>🚫 ¡La dijo!</button><p class="nota">Tócalo si dice la palabra, una prohibida o parte de ellas. No des pistas.</p></div>`;
      }
      if (!r.soyActor) {
        const adivino = r.adivinan.includes(yo.id);
        if (S.phase === 'READY') return mensaje(esc(jugador(r.actor).avatar), `Se prepara ${quien}`, r.soyJuez ? 'Te toca vigilar: verás la palabra y las prohibidas.' : adivino ? 'Te toca adivinar.' : '');
        if (!adivino) return mensaje('🤐', 'Esta vez no adivinas', `Le toca a ${chapa(equipoDe(r.actor))}`);
        return mensaje(esc(jugador(r.actor).avatar), mimica ? `Adivina lo que hace ${quien}` : `Adivina lo que describe ${quien}`, `Grita la respuesta. A distancia, háganlo por ${mimica ? 'videollamada' : 'llamada'}.`);
      }
      if (S.phase === 'READY') return `${mimica ? mensaje('🙌', 'Te toca actuar', 'Sin hablar y sin hacer sonidos. Solo tú verás las palabras.') : mensaje('🗣️', 'Te toca describir', 'Haz que adivinen la palabra sin decirla, ni las prohibidas, ni partes de ellas.')}<button class="btn btn-principal btn-enorme" data-accion="listo">¡Estoy listo!</button>`;
      const w = palabraActual();
      return `<div class="actor"><div class="actor-info"><span>${palabra.hechas} ${palabra.hechas === 1 ? 'acierto' : 'aciertos'}</span></div>
        <div class="actor-palabra">${w ? `${w.categoria ? `<small>${esc(w.categoria)}</small>` : ''}<strong>${esc(w.palabra)}</strong>${vetadas(w)}` : '<small>Cargando la siguiente</small>'}</div>
        <button class="btn btn-si" data-palabra="si" ${w ? '' : 'disabled'}>✅ Acertaron</button>
        <button class="btn btn-borde" data-palabra="no" ${w ? '' : 'disabled'}>⏭️ Pasar</button>${mimica || r.jueces.length ? '' : `<button class="btn-texto" data-palabra="falta" ${w ? '' : 'disabled'}>🚫 Se me salió una prohibida</button>`}</div>`;
    }
    if (S.game === 'prefieres') {
      if (voto !== null) return espera(`Prefieres: ${esc(r.opciones[voto])}`);
      return `<p class="pregunta-movil"><b>¿Qué prefieres?</b></p>
        <div class="botones-trivia botones-lados">${['A', 'B'].map((l) => `<button class="opcion op-${l}" data-valor="${l}"><span>${esc(r.opciones[l])}</span></button>`).join('<em>o</em>')}</div>`;
    }
    if (S.game === 'basta') {
      if (S.phase === 'WRITING') {
        if (r.miTexto || enviado !== null) return espera('Hoja entregada');
        return `<form class="hoja" data-hoja novalidate><p class="hoja-letra"><strong class="letra">${esc(r.letra)}</strong><span class="reloj-movil" data-reloj></span></p><p class="aviso-basta" data-basta role="status" hidden></p>
          ${r.cats.map((x, i) => `<label>${esc(x)}<input type="text" maxlength="${r.largo}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="${i < r.cats.length - 1 ? 'next' : 'done'}"></label>`).join('')}
          <button class="btn btn-principal btn-basta">✋ ¡BASTA!</button><button type="button" class="btn-texto" data-accion="entregar">Entregar así, con espacios vacíos</button></form>`;
      }
      if (voto !== null) return espera('Revisión enviada');
      return `<p class="pregunta-movil"><b>Letra ${esc(r.letra)}.</b> Toca lo que no valga</p>
        ${tablero(r.tablero, (x, i, clase, cuerpo) => (x.id === yo.id || x.mala ? '' : `<button class="${clase}" data-tachar="${i}:${esc(x.id)}" aria-pressed="false" style="--c:${color(x.id)}">${cuerpo}</button>`))}
        <button class="btn btn-principal" data-accion="revisado">Listo</button>`;
    }
    if (S.game === 'trivia') {
      if (voto !== null) return espera(`Marcaste ${voto}: ${esc(r.opciones[voto])}`);
      return `<p class="pregunta-movil">${esc(r.pregunta)}</p>
        <div class="botones-trivia">${['A', 'B', 'C', 'D'].map((l) => `<button class="opcion op-${l}" data-valor="${l}"><strong>${l}</strong><span>${esc(r.opciones[l])}</span></button>`).join('')}</div>`;
    }
    if (S.game === 'conoces') {
      const mio = r.sobre === yo.id;
      if (voto !== null) return espera(`${mio ? 'Contestaste' : 'Crees que dirá'}: ${esc(r.opciones[voto])}`);
      return `<p class="pregunta-movil"><b>${mio ? 'Es sobre ti. Contesta con la verdad.' : `¿Qué contestará ${esc(jugador(r.sobre).avatar)} ${esc(jugador(r.sobre).nombre)}?`}</b><br>${esc(r.pregunta)}</p>
        <div class="botones-trivia">${['A', 'B', 'C', 'D'].map((l) => `<button class="opcion op-${l}" data-valor="${l}"><strong>${l}</strong><span>${esc(r.opciones[l])}</span></button>`).join('')}</div>`;
    }
    if (S.game === 'ojo') {
      if (voto !== null) return espera(`Dijiste ${esc(numero(voto, r.unidad))}`);
      return `<p class="pregunta-movil">${esc(r.pregunta)}</p>
        <form class="libre" data-libre="numero" novalidate><label for="libre">${/^año$/i.test(r.unidad) ? 'Tu año' : `Tu cálculo, en ${esc(r.unidad)}`}</label>
        <input id="libre" type="text" inputmode="decimal" maxlength="15" autocomplete="off" enterkeyhint="send"><button class="btn btn-principal">Enviar</button></form>`;
    }
    if (S.game === 'emojis' || S.game === 'adivinanza') {
      if (voto !== null) return espera(voto ? '¡Le atinaste!' : 'Te rendiste');
      return `<p class="pregunta-movil">${r.categoria ? `<b>${esc(r.categoria)}</b> ` : ''}</p>
        ${S.game === 'emojis' ? `<p class="emojis">${esc(r.pregunta)}</p>` : `<p class="pregunta-movil verso">${versos(r.pregunta)}</p>`}<p class="ayuda" data-ayuda></p>
        <form class="libre" data-libre="intento" novalidate><label for="libre">¿Qué es? Puedes intentar las veces que quieras</label>
        <input id="libre" type="text" maxlength="100" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><p class="error" role="alert"></p><button class="btn btn-principal">Responder</button></form>
        <button class="btn-texto" data-accion="rendirse">Me rindo</button>`;
    }
    if (S.game === 'cuento') {
      if (S.phase === 'WRITING') {
        const t = r.miTexto !== null && r.miTexto !== undefined ? r.miTexto : enviado;
        if (t !== null) return `<p class="pregunta-movil">${completar(r.pregunta, t)}</p>${espera('Mentira enviada')}`;
        return `<p class="pregunta-movil">${completar(r.pregunta)}</p>
          <form class="libre" data-libre="texto" novalidate><label for="libre">Inventa algo que suene verdadero</label>
          <input id="libre" type="text" maxlength="${r.largo}" autocomplete="off" autocapitalize="sentences" enterkeyhint="send"><button class="btn btn-principal">Enviar mi mentira</button></form>`;
      }
      if (voto !== null) return espera('Voto enviado');
      return `<p class="pregunta-movil"><b>¿Cuál es la verdad?</b><br>${completar(r.pregunta)}</p><div class="mano">${r.respuestas.map((x, i) => `
        <button class="carta" data-valor="${i}" data-num ${x.mia ? 'disabled' : ''}>${esc(x.texto)}${x.mia ? '<small>Esta la inventaste tú</small>' : ''}</button>`).join('')}</div>`;
    }
    return '';
  }

  /** Qué se juega, en qué ronda van y cuánto tiempo queda: siempre en el mismo lugar. */
  function franja() {
    if (!S.r) return '';
    const p = S.plan;
    const ronda = !p || p.total < 2 ? '' : p.doble ? '🔥 Vale doble' : `Ronda ${p.n}/${p.total}`;
    return `<div class="franja"><button data-reglas="${S.game}" aria-label="Cómo se juega ${esc(JUEGOS[S.game].corto)}">${JUEGOS[S.game].icono} <b>${esc(JUEGOS[S.game].corto)}</b><i>?</i></button><span>${ronda}</span><strong data-reloj></strong></div>${S.r.endsAt ? '<div class="tiempo" aria-hidden="true"><i data-tiempo></i></div>' : ''}`;
  }

  function pintarBarra() {
    const p = jugador(yo.id);
    const oculto = S.phase === 'REVEAL' && Date.now() < reveladoEn.en;
    if (!oculto || puntosVistos === null) puntosVistos = oculto ? p.puntos - ((S.r && S.r.gane) || 0) : p.puntos;
    const html = `<span class="ficha" style="--c:${color(yo.id)}"><b>${esc(p.avatar)}</b><span>${esc(p.nombre)}</span></span><strong>${puntosVistos}</strong>
      ${S.mando ? '<button class="btn-control" data-mando="abrir">🎮 Control</button>' : S.r ? '' : '<button class="btn-texto" data-accion="cambiar" aria-label="Cambiar nombre y avatar">✏️ Editar</button>'}<span class="conexion" data-estado="ok" role="status" aria-label="Conectado"></span>${franja()}`;
    const b = $('#player-barra');
    if (b.dataset.html !== html || !b.innerHTML) { b.innerHTML = html; b.dataset.html = html; ponerReloj(); }
  }

  /** El estado con la forma que esperan las escenas de la pantalla principal. */
  function paraEscena() {
    return S.r && S.r.respuestas ? Object.assign({}, S, { r: Object.assign({}, S.r, { respuestas: S.r.respuestas.map((x) => x.texto) }) }) : S;
  }

  function pintar() {
    if (!S) return;
    pintarFondo(S.r ? S.game : '');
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
      prepararHoja();
      if (tachadas.k !== clave()) tachadas = { k: clave(), ids: new Set() };
      $$('[data-tachar]').forEach((b) => b.setAttribute('aria-pressed', String(tachadas.ids.has(b.dataset.tachar))));
      relojes();
    }
    escenas.ponerAyuda($('#player-main'));
    // El grito de ¡BASTA! llega mientras se escribe: va aparte para no cerrar el teclado.
    const grito = $('[data-basta]');
    if (grito && S.r.basta && grito.hidden) {
      grito.textContent = `✋ ¡${jugador(S.r.basta).nombre} gritó BASTA! Termina ya.`;
      grito.hidden = false;
      $('.btn-basta').textContent = 'Entregar mi hoja';
      if (navigator.vibrate) navigator.vibrate([60, 60, 60]);
    }
    // El orden y las pistas llegan durante la ronda: van aparte para no destapar el rol ni cortar lo que se escribe.
    const caja = $('[data-turnos]');
    if (caja) { const t = turnos(S.r); if (caja.dataset.html !== t) { caja.innerHTML = t; caja.dataset.html = t; } }
    const r = S.r;
    const voto = r && (r.miVoto !== null && r.miVoto !== undefined || r.miCarta !== null && r.miCarta !== undefined || r.miTexto !== null && r.miTexto !== undefined);
    // Mientras decide, su respuesta ocupa toda la pantalla; las reacciones vuelven al contestar.
    const decide = !!r && !S.yo.paused && !voto && !(envio && envio.k === clave()) && !leyendo
      && ['VOTING', 'PICKING', 'ANSWERING', 'WRITING', 'REVIEW'].includes(S.phase) && !!$('#player-main [data-valor], #player-main [data-libre], #player-main [data-hoja], #player-main [data-accion=revisado]');
    $('#player').classList.toggle('decidiendo', decide);
    $('#player').classList.toggle('eligiendo', S.phase === 'LOBBY' && !!S.mando);
    masAbajo();
    mando.pintar(S, {
      oculto: Date.now() < (S.phase === 'PODIUM' ? podioEn : S.phase === 'REVEAL' ? reveladoEn.en : 0),
      libre: !r || S.yo.paused || voto || !!(envio && envio.k === clave()),
      actor: !!(r && r.soyActor),
      equipos: listaEquipos(true)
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
    ponerReloj();
    if (S && S.r && S.r.endsAt) entregarSola();
  }
  function ponerReloj() {
    if (!S || !S.r || !S.r.endsAt) return;
    const resta = Math.min(S.r.total, Math.max(0, S.r.endsAt - ahora()));
    const barra = $('[data-tiempo]');
    if (barra) barra.style.transform = `scaleX(${resta / S.r.total})`;
    const seg = Math.ceil(resta / 1000);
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
    if (S.phase !== 'ACTING') cantada = -1;
    const k = clave();
    if (S.phase === 'REVEAL' && reveladoEn.k !== k) {
      reveladoEn = { k, en: Date.now() + retrasoResultado() };
      setTimeout(pintar, retrasoResultado() + 30);
    }
    if (S.r && S.phase === 'ACTING' && S.r.soyActor) {
      if (palabra.rid !== S.rid) palabra = { rid: S.rid, idx: S.r.idx, hechas: S.r.aciertos, faltas: S.r.faltas };
      if (S.r.faltas > palabra.faltas && S.r.jueces.length) { toast('🚫 ¡Dijiste una prohibida!'); if (navigator.vibrate) navigator.vibrate([80, 40, 80]); }
      palabra.faltas = S.r.faltas;
      // Lo propio va adelantado; al ponerse al día manda la cuenta del servidor.
      if (S.r.idx >= palabra.idx) { palabra.idx = S.r.idx; palabra.hechas = S.r.aciertos; }
    }
    $('#reacciones').hidden = false;
    pintar();
  }

  function alTocar(e) {
    const b = e.target.closest('button');
    if (!b || b.disabled || b.closest('form[data-libre]') || b.type === 'submit' && b.closest('form[data-hoja]')) return;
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
    else if (b.dataset.palabra) marcarPalabra(b.dataset.palabra === 'si', b.dataset.palabra === 'falta');
    else if (b.dataset.falta) marcarFalta(Number(b.dataset.falta));
    else if (b.dataset.tachar) {
      const x = b.dataset.tachar;
      if (!tachadas.ids.delete(x)) tachadas.ids.add(x);
      b.setAttribute('aria-pressed', String(tachadas.ids.has(x)));
    }
    else if (b.dataset.accion === 'revisado') responder([...tachadas.ids]);
    else if (b.dataset.accion === 'entregar') entregarHoja(false);
    else if (b.dataset.accion === 'miequipo') {
      b.disabled = true;
      api.post({ role: 'player', action: 'equipo', playerId: yo.id, valor: equipoDe(yo.id) + 1 })
        .then((d) => { b.disabled = false; sync.aplicar(d); }).catch((err) => { b.disabled = false; toast(err.message); });
    }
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
    if (!yo.id) { if (yo.nombre) entrarDirecto(); else elegirPerfil(); return; }
    $('#player-main').innerHTML = mensaje('⏳', 'Entrando');
    sync.iniciar();
  }

  window.NDJ.player = { iniciar };
})();
