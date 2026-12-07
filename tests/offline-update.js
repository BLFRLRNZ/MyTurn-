// Aprire senza rete e aggiornarsi: il service worker (sw.js) e la parte "aggiornamenti" di app.js.
// La prova avvia un suo server (tests/site-server.js) che serve allo stesso indirizzo due copie del progetto: quella di
// adesso e una "versione nuova" finta (9.9.9), preparata in una cartella temporanea con tools/release.js.
// Uso: node tests/offline-update.js     (non serve il server su 8765; dura circa due minuti)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const {start,copySite}=require('./site-server.js');
const ROOT=path.join(__dirname,'..');
(async()=>{let fail=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fail++;};
  // la versione "di adesso" (copia pulita, con le impronte ricalcolate) e quella nuova: cambiano la pagina, il codice e il tedesco
  const CUR=copySite(ROOT,null,null);
  const NEW=copySite(ROOT,'9.9.9',dir=>{fs.appendFileSync(path.join(dir,'lang/de.js'),'\n/* 9.9.9 */\n');fs.appendFileSync(path.join(dir,'guide.js'),'\n/* 9.9.9 */\n');});
  const V0=/const APP_VERSION="([^"]+)"/.exec(fs.readFileSync(path.join(CUR,'app.js'),'utf8'))[1];
  const srv=await start({cur:CUR,new:NEW});const BASE=srv.base;
  const b=await chromium.launch();
  const state={days:{},settings:{setup:1,country:'DE'},oc:{},j2:{},bp:{}};for(let i=1;i<=28;i++)state.days['2026-12-'+String(i).padStart(2,'0')]=i%4?{k:'w',s:'06:00'}:{k:'r'};

  async function open(lang){const ctx=await b.newContext({viewport:{width:430,height:932},locale:'it-IT',timezoneId:'Europe/Rome',serviceWorkers:'allow'});
    await ctx.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
    const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e.message)));
    await p.addInitScript(([st,lang])=>{window.__MYTURN_SW=1;window.__MYTURN_SUPA={url:'https://test.supabase.co',key:'anon',vapid:'x'};
      const t0=performance.now(),iv=setInterval(()=>{const g=document.getElementById('grid');if(g&&g.children.length>20&&!document.getElementById('boot')){window.__drawn=Math.round(performance.now()-t0);clearInterval(iv);}},10);
      if(localStorage.getItem('__seed'))return;localStorage.setItem('__seed','1');localStorage.setItem('myturn-tour','1');localStorage.setItem('myturn-lang',lang);localStorage.setItem('myturn-v1',JSON.stringify(st));},[state,lang||'it']);
    return p;}
  const ev=(p,f,a)=>p.evaluate(f,a).catch(()=>null);                       // durante un ricaricamento la pagina non risponde: null
  const until=async(p,f,ms=15000,a)=>{const t0=Date.now();for(;;){const v=await ev(p,f,a);if(v)return v;if(Date.now()-t0>ms)return null;await new Promise(r=>setTimeout(r,150));}};
  const ver=p=>ev(p,()=>window.myturnDebug&&!document.getElementById('boot')&&document.getElementById('grid').children.length>20?window.myturnDebug.version:null);
  const isVer=(p,v,ms)=>until(p,v=>!!(window.myturnDebug&&window.myturnDebug.version===v&&!document.getElementById('boot')),ms,v);
  const copies=p=>ev(p,async()=>{const o={};for(const k of await caches.keys()){const c=await caches.open(k);o[k]=(await c.keys()).map(r=>new URL(r.url).pathname.replace(/^\//,''));}return o;});
  const waiting=p=>until(p,async()=>{const r=await navigator.serviceWorker.getRegistration();return !!(r&&r.waiting);},20000);
  const settled=p=>until(p,async()=>{const r=await navigator.serviceWorker.getRegistration();return !!(r&&!r.installing);},20000);
  const swUpdate=p=>ev(p,async()=>{const r=await navigator.serviceWorker.getRegistration();try{await r.update();}catch(e){}return true;});
  const hide=(p,h)=>ev(p,h=>{Object.defineProperty(document,'visibilityState',{get:()=>h?'hidden':'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));return true;},h);
  const touch=p=>p.mouse.click(215,900);                                    // un tocco in un punto vuoto: da adesso l'app "è in uso"
  // un telefono che ha già aperto l'app (versione di adesso) e ce l'ha nella copia sul dispositivo
  async function installed(lang){srv.set({root:'cur',mode:'ok',fail:null,tamper:null});const p=await open(lang);await p.goto(BASE);
    const got=await until(p,async lang=>{if(!navigator.serviceWorker.controller)return false;const ks=await caches.keys();if(ks.length!==1)return false;
      const c=await caches.open(ks[0]);return !!(await c.match('app.js'))&&(lang==='it'||!!(await c.match('lang/'+lang+'.js')));},20000,lang||'it');
    if(!got)throw new Error('la prima apertura non ha preparato la copia sul dispositivo');
    await p.waitForTimeout(3600);                                            // passa il controllo automatico dei 3 secondi
    return p;}

  // --- 1. prima apertura, poi senza rete e con la rete che non risponde
  {const p=await installed('de');const c=await copies(p),name=Object.keys(c)[0],files=c[name];
    ok(Object.keys(c).length===1&&name.startsWith('myturn-'+V0+'-'),'dopo la prima apertura c\'è una copia sola sul dispositivo ('+name+')');
    const need=['index.html','app.js','countries.js','guide.js','payslip.js','schedule.js','monthpdf.js','team.js','fonts/geist.woff2','fonts/pdf-Regular.ttf','lang/de.js'];
    ok(need.every(f=>files.includes(f)),'dentro ci sono pagina, codice, parti, caratteri e la lingua in uso (tedesco): '+files.length+' file');
    ok(!files.some(f=>/^lang\//.test(f)&&f!=='lang/de.js'),'delle 22 lingue c\'è solo quella usata');
    srv.set({mode:'drop'});srv.clear();await p.reload({waitUntil:'commit'}).catch(()=>{});
    ok(await isVer(p,V0,8000),'senza rete l\'app si apre');
    ok(await ev(p,()=>document.documentElement.lang==='de'&&/Kalender/.test(document.getElementById('tabCal').textContent)),'ed è in tedesco');
    await p.click('#toolsBtn');await p.waitForTimeout(300);await p.click('#helpBtn');
    ok(await until(p,()=>document.getElementById('hp').open&&document.getElementById('hp').innerText.length>300,5000),'senza rete si apre anche la Guida');
    await p.keyboard.press('Escape');
    const got=await ev(p,async()=>{const out=[];for(const f of ['payslip.js?v=1','schedule.js','monthpdf.js','team.js','fonts/pdf-Regular.ttf','fonts/pdf-Bold.ttf','icon.svg','manifest.webmanifest']){try{const r=await fetch(f);out.push(r.ok);}catch(e){out.push(false);}}return out;});
    ok(got&&got.every(Boolean),'senza rete ci sono anche busta paga, foglio dei turni, PDF del mese (con i caratteri) e Squadra');
    ok(srv.asked(/\.(js|html|woff2|ttf)$/).filter(x=>!/sw\.js$/.test(x.p)).length===0,'niente di tutto questo ha cercato la rete');
    srv.set({mode:'hang'});await p.reload({waitUntil:'commit'}).catch(()=>{});
    const ms=await until(p,()=>window.__drawn,8000);
    ok(ms&&ms<1500,'con la rete che non risponde (poco segnale) il calendario compare in '+ms+' ms, non dopo mezzo minuto');
    ok(!p.errs.length,'nessun errore nella pagina ('+p.errs.join(' | ')+')');
    srv.set({mode:'ok'});await p.context().close();}

  // --- 2. versione nuova: la barra e "Aggiorna"
  {const p=await installed('de');await ev(p,async()=>{const c=await caches.open('pixelbox-v1');await c.put('/altro-sito/pagina.html',new Response('altro sito'));return true;});
    await touch(p);srv.set({root:'new'});srv.clear();
    await p.click('#setBtn');await p.waitForTimeout(400);await p.evaluate(()=>document.getElementById('upCheck').scrollIntoView());await p.click('#upCheck');
    const bar=await until(p,()=>!document.getElementById('upBar').hidden&&document.getElementById('upTitle').textContent,8000);
    ok(/9\.9\.9/.test(bar||''),'"Aggiornamenti suchen" trova la versione nuova e mostra la barra ('+bar+')');
    ok(await ver(p)===V0,'intanto l\'app resta quella di prima');
    await p.click('#upGo');
    ok(await isVer(p,'9.9.9',30000),'con "Aggiorna" si passa alla 9.9.9');
    ok(await ev(p,()=>document.getElementById('upBar').hidden),'la barra non ricompare');
    await p.waitForTimeout(800);const c=await copies(p),mine=Object.keys(c).filter(k=>k.startsWith('myturn-')&&!k.startsWith('myturn-lib-'));
    ok(mine.length===1&&mine[0].startsWith('myturn-9.9.9-'),'la copia vecchia è stata tolta, resta quella nuova ('+mine.join(', ')+')');
    ok((c[mine[0]]||[]).includes('lang/de.js'),'la lingua in uso è passata nella copia nuova');
    ok(!!c['pixelbox-v1']&&c['pixelbox-v1'].length===1,'la copia di un altro sito sullo stesso indirizzo non viene toccata');
    const again=srv.asked(/fonts\/|countries\.js|payslip\.js|team\.js/),fresh=['index.html','app.js','guide.js','lang/de.js'].filter(f=>srv.asked(new RegExp(f.replace('.','\\.')+'$')).length||(f==='index.html'&&srv.asked(/\/$/).length));
    ok(again.length===0,'i file rimasti uguali (caratteri, paesi, parti non cambiate) non vengono scaricati di nuovo ('+again.length+' richieste)');
    ok(fresh.length===4,'scaricati solo quelli cambiati: '+fresh.join(', '));
    ok(await ev(p,()=>Object.keys(window.myturnDebug.S.days).length)===28&&await ev(p,()=>window.myturnDebug.S.settings.country)==='DE','turni e impostazioni sono rimasti com\'erano');
    srv.set({mode:'drop'});await p.reload({waitUntil:'commit'}).catch(()=>{});
    ok(await isVer(p,'9.9.9',8000)&&await ev(p,()=>document.documentElement.lang==='de'),'senza rete si apre la versione nuova, in tedesco');
    ok(!p.errs.length,'nessun errore nella pagina ('+p.errs.join(' | ')+')');
    srv.set({mode:'ok'});await p.context().close();}

  // --- 3. versione nuova scaricata mentre l'app è in uso: non disturba, passa da sola quando l'app viene messa da parte
  {const p=await installed('it');srv.set({root:'new'});await swUpdate(p);
    ok(await waiting(p),'la versione nuova viene scaricata in una copia a parte e aspetta');
    await p.waitForTimeout(1200);ok(await ver(p)===V0,'l\'app aperta da qualche secondo non si ricarica sotto gli occhi, nemmeno se nessuno la sta toccando');
    ok(/9\.9\.9/.test(await until(p,()=>!document.getElementById('upBar').hidden&&document.getElementById('upTitle').textContent,8000)||''),'compare la barra "È disponibile MyTurn 9.9.9"');
    await p.click('#upLater');await p.click('#setBtn');await p.waitForTimeout(400);
    await hide(p,true);await p.waitForTimeout(1500);
    ok(await ver(p)===V0&&await ev(p,()=>document.getElementById('st').open),'con un pannello aperto, mettendo da parte l\'app non succede niente');
    await hide(p,false);await p.keyboard.press('Escape');await p.waitForTimeout(300);await touch(p);
    ok(await ver(p)===V0,'tornando e continuando a usarla resta quella di prima');
    await hide(p,true);
    ok(await isVer(p,'9.9.9',15000),'messa da parte senza niente di aperto: passa da sola alla 9.9.9');
    ok(await ev(p,()=>Object.keys(window.myturnDebug.S.days).length)===28,'con tutti i turni');
    ok(!p.errs.length,'nessun errore nella pagina ('+p.errs.join(' | ')+')');
    await p.context().close();}

  // --- 4. versione nuova già pronta quando si riapre l'app
  {const p=await installed('it');await touch(p);srv.set({root:'new'});await swUpdate(p);await waiting(p);
    await p.reload({waitUntil:'commit'}).catch(()=>{});
    ok(await isVer(p,'9.9.9',15000),'riaprendo l\'app, prima di toccarla, passa da sola alla 9.9.9');
    await p.waitForTimeout(4000);ok(await ev(p,()=>document.getElementById('upBar').hidden),'senza barre né domande');
    await p.context().close();}

  // --- 5. aggiornamento che arriva rovinato o a metà: resta la versione di prima, intera
  {const p=await installed('it');await touch(p);srv.set({root:'new',tamper:/app\.js$/});await swUpdate(p);await settled(p);await p.waitForTimeout(500);
    ok(await ev(p,async()=>{const r=await navigator.serviceWorker.getRegistration();return !r.waiting&&!r.installing;}),'un file diverso da quello atteso: la versione nuova viene scartata');
    await p.reload({waitUntil:'commit'}).catch(()=>{});ok(await isVer(p,V0,8000),'l\'app continua con la versione di prima');
    srv.set({tamper:null,fail:/app\.js$/});await swUpdate(p);await settled(p);await p.waitForTimeout(500);
    ok(await ev(p,async()=>{const r=await navigator.serviceWorker.getRegistration();return !r.waiting&&!r.installing;}),'un file che non arriva: idem, niente versioni a metà');
    srv.set({mode:'drop',fail:null});await p.reload({waitUntil:'commit'}).catch(()=>{});
    ok(await isVer(p,V0,8000),'e senza rete si apre ancora la versione di prima');
    srv.set({mode:'ok',fail:/app\.js$/});await p.reload({waitUntil:'commit'}).catch(()=>{});await isVer(p,V0,8000);await touch(p);
    await p.click('#setBtn');await p.waitForTimeout(400);await p.evaluate(()=>document.getElementById('upCheck').scrollIntoView());await p.click('#upCheck');
    await until(p,()=>!document.getElementById('upBar').hidden,8000);await p.click('#upGo');
    const msg=await until(p,()=>!document.getElementById('toast').hidden&&document.getElementById('toastMsg').textContent,20000);
    ok(/connessione/.test(msg||''),'"Aggiorna" quando lo scaricamento non riesce: lo dice ('+msg+')');
    ok(await ev(p,()=>!document.getElementById('upGo').disabled)&&await ver(p)===V0,'il pulsante torna utilizzabile e l\'app resta quella di prima');
    srv.set({fail:null});await p.click('#upGo');
    ok(await isVer(p,'9.9.9',30000),'tornata la rete, "Aggiorna" porta alla 9.9.9');
    ok(!p.errs.length,'nessun errore nella pagina ('+p.errs.join(' | ')+')');
    await p.context().close();}

  // --- 6. copia sul dispositivo rimasta senza qualche file: si ricompleta da sola alla prossima apertura
  {const p=await installed('it');
    await ev(p,async()=>{const k=(await caches.keys())[0],c=await caches.open(k);for(const f of ['monthpdf.js','fonts/pdf-Bold.ttf','team.js'])await c.delete(f);return true;});
    ok(!(await copies(p))[Object.keys(await copies(p))[0]].includes('monthpdf.js'),'tolti tre file dalla copia');
    await p.reload({waitUntil:'commit'}).catch(()=>{});await isVer(p,V0,8000);
    const back=await until(p,async()=>{const k=(await caches.keys())[0],c=await caches.open(k);return !!(await c.match('monthpdf.js'))&&!!(await c.match('fonts/pdf-Bold.ttf'))&&!!(await c.match('team.js'));},15000);
    ok(back,'qualche secondo dopo la riapertura i tre file sono tornati');
    await p.context().close();}

  await b.close();await srv.stop();for(const d of [CUR,NEW])fs.rmSync(d,{recursive:true,force:true});
  console.log(fail?'\n'+fail+' FALLITI':'\ntutto ok');process.exit(fail?1:0);
})().catch(e=>{console.error('ERRORE',e);process.exit(1);});
