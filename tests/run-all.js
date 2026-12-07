// Lancia le prove del progetto e dice quali passano. È quello che gira su GitHub a ogni pubblicazione
// (.github/workflows/prove.yml); in locale basta `node tests/run-all.js`.
//
//   node tests/run-all.js                 tutte, tranne quelle lente
//   node tests/run-all.js --all           anche quelle lente (23 lingue a 320 px: una decina di minuti)
//   node tests/run-all.js sync startup    solo quelle il cui nome contiene una di queste parole
//   node tests/run-all.js --jobs 3        quante insieme (di solito 2)
//   node tests/run-all.js --update        riscrive i risultati attesi in tests/expected/ (dopo aver controllato che il nuovo risultato è giusto)
//   node tests/run-all.js --list          le elenca e basta
//
// Tre modi di decidere se una prova passa:
//   - le prove nuove stampano righe "ok"/"FAIL" ed escono con 1 se qualcosa non va: basta quello;
//   - `expect`: nell'uscita deve esserci una certa riga;
//   - `golden`: l'uscita, tolte date e tempi, deve essere uguale a tests/expected/NOME.txt. Serve per le prove più
//     vecchie, che stampano quello che vedono senza giudicarlo: se l'app cambia comportamento la differenza salta fuori,
//     e se il cambiamento è voluto si rilancia con --update.
// Il server su 8765 lo avvia questa prova, se non c'è già. Una prova fallita viene rilanciata una volta: se la seconda
// volta passa viene segnata "al secondo tentativo" (succede quando la macchina è lenta).
const cp=require('child_process'),fs=require('fs'),path=require('path'),os=require('os'),http=require('http');
const ROOT=path.join(__dirname,'..'),EXP=path.join(__dirname,'expected');
const args=process.argv.slice(2),flag=f=>args.includes(f);
const ji=args.indexOf('--jobs'),JOBS=ji>=0?Math.max(1,+args[ji+1]||1):2;
const words=args.filter((a,i)=>!a.startsWith('--')&&args[i-1]!=='--jobs');

const node=(f,...a)=>[process.execPath,path.join('tests',f),...a];
const TESTS=[
  {n:'release-check',cmd:[process.execPath,path.join('tools','release.js'),'--check']},
  {n:'time-and-data',cmd:node('time-and-data.js')},{n:'startup',cmd:node('startup.js')},{n:'security-policy',cmd:node('security-policy.js')},
  {n:'offline-update',cmd:node('offline-update.js')},{n:'beta',cmd:node('beta.js')},{n:'reminders-send',cmd:node('reminders-send.js')},
  {n:'auth-onboarding',cmd:node('auth-onboarding.js')},{n:'sync',cmd:node('sync.js')},{n:'native-shell',cmd:node('native-shell.js')},
  {n:'alarms',cmd:node('alarms.js')},{n:'rotations-stats',cmd:node('rotations-stats.js')},
  {n:'business-team',cmd:node('business-team.js')},{n:'business-shifts',cmd:node('business-shifts.js')},
  {n:'schedule-import',cmd:node('schedule-import.js')},{n:'payslip-models',cmd:node('payslip-models.js')},{n:'payslip-countries',cmd:node('payslip-countries.js')},
  {n:'holidays-states',cmd:node('holidays-states.js'),expect:/^tutto ok/m},
  {n:'tour-all-languages',cmd:node('tour-all-languages.js'),expect:/^bad \[\] errors \[\]$/m},
  {n:'onboarding',cmd:node('onboarding.js'),golden:1},{n:'tools-sheets',cmd:node('tools-sheets.js'),golden:1},{n:'payslip-sheet',cmd:node('payslip-sheet.js'),golden:1},
  {n:'editor-labels',cmd:node('editor-labels.js'),golden:1},{n:'account-reminders',cmd:node('account-reminders.js'),golden:1},
  {n:'tour-first-run',cmd:node('tour-first-run.js'),golden:1,mask:[[/"(hole|bub)":\[[^\]]*\]/g,'"$1":[…]']]},
  {n:'site-files',cmd:node('site-files.js'),skipIf:/^saltata/m},
  // le tre prove del database usano lo stesso database di prova: una dopo l'altra, in un'unica voce
  {n:'sql',cmd:['bash','-c','for f in turni-squadra turni-pronti promemoria; do echo "== $f"; bash tests/sql/run.sh tests/sql/$f.sql || exit 1; done'],sql:1},
  // 23 lingue a 320 px: ogni lingua deve dire "errors 0". (Le schermate "with issues" sono righe che scorrono di lato, volute.)
  {n:'all-languages-320',cmd:node('all-languages-320.js'),slow:1,check:o=>{const l=o.split('\n').filter(x=>/ errors \d+ /.test(x));return l.length===23&&l.every(x=>/ errors 0 /.test(x))?null:'attese 23 lingue con "errors 0", trovate '+l.filter(x=>/ errors 0 /.test(x)).length+' su '+l.length;}},
];
// quello che cambia a ogni lancio senza voler dire niente: orari, date, durate
const norm=(s,mask)=>{s=s.replace(/\r/g,'').replace(/\b1[6-9]\d{11}\b/g,'<ora>').replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})/g,'<data>').replace(/\b\d+ ?ms\b/g,'<ms>');
  for(const [re,to] of mask||[])s=s.replace(re,to);return s.split('\n').map(l=>l.replace(/\s+$/,'')).join('\n').trim()+'\n';};
const pick=TESTS.filter(t=>words.length?words.some(w=>t.n.includes(w)):flag('--all')||!t.slow);
if(flag('--list')){for(const t of TESTS)console.log(t.n.padEnd(22)+(t.golden?'golden  ':t.expect?'expect  ':'        ')+(t.slow?'lenta':''));process.exit(0);}

const OUT=process.env.OUT||path.join(os.tmpdir(),'myturn-tests');fs.mkdirSync(path.join(OUT,'logs'),{recursive:true});
const env={...process.env,OUT};
function run(t){return new Promise(res=>{const t0=Date.now();let out='';
    const c=cp.spawn(t.cmd[0],t.cmd.slice(1),{cwd:ROOT,env});const kill=setTimeout(()=>{out+='\n[interrotta dopo 25 minuti]\n';c.kill('SIGKILL');},25*60000);
    c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);
    c.on('error',e=>{clearTimeout(kill);res({code:-1,out:String(e),ms:Date.now()-t0});});
    c.on('close',code=>{clearTimeout(kill);res({code,out,ms:Date.now()-t0});});});}
// null = passata; altrimenti il motivo
function judge(t,r){const o=r.out;
  if(t.skipIf&&t.skipIf.test(o))return 'SALTATA';
  if(t.sql&&/^saltata/m.test(o)&&!/^ok /m.test(o))return 'SALTATA';
  if(r.code!==0)return 'è uscita con codice '+r.code;
  const bad=o.split('\n').filter(l=>/^\s*FAIL\b/.test(l)||/^ERR(ORE)? /.test(l)||/ERROR:/.test(l)||/errors \[\s*[^\]\s]/.test(l));
  if(bad.length)return bad.length+' righe di errore, la prima: '+bad[0].trim().slice(0,200);
  if(t.sql&&!/^ok /m.test(o))return 'nessun controllo eseguito';
  if(t.expect&&!t.expect.test(o))return 'manca la riga attesa '+t.expect;
  if(t.check){const m=t.check(o);if(m)return m;}
  if(t.golden){const f=path.join(EXP,t.n+'.txt'),now=norm(o,t.mask);
    if(flag('--update')){fs.mkdirSync(EXP,{recursive:true});fs.writeFileSync(f,now);return null;}
    if(!fs.existsSync(f))return 'manca tests/expected/'+t.n+'.txt (crealo con --update)';
    const want=fs.readFileSync(f,'utf8');if(want!==now){const a=want.split('\n'),b=now.split('\n'),d=[];
      for(let i=0;i<Math.max(a.length,b.length)&&d.length<12;i++)if(a[i]!==b[i])d.push('   riga '+(i+1)+'\n     attesa: '+String(a[i]).slice(0,220)+'\n     adesso: '+String(b[i]).slice(0,220));
      return 'risultato diverso da tests/expected/'+t.n+'.txt\n'+d.join('\n');}}
  return null;}

// il server per le prove che aprono http://localhost:8765 (se non c'è già)
function ensureServer(){return new Promise(res=>{const probe=http.get('http://localhost:8765/version.json',r=>{r.resume();res(null);});
    probe.on('error',()=>{require('./site-server.js').start({a:ROOT},8765).then(s=>res(s),e=>{console.error('Non riesco ad avviare il server su 8765: '+e.message);process.exit(1);});});});}

(async()=>{const srv=await ensureServer();const t0=Date.now(),results=[];let next=0;
  console.log(pick.length+' prove, '+JOBS+' alla volta'+(srv?' (server avviato su 8765)':' (uso il server già acceso su 8765)')+'\n');
  const worker=async()=>{for(;;){const t=pick[next++];if(!t)return;
      let r=await run(t),why=judge(t,r),again=false;
      if(why&&why!=='SALTATA'&&!flag('--update')){const r2=await run(t),why2=judge(t,r2);if(!why2){again=true;r=r2;why=null;}else{r=r2;why=why2;}}
      fs.writeFileSync(path.join(OUT,'logs',t.n+'.log'),r.out);
      const n=(r.out.match(/^\s*ok\b/gm)||[]).length;
      console.log((why==='SALTATA'?'saltata ':why?'FALLITA ':'ok      ')+t.n.padEnd(22)+String(Math.round(r.ms/1000)).padStart(4)+' s'+(n?'  '+n+' controlli':'')+(again?'  (al secondo tentativo)':''));
      results.push({t,why,again,out:r.out});}};
  await Promise.all(Array.from({length:JOBS},worker));
  if(srv)await srv.stop();
  const failed=results.filter(r=>r.why&&r.why!=='SALTATA'),skipped=results.filter(r=>r.why==='SALTATA');
  for(const r of failed){console.log('\n──── '+r.t.n+': '+r.why);console.log(r.out.trim().split('\n').slice(-25).map(l=>'   | '+l.slice(0,240)).join('\n'));}
  console.log('\n'+(failed.length?failed.length+' prove FALLITE: '+failed.map(r=>r.t.n).join(', '):'tutte le prove passano')+' ('+(results.length-failed.length-skipped.length)+' passate'
    +(skipped.length?', '+skipped.length+' saltate: '+skipped.map(r=>r.t.n).join(', '):'')+(results.some(r=>r.again)?', al secondo tentativo: '+results.filter(r=>r.again).map(r=>r.t.n).join(', '):'')+') in '+Math.round((Date.now()-t0)/1000)+' s. Uscite complete in '+path.join(OUT,'logs'));
  if(flag('--update'))console.log('Risultati attesi riscritti in tests/expected/: controlla le differenze con git diff prima di salvarle.');
  process.exit(failed.length?1:0);})();
