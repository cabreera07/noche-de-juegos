// Pantalla Principal: lobby, escenario de cada juego, narrador, marcador y podio.
(function () {
  'use strict';

  const { JUEGOS, PAQUETES, personas, alcanza, juegoAlAzar, $, $$, esc, esperar, toast, ahora, api, audio, director, cuentaMix, finLectura, sala, qr, enlaceMesa, perderMesa } = window.NDJ;
  // Cada juego tiene su música; con dos pistas se alternan.
  const PISTAS = { inicio: ['inicio'], mas: ['mas', 'mas_2'], impostor: ['impostor', 'impostor_2'], locas: ['locas'], mimica: ['mimica'], trivia: ['trivia'], conoces: ['mas_2'], ojo: ['trivia'], cuento: ['locas'], emojis: ['mas'], adivinanza: ['trivia'], prefieres: ['mas'], prohibida: ['mimica'], basta: ['trivia'] };
  // Frases de los juegos nuevos. Si la hoja Frases_Host trae alguno de estos eventos, manda la hoja.
  const FRASES = {
    prohibida_inicio: ['Le toca a {actor}. Todo se vale, menos las palabras que se le van a salir.', '{actor} va a descubrir lo difícil que es hablar sin decir lo obvio.'],
    prohibida_fin: ['{actor} logró {total}. Se entendió casi todo.', '{total} para {actor}. El diccionario pide una disculpa.'],
    basta_inicio: ['Letra {letra}. Las que no existen también las estoy viendo.', 'Con {letra}. Hoy se nota quién jugaba esto en la escuela.'],
    basta_grito: ['{quien} gritó ¡BASTA! Suelten la prosa y escriban.', '¡BASTA! Culpen a {quien}.'],
    basta_revision: ['Hora de tachar. Con justicia, no con rencor.', 'Revisen bien. Alguien aquí inventó un país.'],
    prefieres_inicio: ['Contesten con sinceridad. La mayoría decide quién es raro.', 'No hay respuesta correcta. Solo gente que no está de acuerdo.']
  };

  let S = null;              // último estado recibido
  let sync = null;
  let frases = FRASES;
  let firma = '';            // qué hay dibujado en el escenario
  let faseVista = '';        // rid:phase ya procesada (sonidos y voces)
  let suspenso = false;      // mientras dura el redoble no se adelantan los puntos
  let puntosVistos = null;
  let equiposVistos = [];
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
  const escenas = window.NDJ.crearEscenas();
  const { jugador, color, nombres, orden, lectura, equipoDe, colorEquipo, sumaEquipos, ESCENAS, escenaPodio } = escenas;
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
    if (!tactil && c && c.online && S.r) html = ''; // en plena ronda no aporta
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
      equiposVistos = S.equipos ? S.equipos.lista.map((q) => q.puntos) : [];
      if (subieron.length) setTimeout(() => subieron.forEach((id) => {
        const el = $(`.atril[data-id="${CSS.escape(id)}"]`);
        if (el) el.classList.add('sube');
      }), 30);
    }
    const r = S.r;
    const max = Math.max(0, ...Object.values(puntosVistos));
    // La corona solo dice algo si la llevan pocos.
    const corona = !S.equipos && max > 0 && Object.values(puntosVistos).filter((n) => n === max).length <= 2;
    const visibles = S.players.filter((p) => p.joined);
    const atril = (p) => {
      let estado = '';
      let texto = '';
      if (p.paused) { estado = 'pausa'; texto = '⏸️'; }
      else if (r && r.respondieron.includes(p.id)) { estado = 'listo'; texto = '✅'; }
      const pts = puntosVistos[p.id] || 0;
      return `<button class="atril ${estado} ${p.online ? '' : 'fuera'}" data-id="${esc(p.id)}" style="--c:${color(p.id)}"
        title="${p.paused ? 'Volver a incluir' : 'Poner en pausa'} a ${esc(p.nombre)}" aria-label="${esc(p.nombre)}, ${pts} puntos">
        <span class="atril-cara">${esc(p.avatar)}<i>${texto}</i>${corona && pts === max ? '<b>👑</b>' : ''}</span>
        <span class="atril-datos"><span class="atril-nombre">${esc(p.nombre)}</span><strong>${pts}</strong></span></button>`;
    };
    const html = !S.equipos ? visibles.map(atril).join('') : S.equipos.lista.map((q, i) => {
      const suyos = visibles.filter((p) => equipoDe(p.id) === i);
      return `<div class="grupo-eq" style="--e:${colorEquipo(i)};flex-grow:${Math.max(1, suyos.length)}"><p><span>${esc(q.icono)} ${esc(q.nombre)}</span><strong>${equiposVistos[i] || 0}</strong></p><div>${suyos.map(atril).join('')}</div></div>`;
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
      WRITING: S.game === 'basta' ? `Cerrar hojas ${cuantos}` : faltan ? `Votar ya ${cuantos}` : 'Pasar a votación',
      REVIEW: faltan ? `Revelar ya ${cuantos}` : 'Revelar',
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
  /** Al ver el resultado de un mix, adelanta qué juego viene. */
  const sigue = () => (S.phase === 'REVEAL' && S.plan && S.plan.mix ? `<p class="sigue">${S.plan.sigue ? `Sigue: ${JUEGOS[S.plan.sigue].icono} <b>${esc(JUEGOS[S.plan.sigue].corto)}</b>${S.plan.sigueDoble ? ' con puntos dobles 🔥' : ''}` : 'Sigue: 🏆 <b>el podio</b>'}<span data-auto></span></p>` : '');
  /** A quién se espera. Se llena aparte para no redibujar la escena con cada respuesta. */
  const esperaVotos = () => (['VOTING', 'PICKING', 'WRITING', 'REVIEW'].includes(S.phase) && !lectura() ? '<p class="faltan" data-faltan></p>' : '');
  function pintarFaltan() {
    const el = $('[data-faltan]');
    if (!el || !S.r) return;
    const f = S.r.esperados.filter((id) => !S.r.respondieron.includes(id));
    const html = !f.length || !S.r.respondieron.length ? '' : f.length > 2 ? `Faltan ${f.length} de ${S.r.esperados.length}`
      : `${f.length === 1 ? 'Solo falta' : 'Faltan'} ${f.map((id) => `${esc(jugador(id).avatar)} <b>${esc(jugador(id).nombre)}</b>`).join(' y ')}`;
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  }
  /** Esta pantalla no se desliza: si la escena no cabe, se encoge completa hasta que quepa. */
  function encajar() {
    const e = $('#escenario');
    const c = $('.cuadro', e);
    if (!c) return;
    c.classList.remove('encogido');
    c.style.cssText = '';
    const estilo = getComputedStyle(e);
    const alto = e.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
    const ancho = c.offsetWidth;
    if (c.offsetHeight <= alto + 1) return;
    c.classList.add('encogido');
    for (let s = 0.95; s >= 0.45; s -= 0.05) {
      c.style.width = `${ancho / s}px`;
      c.style.setProperty('--s', s);
      if (c.offsetHeight * s <= alto) break;
    }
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

  function escenaLobby() {
    const n = personas(S.players);
    const c = control();
    const titulo = !n ? 'Falta alguien para empezar' : !tactil && c ? `${esc(c.nombre)} elige el juego` : 'Elijan un juego';
    const nota = n ? (n < 3 ? 'Si son menos de 3, los bots completan la mesa.' : 'Uno solo, o un 🎉 mix de todos con podio al final.') : 'Quien entre primero maneja la partida desde su celular.';
    return `<div class="lobby">
      <div class="lobby-qr"><div class="qr">${qr()}</div>
        <h2>Escaneen para entrar</h2>
        <p class="enlace">o entren a ${esc(enlaceMesa().replace(/^https?:\/\//, '').replace(/\/?\?.*/, ''))} con el código</p><p class="codigo">${esc(sala)}</p></div>
      <div class="lobby-juegos"><h2>${titulo}</h2>${nota ? `<p class="lobby-nota">${nota}${S.paquete ? ` <b class="paquete">${esc(PAQUETES[S.paquete])}</b>` : ''}</p>` : ''}
        <div class="lista-juegos">${Object.keys(JUEGOS).map((k) => `<button class="juego g-${k}" data-juego="${k}" ${!alcanza(k, n) ? 'disabled' : ''}>
          <span>${JUEGOS[k].icono}</span><div><strong>${esc(JUEGOS[k].nombre)}</strong><small>${esc(JUEGOS[k].nota)}</small></div></button>`).join('')}</div>
        <button class="btn btn-principal btn-chico" data-mix ${n ? '' : 'disabled'}>🎉 Mix de juegos</button>
        <button class="btn btn-borde btn-chico" data-sorpresa ${n ? '' : 'disabled'}>🎲 Que decida la suerte</button>
      </div></div>`;
  }

  function pintarEscenario() {
    const base = S.r ? Object.assign({}, S.r, { respondieron: 0, esperados: 0, aciertos: 0, ayuda: 0 }) : null;
    const nueva = JSON.stringify([S.phase, S.game, S.rid, base, S.podio, S.phase === 'LOBBY' && [S.control, tactil, S.paquete], ['LOBBY', 'PODIUM'].includes(S.phase) && S.equipos, lectura(),
      // La cuenta y la pausa van aparte: no deben repetir las animaciones del resultado.
      S.plan && Object.assign({}, S.plan, { sigueEn: 0, pausa: 0 }),
      S.phase === 'LOBBY' || S.phase === 'PODIUM' ? S.players.map((p) => [p.id, p.nombre, p.avatar, p.joined, p.paused, p.puntos, p.bot]) : 0]);
    if (nueva !== firma) {
      firma = nueva;
      const e = $('#escenario');
      e.className = `escenario ${S.game ? `g-${S.game}` : ''} f-${S.phase}`;
      e.innerHTML = `<div class="cuadro">${S.phase === 'LOBBY' ? escenaLobby() : S.phase === 'PODIUM' ? escenaPodio() : ESCENAS[S.game](S.r) + sumaEquipos() + esperaVotos() + sigue()}</div>`;
      e.scrollTop = 0;
      tictac();
      cuentaMix(S.plan);
      encajar();
    }
    escenas.ponerAyuda($('#escenario'));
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
    if (r && r.letra) v.letra = r.letra;
    if (r && r.basta) v.quien = jugador(r.basta).nombre;
    return v;
  }

  function anunciarFase() {
    const r = S.r;
    audio.cortarMusica(false);
    audio.apurar(false);
    ambientar(S.phase === 'LOBBY' ? 'inicio' : S.game);
    if (S.phase === 'LOBBY') { ultimoJuego = null; narrar('lobby'); return; }

    let entrarRonda = null;
    const inicial = !['VOTING', 'ACTING', 'REVIEW'].includes(S.phase) || S.game === 'mas';
    if (inicial) {
      audio.callarVoces();
      audio.sfx('ronda');
      const cambio = ultimoJuego !== S.game;
      if (cambio && S.game === 'locas') audio.sfx('boing', { en: 0.25 });
      if (cambio && S.game === 'trivia') audio.sfx('ding', { en: 0.25 });
      if (S.plan && S.plan.doble) audio.sfx('brillo', { en: 0.5 });
      ultimoJuego = S.game;
      entrarRonda = () => director.ronda(S.game, cambio);
    }
    if (S.phase === 'ACTING') audio.sfx('silbato');
    if (S.game === 'impostor') narrar(S.phase === 'ROLES' ? 'impostor_inicio' : 'impostor_voto', vars(r));
    else if (S.game === 'locas' && S.phase === 'VOTING') narrar('locas_voto');
    else if (S.game === 'mimica' || S.game === 'prohibida') narrar(`${S.game}_inicio`, vars(r));
    else if (S.game === 'basta') narrar(S.phase === 'REVIEW' ? 'basta_revision' : 'basta_inicio', vars(r));
    else if (S.game === 'prefieres') narrar('prefieres_inicio');
    else narrar('esperando_varios');
    // La voz va al final para que su subtítulo no lo tape la frase escrita.
    if (entrarRonda) entrarRonda();
    if (S.phase === 'REVIEW') director.decir('espera', 'basta_tachar', 0.4);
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
    const unGanador = x.ganadores.length === 1 && ['mas', 'locas', 'trivia', 'ojo', 'cuento', 'emojis', 'adivinanza', 'prefieres', 'basta'].includes(S.game);
    audio.callarVoces();
    audio.apurar(false);
    audio.cortarMusica(true);
    if (x.motivo === 'tiempo') { audio.sfx('silbato'); await esperar(600); }
    // Antes del redoble: a veces anuncia, y el nombre aparece justo en el golpe.
    const anuncio = unGanador && director.sacar('anuncio', [true, false]) ? 'ganador'
      : x.motivo === 'todos' ? 'todos'
      : x.motivo !== 'tiempo' ? '' : !['mas', 'impostor', 'locas'].includes(S.game) ? 'tiempo_corto' : 'tiempo';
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
    } else if (S.game === 'prefieres' || S.game === 'basta') {
      especial = 0.35;
      if (S.game === 'prefieres' && hayPuntos) {
        if (!x.mayoria) { final = 'empate'; momento = 'prefieres_empate'; }
        else momento = x.acertaron.length === Object.keys(x.votos).length ? 'bien' : 'prefieres_mayoria';
      } else if (hayPuntos) momento = x.tablero.some((f) => f.celdas.some((c) => c.mala)) ? 'basta_no_existe' : 'comentar';
      narrar(final === 'empate' ? 'empate' : hayPuntos ? victoria : 'sin_puntos', v);
    } else if (S.game === 'mimica' || S.game === 'prohibida') {
      const n = x.palabras.length;
      final = n ? 'gana' : 'pierde';
      momento = x.faltas ? 'la_dijo' : n >= 5 ? 'bien' : n ? '' : 'nadie';
      if (x.faltas) especial = 0.5;
      narrar(`${S.game}_fin`, Object.assign(v, { total: `${n} ${n === 1 ? 'palabra' : 'palabras'}` }));
    } else {
      // En "¿Me conoces?" quien es el tema no adivina.
      if (hayPuntos && x.acertaron.length === S.r.jugadores.length - (S.game === 'conoces' ? 1 : 0)) momento = 'bien';
      narrar(hayPuntos ? victoria : ['trivia', 'emojis', 'adivinanza'].includes(S.game) ? 'trivia_fail' : 'sin_puntos', v);
    }
    if (S.equipos && momento === 'bien') momento = 'equipo_bien';
    const espera = director.remate(final);
    if (dijo && anuncio === 'ganador') audio.playVoiceSequence([jugador(x.ganadores[0]).audio]);
    await esperar(espera);
    if (!vigente()) return;
    if (x.cambioLider) {
      narrar('cambio_lider', { lider: x.liderEquipo || jugador(x.lider).nombre });
      if (await director.decir('resultado', 'cambio_lider', 0.4)) momento = '';
    }
    if (momento && vigente()) await director.decir('resultado', momento, especial);
    if (vigente()) audio.cortarMusica(false);
  }

  async function anunciarPodio(k) {
    const equipos = S.equipos ? S.equipos.lista : null;
    const o = equipos ? equipos.slice().sort((a, b) => b.puntos - a.puntos) : orden();
    const vigente = () => S && clave(S) === k;
    audio.callarVoces();
    ultimoJuego = null;
    if (!o.length || !o[0].puntos) { suspenso = false; ambientar('inicio'); audio.cortarMusica(false); return; }
    const primeros = o.filter((p) => p.puntos === o[0].puntos);
    // El primer lugar no se ve hasta que el narrador termina la frase y cae el golpe.
    telonSuspenso();
    audio.apurar(false);
    audio.cortarMusica(true);
    await director.voz(equipos ? 'equipo_gana' : 'podio_final');
    if (!vigente()) return;
    await esperar(director.suspenso('podio', true));
    if (!vigente()) return;
    suspenso = false;
    pintar();
    narrar('podio', { ganador: equipos ? primeros.map((q) => q.nombre).join(' y ') : nombres(primeros.map((p) => p.id)) });
    audio.sfx('fanfarria');
    audio.sfx('publico', { en: 0.6 });
    confeti();
    audio.playVoiceSequence((equipos ? S.players.filter((p) => p.joined && !p.bot && primeros.includes(equipos[equipoDe(p.id)])) : primeros).map((p) => p.audio), { espera: 900 });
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
      escenas.flotar(x);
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
    escenas.usar(S);
    if (antes && mostrado) {
      const entro = S.players.some((p) => p.joined && !antes.players.some((q) => q.id === p.id && q.joined));
      const respondio = S.r && antes.r && clave(S) === clave(antes) && S.r.respondieron.length > antes.r.respondieron.length;
      if (S.r && S.r.basta && antes.r && !antes.r.basta && S.phase === 'WRITING') { audio.sfx('silbato'); narrar('basta_grito', vars(S.r)); director.decir('espera', 'basta_grito', 0.7); }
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

  async function iniciarShow() {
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
      juegoAnterior = juegoAlAzar(personas(S.players), juegoAnterior);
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
    $('#mesa-codigo').innerHTML = `Mesa <b>${esc(sala)}</b>`;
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
    if (document.fonts) document.fonts.ready.then(encajar);
    $('#btn-tactil').addEventListener('click', () => {
      ponerTactil(!tactil);
      try { localStorage.setItem('ndj_tactil', tactil ? '1' : '0'); } catch (e) { /* modo privado */ }
      if (S) pintar();
    });
    const cargarFrases = () => api.get({ action: 'phrases' })
      .then((d) => { if (!d.ok) throw new Error(d.error); frases = Object.assign({}, FRASES, d.frases); if (S && S.phase === 'LOBBY') narrar('lobby'); })
      .catch(() => setTimeout(cargarFrases, 5000));
    cargarFrases();
    let ultimoError = '';
    sync = api.crearSync({
      params: () => ({ action: 'state', role: 'host' }),
      alCambiar,
      alPerderMesa: perderMesa,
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
