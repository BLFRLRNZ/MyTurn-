// Cosa finisce sul sito pubblico. GitHub Pages costruisce il sito con Jekyll, e _config.yml dice cosa lasciare fuori:
// qui si controlla che sul sito ci sia tutta l'app, identica byte per byte ai file del progetto (le impronte in sw.js
// valgono solo così), e nient'altro.
// Uso: node tests/site-files.js [cartella del sito già costruito]
//      Senza cartella lo costruisce con Jekyll (gem install jekyll -v 3.10.0); se Jekyll non c'è, la prova viene saltata.
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),crypto=require('crypto');
const ROOT=path.join(__dirname,'..');let fail=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fail++;};
let site=process.argv[2],tmp=null;
if(!site){tmp=fs.mkdtempSync(path.join(os.tmpdir(),'myturn-sito-'));
  const r=cp.spawnSync('jekyll',['build','--safe','-s',ROOT,'-d',tmp],{encoding:'utf8'});
  if(r.error||r.status!==0){console.log('saltata: Jekyll non c\'è o non è riuscito ('+String(r.error||r.stderr||r.stdout).trim().split('\n').pop()+')');process.exit(0);}
  site=tmp;}
const walk=(d,base='')=>fs.readdirSync(path.join(d,base),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d,path.join(base,e.name)):[path.join(base,e.name)]);
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const built=walk(site).map(f=>f.split(path.sep).join('/')).sort();

// 1. tutta l'app c'è, identica
const sw=fs.readFileSync(path.join(ROOT,'sw.js'),'utf8'),FILES=Object.keys(JSON.parse(/const FILES = (\{[\s\S]*?\});/.exec(sw)[1]));
const vendor=walk(path.join(ROOT,'vendor')).map(f=>'vendor/'+f.split(path.sep).join('/'));
const need=[...FILES,'sw.js','version.json','icon-512.png','apple-touch-icon.png','fonts/OFL.txt','fonts/OFL-Geist.txt',...vendor];
const missing=need.filter(f=>!built.includes(f)),changed=need.filter(f=>built.includes(f)&&sha(path.join(site,f))!==sha(path.join(ROOT,f)));
ok(!missing.length,'sul sito ci sono tutti i '+need.length+' file dell\'app'+(missing.length?' — mancano: '+missing.join(', '):''));
ok(!changed.length,'e sono identici a quelli del progetto (Jekyll non li ha toccati)'+(changed.length?' — diversi: '+changed.join(', '):''));

// 2. e nient'altro: in cima solo i file dell'app (più, quando ci saranno, le pagine legali e la versione di prova)
const parts=JSON.parse(fs.readFileSync(path.join(ROOT,'tools/parts.json'),'utf8'));
const TOP=new Set(['index.html','app.js',...parts,'team.js','countries.js','sw.js','version.json','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','apple-touch-icon.png',
  'lang','fonts','vendor','beta','privacy.html','termini.html','legal.css','legal.js']);
// (GitHub, se nella configurazione resta un tema, aggiunge il suo foglio di stile: quello solo si tollera)
const theme=built.filter(f=>f==='assets/css/style.css');if(theme.length)console.log('     nota: il sito contiene '+theme[0]+' (foglio di stile del tema di GitHub)');
const extra=[...new Set(built.filter(f=>!theme.includes(f)).map(f=>f.split('/')[0]))].filter(t=>!TOP.has(t));
ok(!extra.length,'in cima al sito non c\'è altro'+(extra.length?' — da aggiungere a "exclude" in _config.yml: '+extra.join(', '):''));
const stray=built.filter(f=>/\.(md|sql|py|sh|rb|swift|java|kt|gradle|ts)$/.test(f)&&!f.startsWith('vendor/')&&!f.startsWith('beta/vendor/'));
ok(!stray.length,'nessun file di lavoro (istruzioni, prove, codice del server o dell\'app nativa)'+(stray.length?' — trovati: '+stray.slice(0,8).join(', '):''));
ok(!built.some(f=>f.startsWith('_')||f.includes('/_')),'niente bozze (_bozze)');
console.log('     '+built.length+' file sul sito, '+(built.reduce((n,f)=>n+fs.statSync(path.join(site,f)).size,0)/1048576).toFixed(1)+' MB');
if(tmp)fs.rmSync(tmp,{recursive:true,force:true});
console.log(fail?'\n'+fail+' FALLITI':'\ntutto ok');process.exit(fail?1:0);
