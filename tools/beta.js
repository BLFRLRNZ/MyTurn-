// Prepara la versione di prova: una copia dell'app com'è in questa cartella, da pubblicare in …/MyTurn-/beta/.
//
//   node tools/beta.js CARTELLA      scrive lì la copia (la cartella viene svuotata prima)
//
// È la stessa app, senza modifiche al codice: è il codice stesso ad accorgersi dall'indirizzo (…/beta/) di essere la
// versione di prova, e allora tiene i suoi dati separati da quelli veri (nomi con "beta:" davanti), usa copie sul
// dispositivo con un altro prefisso (sw.js) e mostra l'etichetta "Versione di prova".
// Qui cambiano solo le cose che la distinguono sul telefono: nome ("MyTurn Prova") e icone (assets/beta/).
// Alla fine tools/release.js ricalcola le impronte dei file della copia.
// Su GitHub lo lancia .github/workflows/prove.yml quando si pubblica il ramo `beta`, dopo che le prove sono passate.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] && path.resolve(process.argv[2]);
if (!OUT) { console.error('Uso: node tools/beta.js CARTELLA'); process.exit(1); }
if (OUT === ROOT || ROOT.startsWith(OUT + path.sep)) { console.error('La cartella di arrivo non può contenere il progetto'); process.exit(1); }
const parts = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/parts.json'), 'utf8'));
const FILES = ['index.html', 'app.js', 'countries.js', ...parts, 'team.js', 'sw.js', 'version.json', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const DIRS = ['lang', 'fonts', 'vendor'];

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of DIRS) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });

// nome e icone di prova
const edit = (f, fn) => { const p = path.join(OUT, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a === b) throw new Error(f + ': non trovo cosa cambiare'); fs.writeFileSync(p, b); };
edit('manifest.webmanifest', s => { const m = JSON.parse(s); m.name = 'MyTurn Prova'; m.short_name = 'MT Prova'; m.description = 'Versione di prova di MyTurn: i dati sono separati da quelli veri.'; return JSON.stringify(m, null, 2) + '\n'; });
edit('index.html', s => s.replace('<title>MyTurn</title>', '<title>MyTurn Prova</title>').replace('<meta name="apple-mobile-web-app-title" content="MyTurn">', '<meta name="apple-mobile-web-app-title" content="MT Prova">'));
const icons = path.join(ROOT, 'assets', 'beta');
for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) if (fs.existsSync(path.join(icons, f))) fs.copyFileSync(path.join(icons, f), path.join(OUT, f));

// impronte della copia
const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/release.js'), '--root', OUT], { encoding: 'utf8' });
if (r.status !== 0) { console.error('tools/release.js non è riuscito sulla copia:\n' + r.stdout + r.stderr); process.exit(1); }
const v = JSON.parse(fs.readFileSync(path.join(OUT, 'version.json'), 'utf8')).version;
console.log('versione di prova pronta in ' + OUT + ': ' + v + ' (' + r.stdout.trim().split('\n').pop() + ')');
