// Copia in www/ i file dell'app web che servono dentro l'app nativa (Capacitor).
// Uso: node tools/app/copy-web.js   (dalla cartella principale del progetto)
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..','..'),OUT=path.join(ROOT,'www');
// app.js e le parti caricate quando servono (tools/parts.json) vanno copiate insieme alla pagina
const FILES=['index.html','app.js',...require('../parts.json'),'team.js','countries.js','version.json','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png'];
const DIRS=['lang','fonts','vendor'];
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
for(const f of FILES)fs.copyFileSync(path.join(ROOT,f),path.join(OUT,f));
// nell'app i file sono già nel telefono e la pagina parla con il telefono attraverso Capacitor: la riga che limita cosa
// può caricare la pagina (Content-Security-Policy) serve sul web e qui viene tolta
{const f=path.join(OUT,'index.html'),h=fs.readFileSync(f,'utf8'),h2=h.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/,'');
 if(h2===h)throw new Error('index.html: non trovo la riga Content-Security-Policy da togliere');fs.writeFileSync(f,h2);}
for(const d of DIRS)fs.cpSync(path.join(ROOT,d),path.join(OUT,d),{recursive:true});
// il service worker non serve nell'app: i file sono già nel telefono
console.log('www pronta:',fs.readdirSync(OUT).join(', '));
