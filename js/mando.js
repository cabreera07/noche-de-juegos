// Control de la partida desde un celular: elegir juego, avanzar, sonido y jugadores.
(function () {
  'use strict';

  const { naipe, pasos, JUEGOS, PAQUETES, pedirTexto, personas, alcanza, juegoAlAzar, $, esc, toast } = window.NDJ;
  let S = null;
  let ctx = {};               // { oculto, libre, actor }: qué está viendo esta persona
  let enlace = null;          // { enviar, repintar }
  let vista = '';             // hoja abierta: control, mix, paquete, equipos o juego:clave
  let ocupado = '';
  let anterior = '';
  let rondas = 2;             // por juego
  try { rondas = Number(localStorage.getItem('ndj_rondas')) || 2; } catch (e) { /* modo privado */ }
  let fuera = [];              // juegos que no entran en el mix
  try { fuera = JSON.parse(localStorage.getItem('ndj_fuera')) || []; } catch (e) { /* modo privado */ }
  let confirmar = { cmd: '', hasta: 0 };

  const jugador = (id) => S.players.find((p) => p.id === id) || { nombre: '¿?', avatar: '❔' };

  function boton(cmd, texto, clase = 'btn-borde', extra = '') {
    const pide = confirmar.cmd === cmd && Date.now() < confirmar.hasta;
    return `<button class="btn btn-chico ${pide ? 'btn-peligro' : clase}" data-mando="${cmd}" ${extra} ${ocupado ? 'disabled' : ''}>${ocupado === cmd ? 'Un momento' : pide ? '¿Seguro? Toca otra vez' : texto}</button>`;
  }

  /** Texto del botón que hace avanzar la fase actual. */
  function avanzar() {
    const faltan = S.mando.faltan.filter((id) => !(ctx.libre && id === S.yo.id));
    const n = faltan.length;
    const cuantos = n === 1 ? `falta ${esc(jugador(faltan[0]).nombre)}` : `faltan ${n}`;
    if (S.phase === 'ROLES') return 'Pasar a votación';
    if (S.phase === 'READY') return 'Empezar sin esperar';
    if (S.phase === 'ACTING') return 'Terminar turno';
    if (S.phase === 'WRITING' && S.game === 'basta') return `Cerrar hojas${n ? ` (${cuantos})` : ''}`;
    if (S.phase === 'PICKING' || S.phase === 'WRITING') return n ? `Votar ya (${cuantos})` : 'Pasar a votación';
    return n ? `Revelar ya (${cuantos})` : 'Revelar';
  }

  /** Qué hacer al ver el resultado: seguir, cerrar el mix en el podio o elegir otro juego. */
  function trasResultado() {
    const p = S.plan;
    if (!p) return boton('next', 'Siguiente ronda', 'btn-principal') + boton('menu', 'Cambiar de juego');
    const cuenta = '<span data-auto></span>';
    const pausa = !p.mix ? '' : p.sigueEn ? boton('pausa', '⏸️ Pausar') : p.pausa ? boton('pausa', '▶️ Reanudar') : '';
    if (p.sigue) {
      const texto = p.mix ? `Sigue: ${JUEGOS[p.sigue].icono} ${esc(JUEGOS[p.sigue].corto)}${cuenta}` : `Siguiente ronda (${p.n + 1} de ${p.total})`;
      return boton('next', texto, 'btn-principal') + pausa + boton('menu', p.mix ? 'Salir del mix' : 'Cambiar de juego');
    }
    return p.mix ? boton('podium', `🏆 Ver quién ganó${cuenta}`, 'btn-principal') + pausa : boton('menu', 'Elegir otro juego', 'btn-principal') + boton('podium', '🏆 Ir al podio');
  }

  /** Botones fijos abajo: solo lo que toca hacer en este momento. */
  function fijos() {
    if (!S.mando) {
      const c = S.players.find((p) => p.id === S.control);
      if (c && c.online) return '';
      return `<p>${c ? `${esc(c.nombre)} tenía el control y perdió la conexión.` : 'Nadie tiene el control.'}</p>${boton('tomar', '🎮 Tomar el control', 'btn-principal')}`;
    }
    if (S.phase === 'LOBBY' || ctx.oculto) return '';
    if (S.phase === 'PODIUM') return boton('menu', 'Volver a los juegos', 'btn-principal');
    if (S.phase === 'REVEAL') return trasResultado();
    // Mientras le toca responder o actuar no se le pone nada que estorbe.
    if (ctx.actor || S.phase === 'ACTING') return '';
    if (S.phase === 'ROLES' || S.phase === 'READY' || ctx.libre) return boton('advance', avanzar());
    return '';
  }

  const delMix = (n) => Object.keys(JUEGOS).filter((k) => alcanza(k, n) && !fuera.includes(k));

  const opciones = (cmd, dato, lista, actual) => lista.map(([v, texto]) => `<button data-mando="${cmd}" data-${dato}="${v}" aria-pressed="${v === actual}" ${ocupado ? 'disabled' : ''}>${texto}</button>`).join('');

  const cabeza = (titulo) => `<header><h2>${titulo}</h2><button class="btn-cerrar" data-mando="cerrar" aria-label="Cerrar">✕</button></header>`;
  const cuantasRondas = (texto) => `<div class="ajuste" role="group" aria-label="${texto}"><p>${texto}</p><div class="tramos">${[1, 2, 3, 5].map((x) => `<button data-mando="rondas" data-n="${x}" aria-pressed="${x === rondas}">${x}</button>`).join('')}</div></div>`;
  const ver = (que, extra = '') => `data-mando="ver" data-ver="${que}" ${extra}`;

  /** Lo primero que ve quien tiene el control: la baraja. Cada detalle se abre en su propia hoja. */
  function lobby(estado) {
    const eq = estado.equipos;
    const n = personas(estado.players);
    const mesa = estado.players.filter((p) => p.joined);
    return `<div class="elige">
      <button class="mesa-tira" data-invitar><span class="caras">${mesa.map((p) => `<b>${esc(p.avatar)}</b>`).join('')}</span><span>${n === 1 ? 'Solo estás tú' : `${n} personas`}</span><em>Invitar</em></button>
      <div class="ajustes"><button ${ver('paquete')}><small>Preguntas</small><b>${esc(PAQUETES[estado.paquete || ''])}</b></button>
        <button ${ver('equipos')}><small>Equipos</small><b>${eq ? eq.lista.map((q) => esc(q.icono)).join(' ') : 'Sin equipos'}</b></button></div>
      <h2>¿Qué jugamos?</h2>
      <button class="mix" ${ver('mix', n ? '' : 'disabled')}><span>🎉</span><span><strong>Mix de juegos</strong><small>Varios seguidos y podio al final</small></span></button>
      <div class="mazo">${Object.keys(JUEGOS).map((k) => naipe(k, ver(`juego:${k}`, alcanza(k, n) ? '' : 'disabled'))).join('')}
        <button class="naipe azar" data-mando="sorpresa" ${n && !ocupado ? '' : 'disabled'}><span>🎲</span><strong>Que decida la suerte</strong></button></div>
      ${n < 3 ? '<p class="nota">Si son menos de 3, los bots completan la mesa.</p>' : ''}</div>`;
  }

  function hojaJuego(k) {
    return `<div class="panel-caja g-${k}">${cabeza(`${JUEGOS[k].icono} ${esc(JUEGOS[k].nombre)}`)}${pasos(k)}${cuantasRondas('¿Cuántas rondas?')}
      <button class="btn btn-principal btn-fijo" data-mando="start" data-juego="${k}" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Preparando la ronda' : 'Empezar'}</button></div>`;
  }
  function hojaMix() {
    const n = personas(S.players);
    const van = delMix(n);
    return `<div class="panel-caja">${cabeza('🎉 Arma el mix')}<p class="nota">Toca las cartas para quitarlas o ponerlas. La última ronda vale doble.</p>
      <div class="panel-botones">${boton('cinco', '🎲 Cinco al azar')}${boton('todos', 'Poner todos')}</div>
      <div class="mazo mazo-chico">${Object.keys(JUEGOS).map((k) => naipe(k, `data-mando="enmix" data-juego="${k}" aria-pressed="${van.includes(k)}" ${alcanza(k, n) ? '' : 'disabled'}`)).join('')}</div>
      ${cuantasRondas('¿Cuántas rondas de cada juego?')}
      <button class="btn btn-principal btn-fijo" data-mando="mix" ${van.length > 1 && !ocupado ? '' : 'disabled'}>${ocupado ? 'Preparando la ronda' : van.length < 2 ? 'Elige al menos 2 juegos' : `Empezar: ${van.length} juegos, ${van.length * rondas} rondas`}</button></div>`;
  }
  const hojaPaquete = () => `<div class="panel-caja">${cabeza('¿Quiénes juegan?')}<p class="nota">Las preguntas cambian según el grupo.</p><div class="lista-opciones">${opciones('paquete', 'paquete', Object.entries(PAQUETES), S.paquete || '')}</div></div>`;
  function hojaEquipos() {
    const eq = S.equipos;
    return `<div class="panel-caja">${cabeza('Equipos')}<div class="tramos">${opciones('equipos', 'n', [[0, 'Sin equipos'], [2, '2'], [3, '3'], [4, '4']], eq ? eq.lista.length : 0)}</div>
      ${eq ? `${ctx.equipos}<p class="nota">Toca a alguien para cambiarlo de equipo. En cada ronda, el equipo suma el promedio de su gente.</p>${boton('revolver', '🔀 Revolver equipos')}` : '<p class="nota">Cada quien juega por su cuenta.</p>'}
      <button class="btn btn-principal btn-fijo" data-mando="cerrar">Listo</button></div>`;
  }
  function hojaActual() {
    if (!vista) return '';
    if (vista === 'control') return hoja();
    if (vista === 'mix') return hojaMix();
    if (vista === 'paquete') return hojaPaquete();
    return vista === 'equipos' ? hojaEquipos() : hojaJuego(vista.slice(6));
  }

  function hoja() {
    const m = S.mando;
    const interruptor = (que, texto) => `<button class="btn btn-chico btn-borde" data-mando="sonido" data-que="${que}" aria-pressed="${m.sonido[que]}" ${ocupado ? 'disabled' : ''}>${texto}: ${m.sonido[que] ? 'sí' : 'no'}</button>`;
    const enRonda = S.phase !== 'LOBBY' && S.phase !== 'PODIUM';
    const partida = [
      S.phase === 'REVEAL' ? (ctx.oculto ? '' : trasResultado()) : enRonda ? boton('advance', avanzar(), 'btn-principal') : '',
      S.phase === 'LOBBY' || S.phase === 'REVEAL' ? '' : boton('menu', S.phase === 'PODIUM' ? 'Volver a los juegos' : S.plan && S.plan.mix ? 'Salir del mix' : 'Cambiar de juego'),
      S.phase === 'LOBBY' ? boton('bot', '🤖 Agregar bot') + (S.players.some((p) => p.bot) ? boton('quitarbot', 'Quitar bot') : '') : '',
      S.phase === 'PODIUM' || (S.phase === 'REVEAL' && S.plan && !S.plan.sigue) ? '' : boton('podium', '🏆 Ir al podio')
    ].join('');
    const actores = S.phase === 'READY' ? m.enRonda.filter((id) => id !== m.actor) : [];
    const mesa = S.players.filter((p) => p.joined);
    const yo = S.yo.id;
    return `<div class="panel-caja">${cabeza('Control')}
      <section><h3>Partida</h3><div class="panel-botones">${partida}</div></section>
      ${actores.length ? `<section><h3>Que actúe otra persona</h3><div class="panel-botones">${actores.map((id) => boton('setActor', `${esc(jugador(id).avatar)} ${esc(jugador(id).nombre)}`, 'btn-borde', `data-actor="${esc(id)}"`)).join('')}</div></section>` : ''}
      ${!S.pantalla ? '' : `<section><h3>Sonido de la pantalla</h3><div class="panel-botones">${interruptor('musica', '🎵 Música')}${interruptor('voces', '🎙️ Voces')}</div>
        <div class="volumen"><button class="btn btn-chico btn-borde" data-mando="sonido" data-que="volumen" data-paso="-1" aria-label="Bajar volumen" ${m.sonido.volumen < 1 || ocupado ? 'disabled' : ''}>−</button>
          <span>Volumen ${m.sonido.volumen * 25}%</span>
          <button class="btn btn-chico btn-borde" data-mando="sonido" data-que="volumen" data-paso="1" aria-label="Subir volumen" ${m.sonido.volumen > 3 || ocupado ? 'disabled' : ''}>+</button></div></section>`}
      <section><h3>Jugadores</h3><ul class="panel-mesa">${mesa.map((p) => `<li><span>${esc(p.avatar)} ${esc(p.nombre)}${p.id === yo ? ' (tú)' : ''}<small>${p.paused ? 'En pausa' : p.online ? '' : 'Sin conexión'}</small></span>
        <button class="btn-texto" data-mando="toggle" data-target="${esc(p.id)}" ${ocupado ? 'disabled' : ''}>${p.paused ? 'Incluir' : 'Pausar'}</button>
        ${p.bot || p.id === yo ? '' : `<button class="btn-texto" data-mando="ceder" data-target="${esc(p.id)}" ${ocupado || !p.online ? 'disabled' : ''}>Dar control</button>`}</li>`).join('')}</ul></section>
      <section class="panel-botones"><button class="btn btn-chico btn-borde" data-invitar>📲 Invitar</button><button class="btn btn-chico btn-borde" data-accion="cambiar">Cambiar mi nombre</button>${boton('reset', 'Reiniciar partida')}</section></div>`;
  }

  function poner(el, html) {
    if (el.dataset.html !== html) {
      // Al redibujar una hoja abierta se conserva hasta dónde se había bajado.
      const y = el.firstElementChild ? el.firstElementChild.scrollTop : 0;
      el.innerHTML = html;
      el.dataset.html = html;
      if (y && el.firstElementChild) el.firstElementChild.scrollTop = y;
    }
    el.hidden = !html;
  }

  function pintar(estado, contexto) {
    S = estado;
    ctx = contexto;
    if (!S.mando || (S.phase !== 'LOBBY' && vista !== 'control')) vista = '';
    const f = fijos();
    poner($('#mando'), f);
    $('#player').classList.toggle('con-mando', !!f);
    poner($('#panel'), hojaActual());
  }

  function ocultar() {
    vista = '';
    poner($('#mando'), '');
    poner($('#panel'), '');
    $('#player').classList.remove('con-mando');
  }

  async function mandar(marca, extra, cerrar) {
    if (ocupado) return;
    ocupado = marca;
    enlace.repintar();
    try {
      await enlace.enviar(extra);
      if (cerrar) vista = '';
    } catch (e) {
      toast(e.message);
    } finally {
      ocupado = '';
      enlace.repintar();
    }
  }

  let origen = '';            // qué botón abrió la hoja, para devolverle el foco al cerrarla
  function abrirHoja(cual) {
    if (cual) origen = cual === 'control' ? '[data-mando=abrir]' : `[data-ver="${cual}"]`;
    vista = cual;
    enlace.repintar();
    const foco = $(cual ? '#panel [data-mando=cerrar]' : origen || '[data-mando=abrir]');
    if (foco) foco.focus({ preventScroll: true });
  }

  function tocar(b) {
    const cmd = b.dataset.mando;
    if (cmd === 'abrir' || cmd === 'cerrar' || cmd === 'ver') { abrirHoja(cmd === 'abrir' ? 'control' : cmd === 'ver' ? b.dataset.ver : ''); return; }
    if (cmd === 'rondas') {
      rondas = Number(b.dataset.n);
      try { localStorage.setItem('ndj_rondas', rondas); } catch (e) { /* modo privado */ }
      enlace.repintar();
      return;
    }
    if (cmd === 'enmix' || cmd === 'cinco' || cmd === 'todos') {
      const k = b.dataset.juego;
      if (cmd === 'todos') fuera = [];
      else if (cmd === 'cinco') {
        const van = Object.keys(JUEGOS).filter((x) => alcanza(x, personas(S.players))).map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).slice(0, 5).map((x) => x[1]);
        fuera = Object.keys(JUEGOS).filter((x) => !van.includes(x));
      } else fuera = fuera.includes(k) ? fuera.filter((x) => x !== k) : fuera.concat(k);
      try { localStorage.setItem('ndj_fuera', JSON.stringify(fuera)); } catch (e) { /* modo privado */ }
      enlace.repintar();
      return;
    }
    if (cmd === 'nombreEquipo') {
      const i = Number(b.dataset.i);
      pedirTexto('Nombre del equipo', S.equipos.lista[i].nombre, 14).then((texto) => { if (texto) mandar(cmd, { action: 'mando', cmd, i, texto }); });
      return;
    }
    if (cmd === 'tomar') { mandar(cmd, { action: 'tomarControl' }); return; }

    const jugando = !['LOBBY', 'PODIUM', 'REVEAL'].includes(S.phase);
    const delicada = cmd === 'reset' || (cmd === 'advance' && S.phase === 'ROLES')
      || ((cmd === 'menu' || cmd === 'podium') && (jugando || (S.plan && S.plan.mix && S.plan.sigue)));
    if (delicada && !(confirmar.cmd === cmd && Date.now() < confirmar.hasta)) {
      confirmar = { cmd, hasta: Date.now() + 3500 };
      enlace.repintar();
      setTimeout(enlace.repintar, 3600);
      return;
    }
    confirmar = { cmd: '', hasta: 0 };
    const orden = (c, extra = {}) => Object.assign({ action: 'mando', cmd: c }, extra);
    if (cmd === 'start' || cmd === 'sorpresa') {
      const game = cmd === 'start' ? b.dataset.juego : juegoAlAzar(personas(S.players), anterior);
      anterior = game;
      mandar(`start:${game}`, orden('start', { game, rondas }), true);
    } else if (cmd === 'mix') {
      mandar(cmd, orden(cmd, { rondas, juegos: delMix(personas(S.players)) }), true);
    } else if (cmd === 'sonido') {
      const que = b.dataset.que;
      const s = S.mando.sonido;
      mandar(cmd, orden(cmd, { que, valor: que === 'volumen' ? s.volumen + Number(b.dataset.paso) : !s[que] }));
    } else if (cmd === 'quitarbot') mandar(cmd, orden('bot', { quitar: true }));
    else if (cmd === 'bot') mandar(cmd, orden(cmd));
    else if (cmd === 'paquete') mandar(cmd, orden(cmd, { valor: b.dataset.paquete }), true);
    else if (cmd === 'equipos') mandar(cmd, orden(cmd, { n: Number(b.dataset.n) }));
    else if (cmd === 'moverEquipo') mandar(cmd, orden(cmd, { target: b.dataset.target }));
    else if (cmd === 'pausa') mandar(cmd, orden(cmd, { valor: !S.plan.pausa }));
    else if (cmd === 'toggle') mandar(cmd, orden(cmd, { target: b.dataset.target }));
    else if (cmd === 'ceder') mandar(cmd, orden(cmd, { target: b.dataset.target }), true);
    else if (cmd === 'setActor') mandar(cmd, orden(cmd, { actor: b.dataset.actor }), true);
    else mandar(cmd, orden(cmd), true);
  }

  function iniciar(funciones) {
    enlace = funciones;
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && vista) abrirHoja(''); });
    $('#panel').addEventListener('click', (e) => { if (e.target.id === 'panel') abrirHoja(''); });
  }

  window.NDJ.mando = { iniciar, pintar, ocultar, lobby, tocar };
})();
