// Prepara un rilascio e controlla che sia coerente.
//
//   node tools/release.js            ricalcola le impronte dei file in sw.js
//   node tools/release.js 2.18.0     in più porta la versione a 2.18.0 in app.js, index.html e version.json (con la data di oggi)
//   node tools/release.js --check    non scrive niente: dice cosa non torna ed esce con 1 (per le prove)
//   node tools/release.js --live URL confronta i file pubblicati a quell'indirizzo con le impronte del loro sw.js
//                                    (per esempio https://blfrlrnz.github.io/MyTurn-/): da lanciare dopo aver pubblicato
//   … --root CARTELLA                lavora su un'altra copia del progetto (lo usano le prove)
//
// Perché serve: il service worker (sw.js) apre l'app dalla copia sul dispositivo e scarica una versione nuova solo
// se sw.js cambia. In sw.js c'è l'impronta di ogni file dell'app: così basta cambiare un file e rilanciare questo
// strumento perché l'aggiornamento arrivi a tutti, e chi scarica controlla di aver ricevuto proprio quei file.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const NEWV = args.find(a => /^\d+\.\d+\.\d+$/.test(a));
const ri = args.indexOf('--root');
const ROOT = ri >= 0 ? path.resolve(args[ri + 1]) : path.join(__dirname, '..');
const P = f => path.join(ROOT, f);
const read = f => fs.readFileSync(P(f), 'utf8');
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
const problems = [], done = [];
const li = args.indexOf('--live');
if (li >= 0) { live(args[li + 1]).then(n => process.exit(n ? 1 : 0), e => { console.error('Non riesco a leggere il sito: ' + (e.cause || e)); process.exit(1); }); return; }
// I file online sono quelli che il service worker online si aspetta? Se uno è diverso, chi ha già l'app non riesce ad aggiornarsi.
async function live(url) {
  if (!/^https?:\/\/.+\/$/.test(url || '')) throw new Error('serve un indirizzo che finisce con /');
  const get = async f => { const r = await fetch(url + f + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error(f + ': ' + r.status); return Buffer.from(await r.arrayBuffer()); };
  const sw = (await get('sw.js')).toString('utf8');
  const v = (/const VERSION = "([^"]+)"/.exec(sw) || [])[1], tab = /const FILES = (\{[\s\S]*?\});/.exec(sw);
  if (!v || !tab) throw new Error('sw.js online non ha il blocco delle impronte');
  const files = JSON.parse(tab[1]); let bad = 0;
  await Promise.all(Object.keys(files).map(async f => { let h = '?'; try { h = sha(await get(f)); } catch (e) { h = String(e.message); } if (h !== files[f]) { bad++; console.log('DIVERSO  ' + f + '  (atteso ' + files[f] + ', online ' + h + ')'); } }));
  const vj = JSON.parse((await get('version.json')).toString('utf8'));
  if (vj.version !== v) { bad++; console.log('DIVERSO  version.json dice ' + vj.version + ', sw.js dice ' + v); }
  console.log(bad ? bad + ' file online non corrispondono: riprova tra qualche minuto (la pubblicazione può non essere finita), poi controlla' : 'online tutto a posto: versione ' + v + ', ' + Object.keys(files).length + ' file');
  return bad;
}
const write = (f, text, what) => { if (read(f) === text) return; if (CHECK) problems.push(f + ': ' + what); else { fs.writeFileSync(P(f), text); done.push(f + ': ' + what); } };

// ---------- 1. numero di versione ----------
let app = read('app.js'), html = read('index.html'), ver = JSON.parse(read('version.json'));
const cur = (/const APP_VERSION="([^"]+)"/.exec(app) || [])[1];
if (!cur) { console.error('Non trovo APP_VERSION in app.js'); process.exit(1); }
const V = NEWV || cur;
if (NEWV && !CHECK) {
  write('app.js', app.replace(/const APP_VERSION="[^"]+"/, 'const APP_VERSION="' + V + '"'), 'versione ' + V);
  write('index.html', html.replace(/((?:app|countries)\.js)\?v=[\d.]+/g, '$1?v=' + V), 'versione ' + V);
  if (ver.version !== V) { ver.version = V; ver.date = new Date().toLocaleDateString('sv'); write('version.json', JSON.stringify(ver, null, 2) + '\n', 'versione ' + V + ' e data di oggi (le novità vanno scritte a mano)'); }
  app = read('app.js'); html = read('index.html'); ver = JSON.parse(read('version.json'));
}
for (const f of ['app.js', 'countries.js']) {
  const inHtml = (new RegExp(f.replace('.', '\\.') + '\\?v=([\\d.]+)').exec(html) || [])[1];
  if (inHtml !== V) problems.push('index.html carica ' + f + '?v=' + inHtml + ' ma la versione è ' + V);
}
if (ver.version !== V) problems.push('version.json dice ' + ver.version + ' ma la versione è ' + V);
// le novità: sei lingue, e corte abbastanza da stare intere nella barra dell'aggiornamento (che taglia a 160 caratteri)
for (const l of ['it', 'en', 'fr', 'de', 'es', 'pt']) {
  const n = ver.notes && ver.notes[l];
  if (!n) problems.push('version.json: mancano le novità in ' + l);
  else if (n.length > 160) problems.push('version.json: le novità in ' + l + ' sono lunghe ' + n.length + ' caratteri (al massimo 160)');
}

// ---------- 2. impronta degli script scritti nella pagina ----------
// La pagina dichiara cosa può caricare (Content-Security-Policy): gli script scritti dentro index.html partono solo se la
// loro impronta è nella riga <meta>. Se lo script cambia, l'impronta va riscritta, altrimenti l'app non parte.
{
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => "'sha256-" + crypto.createHash('sha256').update(m[1]).digest('base64') + "'");
  const meta = /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(">)/.exec(html);
  if (!meta) problems.push('index.html: manca la riga Content-Security-Policy');
  else if (!inline.length) problems.push('index.html: non trovo lo script scritto nella pagina');
  else {
    const csp = meta[2].replace(/script-src [^;]*/, "script-src 'self' " + inline.join(' ') + " 'wasm-unsafe-eval'");
    write('index.html', html.replace(meta[0], meta[1] + csp + meta[3]), 'impronta dello script scritto nella pagina');
    if (!CHECK) html = read('index.html');
  }
}

// ---------- 3. impronte dei file per il service worker ----------
// CORE: sempre nella copia sul dispositivo. Le lingue (lang/*.js) ci entrano quando vengono usate.
// l'elenco delle parti: quello della cartella su cui si lavora, o (per una copia che non ha tools/, come la versione di prova) quello accanto a questo file
const parts = JSON.parse(fs.readFileSync(fs.existsSync(P('tools/parts.json')) ? P('tools/parts.json') : path.join(__dirname, 'parts.json'), 'utf8'));
const CORE = ['index.html', 'app.js', 'countries.js', ...parts, 'team.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
  'fonts/geist.woff2', 'fonts/geist-mono.woff2', 'fonts/pdf-Regular.ttf', 'fonts/pdf-Bold.ttf'];
const langs = fs.readdirSync(P('lang')).filter(f => f.endsWith('.js')).sort().map(f => 'lang/' + f);
const FILES = {};
for (const f of [...CORE, ...langs]) {
  if (!fs.existsSync(P(f))) { problems.push('manca il file ' + f); continue; }
  FILES[f] = sha(fs.readFileSync(P(f)));
}
const TAG = sha(Buffer.from(JSON.stringify(FILES))).slice(0, 8);
// vendor/ (pdf.js, Tesseract): file grossi che cambiano di rado, tenuti in una copia a parte che cambia nome solo se cambiano loro
const walk = d => fs.readdirSync(P(d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const LIB = fs.existsSync(P('vendor')) ? sha(Buffer.from(walk('vendor').map(f => f + ':' + sha(fs.readFileSync(P(f)))).join('\n'))).slice(0, 8) : '0';

const A = '/* --- scritto da tools/release.js (node tools/release.js): non modificare a mano --- */', Z = '/* --- fine --- */';
const block = A + '\n'
  + 'const VERSION = ' + JSON.stringify(V) + ';\n'
  + 'const TAG = ' + JSON.stringify(TAG) + '; // cambia se cambia uno qualunque dei file qui sotto\n'
  + 'const LIB = ' + JSON.stringify(LIB) + '; // cambia se cambia qualcosa in vendor/\n'
  + 'const CORE = ' + JSON.stringify(CORE) + ';\n'
  + 'const FILES = {\n' + Object.keys(FILES).map(f => '  ' + JSON.stringify(f) + ': ' + JSON.stringify(FILES[f])).join(',\n') + '\n};\n' + Z;
const sw = read('sw.js'), a = sw.indexOf(A), z = sw.indexOf(Z);
if (a < 0 || z < a) problems.push('sw.js: non trovo il blocco delle impronte');
else write('sw.js', sw.slice(0, a) + block + sw.slice(z + Z.length), 'impronte dei file (versione ' + V + ', ' + Object.keys(FILES).length + ' file)');

// ---------- risultato ----------
done.forEach(d => console.log('scritto  ' + d));
if (problems.length) {
  problems.forEach(p => console.log('DA SISTEMARE  ' + p));
  if (CHECK) console.log('\nLancia: node tools/release.js   (e riprova)');
  process.exit(1);
}
console.log((CHECK ? 'tutto a posto' : 'pronto') + ': versione ' + V + ', ' + Object.keys(FILES).length + ' file, copia ' + TAG + ', vendor ' + LIB);
