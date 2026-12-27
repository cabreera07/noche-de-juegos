// Control de la partida desde un celular: elegir juego, avanzar, sonido y jugadores.
(function () {
  'use strict';

  const { JUEGOS, PAQUETES, pedirTexto, personas, alcanza, juegoAlAzar, $, esc, toast } = window.NDJ;
  let S = null;
  let ctx = {};               // { oculto, libre, actor }: qué está viendo esta persona
  let enlace = null;          // { enviar, repintar }
  let abierto = false;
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

  /** Lista de juegos en el celular de quien tiene el control. */
  function lobby(estado, equipos) {
    const eq = estado.equipos;
    const n = personas(estado.players);
    const enMix = delMix(n).length;
    return `<div class="elige"><h2>Elige un juego</h2>
      <p class="nota">${n === 1 ? 'Solo estás tú.' : `Hay ${n} personas.`}${n < 3 ? ' Los bots completan la mesa.' : ''}</p>
      <div class="rondas" role="group" aria-label="Rondas por juego"><span>Rondas por juego</span>${[1, 2, 3, 5].map((x) => `<button data-mando="rondas" data-n="${x}" aria-pressed="${x === rondas}">${x}</button>`).join('')}</div>
      <div class="ajuste" role="group" aria-label="Paquete de preguntas"><p>¿Quiénes juegan?</p><div class="chips">${opciones('paquete', 'paquete', Object.entries(PAQUETES), estado.paquete || '')}</div></div>
      <div class="rondas" role="group" aria-label="Equipos"><span>Equipos</span>${opciones('equipos', 'n', [[0, 'No'], [2, '2'], [3, '3'], [4, '4']], eq ? eq.lista.length : 0)}</div>
      ${eq ? `${equipos}<p class="nota">Toca a alguien para cambiarlo de equipo. Cada equipo suma el promedio de su gente.</p>${boton('revolver', '🔀 Revolver equipos')}` : ''}
      <button class="juego mix" data-mando="mix" ${n && enMix > 1 && !ocupado ? '' : 'disabled'}><span>🎉</span><div><strong>Mix de juegos</strong><small>${ocupado === 'mix' ? 'Preparando la ronda' : enMix < 2 ? 'Elige al menos 2 juegos' : `${enMix * rondas} rondas alternando ${enMix} juegos, la última vale doble`}</small></div></button>
      <div class="en-mix" role="group" aria-label="Juegos del mix"><p class="nota">Toca para quitar o poner juegos en el mix:</p>${Object.keys(JUEGOS).map((k) => `<button data-mando="enmix" data-juego="${k}" aria-pressed="${!fuera.includes(k) && alcanza(k, n)}" aria-label="${esc(JUEGOS[k].corto)}" title="${esc(JUEGOS[k].corto)}" ${alcanza(k, n) ? '' : 'disabled'}>${JUEGOS[k].icono}</button>`).join('')}</div>
      <p class="nota">O juega uno solo:</p>
      ${Object.keys(JUEGOS).map((k) => `<button class="juego g-${k}" data-mando="start" data-juego="${k}" ${alcanza(k, n) && !ocupado ? '' : 'disabled'}>
        <span>${JUEGOS[k].icono}</span><div><strong>${esc(JUEGOS[k].corto)}</strong><small>${ocupado === `start:${k}` ? 'Preparando la ronda' : esc(JUEGOS[k].nota)}</small></div></button>`).join('')}
      ${boton('sorpresa', '🎲 Que decida la suerte', 'btn-borde', n ? '' : 'disabled')}
      <button class="btn btn-chico btn-borde" data-invitar>📲 Invitar a más personas</button></div>`;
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
    return `<div class="panel-caja"><header><h2>Control</h2><button class="btn btn-chico btn-borde" data-mando="cerrar">Cerrar</button></header>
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
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
    el.hidden = !html;
  }

  function pintar(estado, contexto) {
    S = estado;
    ctx = contexto;
    if (!S.mando) abierto = false;
    const f = fijos();
    poner($('#mando'), f);
    $('#player').classList.toggle('con-mando', !!f);
    poner($('#panel'), abierto ? hoja() : '');
  }

  function ocultar() {
    abierto = false;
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
      if (cerrar) abierto = false;
    } catch (e) {
      toast(e.message);
    } finally {
      ocupado = '';
      enlace.repintar();
    }
  }

  function tocar(b) {
    const cmd = b.dataset.mando;
    if (cmd === 'abrir' || cmd === 'cerrar') {
      abierto = cmd === 'abrir';
      enlace.repintar();
      const foco = abierto ? $('#panel [data-mando=cerrar]') : $('[data-mando=abrir]');
      if (foco) foco.focus({ preventScroll: true });
      return;
    }
    if (cmd === 'rondas') {
      rondas = Number(b.dataset.n);
      try { localStorage.setItem('ndj_rondas', rondas); } catch (e) { /* modo privado */ }
      enlace.repintar();
      return;
    }
    if (cmd === 'enmix') {
      const k = b.dataset.juego;
      fuera = fuera.includes(k) ? fuera.filter((x) => x !== k) : fuera.concat(k);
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
    else if (cmd === 'paquete') mandar(cmd, orden(cmd, { valor: b.dataset.paquete }));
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
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) { abierto = false; enlace.repintar(); } });
    $('#panel').addEventListener('click', (e) => { if (e.target.id === 'panel') { abierto = false; enlace.repintar(); } });
  }

  window.NDJ.mando = { iniciar, pintar, ocultar, lobby, tocar };
})();
