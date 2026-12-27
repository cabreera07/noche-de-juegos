// Copia local del juego para probar sin tocar lo publicado:  node pruebas/servidor.js
// Los puntos y las partidas viven en memoria y se borran al cerrar.
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { crearServidor } = require('./gas');

const RAIZ = path.join(__dirname, '..');
const PUERTO = Number(process.env.PORT) || 8123;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg' };
const PUBLICO = /^\/(index\.html|(js|css|audio)\/[\w./-]+)$/;
const juego = crearServidor();

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  const enviar = (codigo, tipo, cuerpo) => { res.writeHead(codigo, { 'Content-Type': `${tipo}; charset=utf-8`, 'Cache-Control': 'no-store' }); res.end(cuerpo); };
  const responder = (fn) => {
    try { enviar(200, 'application/json', JSON.stringify(fn())); }
    catch (e) { console.error(e); enviar(500, 'text/plain', 'Error'); }
  };
  if (url.pathname === '/api') {
    if (req.method !== 'POST') { responder(() => juego.get(Object.fromEntries(url.searchParams))); return; }
    let cuerpo = '';
    req.setEncoding('utf8');
    req.on('data', (d) => { cuerpo += d; if (cuerpo.length > 1e5) req.destroy(); });
    req.on('end', () => responder(() => juego.post(JSON.parse(cuerpo))));
    return;
  }
  const ruta = url.pathname === '/' ? '/index.html' : url.pathname;
  const archivo = path.join(RAIZ, ruta);
  if (!PUBLICO.test(ruta) || !archivo.startsWith(RAIZ + path.sep) || !fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) { enviar(404, 'text/plain', 'No existe'); return; }
  let datos = fs.readFileSync(archivo);
  if (ruta === '/js/config.js') datos = String(datos).replace(/API_URL: '[^']*'/, "API_URL: location.origin + '/api'");
  enviar(200, TIPOS[path.extname(archivo)] || 'application/octet-stream', datos);
}).listen(PUERTO, () => {
  console.log(`En esta computadora: http://localhost:${PUERTO}`);
  Object.values(os.networkInterfaces()).flat().filter((r) => r.family === 'IPv4' && !r.internal)
    .forEach((r) => console.log(`En el mismo wifi:     http://${r.address}:${PUERTO}`));
});
