// Director de sonido: decide cuándo habla el narrador y qué variante suena.
// Regla de la casa: como máximo una intervención por ronda, y muchas rondas sin ninguna.
(function () {
  'use strict';

  const { audio } = window.NDJ;
  const PAUSA_MINIMA = 25000;        // entre comentarios opcionales
  const HORAS_BIENVENIDA = 6;        // la bienvenida no se repite al recargar

  // Clip de audio/voz/ → subtítulo que aparece justo cuando empieza a sonar.
  const TEXTO = {
    bienvenida: 'Bueno, ya dejen de ver el teléfono un rato... o bueno, solo úsenlo para entrar al link.',
    intro_mas: 'Voten en secreto. Aquí no hay lealtad, solo honestidad.',
    intro_mas_corta: 'Sigue: ¿Quién es más probable que...?',
    lealtad: 'Aquí no hay lealtad, solo honestidad.',
    intro_impostor: 'Casi todos tienen la palabra, pero uno está improvisando por su vida.',
    intro_impostor_corta: 'Toca El Impostor.',
    improvisando: 'Casi todos tienen la palabra, pero uno está improvisando por su vida.',
    intro_locas: 'Elijan la carta menos peor... o la que más risa dé.',
    intro_locas_corta: 'Respuestas Locas.',
    intro_mimica: 'Sin hablar y sin hacer sonidos.',
    intro_mimica_corta: 'Hora de Mímica.',
    intro_trivia: 'Preguntas normales, nada imposible... en teoría.',
    intro_trivia_corta: 'Cultura general.',
    intro_conoces: 'Hoy vamos a ver quién pone atención... y quién solo dice que sí con la cabeza.',
    intro_conoces_corta: '¿Qué tanto me conoces?',
    intro_ojo: 'Nadie sabe la respuesta. Se trata de equivocarse menos que los demás.',
    intro_ojo_corta: 'Al Ojo.',
    intro_cuento: 'Mientan con confianza. Hoy sí se vale.',
    intro_cuento_corta: 'Puro Cuento.',
    intro_emojis: 'Aquí las palabras sobran. Vean los dibujitos y escriban qué es.',
    intro_emojis_corta: 'Adivina con emojis.',
    intro_adivinanza: 'Estas ya se las sabían sus abuelos. A ver ustedes.',
    intro_adivinanza_corta: 'Adivinanzas.',
    intro_prefieres: 'Dos opciones y ninguna excusa. Gana quien piense como los demás.',
    intro_prefieres_corta: '¿Qué prefieres?',
    intro_prohibida: 'Descríbanla como puedan. Pero si dicen una de esas palabras... los vamos a escuchar.',
    intro_prohibida_corta: 'Palabra Prohibida.',
    intro_basta: 'Una letra, cinco categorías. El primero que termine, que grite.',
    intro_basta_corta: '¡Basta!',
    basta_grito: '¡Basta! Suelten todo. Bueno, terminen la palabra.',
    basta_tachar: 'Hora de tachar. Con justicia, no con rencor.',
    basta_no_existe: 'Esa palabra no existe. Y lo saben.',
    la_dijo: '¡La dijo! Todos lo escuchamos.',
    prefieres_mayoria: 'La mayoría ha hablado. Los demás son raros.',
    prefieres_empate: 'Mitad y mitad. Esta mesa está dividida.',
    equipo_gana: 'Y el equipo ganador de la noche es...',
    equipo_bien: 'Buen trabajo en equipo. Bueno, de algunos.',
    falta_uno: 'Solo falta una persona. No lo piensen tanto, voten ya.',
    voten_ya: 'No lo piensen tanto, voten ya.',
    diez_segundos: 'Quedan diez segundos.',
    diez_segundos_largo: 'Quedan diez segundos. Lo que salga.',
    tiempo_fuera: 'Listo, se acabó el tiempo.',
    tiempo_fuera_largo: 'Listo, se acabó el tiempo. El que no votó, ni modo.',
    todos_votaron: 'Ya están todos los votos. Veamos qué pasó.',
    veamos: 'Veamos qué pasó.',
    el_ganador_es: 'Los puntos de esta ronda se los lleva...',
    empate: 'Empate. No se pusieron de acuerdo en nada.',
    empate_corto: 'Empate.',
    atrapado: 'Lo atraparon. Honestamente, estuvo bastante obvio.',
    atrapado_corto: 'Lo atraparon.',
    impostor_gana: 'Los engañó a todos. Y ustedes... ni cerca estuvieron.',
    impostor_gana_corto: 'Los engañó a todos.',
    ni_cerca: 'Y ustedes... ni cerca estuvieron.',
    ronda_perfecta: 'Bien ahí. Eso sí estuvo bueno.',
    estuvo_bueno: 'Eso sí estuvo bueno.',
    nadie_acerto: 'Nadie le atinó. Qué nivel el de esta mesa... mejor pasemos a la siguiente.',
    nadie_acerto_corto: 'Nadie le atinó.',
    que_nivel: 'Qué nivel el de esta mesa.',
    cambio_lider: 'Ojo, cambió el primer lugar.',
    comentario_silencio: 'Mucho silencio por aquí... alguien está escondiendo algo.',
    escondiendo: 'Alguien está escondiendo algo.',
    comentario_tranquilos: 'Tranquilos, es solo un juego... no se vayan a enojar por unos puntos.',
    interesante: 'Mmm... interesante decisión. Muy interesante.',
    muy_interesante: 'Muy interesante.',
    podio_final: 'El primer lugar de la noche es para...',
    despedida: 'Listo, se cierra el marcador. Ya pueden volver a sus vidas normales.'
  };

  // Variantes por momento. "sfx" suena antes y la voz entra "espera" ms después.
  const VARIANTES = {
    todos: ['todos_votaron', 'veamos'],
    tiempo: ['tiempo_fuera', 'tiempo_fuera_largo'],
    tiempo_corto: ['tiempo_fuera'],
    ganador: ['el_ganador_es'],
    falta_uno: ['falta_uno', 'voten_ya'],
    diez: ['diez_segundos', 'diez_segundos_largo'],
    espera: [{ sfx: 'grillos', espera: 1700, voz: 'comentario_silencio' }, 'comentario_tranquilos', 'interesante'],
    espera_mas: ['lealtad', { sfx: 'grillos', espera: 1700, voz: 'comentario_silencio' }, 'muy_interesante'],
    espera_impostor: ['escondiendo', 'improvisando', { sfx: 'latido', espera: 1500, voz: 'escondiendo' }],
    empate: ['empate_corto', 'empate'],
    atrapado: ['atrapado_corto', 'atrapado'],
    impostor_gana: ['impostor_gana_corto', 'ni_cerca', 'impostor_gana'],
    bien: ['estuvo_bueno', 'ronda_perfecta'],
    comentar: ['muy_interesante', 'interesante'],
    nadie: ['nadie_acerto_corto', 'que_nivel', 'nadie_acerto'],
    cambio_lider: ['cambio_lider'],
    basta_grito: ['basta_grito'],
    basta_tachar: ['basta_tachar'],
    basta_no_existe: ['basta_no_existe'],
    la_dijo: ['la_dijo'],
    prefieres_mayoria: ['prefieres_mayoria'],
    prefieres_empate: ['prefieres_empate'],
    equipo_bien: ['equipo_bien', 'estuvo_bueno']
  };

  // Remates del resultado: cada uno con lo que tarda en dejar espacio a la voz.
  const FINALES = {
    gana: [
      { sfx: [['fanfarria', 0]], espera: 1700 },
      { sfx: [['acierto', 0], ['festejo', 0.35]], espera: 2000 },
      { sfx: [['brillo', 0], ['aplausos', 0.5]], espera: 2000 },
      { sfx: [['acierto', 0], ['aplausos', 0.3]], espera: 1800 }
    ],
    pierde: [
      { sfx: [['trombon', 0]], espera: 3300 },
      { sfx: [['buzzer', 0]], espera: 900 },
      { sfx: [['grillos', 0.4]], espera: 2600 }
    ],
    empate: [{ sfx: [['rayon', 0]], espera: 1100 }, { sfx: [['boing', 0]], espera: 1000 }],
    impostor: [{ sfx: [['impostor', 0]], espera: 1700 }, { sfx: [['asombro', 0.1]], espera: 1700 }]
  };

  // ── Azar sin repeticiones: se reparte la baraja completa antes de volver a mezclar ──
  const barajas = {};
  function sacar(nombre, cartas) {
    let b = barajas[nombre];
    if (!b || !b.resto.length) {
      const resto = cartas.map((_, i) => i);
      for (let i = resto.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [resto[i], resto[j]] = [resto[j], resto[i]];
      }
      if (b && resto.length > 1 && resto[resto.length - 1] === b.ultima) resto.unshift(resto.pop());
      b = barajas[nombre] = { resto, ultima: b ? b.ultima : -1 };
    }
    b.ultima = b.resto.pop();
    return cartas[b.ultima];
  }

  let turno = 'nada';          // único momento de esta ronda en que puede hablar
  let hablo = false;
  let ultimaVez = 0;
  let subtitular = () => {};
  const presentados = new Set();

  async function voz(variante) {
    const v = typeof variante === 'string' ? { voz: variante } : variante;
    hablo = true;
    ultimaVez = Date.now();
    if (v.sfx) audio.sfx(v.sfx);
    const dicho = await audio.playVoiceSequence([`${v.voz}.mp3`], { espera: v.espera, alEmpezar: () => subtitular(TEXTO[v.voz]) });
    ultimaVez = Date.now();
    return dicho;
  }

  window.NDJ.director = {
    sacar, voz,
    alHablar(fn) { subtitular = fn; },

    bienvenida() {
      let antes = 0;
      try { antes = Number(localStorage.getItem('ndj_bienvenida')) || 0; localStorage.setItem('ndj_bienvenida', Date.now()); } catch (e) { /* modo privado */ }
      if (Date.now() - antes > HORAS_BIENVENIDA * 3600000) voz('bienvenida');
    },

    /** Empieza una ronda: reparte cuándo podrá hablar y presenta el juego si hace falta. */
    ronda(juego, cambio) {
      hablo = false;
      turno = sacar('turno', ['nada', 'nada', 'nada', 'nada', 'espera', 'antes', 'antes', 'resultado', 'resultado']);
      if (!presentados.has(juego)) {
        presentados.add(juego);
        voz(`intro_${juego}`);
      } else if (cambio && sacar('intro', [true, false, false])) {
        voz(`intro_${juego}_corta`);
      }
    },

    /** Habla solo si es el turno de ese momento. Los momentos especiales pueden saltarse el turno. */
    decir(cuando, momento, especial = 0) {
      const toca = turno === cuando && Date.now() - ultimaVez > PAUSA_MINIMA;
      if (hablo || !(toca || Math.random() < especial)) return Promise.resolve(false);
      return voz(sacar(momento, VARIANTES[momento]));
    },

    /** Suspenso antes de revelar. Devuelve cuántos ms faltan para el golpe. */
    suspenso(juego, dijo) {
      // Tras "se los lleva..." siempre hay redoble: la voz pide un remate.
      const tipo = dijo ? 'redoble' : juego === 'impostor'
        ? sacar('suspenso_impostor', ['latido', 'redoble', 'latido', 'silencio'])
        : sacar('suspenso', ['redoble', 'corto', 'corto', 'silencio', 'latido']);
      if (tipo === 'redoble') { audio.sfx('redoble'); return 2000; }
      if (tipo === 'corto') { audio.sfx('redoble', { desde: 1 }); return 1000; }
      if (tipo === 'latido') { audio.sfx('latido'); audio.sfx('golpe', { en: 2.2 }); return 2200; }
      audio.sfx('golpe', { en: 0.9 });
      return 900;
    },

    /** Remate sonoro del resultado. Devuelve los ms que la voz debe esperar. */
    remate(tipo) {
      const f = sacar(`final_${tipo}`, FINALES[tipo]);
      f.sfx.forEach(([n, en]) => audio.sfx(n, { en }));
      return f.espera;
    }
  };
})();
