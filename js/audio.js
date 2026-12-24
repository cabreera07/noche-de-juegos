// Música con ducking, cola de voces pregrabadas y efectos (con respaldo sintetizado).
// Todo pasa por Web Audio porque iPadOS no permite cambiar el volumen de un <audio>.
(function () {
  'use strict';

  const CFG = window.CONFIG;

  let ctx = null;
  let salida, maestro, busMusica, busVoz, busSfx, busEfectos, ruido;
  let musicaOn = true;
  let vocesOn = true;
  let volumen = 1;             // volumen general, lo cambia quien tiene el control
  let pistaDeseada = null;
  let pista = null;            // { nombre, fuente }
  let turnoVoz = 0;            // cambia al cancelar la cola
  let vozActual = null;
  let cola = Promise.resolve();
  let hablando = 0;
  let corte = false;           // silencio dramático antes de revelar
  const buffers = new Map();   // ruta -> Promise<AudioBuffer|null>

  function desbloquear() {
    if (!ctx) {
      // Safari: suena aunque el iPad esté en silencio.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* opcional */ }
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      salida = ctx.createDynamicsCompressor();
      maestro = ctx.createGain();
      maestro.gain.value = volumen;
      salida.connect(maestro);
      maestro.connect(ctx.destination);
      const bus = (v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(salida); return g; };
      busMusica = bus(CFG.VOLUMEN_MUSICA);
      busVoz = bus(1);
      busSfx = bus(0.5);
      busEfectos = bus(1);
      ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // Safari interrumpe el audio al cambiar de app: se reanuda al volver o al tocar.
      const reanudar = () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reanudar(); });
      document.addEventListener('pointerdown', reanudar);
    }
    Object.values(EFECTOS).forEach((e) => e.archivos.forEach((a) => cargar(`audio/sfx/${a}.mp3`)));
    return ctx.resume().catch(() => {});
  }

  /** Carga un MP3. Si no existe devuelve null y no vuelve a pedirlo; si falla la red, sí. */
  function cargar(ruta) {
    if (!buffers.has(ruta)) {
      buffers.set(ruta, (async () => {
        try {
          const r = await fetch(ruta);
          if (!r.ok) return null;
          const datos = await r.arrayBuffer();
          return await new Promise((ok, mal) => {
            const p = ctx.decodeAudioData(datos, ok, mal);
            if (p && p.catch) p.catch(mal);
          });
        } catch (e) {
          if (e instanceof TypeError) buffers.delete(ruta);
          return null;
        }
      })());
    }
    return buffers.get(ruta);
  }

  // ── Música ──
  function volumenMusica() {
    if (!ctx) return;
    const v = !musicaOn || corte ? 0 : hablando ? CFG.VOLUMEN_MUSICA_VOZ : CFG.VOLUMEN_MUSICA;
    busMusica.gain.cancelScheduledValues(ctx.currentTime);
    busMusica.gain.setTargetAtTime(v, ctx.currentTime, corte ? 0.08 : hablando ? 0.12 : 0.6);
    // Los efectos también ceden un poco para que se entienda al narrador.
    busEfectos.gain.setTargetAtTime(hablando ? 0.5 : 1, ctx.currentTime, 0.1);
  }

  /** Corta la música en seco para el suspenso, o la deja volver poco a poco. */
  function cortarMusica(si) { corte = si; volumenMusica(); }

  /** Acelera un poco la pista cuando el tiempo se acaba. */
  function apurar(si) {
    if (pista) pista.fuente.playbackRate.setTargetAtTime(si ? 1.08 : 1, ctx.currentTime, 0.6);
  }

  async function musica(nombre) {
    pistaDeseada = nombre;
    if (!ctx || (pista && pista.nombre === nombre)) return;
    const buf = await cargar(`audio/musica/${nombre}`);
    if (pistaDeseada !== nombre || (pista && pista.nombre === nombre)) return;
    if (pista) {
      const vieja = pista;
      vieja.gan.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => { try { vieja.fuente.stop(); } catch (e) { /* ya paró */ } }, 2000);
      pista = null;
      buffers.delete(`audio/musica/${vieja.nombre}`); // en memoria solo la pista que suena
    }
    if (!buf) return;
    const fuente = ctx.createBufferSource();
    const gan = ctx.createGain();
    fuente.buffer = buf;
    fuente.loop = true;
    gan.gain.value = 0;
    gan.gain.setTargetAtTime(1, ctx.currentTime, 0.5);
    fuente.connect(gan).connect(busMusica);
    fuente.start();
    pista = { nombre, fuente, gan };
  }

  // ── Voces ──
  function reproducir(buf, espera = 0) {
    return new Promise((ok) => {
      const f = ctx.createBufferSource();
      f.buffer = buf;
      f.connect(busVoz);
      f.onended = ok;
      vozActual = f;
      f.start(ctx.currentTime + espera);
      // Respaldo por si Safari no dispara onended tras una interrupción.
      setTimeout(ok, (buf.duration + espera) * 1000 + 1500);
    });
  }

  /**
   * Agrega clips a la cola. Los que no existen se saltan.
   * "espera" retrasa el primero (ms) y "alEmpezar" se llama justo cuando suena.
   * Se resuelve al terminar los suyos, con true si algo sonó.
   */
  function playVoiceSequence(filesArray, { espera = 0, alEmpezar } = {}) {
    const turno = turnoVoz;
    const archivos = (filesArray || []).filter(Boolean);
    if (!ctx || !vocesOn || !archivos.length) return Promise.resolve(false);
    archivos.forEach((a) => cargar(`audio/voz/${a}`));
    cola = cola.then(async () => {
      let sono = false;
      if (espera) await new Promise((ok) => setTimeout(ok, espera));
      for (const a of archivos) {
        if (turno !== turnoVoz || !vocesOn) return sono;
        const buf = await cargar(`audio/voz/${a}`);
        if (!buf || turno !== turnoVoz || !vocesOn) continue;
        hablando++;
        volumenMusica();
        sono = true;
        if (alEmpezar) { alEmpezar(); alEmpezar = null; }
        await reproducir(buf);
        hablando--;
        // Pequeña espera para no subir y bajar la música entre clips seguidos.
        setTimeout(volumenMusica, 150);
      }
      return sono;
    }).catch(() => false);
    return cola;
  }

  function callarVoces() {
    turnoVoz++;
    if (vozActual) { try { vozActual.stop(); } catch (e) { /* ya terminó */ } vozActual = null; }
  }

  // ── Efectos sintetizados ──
  function tono(f, en, dur, { tipo = 'sine', vol = 0.4, hasta } = {}) {
    const t = ctx.currentTime + en;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(busSfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function golpe(en, dur, { f = 1500, q = 0.8, vol = 0.4, tipo = 'bandpass' } = {}) {
    const t = ctx.currentTime + en;
    const s = ctx.createBufferSource();
    const fil = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = ruido;
    fil.type = tipo;
    fil.frequency.value = f;
    fil.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fil).connect(g).connect(busSfx);
    s.start(t, Math.random() * 1.5, dur + 0.05);
  }

  const SFX = {
    tic(par) { tono(par ? 1250 : 950, 0, 0.05, { tipo: 'square', vol: 0.16 }); },
    pop() { tono(420, 0, 0.12, { hasta: 1100, vol: 0.4 }); },
    redoble(seg = 1.2) {
      const n = Math.round(seg * 24);
      for (let i = 0; i < n; i++) golpe((i / n) * seg, 0.07, { f: 1900, vol: 0.1 + 0.3 * (i / n) });
      golpe(seg, 0.6, { f: 5000, tipo: 'highpass', vol: 0.4 });
      tono(130, seg, 0.35, { hasta: 45, vol: 0.8 });
    },
    fanfarria() {
      [523, 659, 784].forEach((f, i) => tono(f, i * 0.12, 0.16, { tipo: 'triangle', vol: 0.45 }));
      [523, 659, 784, 1047].forEach((f) => tono(f, 0.38, 0.9, { tipo: 'triangle', vol: 0.28 }));
    },
    buzzer() {
      tono(155, 0, 0.7, { tipo: 'sawtooth', vol: 0.35 });
      tono(148, 0, 0.7, { tipo: 'square', vol: 0.22 });
    },
    acierto() {
      tono(880, 0, 0.12, { tipo: 'triangle' });
      tono(1320, 0.09, 0.25, { tipo: 'triangle' });
    },
    grillos() {
      for (let c = 0; c < 4; c++) {
        for (let i = 0; i < 4; i++) tono(4400 + c * 40, c * 0.42 + i * 0.045, 0.035, { vol: 0.2 });
      }
    },
    aplausos() {
      for (let i = 0; i < 60; i++) {
        golpe(Math.random() * 1.5, 0.05, { f: 900 + Math.random() * 1600, q: 1.2, vol: 0.1 + Math.random() * 0.2 });
      }
    },
    remate() {
      golpe(0, 0.12, { f: 1700 });
      golpe(0.16, 0.12, { f: 1400 });
      tono(120, 0.34, 0.3, { hasta: 50, vol: 0.8 });
      golpe(0.34, 0.8, { f: 6000, tipo: 'highpass', vol: 0.3 });
    }
  };

  // Archivos de audio/sfx/ por efecto (con varias tomas se alternan) y su respaldo sintetizado.
  const EFECTOS = {
    tic: { archivos: ['tic_1', 'tic_2'], respaldo: 'tic' },
    entra: { archivos: ['entra'], respaldo: 'pop' },
    respuesta: { archivos: ['respuesta'], respaldo: 'pop' },
    ronda: { archivos: ['ronda'] },
    carta: { archivos: ['carta_1', 'carta_2', 'carta_3'] },
    dado: { archivos: ['dado'] },
    silbato: { archivos: ['silbato'] },
    redoble: { archivos: ['redoble'], respaldo: 'redoble', arg: 2 },
    golpe: { archivos: ['golpe'] },
    fanfarria: { archivos: ['fanfarria'], respaldo: 'fanfarria' },
    acierto: { archivos: ['acierto'], respaldo: 'acierto' },
    buzzer: { archivos: ['buzzer'], respaldo: 'buzzer' },
    impostor: { archivos: ['impostor'], respaldo: 'buzzer' },
    publico: { archivos: ['publico'], respaldo: 'aplausos' },
    risa: { archivos: ['risa', 'risa_2'], respaldo: 'pop' },
    aplausos: { archivos: ['aplausos', 'aplausos_2'], respaldo: 'aplausos' },
    grillos: { archivos: ['grillos', 'grillos_2'], respaldo: 'grillos' },
    remate: { archivos: ['remate', 'remate_2'], respaldo: 'remate' },
    latido: { archivos: ['latido'] },
    trombon: { archivos: ['trombon'], respaldo: 'buzzer' },
    festejo: { archivos: ['festejo'], respaldo: 'aplausos' },
    asombro: { archivos: ['asombro'] },
    rayon: { archivos: ['rayon'], respaldo: 'buzzer' },
    boing: { archivos: ['boing'], respaldo: 'pop' },
    ding: { archivos: ['ding'], respaldo: 'acierto' },
    brillo: { archivos: ['brillo'], respaldo: 'acierto' }
  };
  const tomas = {};

  // Los sonidos que se repiten mucho cambian un poco de tono para no cansar.
  const VARIAN = ['tic', 'entra', 'respuesta', 'carta', 'ronda', 'risa', 'aplausos', 'remate'];

  /** Reproduce un efecto: dentro de "en" segundos, "desde" un punto del archivo y a cierto "tono". */
  async function sfx(nombre, { en = 0, desde = 0, tono: altura = 1 } = {}) {
    if (!ctx || ctx.state !== 'running') return;
    const cuando = ctx.currentTime + en;
    const e = EFECTOS[nombre];
    const n = tomas[nombre] = (tomas[nombre] || 0) + 1;
    // Si el archivo aún no ha bajado no se espera: llegaría tarde a la imagen.
    const buf = await Promise.race([
      cargar(`audio/sfx/${e.archivos[n % e.archivos.length]}.mp3`), new Promise((ok) => setTimeout(ok, 60))
    ]);
    if (buf) {
      const f = ctx.createBufferSource();
      f.buffer = buf;
      f.playbackRate.value = altura * (VARIAN.includes(nombre) ? 0.95 + Math.random() * 0.1 : 1);
      f.connect(busEfectos);
      f.start(Math.max(cuando, ctx.currentTime), desde);
    } else if (e.respaldo) {
      SFX[e.respaldo](nombre === 'tic' ? n % 2 : e.arg && e.arg - desde);
    }
  }

  window.NDJ.audio = {
    desbloquear, musica, cortarMusica, apurar, sfx, playVoiceSequence, callarVoces,
    /** Aplica lo elegido en la pantalla o en el celular: { musica, voces, volumen: 0 a 4 }. */
    ajustar(s) {
      if (s.musica !== musicaOn) { musicaOn = s.musica; volumenMusica(); }
      if (s.voces !== vocesOn) { vocesOn = s.voces; if (!vocesOn) callarVoces(); }
      volumen = s.volumen / 4;
      if (ctx) maestro.gain.setTargetAtTime(volumen, ctx.currentTime, 0.1);
    }
  };
})();
