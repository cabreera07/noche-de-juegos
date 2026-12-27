// Google Apps Script simulado en memoria: ejecuta el Code.gs real sin tocar la hoja ni la partida publicada.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

function crearHoja() {
  const datos = [];
  const celda = (f, c) => (datos[f] && datos[f][c] !== undefined ? datos[f][c] : '');
  const ultimaFila = () => { for (let i = datos.length; i > 0; i--) if (datos[i - 1] && datos[i - 1].some((x) => x !== '' && x !== undefined)) return i; return 0; };
  const ultimaCol = () => Math.max(0, ...datos.map((f) => (f ? f.length : 0)));
  const rango = (f, c, nf = 1, nc = 1) => {
    if (f < 1 || c < 1 || nf < 1 || nc < 1) throw new Error(`Rango no válido: ${f},${c},${nf},${nc}`);
    const poner = (fn) => { for (let i = 0; i < nf; i++) for (let j = 0; j < nc; j++) { (datos[f - 1 + i] = datos[f - 1 + i] || [])[c - 1 + j] = fn(i, j); } return r; };
    const r = {
      getValues: () => Array.from({ length: nf }, (_, i) => Array.from({ length: nc }, (_, j) => celda(f - 1 + i, c - 1 + j))),
      getValue: () => celda(f - 1, c - 1),
      setValue: (v) => poner(() => v),
      setValues(v) {
        if (v.length !== nf || v.some((x) => x.length !== nc)) throw new Error('setValues: el tamaño no coincide con el rango');
        return poner((i, j) => v[i][j]);
      },
      clearContent: () => poner(() => '')
    };
    ['clearDataValidations', 'setFontWeight', 'setFontColor', 'setBackground', 'setNumberFormat', 'insertCheckboxes'].forEach((n) => { r[n] = () => r; });
    return r;
  };
  return {
    datos, getRange: rango, getLastRow: ultimaFila, getLastColumn: ultimaCol,
    getDataRange: () => rango(1, 1, Math.max(1, ultimaFila()), Math.max(1, ultimaCol())),
    appendRow(f) { datos[ultimaFila()] = f.slice(); },
    clear() { datos.length = 0; }, setFrozenRows() {}, setColumnWidth() {}, getMaxRows: () => 1000, insertRowsAfter() {}
  };
}

/** Devuelve { get, post, hojas, props, cache, avanzar, caducarCache }. */
function crearServidor() {
  const props = new Map();
  const cache = new Map();
  const hojas = new Map();
  let desfase = 0;
  const ahora = () => Date.now() + desfase;
  class Fecha extends Date {
    constructor(...a) { if (a.length) super(...a); else super(ahora()); }
    static now() { return ahora(); }
  }
  const leer = (k) => { const x = cache.get(k); return x && x.hasta > ahora() ? x.v : null; };
  const almacen = {
    getProperties: () => Object.fromEntries(props),
    getProperty: (k) => (props.has(k) ? props.get(k) : null),
    setProperty(k, v) {
      if (Buffer.byteLength(String(v)) > 9216) throw new Error(`Propiedad demasiado grande: ${k}`);
      props.set(k, String(v));
    },
    setProperties(o) { Object.keys(o).forEach((k) => almacen.setProperty(k, o[k])); },
    deleteProperty: (k) => props.delete(k)
  };
  const libro = {
    getSheetByName: (n) => hojas.get(n) || null,
    insertSheet(n) { const h = crearHoja(); hojas.set(n, h); return h; },
    getNumSheets: () => hojas.size
  };
  let tomado = false;
  const g = {
    Date: Fecha, console,
    PropertiesService: { getScriptProperties: () => almacen },
    CacheService: { getScriptCache: () => ({
      get: leer,
      getAll: (ks) => Object.fromEntries(ks.map((k) => [k, leer(k)]).filter((x) => x[1] !== null)),
      put(k, v, seg = 600) {
        if (Buffer.byteLength(String(v)) > 102400) throw new Error('Valor de caché demasiado grande');
        cache.set(k, { v: String(v), hasta: ahora() + seg * 1000 });
      },
      removeAll: (ks) => ks.forEach((k) => cache.delete(k))
    }) },
    LockService: { getScriptLock: () => ({
      tryLock() { if (tomado) throw new Error('Candado tomado dos veces en la misma ejecución'); tomado = true; return true; },
      releaseLock() { tomado = false; }
    }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => libro, flush() {} },
    Utilities: { getUuid: () => crypto.randomUUID() },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => t }) }
  };
  const dir = path.join(__dirname, '..', 'apps-script');
  const guiones = ['Code.gs', 'Contenido.gs', 'Paquetes.gs'].map((f) => new vm.Script(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f }));
  // Como en Apps Script, cada petición empieza con las variables globales limpias.
  const ejecutar = (nombre, evento) => {
    const c = vm.createContext(Object.assign({}, g));
    guiones.forEach((s) => s.runInContext(c));
    c.__e = evento;
    return vm.runInContext(`${nombre}(__e)`, c);
  };
  return {
    get: (parameter) => JSON.parse(ejecutar('doGet', { parameter })),
    post: (cuerpo) => JSON.parse(ejecutar('doPost', { postData: { contents: JSON.stringify(cuerpo) } })),
    correr: (nombre) => ejecutar(nombre),
    hojas, props, cache, avanzar(ms) { desfase += ms; }, caducarCache() { cache.clear(); }
  };
}

module.exports = { crearServidor };
