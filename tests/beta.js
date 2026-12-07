// La versione di prova (…/beta/): stessa app e stesso indirizzo di quella vera, ma dati, copie sul dispositivo e
// service worker separati, e un'etichetta che la fa riconoscere. La copia la prepara tools/beta.js.
// La prova avvia un suo server (tests/site-server.js) con l'app in cima e la versione di prova in beta/.
// Uso: node tests/beta.js     (non serve il server su 8765; dura circa un minuto)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),cp=require('child_process');
const {start,copySite}=require('./site-server.js');
const ROOT=path.join(__dirname,'..');
(async()=>{let fail=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fail++;};
  const mkBeta=dir=>{const r=cp.spawnSync(process.execPath,[path.join(ROOT,'tools/beta.js'),path.join(dir,'beta')],{encoding:'utf8'});if(r.status!==0)throw new Error('tools/beta.js: '+r.stdout+r.stderr);};
  const CUR=copySite(ROOT,null,null);mkBeta(CUR);
  const NEW=copySite(ROOT,'9.9.9',null);fs.cpSync(path.join(CUR,'beta'),path.join(NEW,'beta'),{recursive:true});
  const V0=JSON.parse(fs.readFileSync(path.join(CUR,'version.json'),'utf8')).version;
  const srv=await start({cur:CUR,new:NEW}),BASE=srv.base,BETA=BASE+'beta/';
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:430,height:932},locale:'it-IT',timezoneId:'Europe/Rome',serviceWorkers:'allow'});
  await ctx.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  const state={days:{},settings:{setup:1,country:'DE'},oc:{},j2:{},bp:{}};for(let i=1;i<=28;i++)state.days['2026-12-'+String(i).padStart(2,'0')]=i%4?{k:'w',s:'06:00'}:{k:'r'};
  const errs=[];
  async function page(){const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e.message)));
    await p.addInitScript(st=>{window.__MYTURN_SW=1;window.__MYTURN_SUPA={url:'https://test.supabase.co',key:'anon',vapid:'x'};
      if(localStorage.getItem('__seed'))return;localStorage.setItem('__seed','1');localStorage.setItem('myturn-tour','1');localStorage.setItem('myturn-lang','it');localStorage.setItem('myturn-v1',JSON.stringify(st));},state);return p;}
  const ev=(p,f,a)=>p.evaluate(f,a).catch(()=>null);
  const until=async(p,f,ms=15000,a)=>{const t0=Date.now();for(;;){const v=await ev(p,f,a);if(v)return v;if(Date.now()-t0>ms)return null;await new Promise(r=>setTimeout(r,150));}};
  const ready=p=>until(p,()=>!!(window.myturnDebug&&!document.getElementById('boot')));
  const info=p=>ev(p,()=>({beta:window.myturnDebug.beta,ver:window.myturnDebug.version,title:document.title,tag:!document.getElementById('betaTag').hidden,tagText:document.getElementById('betaTag').textContent,
    days:Object.keys(window.myturnDebug.S.days).length,setup:!!window.myturnDebug.S.settings.setup,ob:document.getElementById('ob').open,sw:navigator.serviceWorker.controller?new URL(navigator.serviceWorker.controller.scriptURL).pathname:null}));
  const keys=p=>ev(p,()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return o;});
  const caches_=p=>ev(p,async()=>(await caches.keys()).sort());
  const controlled=p=>until(p,()=>{const c=navigator.serviceWorker.controller;return !!c&&c.scriptURL===new URL('sw.js',location.href).href;},20000);

  // --- 1. la versione vera, con i suoi dati
  const P=await page();await P.goto(BASE);await ready(P);await controlled(P);let i=await info(P);
  ok(i&&!i.beta&&!i.tag&&i.title==='MyTurn'&&i.days===28,'la versione vera: nessuna etichetta, 28 giorni segnati');
  const before=await keys(P);

  // --- 2. la versione di prova, nello stesso browser
  const B=await page();let loads=0;B.on('load',()=>loads++);await B.goto(BETA);await ready(B);await controlled(B);await B.waitForTimeout(800);i=await info(B);
  ok(i&&i.beta&&i.tag&&i.tagText==='Versione di prova'&&i.title==='MyTurn Prova','la versione di prova si riconosce: etichetta "Versione di prova" e nome "MyTurn Prova"');
  ok(i.days===0&&!i.setup&&i.ob,'parte vuota, con la schermata di benvenuto: non vede i dati veri');
  ok(i.sw==='/beta/sw.js','ha il suo service worker ('+i.sw+')');
  ok(loads===1,'e alla prima apertura non si ricarica da sola (caricamenti: '+loads+')');
  const box=await ev(B,()=>{const r=document.getElementById('betaTag').getBoundingClientRect();return{in:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,pe:getComputedStyle(document.getElementById('betaTag')).pointerEvents};});
  ok(box.in&&box.pe==='none','l\'etichetta sta nello schermo e non prende i tocchi');
  if(process.env.OUT)await B.screenshot({path:path.join(process.env.OUT,'beta_prova.png')});
  // la si usa: configurazione fatta, un turno, tema scuro
  await ev(B,()=>{const D=window.myturnDebug;D.S.settings.setup=1;D.S.settings.country='IT';D.apply([['2027-01-15',{k:'w',s:'14:00'}]],'prova');D.mark();return true;});
  await B.keyboard.press('Escape');await B.waitForTimeout(400);
  const after=await keys(B),fresh=Object.keys(after).filter(k=>!(k in before));
  ok(fresh.length>0&&fresh.every(k=>k.startsWith('beta:')),'tutto quello che salva ha "beta:" davanti ('+fresh.length+' voci: '+fresh.slice(0,4).join(', ')+'…)');
  ok(Object.keys(before).every(k=>after[k]===before[k]),'e nessuna voce della versione vera è cambiata');
  ok(/2027-01-15/.test(after['beta:myturn-v1']||'')&&!/2027-01-15/.test(after['myturn-v1']||''),'il turno di prova è solo nei dati di prova');
  await B.reload();await ready(B);i=await info(B);ok(i.days===1&&i.setup&&!i.ob,'riaprendola ritrova i suoi dati (1 giorno)');
  await P.reload();await ready(P);i=await info(P);ok(i.days===28&&!i.tag,'la versione vera ha ancora i suoi 28 giorni e nessuna etichetta');

  // --- 3. copie sul dispositivo separate, anche senza rete
  let cs=await caches_(P);const mine=cs.filter(k=>/^myturn-\d/.test(k)),beta=cs.filter(k=>/^myturnbeta-\d/.test(k));
  ok(mine.length===1&&beta.length===1,'due copie sul dispositivo, una per ciascuna ('+cs.join(', ')+')');
  const t=await ev(P,async beta=>{const g=async k=>{const c=await caches.open(k),r=await c.match('index.html',{ignoreSearch:true})||await (async()=>{for(const q of await c.keys())if(/index\.html$/.test(q.url))return c.match(q);})();return r?(/<title>([^<]*)</.exec(await r.text())||[])[1]:null;};
    const ks=await caches.keys();return{vera:await g(ks.find(k=>/^myturn-\d/.test(k))),prova:await g(ks.find(k=>/^myturnbeta-\d/.test(k)))};});
  ok(t&&t.vera==='MyTurn'&&t.prova==='MyTurn Prova','ognuna con la sua pagina ('+JSON.stringify(t)+')');
  const man=await ev(B,async()=>(await (await fetch('manifest.webmanifest')).json()).name);ok(man==='MyTurn Prova','sul telefono si installa come "MyTurn Prova"');
  srv.set({mode:'drop'});
  await P.reload({waitUntil:'commit'}).catch(()=>{});await ready(P);i=await info(P);ok(i&&!i.beta&&i.days===28,'senza rete si apre la versione vera');
  await B.reload({waitUntil:'commit'}).catch(()=>{});await ready(B);i=await info(B);ok(i&&i.beta&&i.tag&&i.days===1,'e si apre anche quella di prova, con i suoi dati');
  srv.set({mode:'ok'});

  // --- 4. un aggiornamento della versione vera non tocca quella di prova
  srv.set({root:'new'});await P.reload({waitUntil:'commit'}).catch(()=>{});
  ok(await until(P,()=>window.myturnDebug&&window.myturnDebug.version==='9.9.9'&&!document.getElementById('boot'),30000),'la versione vera si aggiorna alla 9.9.9');
  await P.waitForTimeout(1000);cs=await caches_(P);
  ok(cs.filter(k=>/^myturn-\d/.test(k)).length===1&&cs.some(k=>k.startsWith('myturn-9.9.9-'))&&cs.filter(k=>/^myturnbeta-\d/.test(k)).length===1,'la sua copia vecchia è stata tolta, quella di prova è rimasta ('+cs.join(', ')+')');
  srv.set({mode:'drop'});await B.reload({waitUntil:'commit'}).catch(()=>{});await ready(B);i=await info(B);
  ok(i&&i.beta&&i.ver===V0&&i.days===1,'la versione di prova si apre ancora senza rete, alla sua versione ('+(i&&i.ver)+')');
  srv.set({mode:'ok'});
  ok(!errs.length,'nessun errore nelle pagine ('+errs.join(' | ')+')');

  await b.close();await srv.stop();for(const d of [CUR,NEW])fs.rmSync(d,{recursive:true,force:true});
  console.log(fail?'\n'+fail+' FALLITI':'\ntutto ok');process.exit(fail?1:0);
})().catch(e=>{console.error('ERRORE',e);process.exit(1);});
