// La funzione del server che manda i promemoria (supabase/functions/send-reminders/core.ts), con database e invio finti.
// Non tocca il server vero né manda notifiche.
// Uso: node tests/reminders-send.js   (non serve il server su 8765)
process.removeAllListeners('warning');process.on('warning',()=>{});
const path=require('path');
(async()=>{const {run,endpointOk,pool}=await import(path.join(__dirname,'..','supabase','functions','send-reminders','core.ts'));
  let fail=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fail++;};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const rem=(u,n,k='w')=>({user_id:u,start_at:'2026-12-08T05:0'+n+':00+00:00',kind:k,title:'Turno '+u+n,body:'Inizia tra 1 ora.'});
  const sub=(id,u,host='web.push.apple.com')=>({id,user_id:u,endpoint:'https://'+host+'/dispositivo-'+id,p256dh:'p',auth:'a'});
  // un server finto: batches = quello che claim restituisce a ogni chiamata; send(sub) decide come va ogni invio
  function fake({batches,subs,send,now}){const log={claims:[],sent:[],finish:[],ok:[],drop:[],subsAsked:[]};let i=0;
    return {log,deps:{claim:async l=>{log.claims.push(l);return batches[i++]||[];},subs:async u=>{log.subsAsked.push(u);if(subs==='errore')throw new Error('database giù');return subs.filter(s=>u.includes(s.user_id));},
      send:async(s,payload,ms)=>{log.sent.push({id:s.id,payload:JSON.parse(payload),ms});return send?send(s,payload):undefined;},
      finish:async(d,r)=>{log.finish.push({done:d,retry:r});},ok:async ids=>{log.ok.push(...ids);},drop:async ids=>{log.drop.push(...ids);},now:now||(()=>Date.now())}};}
  const err=code=>Object.assign(new Error('risposta '+code),{statusCode:code});

  // --- 1. giro normale
  {const f=fake({batches:[[rem('A',1),rem('A',2,'j2'),rem('B',1)]],subs:[sub(1,'A'),sub(2,'A','fcm.googleapis.com'),sub(3,'B','updates.push.services.mozilla.com')]});
    const out=await run(f.deps);
    ok(out.due===3&&out.sent===5&&out.gone===0&&out.retry===0,'3 promemoria, 5 notifiche (un utente ha due dispositivi): '+JSON.stringify(out));
    ok(f.log.finish.length===1&&f.log.finish[0].done.length===3&&f.log.finish[0].retry.length===0,'tutti e 3 segnati come mandati, in una chiamata sola');
    ok(JSON.stringify(f.log.finish[0].done[1])==='{"u":"A","s":"2026-12-08T05:02:00+00:00","k":"j2"}','con utente, ora e tipo giusti');
    const p=f.log.sent[0].payload;ok(p.title==='Turno A1'&&p.body==='Inizia tra 1 ora.'&&p.tag==='w-2026-12-08T05:01:00+00:00'&&p.url==='./','la notifica ha titolo, testo, etichetta e indirizzo come prima');
    ok(f.log.ok.sort().join()==='1,2,3'&&f.log.drop.length===0,'i 3 dispositivi risultano raggiunti, nessuno tolto');
    ok(f.log.subsAsked.length===1&&f.log.subsAsked[0].sort().join()==='A,B','i dispositivi vengono chiesti una volta sola per tutti gli utenti');
    ok(f.log.claims.join()==='200','ne prende in carico al massimo 200 per volta');}

  // --- 2. dispositivi che non esistono più, errori passeggeri, errori definitivi
  {const f=fake({batches:[[rem('A',1),rem('B',1),rem('C',1),rem('D',1),rem('E',1),rem('F',1)]],
      subs:[sub(1,'A'),sub(2,'A'),sub(3,'B'),sub(4,'C'),sub(5,'D'),sub(6,'D'),sub(7,'E'),sub(8,'F','sito-qualsiasi.example')],
      send:s=>{if(s.id===2||s.id===3)throw err(410);if(s.id===4)throw err(503);if(s.id===5)throw new Error('rete');if(s.id===7)throw err(403);}});
    const out=await run(f.deps),fin=f.log.finish[0],U=a=>a.map(x=>x.u).sort().join();
    ok(out.sent===2&&out.gone===3&&out.retry===1,'2 arrivate, 3 dispositivi da togliere, 1 promemoria da riprovare: '+JSON.stringify(out));
    ok(U(fin.retry)==='C','da riprovare: solo quello il cui unico dispositivo ha dato un errore passeggero (503)');
    ok(U(fin.done)==='A,B,D,E,F','fatti: arrivato a un dispositivo su due (A, D), dispositivo sparito (B), rifiutato (E), indirizzo non valido (F)');
    ok(f.log.drop.sort().join()==='2,3,8','tolti i due dispositivi spariti (410) e quello con l\'indirizzo non valido; non quello rifiutato (403)');
    ok(!f.log.sent.some(x=>x.id===8),'all\'indirizzo non valido non viene mandato niente');}
  {const f=fake({batches:[[rem('A',1),rem('Z',1)]],subs:[sub(1,'A')],send:()=>{throw err(429);}});
    const out=await run(f.deps);
    ok(out.retry===1&&f.log.finish[0].retry[0].u==='A'&&f.log.finish[0].done[0].u==='Z','"troppe richieste" (429) è passeggero; chi non ha dispositivi è fatto subito');}

  // --- 3. in parallelo, con un tempo massimo
  {let cur=0,max=0;const subs=[],rems=[];for(let i=0;i<60;i++){subs.push(sub(i+1,'U'+i));rems.push(rem('U'+i,1));}
    const f=fake({batches:[rems],subs,send:async()=>{cur++;max=Math.max(max,cur);await sleep(30);cur--;}});
    const t0=Date.now(),out=await run(f.deps),ms=Date.now()-t0;
    ok(out.sent===60&&max===25,'60 notifiche: 25 alla volta, non una dopo l\'altra (insieme al massimo '+max+')');
    ok(ms<600,'in '+ms+' ms invece di 1800');}
  {const f=fake({batches:[[rem('A',1),rem('B',1)]],subs:[sub(1,'A'),sub(2,'B')],send:s=>s.id===1?new Promise(()=>{}):undefined});
    const t0=Date.now(),out=await run(f.deps,{pushMs:150}),ms=Date.now()-t0;
    ok(out.sent===1&&out.retry===1&&f.log.finish[0].retry[0].u==='A','un servizio che non risponde: quel promemoria si riprova, l\'altro arriva');
    ok(ms>=150&&ms<1500,'e dopo il tempo massimo si va avanti ('+ms+' ms)');
    ok(f.log.sent[0].ms===150,'il tempo massimo viene passato anche a chi manda');}

  // --- 4. tempo a disposizione e più gruppi
  {let t=0;const subs=[],rems=[];for(let i=0;i<10;i++){subs.push(sub(i+1,'U'+i));rems.push(rem('U'+i,1));}
    const f=fake({batches:[rems,[rem('X',1)]],subs,now:()=>t,send:async()=>{t+=4000;}});
    const out=await run(f.deps,{parallel:1,batch:10,budgetMs:10000});
    ok(out.sent===3&&out.retry===7,'finito il tempo (10 secondi), quelli non ancora partiti restano per il giro dopo: '+JSON.stringify(out));
    ok(f.log.claims.length===1,'e non ne prende in carico altri');}
  {const f=fake({batches:[[rem('A',1),rem('A',2),rem('A',3)],[rem('A',4),rem('A',5),rem('A',6)],[rem('A',7)]],subs:[sub(1,'A')]});
    const out=await run(f.deps,{batch:3});
    ok(out.due===7&&out.sent===7&&f.log.claims.length===3&&f.log.finish.length===3,'se il gruppo è pieno ne prende un altro, finché ce ne sono: '+JSON.stringify(out));}
  {const f=fake({batches:[]});const out=await run(f.deps);
    ok(out.due===0&&f.log.finish.length===0&&f.log.subsAsked.length===0,'niente da mandare: non chiede altro al database');}

  // --- 5. quando il database non risponde
  {const f=fake({batches:[[rem('A',1),rem('B',1)]],subs:'errore'});let e='';try{await run(f.deps);}catch(x){e=x.message;}
    ok(e==='database giù'&&f.log.finish.length===1&&f.log.finish[0].retry.length===2&&f.log.finish[0].done.length===0,'non si riesce a leggere i dispositivi: i promemoria presi tornano liberi e l\'errore viene segnalato');}
  {const f=fake({batches:[]});f.deps.claim=async()=>{throw new Error('claim fallita');};let e='';try{await run(f.deps);}catch(x){e=x.message;}
    ok(e==='claim fallita'&&f.log.finish.length===0,'non si riesce a prenderli in carico: errore, niente altro');}

  // --- 6. indirizzi accettati (la stessa regola di push_endpoint_ok nel database)
  {const yes=['https://web.push.apple.com/QGk3abc','https://fcm.googleapis.com/fcm/send/dXyz:APA91b','https://jmt17.google.com/fcm/send/abc','https://updates.push.services.mozilla.com/wpush/v2/gAAAA','https://wns2-par02p.notify.windows.com/w/?token=BQYAAAD%2f'],
      no=['http://fcm.googleapis.com/fcm/send/abc','https://sito.example/fcm.googleapis.com/x','https://fcm.googleapis.com.sito.example/x','https://fintogoogle.com/x','https://fcm.googleapis.com@sito.example/x','https://utente@fcm.googleapis.com/x','https://fcm.googleapis.com:8443/x','https://169.254.169.254/latest/','https://localhost/x','','non un indirizzo','https://web.push.apple.com/'+'a'.repeat(1000)];
    ok(yes.every(endpointOk),'accettati: Apple, Google, Mozilla, Microsoft');
    ok(!no.some(endpointOk),'rifiutati: senza https, altri siti, nomi simili, trucchi con chiocciola e porta, indirizzi interni ('+no.filter(endpointOk).join(' ')+')');}
  {const seen=[];await pool([1,2,3,4,5],2,async x=>{await sleep(5);seen.push(x);});ok(seen.length===5,'pool: tutti gli elementi, anche con gruppi piccoli');await pool([],3,async()=>{});ok(true,'pool: elenco vuoto');}

  // --- 7. le due funzioni vere (index.ts), con un Supabase e un web-push finti al posto dei pacchetti "npm:"
  {const fs=require('fs'),os=require('os');const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'myturn-fn-'));
    fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}');
    fs.writeFileSync(path.join(tmp,'stub.js'),'const F=globalThis.__fake;export default {setVapidDetails:(...a)=>{F.vapid=a;},sendNotification:(s,p,o)=>F.send(s,p,o)};export const createClient=(...a)=>{F.client=a;return F.sb;};');
    // W: il mondo finto. answer(chiamata) dà la risposta del database; send(...) decide come va un invio; calls = le chiamate fatte
    const W={answer:()=>null,send:async()=>{},calls:[],sent:[]};
    const q=c=>{const o={then:(res,rej)=>Promise.resolve(W.answer(c)||{data:null,error:null}).then(res,rej)};
      for(const m of ['select','in','eq','update','delete'])o[m]=(...x)=>{const c2={...c,[m]:x};if(m!=='select'&&m!=='update'&&m!=='delete')W.calls.push(c2);return q(c2);};return o;};
    globalThis.__fake={vapid:null,client:null,send:async(s,p,o)=>{W.sent.push({s,p,o});return W.send(s,p,o);},
      sb:{from:t=>q({from:t}),rpc:(n,x)=>{const c={rpc:n,args:x};W.calls.push(c);return q(c);},auth:{getUser:async jwt=>({data:{user:jwt==='buono'?{id:'A'}:null}})}}};
    globalThis.Deno={env:{get:k=>'env:'+k},serve:h=>{globalThis.__fake.handler=h;}};
    const load=async fn=>{const dir=path.join(tmp,fn);fs.mkdirSync(dir);const src=path.join(__dirname,'..','supabase','functions',fn);
      for(const f of fs.readdirSync(src))fs.writeFileSync(path.join(dir,f),fs.readFileSync(path.join(src,f),'utf8').replace(/from "npm:[^"]+"/g,'from "../stub.js"'));
      await import(path.join(dir,'index.ts'));return globalThis.__fake.handler;};
    const reset=(answer,send)=>{W.answer=answer;W.send=send||(async()=>{});W.calls=[];W.sent=[];};
    const cfg=[{k:'cron_secret',v:'segreto'},{k:'vapid_subject',v:'https://esempio.it/'},{k:'vapid_public',v:'PUB'},{k:'vapid_private',v:'PRIV'}];
    const call=(h,headers,method='POST')=>h(new Request('https://x/functions/v1/prova',{method,headers,body:method==='POST'?'{"title":"Prova","body":"Funziona"}':undefined}));

    const h=await load('send-reminders');ok(typeof h==='function','send-reminders/index.ts si carica e si mette in ascolto');
    ok(globalThis.__fake.client[0]==='env:SUPABASE_URL'&&globalThis.__fake.client[1]==='env:SUPABASE_SERVICE_ROLE_KEY','usa l\'indirizzo e la chiave del server presi dall\'ambiente');
    const rows=[sub(1,'A'),sub(2,'B'),sub(3,'B','sito-qualsiasi.example')];let claimed=0;
    const normal=c=>{if(c.from==='app_config')return{data:cfg,error:null};
      if(c.rpc==='claim_reminders')return claimed++?{data:[],error:null}:{data:[rem('A',1),rem('B',1)],error:null};
      if(c.from==='push_subs'&&c.select&&c.in)return{data:rows.filter(x=>c.in[1].includes(x.user_id)),error:null};return{data:null,error:null};};
    reset(normal,async s=>{if(s.endpoint.endsWith('-2'))throw Object.assign(new Error('gone'),{statusCode:410});});
    let r=await call(h,{'x-cron-secret':'sbagliato'});
    ok(r.status===401&&!W.calls.some(c=>c.rpc)&&!W.sent.length,'senza il segreto giusto: rifiutata, e non tocca i promemoria');
    r=await call(h,{'x-cron-secret':'segreto'});const j=await r.json();
    ok(r.status===200&&j.due===2&&j.sent===1&&j.gone===2&&j.retry===0,'con il segreto: risponde con i conti del giro '+JSON.stringify(j));
    ok(JSON.stringify(globalThis.__fake.vapid)==='["https://esempio.it/","PUB","PRIV"]','firma le notifiche con le chiavi lette dal database');
    const rpcs=W.calls.filter(c=>c.rpc);ok(rpcs[0].rpc==='claim_reminders'&&rpcs[0].args.p_limit===200,'prende in carico con claim_reminders(200)');
    const fin=rpcs.find(c=>c.rpc==='finish_reminders');ok(fin&&fin.args.p_done.length===2&&fin.args.p_retry.length===0&&fin.args.p_done[0].u==='A','e chiude con finish_reminders(mandati, da riprovare)');
    ok(W.sent.length===2&&W.sent[0].o.TTL===3600&&W.sent[0].o.urgency==='high'&&W.sent[0].o.timeout===7000&&W.sent[0].s.keys.p256dh==='p'&&W.sent[0].s.endpoint===rows[0].endpoint,'manda con le stesse opzioni di prima, più il tempo massimo');
    const up=W.calls.find(c=>c.from==='push_subs'&&c.update),del=W.calls.find(c=>c.from==='push_subs'&&c.delete);
    ok(up&&up.in[0]==='id'&&up.in[1].join()==='1'&&typeof up.update[0].last_ok==='string','segna il dispositivo raggiunto');
    ok(del&&del.in[0]==='id'&&del.in[1].slice().sort().join()==='2,3','toglie quello sparito e quello con l\'indirizzo non valido');
    reset(c=>c.from==='app_config'?{data:cfg,error:null}:c.rpc?{data:null,error:{message:'funzione mancante'}}:{data:null,error:null});
    r=await call(h,{'x-cron-secret':'segreto'});
    ok(r.status===500&&(await r.text())==='funzione mancante','se il database dà errore risponde 500 con il messaggio (lo vede solo il cron)');

    const hp=await load('push-test');ok(typeof hp==='function','push-test/index.ts si carica');
    const mine=[sub(1,'A'),sub(2,'A','sito-qualsiasi.example'),sub(3,'A','fcm.googleapis.com')];
    reset(c=>{if(c.from==='app_config')return{data:cfg,error:null};if(c.from==='push_subs'&&c.select)return{data:mine,error:null};return{data:null,error:null};},async s=>{if(s.endpoint.endsWith('-3'))throw Object.assign(new Error('gone'),{statusCode:404});});
    r=await call(hp,{authorization:'Bearer cattivo'});ok(r.status===401&&!W.sent.length,'push-test senza accesso: rifiutata');
    r=await call(hp,{},'OPTIONS');ok(r.status===200&&r.headers.get('access-control-allow-origin')==='*','risponde alla domanda preliminare del browser');
    r=await call(hp,{authorization:'Bearer buono'});const jp=await r.json();
    ok(r.status===200&&jp.sent===1&&jp.devices===3,'con l\'accesso: manda la prova e dice a quanti dispositivi è arrivata '+JSON.stringify(jp));
    ok(W.sent.length===2&&W.sent.every(x=>x.o.timeout===8000&&x.o.TTL===600)&&JSON.parse(W.sent[0].p).title==='Prova','solo agli indirizzi validi, con il tempo massimo');
    const dels=W.calls.filter(c=>c.from==='push_subs'&&c.delete&&c.eq).map(c=>c.eq[1]).sort().join();
    ok(dels==='2,3','e toglie il dispositivo con l\'indirizzo non valido e quello sparito ('+dels+')');
    fs.rmSync(tmp,{recursive:true,force:true});}

  console.log(fail?'\n'+fail+' FALLITI':'\ntutto ok');process.exit(fail?1:0);
})().catch(e=>{console.error('ERRORE',e);process.exit(1);});
