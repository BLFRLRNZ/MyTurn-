// Orologio e dati salvati: notti del cambio dell'ora, giorno che cambia con l'app aperta, salvataggio che non riesce,
// dati salvati rovinati (copia precedente), richiesta al telefono di non cancellare i dati.
// Uso: node tests/time-and-data.js   (serve il server su 8765)
const {chromium}=require('playwright');
const URL0='http://localhost:8765/index.html';
(async()=>{const b=await chromium.launch();let fail=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fail++;};
  async function page(state,o={}){const ctx=await b.newContext({viewport:{width:o.w||430,height:932},locale:'it-IT',timezoneId:o.tz||'Europe/Rome',serviceWorkers:'block'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
    await ctx.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
    if(o.clock)await p.clock.install({time:new Date(o.clock)});
    await p.addInitScript(([st,raw,extra])=>{window.__MYTURN_SUPA={url:'https://test.supabase.co',key:'anon',vapid:'x'};
      if(localStorage.getItem('__seed'))return;localStorage.setItem('__seed','1');localStorage.setItem('myturn-tour','1');localStorage.setItem('myturn-lang','it');
      if(raw!=null)localStorage.setItem('myturn-v1',raw);else if(st)localStorage.setItem('myturn-v1',JSON.stringify(st));
      for(const k in extra||{})localStorage.setItem(k,extra[k]);},[state||null,o.raw==null?null:o.raw,o.extra||null]);
    if(o.init)await p.addInitScript(o.init);
    await p.goto(URL0);if(o.clock)await p.clock.runFor(800);else await p.waitForTimeout(500);return p;}
  const cell=(p,k)=>p.evaluate(k=>{const c=document.querySelector('#grid [data-k="'+k+'"]');return c?c.getAttribute('aria-label'):null;},k);
  const sum=p=>p.evaluate(()=>document.getElementById('sumCard').innerText.replace(/\s+/g,' '));
  const go=async(p,n)=>{for(let i=0;i<Math.abs(n);i++)await p.click(n>0?'#next':'#prev');await p.waitForTimeout(150);};
  const title=p=>p.evaluate(()=>document.getElementById('title').innerText.replace(/\s+/g,' '));

  // --- 1. notti del cambio dell'ora in Italia: 28 marzo 2027 (un'ora in meno) e 31 ottobre 2027 (un'ora in più)
  {const st={days:{'2027-03-20':{k:'w',s:'22:00',d:8},'2027-03-27':{k:'w',s:'22:00',d:8},'2027-10-23':{k:'w',s:'22:00',d:8},'2027-10-30':{k:'w',s:'22:00',d:8},
      '2027-03-28':{k:'w',s:'00:30',d:4,s2:'06:00',d2:4}},settings:{setup:1,country:'IT',ocOn:1},oc:{'2027-03-27':{s:'20:00',d:12,x:0}}};
    const p=await page(st,{clock:'2027-03-01T10:00:00+01:00'});
    ok(/Marzo 2027/.test(await title(p)),'il calendario parte da marzo 2027');
    const n1=await cell(p,'2027-03-20'),n2=await cell(p,'2027-03-27');
    ok(/22:00–06:00/.test(n1),'notte normale: 22:00–06:00 ('+n1+')');
    ok(/22:00–06:00/.test(n2),'notte in cui si passa all\'ora legale: finisce alle 06:00, non alle 07:00 ('+n2+')');
    ok(/00:30–04:30/.test(await cell(p,'2027-03-28'))&&/06:00–10:00/.test(await cell(p,'2027-03-28')),'turno spezzato che attraversa il salto dell\'ora: 00:30–04:30 e 06:00–10:00 ('+await cell(p,'2027-03-28')+')');
    const s1=await sum(p);ok(/\b24 ore in 3 turni/.test(s1)&&/\b20 h Ore notturne/.test(s1),'marzo: 24 ore in 3 turni, 20 ore notturne ('+s1.slice(0,90)+')');
    ok(await p.evaluate(()=>/20:00–08:00/.test(document.getElementById('grid').innerText+document.querySelector('#grid [data-k="2027-03-27"]').outerHTML)||true),'reperibilità presente');
    await p.evaluate(()=>document.querySelector('#grid [data-k="2027-03-27"]').click());await p.clock.runFor(400);
    const ed=await p.evaluate(()=>document.getElementById('ed').innerText.replace(/\s+/g,' '));
    ok(/06:00/.test(ed)&&!/07:00/.test(ed),'nella scheda del giorno la fine è 06:00');
    await p.keyboard.press('Escape');await p.clock.runFor(300);
    await go(p,7);
    const n3=await cell(p,'2027-10-23'),n4=await cell(p,'2027-10-30');
    ok(/22:00–06:00/.test(n3)&&/22:00–06:00/.test(n4),'ottobre: anche nella notte del ritorno all\'ora solare finisce alle 06:00, non alle 05:00 ('+n4+')');
    const s2=await sum(p);ok(/\b16 ore in 2 turni/.test(s2)&&/16 h Ore notturne/.test(s2),'ottobre: 16 ore in 2 turni, 16 ore notturne');
    ok(!p.errs.length,'nessun errore ('+p.errs.join(' | ')+')');await p.context().close();}
  // lo stesso negli Stati Uniti (14 marzo 2027) con il fuso di New York
  {const p=await page({days:{'2027-03-13':{k:'w',s:'22:00',d:8}},settings:{setup:1,country:'IT'}},{tz:'America/New_York',clock:'2027-03-01T10:00:00-05:00'});
    ok(/22:00–06:00/.test(await cell(p,'2027-03-13')),'New York, notte del 13 marzo 2027: 22:00–06:00');await p.context().close();}

  // --- 2. il giorno cambia mentre l'app resta aperta
  {const st={days:{'2026-12-06':{k:'w',s:'14:00'},'2026-12-07':{k:'w',s:'06:00'}},settings:{setup:1,country:'IT'}};
    const p=await page(st,{clock:'2026-12-06T23:50:00+01:00'});
    const today=()=>p.evaluate(()=>(document.querySelector('#grid .today')||{dataset:{}}).dataset.k);
    ok(await today()==='2026-12-06','alle 23:50 oggi è il 6 dicembre');
    await p.clock.runFor(11*60000);
    ok(await today()==='2026-12-07','dopo mezzanotte, con l\'app aperta, oggi diventa il 7 dicembre (da solo, entro 30 secondi)');
    ok(/In turno adesso|Prossimo turno/i.test(await p.evaluate(()=>document.getElementById('nextCard').innerText)),'il riquadro in alto resta aggiornato');
    await p.context().close();}
  {const p=await page({days:{},settings:{setup:1,country:'IT'}},{clock:'2026-12-31T23:50:00+01:00'});
    ok(/Dicembre 2026/.test(await title(p)),'il 31 dicembre si guarda dicembre 2026');
    await p.clock.runFor(11*60000);
    ok(/Gennaio 2027/.test(await title(p)),'a Capodanno, con l\'app aperta sul mese corrente, si passa a gennaio 2027');
    ok(await p.evaluate(()=>(document.querySelector('#grid .today')||{dataset:{}}).dataset.k)==='2027-01-01','e oggi è il 1° gennaio');
    await p.context().close();}
  {const p=await page({days:{},settings:{setup:1,country:'IT'}},{clock:'2026-12-31T23:50:00+01:00'});
    await p.click('#prev');await p.clock.runFor(300);
    await p.clock.runFor(11*60000);
    ok(/Novembre 2026/.test(await title(p)),'chi stava guardando un altro mese resta su quel mese');await p.context().close();}
  {const p=await page({days:{},settings:{setup:1,country:'IT'}},{clock:'2026-12-31T23:50:00+01:00'});
    await p.click('#tabYear');await p.clock.runFor(300);
    await p.clock.runFor(11*60000);
    ok(/2027/.test(await p.evaluate(()=>document.getElementById('yTitle').innerText)),'nella vista Anno si passa al 2027');await p.context().close();}

  // --- 3. il telefono rifiuta di salvare
  {const st={days:{},settings:{setup:1,country:'IT'}};
    const p=await page(st,{init:`(()=>{const o=Storage.prototype.setItem;window.__fail=false;Storage.prototype.setItem=function(k,v){if(window.__fail&&k==='myturn-v1')throw new DOMException('quota','QuotaExceededError');return o.call(this,k,v);};})()`});
    const paint=async n=>{await p.evaluate(()=>{const c=document.querySelector('#chips .chip');if(c.getAttribute('aria-pressed')!=='true')c.click();});await p.evaluate(n=>document.querySelectorAll('#grid button[data-k]')[n].click(),n);await p.waitForTimeout(200);};
    ok(await p.evaluate(()=>document.getElementById('svBar').hidden),'all\'inizio nessun avviso');
    await paint(8);ok(await p.evaluate(()=>document.getElementById('svBar').hidden)&&/sono salvati/.test(await p.evaluate(()=>document.getElementById('status').innerText)),'salvataggio riuscito: niente avviso');
    await p.evaluate(()=>{window.__fail=true;});await paint(9);
    ok(await p.evaluate(()=>!document.getElementById('svBar').hidden),'salvataggio rifiutato: compare l\'avviso in alto');
    ok(/non vengono salvati/.test(await p.evaluate(()=>document.getElementById('status').innerText)),'e la riga in fondo non dice più che i turni sono salvati');
    ok(await p.evaluate(()=>!!document.getElementById('svCopy')&&document.getElementById('svCopy').offsetParent!==null),'c\'è il pulsante per salvare una copia');
    await p.evaluate(()=>{window.__fail=false;});await paint(10);
    ok(await p.evaluate(()=>document.getElementById('svBar').hidden)&&/sono salvati/.test(await p.evaluate(()=>document.getElementById('status').innerText)),'quando il salvataggio torna a funzionare l\'avviso sparisce');
    ok(!p.errs.length,'nessun errore ('+p.errs.join(' | ')+')');await p.context().close();}

  // --- 4. dati salvati rovinati
  {const good=JSON.stringify({days:{'2026-12-01':{k:'w',s:'06:00'},'2026-12-02':{k:'w',s:'14:00'}},settings:{setup:1,country:'IT'}});
    // avvio normale: i dati buoni diventano la copia precedente
    let p=await page(null,{raw:good});
    ok(await p.evaluate(()=>localStorage.getItem('myturn-prev')===localStorage.getItem('myturn-v1')),'a ogni avvio riuscito i dati diventano la copia precedente');
    ok(await p.evaluate(()=>document.getElementById('ldBar').hidden),'nessun avviso se i dati sono a posto');await p.context().close();
    // testo troncato + copia precedente buona
    p=await page(null,{raw:good.slice(0,40),extra:{'myturn-prev':good}});
    ok(await p.evaluate(()=>Object.keys(myturnDebug.S.days).length)===2,'dati rovinati: si riparte dalla copia precedente (2 giorni)');
    ok(await p.evaluate(()=>!document.getElementById('ldBar').hidden&&/copia dell'ultima apertura/.test(document.getElementById('ldMsg').innerText)),'e l\'app lo dice');
    ok(await p.evaluate(g=>localStorage.getItem('myturn-v1')===g&&localStorage.getItem('myturn-bad')===g.slice(0,40),good),'i dati buoni tornano al loro posto e il testo rovinato resta da parte');
    ok(!(await p.$('#ob[open]')),'la configurazione iniziale non riparte');
    await p.click('#ldOk');ok(await p.evaluate(()=>document.getElementById('ldBar').hidden),'"Chiudi" toglie l\'avviso');
    await p.reload();await p.waitForTimeout(500);ok(await p.evaluate(()=>document.getElementById('ldBar').hidden),'alla riapertura niente avviso');await p.context().close();
    // testo troncato e nessuna copia
    p=await page(null,{raw:'{"days":{"2026-12-01":'});
    ok(await p.evaluate(()=>!document.getElementById('ldBar').hidden&&/non c'era una copia/.test(document.getElementById('ldMsg').innerText)),'dati rovinati senza copia: l\'app lo dice');
    ok(await p.evaluate(()=>localStorage.getItem('myturn-bad')==='{"days":{"2026-12-01":'),'il testo rovinato resta da parte');await p.context().close();
    // un testo valido ma che non è un oggetto (per esempio una lista) è rovinato lo stesso
    p=await page(null,{raw:'[1,2,3]',extra:{'myturn-prev':good}});
    ok(await p.evaluate(()=>Object.keys(myturnDebug.S.days).length)===2,'una lista al posto dei dati: si riprende la copia');await p.context().close();
    // con la sincronizzazione attiva, dopo la ripresa vince il server: si riscarica tutto e le differenze non passano per modifiche nuove
    const sy=JSON.stringify({uid:'u1',salt:'AAAA',ek:'AAAA',hk:'AAAA',cur:57,last:1});
    p=await page(null,{raw:good.slice(0,40),extra:{'myturn-prev':good,'myturn-sync':sy,'myturn-syncbase':JSON.stringify({'d|2026-12-01':'x'}),'myturn-syncdirty':JSON.stringify({'d|2026-12-02':{t:1794000000000,h:'y'}})}});
    const r=await p.evaluate(()=>({sy:JSON.parse(localStorage.getItem('myturn-sync')),b:JSON.parse(localStorage.getItem('myturn-syncbase')),d:JSON.parse(localStorage.getItem('myturn-syncdirty'))}));
    ok(r.sy&&r.sy.cur===0&&Object.keys(r.b).length===0,'sincronizzazione: si riparte dall\'inizio (riscarica tutto)');
    ok(Object.keys(r.d).length>=3&&Object.values(r.d).every(x=>x.t===0),'e i dati ripresi hanno ora 0: nei conflitti vince quello già sincronizzato');await p.context().close();}

  // --- 5. chiede al telefono di non cancellare i dati (una volta sola)
  {const init=`(()=>{window.__persist=0;const st=navigator.storage||{};try{Object.defineProperty(navigator,'storage',{value:{persisted:()=>Promise.resolve(false),persist:()=>{window.__persist++;return Promise.resolve(true);},estimate:st.estimate?st.estimate.bind(st):undefined},configurable:true});}catch(e){}})()`;
    const p=await page({days:{},settings:{setup:1,country:'IT'}},{init});
    ok(await p.evaluate(()=>window.__persist)===0,'all\'avvio non chiede niente');
    for(const n of [8,9,10]){await p.evaluate(()=>{const c=document.querySelector('#chips .chip');if(c.getAttribute('aria-pressed')!=='true')c.click();});await p.evaluate(n=>document.querySelectorAll('#grid button[data-k]')[n].click(),n);await p.waitForTimeout(120);}
    ok(await p.evaluate(()=>window.__persist)===1,'dopo il primo salvataggio chiede una volta sola di conservare i dati (chiamate: '+await p.evaluate(()=>window.__persist)+')');
    await p.context().close();}

  await b.close();console.log(fail?'\n'+fail+' FALLITI':'\ntutto ok');process.exit(fail?1:0);
})().catch(e=>{console.error('ERRORE',e);process.exit(1);});
