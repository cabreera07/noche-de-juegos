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
  mesas.forEach((m) => m.mandar('mix', { rondas: 3 }));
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
  assert.deepEqual([...vistos].sort(), ['adivinanza', 'conoces', 'cuento', 'emojis', 'impostor', 'locas', 'mas', 'ojo', 'trivia']);
});

test('el contenido nuevo está bien formado', () => {
  const s = crearServidor();
  s.correr('setupSheet');
  const filas = (n) => s.hojas.get(n).datos.slice(1);
  filas('MeConoces').forEach((f) => { assert.equal(f.length, 7, f[1]); assert.equal(new Set(f.slice(2, 6)).size, 4, f[1]); });
  filas('AlOjo').forEach((f) => { assert.equal(f.length, 5, f[1]); assert.ok(/^\d+$/.test(f[2]) && f[3], f[1]); });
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
