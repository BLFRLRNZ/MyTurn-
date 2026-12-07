// Avvio: cosa succede se il codice dell'app (app.js) o i paesi (countries.js) non arrivano, o arrivano tardi.
// La pagina riprova una volta da index.html, poi mostra l'avviso #boot con "Riprova"; senza i paesi l'app non parte
// (aprendo senza i paesi le impostazioni tornerebbero su "Italia"). Nell'uso normale l'avviso non si vede mai.
// Uso: node tests/startup.js   (serve il server su 8765)
const {chromium}=require('playwright');
const BASE='http://localhost:8765/';
(async()=>{const b=await chromium.launch();let fail=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fail++;};
  const state={days:{'2026-12-07':{k:'w',s:'06:00'},'2026-12-08':{k:'w',s:'14:00'},'2026-12-09':{k:'r'}},settings:{setup:1,country:'DE'},oc:{},j2:{},bp:{}};
  // rules: {file: 'abort' | 'hang' | 'ok'}; si possono cambiare mentre la pagina è aperta
  async function page(rules,o={}){const ctx=await b.newContext({viewport:{width:o.w||430,height:932},locale:'it-IT',timezoneId:'Europe/Rome',serviceWorkers:'block',colorScheme:o.dark?'dark':'light'});
    const p=await ctx.newPage();p.errs=[];p.asked={};p.on('pageerror',e=>p.errs.push(String(e.message)));p.rules=rules;
    await ctx.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
    await ctx.route(/\/(app|countries)\.js(\?|$)/,r=>{const n=/\/(app|countries)\.js/.exec(r.request().url())[1];p.asked[n]=(p.asked[n]||0)+1;const how=p.rules[n]||'ok';
      if(how==='abort')return r.abort('connectionfailed');if(how==='hang')return;return r.continue();});
    await p.addInitScript(st=>{window.__MYTURN_SUPA={url:'https://test.supabase.co',key:'anon',vapid:'x'};
      if(localStorage.getItem('__seed'))return;localStorage.setItem('__seed','1');localStorage.setItem('myturn-tour','1');localStorage.setItem('myturn-lang','it');localStorage.setItem('myturn-v1',JSON.stringify(st));},state);
    await p.goto(BASE+(o.path||''),{waitUntil:'commit'}).catch(()=>{});await p.waitForTimeout(o.wait||1500);return p;}
  const info=p=>p.evaluate(()=>{const e=document.getElementById('boot'),g=document.getElementById('grid');
    return{alive:!!(window.myturnDebug&&g&&g.children.length>20),boot:e?getComputedStyle(e).visibility:'tolto',fail:document.documentElement.classList.contains('bootfail'),path:location.pathname,
      flag:(()=>{try{return sessionStorage.getItem('myturn-boot');}catch(x){return 'x';}})()};});
  const saved=p=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('myturn-v1'));return s.settings.country+'/'+Object.keys(s.days).length;});

  // --- 1. uso normale
  {const p=await page({});let i=await info(p);
    ok(i.alive&&i.boot==='tolto'&&!i.fail&&i.flag===null,'apertura normale: l\'app parte e l\'avviso viene tolto subito');
    ok(!p.errs.length,'nessun errore ('+p.errs.join(' | ')+')');await p.context().close();}

  // --- 2. il codice non arriva
  {const p=await page({app:'abort'});let i=await info(p);
    ok(!i.alive&&i.fail&&i.boot==='visible','codice che non arriva: compare l\'avviso, non una pagina vuota');
    ok(p.asked.app===2&&/index\.html$/.test(i.path),'ha riprovato una volta sola, da index.html (richieste del codice: '+p.asked.app+')');
    const box=await p.evaluate(()=>{const r=document.getElementById('boot').getBoundingClientRect(),a=document.querySelector('#boot a').getBoundingClientRect();
      return{inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,h:Math.round(a.height),txt:document.getElementById('boot').innerText.replace(/\s+/g,' ')};});
    ok(box.inside&&box.h>=44,'l\'avviso sta nello schermo e "Riprova" è alto almeno 44 ('+box.h+')');
    ok(/connessione/.test(box.txt)&&/connection/.test(box.txt)&&/Riprova/.test(box.txt),'il testo è in italiano e in inglese ('+box.txt.slice(0,60)+'…)');
    ok(await saved(p)==='DE/3','i dati salvati non vengono toccati');
    if(process.env.OUT)await p.screenshot({path:require('path').join(process.env.OUT,'startup_avviso.png')});
    p.rules.app='abort';await p.click('#boot a');await p.waitForTimeout(1200);i=await info(p);
    ok(!i.alive&&i.fail&&p.asked.app===3,'"Riprova" senza rete: di nuovo l\'avviso, senza altri giri (richieste: '+p.asked.app+')');
    p.rules.app='ok';await p.click('#boot a');await p.waitForTimeout(1800);i=await info(p);
    ok(i.alive&&i.boot==='tolto'&&i.flag===null,'"Riprova" con la rete tornata: l\'app parte, l\'avviso sparisce');
    ok(await p.evaluate(()=>window.myturnDebug.S.settings.country+'/'+Object.keys(window.myturnDebug.S.days).length)==='DE/3','con i turni e il paese di prima');
    await p.context().close();}

  // --- 3. il codice resta a metà (rete che non risponde)
  {const p=await page({app:'hang'},{wait:3000});let i=await info(p);
    ok(!i.alive&&i.boot==='hidden','codice lento: nei primi secondi nessun avviso');
    await p.waitForTimeout(6800);i=await info(p);ok(i.boot==='visible','dopo 9 secondi senza codice compare l\'avviso');
    await p.context().close();}

  // --- 4. mancano i paesi
  {const p=await page({countries:'abort'});let i=await info(p);
    ok(!i.alive&&i.fail&&i.boot==='visible','paesi che non arrivano: l\'app non parte e lo dice');
    ok(await saved(p)==='DE/3','il paese salvato (Germania) non diventa Italia');
    ok(!p.errs.length,'nessun errore nella pagina ('+p.errs.join(' | ')+')');
    p.rules.countries='ok';await p.click('#boot a');await p.waitForTimeout(1800);i=await info(p);
    ok(i.alive&&await p.evaluate(()=>window.myturnDebug.S.settings.country)==='DE','tornata la rete parte, ed è ancora Germania');
    await p.context().close();}

  // --- 5. telefono piccolo, tema scuro
  {const p=await page({app:'abort'},{w:320,dark:true});
    const box=await p.evaluate(()=>{const r=document.getElementById('boot').getBoundingClientRect(),a=document.querySelector('#boot a').getBoundingClientRect();return{inside:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,ain:a.right<=r.right&&a.bottom<=r.bottom};});
    ok(box.inside&&box.ain,'a 320 px, tema scuro: avviso e pulsante dentro lo schermo');
    if(process.env.OUT)await p.screenshot({path:require('path').join(process.env.OUT,'startup_avviso_320_dark.png')});
    await p.context().close();}

  await b.close();console.log(fail?'\n'+fail+' FALLITI':'\ntutto ok');process.exit(fail?1:0);
})().catch(e=>{console.error('ERRORE',e);process.exit(1);});
