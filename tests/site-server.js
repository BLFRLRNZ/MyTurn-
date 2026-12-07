// Un piccolo server per le prove che hanno bisogno di una rete "vera": serve una o più copie del progetto allo stesso
// indirizzo (come GitHub Pages quando si pubblica una versione nuova) e può fingere una rete che cade, che non risponde
// o che consegna un file rovinato. Lo usa tests/offline-update.js.
//
//   const srv = await require('./site-server.js').start({ a: cartellaA, b: cartellaB });   // , 8765 per una porta precisa
//   srv.base                       'http://127.0.0.1:PORTA/'
//   srv.set({ root: 'b' })         da adesso serve la cartella b
//   srv.set({ mode: 'drop' })      'ok' | 'drop' (connessione rifiutata: senza rete) | 'hang' (non risponde: poco segnale)
//   srv.set({ fail: /app\.js$/ })  solo quei file non arrivano;  { tamper: /app\.js$/ } arrivano cambiati;  null per togliere
//   srv.log                        le richieste servite [{ p, status }];  srv.clear() le azzera
//   await srv.stop()
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.gz': 'application/gzip' };
function start(roots, port = 0) {
  const st = { root: Object.keys(roots)[0], mode: 'ok', fail: null, tamper: null, delay: 0 }, log = [], socks = new Set();
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const go = () => {
      if (st.mode === 'hang') return;                                   // la connessione resta aperta e non arriva niente
      if (st.mode === 'drop' || (st.fail && st.fail.test(u.pathname))) { log.push({ p: u.pathname, status: 'drop' }); return req.socket.destroy(); }
      let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
      const base = path.resolve(roots[st.root]), f = path.join(base, p);
      if (!f.startsWith(base)) { res.writeHead(403); return res.end(); }
      fs.readFile(f, (err, buf) => {
        if (err) { res.writeHead(404); log.push({ p: u.pathname, status: 404 }); return res.end('not found'); }
        if (st.tamper && st.tamper.test(u.pathname)) buf = Buffer.concat([buf, Buffer.from('\n/* file cambiato lungo la strada */\n')]);
        const etag = '"' + crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16) + '"';
        const type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream';
        const h = { 'content-type': type, etag, 'cache-control': 'max-age=600', vary: 'Accept-Encoding' }; // come GitHub Pages
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, h); log.push({ p: u.pathname, status: 304 }); return res.end(); }
        const gz = /gzip/.test(req.headers['accept-encoding'] || '') && /^(text|application\/(javascript|json|manifest)|image\/svg)/.test(type);
        const out = gz ? zlib.gzipSync(buf) : buf; if (gz) h['content-encoding'] = 'gzip';
        h['content-length'] = out.length; res.writeHead(200, h); log.push({ p: u.pathname, status: 200 }); res.end(out);
      });
    };
    st.delay ? setTimeout(go, st.delay) : go();
  });
  server.on('connection', s => { socks.add(s); s.on('close', () => socks.delete(s)); });
  return new Promise((ok, ko) => server.once('error', ko).listen(port, '127.0.0.1', () => ok({
    base: 'http://127.0.0.1:' + server.address().port + '/', log,
    set(o) { Object.assign(st, o); }, clear() { log.length = 0; },
    asked(re) { return log.filter(x => re.test(x.p)); },
    stop() { socks.forEach(s => s.destroy()); return new Promise(r => server.close(r)); }
  })));
}
// Una copia del progetto in una cartella temporanea, con solo i file del sito (vendor/ è un collegamento).
// change(dir) può modificarla; poi tools/release.js la porta alla versione chiesta e ricalcola le impronte.
function copySite(src, version, change) {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'myturn-site-'));
  const parts = JSON.parse(fs.readFileSync(path.join(src, 'tools/parts.json'), 'utf8'));
  for (const f of ['index.html', 'app.js', 'countries.js', ...parts, 'team.js', 'sw.js', 'version.json', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'])
    fs.copyFileSync(path.join(src, f), path.join(dir, f));
  for (const d of ['lang', 'fonts']) fs.cpSync(path.join(src, d), path.join(dir, d), { recursive: true });
  fs.mkdirSync(path.join(dir, 'tools')); fs.copyFileSync(path.join(src, 'tools/parts.json'), path.join(dir, 'tools/parts.json'));
  fs.symlinkSync(path.join(src, 'vendor'), path.join(dir, 'vendor'), 'dir');
  if (change) change(dir);
  const r = require('child_process').spawnSync(process.execPath, [path.join(src, 'tools/release.js'), ...(version ? [version] : []), '--root', dir], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('tools/release.js non è riuscito sulla copia: ' + r.stdout + r.stderr);
  return dir;
}
module.exports = { start, copySite };
