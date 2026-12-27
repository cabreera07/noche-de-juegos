// Escenas de cada juego. Las usan la pantalla principal y, para ver resultados, los celulares.
(function () {
  'use strict';

  const { JUEGOS, $, esc, completar, ahora, finLectura, numero, versos } = window.NDJ;
  const MEDALLAS = ['🥇', '🥈', '🥉'];

  window.NDJ.crearEscenas = function () {
    let S = null; // estado que se está dibujando

    const jugador = (id) => S.players.find((p) => p.id === id) || { id, nombre: '¿?', avatar: '❔', audio: '', puntos: 0 };
    const color = (id) => `var(--j${Math.max(0, S.players.findIndex((p) => p.id === id)) % 10})`;
    const nombres = (ids) => {
      const n = ids.map((id) => jugador(id).nombre);
      return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
    };
    const orden = () => S.players.filter((p) => p.joined || p.puntos).sort((a, b) => b.puntos - a.puntos);
    const ficha = (id, extra = '') => `<span class="ficha" style="--c:${color(id)}"><b>${esc(jugador(id).avatar)}</b>${esc(jugador(id).nombre)}${extra}</span>`;
    const cabecera = (r) => `<div class="tema"><span class="tema-juego">${JUEGOS[S.game].icono} ${esc(JUEGOS[S.game].corto)}</span>${r && r.categoria ? `<span class="categoria">${esc(r.categoria)}</span>` : ''}${S.plan && S.plan.total > 1 ? `<span class="ronda-n ${S.plan.doble ? 'doble' : ''}">${S.plan.doble ? '🔥 Última ronda: puntos dobles' : S.plan.sigue ? `Ronda ${S.plan.n} de ${S.plan.total}` : 'Última ronda'}</span>` : ''}</div>`;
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

    // ── Equipos ──
    const equipoDe = (id) => (S.equipos && S.equipos.de[id] !== undefined ? S.equipos.de[id] : -1);
    const colorEquipo = (i) => `var(--e${i})`;
    const chapa = (i, extra = '') => `<span class="chapa" style="--e:${colorEquipo(i)}">${esc(S.equipos.lista[i].icono)} ${esc(S.equipos.lista[i].nombre)}${extra}</span>`;
    /** Lista de equipos con su gente. Quien tiene el control puede mover personas y cambiar nombres. */
    function listaEquipos(editable) {
      if (!S.equipos) return '';
      return `<div class="equipos">${S.equipos.lista.map((q, i) => {
        const suyos = S.players.filter((p) => p.joined && equipoDe(p.id) === i);
        return `<section class="equipo" style="--e:${colorEquipo(i)}"><h3>${esc(q.icono)} ${esc(q.nombre)}${q.puntos ? ` <small>${q.puntos}</small>` : ''}${editable ? `<button class="btn-texto" data-mando="nombreEquipo" data-i="${i}" aria-label="Cambiar el nombre de ${esc(q.nombre)}">✏️</button>` : ''}</h3>
          <div>${suyos.map((p) => (editable ? `<button class="ficha" data-mando="moverEquipo" data-target="${esc(p.id)}" aria-label="Pasar a ${esc(p.nombre)} al otro equipo" style="--c:${color(p.id)}"><b>${esc(p.avatar)}</b>${esc(p.nombre)}</button>` : ficha(p.id))).join('') || '<p class="nota">Vacío</p>'}</div></section>`;
      }).join('')}</div>`;
    }
    /** Lo que sumó cada equipo en la ronda. */
    function sumaEquipos() {
      const x = S.phase === 'REVEAL' && S.r && S.r.res;
      return x && x.equipos && S.equipos ? `<p class="suma-equipos">${x.equipos.map((n, i) => chapa(i, ` <em>+${n}</em>`)).join('')}</p>` : '';
    }

    /** Respuestas de Basta por categoría. "propia" dibuja cada celda a su manera (el celular las hace botones). */
    function tablero(filas, propia) {
      const por = S.plan && S.plan.doble ? 2 : 1;
      return `<div class="tablero">${filas.map((f, i) => `<section><h3>${esc(f.cat)}</h3><div>${f.celdas.map((x) => {
        const clase = `celda ${x.mala ? 'mala' : x.puntos === 50 ? 'unica' : ''}`;
        const cuerpo = `<b title="${esc(jugador(x.id).nombre)}">${esc(jugador(x.id).avatar)}</b><span>${esc(x.texto)}</span>${x.puntos ? `<em>+${x.puntos * por}</em>` : ''}`;
        return (propia && propia(x, i, clase, cuerpo)) || `<span class="${clase}" style="--c:${color(x.id)}">${cuerpo}</span>`;
      }).join('') || '<small>Nadie puso nada</small>'}</div></section>`).join('')}</div>`;
    }

    /** Orden para hablar; la pista de cada bot aparece cuando le toca. */
    function turnos(r) {
      return `<ol class="turnos">${r.orden.map((id) => `<li style="--c:${color(id)}"><b>${esc(jugador(id).avatar)}</b><span>${esc(jugador(id).nombre)}</span>
        ${r.pistas[id] ? `<q>${esc(r.pistas[id])}</q>` : ''}</li>`).join('')}</ol>`;
    }

    /** Qué remate se está leyendo: primero la frase con el hueco y luego su final. Null si no toca leer. */
    function lectura() {
      const r = S && S.r;
      if (!r || !r.lectura || S.phase !== 'VOTING' || ahora() >= finLectura(r)) return null;
      const t = Math.max(0, ahora() - r.lectura.desde);
      const i = Math.min(r.respuestas.length - 1, Math.floor(t / r.lectura.cada));
      return { i, remate: t - i * r.lectura.cada > 1100 };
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
            ${esc(x.texto)}<footer><span>${esc(jugador(x.id).avatar)} ${esc(jugador(x.id).nombre)}</span><strong>${x.votos ? `${x.votos} ${x.votos === 1 ? 'voto' : 'votos'}` : ''}</strong></footer></div>`).join('')
            || '<p class="pista">Nadie eligió carta a tiempo.</p>'}</div>`;
      },
      actuado(r) {
        const a = jugador(r.actor);
        const mimica = S.game === 'mimica';
        const cara = `<div class="cara-grande" style="--c:${color(r.actor)}">${esc(a.avatar)}</div>`;
        const reglas = `${r.porEquipo ? `<p class="pista">Solo adivina ${chapa(equipoDe(r.actor))}</p>` : ''}${r.jueces && r.jueces.length ? `<p class="pista">👮 ${r.porEquipo ? 'El equipo contrario vigila' : `${esc(nombres(r.jueces))} vigila`} que no diga las prohibidas.</p>` : ''}`;
        if (S.phase === 'READY') return `${cabecera()}${cara}<h2 class="frase">${mimica ? 'Actúa' : 'Describe'} ${esc(a.nombre)}</h2>${reglas}
          <p class="pista">El turno empieza cuando toque «¡Estoy listo!» en su celular.</p>
          <div class="elegir"><span>Cambiar persona</span>${r.jugadores.filter((id) => id !== r.actor).map((id) => `<button class="ficha" data-actor="${esc(id)}" style="--c:${color(id)}"><b>${esc(jugador(id).avatar)}</b>${esc(jugador(id).nombre)}</button>`).join('')}</div>`;
        if (S.phase === 'ACTING') return `${cabecera()}<h2 class="frase frase-chica">${esc(a.avatar)} ${esc(a.nombre)} está ${mimica ? 'actuando' : 'describiendo'}</h2>
          <div class="conteo"><strong data-vivo="aciertos">${r.aciertos}</strong><span>aciertos</span></div>${reglas}${reloj()}`;
        const n = r.res.palabras.length;
        return `${cabecera()}${cara}<h2 class="frase">${esc(a.nombre)}: ${n} ${n === 1 ? 'palabra' : 'palabras'}</h2>
          ${n ? `<div class="premios">${r.res.palabras.map((w) => `<span class="ficha">${esc(w)}</span>`).join('')}</div>` : '<p class="pista">Ni una. Valió la intención.</p>'}
          ${r.res.faltas ? `<p class="pista">🚫 ${r.res.faltas === 1 ? 'Dijo 1 prohibida' : `Dijo ${r.res.faltas} prohibidas`}: 50 puntos menos por cada una.</p>` : ''}${premios(r.res.puntos)}`;
      },
      prefieres(r) {
        const fin = S.phase === 'REVEAL';
        const total = fin ? r.res.conteo.A + r.res.conteo.B : 0;
        const lado = (l) => {
          const caras = fin ? Object.keys(r.res.votos).filter((id) => r.res.votos[id] === l).map((id) => `<b title="${esc(jugador(id).nombre)}">${esc(jugador(id).avatar)}</b>`).join('') : '';
          return `<div class="lado op-${l} ${fin && total ? (r.res.mayoria && r.res.mayoria !== l ? 'apagada' : 'gana-lado') : ''}"><span>${esc(r.opciones[l])}</span>${fin && total ? `<strong>${Math.round((r.res.conteo[l] / total) * 100)}%</strong><i>${caras}</i>` : ''}</div>`;
        };
        return `${cabecera(r)}<h2 class="frase frase-chica">¿Qué prefieres?</h2><div class="lados">${lado('A')}<em>o</em>${lado('B')}</div>
          ${!fin ? `<p class="pista">Elijan lo que de verdad prefieran. Suma quien quede con la mayoría.</p>${reloj()}`
            : !total ? '<p class="pista">Nadie eligió.</p>' : `${r.res.mayoria ? '' : '<p class="pista">Empate: 50 puntos para cada quien.</p>'}${premios(r.res.puntos)}`}`;
      },
      basta(r) {
        const letra = `<strong class="letra">${esc(r.letra)}</strong>`;
        if (S.phase === 'WRITING') return `${cabecera()}${letra}<div class="premios">${r.cats.map((x) => `<span class="ficha">${esc(x)}</span>`).join('')}</div>
          <p class="pista">${r.basta ? `✋ <b>¡${esc(jugador(r.basta).nombre)} gritó BASTA!</b> Terminen lo que estén escribiendo.` : 'Escriban en su celular una palabra por categoría. Quien complete todas grita ¡BASTA!'}</p>${reloj()}`;
        if (S.phase === 'REVIEW') return `${cabecera()}<h2 class="frase frase-chica">Con ${esc(r.letra)}: ¿todo se vale?</h2>${tablero(r.tablero)}<p class="pista">Tachen en su celular lo que no valga. Se anula si la mayoría está de acuerdo.</p>${reloj()}`;
        return `${cabecera()}<h2 class="frase frase-chica">Con la letra ${esc(r.res.letra)}</h2>${tablero(r.res.tablero)}${premios(r.res.puntos) || '<p class="pista">Hojas en blanco. Ronda sin puntos.</p>'}`;
      },
      trivia(r) {
        const fin = S.phase === 'REVEAL';
        const quienes = (l) => (fin ? Object.keys(r.res.votos).filter((id) => r.res.votos[id] === l).map((id) => `<b title="${esc(jugador(id).nombre)}">${esc(jugador(id).avatar)}</b>`).join('') : '');
        return `${cabecera(r)}<h2 class="frase ${fin ? 'frase-chica' : 'frase-media'}">${esc(r.pregunta)}</h2>
          <div class="opciones">${['A', 'B', 'C', 'D'].map((l) => `<div class="opcion op-${l} ${fin ? (l === r.res.correcta ? 'correcta' : 'apagada') : ''}">
            <strong>${l}</strong><span>${esc(r.opciones[l])}</span><i>${quienes(l)}</i></div>`).join('')}</div>
          ${fin ? (r.res.rapido ? `<p class="pista">⚡ ${esc(jugador(r.res.rapido).nombre)} contestó primero y suma ${S.plan && S.plan.doble ? 100 : 50} extra.</p>${premios(r.res.puntos)}` : '<p class="pista">Nadie acertó.</p>') : reloj()}`;
      },
      conoces(r) {
        const fin = S.phase === 'REVEAL';
        const p = jugador(r.sobre);
        const quienes = (l) => (fin ? Object.keys(r.res.votos).filter((id) => id !== r.sobre && r.res.votos[id] === l).map((id) => `<b title="${esc(jugador(id).nombre)}">${esc(jugador(id).avatar)}</b>`).join('') : '');
        const cierre = !fin ? reloj() : r.res.elegida === null ? `<p class="pista">${esc(p.nombre)} no contestó. Ronda sin puntos.</p>`
          : r.res.acertaron.length ? premios(r.res.puntos) : `<p class="pista">Nadie conoce de verdad a ${esc(p.nombre)}.</p>`;
        return `${cabecera(r)}<p class="tema-persona">${ficha(r.sobre)} <span>${fin ? 'contestó' : 'contesta con la verdad; los demás adivinan'}</span></p>
          <h2 class="frase ${fin ? 'frase-chica' : 'frase-media'}">${esc(r.pregunta)}</h2>
          <div class="opciones">${['A', 'B', 'C', 'D'].map((l) => `<div class="opcion op-${l} ${fin ? (l === r.res.elegida ? 'correcta' : 'apagada') : ''}">
            <strong>${l}</strong><span>${esc(r.opciones[l])}</span><i>${quienes(l)}</i></div>`).join('')}</div>${cierre}`;
      },
      ojo(r) {
        if (S.phase !== 'REVEAL') return `${cabecera(r)}<h2 class="frase">${esc(r.pregunta)}</h2><p class="pista">Escriban su cálculo en el celular. Gana el más cercano.</p>${reloj()}`;
        const x = r.res;
        return `${cabecera(r)}<h2 class="frase frase-chica">${esc(r.pregunta)}</h2>
          <p class="numero-real"><strong>${esc(numero(x.correcta, x.unidad))}</strong>${/^año$/i.test(x.unidad) ? '' : `<span>${esc(x.unidad)}</span>`}</p>
          ${x.lista.length ? `<ol class="calculos">${x.lista.map((c, i) => `<li class="${x.puntos[c.id] ? 'suma' : ''}" style="--c:${color(c.id)};--i:${i}"><b>${esc(jugador(c.id).avatar)}</b><span>${esc(jugador(c.id).nombre)}</span>
            <strong>${esc(numero(c.valor, x.unidad))}</strong><em>${x.puntos[c.id] ? `+${x.puntos[c.id]}` : ''}</em></li>`).join('')}</ol>` : '<p class="pista">Nadie se animó a calcular.</p>'}`;
      },
      carrera(r) {
        const cuerpo = S.game === 'emojis' ? `<p class="emojis">${esc(r.pregunta)}</p>` : `<h2 class="frase verso ${S.phase === 'REVEAL' ? 'frase-chica' : ''}">${versos(r.pregunta)}</h2>`;
        if (S.phase !== 'REVEAL') return `${cabecera(r)}${cuerpo}<p class="ayuda" data-ayuda></p><p class="pista">Escriban la respuesta en su celular. Entre más rápido, más puntos.</p>${reloj()}`;
        return `${cabecera(r)}${cuerpo}<h2 class="respuesta-real">${esc(r.res.respuesta)}</h2>${r.res.acertaron.length ? premios(r.res.puntos) : '<p class="pista">Nadie le atinó.</p>'}`;
      },
      cuento(r) {
        if (S.phase === 'WRITING') return `${cabecera(r)}<h2 class="frase frase-media">${completar(r.pregunta)}</h2><p class="pista">Inventen en su celular una respuesta falsa que suene verdadera.</p>${reloj()}`;
        if (S.phase === 'VOTING') return `${cabecera(r)}<h2 class="frase frase-chica">${completar(r.pregunta)}</h2>
          <div class="cartas">${r.respuestas.map((t, i) => `<div class="carta" style="--i:${i}">${esc(t)}</div>`).join('')}</div><p class="pista">Solo una es verdad. Voten en su celular.</p>`;
        const caras = (ids) => ids.map((id) => `<b title="${esc(jugador(id).nombre)}">${esc(jugador(id).avatar)}</b>`).join('');
        const mentiras = r.res.respuestas.filter((x) => !x.verdad);
        const vistas = mentiras.length > 6 ? mentiras.filter((x) => x.votos.length).slice(0, 6) : mentiras;
        return `${cabecera(r)}<h2 class="frase frase-media remata">${completar(r.pregunta, r.res.verdad)}</h2>
          <p class="pista">${r.res.acertaron.length ? `Lo descubrieron: ${esc(nombres(r.res.acertaron))}` : 'Nadie descubrió la verdad.'}</p>
          <div class="cartas otras inventos">${vistas.map((x, i) => `<div class="carta autor" style="--i:${i};--c:${x.ids.length ? color(x.ids[0]) : 'var(--suave)'}">${esc(x.texto)}
            <footer><span>${x.ids.length ? `La inventó ${esc(nombres(x.ids))}` : 'Mentira de la casa'}</span>${x.votos.length ? `<span class="cayeron">${x.votos.length === 1 ? 'Cayó' : 'Cayeron'}: ${caras(x.votos)}</span>` : ''}</footer></div>`).join('')}</div>${premios(r.res.puntos)}`;
      }
    };

    function escenaPodio() {
      const o = orden();
      // Con equipos, el podio es de los equipos y la tabla muestra a cada persona.
      const suben = S.equipos ? S.equipos.lista.map((q, i) => ({ nombre: q.nombre, avatar: q.icono, puntos: q.puntos, c: colorEquipo(i) })).sort((a, b) => b.puntos - a.puntos)
        : o.map((p) => ({ nombre: p.nombre, avatar: p.avatar, puntos: p.puntos, c: color(p.id) }));
      if (!suben.length || !suben[0].puntos) return '<h2 class="frase">Todavía no hay puntos</h2><p class="pista">Jueguen al menos una ronda y vuelvan por su corona.</p>';
      // Con empate se comparte el lugar.
      const lugar = (p, lista) => lista.filter((x) => x.puntos > p.puntos).length;
      const tres = suben.slice(0, 3);
      // Con mesa grande, la tabla sigue desde el cuarto: los tres primeros ya están en el podio.
      const tabla = o.length > 6 && !S.equipos ? o.slice(3) : o;
      return `<div class="podio-escena"><div class="podio">${[1, 0, 2].filter((i) => tres[i]).map((i) => {
        const p = tres[i];
        const n = lugar(p, suben);
        return `<div class="escalon e${n}" style="--c:${p.c}"><span class="cara-grande">${esc(p.avatar)}</span>
          <b>${esc(p.nombre)}</b><div class="bloque"><i>${MEDALLAS[n]}</i><strong>${p.puntos}</strong></div></div>`;
      }).join('')}</div>
        <div class="podio-lado">
          <ol class="tabla">${tabla.map((p) => `<li style="--c:${color(p.id)}"><span>${S.equipos ? (equipoDe(p.id) < 0 ? '' : esc(S.equipos.lista[equipoDe(p.id)].icono)) : `${lugar(p, o) + 1}.º`}</span><b>${esc(p.avatar)} ${esc(p.nombre)}</b><strong>${p.puntos}</strong></li>`).join('')}</ol>
          <div class="titulos">${(S.podio ? S.podio.titulos : []).map((t) => `<div class="titulo"><strong>${esc(t.titulo)}</strong><span>${esc(nombres(t.ids))}</span><small>${esc(t.detalle)}</small></div>`).join('')}</div>
        </div></div>`;
    }

    ESCENAS.emojis = ESCENAS.carrera;
    ESCENAS.adivinanza = ESCENAS.carrera;
    ESCENAS.mimica = ESCENAS.actuado;
    ESCENAS.prohibida = ESCENAS.actuado;

    /** La ayuda crece durante la ronda: se cambia aparte para no redibujar ni cortar lo que alguien escribe. */
    function ponerAyuda(raiz) {
      const el = $('[data-ayuda]', raiz);
      const texto = (S.r && S.r.ayuda) || '';
      if (el && el.textContent !== texto) el.textContent = texto;
    }

    /** Una reacción que sube flotando con el nombre de quien la mandó. */
    function flotar(x) {
      for (let i = 0; i < 5; i++) {
        const el = document.createElement('div');
        el.className = 'flota';
        el.style.cssText = `left:${8 + Math.random() * 80}%;--d:${i * 0.12}s;--g:${(Math.random() * 40 - 20).toFixed(0)}deg;--x:${(Math.random() * 120 - 60).toFixed(0)}px;--c:${color(x.p)}`;
        el.innerHTML = `${esc(x.e)}${i === 0 ? `<small>${esc(jugador(x.p).nombre)}</small>` : ''}`;
        $('#flotantes').append(el);
        setTimeout(() => el.remove(), 4200);
      }
    }

    return { usar(estado) { S = estado; }, jugador, color, nombres, orden, ficha, turnos, lectura, equipoDe, colorEquipo, chapa, listaEquipos, sumaEquipos, tablero, ESCENAS, escenaPodio, ponerAyuda, flotar };
  };
})();
