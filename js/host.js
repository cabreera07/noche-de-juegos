// Pantalla Principal: lobby, escenario de cada juego, narrador, marcador y podio.
(function () {
  'use strict';

  const { JUEGOS, disponibles, numero, personas, alcanza, juegoAlAzar, $, $$, esc, esperar, completar, toast, ahora, api, audio, director, cuentaMix, finLectura } = window.NDJ;
  const MEDALLAS = ['🥇', '🥈', '🥉'];
  // Cada juego tiene su música; con dos pistas se alternan.
  const PISTAS = { inicio: ['inicio'], mas: ['mas', 'mas_2'], impostor: ['impostor', 'impostor_2'], locas: ['locas'], mimica: ['mimica'], trivia: ['trivia'], prefieres: ['mas_2', 'mas'], ojo: ['trivia'], emojis: ['locas', 'trivia'] };
  const DE_OPCIONES = ['trivia', 'emojis'];

  let S = null;              // último estado recibido
  let sync = null;
  let frases = {};
  let firma = '';            // qué hay dibujado en el escenario
  let faseVista = '';        // rid:phase ya procesada (sonidos y voces)
  let suspenso = false;      // mientras dura el redoble no se adelantan los puntos
  let puntosVistos = null;
  let ultimoJuego = null;
  let ambiente = '';          // qué música está puesta
  const sonoReaccion = {};
  let juegoAnterior = '';
  let mostrado = false;      // el show ya empezó (audio desbloqueado)
  let ocupado = false;
  let ultimoSegundo = null;
  let pasoLeido = '';         // último remate que ya sonó
  let faltaUno = { clave: '', desde: 0, dicho: false };
  let comentario = { clave: '', en: 0 };
  let confirmar = { accion: '', hasta: 0 };
  const reaccionesVistas = new Set();
  let primeraLectura = true;
  let tactil = false;        // normalmente esta pantalla solo se mira: se maneja desde un celular
  try { tactil = localStorage.getItem('ndj_tactil') === '1'; } catch (e) { /* modo privado */ }

  // ── Utilidades ──
  const jugador = (id) => S.players.find((p) => p.id === id) || { id, nombre: '¿?', avatar: '❔', audio: '', puntos: 0 };
  const color = (id) => `var(--j${Math.max(0, S.players.findIndex((p) => p.id === id)) % 10})`;
  const nombres = (ids) => {
    const n = ids.map((id) => jugador(id).nombre);
    return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
  };
  const orden = () => S.players.filter((p) => p.joined || p.puntos).sort((a, b) => b.puntos - a.puntos);
  const ficha = (id, extra = '') => `<span class="ficha" style="--c:${color(id)}"><b>${esc(jugador(id).avatar)}</b>${esc(jugador(id).nombre)}${extra}</span>`;
  const clave = (s) => `${s.rid}:${s.phase}`;

  function subtitulo(texto) {
    const el = $('#narrador');
    el.textContent = texto;
    el.classList.remove('entra');
    void el.offsetWidth;
    el.classList.add('entra');
  }

  function narrar(evento, vars = {}) {
    // Se descartan las frases a las que les falte algún dato.
    const opciones = (frases[evento] || []).filter((t) => (t.match(/\{(\w+)\}/g) || []).every((v) => vars[v.slice(1, -1)] !== undefined));
    if (!opciones.length) return;
    const t = opciones[Math.floor(Math.random() * opciones.length)];
    subtitulo(t.replace(/\{(\w+)\}/g, (_, v) => vars[v]));
  }

  function ambientar(donde) {
    if (ambiente === donde) return;
    ambiente = donde;
    audio.musica(`${director.sacar(`pista_${donde}`, PISTAS[donde])}.mp3`);
  }

  async function enviar(action, extra = {}) {
    if (ocupado || !S) return;
    ocupado = true;
    $('#host').classList.add('ocupado');
    try {
      sync.aplicar(await api.post(Object.assign({ role: 'host', action, rid: S.rid, phase: S.phase }, extra)));
    } catch (e) {
      toast(e.message);
    } finally {
      ocupado = false;
      $('#host').classList.remove('ocupado');
    }
  }

  // ── Quién maneja la partida ──
  const control = () => S.players.find((p) => p.id === S.control);
  function pintarControl() {
    const c = control();
    let html = '';
    if (!tactil && c && c.online && (S.r || S.phase === 'LOBBY')) html = ''; // en plena ronda no aporta y el lobby ya lo dice
    else if (!tactil && c && c.online) html = `🎮 <b>${esc(c.nombre)}</b> maneja la partida desde su celular`;
    else if (!tactil && personas(S.players)) html = '🎮 Nadie tiene el control. Toquen <b>Tomar el control</b> en un celular';
    const el = $('#quien-controla');
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
    el.hidden = !html;
  }
  function ponerTactil(si) {
    tactil = si;
    $('#host').classList.toggle('solo-ver', !si);
    $('#btn-tactil').setAttribute('aria-pressed', String(si));
  }
  function aplicarSonido() {
    audio.ajustar(S.sonido);
    $('#btn-musica').setAttribute('aria-pressed', String(S.sonido.musica));
    $('#btn-voces').setAttribute('aria-pressed', String(S.sonido.voces));
  }

  // ── Marcador ──
  function pintarMarcador() {
    if (!suspenso || !puntosVistos) {
      const nuevos = {};
      S.players.forEach((p) => { nuevos[p.id] = p.puntos; });
      const subieron = puntosVistos ? S.players.filter((p) => p.puntos > (puntosVistos[p.id] || 0)).map((p) => p.id) : [];
      puntosVistos = nuevos;
      if (subieron.length) setTimeout(() => subieron.forEach((id) => {
        const el = $(`.atril[data-id="${CSS.escape(id)}"]`);
        if (el) el.classList.add('sube');
      }), 30);
    }
    const r = S.r;
    const max = Math.max(0, ...Object.values(puntosVistos));
    // La corona solo dice algo si la llevan pocos.
    const corona = max > 0 && Object.values(puntosVistos).filter((n) => n === max).length <= 2;
    const visibles = S.players.filter((p) => p.joined);
    const html = visibles.map((p) => {
      let estado = '';
      let texto = '';
      if (p.paused) { estado = 'pausa'; texto = '⏸️'; }
      else if (r && r.respondieron.includes(p.id)) { estado = 'listo'; texto = '✅'; }
      const pts = puntosVistos[p.id] || 0;
      return `<button class="atril ${estado} ${p.online ? '' : 'fuera'}" data-id="${esc(p.id)}" style="--c:${color(p.id)}"
        title="${p.paused ? 'Volver a incluir' : 'Poner en pausa'} a ${esc(p.nombre)}" aria-label="${esc(p.nombre)}, ${pts} puntos">
        <span class="atril-cara">${esc(p.avatar)}<i>${texto}</i>${corona && pts === max ? '<b>👑</b>' : ''}</span>
        <span class="atril-datos"><span class="atril-nombre">${esc(p.nombre)}</span><strong>${pts}</strong></span></button>`;
    }).join('');
    const m = $('#marcador');
    if (m.dataset.html !== html) { m.innerHTML = html; m.dataset.html = html; }
    m.classList.toggle('apretado', visibles.length > 5);
  }

  // ── Controles del anfitrión ──
  function pintarControles() {
    const faltan = S.r ? S.r.esperados.filter((id) => !S.r.respondieron.includes(id)).length : 0;
    const cuantos = `(${faltan === 1 ? 'falta' : 'faltan'} ${faltan})`;
    const etiqueta = {
      ROLES: 'Pasar a votación', READY: 'Empezar sin esperar', ACTING: 'Terminar turno',
      PICKING: faltan ? `Votar ya ${cuantos}` : 'Pasar a votación',
      VOTING: faltan ? `Revelar ya ${cuantos}` : 'Revelar',
      ANSWERING: faltan ? `Revelar ya ${cuantos}` : 'Revelar'
    }[S.phase];
    const b = (accion, texto, clase = 'btn-borde') => {
      const pide = confirmar.accion === accion && Date.now() < confirmar.hasta;
      return `<button class="btn btn-chico ${pide ? 'btn-peligro' : clase}" data-accion="${accion}">${pide ? '¿Seguro? Toca otra vez' : texto}</button>`;
    };
    let html = '';
    if (S.phase === 'REVEAL') html += b('next', S.plan && !S.plan.sigue ? 'Terminar' : 'Siguiente ronda', 'btn-principal');
    if (S.phase === 'REVEAL' && S.plan && (S.plan.sigueEn || S.plan.pausa)) html += b('pausa', S.plan.pausa ? '▶️ Reanudar' : '⏸️ Pausar');
    if (S.phase !== 'REVEAL' && etiqueta) html += b('advance', etiqueta, 'btn-principal');
    if (S.phase !== 'LOBBY') html += b('menu', S.phase === 'PODIUM' ? 'Volver a los juegos' : 'Cambiar de juego');
    if (S.phase === 'LOBBY') {
      html += b('bot', '🤖 Agregar bot');
      if (S.players.some((p) => p.bot)) html += b('quitarbot', 'Quitar bot');
    }
    if (S.phase !== 'PODIUM') html += b('podium', 'Ir al podio');
    html += b('reset', 'Reiniciar partida', 'btn-texto');
    const c = $('#controles');
    if (c.dataset.html !== html) { c.innerHTML = html; c.dataset.html = html; }
  }

  // ── Escenas ──
  const cabecera = (r) => `<div class="tema"><span>${JUEGOS[S.game].icono} ${esc(JUEGOS[S.game].corto)}</span>${r && r.categoria ? `<span class="categoria">${esc(r.categoria)}</span>` : ''}${S.plan && S.plan.total > 1 ? `<span class="ronda-n ${S.plan.doble ? 'doble' : ''}">${S.plan.doble ? '🔥 Última ronda: puntos dobles' : S.plan.sigue ? `Ronda ${S.plan.n} de ${S.plan.total}` : 'Última ronda'}</span>` : ''}</div>`;
  /** Al ver el resultado de un mix, adelanta qué juego viene. */
  const sigue = () => (S.phase === 'REVEAL' && S.plan && S.plan.mix ? `<p class="sigue">${S.plan.sigue ? `Sigue: ${JUEGOS[S.plan.sigue].icono} <b>${esc(JUEGOS[S.plan.sigue].corto)}</b>${S.plan.sigueDoble ? ' con puntos dobles 🔥' : ''}` : 'Sigue: 🏆 <b>el podio</b>'}<span data-auto></span></p>` : '');
  /** A quién se espera. Se llena aparte para no redibujar la escena con cada respuesta. */
  const esperaVotos = () => (['VOTING', 'PICKING'].includes(S.phase) && !lectura() ? '<p class="faltan" data-faltan></p>' : '');
  function pintarFaltan() {
    const el = $('[data-faltan]');
    if (!el || !S.r) return;
    const f = S.r.esperados.filter((id) => !S.r.respondieron.includes(id));
    const html = !f.length || !S.r.respondieron.length ? '' : f.length > 2 ? `Faltan ${f.length} de ${S.r.esperados.length}`
      : `${f.length === 1 ? 'Solo falta' : 'Faltan'} ${f.map((id) => `${esc(jugador(id).avatar)} <b>${esc(jugador(id).nombre)}</b>`).join(' y ')}`;
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  }
  /** Esta pantalla no se desliza: si la escena no cabe, se encoge completa hasta que quepa. En la TV, si sobra lugar, crece. */
  function encajar() {
    const e = $('#escenario');
    const c = $('.cuadro', e);
    if (!c) return;
    c.classList.remove('encogido');
    c.style.cssText = '';
    const estilo = getComputedStyle(e);
    const alto = e.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
    const ancho = c.offsetWidth;
    const cabe = c.offsetHeight <= alto + 1;
    if (cabe && !matchMedia('(min-aspect-ratio: 3/2)').matches) return;
    c.classList.add('encogido');
    const medir = (s) => {
      c.style.width = `${ancho / s}px`;
      c.style.setProperty('--s', s);
      return c.offsetHeight * s <= alto && c.scrollWidth <= c.clientWidth + 1;
    };
    if (cabe) {
      // Al crecer, el texto se acomoda en más líneas: se queda el tamaño más grande que cabe.
      for (let s = 1.6; s > 1.01; s -= 0.05) if (medir(s)) return;
      medir(1);
      return;
    }
    for (let s = 0.95; s >= 0.45; s -= 0.05) {
      if (medir(s)) break;
    }
  }
  const reloj = () => '<div class="reloj" hidden><strong></strong><div class="focos" aria-hidden="true"></div></div>';

  function barras(conteo, destacados) {
    const max = Math.max(1, ...Object.values(conteo));
    const todos = Object.keys(conteo).sort((a, b) => conteo[b] - conteo[a]);
    // Con mesa grande, quien no recibió votos solo quita espacio.
    const ids = todos.length > 5 ? todos.filter((id) => conteo[id]) : todos;
    return `<div class="barras">${ids.map((id, i) => `
      <div class="fila-barra ${destacados.includes(id) ? 'top' : ''}" style="--c:${color(id)};--w:${(conteo[id] / max) * 100}%;--i:${i}">
        <span class="fila-nombre">${esc(jugador(id).avatar)} ${esc(jugador(id).nombre)}</span>
        <span class="fila-pista"><i></i></span><strong>${conteo[id]}</strong>
      </div>`).join('')}</div>`;
  }
  function premios(puntos) {
    const ids = Object.keys(puntos).sort((a, b) => puntos[b] - puntos[a]);
    if (ids.length > 4) {
      // Muchos ganadores: se agrupan por puntos y se ven solo las caras.
      const grupos = [...new Set(ids.map((id) => puntos[id]))];
      return `<div class="premios">${grupos.map((n) => `<span class="ficha grupo"><em>+${n}</em>${ids.filter((id) => puntos[id] === n).map((id) => `<b title="${esc(jugador(id).nombre)}" style="--c:${color(id)}">${esc(jugador(id).avatar)}</b>`).join('')}</span>`).join('')}</div>`;
    }
    return ids.length ? `<div class="premios">${ids.map((id) => ficha(id, ` <em>+${puntos[id]}</em>`)).join('')}</div>` : '';
  }

  /** Orden para hablar; la pista de cada bot aparece cuando le toca. */
  function turnos(r) {
    return `<ol class="turnos">${r.orden.map((id) => `<li style="--c:${color(id)}"><b>${esc(jugador(id).avatar)}</b><span>${esc(jugador(id).nombre)}</span>
      ${r.pistas[id] ? `<q>${esc(r.pistas[id])}</q>` : ''}</li>`).join('')}</ol>`;
  }

  /** Qué remate se está leyendo: primero la frase con el hueco y luego su final. Null si no toca leer. */
  function lectura() {
    const r = S && S.r;
    if (!r || S.phase !== 'VOTING' || ahora() >= finLectura(r)) return null;
    const t = Math.max(0, ahora() - r.lectura.desde);
    const i = Math.min(r.respuestas.length - 1, Math.floor(t / r.lectura.cada));
    return { i, remate: t - i * r.lectura.cada > 1100 };
  }
  function leer() {
    if (!S || !mostrado || !S.r || !S.r.lectura || S.phase !== 'VOTING') return;
    const l = lectura();
    const paso = `${S.rid}:${l ? `${l.i}${l.remate}` : 'fin'}`;
    if (paso === pasoLeido) return;
    pasoLeido = paso;
    if (!l) S.r.respuestas.slice(0, 6).forEach((_, i) => audio.sfx('carta', { en: i * 0.09 }));
    else if (l.remate) audio.sfx(l.i === S.r.respuestas.length - 1 ? 'remate' : 'boing', { tono: 0.9 + l.i * 0.06 });
    pintar();
  }

  const ESCENAS = {
    mas(r) {
      const frase = `¿Quién es más probable que ${esc(r.pregunta)}?`;
      if (S.phase === 'VOTING') return `${cabecera(r)}<h2 class="frase">${frase}</h2><p class="pista">Voten en su celular. Nadie verá su voto.</p>`;
      return `${cabecera(r)}<h2 class="frase frase-chica">${frase}</h2>${barras(r.res.conteo, r.res.top)}
        ${r.res.top.length ? premios(r.res.puntos) : '<p class="pista">Nadie votó esta vez.</p>'}`;
    },
    impostor(r) {
      if (S.phase === 'ROLES') return `${cabecera(r)}<h2 class="frase">Empieza ${esc(jugador(r.orden[0]).nombre)}</h2>${turnos(r)}${reloj()}
        <p class="pista">Miren su rol en el celular. En este orden, cada quien dice una pista corta.</p>`;
      if (S.phase === 'VOTING') return `${cabecera(r)}<h2 class="frase gigante">¿Quién es el impostor?</h2>${Object.keys(r.pistas).length ? turnos(r) : ''}<p class="pista">Acusen desde su celular.</p>`;
      const x = r.res;
      const titulo = x.anulada ? 'Nadie votó' : x.expulsado ? `Acusaron a ${esc(jugador(x.expulsado).nombre)}` : 'Hubo empate';
      const veredicto = x.anulada ? 'Ronda sin puntos' : x.atrapado ? '¡Era el impostor!' : x.expulsado ? 'Y era inocente' : 'El impostor se escapa';
      return `${cabecera(r)}<div class="dos"><div class="veredicto ${x.atrapado ? 'bien' : 'mal'}">
          <div class="cara-grande" style="--c:${color(x.impostor)}">${esc(jugador(x.impostor).avatar)}</div>
          <p>${titulo}</p><h2>${veredicto}</h2>
          <p>El impostor: <b>${esc(jugador(x.impostor).nombre)}</b><br>La palabra: <b>${esc(x.palabra)}</b></p>
        </div>${barras(x.conteo, x.top)}</div>${premios(x.puntos)}`;
    },
    locas(r) {
      if (S.phase === 'PICKING') return `${cabecera(r)}<h2 class="frase">${completar(r.pregunta)}</h2><p class="pista">Elijan una carta en su celular.</p>`;
      const l = lectura();
      if (l) return `${cabecera(r)}<h2 class="frase ${l.remate ? 'remata' : ''}">${completar(r.pregunta, l.remate ? r.respuestas[l.i] : '')}</h2>
        <p class="puntos-lectura" aria-label="Final ${l.i + 1} de ${r.respuestas.length}">${r.respuestas.map((_, i) => `<i class="${i <= l.i ? 'on' : ''}"></i>`).join('')}</p>`;
      if (S.phase === 'VOTING') return `${cabecera(r)}<h2 class="frase frase-chica">${completar(r.pregunta)}</h2>
        <div class="cartas">${r.respuestas.map((t, i) => `<div class="carta" style="--i:${i}">${esc(t)}</div>`).join('')}</div>`;
      const max = Math.max(1, ...r.res.respuestas.map((x) => x.votos));
      const [mejor, ...resto] = r.res.respuestas;
      const otras = resto.length > 5 ? resto.filter((x) => x.votos).slice(0, 5) : resto;
      // Con un solo ganador, su frase completa se luce; con empate se muestran todas por igual.
      if (mejor && mejor.votos && !(otras[0] && otras[0].votos === mejor.votos)) return `${cabecera(r)}<h2 class="frase frase-media remata">${completar(r.pregunta, mejor.texto)}</h2>
        <p class="autor-frase">${ficha(mejor.id, ` <em>+${r.res.puntos[mejor.id]}</em>`)} <span>${mejor.votos} ${mejor.votos === 1 ? 'voto' : 'votos'}</span></p>
        <div class="cartas otras">${otras.map((x, i) => `<div class="carta autor" style="--i:${i};--c:${color(x.id)}">${esc(x.texto)}<footer><span>${esc(jugador(x.id).avatar)} ${esc(jugador(x.id).nombre)}</span><strong>${x.votos}</strong></footer></div>`).join('')}</div>`;
      return `${cabecera(r)}<h2 class="frase frase-chica">${completar(r.pregunta)}</h2>
        <div class="cartas">${r.res.respuestas.map((x, i) => `<div class="carta autor ${x.votos === max ? 'top' : ''}" style="--i:${i};--c:${color(x.id)}">
          ${esc(x.texto)}<footer><span>${esc(jugador(x.id).avatar)} ${esc(jugador(x.id).nombre)}</span><strong>${x.votos || ''}</strong></footer></div>`).join('')
          || '<p class="pista">Nadie eligió carta a tiempo.</p>'}</div>`;
    },
    mimica(r) {
      const a = jugador(r.actor);
      const cara = `<div class="cara-grande" style="--c:${color(r.actor)}">${esc(a.avatar)}</div>`;
      if (S.phase === 'READY') return `${cabecera()}${cara}<h2 class="frase">Actúa ${esc(a.nombre)}</h2>
        <p class="pista">El turno empieza cuando toque «¡Estoy listo!» en su celular.</p>
        <div class="elegir"><span>Cambiar actor</span>${r.jugadores.filter((id) => id !== r.actor).map((id) => `<button class="ficha" data-actor="${esc(id)}" style="--c:${color(id)}"><b>${esc(jugador(id).avatar)}</b>${esc(jugador(id).nombre)}</button>`).join('')}</div>`;
      if (S.phase === 'ACTING') return `${cabecera()}<h2 class="frase frase-chica">${esc(a.avatar)} ${esc(a.nombre)} está actuando</h2>
        <div class="conteo"><strong data-vivo="aciertos">${r.aciertos}</strong><span>aciertos</span></div>${reloj()}`;
      const n = r.res.palabras.length;
      return `${cabecera()}${cara}<h2 class="frase">${esc(a.nombre)}: ${n} ${n === 1 ? 'palabra' : 'palabras'}</h2>
        ${n ? `<div class="premios">${r.res.palabras.map((w) => `<span class="ficha">${esc(w)}</span>`).join('')}</div>` : '<p class="pista">Ni una. Valió la intención.</p>'}${premios(r.res.puntos)}`;
    },
    prefieres(r) {
      const fin = S.phase === 'REVEAL';
      const lado = (l) => {
        const suyos = fin ? Object.keys(r.res.votos).filter((id) => r.res.votos[id] === l) : [];
        return `<div class="lado op-${l} ${fin ? (r.res.top.includes(l) ? '' : 'apagada') : ''}"><strong>${esc(r.opciones[l])}</strong>
          ${fin ? `<b class="lado-n">${r.res.conteo[l]}</b><i>${suyos.map((id) => `<span title="${esc(jugador(id).nombre)}">${esc(jugador(id).avatar)}</span>`).join('')}</i>` : ''}</div>`;
      };
      const x = r.res;
      return `${cabecera(r)}<div class="lados">${lado('A')}<em>o</em>${lado('B')}</div>
        ${!fin ? '' : `<p class="pista">${!x.top.length ? 'Nadie votó esta vez.' : x.top.length === 2 ? 'Empate: 50 puntos para cada quien.' : 'La mayoría manda.'}</p>${premios(x.puntos)}`}`;
    },
    ojo(r) {
      if (S.phase !== 'REVEAL') return `${cabecera(r)}<h2 class="frase">${esc(r.pregunta)}</h2><p class="pista">Escriban un número en su celular.</p>${reloj()}`;
      const x = r.res;
      return `${cabecera(r)}<h2 class="frase frase-chica">${esc(r.pregunta)}</h2><p class="cifra"><strong>${numero(x.correcta)}</strong> ${esc(r.unidad)}</p>
        ${x.lista.length ? `<ol class="calculos">${x.lista.map((c) => `<li class="${x.puntos[c.id] ? '' : 'lejos'}" style="--c:${color(c.id)}"><span>${esc(jugador(c.id).avatar)} ${esc(jugador(c.id).nombre)}</span>
          <strong>${numero(c.valor)}</strong><em>${x.puntos[c.id] ? `+${x.puntos[c.id]}` : ''}</em></li>`).join('')}</ol>` : '<p class="pista">Nadie se animó.</p>'}`;
    },
    emojis(r) { return ESCENAS.trivia(r); },
    trivia(r) {
      const emojis = S.game === 'emojis';
      const fin = S.phase === 'REVEAL';
      const quienes = (l) => (fin ? Object.keys(r.res.votos).filter((id) => r.res.votos[id] === l).map((id) => `<b title="${esc(jugador(id).nombre)}">${esc(jugador(id).avatar)}</b>`).join('') : '');
      return `${cabecera(r)}<h2 class="frase ${emojis ? 'acertijo' : fin ? 'frase-chica' : 'frase-media'}">${esc(r.pregunta)}</h2>
        <div class="opciones">${['A', 'B', 'C', 'D'].map((l) => `<div class="opcion op-${l} ${fin ? (l === r.res.correcta ? 'correcta' : 'apagada') : ''}">
          <strong>${l}</strong><span>${esc(r.opciones[l])}</span><i>${quienes(l)}</i></div>`).join('')}</div>
        ${fin ? (r.res.rapido ? `<p class="pista">⚡ ${esc(jugador(r.res.rapido).nombre)} contestó primero y suma ${S.plan && S.plan.doble ? 100 : 50} extra.</p>${premios(r.res.puntos)}` : '<p class="pista">Nadie acertó.</p>') : reloj()}`;
    }
  };

  function enlaceJugador() { return `${location.origin}${location.pathname}#jugador`; }
  function qr() {
    try {
      const q = window.qrcode(0, 'M');
      q.addData(enlaceJugador());
      q.make();
      return q.createSvgTag({ scalable: true, margin: 2 });
    } catch (e) {
      return '<p>No cargó el código QR. Escriban la dirección de abajo.</p>';
    }
  }

  function escenaLobby() {
    const n = personas(S.players);
    const juegos = disponibles(S);
    const c = control();
    const titulo = !n ? 'Falta alguien para empezar' : !tactil && c ? `${esc(c.nombre)} elige el juego` : 'Elijan un juego';
    const nota = n ? (n < 3 ? 'Si son menos de 3, los bots completan la mesa.' : 'Uno solo, o un 🎉 mix de todos con podio al final.') : 'Quien entre primero maneja la partida desde su celular.';
    return `<div class="lobby">
      <div class="lobby-qr"><div class="qr">${qr()}</div>
        <h2>Escaneen para entrar</h2><p class="enlace">${esc(enlaceJugador().replace(/^https?:\/\//, '').replace('#jugador', ''))}</p></div>
      <div class="lobby-juegos ${juegos.length > 5 ? 'dobles' : ''}"><h2>${titulo}</h2>${nota ? `<p class="lobby-nota">${nota}</p>` : ''}
        ${juegos.map((k) => `<button class="juego g-${k}" data-juego="${k}" ${!alcanza(k, n) ? 'disabled' : ''}>
          <span>${JUEGOS[k].icono}</span><div><strong>${esc(juegos.length > 5 ? JUEGOS[k].corto : JUEGOS[k].nombre)}</strong><small>${esc(JUEGOS[k].nota)}</small></div></button>`).join('')}
        <button class="btn btn-principal btn-chico" data-mix ${n ? '' : 'disabled'}>🎉 Mix de juegos</button>
        <button class="btn btn-borde btn-chico" data-sorpresa ${n ? '' : 'disabled'}>🎲 Que decida la suerte</button>
      </div></div>`;
  }

  function escenaPodio() {
    const o = orden();
    if (!o.length || !o[0].puntos) return '<h2 class="frase">Todavía no hay puntos</h2><p class="pista">Jueguen al menos una ronda y vuelvan por su corona.</p>';
    // Con empate se comparte el lugar.
    const lugar = (p) => o.filter((x) => x.puntos > p.puntos).length;
    const tres = o.slice(0, 3);
    // Con mesa grande, la tabla sigue desde el cuarto: los tres primeros ya están en el podio.
    const tabla = o.length > 6 ? o.slice(3) : o;
    return `<div class="podio-escena"><div class="podio">${[1, 0, 2].filter((i) => tres[i]).map((i) => {
      const p = tres[i];
      return `<div class="escalon e${lugar(p)}" style="--c:${color(p.id)}"><span class="cara-grande">${esc(p.avatar)}</span>
        <b>${esc(p.nombre)}</b><div class="bloque"><i>${MEDALLAS[lugar(p)]}</i><strong>${p.puntos}</strong></div></div>`;
    }).join('')}</div>
      <div class="podio-lado">
        <ol class="tabla">${tabla.map((p) => `<li style="--c:${color(p.id)}"><span>${lugar(p) + 1}.º</span><b>${esc(p.avatar)} ${esc(p.nombre)}</b><strong>${p.puntos}</strong></li>`).join('')}</ol>
        <div class="titulos">${(S.podio ? S.podio.titulos : []).map((t) => `<div class="titulo"><strong>${esc(t.titulo)}</strong><span>${esc(nombres(t.ids))}</span><small>${esc(t.detalle)}</small></div>`).join('')}</div>
      </div></div>`;
  }

  function pintarEscenario() {
    const base = S.r ? Object.assign({}, S.r, { respondieron: 0, esperados: 0, aciertos: 0 }) : null;
    const nueva = JSON.stringify([S.phase, S.game, S.rid, base, S.podio, S.phase === 'LOBBY' && [S.control, tactil], lectura(), S.juegos,
      // La cuenta y la pausa van aparte: no deben repetir las animaciones del resultado.
      S.plan && Object.assign({}, S.plan, { sigueEn: 0, pausa: 0 }),
      S.phase === 'LOBBY' || S.phase === 'PODIUM' ? S.players.map((p) => [p.id, p.nombre, p.avatar, p.joined, p.paused, p.puntos, p.bot]) : 0]);
    if (nueva !== firma) {
      firma = nueva;
      const e = $('#escenario');
      e.className = `escenario ${S.game ? `g-${S.game}` : ''} f-${S.phase}`;
      e.innerHTML = `<div class="cuadro">${S.phase === 'LOBBY' ? escenaLobby() : S.phase === 'PODIUM' ? escenaPodio() : ESCENAS[S.game](S.r) + esperaVotos() + sigue()}</div>`;
      e.scrollTop = 0;
      tictac();
      cuentaMix(S.plan);
      encajar();
    }
    pintarFaltan();
    cuentaMix(S.plan);
    if (S.r && S.phase === 'ACTING') {
      const v = $('[data-vivo="aciertos"]');
      if (v && v.textContent !== String(S.r.aciertos)) {
        if (S.r.aciertos > Number(v.textContent)) audio.sfx('acierto');
        v.textContent = S.r.aciertos;
        v.classList.remove('late'); void v.offsetWidth; v.classList.add('late');
      }
    }
  }

  // ── Cronómetro: una tira de focos que se van apagando ──
  function tictac() {
    const caja = $('.reloj');
    if (!S || !S.r || !S.r.endsAt || !caja) return;
    const resta = Math.min(S.r.total, Math.max(0, S.r.endsAt - ahora()));
    const seg = Math.ceil(resta / 1000);
    const focos = $('.focos', caja);
    const N = 25;
    if (!focos.children.length) focos.innerHTML = '<i></i>'.repeat(N);
    caja.hidden = false;
    $('strong', caja).textContent = S.r.total > 60000 ? `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}` : seg;
    const vivos = Math.ceil((resta / S.r.total) * N);
    Array.from(focos.children).forEach((f, i) => f.classList.toggle('off', i >= vivos));
    caja.classList.toggle('urgente', seg <= 10);

    const marca = `${S.rid}:${seg}`;
    if (marca === ultimoSegundo) return;
    ultimoSegundo = marca;
    if (seg <= 5 && seg > 0) audio.sfx('tic');
    if (seg === 10 && mostrado) { audio.apurar(true); director.decir('espera', 'diez'); }
    if (seg === 0) setTimeout(() => sync.ya(), 900); // el servidor cierra la fase al vencer
  }

  // ── Presentación: qué suena y qué se dice en cada cambio de fase ──
  function vars(r) {
    const o = orden();
    const v = {};
    if (r && r.res) {
      const g = r.res.ganadores;
      if (g.length) { v.ganador = nombres(g); v.puntos = r.res.puntos[g[0]]; }
      const u = o[o.length - 1];
      if (u && o.length > 1 && !g.includes(u.id) && u.puntos < o[0].puntos) v.ultimo = u.nombre;
      if (r.res.impostor) v.impostor = jugador(r.res.impostor).nombre;
    }
    if (r && r.orden) v.empieza = jugador(r.orden[0]).nombre;
    if (r && r.actor) v.actor = jugador(r.actor).nombre;
    return v;
  }

  function anunciarFase() {
    const r = S.r;
    audio.cortarMusica(false);
    audio.apurar(false);
    ambientar(S.phase === 'LOBBY' ? 'inicio' : S.game);
    if (S.phase === 'LOBBY') { ultimoJuego = null; narrar('lobby'); return; }

    let entrarRonda = null;
    const inicial = !['VOTING', 'ACTING'].includes(S.phase) || ['mas', 'prefieres'].includes(S.game);
    if (inicial) {
      audio.callarVoces();
      audio.sfx('ronda');
      const cambio = ultimoJuego !== S.game;
      if (cambio && S.game === 'locas') audio.sfx('boing', { en: 0.25 });
      if (cambio && [...DE_OPCIONES, 'ojo'].includes(S.game)) audio.sfx('ding', { en: 0.25 });
      if (S.plan && S.plan.doble) audio.sfx('brillo', { en: 0.5 });
      ultimoJuego = S.game;
      entrarRonda = () => director.ronda(S.game, cambio);
    }
    if (S.phase === 'ACTING') audio.sfx('silbato');
    if (S.game === 'impostor') narrar(S.phase === 'ROLES' ? 'impostor_inicio' : 'impostor_voto', vars(r));
    else if (S.game === 'locas' && S.phase === 'VOTING') narrar('locas_voto');
    else if (S.game === 'mimica') narrar('mimica_inicio', vars(r));
    else narrar('esperando_varios');
    // La voz va al final para que su subtítulo no lo tape la frase escrita.
    if (entrarRonda) entrarRonda();
  }

  function telonSuspenso() {
    const e = $('#escenario');
    e.className = `escenario ${S.game ? `g-${S.game}` : ''} f-SUSPENSO`;
    e.innerHTML = '<div class="suspenso" aria-label="Revelando"><i></i><i></i><i></i></div>';
    firma = '';
    $('#narrador').textContent = '';
  }

  async function anunciarResultado(k) {
    const x = S.r.res;
    const vigente = () => S && clave(S) === k;
    telonSuspenso();
    const hayPuntos = x.ganadores.length > 0;
    const unGanador = x.ganadores.length === 1 && S.game !== 'impostor' && S.game !== 'mimica';
    audio.callarVoces();
    audio.apurar(false);
    audio.cortarMusica(true);
    if (x.motivo === 'tiempo') { audio.sfx('silbato'); await esperar(600); }
    // Antes del redoble: a veces anuncia, y el nombre aparece justo en el golpe.
    const anuncio = unGanador && director.sacar('anuncio', [true, false]) ? 'ganador'
      : x.motivo === 'todos' ? 'todos'
      : x.motivo !== 'tiempo' ? '' : [...DE_OPCIONES, 'ojo', 'mimica'].includes(S.game) ? 'tiempo_corto' : 'tiempo';
    const dijo = anuncio ? await Promise.race([director.decir('antes', anuncio), esperar(6000)]) : false;
    if (!vigente()) return;
    await esperar(director.suspenso(S.game, dijo));
    if (!vigente()) return;

    suspenso = false;
    pintar();
    const v = vars(S.r);
    const victoria = x.ganadores.length > 1 ? 'victoria_varios' : 'victoria_ronda';
    let final = hayPuntos ? 'gana' : 'pierde';
    let momento = hayPuntos ? '' : 'nadie';
    let especial = 0;
    if (S.game === 'impostor') {
      if (!x.anulada) {
        final = x.atrapado ? 'gana' : 'impostor';
        momento = x.atrapado ? 'atrapado' : 'impostor_gana';
        especial = 0.4;
      } else momento = '';
      narrar(x.anulada ? 'sin_votos' : x.atrapado ? 'impostor_atrapado' : 'impostor_gana', v);
    } else if (S.game === 'mas' || S.game === 'locas') {
      const empate = (S.game === 'mas' ? x.top : x.ganadores).length > 1;
      if (empate) { final = 'empate'; momento = 'empate'; }
      else momento = hayPuntos ? (S.game === 'mas' ? 'comentar' : 'bien') : '';
      narrar(empate ? 'empate' : hayPuntos ? victoria : 'sin_votos', v);
    } else if (S.game === 'mimica') {
      const n = x.palabras.length;
      final = n ? 'gana' : 'pierde';
      momento = n >= 5 ? 'bien' : n ? '' : 'nadie';
      narrar('mimica_fin', Object.assign(v, { total: `${n} ${n === 1 ? 'palabra' : 'palabras'}` }));
    } else if (S.game === 'prefieres') {
      const empate = x.top.length === 2;
      if (empate) { final = 'empate'; momento = 'empate'; }
      else momento = hayPuntos ? 'comentar' : '';
      narrar(empate ? 'empate' : hayPuntos ? 'victoria_varios' : 'sin_votos', v);
    } else if (S.game === 'ojo') {
      momento = x.lista.some((c) => !c.dif) ? 'bien' : '';
      narrar(hayPuntos ? victoria : 'sin_votos', v);
    } else {
      if (hayPuntos && x.acertaron.length === S.r.jugadores.length) momento = 'bien';
      narrar(hayPuntos ? victoria : 'trivia_fail', v);
    }
    const espera = director.remate(final);
    if (dijo && anuncio === 'ganador') audio.playVoiceSequence([jugador(x.ganadores[0]).audio]);
    await esperar(espera);
    if (!vigente()) return;
    if (x.cambioLider) {
      narrar('cambio_lider', { lider: jugador(x.lider).nombre });
      if (await director.decir('resultado', 'cambio_lider', 0.4)) momento = '';
    }
    if (momento && vigente()) await director.decir('resultado', momento, especial);
    if (vigente()) audio.cortarMusica(false);
  }

  async function anunciarPodio(k) {
    const o = orden();
    const vigente = () => S && clave(S) === k;
    audio.callarVoces();
    ultimoJuego = null;
    if (!o.length || !o[0].puntos) { suspenso = false; ambientar('inicio'); audio.cortarMusica(false); return; }
    const primeros = o.filter((p) => p.puntos === o[0].puntos);
    // El primer lugar no se ve hasta que el narrador termina la frase y cae el golpe.
    telonSuspenso();
    audio.apurar(false);
    audio.cortarMusica(true);
    await director.voz('podio_final');
    if (!vigente()) return;
    await esperar(director.suspenso('podio', true));
    if (!vigente()) return;
    suspenso = false;
    pintar();
    narrar('podio', { ganador: nombres(primeros.map((p) => p.id)) });
    audio.sfx('fanfarria');
    audio.sfx('publico', { en: 0.6 });
    confeti();
    audio.playVoiceSequence(primeros.map((p) => p.audio), { espera: 900 });
    await esperar(5500);
    if (!vigente()) return;
    ambientar('inicio');
    audio.cortarMusica(false);
    await esperar(8000);
    if (vigente()) director.voz('despedida');
  }

  function procesarFase() {
    const k = clave(S);
    if (k === faseVista || !mostrado) return;
    faseVista = k;
    if (S.phase !== 'PODIUM') pararConfeti();
    if (S.phase === 'REVEAL') { suspenso = true; anunciarResultado(k); }
    else if (S.phase === 'PODIUM') { suspenso = true; anunciarPodio(k); }
    else { suspenso = false; anunciarFase(); }
  }

  /** Presión amable: avisa cuando falta una sola persona y comenta los silencios largos. */
  function vigilarEspera() {
    if (!S || !mostrado || !S.r || S.phase === 'REVEAL' || ['ROLES', 'ACTING', 'READY'].includes(S.phase)) return;
    const k = clave(S);
    const faltan = S.r.esperados.filter((id) => !S.r.respondieron.includes(id));
    if (faltaUno.clave !== k) faltaUno = { clave: k, desde: 0, dicho: false };
    if (comentario.clave !== k) comentario = { clave: k, en: Math.max(Date.now(), finLectura(S.r) - ahora() + Date.now()) + 22000 };
    if (faltan.length === 1 && S.r.esperados.length > 1) {
      if (!faltaUno.desde) faltaUno.desde = Date.now();
      if (!faltaUno.dicho && Date.now() - faltaUno.desde > 6000) {
        faltaUno.dicho = true;
        comentario.en = Date.now() + 25000;
        narrar('esperando_uno', { pendiente: jugador(faltan[0]).nombre });
        if (!S.r.endsAt) director.decir('espera', 'falta_uno');
      }
    }
    if (!S.r.endsAt && faltan.length && Date.now() > comentario.en) {
      comentario.en = Date.now() + 45000;
      director.decir('espera', { mas: 'espera_mas', impostor: 'espera_impostor' }[S.game] || 'espera');
    }
  }

  // ── Reacciones flotantes ──
  function lanzarReacciones() {
    const SONIDO = { '😂': 'risa', '🥁': 'remate', '🦗': 'grillos', '👏': 'aplausos' };
    S.reacciones.forEach((x) => {
      if (reaccionesVistas.has(x.k)) return;
      reaccionesVistas.add(x.k);
      if (primeraLectura || !SONIDO[x.e]) return;
      // Muchas reacciones iguales seguidas suenan una sola vez.
      if (Date.now() - (sonoReaccion[x.e] || 0) > 1500) { sonoReaccion[x.e] = Date.now(); audio.sfx(SONIDO[x.e]); }
      for (let i = 0; i < 5; i++) {
        const el = document.createElement('div');
        el.className = 'flota';
        el.style.cssText = `left:${8 + Math.random() * 80}%;--d:${i * 0.12}s;--g:${(Math.random() * 40 - 20).toFixed(0)}deg;--x:${(Math.random() * 120 - 60).toFixed(0)}px;--c:${color(x.p)}`;
        el.innerHTML = `${esc(x.e)}${i === 0 ? `<small>${esc(jugador(x.p).nombre)}</small>` : ''}`;
        $('#flotantes').append(el);
        setTimeout(() => el.remove(), 4200);
      }
    });
    primeraLectura = false;
  }

  // ── Confeti ──
  let animacion = 0;
  function pararConfeti() {
    cancelAnimationFrame(animacion);
    const c = $('#confeti');
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
  }
  function confeti() {
    pararConfeti();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = $('#confeti');
    const g = c.getContext('2d');
    c.width = innerWidth;
    c.height = innerHeight;
    const colores = ['#ffc247', '#35d6f5', '#7d86ff', '#2fdc97', '#ff6480', '#f4f6ff'];
    const n = 170;
    const papeles = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * c.width, y: -Math.random() * c.height, vy: 2 + Math.random() * 3.5,
      a: Math.random() * 6, va: Math.random() * 0.16 - 0.08, w: 7 + Math.random() * 8, h: 10 + Math.random() * 10,
      f: Math.random() * 6, col: colores[i % colores.length]
    }));
    const fin = performance.now() + 14000;
    let previo = performance.now();
    (function cuadro(t) {
      const dt = Math.min(3, Math.max(0, (t - previo) / 16.7));
      previo = t;
      g.clearRect(0, 0, c.width, c.height);
      let vivos = 0;
      papeles.forEach((p) => {
        p.y += p.vy * dt;
        p.x += Math.sin(p.y / 45 + p.f) * 1.4 * dt;
        p.a += p.va * dt;
        if (p.y > c.height + 20 && t < fin) { p.y = -20; p.x = Math.random() * c.width; }
        if (p.y < c.height + 20) vivos++;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.a);
        g.scale(1, Math.cos(p.y / 28 + p.f));
        g.fillStyle = p.col;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      });
      if (vivos) animacion = requestAnimationFrame(cuadro);
    })(previo);
  }

  // ── Ciclo principal ──
  function pintar() {
    pintarMarcador();
    pintarControles();
    pintarControl();
    if (!suspenso) pintarEscenario();
  }

  function alCambiar(nuevo) {
    const antes = S;
    S = nuevo;
    if (antes && mostrado) {
      const entro = S.players.some((p) => p.joined && !antes.players.some((q) => q.id === p.id && q.joined));
      const respondio = S.r && antes.r && clave(S) === clave(antes) && S.r.respondieron.length > antes.r.respondieron.length;
      if (entro && S.phase === 'LOBBY') audio.sfx('entra');
      // El tono sube conforme se completa la mesa.
      else if (respondio) audio.sfx('respuesta', { tono: 0.9 + 0.35 * (S.r.respondieron.length / Math.max(1, S.r.esperados.length)) });
    }
    if (S.avisoHoja && !(antes && antes.avisoHoja)) toast('Los puntos siguen en pantalla, pero no se pudieron guardar en la hoja. Revisa que existan Jugadores e Historial.');
    aplicarSonido();
    procesarFase();
    pintar();
    lanzarReacciones();
  }

  /** Sin las barras del navegador todo se ve más grande. Solo en pantallas anchas; si no se puede, se sigue igual. */
  function pantallaCompleta() {
    const d = document.documentElement;
    const pedir = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!pedir || window.parent !== window || !matchMedia('(min-aspect-ratio: 3/2)').matches) return;
    try { Promise.resolve(pedir.call(d)).catch(() => {}); } catch (e) { /* no permitido */ }
  }

  async function iniciarShow() {
    pantallaCompleta(); // antes de cualquier espera: el navegador exige que sea parte del toque
    await audio.desbloquear();
    mostrado = true;
    $('#telon').hidden = true;
    window.NDJ.mantenerDespierto();
    director.alHablar(subtitulo);
    if (!S) { ambientar('inicio'); return; }
    // Al recargar en plena revelación se muestra el resultado sin repetir el suspenso.
    if (S.phase === 'REVEAL') { faseVista = clave(S); ultimoJuego = S.game; ambientar(S.game); return; }
    procesarFase();
    if (S.phase === 'LOBBY') director.bienvenida();
  }

  function alTocar(e) {
    const el = e.target.closest('button');
    if (!el || !S || !tactil) return;
    if (el.dataset.juego) { juegoAnterior = el.dataset.juego; enviar('start', { game: juegoAnterior, rondas: 2 }); }
    else if ('mix' in el.dataset) enviar('mix', { rondas: 2 });
    else if ('sorpresa' in el.dataset) {
      audio.sfx('dado');
      juegoAnterior = juegoAlAzar(S, juegoAnterior);
      enviar('start', { game: juegoAnterior, rondas: 2 });
    }
    else if (el.dataset.actor) enviar('setActor', { actor: el.dataset.actor });
    else if (el.classList.contains('atril')) enviar('toggle', { target: el.dataset.id });
    else if (el.dataset.accion) {
      const a = el.dataset.accion;
      const delicada = a === 'reset' || (a === 'podium' && S.r && S.phase !== 'REVEAL') || (a === 'menu' && S.r && S.phase !== 'REVEAL');
      if (delicada && !(confirmar.accion === a && Date.now() < confirmar.hasta)) {
        confirmar = { accion: a, hasta: Date.now() + 3500 };
        pintarControles();
        setTimeout(pintarControles, 3600);
        return;
      }
      confirmar = { accion: '', hasta: 0 };
      if (a === 'quitarbot') enviar('bot', { quitar: true });
      else if (a === 'pausa') enviar('pausa', { valor: !S.plan.pausa });
      else enviar(a);
    }
  }

  function iniciar() {
    $('#host').addEventListener('click', alTocar);
    $('#btn-show').addEventListener('click', iniciarShow);
    // El sonido vive en el servidor: así se cambia igual desde aquí o desde el celular.
    const alternar = (sel, que) => $(sel).addEventListener('click', () => {
      if (!S || ocupado) return;
      S.sonido[que] = !S.sonido[que];
      aplicarSonido();
      enviar('sonido', { que, valor: S.sonido[que] });
    });
    alternar('#btn-musica', 'musica');
    alternar('#btn-voces', 'voces');
    ponerTactil(tactil);
    addEventListener('resize', encajar);
    // El narrador o el marcador pueden ocupar otra línea y dejarle menos lugar a la escena.
    if (window.ResizeObserver) new ResizeObserver(encajar).observe($('#escenario'));
    if (document.fonts) document.fonts.ready.then(encajar);
    $('#btn-tactil').addEventListener('click', () => {
      ponerTactil(!tactil);
      try { localStorage.setItem('ndj_tactil', tactil ? '1' : '0'); } catch (e) { /* modo privado */ }
      if (S) pintar();
    });
    const cargarFrases = () => api.get({ action: 'phrases' })
      .then((d) => { if (!d.ok) throw new Error(d.error); frases = d.frases; if (S && S.phase === 'LOBBY') narrar('lobby'); })
      .catch(() => setTimeout(cargarFrases, 5000));
    cargarFrases();
    let ultimoError = '';
    sync = api.crearSync({
      params: () => ({ action: 'state', role: 'host' }),
      alCambiar,
      alConectar(ok, mensaje) {
        window.NDJ.pintarConexion($('#host'), ok, mensaje);
        if (!ok && mensaje && mensaje !== ultimoError) toast(mensaje);
        ultimoError = ok ? '' : mensaje;
      }
    });
    sync.iniciar();
    setInterval(() => { tictac(); leer(); if (S) cuentaMix(S.plan); vigilarEspera(); }, 200);
  }

  window.NDJ.host = { iniciar };
})();
