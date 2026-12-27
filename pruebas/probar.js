// Pruebas del servidor:  node --test pruebas/probar.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServidor } = require('./gas');

function mesa(s, nombres) {
  const { ok, sala } = s.post({ action: 'crear' });
  assert.ok(ok);
  const avatares = ['🦊', '🐙', '🦉', '🐸', '🐼', '🦁', '🐯', '🐨', '🦄', '🐵'];
  const ids = nombres.map((nombre, i) => {
    const d = s.post({ sala, role: 'player', action: 'register', nombre, avatar: avatares[i] });
    assert.ok(d.ok, d.error);
    return d.yo.id;
  });
  const m = {
    sala, ids,
    host: () => { const d = s.get({ action: 'state', role: 'host', sala }); assert.ok(d.ok, d.error); return d; },
    ver: (id) => s.get({ action: 'state', role: 'player', playerId: id, sala }),
    mandar: (action, extra) => { const h = m.host(); return s.post(Object.assign({ sala, role: 'host', action, rid: h.rid, phase: h.phase }, extra)); },
    responder: (id, value) => { const h = m.host(); return s.post({ sala, role: 'player', action: 'answer', playerId: id, rid: h.rid, phase: h.phase, value }); }
  };
  return m;
}

test('cada mesa tiene sus propios jugadores, juego y puntos', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  const b = mesa(s, ['Ana', 'Dani', 'Eva']); // el mismo nombre y avatar valen en otra mesa
  assert.match(a.sala, /^(?=.*[A-Z])(?=.*[2-9])[A-Z2-9]{6}$/);
  assert.notEqual(a.sala, b.sala);
  a.mandar('start', { game: 'mas', rondas: 2 });
  assert.equal(a.host().phase, 'VOTING');
  assert.equal(b.host().phase, 'LOBBY');
  a.ids.forEach((id) => a.responder(id, a.ids[0]));
  assert.deepEqual(a.host().players.map((p) => p.puntos), [100, 100, 100]);
  assert.deepEqual(b.host().players.map((p) => p.puntos), [0, 0, 0]);
  // La hoja guarda a todos con su sala.
  const filas = s.hojas.get('Jugadores').datos.slice(1).filter((f) => f[0]);
  assert.equal(filas.length, 6);
  assert.deepEqual(new Set(filas.map((f) => f[5])), new Set([a.sala, b.sala]));
  // Los títulos del podio solo cuentan lo de su mesa.
  b.mandar('podium');
  assert.deepEqual(b.host().podio.titulos, []);
  a.mandar('podium');
  assert.ok(a.host().podio.titulos.length);
  // Reacciones y reinicio tampoco cruzan.
  s.post({ sala: a.sala, action: 'react', playerId: a.ids[0], emoji: '😂' });
  assert.equal(a.host().reacciones.length, 1);
  assert.equal(b.host().reacciones.length, 0);
  a.mandar('reset');
  assert.equal(b.host().players.filter((p) => p.joined).length, 3);
});

test('un jugador de una mesa no puede actuar en otra', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto']);
  const b = mesa(s, ['Caro', 'Dani']);
  assert.equal(s.post({ sala: b.sala, role: 'player', action: 'join', playerId: a.ids[0] }).ok, false);
  assert.equal(b.ver(a.ids[0]).yo.existe, false);
});

test('código inexistente o mal escrito', () => {
  const s = crearServidor();
  ['ZZZZ22', 'AB', '../X22', '__proto__'].forEach((sala) => {
    assert.equal(s.get({ action: 'state', role: 'host', sala }).sinMesa, true, sala);
    assert.equal(s.post({ sala, role: 'player', action: 'register', nombre: 'Ana', avatar: '🦊' }).sinMesa, true, sala);
  });
  assert.equal(s.post({ sala: 'ZZZZ22', action: 'react', playerId: 'x', emoji: '😂' }).sinMesa, true);
  const a = mesa(s, ['Ana']);
  assert.ok(s.get({ action: 'players', sala: a.sala.toLowerCase() }).ok);
});

test('las páginas viejas sin código siguen en la partida única', () => {
  const s = crearServidor();
  const d = s.post({ role: 'player', action: 'register', nombre: 'Ana', avatar: '🦊' });
  assert.ok(d.ok, d.error);
  const a = mesa(s, ['Beto']);
  assert.equal(s.get({ action: 'state', role: 'host' }).players.length, 1);
  assert.equal(a.host().players[0].nombre, 'Beto');
  assert.ok(s.props.has('ST_N'));
});

test('la mesa sobrevive a la caché, caduca sin uso y no pasa del límite', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto']);
  s.caducarCache();
  assert.equal(a.host().players.length, 2);
  s.avanzar(11 * 3600000);
  mesa(s, []);
  assert.ok(a.ver(a.ids[0]).ok);
  s.avanzar(13 * 3600000); // el celular que miró hace un momento cuenta como uso
  const c = mesa(s, []);
  assert.equal(a.ver(a.ids[0]).sinMesa, true);
  assert.equal([...s.props.keys()].some((k) => k.startsWith(a.sala + '_')), false);
  for (let i = 0; i < 19; i++) assert.ok(s.post({ action: 'crear' }).ok, String(i));
  assert.equal(s.post({ action: 'crear' }).ok, false);
  // Una mesa vacía con la pantalla abierta no se borra; las demás vacías sí.
  s.avanzar(29 * 60000);
  c.host();
  s.avanzar(2 * 60000);
  assert.ok(s.post({ action: 'crear' }).ok);
  c.host();
});

test('una hoja de la versión anterior se actualiza sola', () => {
  const s = crearServidor();
  s.correr('setupSheet');
  ['MeConoces', 'AlOjo', 'PuroCuento'].forEach((n) => s.hojas.delete(n));
  s.hojas.get('Jugadores').datos[0].length = 5;
  s.hojas.get('Historial').datos[0].length = 4;
  s.props.delete('EXTRA');
  s.hojas.get('MasProbable').datos[1][1] = 'mi pregunta propia';
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  a.mandar('start', { game: 'ojo' });
  assert.equal(a.host().phase, 'ANSWERING');
  assert.equal(s.hojas.get('MasProbable').datos[1][1], 'mi pregunta propia');
  assert.equal(s.hojas.get('Jugadores').datos[0][5], 'sala');
});

test('¿Qué tanto me conoces?: gana quien adivina y suma quien es el tema', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  a.mandar('start', { game: 'conoces', rondas: 3 });
  const [x, y, z] = a.ids;
  assert.equal(a.host().r.sobre, x);
  assert.equal(JSON.stringify(a.host().r).includes('"votos"'), false);
  a.responder(x, 'B'); a.responder(y, 'B');
  assert.equal(a.responder(z, 'Z').r.miVoto, null);
  a.responder(z, 'C');
  assert.deepEqual(a.host().r.res.puntos, { [x]: 50, [y]: 100 });
  a.mandar('next');
  assert.equal(a.host().r.sobre, y);
  a.responder(x, 'A');
  a.mandar('advance'); // quien es el tema no contestó
  assert.deepEqual(a.host().r.res.puntos, {});
});

test('Al Ojo: el más cercano gana, el exacto gana más', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  a.mandar('start', { game: 'ojo', rondas: 2 });
  const [x, y, z] = a.ids;
  const preg = a.host().r.pregunta;
  assert.equal(a.host().r.correcta, undefined);
  assert.equal(a.ver(x).r.correcta, undefined);
  const bien = Number(s.hojas.get('AlOjo').datos.find((f) => f[1] === preg)[2]);
  ['12', -1, null, 1e13].forEach((v) => assert.equal(a.responder(x, v).ok, false));
  a.responder(x, bien); a.responder(y, bien + 10); a.responder(z, bien + 20);
  assert.deepEqual(a.host().r.res.puntos, { [x]: 250, [y]: 50 });
});

test('Puro Cuento: no revela la verdad, junta repetidas y reparte puntos', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  a.mandar('start', { game: 'cuento', rondas: 1 });
  const [x, y, z] = a.ids;
  const fila = s.hojas.get('PuroCuento').datos.find((f) => f[1] === a.host().r.pregunta);
  const verdad = fila[2][0].toUpperCase() + fila[2].slice(1);
  assert.match(a.responder(x, ` ${verdad.toUpperCase()}. `).error, /verdadera/);
  assert.equal(a.responder(x, '  ... ').ok, false);
  a.responder(x, '<b>una  piedra</b>.'); a.responder(y, 'una silla'); a.responder(z, 'Una silla.');
  const h = a.host();
  assert.equal(h.phase, 'VOTING');
  assert.equal(h.r.respuestas.length, 4);
  assert.equal(JSON.stringify(h).includes('"verdad'), false);
  assert.equal(JSON.stringify(a.ver(x)).includes('"verdad'), false);
  const i = (t) => h.r.respuestas.indexOf(t);
  assert.equal(a.responder(y, i('Una silla')).r.miVoto, null); // no puede votar la suya
  a.responder(x, i('Una silla')); a.responder(y, i(verdad)); a.responder(z, i('<b>una piedra</b>'));
  assert.deepEqual(a.host().r.res.puntos, { [y]: 150, [z]: 50, [x]: 50 });
});

test('una persona sola termina un mix completo con bots, en dos mesas a la vez', () => {
  const s = crearServidor();
  const mesas = [mesa(s, ['Ana']), mesa(s, ['Beto'])];
  mesas.forEach((m) => m.mandar('mix', { rondas: 2 }));
  const vistos = new Set();
  for (let n = 0; n < 9000 && mesas.some((m) => m.host().phase !== 'PODIUM'); n++) {
    s.avanzar(1500);
    mesas.forEach((m) => {
      const h = m.host();
      if (h.game) vistos.add(h.game);
      if (h.phase === 'ROLES' && h.r.respondieron.length >= 3) m.mandar('advance');
      if (h.phase === 'VOTING' && h.r.respondieron.length >= 3) m.mandar('advance');
      if (h.phase === 'PICKING' && h.r.respondieron.length >= 3) m.responder(m.ids[0], 0);
    });
  }
  mesas.forEach((m) => assert.equal(m.host().phase, 'PODIUM'));
  assert.deepEqual([...vistos].sort(), ['adivinanza', 'basta', 'conoces', 'cuento', 'emojis', 'impostor', 'locas', 'mas', 'ojo', 'prefieres', 'trivia']);
});

test('el contenido nuevo está bien formado', () => {
  const s = crearServidor();
  s.correr('setupSheet');
  const filas = (n) => s.hojas.get(n).datos.slice(1);
  filas('MeConoces').forEach((f) => { assert.ok(f.length >= 7, f[1]); assert.equal(new Set(f.slice(2, 6)).size, 4, f[1]); });
  filas('AlOjo').forEach((f) => { assert.ok(f.length >= 5, f[1]); assert.ok(/^\d+$/.test(f[2]) && f[3], f[1]); });
  filas('PuroCuento').forEach((f) => {
    assert.match(f[1], /____/);
    const todas = [f[2]].concat(f[3].split('|'));
    assert.ok(todas.length >= 5 && new Set(todas).size === todas.length, f[1]);
    todas.forEach((t) => assert.ok(t.length <= 60, t));
  });
});

test('Emojis y Adivinanzas: intentos, tolerancia, ayudas, rendirse y orden de llegada', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  const [x, y, z] = a.ids;
  [['emojis', 'Emojis'], ['adivinanza', 'Adivinanzas']].forEach(([game, hoja]) => {
    a.mandar('start', { game, rondas: 1 });
    const h = a.host();
    const resp = s.hojas.get(hoja).datos.find((f) => f[1] === h.r.pregunta)[2];
    [h, a.ver(x)].forEach((v) => assert.equal(JSON.stringify(v).includes(resp), false));
    assert.match(a.responder(x, 'zzzzzz').error, /No es esa/);
    assert.equal(a.responder(x, '').ok, false);
    assert.equal(h.r.ayuda, null);
    s.avanzar(h.r.total * 0.5);
    assert.match(a.ver(x).r.ayuda, /^[^\p{L}]*$/u);
    s.avanzar(h.r.total * 0.2);
    assert.match(a.ver(x).r.ayuda, /\p{L}/u);
    assert.equal(a.responder(y, ` ${resp.toUpperCase()} `).r.miVoto, true);
    s.avanzar(50);
    a.responder(x, resp);
    a.responder(z, false);
    const res = a.host().r.res;
    assert.deepEqual(res.puntos, { [y]: 150, [x]: 125 });
    assert.equal(res.respuesta, resp);
    a.mandar('menu');
  });
});

test('la comparación de respuestas perdona tildes, artículos y dedazos, no respuestas distintas', () => {
  const vm = require('vm'); const fs = require('fs'); const path = require('path');
  const c = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8'), c);
  const ok = (v, ...acepta) => c.aciertaTexto_(v, acepta);
  assert.ok(ok('es la luna', 'La luna'));
  assert.ok(ok('PLATANO', 'El plátano'));
  assert.ok(ok('murcielgo', 'El murciélago'));
  assert.ok(ok('la i', 'La letra i', 'La i'));
  assert.ok(ok('spider-man', 'Spiderman'));
  assert.equal(ok('pan', 'El pin'), false);
  assert.equal(ok('el', 'La i'), false);
  assert.equal(ok('sombra', 'La nube'), false);
});

test('El Impostor a distancia: pista escrita sin delatar la palabra', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  a.mandar('start', { game: 'impostor' });
  const vistas = a.ids.map((id) => a.ver(id));
  const imp = vistas.find((v) => v.r.esImpostor).yo.id;
  const [ino, otro] = a.ids.filter((id) => id !== imp);
  assert.equal(a.ver(ino).r.empieza, a.host().r.orden[0]);
  const palabra = a.ver(ino).r.palabra;
  const pista = (id, texto) => { const h = a.host(); return s.post({ sala: a.sala, role: 'player', action: 'pista', playerId: id, rid: h.rid, phase: h.phase, texto }); };
  assert.match(pista(ino, `es ${palabra}`).error, /No puedes/);
  assert.ok(pista(imp, palabra).ok);
  assert.ok(pista(ino, 'algo parecido').ok);
  assert.equal(a.ver(otro).r.pistas[ino], 'Algo parecido');
  assert.equal(JSON.stringify(a.ver(imp)).includes('"impostor":"'), false);
});

test('el mix respeta los juegos elegidos y los celulares saben si hay pantalla', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto']);
  assert.equal(a.ver(a.ids[0]).pantalla, false);
  assert.match(a.mandar('mix', { rondas: 1, juegos: ['ojo'] }).error, /al menos 2/);
  a.mandar('mix', { rondas: 2, juegos: ['ojo', 'trivia', 'inventado'] });
  assert.equal(a.host().plan.total, 4);
  assert.equal(a.ver(a.ids[0]).pantalla, true);
  s.avanzar(30000);
  assert.equal(a.ver(a.ids[0]).pantalla, false);
});

const PESTANAS = { mas: 'MasProbable', conoces: 'MeConoces', trivia: 'Trivia', prefieres: 'QuePrefieres' };
const quitarPaquetes = (h) => { const c = h.datos[0].indexOf('paquete'); h.datos.splice(0, h.datos.length, ...h.datos.filter((f, i) => !i || !f[c]).map((f) => f.slice(0, c))); };

test('los paquetes están completos, bien formados y sin repetidos', () => {
  const s = crearServidor();
  s.correr('setupSheet');
  const filas = (n) => { const [cab, ...d] = s.hojas.get(n).datos; return d.map((f) => { assert.ok(f.length >= cab.length - 1, `${n}: ${f}`); return Object.fromEntries(cab.map((c, i) => [c, f[i]])); }); };
  const paquetes = ['amigos', 'familia', 'niños', 'trabajo', 'pareja', 'fiestas'];
  ['MasProbable', 'MeConoces', 'Impostor', 'Mimica', 'RespuestasLocas_Preguntas', 'QuePrefieres', 'PalabraProhibida', 'Basta'].forEach((n) => {
    const f = filas(n);
    paquetes.forEach((p) => assert.ok(f.filter((x) => x.paquete === p).length >= 5, `${n} ${p}`));
    const clave = { Impostor: 'palabra', Mimica: 'palabra', PalabraProhibida: 'palabra', QuePrefieres: 'opcion_a', Basta: 'categoria' }[n] || 'pregunta';
    paquetes.forEach((p) => { const v = f.filter((x) => x.paquete === p).map((x) => x[clave]); assert.equal(new Set(v).size, v.length, `${n} ${p}: ${v.filter((x, i) => v.indexOf(x) !== i)}`); });
    assert.equal(new Set(f.map((x) => x.id)).size, f.length, n);
  });
  filas('Trivia').forEach((f) => { assert.match(f.correcta, /^[ABCD]$/); assert.equal(new Set([f.opcion_a, f.opcion_b, f.opcion_c, f.opcion_d]).size, 4, f.pregunta); });
  filas('MeConoces').forEach((f) => assert.ok(f.opcion_d, f.pregunta));
  filas('Impostor').forEach((f) => assert.equal(f.asociaciones.split(',').length, 5, f.palabra));
  filas('QuePrefieres').forEach((f) => assert.ok(f.opcion_a && f.opcion_b && f.opcion_a !== f.opcion_b, f.opcion_a));
  filas('PalabraProhibida').forEach((f) => { const no = f.prohibidas.split(','); assert.equal(new Set(no).size, 4, f.palabra); assert.equal(no.includes(f.palabra.toLowerCase()), false, f.palabra); });
  filas('RespuestasLocas_Preguntas').forEach((f) => { assert.match(f.pregunta, /____/); assert.ok(['cosa', 'hacer', 'dicho'].includes(f.tipo)); });
  filas('AlOjo').forEach((f) => assert.ok(/^\d+$/.test(f.respuesta) && f.unidad, f.pregunta));
});

test('los paquetes se agregan una sola vez a una hoja en uso, sin tocar lo propio', () => {
  const s = crearServidor();
  s.correr('setupSheet');
  [...s.hojas].forEach(([n, h]) => { if (h.datos[0].includes('paquete')) quitarPaquetes(h); });
  ['QuePrefieres', 'PalabraProhibida', 'Basta'].forEach((n) => s.hojas.delete(n));
  s.props.set('EXTRA', '1'); s.props.delete('PAQUETES');
  const mas = s.hojas.get('MasProbable').datos;
  mas[1][1] = 'mi pregunta'; mas[2][2] = true;
  const antes = mas.length;
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  assert.equal(mas[1][1], 'mi pregunta'); assert.equal(mas[2][2], true);
  assert.equal(mas.length, antes + 14 * 6);
  assert.ok(s.hojas.get('Basta'));
  const total = mas.length;
  s.props.delete('PAQUETES');
  a.mandar('start', { game: 'mas' });
  assert.equal(mas.length, total);
});

test('cada mesa usa su paquete; sin paquete no salen preguntas de paquetes', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  const b = mesa(s, ['Dani', 'Eva', 'Fer']);
  a.mandar('paquete', { valor: 'ninos' });
  a.mandar('paquete', { valor: 'inventado' });
  assert.equal(a.host().paquete, 'ninos'); assert.equal(a.ver(a.ids[0]).paquete, 'ninos');
  const de = (n, texto) => { const [cab, ...d] = s.hojas.get(n).datos; return d.find((f) => f.includes(texto))[cab.indexOf('paquete')]; };
  Object.entries(PESTANAS).forEach(([game, n]) => {
    for (let i = 0; i < 16; i++) {
      [[a, 'niños'], [b, undefined]].forEach(([m, p]) => {
        m.mandar('start', { game });
        const r = m.host().r;
        assert.equal(de(n, game === 'prefieres' ? r.opciones.A : r.pregunta), p, game);
        m.mandar('menu');
      });
    }
  });
  a.mandar('start', { game: 'emojis' }); // sin filas de niños: usa las generales
  assert.equal(a.host().phase, 'ANSWERING');
});

test('¿Qué prefieres?: gana la mayoría y el empate reparte la mitad', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro', 'Dani']);
  const [x, y, z, w] = a.ids;
  a.mandar('start', { game: 'prefieres', rondas: 2 });
  assert.equal(a.responder(x, 'C').r.miVoto, null);
  a.responder(x, 'A'); a.responder(y, 'A'); a.responder(z, 'A');
  assert.equal(JSON.stringify(a.host().r).includes('votos'), false);
  a.responder(w, 'B');
  assert.deepEqual(a.host().r.res.puntos, { [x]: 100, [y]: 100, [z]: 100 });
  a.mandar('next');
  a.responder(x, 'A'); a.responder(y, 'A'); a.responder(z, 'B'); a.responder(w, 'B');
  assert.deepEqual(a.host().r.res.puntos, { [x]: 50, [y]: 50, [z]: 50, [w]: 50 });
});

const accion = (s, m, id, action, extra) => { const h = m.host(); return s.post(Object.assign({ sala: m.sala, role: 'player', action, playerId: id, rid: h.rid, phase: h.phase }, extra)); };

test('Palabra Prohibida: solo la ven quien describe y quien vigila; las faltas restan', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro', 'Dani']);
  const [x, y, z] = a.ids;
  a.mandar('start', { game: 'prohibida', rondas: 1 });
  accion(s, a, x, 'ready');
  const v = a.ver(x).r;
  assert.equal(v.palabras[0].no.length, 4);
  assert.deepEqual(a.host().r.jueces, [y]);
  assert.deepEqual(a.ver(y).r.palabras[0], v.palabras[0]);
  [a.host(), a.ver(z)].forEach((q) => assert.equal(JSON.stringify(q).includes('"palabras"'), false));
  accion(s, a, x, 'word', { idx: 0, ok: true });
  accion(s, a, x, 'word', { idx: 1, ok: true });
  accion(s, a, z, 'word', { idx: 2, falta: true });   // no vigila: no cuenta
  assert.equal(a.host().r.aciertos, 2);
  accion(s, a, y, 'word', { idx: 1, falta: true });   // anula la que acaba de pasar
  accion(s, a, y, 'word', { idx: 1, falta: true });   // repetida: no cuenta dos veces
  assert.equal(a.host().r.aciertos, 1);
  accion(s, a, x, 'word', { idx: 2, ok: true });
  accion(s, a, x, 'word', { idx: 3, ok: false });
  a.mandar('advance');
  const res = a.host().r.res;
  assert.deepEqual(res.puntos, { [x]: 150 });
  assert.equal(res.palabras.length, 2); assert.equal(res.faltas, 1);
});

test('Basta: letra, repetidas, tachones, grito y hojas que llegan al final', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  const [x, y, z] = a.ids;
  a.mandar('start', { game: 'basta', rondas: 1 });
  const { letra: l, cats } = a.host().r;
  assert.equal(cats.length, 5); assert.equal(new Set(cats).size, 5);
  const hoja = (...v) => cats.map((_, i) => (v[i] ? l + v[i] : ''));
  assert.match(accion(s, a, x, 'answer', { value: hoja('aa', 'bb'), basta: true }).error, /falta/);
  assert.ok(accion(s, a, x, 'answer', { value: hoja('aa', 'bb', 'cc', 'dd', 'ee'), basta: true }).ok);
  let h = a.host();
  assert.equal(h.r.basta, x); assert.ok(h.r.endsAt - h.now <= 10000);
  assert.equal(JSON.stringify(h).includes(`${l}aa`), false);
  s.avanzar(12000); // ya sonó el tiempo: los celulares mandan lo escrito
  accion(s, a, y, 'answer', { value: [`La ${l}ÁA.`, 'x mal', `${l}zz`, 5, null] });
  accion(s, a, z, 'answer', { value: 'no es una hoja' });
  h = a.host();
  assert.equal(h.phase, 'REVIEW');
  assert.equal(h.r.tablero[1].celdas.find((c) => c.id === y).mala, true);
  accion(s, a, y, 'answer', { value: [`4:${x}`, `0:${y}`, '9:nadie', '__proto__'] });
  accion(s, a, z, 'answer', { value: [`4:${x}`, `2:${y}`] });
  accion(s, a, x, 'answer', { value: [] });
  h = a.host();
  assert.equal(h.phase, 'REVEAL');
  // x: 25 repetida + 50 + 50 + 50 + tachada; y: 25 + mala + 50 (uno de dos en contra no la anula)
  assert.deepEqual(h.r.res.puntos, { [x]: 175, [y]: 75 });
  const largo = [...s.props].filter(([k]) => k.startsWith(a.sala + '_ST_')).length;
  assert.ok(largo < 8);
});

test('Basta: forzar el avance primero da tiempo a mandar las hojas', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  a.mandar('start', { game: 'basta' });
  a.mandar('advance');
  assert.equal(a.host().phase, 'WRITING');
  a.mandar('advance');
  assert.equal(a.host().phase, 'REVEAL'); // nadie escribió nada
  assert.deepEqual(a.host().r.res.puntos, {});
});

test('equipos: reparto parejo, turnos alternados, promedio y cambios', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro', 'Dani', 'Eva']);
  a.mandar('equipos', { n: 2 });
  const de = () => a.host().equipos.de;
  const grupo = (t) => a.ids.filter((id) => de()[id] === t);
  assert.deepEqual([grupo(0).length, grupo(1).length].sort(), [2, 3]);
  assert.match(a.mandar('nombreEquipo', { i: 1, texto: 'fuego' }).error, /Ya hay/);
  a.mandar('nombreEquipo', { i: 0, texto: 'Los Pérez' });
  assert.equal(a.host().equipos.lista[0].nombre, 'Los Pérez');
  const [g0, g1] = [grupo(0), grupo(1)];
  a.mandar('start', { game: 'mas', rondas: 1 });
  const quien = g0[0];
  a.ids.forEach((id) => a.responder(id, g0.includes(id) ? quien : id)); // solo el equipo 0 coincide
  const res = a.host().r.res;
  assert.equal(res.equipos[0], 100); assert.equal(res.equipos[1], 0);
  assert.equal(a.host().equipos.lista[0].puntos, 100);
  assert.equal(accion(s, a, g0[0], 'equipo', { valor: 1 }).equipos.de[g0[0]], 0); // a media partida no
  a.mandar('menu');
  // En Palabra Prohibida adivina el equipo propio y vigila el contrario; los equipos se turnan.
  a.mandar('start', { game: 'prohibida', rondas: 4 });
  const turnos = [];
  for (let i = 0; i < 4; i++) {
    const r = a.host().r;
    const t = de()[r.actor];
    turnos.push(r.actor);
    assert.ok(r.adivinan.every((id) => de()[id] === t) && !r.adivinan.includes(r.actor));
    assert.deepEqual(r.jueces, t ? g0 : g1);
    accion(s, a, r.actor, 'ready');
    accion(s, a, r.actor, 'word', { idx: 0, ok: true });
    a.mandar('advance');
    assert.equal(a.host().r.res.equipos[t], 50);
    a.mandar('next');
  }
  assert.notEqual(de()[turnos[0]], de()[turnos[1]]); assert.equal(de()[turnos[0]], de()[turnos[2]]);
  assert.equal(new Set(turnos).size, 4);
  a.mandar('menu');
  accion(s, a, g0[0], 'equipo', { valor: 1 });
  assert.equal(de()[g0[0]], 1);
  a.mandar('moverEquipo', { target: g0[0] });
  assert.equal(de()[g0[0]], 0);
  const f = s.post({ sala: a.sala, role: 'player', action: 'register', nombre: 'Fer', avatar: '🐵' });
  assert.equal(de()[f.yo.id], g0.length < g1.length ? 0 : 1);
  a.mandar('podium');
  assert.ok(a.host().equipos.lista[0].puntos >= 100);
  a.mandar('menu'); a.mandar('equipos', { n: 0 });
  assert.equal(a.host().equipos, null);
});

test('mix con equipos y todos los juegos: la última ronda no es de actuar', () => {
  const s = crearServidor();
  const a = mesa(s, ['Ana', 'Beto', 'Caro']);
  a.mandar('equipos', { n: 3 });
  for (let i = 0; i < 25; i++) {
    a.mandar('mix', { rondas: 2 });
    const cola = JSON.parse([...s.props].filter(([k]) => /_ST_\d+$/.test(k) && k.startsWith(a.sala)).sort((p, q) => p[0].split('_')[2] - q[0].split('_')[2]).slice(0, Number(s.props.get(a.sala + '_ST_N'))).map((x) => x[1]).join('')).plan.cola;
    assert.equal(cola.length, 26);
    assert.equal(['mimica', 'prohibida'].includes(cola[25]), false);
    cola.forEach((j, n) => assert.notEqual(j, cola[n + 1]));
    a.mandar('menu');
  }
});
