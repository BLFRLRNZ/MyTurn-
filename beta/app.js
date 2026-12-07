/* MyTurn – il codice dell'app. La pagina (index.html) contiene solo l'HTML e il CSS e carica questo file.
   Tutto sta dentro una funzione: niente è globale, tranne window.myturnDebug (per le prove).
   Le parti usate di rado stanno in file a parte, caricati quando servono (vedi "parti caricate quando servono"). */
(function(){
"use strict";
const $=id=>document.getElementById(id);
/* avvio: se countries.js non è arrivato ci si ferma qui con l'avviso #boot (aprire senza i paesi rimetterebbe "Italia" nelle impostazioni).
   La pagina resta nascosta finché c'è #boot (regola CSS con :has): lo si toglie dopo il primo disegno, in fondo a questo file,
   così la pagina compare tutta insieme e nella lingua giusta, invece di mostrare prima le caselle vuote e poi spostarle. */
if(!window.MYTURN_COUNTRIES){document.documentElement.classList.add("bootfail");return;}
try{sessionStorage.removeItem("myturn-boot");}catch(e){}
/* La versione di prova (…/beta/, la prepara tools/beta.js) vive sullo stesso indirizzo di quella vera, quindi il browser
   le dà lo stesso posto dove salvare. Perché non tocchi i dati veri, tutto quello che salva ha "beta:" davanti al nome:
   da qui in giù `localStorage` è una copia che lo aggiunge da sé, e il resto del codice scrive "myturn-…" come sempre.
   Se il browser non lascia salvare niente, leggere dà "vuoto" e scrivere dà errore (lo raccoglie saveLocal, che avvisa). */
const BETA=/\/beta\/(index\.html)?$/.test(location.pathname);
const localStorage=(()=>{let L=null;try{L=window.localStorage;}catch(e){}
  if(!L)return{getItem:()=>null,setItem:()=>{throw new Error("localStorage");},removeItem:()=>{}};
  return BETA?{getItem:k=>L.getItem("beta:"+k),setItem:(k,v)=>L.setItem("beta:"+k,v),removeItem:k=>L.removeItem("beta:"+k)}:L;})();
/* informativa privacy e condizioni d'uso (pagine del sito, in italiano e in inglese) */
const SITE="https://blfrlrnz.github.io/MyTurn-/";
/* le pagine sono pronte in _bozze/ (non pubblicate): manca l'email di contatto. Quando c'è, spostarle nella cartella
   principale e mettere LEGAL_READY=true: compaiono i collegamenti in Impostazioni, Account e registrazione */
const LEGAL_READY=false;
const legalURL=page=>(NATIVE?SITE:"")+page+".html?lang="+(LANG==="it"?"it":"en");
function legalLinks(){document.querySelectorAll(".legal").forEach(e=>e.hidden=!LEGAL_READY);document.querySelectorAll(".lgP").forEach(a=>a.href=legalURL("privacy"));document.querySelectorAll(".lgT").forEach(a=>a.href=legalURL("termini"));}
/* app per iPhone e Android (Capacitor): stesse pagine, con i plugin nativi in CAP */
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const CAP=NATIVE&&Capacitor.Plugins||{};
if(NATIVE)document.documentElement.classList.add("native",Capacitor.getPlatform());
const pad=n=>String(n).padStart(2,"0");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const keyOf=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const dateOf=k=>{const p=k.split("-");return new Date(+p[0],+p[1]-1,+p[2]);};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
let WS=1; // primo giorno della settimana: 1 lunedì, 0 domenica (dal profilo del paese)
const monday=d=>addDays(d,-((d.getDay()-WS+7)%7));
const weekOrder=()=>[0,1,2,3,4,5,6].map(i=>(WS+i)%7);
const toMin=t=>{const p=t.split(":");return +p[0]*60+ +p[1];};
const hm=d=>pad(d.getHours())+":"+pad(d.getMinutes());
const APP="MyTurn";
/* ---------- lingua e formati ---------- */
const I18N=window.MYTURN_I18N=window.MYTURN_I18N||{};
const LANGS={it:{n:"Italiano",loc:"it-IT"},en:{n:"English",loc:"en-GB"},fr:{n:"Français",loc:"fr-FR"},de:{n:"Deutsch",loc:"de-DE"},es:{n:"Español",loc:"es-ES"},pt:{n:"Português",loc:"pt-PT"},"pt-BR":{n:"Português (Brasil)",loc:"pt-BR"},
  nl:{n:"Nederlands",loc:"nl-NL"},pl:{n:"Polski",loc:"pl-PL"},ro:{n:"Română",loc:"ro-RO"},bg:{n:"Български",loc:"bg-BG"},hr:{n:"Hrvatski",loc:"hr-HR"},
  cs:{n:"Čeština",loc:"cs-CZ"},da:{n:"Dansk",loc:"da-DK"},et:{n:"Eesti",loc:"et-EE"},fi:{n:"Suomi",loc:"fi-FI"},el:{n:"Ελληνικά",loc:"el-GR"},
  hu:{n:"Magyar",loc:"hu-HU"},lv:{n:"Latviešu",loc:"lv-LV"},lt:{n:"Lietuvių",loc:"lt-LT"},sk:{n:"Slovenčina",loc:"sk-SK"},sl:{n:"Slovenščina",loc:"sl-SI"},sv:{n:"Svenska",loc:"sv-SE"}};
/* formati locali del paese quando la lingua vi è parlata (es. tedesco in Svizzera, spagnolo in Messico) */
const LOCS={it:"IT CH SM",en:"GB IE MT US CA AU NZ",fr:"FR BE CH LU MC CA",de:"DE AT CH LI LU BE",es:"ES MX AR US",pt:"PT BR",nl:"NL BE",pl:"PL",ro:"RO",bg:"BG",hr:"HR",cs:"CZ",da:"DK",et:"EE",fi:"FI",el:"GR CY",hu:"HU",lv:"LV",lt:"LT",sk:"SK",sl:"SI",sv:"SE FI"};
function setLoc(){let c="";try{c=S.settings.country||"";}catch(e){}LOC=LANG.includes("-")?LANGS[LANG].loc:c&&(LOCS[LANG]||"").split(" ").includes(c)?LANG+"-"+c:LANGS[LANG].loc;}
let LANG="it",LOC="it-IT",CUR="EUR";
try{const l=localStorage.getItem("myturn-lang");if(l&&LANGS[l])LANG=l;}catch(e){}
LOC=LANGS[LANG].loc;
const fill=(r,v)=>v?String(r).replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null?v[k]:m):r;
/* una chiave può avere un contesto dopo "|" (es. "Annulla|undo"): in italiano si mostra senza */
function t(s,v){let r=s;if(LANG!=="it"){const d=I18N[LANG];if(d&&d[s]!=null){r=d[s];if(typeof r==="object")r=r.other;}}if(r===s&&s.indexOf("|")>0)r=s.slice(0,s.indexOf("|"));return fill(r,v);}
/* plurale: in italiano basta uno/altri; le altre lingue possono dare {one,few,many,other} */
function tn(n,one,other,v){v=Object.assign({n:typeof n==="number"?n.toLocaleString(LOC):n},v);
  if(LANG==="it")return fill(n===1?one:other,v);
  const d=I18N[LANG]||{},e=d[other];
  if(e&&typeof e==="object"){let c="other";try{c=new Intl.PluralRules(LOC).select(n);}catch(x){}return fill(e[c]||e.other,v);}
  if(n===1&&d[one]!=null)return fill(d[one],v);
  return fill(e!=null?e:(n===1?one:other),v);}
let MONTHS,MON3,DAYS,D3;
const df=(d,o)=>new Intl.DateTimeFormat(LOC,o).format(d);
function setNames(){
  /* nome del mese "da solo" (al nominativo): in greco, polacco ecc. il mese dentro una data cambia forma */
  MONTHS=[...Array(12)].map((_,i)=>{const d=new Date(2026,i,1);try{const p=new Intl.DateTimeFormat(LOC,{month:"long",year:"numeric"}).formatToParts(d).find(x=>x.type==="month");if(p)return p.value;}catch(e){}return df(d,{month:"long"});});
  MON3=[...Array(12)].map((_,i)=>df(new Date(2026,i,1),{month:"short"}).replace(/\.$/,""));
  DAYS=[...Array(7)].map((_,i)=>df(new Date(2026,10,1+i),{weekday:"long"}));
  D3=[...Array(7)].map((_,i)=>df(new Date(2026,10,1+i),{weekday:"short"}).replace(/\.$/,""));}
setNames();
const fDM=d=>df(d,{day:"numeric",month:"long"});
const fDMs=d=>df(d,{day:"numeric",month:"short"});
const fDMY=d=>df(d,{day:"numeric",month:"short",year:"numeric"});
const fDMYl=d=>df(d,{day:"numeric",month:"long",year:"numeric"});
const fWDM=d=>df(d,{weekday:"long",day:"numeric",month:"long"});
const fWDd=d=>D3[d.getDay()]+" "+d.getDate();
function fRange(a,b,o){try{const f=new Intl.DateTimeFormat(LOC,o);if(f.formatRange)return f.formatRange(a,b);}catch(e){}return df(a,o)+" – "+df(b,o);}
const KIND={r:"Riposo",f:"Ferie",p:"Permesso",m:"Malattia"};
const KSHORT={r:"Riposo",f:"Ferie",p:"Perm.",m:"Mal."};
const kind=k=>t(KIND[k]),kshort=k=>t(KSHORT[k]);
/* Le ore si scrivono "ore:minuti" (7:30 e non 7,5; 0:52 e non 0,87): si leggono senza fare conti e occupano lo stesso
   spazio. numTxt() resta per i numeri che non sono ore (le percentuali delle maggiorazioni). hmin() è la forma per le frasi
   ("9 h 30 min"), la stessa del conto alla rovescia del prossimo turno. */
const numTxt=n=>(Math.round(n*100)/100).toLocaleString(LOC,{maximumFractionDigits:2});
const hrs=n=>{const m=Math.round(Math.abs(n)*60),h=Math.floor(m/60),r=m%60;return(n<0&&m?"−":"")+h.toLocaleString(LOC)+(r?":"+pad(r):"");};
const hmin=n=>{const m=Math.max(0,Math.round(n*60)),h=Math.floor(m/60),r=m%60;return h?(r?t("{h} h {m} min",{h,m:r}):t("{h} h",{h})):t("{m} min",{m:r});};
const dU=n=>t("{n} g",{n:typeof n==="number"?n.toLocaleString(LOC):n});
const money=v=>v.toLocaleString(LOC,{style:"currency",currency:CUR});
const span=min=>{min=Math.max(0,Math.round(min));const h=Math.floor(min/60),m=min%60;
  return h>=24?t("{d} g {h} h",{d:Math.floor(h/24),h:h%24}):h?(m?t("{h} h {m} min",{h,m}):t("{h} h",{h})):t("{m} min",{m});};
/* regole del paese (per ora Italia; il punto 2 della scaletta le rende variabili) */
const RULES={rest:11,maxWeek:48,weeklyRest:24,nightFrom:22,nightTo:6};
const CTRYS=window.MYTURN_COUNTRIES||{};
const ctry=()=>CTRYS[S.settings.country]||CTRYS.IT||{n:{it:"Italia"},cur:"EUR",ws:1,rules:{},hol:[]};
const locName=n=>!n?"":typeof n==="string"?n:n[LANG]||n[LANG.split("-")[0]]||n.en||n[Object.keys(n)[0]];
/* nome del paese nella lingua dell'app: prima i nomi scritti a mano, poi quelli del browser */
function ctryName(c){const C=CTRYS[c];if(C&&C.n&&C.n[LANG])return C.n[LANG];try{const d=new Intl.DisplayNames([LOC],{type:"region"}).of(c);if(d&&d!==c)return d;}catch(e){}return C?ctryName(S.settings.country):c;}
/* limite settimanale di legge per l'anno in corso (alcuni paesi lo riducono anno per anno) */
function lawWeek(r){let w=r.maxWeek||48;const by=r.maxWeekBy||{},y=new Date().getFullYear();Object.keys(by).sort().forEach(k=>{if(y>=+k)w=by[k];});return w;}
function applyCountry(){const C=ctry(),r=C.rules||{},u=S.settings.rules||{};
  RULES.rest=r.rest||11;RULES.maxWeek=lawWeek(r);RULES.adv=!!r.adv;RULES.weeklyRest=r.weeklyRest||24;
  const nt=r.night||[22,6];RULES.nightFrom=nt[0];RULES.nightTo=nt[1];
  if(u.rest!=null)RULES.rest=u.rest;if(u.maxWeek!=null)RULES.maxWeek=u.maxWeek;if(u.nf!=null)RULES.nightFrom=u.nf;if(u.nt!=null)RULES.nightTo=u.nt;
  CUR=C.cur||"EUR";WS=C.ws==null?1:C.ws;setLoc();for(const k in holCache)delete holCache[k];}
const nightTxt=()=>pad(RULES.nightFrom)+"–"+pad(RULES.nightTo);
/* testi fissi della pagina: tradotti partendo dall'italiano originale */
const TX=new WeakMap();
function translateDom(){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){const p=n.parentNode;if(!p||p.closest("script,style,#boot"))continue;
    let o=TX.get(n);if(o==null){if(!n.nodeValue.trim())continue;o=n.nodeValue;TX.set(n,o);}
    const k=o.trim().replace(/\s+/g," ");n.nodeValue=o.match(/^\s*/)[0]+t(k)+o.match(/\s*$/)[0];}
  document.querySelectorAll("[placeholder],[aria-label],[title],[alt]").forEach(el=>{let m=TX.get(el);if(!m){m={};TX.set(el,m);}
    ["placeholder","aria-label","title","alt"].forEach(a=>{if(!el.hasAttribute(a))return;if(m[a]==null)m[a]=el.getAttribute(a);el.setAttribute(a,t(m[a]));});});
  document.documentElement.lang=LANG;}
const hosted=!!(window.claude&&window.claude.use);
const APP_VERSION="2.17.3";
const LOGO={arcs:[["M206.6 103.8A160 160 0 0 1 412.5 222.7","#7C7FFF"],["M412.5 289.3A160 160 0 0 1 206.6 408.2","#FFB61D"],["M148.9 374.9A160 160 0 0 1 148.9 137.1","#FF6B3D"]],hands:["M256 256L256.0 172.0","M256 256L308.0 286.0"]};
const LOGO_PDF="1 J 0.486 0.498 1.000 RG 48 w 206.6 103.8 m 249.7 89.8 296.7 94.8 336.0 117.4 c 375.3 140.1 403.1 178.4 412.5 222.7 c S 1.000 0.714 0.114 RG 48 w 412.5 289.3 m 403.1 333.6 375.3 371.9 336.0 394.6 c 296.7 417.2 249.7 422.2 206.6 408.2 c S 1.000 0.420 0.239 RG 48 w 148.9 374.9 m 115.2 344.6 96.0 301.3 96.0 256.0 c 96.0 210.7 115.2 167.4 148.9 137.1 c S 1 1 1 RG 30 w 256 256 m 256.0 172.0 l S 1 1 1 RG 30 w 256 256 m 308.0 286.0 l S 1 1 1 rg 278 256 m 278 268.2 268.2 278 256 278 c 243.8 278 234 268.2 234 256 c 234 243.8 243.8 234 256 234 c 268.2 234 278 243.8 278 256 c f";
function drawLogo(g,x,y,size){g.save();g.translate(x,y);g.scale(size/512,size/512);const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,"#1c1f2a");gr.addColorStop(1,"#0a0b10");g.fillStyle=gr;g.beginPath();if(g.roundRect)g.roundRect(0,0,512,512,118);else g.rect(0,0,512,512);g.fill();g.lineCap="round";g.lineWidth=48;LOGO.arcs.forEach(a=>{g.strokeStyle=a[1];g.stroke(new Path2D(a[0]));});g.strokeStyle="#fff";g.lineWidth=30;LOGO.hands.forEach(h=>g.stroke(new Path2D(h)));g.fillStyle="#fff";g.beginPath();g.arc(256,256,22,0,7);g.fill();g.restore();}

/* ---------- state ---------- */
const DEF={wd:8,sat:6,rate:0,presets:[{n:"Mattina",t:"06:00"},{n:"Pomeriggio",t:"14:00"},{n:"Notte",t:"22:00"}]};
const okT=t=>typeof t==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const MAX_PRESETS=12,MAX_LABELS=30,AL_MIN=[30,45,60,75,90,105,120,150,180];
const isK=k=>typeof k==="string"&&/^\d{4}-\d\d-\d\d$/.test(k);
const num=(v,lo,hi,dft)=>{v=+v;return v!==v||v<lo||v>hi?dft:Math.round(v*100)/100;};
function normSettings(s){s=s||{};const wd=num(s.wd,0.5,16,DEF.wd),sat=num(s.sat,0.5,16,DEF.sat);
  const o={wd,sat,rate:num(s.rate,0,9999,0),week:num(s.week,1,80,Math.round((5*wd+sat)*100)/100),ferie:num(s.ferie,0,80,0),perm:num(s.perm,0,400,0),
    bankFrom:isK(s.bankFrom)?s.bankFrom:"",bank0:num(s.bank0,-999,999,0),presets:[],cycle:[],labels:[],
    pOt:num(s.pOt,0,300,0),pNight:num(s.pNight,0,300,0),pSun:num(s.pSun,0,300,0),pHol:num(s.pHol,0,300,0),
    country:typeof s.country==="string"&&(window.MYTURN_COUNTRIES||{})[s.country]?s.country:"IT",region:typeof s.region==="string"?s.region.slice(0,8):"",patron:null,setup:s.setup?1:0,rules:null,
    rem:(r=>({on:r.on?1:0,min:[15,30,60,90,120,180].includes(+r.min)?+r.min:60,j2:r.j2===0?0:1,oc:r.oc===0?0:1}))(s.rem||{}),
    alarm:(a=>{const ok=(v,d)=>AL_MIN.includes(+v)?+v:d,ty=(o,d)=>({on:(o||{}).on===0?0:1,min:ok((o||{}).min,d)});return{on:a.on?1:0,m:ty(a.m,90),p:ty(a.p,60),n:ty(a.n,60)};})(s.alarm||{}),imp:(i=>({who:String(i.who||"").slice(0,60),map:Object.fromEntries(Object.entries(i.map&&typeof i.map==="object"?i.map:{}).filter(([k,v])=>k.length<=12&&/^(p\d{1,2}|[rfpmxt])$/.test(String(v))).slice(-40))}))(s.imp||{}),payLag:s.payLag?1:0,ocOn:s.ocOn?1:0,ocS:okT(s.ocS)?s.ocS:"20:00",ocD:num(s.ocD,0.5,24,12),ocPay:num(s.ocPay,0,9999,0),j2:null};
  /* secondo lavoro: nome, durata standard, paga oraria */
  const j=s.j2&&typeof s.j2==="object"?s.j2:{};o.j2={on:j.on?1:0,n:String(j.n||"").trim().slice(0,24),d:num(j.d,0.5,16,4),rate:num(j.rate,0,9999,0)};
  if(s.rules&&typeof s.rules==="object"){const r={};const a=num(s.rules.rest,0,24,null),b=num(s.rules.maxWeek,1,99,null),c=num(s.rules.nf,0,23,null),d=num(s.rules.nt,0,23,null);
    if(a!=null)r.rest=a;if(b!=null)r.maxWeek=b;if(c!=null)r.nf=c|0;if(d!=null)r.nt=d|0;if(Object.keys(r).length)o.rules=r;}
  if(s.patron&&typeof s.patron==="object"){if(typeof s.patron.c==="string")o.patron={c:s.patron.c.slice(0,40)};else if(/^\d\d-\d\d$/.test(s.patron.d))o.patron={d:s.patron.d,n:String(s.patron.n||"").slice(0,40)};}
  (Array.isArray(s.presets)?s.presets:[]).forEach(p=>{if(p&&okT(p.t)&&o.presets.length<MAX_PRESETS){const x={n:String(p.n||t("Turno")).trim().slice(0,16)||t("Turno"),t:p.t};const d=num(p.d,0.5,16,0);if(d)x.d=d;
    if(p.j===2||p.j==="2")x.j=2;else if(okT(p.t2)){x.t2=p.t2;const d2=num(p.d2,0.5,16,0);if(d2)x.d2=d2;}o.presets.push(x);}});
  if(o.presets.length&&o.presets.every(p=>p.j===2))delete o.presets[0].j;
  const seen=new Set();(Array.isArray(s.labels)?s.labels:[]).forEach(l=>{if(!l||o.labels.length>=MAX_LABELS)return;const id=String(l.id||"").slice(0,16),n=String(l.n||"").trim().slice(0,24);if(id&&n&&!seen.has(id)){seen.add(id);o.labels.push({id,n});}});
  if(!o.presets.length)o.presets=DEF.presets.map(p=>({n:t(p.n),t:p.t}));
  (Array.isArray(s.cycle)?s.cycle:[]).forEach(c=>{if(c&&o.cycle.length<12&&(c.v==="r"||/^p\d+$/.test(c.v)))o.cycle.push({v:c.v,c:num(c.c,1,14,1)|0||1});});
  return o;}
/* co = turno dell'azienda (MyTurn Business): {t: azienda, v: versione, n?: nota dell'azienda}. Non si cambia a mano. */
function coOf(e){const c=e&&e.co;if(!c||typeof c!=="object"||typeof c.t!=="string"||!c.t)return null;const o={t:c.t.slice(0,40),v:Math.max(0,Math.floor(+c.v||0))};if(c.n)o.n=String(c.n).slice(0,120);return o;}
function normEntry(e){if(!e||typeof e!=="object")return null;const n=String(e.n||"").slice(0,300),co=coOf(e);
  if(e.k==="w"&&okT(e.s)){const o={k:"w",s:e.s,ot:num(e.ot,-12,12,0),n};const d=num(e.d,0.5,16,0);if(d)o.d=d;
    if(okT(e.s2)){o.s2=e.s2;const d2=num(e.d2,0.5,16,0);if(d2)o.d2=d2;}
    if(Array.isArray(e.l)){const l=[...new Set(e.l.map(x=>String(x).slice(0,16)).filter(Boolean))].slice(0,8);if(l.length)o.l=l;}if(co)o.co=co;return o;}
  if(KIND[e.k]){const o={k:e.k,n};if(e.k==="p"){const h=num(e.h,0.5,16,0);if(h)o.h=h;}if(co)o.co=co;return o;}return null;}
function normDays(d){const o={};if(d&&typeof d==="object")for(const k in d){if(/^\d{4}-\d\d-\d\d$/.test(k)){const e=normEntry(d[k]);if(e)o[k]=e;}}return o;}
/* reperibilità {s,d,x: ore di intervento} e secondo lavoro {s,d,n}: un elenco a parte per giorno, così non toccano i conti del lavoro principale */
function normOc(m){const o={};if(m&&typeof m==="object")for(const k in m){const e=m[k];if(isK(k)&&e&&okT(e.s))o[k]={s:e.s,d:num(e.d,0.5,24,12),x:num(e.x,0,24,0)};}return o;}
function normJ2(m){const o={};if(m&&typeof m==="object")for(const k in m){const e=m[k];if(isK(k)&&e&&okT(e.s)){o[k]={s:e.s,d:num(e.d,0.5,16,4)};const n=String(e.n||"").slice(0,200);if(n)o[k].n=n;}}return o;}
const BPF=[["ot","bpOt"],["night","bpNight"],["fest","bpFest"],["ferie","bpFerie"],["perm","bpPerm"],["ferieRes","bpFerieRes"],["permRes","bpPermRes"],["gross","bpGross"],["net","bpNet"]];
function normBp(o){const r={};if(!o||typeof o!=="object")return r;
  for(const k in o){if(!/^\d{4}-\d{2}$/.test(k)||!o[k]||typeof o[k]!=="object")continue;const v=o[k],e={};
    BPF.forEach(([f])=>{if(v[f]===null||v[f]===""||v[f]===undefined)return;const n=+v[f];if(isFinite(n)&&Math.abs(n)<1e7)e[f]=Math.round(n*100)/100;});
    if(Object.keys(e).length){if(v.src==="pdf")e.src="pdf";r[k]=e;}}
  return r;}
const S={days:{},settings:normSettings(),oc:{},j2:{},bp:{}};
const LS="myturn-v1",LS_PREV="myturn-prev",LS_BAD="myturn-bad";
/* Lettura dei dati salvati. Se il testo salvato non si legge più, si riparte dalla copia dell'ultima apertura riuscita
   (myturn-prev) e il testo rovinato resta da parte (myturn-bad): niente si perde senza dirlo. loadNote dice com'è andata:
   "prev" = ripresa la copia precedente, "lost" = non c'era niente da riprendere. Il messaggio parte dopo l'avvio (loadTell). */
let loadNote="";
(()=>{const read=x=>{const raw=JSON.parse(x);if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new Error("shape");
    S.days=normDays(raw.days);S.settings=normSettings(raw.settings);S.oc=normOc(raw.oc);S.j2=normJ2(raw.j2);S.bp=normBp(raw.bp);};
  let txt=null;try{txt=localStorage.getItem(LS);}catch(e){}
  if(!txt)return;
  try{read(txt);try{if(localStorage.getItem(LS_PREV)!==txt)localStorage.setItem(LS_PREV,txt);}catch(e){}}
  catch(e){let prev=null;try{localStorage.setItem(LS_BAD,txt.slice(0,2e6));prev=localStorage.getItem(LS_PREV);}catch(e2){}
    loadNote="lost";if(prev){try{read(prev);loadNote="prev";try{localStorage.setItem(LS,prev);}catch(e2){}}catch(e2){}}}})();
/* Salvataggio. Se il telefono lo rifiuta (spazio finito, salvataggio bloccato) lo si dice subito: avviso in alto finché
   non torna a funzionare (saveWarn) e riga in fondo alla pagina. saveBad resta vero finché un salvataggio non riesce. */
let saveBad=false;
function saveLocal(){let ok=true;try{localStorage.setItem(LS,JSON.stringify(S));}catch(e){ok=false;}
  if(ok===saveBad){saveBad=!ok;try{saveWarn();}catch(e){}}
  if(ok)keepData();
  try{wgSync();alSync();}catch(e){}}
/* chiede al telefono di non cancellare i dati dell'app quando ha poco spazio (una volta, quando c'è qualcosa da tenere).
   Firefox lo chiederebbe con una finestra: lì si lascia stare. Nell'app nativa non serve. */
let keepAsked=false;
function keepData(){if(keepAsked||NATIVE)return;keepAsked=true;
  try{const st=navigator.storage;if(!st||!st.persist||!st.persisted||/firefox|fxios/i.test(navigator.userAgent))return;
    st.persisted().then(p=>{if(!p)return st.persist();}).catch(()=>{});}catch(e){}}

const now0=new Date();
let view=new Date(now0.getFullYear(),now0.getMonth(),1);
let lbrush=null, brush=null, ocbrush=false, editing=null, edOt=0, edD=0, edH=0, mode="cal", yv=now0.getFullYear();

/* ---------- shift maths ---------- */
function stdHours(k){return dateOf(k).getDay()===6?S.settings.sat:S.settings.wd;}
function baseHours(k,e){return e&&e.d?e.d:stdHours(k);}
const permH=(k,e)=>e&&e.h?e.h:stdHours(k);
/* un turno è fatto di una o due fasce; le ore extra si aggiungono all'ultima */
function splitHours(k,e){const std=stdHours(k),d1=e.d||std/2;return[d1,e.d2||Math.max(0.5,std-d1)];}
/* Gli orari seguono l'orologio: wall(d,m) è la mezzanotte del giorno d più m minuti "da orologio". Nelle due notti
   all'anno in cui cambia l'ora un turno 22–06 finisce comunque alle 06:00 e conta le ore scritte (non 7 o 9).
   Per questo ogni fascia porta anche m (minuti dalla mezzanotte del giorno del turno) e h (ore): durata, ore notturne,
   domeniche e festivi si calcolano su quelli, non sulla differenza tra due istanti. */
const wall=(d,m)=>{const f=Math.floor(m);return new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,f,0,Math.round((m-f)*6e4));};
function parts(k,e){const d=dateOf(k),split=okT(e.s2),ot=e.ot||0;
  let d1,d2=0;if(split){[d1,d2]=splitHours(k,e);d2=Math.max(0.5,d2+ot);}else d1=Math.max(0.5,baseHours(k,e)+ot);
  const m1=toMin(e.s),segs=[{start:wall(d,m1),end:wall(d,m1+d1*60),m:m1,h:d1}];
  if(split){let m2=toMin(e.s2);if(m2<m1+d1*60)m2+=1440;segs.push({start:wall(d,m2),end:wall(d,m2+d2*60),m:m2,h:d2});}
  return segs;}
function info(k,e){ // work entries only
  const segs=parts(k,e),start=segs[0].start,end=segs[segs.length-1].end,d0=dateOf(k);let dur=0,night=0,sunH=0,holH=0;
  segs.forEach(g=>{dur+=g.h;const A=g.m,B=g.m+g.h*60;
    for(let j=Math.floor(A/1440);j*1440<B;j++){const base=j*1440,a=Math.max(base,A),b=Math.min(base+1440,B);if(b<=a)continue;
      const t=addDays(d0,j),h=(b-a)/60;
      if(holiday(keyOf(t)))holH+=h;else if(t.getDay()===0)sunH+=h;
      night+=(Math.max(0,Math.min(b,base+(24+RULES.nightTo)*60)-Math.max(a,base+RULES.nightFrom*60))+Math.max(0,Math.min(b,base+RULES.nightTo*60)-Math.max(a,base)))/60;}});
  return{start,end,dur,night,sunH,holH,segs,split:segs.length>1,plus:keyOf(end)!==k?1:0};
}
const hs=d=>d.getMinutes()?hm(d):pad(d.getHours());
const rangeTxt=(i,sep)=>i.segs.map(g=>hm(g.start)+(sep||"–")+hm(g.end)).join(" "+t("e")+" ");
function presetEntry(p){const e={k:"w",s:p.t,ot:0,n:""};if(p.d)e.d=p.d;if(p.t2){e.s2=p.t2;if(p.d2)e.d2=p.d2;}return e;}
/* secondo lavoro e reperibilità */
const J2on=()=>!!S.settings.j2.on;
const j2Name=()=>S.settings.j2.n||t("Secondo lavoro");
const mainP=()=>Math.max(0,S.settings.presets.findIndex(p=>p.j!==2));
function j2Entry(k){const x=S.j2[k];return x?{k:"w",s:x.s,d:x.d,ot:0,n:x.n||""}:null;}
function j2List(){return J2on()?Object.keys(S.j2).sort().map(k=>Object.assign({k,j:2,s:S.j2[k].s},info(k,j2Entry(k)))):[];}
function ocRange(k){const o=S.oc[k],d=dateOf(k),m=toMin(o.s);return{start:wall(d,m),end:wall(d,m+o.d*60)};}
const ocTxt=k=>{const r=ocRange(k);return hm(r.start)+"–"+hm(r.end);};
function ocMonth(pre){const o={n:0,x:0};for(const k in S.oc)if(k.startsWith(pre)){o.n++;o.x+=S.oc[k].x||0;}return o;}
const CO_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7V5h6v2M4 8h16v11H4zM4 13h16"/></svg>';
const OC_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';
const presetSub=p=>p.t2?p.t+" · "+p.t2:p.t+(p.d?" · "+hrs(p.d)+" h":"");
function lblMap(){const m={};S.settings.labels.forEach(l=>m[l.id]=l.n);return m;}
const labelsOf=(e,M)=>(e&&e.l||[]).map(id=>M[id]).filter(Boolean);
function payHidden(){try{return localStorage.getItem("myturn-hidepay")==="1";}catch(e){return false;}}
function payFor(list,pre){const s=S.settings,r=s.rate,o={h:0,ot:0,night:0,sun:0,hol:0};
  list.forEach(x=>{const e=S.days[x.k];o.h+=x.dur;if(e.ot>0)o.ot+=e.ot;o.night+=x.night;o.sun+=x.sunH;o.hol+=x.holH;});
  /* reperibilità: indennità per ogni turno, le ore di intervento sono lavoro pagato come straordinario */
  const oc=pre?ocMonth(pre):{n:0,x:0};o.ocN=oc.n;o.ocX=oc.x;o.h+=oc.x;o.ot+=oc.x;o.eOc=oc.n*s.ocPay;
  o.base=o.h*r;o.eOt=o.ot*r*s.pOt/100;o.eNight=o.night*r*s.pNight/100;o.eSun=o.sun*r*s.pSun/100;o.eHol=o.hol*r*s.pHol/100;
  o.tot=o.base+o.eOt+o.eNight+o.eSun+o.eHol+o.eOc;return o;}
function payHtml(title,P){const s=S.settings,hide=payHidden(),cur=v=>hide?"••••":money(v);
  let h='<div class="payhead"><div class="eyebrow">'+title+'</div><button type="button" class="linkbtn" data-paytoggle>'+(hide?t("Mostra importi"):t("Nascondi importi"))+'</button></div><div class="big">'+cur(P.tot)+'</div><dl class="pay">';
  const row=(l,sub,v)=>{h+="<dt>"+l+(sub?"<small>"+sub+"</small>":"")+"</dt><dd>"+cur(v)+"</dd>";};
  row(t("Ore lavorate"),hrs(P.h)+" h × "+(hide?"••":money(s.rate)),P.base);
  if(s.pOt)row(t("Straordinari"),hrs(P.ot)+" h, +"+numTxt(s.pOt)+"%",P.eOt);
  if(s.pNight)row(t("Notturno"),hrs(P.night)+" h, +"+numTxt(s.pNight)+"%",P.eNight);
  if(s.pSun)row(t("Domenica"),hrs(P.sun)+" h, +"+numTxt(s.pSun)+"%",P.eSun);
  if(s.pHol)row(t("Festivi"),hrs(P.hol)+" h, +"+numTxt(s.pHol)+"%",P.eHol);
  if(P.ocN&&s.ocPay)row(t("Reperibilità"),P.ocN+" × "+(hide?"••":money(s.ocPay)),P.eOc);
  h+='</dl><p class="note">'+t("Stima lorda indicativa. È solo per te: non compare nel PDF né nelle immagini condivise.")+'</p>';
  if(!(s.pOt||s.pNight||s.pSun||s.pHol))h+='<button type="button" class="linkbtn" data-set="stPOt">'+t("Aggiungi le maggiorazioni")+'</button>';
  return h;}
document.addEventListener("click",ev=>{const t=ev.target.closest("[data-paytoggle]");if(!t)return;try{localStorage.setItem("myturn-hidepay",payHidden()?"0":"1");}catch(e){}render();});
function slot(s){const h=toMin(s)/60;return h>=4&&h<12?"m":h>=12&&h<20?"p":"n";}
const tint=e=>e.k==="w"?slot(e.s):e.k==="f"?"f":"x";
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da);}
function easterO(y){const a=y%4,b=y%7,c=y%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7,mo=Math.floor((d+e+114)/31),da=((d+e+114)%31)+1;return addDays(new Date(y,mo-1,da),13);} // Pasqua ortodossa (1900–2099)
function ruleDate(y,r){let m;
  if((m=/^(.+)~(.+)\/(-?\d+)$/.exec(r))){const d=ruleDate(y,m[1]),o=ruleDate(y,m[2]);return d&&o&&+d===+o?addDays(d,+m[3]):d;} // spostata di D giorni se coincide con l'altra regola
  if((m=/^(\d\d)-(\d\d)$/.exec(r)))return new Date(y,+m[1]-1,+m[2]);
  if((m=/^e(-?\d+)$/.exec(r)))return addDays(easter(y),+m[1]);
  if((m=/^o(-?\d+)$/.exec(r)))return addDays(easterO(y),+m[1]);
  if((m=/^n(\d\d)\/(\d)\/(-?\d)$/.exec(r))){const mo=+m[1]-1,wd=+m[2],n=+m[3];
    if(n>0){const f=new Date(y,mo,1);return addDays(f,(wd-f.getDay()+7)%7+7*(n-1));}const l=new Date(y,mo+1,0);return addDays(l,-((l.getDay()-wd+7)%7));}
  if((m=/^a(\d\d)-(\d\d)\/(\d)$/.exec(r))){const f=new Date(y,+m[1]-1,+m[2]);return addDays(f,(+m[3]-f.getDay()+7)%7);}
  if((m=/^b(\d\d)-(\d\d)\/(\d)$/.exec(r))){const f=new Date(y,+m[1]-1,+m[2]);return addDays(f,-((f.getDay()-+m[3]+7)%7));}
  if((m=/^s(\d\d)-(\d\d)\/(\d)\/(-?\d)$/.exec(r))){const f=new Date(y,+m[1]-1,+m[2]);return f.getDay()===+m[3]?addDays(f,+m[4]):f;} // spostata se cade nel giorno W
  if((m=/^\?(\d\d)-(\d\d)\/(\d):(.+)$/.exec(r))){const f=new Date(y,+m[1]-1,+m[2]);return f.getDay()===+m[3]?f:ruleDate(y,m[4]);} // quella data se cade nel giorno W, altrimenti l'altra regola
  return null;}
const holCache={};
function patronOf(){const P=S.settings.patron,C=ctry();if(!P)return null;
  if(P.c){const x=(C.patrons||[]).find(p=>p[0]===P.c);return x?{r:x[1],n:x[2]}:null;}return P.d?{r:P.d,n:P.n}:null;}
function holidays(y){const C=ctry(),key=y+"|"+S.settings.country+"|"+S.settings.region+"|"+JSON.stringify(S.settings.patron)+"|"+LANG;
  if(holCache[key])return holCache[key];const h={},obs=[];
  const add=(d,nm)=>{const k=keyOf(d);h[k]=h[k]&&h[k]!==nm?h[k]+" · "+nm:nm;};
  const addList=L=>(L||[]).forEach(x=>{const o=x[2]||{};if(o.from&&y<o.from||o.to&&y>o.to||o.skip&&o.skip.includes(y)||o.ev&&y%o.ev[0]!==o.ev[1])return;const d=ruleDate(y,x[0]);if(!d||d.getFullYear()!==y||o.nwd&&o.nwd.includes(d.getDay()))return;
    const nm=x[1][LANG]||x[1][C.lang]||x[1].en||locName(x[1]);add(d,nm);if(o.obs)obs.push([d,nm,o.obs]);});
  const R=C.reg&&C.reg[S.settings.region],lists=[];if(!(R&&R.replace))lists.push(C.hol);if(R)lists.push(R.hol);lists.forEach(addList);
  /* una festa di sabato 1° gennaio dell'anno dopo si recupera venerdì 31 dicembre */
  lists.forEach(L=>(L||[]).forEach(x=>{const o=x[2]||{};if(o.obs!=="near"||x[0]!=="01-01"||o.from&&y+1<o.from||o.to&&y+1>o.to)return;const d=new Date(y+1,0,1);
    if(d.getDay()===6)add(new Date(y,11,31),t("{x} (recupero)",{x:x[1][LANG]||x[1][C.lang]||x[1].en}));}));
  const P=patronOf();if(P){const d=ruleDate(y,P.r);if(d)add(d,P.n?t(C.patrons?"{x}, festa patronale":"{x}, festa locale",{x:P.n}):t(C.patrons?"Festa patronale":"Festa locale"));}
  /* giorni di recupero quando la festa cade nel fine settimana */
  obs.sort((a,b)=>a[0]-b[0]).forEach(([d,nm,mode])=>{const w=d.getDay();
    /* Argentina, feriados trasladables: martedì e mercoledì al lunedì prima, giovedì (e venerdì) al lunedì dopo */
    if(mode==="ar"||mode==="arg"){const dl=w===2?-1:w===3?-2:w===4?4:w===5&&mode==="ar"?3:0;if(dl){const k=keyOf(d);if(h[k]===nm)delete h[k];add(addDays(d,dl),nm);}return;}
    if(w!==0&&w!==6||mode==="sun"&&w!==0||mode==="sat"&&w!==6)return;let x;
    if(mode==="near"||mode==="sat")x=addDays(d,w===6?-1:1);
    else{x=addDays(d,1);while(x.getDay()===0||x.getDay()===6||h[keyOf(x)])x=addDays(x,1);}
    if(mode==="move"){const k=keyOf(d);if(h[k]===nm)delete h[k];add(x,nm);}else add(x,t("{x} (recupero)",{x:nm}));});
  return holCache[key]=h;}
const holiday=k=>holidays(+k.slice(0,4))[k];
function workList(){return Object.keys(S.days).filter(k=>S.days[k].k==="w").sort().map(k=>Object.assign({k},info(k,S.days[k])));}
/* ferie, permessi e banca ore */
const todayK=()=>keyOf(new Date());
function leaveYear(y){const t=todayK(),o={fUsed:0,fPlan:0,pUsed:0,pPlan:0};
  for(const k in S.days){if(!k.startsWith(y+"-"))continue;const e=S.days[k],past=k<=t;
    if(e.k==="f"){if(past)o.fUsed++;else o.fPlan++;}else if(e.k==="p"){if(past)o.pUsed+=permH(k,e);else o.pPlan+=permH(k,e);}}
  o.fTot=o.fUsed+o.fPlan;o.pTot=o.pUsed+o.pPlan;
  o.fLeft=S.settings.ferie?S.settings.ferie-o.fTot:null;o.pLeft=S.settings.perm?S.settings.perm-o.pTot:null;return o;}
function expected(k){const d=dateOf(k),dow=d.getDay();if(dow===0||holiday(k))return 0;const s=S.settings;
  let x=(dow===6?s.sat:s.wd)*s.week/(5*s.wd+s.sat);const e=S.days[k];
  if(e&&(e.k==="f"||e.k==="m"||e.k==="p"))return 0;return x;}
function bankStart(){if(S.settings.bankFrom)return S.settings.bankFrom;const ks=Object.keys(S.days).sort();
  return ks.length?ks[0].slice(0,8)+"01":todayK();}
function bankDiff(fromK,toK){let t=0;if(toK<fromK)return 0;
  for(let d=dateOf(fromK),end=dateOf(toK);d<=end;d=addDays(d,1)){const k=keyOf(d),e=S.days[k];if(e&&e.k==="w")t+=info(k,e).dur;if(S.oc[k])t+=S.oc[k].x||0;t-=expected(k);}return t;}
function bankAt(k){const st=bankStart(),t=todayK(),to=k<t?k:t;return S.settings.bank0+(to<st?0:bankDiff(st,to));}
const signed=v=>(v>0.004?"+":v<-0.004?"−":"")+hrs(Math.abs(v));
const dateIt=k=>fDMY(dateOf(k));
function restFlags(list){const f={};for(let i=1;i<list.length;i++){const gap=(list[i].start-list[i-1].end)/3600000;if(gap<RULES.rest)f[list[i].k]={gap,prev:list[i-1].k};}return f;}

/* ---------- salvataggio sul dispositivo ---------- */
function mark(){saveLocal();try{remSync();}catch(e){}try{syNote();}catch(e){}}
const monthId=k=>"m-"+k.slice(0,7);
function setStatus(){$("status").textContent=saveBad?t("Attenzione: adesso i turni non vengono salvati su questo dispositivo."):t("I turni sono salvati su questo dispositivo.");}
function saveWarn(){setStatus();$("svBar").hidden=!saveBad;
  if(saveBad&&document.querySelector("dialog[open]"))toast(t("Non riesco a salvare su questo dispositivo."));}
$("svCopy").onclick=()=>$("bakBtn").click();
/* dopo l'avvio: dice se i dati salvati erano rovinati */
function loadTell(){if(!loadNote)return;const n=loadNote;loadNote="";
  $("ldMsg").textContent=n==="prev"?t("I dati salvati su questo dispositivo erano rovinati. Ho ripreso la copia dell'ultima apertura: controlla gli ultimi giorni che avevi cambiato."):t("I dati salvati su questo dispositivo erano rovinati e non c'era una copia da riprendere. Con l'account tornano da soli alla prossima sincronizzazione; altrimenti carica una copia da {x}.",{x:t("Strumenti")});
  $("ldBar").hidden=false;}
$("ldOk").onclick=()=>{$("ldBar").hidden=true;};

/* ---------- edits with undo ---------- */
const STO=n=>n==="oc"?S.oc:n==="j2"?S.j2:S.days;
function apply(changes,msg){
  /* MyTurn Business: un turno dell'azienda cambia solo se la modifica tiene il suo segno (note, ore in più, etichette) */
  const locked=changes.filter(c=>!c[2]&&S.days[c[0]]&&S.days[c[0]].co&&!(c[1]&&c[1].co));
  if(locked.length){changes=changes.filter(c=>!locked.includes(c));const lm=tn(locked.length,"{n} giorno è un turno dell'azienda e non è stato cambiato.","{n} giorni sono turni dell'azienda e non sono stati cambiati.");
    if(!changes.length){toast(locked.length===1?t("È un turno dell'azienda: per cambiarlo chiedilo al responsabile."):lm);return;}msg=msg?msg+" "+lm:lm;}
  const prev=changes.map(c=>[c[0],STO(c[2])[c[0]]||null,c[2]]);
  changes.forEach(c=>{const m=STO(c[2]);if(c[1])m[c[0]]=c[1];else delete m[c[0]];mark(monthId(c[0]),c[0]);});
  render();if(msg)toast(msg,()=>apply(prev,null));}
let toastT=null;
function toast(msg,undo){const top=[...document.querySelectorAll("dialog[open]")].pop()||document.body;if($("toast").parentNode!==top)top.appendChild($("toast"));$("toastMsg").textContent=msg;$("toastUndo").textContent=t("Annulla|undo");$("toastUndo").hidden=!undo;$("toastUndo").onclick=()=>{$("toast").hidden=true;undo&&undo();};
  $("toast").hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{$("toast").hidden=true;},undo?6000:3200);}

/* ---------- render ---------- */
function describe(k,e){if(!e)return t("nessun turno");if(e.k==="w"){const i=info(k,e);return t(i.split?"turno spezzato {r}":"turno {r}",{r:rangeTxt(i)})+(i.plus?" "+t("del giorno dopo"):"");}return e.k==="p"&&e.h?t("permesso di {h} ore",{h:hrs(e.h)}):kind(e.k).toLowerCase();}
function renderChips(){const p=S.settings.presets;let h="";
  const chip=(b,dot,label,sub)=>'<button class="chip'+(b==="x"?" erase":"")+'" data-b="'+b+'" aria-pressed="'+(brush===b)+'"><i class="d-'+dot+'"></i>'+esc(label)+(sub?" <small>"+sub+"</small>":"")+"</button>";
  p.forEach((x,i)=>{if(x.j===2){if(J2on())h+=chip("w"+i,"j",x.n,presetSub(x));}else h+=chip("w"+i,slot(x.t),x.n,presetSub(x));});
  h+=chip("r","x",t("Riposo"))+chip("f","f",t("Ferie"))+chip("x","",t("Cancella"));
  $("chips").innerHTML=h;
  const L=S.settings.labels;if(lbrush&&!L.some(l=>l.id===lbrush))lbrush=null;if(brush&&brush[0]==="w"&&(!p[+brush.slice(1)]||p[+brush.slice(1)].j===2&&!J2on()))brush=null;
  const ocOn=!!S.settings.ocOn;if(!ocOn)ocbrush=false;
  $("lchips").innerHTML=(ocOn?'<button class="chip lchip occhip" data-oc aria-pressed="'+ocbrush+'">'+OC_ICON+t("Reperibilità")+"</button>":"")+L.map(l=>'<button class="chip lchip" data-lb="'+esc(l.id)+'" aria-pressed="'+(lbrush===l.id)+'">'+'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.2 7.2a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.2-7.2a1 1 0 0 1-.3-.7z"/></svg>'+esc(l.n)+"</button>").join("")
    +(L.length?"":'<button class="chip lchip addl" data-lbadd>'+'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.2 7.2a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.2-7.2a1 1 0 0 1-.3-.7z"/></svg>'+t("Crea etichette per reparti o postazioni")+"</button>");
  const bn=brush?(brush[0]==="w"?p[+brush.slice(1)].n:brush==="r"?t("Riposo"):brush==="f"?t("Ferie"):t("Cancella")):"",ln=lbrush?(L.find(l=>l.id===lbrush)||{}).n:"";
  let h2=t("Scegli un turno, un'etichetta o tutti e due, poi tocca i giorni. Oppure tocca un giorno per orario, note e ore extra.");
  if(brush==="x")h2="<b>"+t("Cancella attivo.")+"</b> "+t("Tocca i giorni da svuotare, poi tocca di nuovo il pulsante per finire.");
  else if(ocbrush&&!brush&&!lbrush)h2="<b>"+t("Reperibilità attiva.")+"</b> "+t("Tocca i giorni per aggiungerla o toglierla, anche nei giorni di riposo. Puoi sceglierla insieme a un turno.");
  else if(ocbrush&&brush)h2="<b>"+esc(bn)+" + "+t("Reperibilità")+".</b> "+t("Ogni giorno che tocchi riceve turno e reperibilità insieme.");
  else if(brush&&lbrush)h2="<b>"+esc(bn)+" + "+esc(ln)+".</b> "+t("Ogni giorno che tocchi riceve turno ed etichetta insieme.");
  else if(brush)h2="<b>"+t("{x} attivo.",{x:esc(bn)})+"</b> "+(L.length?t("Tocca i giorni da assegnare, e scegli anche un'etichetta se vuoi. Tocca di nuovo il pulsante per finire."):t("Tocca i giorni da assegnare. Tocca di nuovo il pulsante per finire."));
  else if(lbrush)h2="<b>"+t("Etichetta {x} attiva.",{x:esc(ln)})+"</b> "+t("Tocca i giorni con un turno per aggiungerla o toglierla.");
  $("hint").innerHTML=h2;chipsMode();}
/* turni rapidi sul telefono: su una riga che scorre (di base) oppure tutti visibili su più righe (allchips); la scelta resta in myturn-chips */
const CHIPS_K="myturn-chips";
const chipsAll=()=>{try{return localStorage.getItem(CHIPS_K)==="all";}catch(e){return false;}};
function chipsFade(){["chips","lchips"].forEach(id=>{const c=$(id);c.classList.toggle("more",c.scrollWidth-c.clientWidth-c.scrollLeft>6);});}
function chipsMode(){const all=chipsAll();document.querySelector(".cal").classList.toggle("allchips",all);
  $("qAll").setAttribute("aria-expanded",all);$("qAll").setAttribute("aria-label",all?t("Mostra i pulsanti su una riga"):t("Mostra tutti i pulsanti"));chipsFade();}
$("qAll").onclick=()=>{try{localStorage.setItem(CHIPS_K,chipsAll()?"row":"all");}catch(e){}chipsMode();};
["chips","lchips"].forEach(id=>$(id).addEventListener("scroll",chipsFade,{passive:true}));
window.addEventListener("resize",chipsFade);
/* ---------- vista elenco e ricerca ---------- */
function listView(){try{return localStorage.getItem("myturn-view")==="list";}catch(e){return false;}}
const fold=t=>String(t).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
function hl(text,q){const t=esc(text);if(!q)return t;try{const re=new RegExp("("+q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","gi");return t.replace(re,"<mark>$1</mark>");}catch(e){return t;}}
function listRow(k,e,flags,LM,q,showMonth){const d=dateOf(k),hol=holiday(k)||d.getDay()===0,today=k===todayK();
  const head='<span class="ld"><small>'+D3[d.getDay()]+'</small><b>'+d.getDate()+'</b>'+(showMonth?'<small>'+MON3[d.getMonth()]+'</small>':'')+'</span>';
  const cls="lrow"+(hol?" hol":"")+(today?" today":"");
  const xl=(S.oc[k]?'<span class="lx o">'+'<i class="ocb">'+OC_ICON+"</i>"+t("Reperibilità")+" "+ocTxt(k)+(S.oc[k].x?" · "+t("{h} ore di intervento",{h:hrs(S.oc[k].x)}):"")+"</span>":"")
    +(J2on()&&S.j2[k]?'<span class="lx j">'+esc(j2Name())+" "+rangeTxt(info(k,j2Entry(k)))+"</span>":"");
  if(!e)return '<button type="button" class="'+cls+(xl?"":" empty")+'" data-k="'+k+'">'+head+'<span class="lm">'+(xl?'<span class="lt">'+(holiday(k)?esc(holiday(k)):t("Libero"))+"</span>"+xl:(holiday(k)?esc(holiday(k)):t("Libero")))+"</span><span></span></button>";
  let main,hours="";const rest=t("riposo sotto {n} ore",{n:RULES.rest});
  if(e.k==="w"){const i=info(k,e);main='<span class="lt t-'+slot(e.s)+'">'+rangeTxt(i)+(i.plus?" ⁺¹":"")+"</span>";hours=hrs(i.dur)+" h"+(e.ot?'<br><small class="muted">'+t("{x} extra",{x:(e.ot>0?"+":"−")+hrs(Math.abs(e.ot))})+"</small>":"");}
  else main='<span class="lt t-'+tint(e)+'">'+kind(e.k)+(e.k==="p"&&e.h?" "+hrs(e.h)+" h":"")+"</span>";
  const L=labelsOf(e,LM);
  return '<button type="button" class="'+cls+'" data-k="'+k+'" aria-label="'+esc(fWDM(d)+", "+describe(k,e))+'">'+head+'<span class="lm">'+main
    +(L.length?'<span class="ltags">'+L.map(n=>'<span class="ltag">'+hl(n,q)+"</span>").join("")+"</span>":"")+xl
    +(e.n?'<span class="ln">'+hl(e.n,q)+(flags[k]?" · "+rest:"")+"</span>":flags[k]?'<span class="ln">'+rest[0].toUpperCase()+rest.slice(1)+"</span>":"")
    +'</span><span class="lh">'+hours+"</span></button>";}
function renderList(y,m,flags,LM){const raw=$("q").value.trim(),q=fold(raw);let h="";
  if(q){const ks=Object.keys(S.days).sort().filter(k=>{const e=S.days[k];return fold(e.n||"").includes(q)||labelsOf(e,LM).some(n=>fold(n).includes(q));});
    let hrsTot=0;ks.forEach(k=>{if(S.days[k].k==="w")hrsTot+=info(k,S.days[k]).dur;});
    h='<p class="lsum">'+(ks.length?"<b>"+tn(ks.length,"{n} giorno trovato","{n} giorni trovati")+"</b>"+(hrsTot?", "+t("{h} ore di lavoro",{h:hrs(hrsTot)}):"")+".":t("Nessun giorno con «{q}» nelle note o nelle etichette.",{q:esc(raw)}))+"</p>";
    let cur="";ks.forEach(k=>{const ym=k.slice(0,7);if(ym!==cur){cur=ym;h+='<h3 class="lgroup">'+df(dateOf(k),{month:"long",year:"numeric"})+"</h3>";}h+=listRow(k,S.days[k],flags,LM,raw,false);});}
  else for(let d=new Date(y,m,1);d.getMonth()===m;d=addDays(d,1)){const k=keyOf(d);h+=listRow(k,S.days[k],flags,LM,"",false);}
  $("list").innerHTML=h;}
function render(){
  const y=view.getFullYear(),m=view.getMonth(),today=keyOf(new Date());
  $("title").innerHTML=MONTHS[m]+" <span>"+y+"</span>";
  $("footRule").textContent=t("Sabato {s} ore, gli altri giorni {w} ore.",{s:hrs(S.settings.sat),w:hrs(S.settings.wd)});
  document.querySelector(".dow").innerHTML=weekOrder().map(i=>"<div>"+D3[i]+"</div>").join("");
  renderChips();
  const list=workList(),flags=restFlags(list),LM=lblMap();
  const lv=listView();$("vCal").setAttribute("aria-pressed",!lv);$("vList").setAttribute("aria-pressed",lv);
  $("grid").hidden=lv;document.querySelector(".dow").hidden=lv;$("list").hidden=!lv;$("searchBox").hidden=!lv;
  if(lv)renderList(y,m,flags,LM);
  const first=monday(new Date(y,m,1)),last=new Date(y,m+1,0);let h="";
  for(let d=first;d<=last||d.getDay()!==WS;d=addDays(d,1)){
    const k=keyOf(d),e=S.days[k],hol=holiday(k);
    let body="";
    if(e&&e.k==="w"){const i=info(k,e);
      if(i.split)body='<span class="s">'+hs(i.segs[0].start)+"–"+hs(i.segs[0].end)+'</span><span class="e">'+hs(i.segs[1].start)+"–"+hs(i.segs[1].end)+(i.plus?'<span class="p1"> ⁺¹</span>':"")+"</span>";
      else body='<span class="s">'+e.s+'</span><span class="e">'+hm(i.end)+(i.plus?'<span class="p1"> ⁺¹</span>':"")+"</span>";}
    else if(e)body='<span class="w">'+kshort(e.k)+"</span>"+(e.k==="p"&&e.h?'<span class="e">'+hrs(e.h)+" h</span>":"");
    const cls="day"+(e?" t-"+tint(e):"")+(d.getMonth()!==m?" out":"")+(k===today?" today":"")+(hol||d.getDay()===0?" hol":"")+(e&&e.co?" co":"")+(e&&e.co&&coIsNew(k)?" conew":"");
    let meta="";const oc=S.oc[k],j2=J2on()&&S.j2[k];
    if(j2){const i2=info(k,j2Entry(k));body+='<span class="j2">'+hs(i2.start)+"–"+hs(i2.end)+"</span>";}
    if(e&&e.k==="w"&&e.ot)meta+=(e.ot>0?"+":"−")+hrs(Math.abs(e.ot))+"h";
    if(e&&e.n)meta+=' <i class="dot" title="'+t("Nota")+'"></i>';
    h+='<button class="'+cls+'" data-k="'+k+'" aria-label="'+esc(fWDM(d)+(hol?", "+hol:"")+", "+describe(k,e)+(oc?", "+t("Reperibilità")+" "+ocTxt(k):"")+(j2?", "+j2Name()+" "+rangeTxt(info(k,j2Entry(k))):"")+(flags[k]?", "+t("riposo sotto {n} ore",{n:RULES.rest}):""))+'"'+(hol?' title="'+esc(hol)+'"':"")+">"
      +'<span class="num"><b>'+d.getDate()+'</b><span class="icons">'+(e&&e.co?'<i class="cob" title="'+esc(t("Turno dell'azienda"))+'">'+CO_ICON+"</i>":"")+(oc?'<i class="ocb" title="'+esc(t("Reperibilità")+" "+ocTxt(k))+'">'+OC_ICON+"</i>":"")+(flags[k]?'<i class="flag" title="'+esc(t("Meno di {n} ore di riposo dal turno precedente",{n:RULES.rest}))+'">!</i>':"")+"</span></span>"
      +body+(labelsOf(e,LM).length?'<span class="lab">'+esc(labelsOf(e,LM)[0])+(labelsOf(e,LM).length>1?" +"+(labelsOf(e,LM).length-1):"")+"</span>":"")+(meta?'<span class="meta">'+meta+"</span>":"")+"</button>";
  }
  $("grid").innerHTML=h;
  renderNext(J2on()?list.concat(j2List()).sort((a,b)=>a.start-b.start):list);renderSummary(y,m,list,flags);renderBpCard(y,m);
  if(mode==="yr")renderYear();
}
function renderNext(list){
  const now0=new Date(),cur=list.find(x=>x.end>now0);
  const sl=x=>slot(x.j===2?x.s:S.days[x.k].s),jn=x=>x.j===2?" · "+esc(j2Name()):"";
  if(cur&&cur.split&&cur.start<=now0&&now0>=cur.segs[0].end&&now0<cur.segs[1].start){const c=$("nextCard");c.className="hero t-"+sl(cur);
    c.innerHTML='<div class="eyebrow">'+t("In pausa")+'</div><div class="hours">'+hm(cur.segs[1].start)+" <span>→</span> "+hm(cur.segs[1].end)+'</div><p>'+t("Riprendi tra <b>{x}</b>. Turno spezzato: {r}.",{x:span((cur.segs[1].start-now0)/60000),r:rangeTxt(cur)})+"</p>";return;}
  const now=new Date(),sh=list.find(x=>x.end>now),c=$("nextCard");
  if(!sh){c.className="hero";c.innerHTML='<div class="eyebrow">'+t("Prossimo turno")+'</div><div class="when">'+t("Nessun turno in programma")+'</div><p>'+t("Tocca un giorno del calendario e scegli l'orario d'inizio: la fine si calcola da sola.")+'</p>';return;}
  const d=dateOf(sh.k),diff=Math.round((d-dateOf(keyOf(now)))/86400000);
  const day=(diff===0?t("Oggi"):diff===1?t("Domani"):diff===-1?t("Ieri"):DAYS[d.getDay()])+", "+fDM(d);
  const range='<div class="hours">'+hm(sh.start)+" <span>→</span> "+hm(sh.end)+(sh.plus?"<sup>+1</sup>":"")+"</div>";
  c.className="hero t-"+sl(sh);
  if(sh.start<=now){const pct=Math.min(100,Math.max(0,(now-sh.start)/(sh.end-sh.start)*100));
    c.innerHTML='<div class="eyebrow">'+t("In turno adesso")+jn(sh)+'</div>'+range+'<div class="track" role="progressbar" aria-valuenow="'+Math.round(pct)+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div><p>'+t("Mancano <b>{a}</b> alla fine. Hai fatto {b}.",{a:span((sh.end-now)/60000),b:span((now-sh.start)/60000)})+"</p>";}
  else c.innerHTML='<div class="eyebrow">'+t("Prossimo turno")+jn(sh)+'</div><div class="when">'+day+"</div>"+range+"<p>"+t("Inizia tra <b>{x}</b>.",{x:span((sh.start-now)/60000)})+" "+(sh.split?t("Spezzato: {r}, {x} in tutto.",{r:rangeTxt(sh),x:hmin(sh.dur)}):t("Dura {x}.",{x:hmin(sh.dur)}))+"</p>";
}
function monthData(y,m,list,flags){
  const ym=y+"-"+pad(m+1),first=monday(new Date(y,m,1)),last=new Date(y,m+1,0);
  const o={tot:0,n:0,ot:0,night:0,sat:0,fest:0,cnt:{r:0,f:0,p:0,m:0},ferieYear:0,weeks:[],warns:[]};
  list.forEach(x=>{if(!x.k.startsWith(ym))return;const e=S.days[x.k];o.tot+=x.dur;o.n++;if(e.ot>0)o.ot+=e.ot;o.night+=x.night;const dow=dateOf(x.k).getDay();if(dow===6)o.sat++;if(dow===0||holiday(x.k))o.fest++;});
  o.permH=0;for(const k in S.days){const e=S.days[k];if(e.k!=="w"&&k.startsWith(ym)){o.cnt[e.k]++;if(e.k==="p")o.permH+=permH(k,e);}if(e.k==="f"&&k.startsWith(y+"-"))o.ferieYear++;}
  o.leave=leaveYear(y);const oc=ocMonth(ym);o.ocN=oc.n;o.ocX=oc.x;o.tot+=oc.x;o.ot+=oc.x;
  for(let d=first;d<=last||d.getDay()!==WS;d=addDays(d,1)){const k=keyOf(d),e=S.days[k];if(d.getDay()===WS)o.weeks.push({from:d,h:0});if(e&&e.k==="w")o.weeks[o.weeks.length-1].h+=info(k,e).dur;if(S.oc[k])o.weeks[o.weeks.length-1].h+=S.oc[k].x||0;}
  Object.keys(flags).filter(k=>k.startsWith(ym)).sort().forEach(k=>{const d=dateOf(k),p=dateOf(flags[k].prev);o.warns.push(t("Solo {h} ore di riposo tra {a} e {b} (il minimo è {n}).",{h:hrs(Math.max(0,flags[k].gap)),a:fWDd(p),b:fWDd(d),n:RULES.rest}));});
  let run=0,runStart=null;for(let d=addDays(new Date(y,m,1),-7);d<=last;d=addDays(d,1)){const e=S.days[keyOf(d)];if(e&&e.k==="w"){if(!run)runStart=d;run++;if(run===7&&d.getMonth()===m)o.warns.push(t("Sette o più giorni di lavoro di fila dal {d}.",{d:fDMs(runStart)}));}else run=0;}
  o.weeks.forEach(x=>{if(x.h>RULES.maxWeek)o.warns.push(t("Settimana del {d}: {h} ore, sopra le {n}.",{d:fDMs(x.from),h:hrs(x.h),n:RULES.maxWeek}));});
  if(o.leave.fLeft!==null&&o.leave.fLeft<0)o.warns.push(tn(-o.leave.fLeft,"Nel {y} hai segnato {n} giorno di ferie oltre quelli che ti spettano.","Nel {y} hai segnato {n} giorni di ferie oltre quelli che ti spettano.",{y}));
  if(o.leave.pLeft!==null&&o.leave.pLeft<0)o.warns.push(t("Nel {y} hai segnato {h} ore di permesso oltre quelle che ti spettano.",{y,h:hrs(-o.leave.pLeft)}));
  const st=bankStart(),me=keyOf(last),ms=y+"-"+pad(m+1)+"-01";o.bank=me<st||ms>todayK()?null:bankAt(me);
  return o;}
function renderSummary(y,m,list,flags){
  const D=monthData(y,m,list,flags),n=D.n;
  let h='<div class="eyebrow">'+t("Totale di {m}",{m:MONTHS[m]})+'</div><div class="total"><strong>'+hrs(D.tot)+"</strong><span>"+tn(n,"ore in {n} turno","ore in {n} turni")+'</span></div><div class="tiles">';
  const tile=(v,l,wide)=>{h+='<div class="tile'+(wide?" wide":"")+'"><strong>'+v+"</strong><span>"+l+"</span></div>";};
  tile(hrs(D.ot)+" h",t("Ore extra"));tile(hrs(D.night)+" h",t("Ore notturne, {r}",{r:nightTxt()}));tile(D.sat,t("Sabati lavorati"));tile(D.fest,t("Domeniche e festivi"));
  const L=D.leave;
  tile(dU(D.cnt.f),t("Ferie nel mese"));
  if(L.fLeft!==null)tile('<span class="'+(L.fLeft<0?"neg":"")+'">'+dU(L.fLeft)+"</span>",t("Ferie residue nel {y}",{y}));else tile(dU(D.ferieYear),t("Ferie nel {y}",{y}));
  if(D.cnt.p||L.pLeft!==null){tile(hrs(D.permH)+" h",t("Permessi nel mese"));if(L.pLeft!==null)tile('<span class="'+(L.pLeft<0?"neg":"")+'">'+hrs(L.pLeft)+" h</span>",t("Permessi residui"));}
  if(D.cnt.m)tile(dU(D.cnt.m),t("Malattia"));
  if(D.ocN){tile(D.ocN,t("Reperibilità"));if(D.ocX)tile(hrs(D.ocX)+" h",t("Ore di intervento"));}
  if(D.bank!==null)tile('<span class="'+(D.bank<-0.004?"neg":D.bank>0.004?"pos":"")+'">'+signed(D.bank)+" h</span>",(keyOf(new Date(y,m+1,0))<todayK()?t("Banca ore a fine mese"):t("Banca ore oggi")));
  $("sumCard").innerHTML=h+"</div>";
  const pc=$("payCard");pc.hidden=!(S.settings.rate>0);if(!pc.hidden)pc.innerHTML=payHtml(t("Stima paga di {m}",{m:MONTHS[m]}),payFor(list.filter(x=>x.k.startsWith(y+"-"+pad(m+1))),y+"-"+pad(m+1)));
  const jc=$("j2Card"),jl=j2List().filter(x=>x.k.startsWith(y+"-"+pad(m+1)));jc.hidden=!J2on();
  if(J2on()){const jh=jl.reduce((a,x)=>a+x.dur,0),jr=S.settings.j2.rate;
    jc.innerHTML='<div class="eyebrow">'+esc(j2Name())+" · "+MONTHS[m]+'</div><div class="total"><strong>'+hrs(jh)+"</strong><span>"+tn(jl.length,"ore in {n} turno","ore in {n} turni")+"</span></div>"
      +(jr?'<dl class="pay"><dt>'+t("Stima paga")+"<small>"+hrs(jh)+" h × "+(payHidden()?"••":money(jr))+"</small></dt><dd>"+(payHidden()?"••••":money(jh*jr))+"</dd></dl>":"")
      +'<p class="note">'+t("Il secondo lavoro ha conti separati: non entra nella banca ore, nelle ferie e negli avvisi del lavoro principale.")+"</p>";}
  let w='<div class="eyebrow">'+t("Ore per settimana")+'</div><div class="weeks">';
  D.weeks.forEach(x=>{const to=addDays(x.from,6);w+='<div class="wk'+(x.h>RULES.maxWeek?" over":"")+'"><span>'+fRange(x.from,to,{day:"numeric",month:"short"})+"</span><b>"+hrs(x.h)+' h</b><div class="track"><i style="width:'+Math.min(100,x.h/RULES.maxWeek*100)+'%"></i></div></div>';});
  $("weekCard").innerHTML=w+'</div><p class="note">'+t("La barra è piena a {n} ore.",{n:RULES.maxWeek})+'</p>';
  $("warnCard").hidden=!D.warns.length;
  $("warnCard").innerHTML='<div class="eyebrow">'+t("Da controllare")+'</div><ul class="warns">'+D.warns.map(x=>'<li><i class="flag">!</i><span>'+esc(x)+"</span></li>").join("")+"</ul>";
}

/* ---------- parti caricate quando servono ----------
   Guida, lettura della busta paga, foglio dei turni e PDF del mese stanno in file a parte (guide.js, payslip.js,
   schedule.js, monthpdf.js): si scaricano la prima volta che servono, come team.js. Ogni file definisce
   window.MyTurn<Nome>Init(K) e riceve in K le funzioni dell'app che usa (qui niente è globale); i valori che cambiano
   (lingua, mese mostrato…) passano da get/set, così la parte legge sempre quello attuale. PARTS tiene le parti già
   caricate (anche per le prove, in myturnDebug.parts). L'elenco dei file è in tools/parts.json: serve a chi
   raccoglie le frasi da tradurre, a chi copia i file nell'app nativa e al service worker. */
const PARTS={},partP={};
function part(name,api){
  if(!partP[name])partP[name]=new Promise((ok,ko)=>{const s=document.createElement("script");s.src=name+".js?v="+APP_VERSION;
    s.onload=()=>{try{ok(PARTS[name]=window["MyTurn"+name[0].toUpperCase()+name.slice(1)+"Init"](api()));}catch(e){partP[name]=null;ko(e);}};
    s.onerror=()=>{partP[name]=null;s.remove();ko(new Error(name+".js"));};document.head.appendChild(s);});
  return partP[name];}
const partFail=()=>toast(t("Non sono riuscito a collegarmi. Controlla la connessione e riprova."));

/* ---------- PDF del mese ----------
   monthPdf e i caratteri del PDF stanno in monthpdf.js, caricato quando si apre "PDF del mese". */
const pdfPart=()=>part("monthpdf",()=>({keyOf,addDays,monday,weekOrder,hm,APP,t,tn,df,kind,hrs,dU,LOGO_PDF,S,info,J2on,j2Name,j2Entry,ocTxt,lblMap,labelsOf,tint,holiday,workList,signed,restFlags,monthData,get LOC(){return LOC;},get MONTHS(){return MONTHS;},get D3(){return D3;}}));

/* ---------- day editor ---------- */
function kindSel(){const r=document.querySelector('input[name=kind]:checked');return r?r.value:"w";}
let edL=new Set();
function edSplitOn(){return $("edSplit").checked;}
function edEntry(){const s=$("edStart").value,e={k:"w",s,ot:edOt};
  if(edSplitOn()){e.d=+$("edD1").value||0;if(okT($("edStart2").value))e.s2=$("edStart2").value;e.d2=+$("edD2").value||0;if(!e.d)delete e.d;if(!e.d2)delete e.d2;}
  else if(edD)e.d=edD;return e;}
function edBase(){const e=edEntry();if(e.s2){const[a,b]=splitHours(editing,e);return a+b;}return e.d||stdHours(editing);}
function edLabels(){const L=S.settings.labels;$("labBox").hidden=kindSel()!=="w";
  $("edLabels").innerHTML=L.map(l=>'<button type="button" class="chip" data-l="'+esc(l.id)+'" aria-pressed="'+edL.has(l.id)+'">'+esc(l.n)+"</button>").join("");
  $("edLabMng").textContent=L.length?t("Modifica le etichette"):t("Crea etichette per reparti, macchinari o postazioni");}
function edRefresh(){const k=kindSel(),work=k==="w";$("workA").hidden=$("workB").hidden=$("edSpan").hidden=!work;$("permBox").hidden=k!=="p";$("labBox").hidden=!work;
  const std=stdHours(editing),split=edSplitOn();$("splitBox").hidden=!split;
  $("edStd").hidden=!work||!edD||split;$("edStd").textContent=t("Turno da {a} ore. Usa la durata standard di {b} ore",{a:hrs(edD),b:hrs(std)});
  $("otLabel").textContent=t("Ore in più o in meno rispetto alle {h}",{h:hrs(edBase())});
  $("phOut").textContent=hrs(edH)+" h";$("phHelp").textContent=edH>=std?t("Giornata intera."):t("Il resto della giornata conta come lavorato normalmente. Le ore di permesso si scalano da quelle che ti spettano.");
  const s=$("edStart").value;$("otOut").textContent=(edOt>0?"+":edOt<0?"−":"")+hrs(Math.abs(edOt))+" h";
  if(okT(s)&&(!split||okT($("edStart2").value))){const i=info(editing,edEntry());$("edSpan").className="span t-"+slot(s);$("edEnd").textContent=hm(i.end)+(i.plus?" (+1)":"");
    $("edDur").textContent=t("{h} ore",{h:hrs(i.dur)})+(i.split?", "+t("pausa {x}",{x:span((i.segs[1].start-i.segs[0].end)/60000)}):"")+(i.night?", "+t("{h} notturne",{h:hrs(i.night)}):"");}
  else{$("edSpan").className="span t-x";$("edEnd").textContent="--:--";$("edDur").textContent="";}}
function openEditor(k){edDirty=false;clearTimeout(edT);edT=null;editing=k;const d=dateOf(k),e=S.days[k],hol=holiday(k);
  $("edTitle").textContent=fWDM(d);
  $("edSub").textContent=(hol?hol+". ":"")+(d.getDay()===6?t("Turno standard di {h} ore perché è sabato.",{h:hrs(stdHours(k))}):t("Turno standard di {h} ore.",{h:hrs(stdHours(k))}));
  const p0=S.settings.presets[mainP()];
  $("k-"+(e?e.k:"w")).checked=true;edOt=e&&e.k==="w"?e.ot||0:0;edH=e&&e.k==="p"?permH(k,e):stdHours(k);$("edNote").value=e?e.n||"":"";
  edLoad(e&&e.k==="w"?e:presetEntry(p0));edL=new Set(e&&e.l||[]);edLabels();
  $("edPresets").innerHTML=S.settings.presets.map((p,i)=>p.j===2?"":'<button type="button" class="chip" data-i="'+i+'"><i class="d-'+slot(p.t)+'"></i>'+esc(p.n)+" <small>"+presetSub(p)+"</small></button>").join("");
  xLoad(k);edCoLock(e);edDelVis();edRefresh();openDlg($("ed"));}
/* MyTurn Business: un turno dell'azienda si guarda ma non si cambia; restano note, ore in più ed etichette */
function edCoLock(e){const co=e&&e.co;$("edForm").classList.toggle("colock",!!co);$("edCo").hidden=!co;
  ["k-w","k-r","k-f","k-p","k-m","edStart","edSplit","edD1","edStart2","edD2","edStd","phMinus","phPlus"].forEach(id=>{$(id).disabled=!!co;});
  $("edPresets").querySelectorAll("button").forEach(b=>b.disabled=!!co);
  if(co){const was=coNew[editing]&&coNew[editing].p;
    $("edCo").textContent=t("Turno di {x}: lo decide l'azienda. Puoi aggiungere note, ore in più ed etichette.",{x:coTeamName(co.t)})+(co.n?" "+t("Nota dell'azienda: {n}",{n:co.n}):"")+
      (was?" "+t("Prima era: {x}.",{x:describe(editing,was)}):"");coSeen(editing);}}
const edDelVis=()=>{$("edDel").hidden=!(S.days[editing]||S.oc[editing]||S.j2[editing])||!!(S.days[editing]&&S.days[editing].co);};
const j2P=()=>S.settings.presets.map((p,i)=>[p,i]).filter(x=>x[0].j===2);
function xLoad(k){const s0=S.settings,o=S.oc[k],j=S.j2[k];
  $("ocBox").hidden=!(s0.ocOn||o);$("ocOn").checked=!!o;$("ocRow").hidden=!o;$("ocS").value=o?o.s:s0.ocS;$("ocD").value=o?o.d:s0.ocD;$("ocX").value=o&&o.x?o.x:"";
  $("j2Box").hidden=!J2on();$("j2Lbl").textContent=j2Name();$("j2On").checked=!!j;$("j2Row").hidden=!j;
  const jp=j2P();$("j2S").value=j?j.s:jp.length?jp[0][0].t:"18:00";$("j2D").value=j?j.d:jp.length&&jp[0][0].d||s0.j2.d;
  $("j2Presets").innerHTML=jp.map(x=>'<button type="button" class="chip" data-i="'+x[1]+'"><i class="d-j"></i>'+esc(x[0].n)+" <small>"+presetSub(x[0])+"</small></button>").join("");$("j2Presets").hidden=!jp.length;}
function xCommit(){const k=editing;if(!k)return;
  if($("ocOn").checked){const v=$("ocS").value;if(okT(v))S.oc[k]=normOc({[k]:{s:v,d:+$("ocD").value,x:+$("ocX").value}})[k];}else delete S.oc[k];
  if($("j2On").checked){const v=$("j2S").value;if(okT(v)){const n=S.j2[k]&&S.j2[k].n;S.j2[k]=normJ2({[k]:{s:v,d:+$("j2D").value,n}})[k];}}else delete S.j2[k];
  $("ocRow").hidden=!$("ocOn").checked;$("j2Row").hidden=!$("j2On").checked;mark(monthId(k),k);render();edDelVis();}
["ocBox","j2Box"].forEach(id=>["input","change"].forEach(ev=>$(id).addEventListener(ev,e=>{e.stopPropagation();if(ev==="input"&&e.target.type==="checkbox")return;xCommit();})));
$("j2Presets").addEventListener("click",ev=>{const b=ev.target.closest("[data-i]");if(!b)return;const p=S.settings.presets[+b.dataset.i];if(!p)return;$("j2S").value=p.t;$("j2D").value=p.d||S.settings.j2.d;xCommit();});
let edT=null,edDirty=false;
function edTouch(delay){edDirty=true;clearTimeout(edT);edT=setTimeout(edCommit,delay==null?250:delay);}
function edFlush(){if(edT){clearTimeout(edT);edT=null;edCommit();}}
function edCommit(){edT=null;if(!edDirty||!editing)return;const k=kindSel(),n=$("edNote").value.trim();
  const cur0=S.days[editing];if(cur0&&cur0.co){const e2=Object.assign({},cur0,{n});
    if(e2.k==="w"){e2.ot=edOt;const ids=[...edL].filter(id=>S.settings.labels.some(l=>l.id===id));if(ids.length)e2.l=ids;else delete e2.l;}
    apply([[editing,normEntry(e2)]],null);edDelVis();return;}
  if(k==="w"&&(!okT($("edStart").value)||edSplitOn()&&!okT($("edStart2").value)))return;
  let e={k,n};if(k==="w"){e=edEntry();e.n=n;const ids=[...edL].filter(id=>S.settings.labels.some(l=>l.id===id));if(ids.length)e.l=ids;e=normEntry(e);}
  if(k==="p"&&edH!==stdHours(editing))e.h=edH;
  const prevK=S.days[editing]&&S.days[editing].k;apply([[editing,e]],null);edDelVis();
  if((k==="f"||k==="p")&&prevK!==k)leaveToast(editing);}
$("edForm").addEventListener("input",ev=>{edRefresh();edTouch(ev.target.id==="edNote"?500:250);});
function edLoad(e){$("edStart").value=e.s;const split=okT(e.s2);$("edSplit").checked=split;
  if(split){const[a,b]=splitHours(editing,e);edD=0;$("edD1").value=a;$("edStart2").value=e.s2;$("edD2").value=b;}else{edD=e.d||0;$("edD1").value="";$("edStart2").value="";$("edD2").value="";}}
$("edPresets").addEventListener("click",ev=>{const b=ev.target.closest("[data-i]");if(!b)return;const p=S.settings.presets[+b.dataset.i];if(!p)return;edOt=0;edLoad(presetEntry(p));edRefresh();edTouch();});
$("edSplit").addEventListener("change",()=>{if(edSplitOn()&&!okT($("edStart2").value)&&okT($("edStart").value)){const std=stdHours(editing),a=(edD||std)/2,m=(toMin($("edStart").value)+Math.round(a*60)+240)%1440;
    $("edD1").value=a;$("edD2").value=Math.max(0.5,(edD||std)-a);$("edStart2").value=pad(Math.floor(m/60))+":"+pad(m%60);}edRefresh();edTouch();});
$("edLabels").addEventListener("click",ev=>{const b=ev.target.closest("[data-l]");if(!b)return;const id=b.dataset.l;if(edL.has(id))edL.delete(id);else edL.add(id);b.setAttribute("aria-pressed",edL.has(id));edTouch();});
$("edLabMng").onclick=()=>{openLabels();setTimeout(()=>$("ed").close(),0);};
$("edStd").onclick=()=>{edD=0;edOt=0;edRefresh();edTouch();};
$("phMinus").onclick=()=>{edH=Math.max(0.5,edH-0.5);edRefresh();edTouch();};
$("phPlus").onclick=()=>{edH=Math.min(16,edH+0.5);edRefresh();edTouch();};
$("otMinus").onclick=()=>{edOt=Math.max(0.5-edBase(),edOt-0.5);edRefresh();edTouch();};
$("otPlus").onclick=()=>{edOt=Math.min(8,edOt+0.5);edRefresh();edTouch();};
$("ed").addEventListener("close",()=>{edFlush();edDirty=false;});
$("edDel").onclick=()=>{clearTimeout(edT);edT=null;edDirty=false;const k=editing;$("ed").close();const ch=[];if(S.days[k])ch.push([k,null]);if(S.oc[k])ch.push([k,null,"oc"]);if(S.j2[k])ch.push([k,null,"j2"]);if(ch.length)apply(ch,t("Giornata svuotata."));};
$("edForm").addEventListener("submit",ev=>{ev.preventDefault();edFlush();$("ed").close();});
/* finestre: la pagina dietro resta ferma */
let lockY=0;
function lockPage(){if(document.body.classList.contains("locked"))return;lockY=window.scrollY;document.body.style.top=-lockY+"px";document.body.classList.add("locked");}
function unlockPage(){if(document.querySelector("dialog[open]")||!document.body.classList.contains("locked"))return;document.body.classList.remove("locked");document.body.style.top="";window.scrollTo(0,lockY);}
function openDlg(d){lockPage();if(d.open)return;d.tabIndex=-1;d.showModal();d.focus({preventScroll:true});}
function showField(id){setTimeout(()=>{const el=$(id);if(!el)return;el.scrollIntoView({block:"center",behavior:"smooth"});const f=el.closest(".field")||el;f.classList.remove("flash");void f.offsetWidth;f.classList.add("flash");},120);}
[$("ed"),$("st"),$("pd"),$("cy"),$("im"),$("sh"),$("tl"),$("rc"),$("pr"),$("lb"),$("wh"),$("lv"),$("hb"),$("py"),$("j2"),$("ic"),$("bp"),$("hp"),$("ac"),$("rm"),$("al"),$("sy"),$("co")].forEach(dlg=>{dlg.addEventListener("click",ev=>{if(ev.target===dlg)dlg.close();});dlg.addEventListener("close",unlockPage);});
/* niente zoom con due dita o doppio tocco (Safari ignora user-scalable) */
["gesturestart","gesturechange","gestureend"].forEach(t=>document.addEventListener(t,ev=>ev.preventDefault(),{passive:false}));
document.addEventListener("touchmove",ev=>{if(ev.touches.length>1)ev.preventDefault();},{passive:false});
let lastTouch=0;document.addEventListener("touchend",ev=>{const n=Date.now();if(n-lastTouch<300&&!ev.target.closest("input,textarea"))ev.preventDefault();lastTouch=n;},{passive:false});

/* ---------- interactions ---------- */
let swiped=false;
function dayClick(ev){if(swiped){swiped=false;return;}const b=ev.target.closest("[data-k]");if(!b)return;const k=b.dataset.k;
  if(!brush&&!lbrush&&!ocbrush||$("q").value.trim()&&listView()){openEditor(k);return;}
  const old=S.days[k],note=old?old.n||"":"",ch=[],s0=S.settings;
  if(brush==="x"){if(old)ch.push([k,null]);if(S.oc[k])ch.push([k,null,"oc"]);if(S.j2[k])ch.push([k,null,"j2"]);if(ch.length)apply(ch,null);return;}
  if(ocbrush){if(!brush&&S.oc[k])ch.push([k,null,"oc"]);else if(!S.oc[k])ch.push([k,{s:s0.ocS,d:s0.ocD,x:0},"oc"]);}
  const P=brush&&brush[0]==="w"?s0.presets[+brush.slice(1)]:null;
  if(P&&P.j===2){const o=S.j2[k];ch.push([k,{s:P.t,d:P.d||s0.j2.d,...(o&&o.n?{n:o.n}:{})},"j2"]);apply(ch,null);return;}
  if(!brush&&!lbrush){apply(ch,null);return;}
  let e=old?Object.assign({},old):null;
  if(P){e=presetEntry(P);e.n=note;if(old&&old.l)e.l=old.l.slice();}
  else if(brush)e={k:brush,n:note};
  if(lbrush){if(!e||e.k!=="w"){if(!brush){if(ch.length)apply(ch,null);else toast(t("Le etichette vanno sui giorni con un turno: scegli anche un turno."));return;}}
    else{const l=new Set(e.l||[]);if(brush)l.add(lbrush);else if(l.has(lbrush))l.delete(lbrush);else l.add(lbrush);e.l=[...l];if(!e.l.length)delete e.l;}}
  ch.push([k,normEntry(e)]);apply(ch,null);if(brush==="f")leaveToast(k);}
$("grid").addEventListener("click",dayClick);$("list").addEventListener("click",dayClick);
function setView(list){try{localStorage.setItem("myturn-view",list?"list":"cal");}catch(e){}render();}
$("vCal").onclick=()=>setView(false);$("vList").onclick=()=>setView(true);
let qT=null;$("q").addEventListener("input",()=>{clearTimeout(qT);qT=setTimeout(render,120);});
function leaveToast(k){const y=+k.slice(0,4),L=leaveYear(y);
  if(S.days[k]&&S.days[k].k==="f"&&L.fLeft!==null){if(L.fLeft<0)toast(t("Attenzione: nel {y} hai superato le ferie che ti spettano.",{y}));else if(L.fLeft<=2)toast(L.fLeft===0?t("Hai usato tutte le ferie del {y}.",{y}):tn(L.fLeft,"Ti restano {n} giorno di ferie nel {y}.","Ti restano {n} giorni di ferie nel {y}.",{y}));}
  if(S.days[k]&&S.days[k].k==="p"&&L.pLeft!==null){if(L.pLeft<0)toast(t("Attenzione: nel {y} hai superato i permessi che ti spettano.",{y}));else if(L.pLeft<=8)toast(t("Ti restano {h} ore di permesso nel {y}.",{h:hrs(L.pLeft),y}));}}
$("chips").addEventListener("click",ev=>{const b=ev.target.closest("[data-b]");if(!b)return;brush=brush===b.dataset.b?null:b.dataset.b;if(brush==="x"){lbrush=null;ocbrush=false;}renderChips();});
$("lchips").addEventListener("click",ev=>{if(ev.target.closest("[data-lbadd]")){openLabels();return;}if(ev.target.closest("[data-oc]")){ocbrush=!ocbrush;if(ocbrush&&brush==="x")brush=null;renderChips();return;}const b=ev.target.closest("[data-lb]");if(!b)return;lbrush=lbrush===b.dataset.lb?null:b.dataset.lb;if(lbrush&&brush==="x")brush=null;renderChips();});
function shift(n){view=new Date(view.getFullYear(),view.getMonth()+n,1);render();}
$("prev").onclick=()=>shift(-1);
$("next").onclick=()=>shift(1);
$("todayBtn").onclick=()=>{const n=new Date();view=new Date(n.getFullYear(),n.getMonth(),1);render();};
let tx=0,ty=0;
$("grid").addEventListener("touchstart",ev=>{tx=ev.touches[0].clientX;ty=ev.touches[0].clientY;swiped=false;},{passive:true});
$("grid").addEventListener("touchend",ev=>{const dx=ev.changedTouches[0].clientX-tx,dy=ev.changedTouches[0].clientY-ty;
  if(Math.abs(dx)>60&&Math.abs(dy)<40){swiped=true;shift(dx<0?1:-1);setTimeout(()=>{swiped=false;},400);}},{passive:true});

/* ---------- tema ---------- */
function getTheme(){try{const t=localStorage.getItem("myturn-theme");return t==="light"||t==="dark"?t:"auto";}catch(e){return"auto";}}
function applyTheme(t){const r=document.documentElement;if(t==="auto")r.removeAttribute("data-theme");else r.setAttribute("data-theme",t);
  const dark=t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m=>{m.setAttribute("content",dark?"#090a0e":"#f1f2f6");m.removeAttribute("media");});
  if(CAP.SystemBars)CAP.SystemBars.setStyle({style:dark?"DARK":"LIGHT"}).catch(()=>{});}
document.addEventListener("change",ev=>{if(ev.target.name==="theme"){const t=ev.target.value;try{localStorage.setItem("myturn-theme",t);}catch(e){}applyTheme(t);}});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>applyTheme(getTheme()));

/* ---------- impostazioni ---------- */
let stDraft=[];
function renderPresets(){const n=stDraft.length,U=t("ore");
  const J=J2on();$("prJ2Help").hidden=!J;
  $("stPresets").innerHTML=stDraft.map((p,i)=>'<div class="preset-row"><i class="d-'+(J&&p.j===2?"j":okT(p.t)?slot(p.t):"x")+'"></i><input type="text" id="pn-'+i+'" data-i="'+i+'" data-f="n" aria-label="'+esc(t("Nome turno rapido {n}",{n:i+1}))+'" maxlength="16" placeholder="'+esc(t("Nome"))+'" value="'+esc(p.n)+'"><button type="button" class="del" data-del="'+i+'" aria-label="'+esc(t("Elimina turno rapido {n}",{n:i+1}))+'"'+(n<=1?" disabled":"")+'>×</button>'
    +'<div class="pr2"><input type="time" id="pt-'+i+'" data-i="'+i+'" data-f="t" aria-label="'+esc(t("Inizio turno rapido {n}",{n:i+1}))+'" step="300" value="'+p.t+'"><label class="unit"><input type="number" id="pd-'+i+'" data-i="'+i+'" data-f="d" aria-label="'+esc(p.sp?t("Durata prima fascia in ore"):t("Durata turno rapido {n} in ore",{n:i+1}))+'" min="0.5" max="16" step="0.5" placeholder="'+esc(p.sp?t("Metà"):t("Standard"))+'" value="'+(p.d||"")+'"><span>'+U+'</span></label></div>'
    +'<div class="pr3">'+(J?'<select id="pj-'+i+'" data-i="'+i+'" data-f="j" aria-label="'+esc(t("Lavoro del turno rapido {n}",{n:i+1}))+'"><option value="1">'+t("Lavoro principale")+'</option><option value="2"'+(p.j===2?" selected":"")+">"+esc(j2Name())+"</option></select>":"")
    +(J&&p.j===2?"":'<label class="check"><input type="checkbox" id="psp-'+i+'" data-i="'+i+'" data-f="sp"'+(p.sp?" checked":"")+'> '+t("Spezzato")+'</label>')
    +(p.sp&&!(J&&p.j===2)?'<div class="pr2" style="grid-column:auto"><input type="time" id="pt2-'+i+'" data-i="'+i+'" data-f="t2" aria-label="'+esc(t("Riprende alle, turno rapido {n}",{n:i+1}))+'" step="300" value="'+(p.t2||"")+'"><label class="unit"><input type="number" id="pd2-'+i+'" data-i="'+i+'" data-f="d2" aria-label="'+esc(t("Durata seconda fascia in ore"))+'" min="0.5" max="16" step="0.5" placeholder="'+esc(t("Il resto"))+'" value="'+(p.d2||"")+'"><span>'+U+'</span></label></div>':"")+"</div></div>").join("");
  $("stAdd").disabled=n>=MAX_PRESETS;$("stAdd").textContent=n>=MAX_PRESETS?t("Massimo {n} turni rapidi",{n:MAX_PRESETS}):t("+ Aggiungi turno rapido");}
$("stPresets").addEventListener("input",ev=>{const el=ev.target,i=+el.dataset.i;if(isNaN(i))return;
  if(el.dataset.f==="j"){const p=stDraft[i];p.j=el.value==="2"?2:0;if(p.j)p.sp=false;renderPresets();const f=$("pj-"+i);if(f)f.focus();return;}
  if(el.dataset.f==="sp"){const p=stDraft[i];p.sp=el.checked;if(p.sp&&!okT(p.t2)&&okT(p.t)){const m=(toMin(p.t)+Math.round((+p.d||S.settings.wd/2)*60)+240)%1440;p.t2=pad(Math.floor(m/60))+":"+pad(m%60);}renderPresets();const f=$("psp-"+i);if(f)f.focus();return;}
  stDraft[i][el.dataset.f]=el.value;
  if(el.dataset.f==="t"&&!(J2on()&&stDraft[i].j===2)){const dot=el.closest(".preset-row").querySelector("i");dot.className="d-"+(okT(el.value)?slot(el.value):"x");}});
$("stPresets").addEventListener("click",ev=>{const b=ev.target.closest("[data-del]");if(!b||stDraft.length<=1)return;const i=+b.dataset.del,gone=stDraft.splice(i,1)[0];renderPresets();commitPresets();
  toast(t("Turno rapido «{x}» eliminato.",{x:gone.n||gone.t}),()=>{stDraft.splice(i,0,gone);if($("pr").open)renderPresets();commitPresets();});});
$("stAdd").onclick=()=>{if(stDraft.length>=MAX_PRESETS)return;const last=stDraft[stDraft.length-1];let t="08:00";
  if(last&&okT(last.t)){const m=(toMin(last.t)+60*(+last.d||S.settings.wd))%1440;t=pad(Math.floor(m/60))+":"+pad(m%60);}
  stDraft.push({n:"",t,d:""});renderPresets();commitPresets();const el=$("pn-"+(stDraft.length-1));if(el)el.focus();};
function curSym(){try{return (0).toLocaleString(LOC,{style:"currency",currency:CUR}).replace(/[\d\s.,\u00a0\u202f]/g,"")||CUR;}catch(e){return CUR;}}
function renderCountryUI(){const s=S.settings,C=ctry(),opt=(v,l,sel)=>'<option value="'+esc(v)+'"'+(sel?" selected":"")+">"+esc(l)+"</option>";
  $("stCountry").innerHTML=Object.keys(CTRYS).map(c=>[c,ctryName(c)]).sort((a,b)=>a[1].localeCompare(b[1],LOC)).map(x=>opt(x[0],x[1],x[0]===s.country)).join("");
  const regs=Object.keys(C.reg||{});$("stRegBox").hidden=!regs.length;
  $("stRegion").innerHTML=opt("",C.regNone?locName(C.regNone):t("Nessuna in particolare"),!s.region)+regs.map(r=>opt(r,locName(C.reg[r].n),r===s.region)).join("");
  const pats=C.patrons||[];const P=s.patron;$("stPatL").textContent=t(C.patrons?"Santo patrono":"Festa locale");$("stPatHelp").textContent=t(C.patrons?"La festa patronale conta come festivo nel calendario, nella banca ore e nella paga. Controlla la data con il tuo contratto o il tuo comune.":"Una festa del tuo comune o del tuo contratto: conta come festivo nel calendario, nella banca ore e nella paga.");
  $("stNote").hidden=!C.note;if(C.note)$("stNote").textContent=t(C.note);
  $("stPatron").innerHTML=opt("",t(C.patrons?"Nessuno":"Nessuna|festa"),!P)+pats.map(p=>opt("c:"+p[0],p[0]+" – "+p[2],P&&P.c===p[0])).join("")+opt("d",t("Un'altra data…"),P&&!!P.d);
  $("stPatCustom").hidden=!(P&&P.d);
  $("stPatMon").innerHTML=MONTHS.map((m,i)=>opt(pad(i+1),m,P&&P.d&&P.d.slice(0,2)===pad(i+1))).join("");
  if(P&&P.d)$("stPatDay").value=+P.d.slice(3);
  $("stPNightL").textContent=t("Notturno {r}",{r:nightTxt()});
  $("stRRest").value=RULES.rest;$("stRWeek").value=RULES.maxWeek;$("stRNf").value=RULES.nightFrom;$("stRNt").value=RULES.nightTo;$("stRReset").hidden=!S.settings.rules;
  $("stRules").textContent=RULES.adv?t("{c}: la legge non fissa un riposo minimo tra due turni. L'app avvisa sotto le {r} ore e sopra le {w} ore a settimana. La settimana inizia di {d}.",{c:ctryName(S.settings.country),r:RULES.rest,w:RULES.maxWeek,d:DAYS[WS]}):t("{c}: almeno {r} ore di riposo tra due turni, in media al massimo {w} ore a settimana, riposo settimanale di {k} ore. La settimana inizia di {d}.",{c:ctryName(S.settings.country),r:RULES.rest,w:RULES.maxWeek,k:RULES.weeklyRest,d:DAYS[WS]});
  $("stRateU").textContent=$("stJ2RU").textContent=curSym()+"/h";$("stOcPayU").textContent=curSym();}
function commitCountry(ev){const s=S.settings,id=ev.target.id;let country=s.country,region=s.region,patron=s.patron;
  if(id==="stCountry"){country=$("stCountry").value;region="";patron=null;S.settings.rules=null;}
  else if(id==="stRegion")region=$("stRegion").value;
  else{const v=$("stPatron").value;
    if(!v)patron=null;else if(v.startsWith("c:"))patron={c:v.slice(2)};
    else{const day=Math.max(1,Math.min(31,+$("stPatDay").value||1)),mo=$("stPatMon").value||"01";patron={d:mo+"-"+pad(day),n:""};$("stPatDay").value=day;}}
  S.settings=normSettings(Object.assign({},s,{country,region,patron}));applyCountry();mark();renderCountryUI();render();}
function commitRules(){const C=ctry(),r=C.rules||{},nt=r.night||[22,6],base={rest:r.rest||11,maxWeek:lawWeek(r),nf:nt[0],nt:nt[1]},u={};
  [["stRRest","rest"],["stRWeek","maxWeek"],["stRNf","nf"],["stRNt","nt"]].forEach(([id,k])=>{const v=$(id).value;if(v!==""&&+v!==base[k])u[k]=+v;});
  S.settings=normSettings(Object.assign({},S.settings,{rules:Object.keys(u).length?u:null}));applyCountry();mark();renderCountryUI();render();}
["stRRest","stRWeek","stRNf","stRNt"].forEach(id=>{$(id).addEventListener("input",ev=>ev.stopPropagation());$(id).addEventListener("change",ev=>{ev.stopPropagation();commitRules();});});
$("stRReset").onclick=()=>{S.settings=normSettings(Object.assign({},S.settings,{rules:null}));applyCountry();mark();renderCountryUI();render();};
["stCountry","stRegion","stPatron","stPatDay","stPatMon"].forEach(id=>$(id).addEventListener("change",ev=>{ev.stopPropagation();commitCountry(ev);}));
["stPatDay"].forEach(id=>$(id).addEventListener("input",ev=>ev.stopPropagation()));
/* campi di ore, ferie, banca ore e paga: stanno in Strumenti, si salvano da soli come le impostazioni */
function fillWork(){const s=S.settings;renderCountryUI();$("stWd").value=s.wd;$("stSat").value=s.sat;$("stRate").value=s.rate||"";
  $("stFerie").value=s.ferie||"";$("stPerm").value=s.perm||"";$("stWeek").value=s.week;$("stBankFrom").value=s.bankFrom||bankStart();$("stBank0").value=s.bank0||"";
  $("stPOt").value=s.pOt||"";$("stPNight").value=s.pNight||"";$("stPSun").value=s.pSun||"";$("stPHol").value=s.pHol||"";
  $("stOcOn").checked=!!s.ocOn;$("stOcS").value=s.ocS;$("stOcD").value=s.ocD;$("stOcPay").value=s.ocPay||"";
  $("stJ2On").checked=!!s.j2.on;$("stJ2N").value=s.j2.n;$("stJ2D").value=s.j2.d;$("stJ2R").value=s.j2.rate||"";workVis();}
function workVis(){$("stOcBox").hidden=$("stOcHelp").hidden=!$("stOcOn").checked;$("stOcPayBox").hidden=!S.settings.ocOn;$("stJ2Box").hidden=!$("stJ2On").checked;}
const WK={stOcS:"wh",stOcD:"wh",stOcPay:"py",stJ2N:"j2",stJ2R:"j2",stWd:"wh",stSat:"wh",stFerie:"lv",stPerm:"lv",stWeek:"hb",stBankFrom:"hb",stBank0:"hb",stRate:"py",stPOt:"py",stPNight:"py",stPSun:"py",stPHol:"py"};
function openWork(id,focus){fillWork();if($("tl").open)$("tl").close();openDlg($(id));
  if(focus)showField(focus);}
function openSettings(focus){if(focus&&WK[focus])return openWork(WK[focus],focus);try{renderAccount();}catch(e){}renderUpInfo();renderCountryUI();$("stLang").innerHTML=Object.keys(LANGS).map(l=>'<option value="'+l+'"'+(l===LANG?" selected":"")+">"+LANGS[l].n+"</option>").join("");const s=S.settings;$("stWd").value=s.wd;$("stSat").value=s.sat;$("stRate").value=s.rate||"";
  $("stFerie").value=s.ferie||"";$("stPerm").value=s.perm||"";$("stWeek").value=s.week;$("stBankFrom").value=s.bankFrom||bankStart();$("stBank0").value=s.bank0||"";
  $("stPOt").value=s.pOt||"";$("stPNight").value=s.pNight||"";$("stPSun").value=s.pSun||"";$("stPHol").value=s.pHol||"";$("th-"+getTheme()).checked=true;legalLinks();openDlg($("st"));
  if(focus)showField(focus);}
$("setBtn").onclick=()=>openSettings();
$("stLang").addEventListener("change",ev=>{ev.stopPropagation();setLang(ev.target.value);});
let lbDraft=[];
function renderLabels(){$("stLabels").innerHTML=lbDraft.map((l,i)=>'<div class="lab-row"><input type="text" id="lb-'+i+'" data-i="'+i+'" maxlength="24" placeholder="'+esc(t("Es. Reparto A, Pressa 3, Cassa 2"))+'" aria-label="'+esc(t("Etichetta {n}",{n:i+1}))+'" value="'+esc(l.n)+'"><button type="button" class="del" data-del="'+i+'" aria-label="'+esc(t("Elimina etichetta {n}",{n:i+1}))+'">×</button></div>').join("");
  $("stLabAdd").disabled=lbDraft.length>=MAX_LABELS;}
$("stLabels").addEventListener("input",ev=>{const i=+ev.target.dataset.i;if(!isNaN(i))lbDraft[i].n=ev.target.value;});
$("stLabels").addEventListener("click",ev=>{const b=ev.target.closest("[data-del]");if(!b)return;const i=+b.dataset.del,gone=lbDraft.splice(i,1)[0];renderLabels();
  const prevLabels=S.settings.labels.slice(),fix=[],back=[];
  for(const k in S.days){const e=S.days[k];if(e.l&&e.l.includes(gone.id)){back.push([k,e]);const ne=Object.assign({},e,{l:e.l.filter(x=>x!==gone.id)});if(!ne.l.length)delete ne.l;fix.push([k,ne]);}}
  commitLabels();if(fix.length)apply(fix,null);
  toast(fix.length?tn(fix.length,"Etichetta «{x}» eliminata da {n} giorno.","Etichetta «{x}» eliminata da {n} giorni.",{x:gone.n||t("senza nome")}):t("Etichetta «{x}» eliminata.",{x:gone.n||t("senza nome")}),()=>{lbDraft.splice(i,0,gone);if($("lb").open)renderLabels();
    S.settings=normSettings(Object.assign({},S.settings,{labels:prevLabels}));mark("settings","s");if(back.length)apply(back,null);else render();});});
$("stLabAdd").onclick=()=>{if(lbDraft.length>=MAX_LABELS)return;lbDraft.push({id:"l"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:""});renderLabels();const el=$("lb-"+(lbDraft.length-1));if(el)el.focus();};
$("payCard").addEventListener("click",ev=>{const s=ev.target.closest("[data-set]");if(s)openSettings(s.dataset.set);});
let stT=null;
function commitSettings(){stT=null;const s=S.settings,oldWd=s.wd,oldSat=s.sat,wd=+$("stWd").value||oldWd,sat=+$("stSat").value||oldSat;
  let week=$("stWeek").value;if(+week===Math.round((5*oldWd+oldSat)*100)/100&&(wd!==oldWd||sat!==oldSat)){week=Math.round((5*wd+sat)*100)/100;$("stWeek").value=week;}
  const bf=$("stBankFrom").value,autoFrom=!s.bankFrom&&bf===bankStart();
  S.settings=normSettings(Object.assign({},s,{wd,sat,rate:$("stRate").value,week,ferie:$("stFerie").value,perm:$("stPerm").value,bankFrom:autoFrom?"":bf,bank0:$("stBank0").value,
    pOt:$("stPOt").value,pNight:$("stPNight").value,pSun:$("stPSun").value,pHol:$("stPHol").value,
    ocOn:$("stOcOn").checked,ocS:$("stOcS").value,ocD:$("stOcD").value,ocPay:$("stOcPay").value,
    j2:{on:$("stJ2On").checked,n:$("stJ2N").value,d:$("stJ2D").value,rate:$("stJ2R").value}}));
  const S2=S.settings,on0=(s.j2.n||t("Secondo lavoro")).slice(0,16),nn=(S2.j2.n||t("Secondo lavoro")).slice(0,16);
  if(on0!==nn)S2.presets.forEach(p=>{if(p.j===2&&p.n===on0)p.n=nn;});
  if(S2.j2.on&&!s.j2.on&&!S2.presets.some(p=>p.j===2)&&S2.presets.length<MAX_PRESETS){S2.presets.push({n:(S2.j2.n||t("Secondo lavoro")).slice(0,16),t:"18:00",d:S2.j2.d,j:2});S.settings=normSettings(S2);}
  mark("settings","s");render();}
$("stForm").addEventListener("input",ev=>{if(ev.target.name==="theme"||/^st(Lang|Country|Region|Patron|PatDay|PatMon)$/.test(ev.target.id))return;clearTimeout(stT);stT=setTimeout(commitSettings,400);});
["wh","lv","hb","py","j2"].forEach(id=>{const d=$(id),f=d.querySelector("form");
  f.addEventListener("input",ev=>{if(/^stR(Rest|Week|Nf|Nt)$/.test(ev.target.id))return;if(ev.target.type==="checkbox"){workVis();clearTimeout(stT);commitSettings();return;}clearTimeout(stT);stT=setTimeout(commitSettings,400);});
  f.addEventListener("submit",ev=>{ev.preventDefault();d.close();});d.addEventListener("close",()=>{if(stT){clearTimeout(stT);commitSettings();}});
  $(id+"Btn").onclick=()=>openWork(id);});
$("st").addEventListener("close",()=>{if(stT){clearTimeout(stT);commitSettings();}});
$("stForm").addEventListener("submit",ev=>{ev.preventDefault();$("st").close();});

/* ---------- turni rapidi ed etichette (da Strumenti) ---------- */
let prT=null;
function commitPresets(){prT=null;const list=stDraft.filter(p=>okT(p.t)).map(p=>p.j===2?{n:p.n.trim()||t("Turno")+" "+p.t,t:p.t,d:p.d,j:2}:{n:p.n.trim()||t("Turno")+" "+p.t,t:p.t,d:p.d,t2:p.sp&&okT(p.t2)?p.t2:"",d2:p.sp?p.d2:""});
  if(!list.length)return;S.settings=normSettings(Object.assign({},S.settings,{presets:list}));mark("settings","s");render();}
function openPresets(){stDraft=S.settings.presets.map(p=>({n:p.n,t:p.t,d:p.d||"",sp:!!p.t2,t2:p.t2||"",d2:p.d2||"",j:p.j===2?2:0}));renderPresets();openDlg($("pr"));}
$("prForm").addEventListener("input",()=>{clearTimeout(prT);prT=setTimeout(commitPresets,400);});
$("pr").addEventListener("close",()=>{if(prT){clearTimeout(prT);commitPresets();}});
$("prForm").addEventListener("submit",ev=>{ev.preventDefault();$("pr").close();});
function commitLabels(){const labels=lbDraft.filter(l=>l.n.trim()).map(l=>({id:l.id,n:l.n.trim()}));S.settings=normSettings(Object.assign({},S.settings,{labels}));mark("settings","s");render();}
function openLabels(){lbDraft=S.settings.labels.map(l=>({id:l.id,n:l.n}));renderLabels();if(!lbDraft.length){lbDraft.push({id:"l"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:""});renderLabels();}openDlg($("lb"));}
let lbT=null;
$("lbForm").addEventListener("input",()=>{clearTimeout(lbT);lbT=setTimeout(()=>{lbT=null;commitLabels();},400);});
$("lb").addEventListener("close",()=>{if(lbT){clearTimeout(lbT);lbT=null;commitLabels();}});
$("lbForm").addEventListener("submit",ev=>{ev.preventDefault();$("lb").close();});
$("presetsBtn").onclick=()=>{openPresets();fromMenu();};
$("labelsBtn").onclick=()=>{openLabels();fromMenu();};

/* ---------- schermate: calendario e anno ---------- */
function setMode(m){mode=m;$("tabCal").setAttribute("aria-selected",m==="cal");$("tabYear").setAttribute("aria-selected",m==="yr");
  document.querySelector(".app").classList.toggle("yr",m==="yr");if(m==="yr"){brush=null;lbrush=null;ocbrush=false;renderYear();}else render();window.scrollTo(0,0);}
$("tabCal").onclick=()=>setMode("cal");
$("tabYear").onclick=()=>{yv=view.getFullYear();setMode("yr");};
$("yPrev").onclick=()=>{yv--;renderYear();};
$("yNext").onclick=()=>{yv++;renderYear();};
$("yNow").onclick=()=>{yv=new Date().getFullYear();renderYear();};
function yearData(y){const t=todayK(),M=[];for(let i=0;i<12;i++)M.push({h:0,n:0,ot:0,night:0,f:0,ph:0,m:0,bank:null,tm:0,tp:0,tn:0,fe:0});
  const T={h:0,n:0,ot:0,night:0,sat:0,fest:0,m:0,r:0,dur:0,tm:0,tp:0,tn:0,wd:[0,0,0,0,0,0,0]};
  for(const k in S.days){if(!k.startsWith(y+"-"))continue;const e=S.days[k],mo=M[+k.slice(5,7)-1];
    if(e.k==="w"){const i=info(k,e);mo.h+=i.dur;mo.n++;mo.night+=i.night;if(e.ot>0)mo.ot+=e.ot;T.h+=i.dur;T.n++;T.night+=i.night;if(e.ot>0)T.ot+=e.ot;const dow=dateOf(k).getDay();if(dow===6)T.sat++;if(dow===0||holiday(k)){T.fest++;mo.fe++;}
      const sl=slot(e.s);mo["t"+sl]++;T["t"+sl]++;T.wd[dow]++;T.dur+=i.dur;}
    else if(e.k==="f")mo.f++;else if(e.k==="p")mo.ph+=permH(k,e);else if(e.k==="m"){mo.m++;T.m++;}else T.r++;}
  T.oc=0;T.j2=0;T.j2n=0;for(const k in S.oc){if(!k.startsWith(y+"-"))continue;const x=S.oc[k].x||0,mo=M[+k.slice(5,7)-1];T.oc++;mo.h+=x;mo.ot+=x;T.h+=x;T.ot+=x;}
  j2List().forEach(x=>{if(x.k.startsWith(y+"-")){T.j2+=x.dur;T.j2n++;}});
  const st=bankStart();let run=bankAt(keyOf(new Date(y,0,0)));
  M.forEach((mo,i)=>{const a=keyOf(new Date(y,i,1)),b=keyOf(new Date(y,i+1,0));if(b<st||a>t)return;const from=a<st?st:a,to=b<t?b:t;mo.bank=bankDiff(from,to);run+=mo.bank;mo.run=run;});
  /* giorni di lavoro di fila (anche a cavallo dei mesi) e weekend liberi già passati */
  let row=0;T.streak=0;T.wkFree=0;T.wkAll=0;
  for(let d=new Date(y,0,1);d.getFullYear()===y;d=addDays(d,1)){const k=keyOf(d),w=S.days[k]&&S.days[k].k==="w";row=w?row+1:0;if(row>T.streak)T.streak=row;
    if(d.getDay()===0&&d.getDate()>0){const sat=keyOf(addDays(d,-1));if(sat.startsWith(y+"-")&&k<=t){T.wkAll++;if(!w&&!(S.days[sat]&&S.days[sat].k==="w"))T.wkFree++;}}}
  return{M,T,L:leaveYear(y)};}
function renderYear(){const y=yv,D=yearData(y),T=D.T,cur=new Date(),curY=cur.getFullYear();
  $("yTitle").innerHTML=t("Anno")+" <span>"+y+"</span>";
  let h='<div class="eyebrow">'+t("Totale del {y}",{y})+'</div><div class="total"><strong>'+hrs(T.h)+"</strong><span>"+tn(T.n,"ore in {n} turno","ore in {n} turni")+'</span></div><div class="tiles">';
  const tile=(v,l,wide)=>{h+='<div class="tile'+(wide?" wide":"")+'"><strong>'+v+"</strong><span>"+l+"</span></div>";};
  tile(hrs(T.ot)+" h",t("Ore extra"));tile(hrs(T.night)+" h",t("Ore notturne, {r}",{r:nightTxt()}));tile(T.sat,t("Sabati lavorati"));tile(T.fest,t("Domeniche e festivi"));
  tile(dU(T.r),t("Riposi segnati"));tile(dU(T.m),t("Malattia"));
  if(T.oc)tile(T.oc,t("Reperibilità"));if(J2on()&&T.j2n)tile(hrs(T.j2)+" h",esc(j2Name()));
  $("yTot").innerHTML=h+"</div>";
  const yl=workList().filter(x=>x.k.startsWith(y+"-")),yp=$("yPay"),ylb=$("yLab"),LM=lblMap(),agg={};
  yp.hidden=!(S.settings.rate>0);if(!yp.hidden)yp.innerHTML=payHtml(t("Stima paga del {y}",{y}),payFor(yl,y+"-"));
  yl.forEach(x=>labelsOf(S.days[x.k],LM).forEach(n=>{const a=agg[n]=agg[n]||{d:0,h:0};a.d++;a.h+=x.dur;}));
  const names=Object.keys(agg).sort((a,b)=>agg[b].h-agg[a].h);ylb.hidden=!names.length;
  if(names.length){const mx=agg[names[0]].h||1;ylb.innerHTML='<div class="eyebrow">'+t("Etichette nel {y}",{y})+'</div><div class="ylab">'+names.map(n=>'<div><b>'+esc(n)+"</b><span>"+tn(agg[n].d,"{n} giorno","{n} giorni")+", "+hrs(agg[n].h)+' h</span><span class="track"><i style="width:'+(agg[n].h/mx*100)+'%"></i></span></div>').join("")+'</div><p class="note">'+t("Per cercare i singoli giorni usa la vista elenco nel calendario.")+'</p>';}
  yp.classList.toggle("ywide",ylb.hidden);ylb.classList.toggle("ywide",yp.hidden);
  // banca ore
  const st=bankStart(),endY=keyOf(new Date(y,11,31)),endK=endY<todayK()?endY:todayK(),started=keyOf(new Date(y,0,1))<=todayK()&&endY>=st;
  let b='<div class="eyebrow">'+t("Banca ore")+'</div>';
  if(!started)b+='<p class="note">'+(y>curY?t("Questo anno non è ancora iniziato."):t("La banca ore parte dal {d}.",{d:dateIt(st)}))+"</p>";
  else{const v=bankAt(endK);b+='<div class="big '+(v<-0.004?"neg":v>0.004?"pos":"")+'">'+signed(v)+' h</div><p class="note">'+(endY<todayK()?t("Saldo al {d}.",{d:fDMYl(new Date(y,11,31))}):t("Saldo a oggi."))+" "+(v>0.004?t("Hai lavorato più ore di quelle da contratto."):v<-0.004?t("Hai lavorato meno ore di quelle da contratto."):t("Sei in pari con il contratto."))+"</p>"
    +'<div class="legend"><span>'+t("Contratto <b>{h} h</b> a settimana",{h:hrs(S.settings.week)})+"</span><span>"+t("Dal <b>{d}</b>",{d:dateIt(st)})+"</span>"+(S.settings.bank0?"<span>"+t("Partenza <b>{h} h</b>",{h:signed(S.settings.bank0)})+"</span>":"")+'</div><button type="button" class="linkbtn" data-set="stWeek">'+t("Cambia le impostazioni della banca ore")+'</button>';}
  $("yBank").innerHTML=b;
  // ferie e permessi
  const L=D.L;
  const lv=(F,used,plan,tot,left,allow,fmt,focus)=>{let o='<div class="lv"><div class="eyebrow">'+(F?t("Ferie"):t("Permessi"))+"</div>";
    const U=F?t("Usate"):t("Usati"),P=F?t("Programmate"):t("Programmati"),Sp=t("Spettanti");
    if(left===null){o+='<div class="head"><strong>'+fmt(tot)+"</strong><span>"+(F?t("giorni segnati nel {y}",{y}):t("ore segnate nel {y}",{y}))+'</span></div><div class="legend"><span>'+U+' <b>'+fmt(used)+"</b></span><span>"+P+" <b>"+fmt(plan)+'</b></span></div><button type="button" class="linkbtn" data-set="'+focus+'">'+t("Imposta quanti te ne spettano")+'</button>';}
    else{const over=left<0,max=Math.max(allow,tot)||1;
      o+='<div class="head"><strong class="'+(over?"neg":"")+'">'+fmt(Math.abs(left))+"</strong><span>"+(over?(F?t("giorni oltre il previsto"):t("ore oltre il previsto")):(F?t("giorni rimasti su {x}",{x:fmt(allow)}):t("ore rimaste su {x}",{x:fmt(allow)})))+'</span></div>'
        +'<div class="meter'+(over?" over":"")+'" role="img" aria-label="'+esc(t("{a} usati, {b} programmati su {c}",{a:fmt(used),b:fmt(plan),c:fmt(allow)}))+'"><i class="used" style="width:'+(used/max*100)+'%"></i><i class="plan" style="width:'+(plan/max*100)+'%"></i></div>'
        +'<div class="legend"><span>'+U+' <b>'+fmt(used)+"</b></span><span>"+P+" <b>"+fmt(plan)+"</b></span><span>"+Sp+" <b>"+fmt(allow)+"</b></span></div>";
      if(over)o+='<p class="warnline neg">'+(F?t("Hai segnato più ferie di quante te ne spettano."):t("Hai segnato più permessi di quanti te ne spettano."))+"</p>";
      else if(left<=(F?2:8)&&y>=curY)o+='<p class="warnline">'+(left===0?(F?t("Le hai finite."):t("Li hai finiti.")):(F?t("Stai per finirle."):t("Stai per finirli.")))+"</p>";}
    return o+"</div>";};
  $("yLeave").innerHTML='<div class="leave">'+lv(true,L.fUsed,L.fPlan,L.fTot,L.fLeft,S.settings.ferie,v=>v.toLocaleString(LOC),"stFerie")+lv(false,L.pUsed,L.pPlan,L.pTot,L.pLeft,S.settings.perm,v=>hrs(v)+" h","stPerm")+"</div>";
  // mesi
  const max=Math.max(1,...D.M.map(m=>m.h));let bars='<div class="bars" role="group" aria-label="'+esc(t("Ore per mese"))+'">';
  D.M.forEach((m,i)=>{bars+='<button type="button" data-ym="'+i+'"'+(y===curY&&i===cur.getMonth()?' aria-current="date"':"")+(m.h?"":' class="zero"')+' aria-label="'+esc(t("{m}: {h} ore. Apri il mese",{m:MONTHS[i],h:hrs(m.h)}))+'"><span class="v">'+(m.h?Math.round(m.h):"")+'</span><i style="height:'+(m.h/max*120)+'px"></i><span>'+MONTHS[i][0].toUpperCase()+"</span></button>";});
  bars+="</div>";
  renderYStats(y,D);
  const mu='<span class="muted">–</span>';
  let tb='<div class="tablewrap"><table class="ytable"><thead><tr><th>'+t("Mese")+'</th><th class="sm-hide">'+t("Turni")+"</th><th>"+t("Ore")+'</th><th class="sm-hide">'+t("Extra")+"</th><th>"+t("Ferie")+"</th><th>"+t("Perm.")+"</th><th>"+t("Banca")+"</th></tr></thead><tbody>";
  D.M.forEach((m,i)=>{tb+='<tr><td><button type="button" data-ym="'+i+'"><span class="mlong">'+MONTHS[i]+'</span><span class="mshort" aria-hidden="true">'+MON3[i]+'</span></button></td><td class="sm-hide">'+(m.n||'<span class="muted">0</span>')+"</td><td>"+hrs(m.h)+'</td><td class="sm-hide">'+(m.ot?hrs(m.ot):'<span class="muted">0</span>')+"</td><td>"+(m.f?dU(m.f):mu)+"</td><td>"+(m.ph?hrs(m.ph)+" h":mu)+"</td><td>"+(m.bank===null?mu:'<span class="'+(m.bank<-0.004?"neg":m.bank>0.004?"pos":"")+'">'+signed(m.bank)+"</span>")+"</td></tr>";});
  const bankTot=D.M.reduce((a,m)=>a+(m.bank||0),0),anyBank=D.M.some(m=>m.bank!==null);
  tb+='</tbody><tfoot><tr><td>'+t("Totale")+'</td><td class="sm-hide">'+T.n+"</td><td>"+hrs(T.h)+'</td><td class="sm-hide">'+hrs(T.ot)+"</td><td>"+dU(L.fTot)+"</td><td>"+hrs(L.pTot)+" h</td><td>"+(anyBank?'<span class="'+(bankTot<-0.004?"neg":bankTot>0.004?"pos":"")+'">'+signed(bankTot)+"</span>":"–")+"</td></tr></tfoot></table></div>";
  $("yMonths").innerHTML='<div class="eyebrow">'+t("Mese per mese")+'</div>'+bars+tb+'<p class="note">'+t("Tocca un mese per aprirlo nel calendario. La colonna Banca ore mostra quanto ogni mese ha aggiunto o tolto.")+'</p>';
}
/* statistiche dell'anno: tipi di turno, turni per mese, extra/notti/festivi, giorni della settimana, cifre chiave */
function renderYStats(y,D){const T=D.T,el=$("yStats");el.hidden=!T.n;if(!T.n){el.innerHTML="";return;}
  const pc=v=>Math.round(v/T.n*100)+"%",SL=[["m",T.tm,t("Mattina")],["p",T.tp,t("Pomeriggio")],["n",T.tn,t("Notte")]].filter(x=>x[1]);
  let h='<div class="eyebrow">'+t("Statistiche del {y}",{y})+'</div><div class="ysub" role="heading" aria-level="2">'+t("Tipi di turno")+'</div>'
    +'<div class="mix" role="img" aria-label="'+esc(SL.map(x=>x[2]+" "+x[1]).join(", "))+'">'+SL.map(x=>'<i class="d-'+x[0]+'" style="flex:'+x[1]+'"></i>').join("")+"</div>"
    +'<div class="legend mixl">'+SL.map(x=>'<span><i class="dot d-'+x[0]+'"></i>'+esc(x[2])+" <b>"+x[1]+"</b> · "+pc(x[1])+"</span>").join("")+"</div>";
  // turni per mese, divisi per tipo
  const mx=Math.max(1,...D.M.map(m=>m.n)),cur=new Date();
  h+='<div class="ysub" role="heading" aria-level="2">'+t("Turni per mese")+'</div><div class="sbars">'+D.M.map((m,i)=>'<button type="button" data-ym="'+i+'"'+(y===cur.getFullYear()&&i===cur.getMonth()?' aria-current="date"':"")
    +' aria-label="'+esc(t("{m}: {a} di mattina, {b} di pomeriggio, {c} di notte",{m:MONTHS[i],a:m.tm,b:m.tp,c:m.tn}))+'"><span class="v">'+(m.n||"")+'</span><span class="col">'
    +(m.tn?'<i class="d-n" style="height:'+(m.tn/mx*100)+'%"></i>':"")+(m.tp?'<i class="d-p" style="height:'+(m.tp/mx*100)+'%"></i>':"")+(m.tm?'<i class="d-m" style="height:'+(m.tm/mx*100)+'%"></i>':"")
    +'</span><span>'+MONTHS[i][0].toUpperCase()+"</span></button>").join("")+"</div>";
  // extra, notti e festivi mese per mese
  const mini=(lab,vals,fmt,cls)=>{const mv=Math.max(...vals);return '<div class="mini"><div class="minih"><span>'+esc(lab)+"</span><b>"+fmt(vals.reduce((a,b)=>a+b,0))+'</b></div><div class="minib" aria-hidden="true">'
    +vals.map(v=>'<i class="'+cls+(v?"":" z")+'" style="height:'+(mv?Math.max(v/mv*100,v?8:0):0)+'%"></i>').join("")+"</div></div>";};
  h+='<div class="ysub" role="heading" aria-level="2">'+t("Extra, notti e festivi")+'</div><div class="minis">'
    +mini(t("Ore extra"),D.M.map(m=>m.ot),v=>hrs(v)+" h","bx")+mini(t("Ore notturne"),D.M.map(m=>m.night),v=>hrs(v)+" h","d-n")+mini(t("Domeniche e festivi"),D.M.map(m=>m.fe),v=>String(v),"bh")+"</div>";
  // giorni della settimana
  const wmx=Math.max(1,...T.wd);
  h+='<div class="ysub" role="heading" aria-level="2">'+t("Giorni della settimana")+'</div><div class="wbars">'+[0,1,2,3,4,5,6].map(i=>{const dw=(WS+i)%7,d=addDays(new Date(2024,0,7),dw);
    return '<div><span>'+esc(df(d,{weekday:"short"}))+'</span><span class="track"><i style="width:'+(T.wd[dw]/wmx*100)+'%"></i></span><b>'+T.wd[dw]+"</b></div>";}).join("")+"</div>";
  // cifre chiave
  const prev=yearData(y-1).T;
  h+='<div class="tiles ykey"><div class="tile"><strong>'+hrs(T.dur/T.n)+" h</strong><span>"+t("Durata media del turno")+'</span></div><div class="tile"><strong>'+T.streak+"</strong><span>"+t("Giorni di lavoro di fila, al massimo")+"</span></div>"
    +(T.wkAll?'<div class="tile"><strong>'+T.wkFree+" / "+T.wkAll+"</strong><span>"+t("Weekend liberi")+"</span></div>":"")
    +(prev.n?'<div class="tile"><strong class="'+(T.h-prev.h<-0.004?"neg":T.h-prev.h>0.004?"pos":"")+'">'+signed(T.h-prev.h)+" h</strong><span>"+t("Rispetto al {y}",{y:y-1})+"</span></div>":"")+"</div>";
  el.innerHTML=h;}
$("yearView").addEventListener("click",ev=>{if(ev.target.closest("[data-paytoggle]"))return;const m=ev.target.closest("[data-ym]");if(m){view=new Date(yv,+m.dataset.ym,1);setMode("cal");return;}
  const s=ev.target.closest("[data-set]");if(s)openSettings(s.dataset.set);});

/* ---------- turnazione ciclica ---------- */
let cyDraft=[],cyRot="";
/* rotazioni pronte. Ruoli: M mattina, P pomeriggio, N notte (8 ore), G giorno e NN notte da 12 ore, R riposo.
   Ogni ruolo usa un turno rapido che c'è già (per orario e durata); se manca, viene aggiunto quando si applica. */
const ROT=[
  {id:"5x2",n:"Settimana 5 + 2",s:[["M",5],["R",2]]},
  {id:"mp",n:"Mattina e pomeriggio alternati",s:[["M",5],["R",2],["P",5],["R",2]]},
  {id:"3x8",n:"Rotazione settimanale 3 × 8",s:[["M",5],["R",2],["P",5],["R",2],["N",5],["R",2]]},
  {id:"2222",n:"Ciclo continuo 2-2-2-2",s:[["M",2],["P",2],["N",2],["R",2]]},
  {id:"q5",n:"In quinta",s:[["M",1],["P",1],["N",1],["R",2]]},
  {id:"223",n:"2-2-3 (Panama)",s:[["G",2],["R",2],["G",3],["R",2],["G",2],["R",3]]},
  {id:"pit",n:"Pitman",s:[["G",2],["R",2],["G",3],["R",2],["G",2],["R",3],["NN",2],["R",2],["NN",3],["R",2],["NN",2],["R",3]]},
  {id:"dup",n:"DuPont",s:[["NN",4],["R",3],["G",3],["R",1],["NN",3],["R",3],["G",4],["R",7]]},
  {id:"44",n:"4 e 4",s:[["G",4],["R",4],["NN",4],["R",4]]}];
const ROLE={M:{n:"Mattina",t:"06:00",d:8},P:{n:"Pomeriggio",t:"14:00",d:8},N:{n:"Notte",t:"22:00",d:8},G:{n:"Giorno 12 h",t:"07:00",d:12},NN:{n:"Notte 12 h",t:"19:00",d:12}};
const pDur=p=>p.d||S.settings.wd||8,pHr=p=>toMin(p.t)/60;
const ROLE_OK={M:p=>pDur(p)<11&&slot(p.t)==="m",P:p=>pDur(p)<11&&slot(p.t)==="p",N:p=>pDur(p)<11&&slot(p.t)==="n",
  G:p=>pDur(p)>=11&&pHr(p)>=5&&pHr(p)<12,NN:p=>pDur(p)>=11&&(pHr(p)>=17||pHr(p)<4)};
function rotRole(r){const i=S.settings.presets.findIndex(p=>p.j!==2&&!p.t2&&ROLE_OK[r](p));return i>=0?"p"+i:"new:"+r;}
const rotNew=r=>({n:t(ROLE[r].n),t:ROLE[r].t,d:ROLE[r].d});
const cyPreset=v=>v.startsWith("new:")?rotNew(v.slice(4)):(S.settings.presets[+v.slice(1)]||S.settings.presets[mainP()]);
const cyEntry=v=>v==="r"?{k:"r",n:""}:presetEntry(cyPreset(v));
const cyName=v=>v==="r"?t("Riposo"):cyPreset(v).n;
function rotRender(){$("cyRots").innerHTML=ROT.map(r=>{let len=0;const dots=[];r.s.forEach(([ro,c])=>{len+=c;for(let i=0;i<c;i++)dots.push(ro==="R"?"x":ro==="G"?"m":ro==="NN"?"n":ro.toLowerCase());});
    return '<button type="button" class="rot" data-rot="'+r.id+'" aria-pressed="'+(cyRot===r.id)+'"><b>'+esc(t(r.n))+'</b><span class="dots" aria-hidden="true">'+dots.slice(0,28).map(d=>'<i class="d-'+d+'"></i>').join("")+"</span><small>"+tn(len,"{n} giorno","{n} giorni")+(r.s.some(x=>x[0]==="G"||x[0]==="NN")?" · 12 h":"")+"</small></button>";}).join("");
  const nw=[...new Set(cyDraft.map(st=>st.v).filter(v=>v.startsWith("new:")))];
  $("cyNew").hidden=!nw.length;if(nw.length)$("cyNew").textContent=t("Aggiungo ai tuoi turni rapidi: {x}. Puoi cambiarli quando vuoi.",{x:nw.map(v=>{const p=rotNew(v.slice(4));return p.n+" ("+p.t+", "+hrs(p.d)+" h)";}).join(", ")});}
$("cyRots").addEventListener("click",ev=>{const b=ev.target.closest("[data-rot]");if(!b)return;const r=ROT.find(x=>x.id===b.dataset.rot);if(!r)return;
  cyRot=r.id;cyDraft=r.s.map(([ro,c])=>({v:ro==="R"?"r":rotRole(ro),c}));cyRender();});
function cyRender(){const P=S.settings.presets;
  $("cySteps").innerHTML=cyDraft.map((st,i)=>'<div class="cy-row"><select id="cys-'+i+'" data-i="'+i+'" aria-label="'+esc(t("Passo {n}",{n:i+1}))+'">'+P.map((p,j)=>p.j===2?"":'<option value="p'+j+'"'+(st.v==="p"+j?" selected":"")+">"+esc(p.n)+" "+presetSub(p)+"</option>").join("")+(st.v.startsWith("new:")?'<option value="'+st.v+'" selected>'+esc(cyPreset(st.v).n)+" "+presetSub(cyPreset(st.v))+"</option>":"")+'<option value="r"'+(st.v==="r"?" selected":"")+'>'+t("Riposo")+'</option></select>'
    +'<div class="stepper small"><button type="button" data-dec="'+i+'" aria-label="'+esc(t("Un giorno in meno"))+'">−</button><output>'+tn(st.c,"{n} giorno","{n} giorni")+'</output><button type="button" data-inc="'+i+'" aria-label="'+esc(t("Un giorno in più"))+'">+</button></div>'
    +'<button type="button" class="del" data-del="'+i+'" aria-label="'+esc(t("Elimina passo {n}",{n:i+1}))+'"'+(cyDraft.length<=1?" disabled":"")+">×</button></div>").join("");
  $("cyAdd").disabled=cyDraft.length>=12;rotRender();cySummary();}
function cyPlan(){const out=[];const from=$("cyFrom").value,weeks=Math.max(1,Math.min(52,+$("cyWeeks").value||0));if(!isK(from)||!cyDraft.length)return out;
  const seq=[];cyDraft.forEach(st=>{for(let i=0;i<st.c;i++)seq.push(st.v);});
  let idx=0;for(let i=0,d=dateOf(from);i<weeks*7;i++,d=addDays(d,1)){if($("cySun").checked&&d.getDay()===0)continue;const k=keyOf(d),v=seq[idx%seq.length];idx++;
    if($("cyKeep").checked&&S.days[k])continue;out.push([k,v]);}return out;}
function cySummary(){const seq=[];cyDraft.forEach(st=>{for(let i=0;i<st.c;i++)seq.push(st.v);});
  $("cyStrip").innerHTML=seq.slice(0,56).map(v=>{const e=cyEntry(v);return '<i class="d-'+(e.k==="r"?"x":slot(e.s))+'"></i>';}).join("");
  const plan=cyPlan();if(!plan.length){$("cySum").innerHTML=isK($("cyFrom").value)?t("Nessun giorno da compilare con queste scelte."):t("Scegli da quale giorno partire.");$("cyGo").disabled=true;return;}
  const cnt={};plan.forEach(x=>{cnt[x[1]]=(cnt[x[1]]||0)+1;});
  const last=plan[plan.length-1][0];
  $("cySum").innerHTML=t("Ciclo di <b>{a}</b>. Compilo <b>{b}</b> dal {c} al {d}:",{a:tn(seq.length,"{n} giorno","{n} giorni"),b:tn(plan.length,"{n} giorno","{n} giorni"),c:dateIt(plan[0][0]),d:dateIt(last)})+" "+Object.keys(cnt).map(v=>esc(cyName(v))+" "+cnt[v]).join(", ")+".";
  $("cyGo").disabled=false;$("cyGo").textContent=tn(plan.length,"Applica a {n} giorno","Applica a {n} giorni");}
$("cySteps").addEventListener("change",ev=>{const i=+ev.target.dataset.i;if(!isNaN(i)){cyDraft[i].v=ev.target.value;cyRot="";rotRender();cySummary();}});
$("cySteps").addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;
  if(b.dataset.inc){const st=cyDraft[+b.dataset.inc];st.c=Math.min(14,st.c+1);}else if(b.dataset.dec){const st=cyDraft[+b.dataset.dec];st.c=Math.max(1,st.c-1);}
  else if(b.dataset.del&&cyDraft.length>1)cyDraft.splice(+b.dataset.del,1);else return;cyRot="";cyRender();});
$("cyAdd").onclick=()=>{if(cyDraft.length>=12)return;cyRot="";const last=cyDraft[cyDraft.length-1];cyDraft.push({v:last&&last.v!=="r"?"r":"p"+mainP(),c:last&&last.v!=="r"?2:5});cyRender();};
["cyFrom","cyWeeks","cyKeep","cySun"].forEach(id=>$(id).addEventListener("input",cySummary));
$("cycleBtn").onclick=()=>{const P=S.settings.presets,M=P.map((p,i)=>p.j===2?-1:i).filter(i=>i>=0),a="p"+M[0];
  cyDraft=S.settings.cycle.length?S.settings.cycle.map(c=>({v:c.v==="r"||P[+c.v.slice(1)]&&P[+c.v.slice(1)].j!==2?c.v:a,c:c.c})):(M.length>1?[{v:a,c:5},{v:"r",c:2},{v:"p"+M[1],c:5},{v:"r",c:2}]:[{v:a,c:5},{v:"r",c:2}]);
  const t=new Date(),f1=new Date(view.getFullYear(),view.getMonth(),1),isNow=view.getFullYear()===t.getFullYear()&&view.getMonth()===t.getMonth();
  $("cyFrom").value=keyOf(isNow?addDays(monday(t),7):f1.getDay()===WS?f1:addDays(monday(f1),7));
  cyRot="";$("cyWeeks").value=4;cyWk();cyRender();openDlg($("cy"));};
function cyWk(){const w=+$("cyWeeks").value||4;$("cyWkOut").textContent=tn(w,"{n} settimana","{n} settimane");$("cyWkMinus").disabled=w<=1;$("cyWkPlus").disabled=w>=52;}
$("cyWkMinus").onclick=()=>{$("cyWeeks").value=Math.max(1,(+$("cyWeeks").value||4)-1);cyWk();cySummary();};
$("cyWkPlus").onclick=()=>{$("cyWeeks").value=Math.min(52,(+$("cyWeeks").value||4)+1);cyWk();cySummary();};
$("cyCancel").onclick=()=>$("cy").close();
$("cyForm").addEventListener("submit",ev=>{ev.preventDefault();if(!cyPlan().length)return;
  const P=S.settings.presets,made={};
  cyDraft.forEach(st=>{if(!st.v.startsWith("new:"))return;if(!(st.v in made)){if(P.length<MAX_PRESETS){P.push(rotNew(st.v.slice(4)));made[st.v]="p"+(P.length-1);}else made[st.v]="p"+mainP();}st.v=made[st.v];});
  const plan=cyPlan();
  S.settings.cycle=cyDraft.map(c=>({v:c.v,c:c.c}));mark("settings","s");$("cy").close();
  const f=dateOf(plan[0][0]);view=new Date(f.getFullYear(),f.getMonth(),1);if(mode!=="cal")setMode("cal");
  apply(plan.map(x=>[x[0],cyEntry(x[1])]),tn(plan.length,"Turnazione applicata a {n} giorno.","Turnazione applicata a {n} giorni."));});

/* ---------- foglio dei turni: da un PDF o da una foto, tutto sul telefono ----------
   Tutto il codice (imRead, imParse, imPlan e il pannello #im) sta in schedule.js, caricato quando si tocca il pulsante. */
const schedulePart=()=>part("schedule",()=>({$,NATIVE,pad,esc,keyOf,dateOf,toMin,hm,t,tn,df,KIND,kind,kshort,normEntry,S,presetEntry,mark,apply,openDlg,setMode,wgPlugin,bpLib,presetName,get LANG(){return LANG;},get LOC(){return LOC;},get view(){return view;},set view(v){view=v;},get mode(){return mode;}}));
$("importBtn").onclick=()=>{schedulePart().then(I=>I.imOpen(),partFail);};

/* ---------- account (Supabase) e promemoria ----------
   Senza configurazione (SUPA.url vuoto) tutto questo resta nascosto e l'app funziona solo in locale.
   Accesso con codice a 6 cifre via email: su iPhone il link aprirebbe Safari invece dell'app installata. */
const SUPA=Object.assign({url:"https://jszgiqdylsachclshyqm.supabase.co",key:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzemdpcWR5bHNhY2hjbHNoeXFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzOTEwMTksImV4cCI6MjEwOTk2NzAxOX0._PCOzth9FWOGj4IrsEwewR257b_oQGh3thlZ1LSVaqY",vapid:"BDmXWQ6ZaCZKiOeqJibaZrCj9HK0nkXlqptYBdL53UFRVYddd5GF-xqcx-5Tu7E2yGzdmPA1jAk1_9UcosIrfps"},window.__MYTURN_SUPA||{});  /* __MYTURN_SUPA: solo per i test */
const SB_ON=()=>!!(SUPA.url&&SUPA.key);
const AUTH_K="myturn-auth";let AU=null;
try{AU=JSON.parse(localStorage.getItem(AUTH_K)||"null");}catch(e){AU=null;}
function auSave(){try{if(AU)localStorage.setItem(AUTH_K,JSON.stringify(AU));else localStorage.removeItem(AUTH_K);}catch(e){}}
function auSet(j){AU={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),user:{id:j.user.id,email:j.user.email}};auSave();}
async function sbFetch(path,o={}){const h={apikey:SUPA.key,"Content-Type":"application/json"};
  if(o.auth!==false){const tk=await auToken();if(!tk)throw Object.assign(new Error("auth"),{status:401});h.Authorization="Bearer "+tk;}else h.Authorization="Bearer "+SUPA.key;
  const r=await fetch(SUPA.url+path,{method:o.method||"POST",headers:Object.assign(h,o.headers||{}),body:o.body===undefined?undefined:JSON.stringify(o.body)});
  let j=null;try{j=await r.json();}catch(e){}
  if(!r.ok)throw Object.assign(new Error((j&&(j.msg||j.message||j.error_description||j.error))||String(r.status)),{status:r.status,code:j&&(j.error_code||j.code)});
  return j;}
let auRef=null;
async function auToken(){if(!AU)return null;if(Date.now()/1000<AU.expires_at-60)return AU.access_token;
  if(!auRef)auRef=(async()=>{try{const j=await sbFetch("/auth/v1/token?grant_type=refresh_token",{auth:false,body:{refresh_token:AU.refresh_token}});auSet(j);}
    catch(e){if(e.status===400||e.status===401){AU=null;auSave();renderAccount();}throw e;}finally{auRef=null;}})();
  await auRef;return AU&&AU.access_token;}
const acEmailOk=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
let acDelArm=0;
function acStat(msg,cls){const e=$("acStatus");e.hidden=!msg;e.className="bpst"+(cls?" "+cls:"");e.textContent=msg||"";}
/* ---------- accesso con email e password ----------
   La password non lascia mai il dispositivo così com'è. Se ne ricavano due chiavi diverse:
   - per l'accesso: PBKDF2 con sale "myturn-login|email" → è questa la "password" che riceve Supabase;
   - per i dati sincronizzati: PBKDF2 con il sale casuale di sync_meta (vedi syDerive).
   Chi gestisce il server conosce solo la prima e non può ricavare la seconda. */
async function authSecret(email,pw){const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw.normalize("NFC")),"PBKDF2",false,["deriveBits"]);
  const b=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode("myturn-login|"+email.trim().toLowerCase()),iterations:600000,hash:"SHA-256"},base,256));
  return Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");}
async function authLogin(em,pw){auSet(await sbFetch("/auth/v1/token?grant_type=password",{auth:false,body:{email:em,password:await authSecret(em,pw)}}));}
async function authSignup(em,pw){const j=await sbFetch("/auth/v1/signup",{auth:false,body:{email:em,password:await authSecret(em,pw)}});if(j&&j.access_token){auSet(j);return true;}return false;}
async function authVerify(em,code,kind){let j;try{j=await sbFetch("/auth/v1/verify",{auth:false,body:{type:"email",email:em,token:code}});}
  catch(e){if(kind!=="signup")throw e;j=await sbFetch("/auth/v1/verify",{auth:false,body:{type:"signup",email:em,token:code}});}auSet(j);}
async function authSetPw(pw){await sbFetch("/auth/v1/user",{method:"PUT",body:{password:await authSecret(AU.user.email,pw)}});}
/* dopo l'accesso la sincronizzazione parte da sola, con la stessa password */
async function authSync(pw,reset){try{await syEnable(pw,reset);return"ok";}catch(e){if(e&&e.wrong){syLost=true;try{syRender();}catch(x){}return"mismatch";}return"net";}}
const authErr=(e,net)=>e&&e.status===429?t("Troppe richieste. Aspetta qualche minuto e riprova."):net;
/* modulo di accesso riusato dalla schermata iniziale e dal pannello Account.
   modi: login, signup, code (conferma della registrazione), forgot, fcode (codice + nuova password) */
function authUI(box,o){const P=box.id;const A=Object.assign({mode:"login",email:"",pw:"",kind:"",busy:false},o);box._auth=A;
  const f=(id,lab,type,ac,extra)=>'<div class="field"><label class="eyebrow" for="'+id+'">'+esc(lab)+'</label><input type="'+type+'" id="'+id+'" autocomplete="'+ac+'" autocapitalize="off" spellcheck="false"'+(extra||"")+'></div>';
  const lk=(a,txt)=>'<button type="button" class="linkbtn" data-a="'+a+'">'+esc(txt)+"</button>";
  const go=txt=>'<button type="button" class="btn primary" data-a="go">'+esc(txt)+"</button>";
  const emF=()=>f(P+"Email",t("Email"),"email","username",' inputmode="email" placeholder="'+esc(t("nome@esempio.it"))+'"');
  const pwHint='<p class="help">'+esc(t("Almeno 8 caratteri. La stessa password protegge i tuoi dati sincronizzati: nessuno può recuperarla, quindi conservala bene."))+"</p>";
  function stat(msg,cls){const e=box.querySelector(".austat");if(!e)return;e.hidden=!msg;e.className="bpst austat"+(cls?" "+cls:"");e.textContent=msg||"";}
  function busy(b){A.busy=b;box.querySelectorAll("button,input").forEach(x=>x.disabled=b);}
  function draw(msg,cls){const m=A.mode;let h="";
    if(m==="login")h=emF()+f(P+"Pw",t("Password"),"password","current-password")+go(t("Accedi"))+'<div class="aulinks">'+lk("forgot",t("Password dimenticata?"))+lk("signup",t("Non hai un account? Creane uno"))+"</div>";
    else if(m==="signup")h=emF()+f(P+"Pw",t("Password"),"password","new-password")+f(P+"Pw2",t("Ripeti la password"),"password","new-password")+pwHint+(LEGAL_READY?'<p class="legalnote">':'<p class="legalnote" hidden>')+t("Creando l'account accetti le {a} e confermi di aver letto l'{b}.",{a:'<a href="'+esc(legalURL("termini"))+'" target="_blank" rel="noopener">'+esc(t("condizioni d'uso"))+"</a>",b:'<a href="'+esc(legalURL("privacy"))+'" target="_blank" rel="noopener">'+esc(t("informativa sulla privacy"))+"</a>"})+"</p>"
      +go(t("Crea l'account"))+'<div class="aulinks">'+lk("login",t("Hai già un account? Accedi"))+"</div>";
    else if(m==="code")h='<p class="help">'+esc(t("Ti abbiamo mandato un codice di 6 cifre a {e}. Controlla anche la posta indesiderata. Se questa email ha già un account, torna indietro e scegli Accedi.",{e:A.email}))+"</p>"
      +f(P+"Code",t("Codice ricevuto via email"),"text","one-time-code",' inputmode="numeric" maxlength="10"')+go(t("Conferma"))+'<div class="aulinks">'+lk("resend",t("Mandami un nuovo codice"))+lk("login",t("Usa un'altra email"))+"</div>";
    else if(m==="forgot")h='<p class="help">'+esc(t("Ti mandiamo un codice via email per scegliere una nuova password. La copia dei dati sul server verrà ricreata con i dati di questo dispositivo, perché quella vecchia si apre solo con la password vecchia."))+"</p>"
      +emF()+go(t("Mandami il codice"))+'<div class="aulinks">'+lk("login",t("Torna all'accesso"))+"</div>";
    else if(m==="fcode")h='<p class="help">'+esc(t("Ti abbiamo mandato un codice di 6 cifre a {e}. Controlla anche la posta indesiderata.",{e:A.email}))+"</p>"
      +f(P+"Code",t("Codice ricevuto via email"),"text","one-time-code",' inputmode="numeric" maxlength="10"')+f(P+"Pw",t("Nuova password"),"password","new-password")+f(P+"Pw2",t("Ripeti la password"),"password","new-password")+pwHint
      +go(t("Salva la nuova password"))+'<div class="aulinks">'+lk("forgot",t("Mandami un nuovo codice"))+lk("login",t("Torna all'accesso"))+"</div>";
    box.innerHTML='<div class="auth">'+h+'<p class="bpst austat" aria-live="polite" hidden></p></div>';
    const em=box.querySelector("#"+P+"Email");if(em)em.value=A.email;stat(msg,cls);}
  const val=id=>{const e=box.querySelector("#"+id);return e?e.value:"";};
  async function done(kind,pw){stat(t("Accesso eseguito. Preparo i tuoi dati…"),"ok");try{remSync(true);}catch(e){}try{renderAccount();}catch(e){}
    await (A.onDone?A.onDone(kind,pw,stat):null);}
  async function act(a){if(A.busy)return;const em=(val(P+"Email")||A.email).trim().toLowerCase();
    if(a==="signup"||a==="login"||a==="forgot"){if(box.querySelector("#"+P+"Email"))A.email=em;A.mode=a;draw();return;}
    if(a==="resend"){busy(true);try{await sbFetch("/auth/v1/resend",{auth:false,body:{type:"signup",email:A.email}});stat(t("Ti abbiamo mandato un nuovo codice."),"ok");}
      catch(e){stat(authErr(e,t("Non sono riuscito a mandare il codice. Controlla la connessione e riprova.")),"err");}busy(false);return;}
    const m=A.mode;
    if(m==="login"||m==="signup"||m==="forgot"){if(!acEmailOk(em)){stat(t("Scrivi un indirizzo email valido."),"err");return;}A.email=em;}
    if(m==="login"){const pw=val(P+"Pw");if(!pw){stat(t("Scrivi la password."),"err");return;}
      busy(true);stat(t("Accesso in corso…"));
      try{await authLogin(em,pw);busy(false);await done("login",pw);return;}
      catch(e){busy(false);
        if(e.code==="email_not_confirmed"){A.pw=pw;A.kind="signup";try{await sbFetch("/auth/v1/resend",{auth:false,body:{type:"signup",email:em}});}catch(x){}A.mode="code";draw(t("Prima conferma la tua email con il codice che ti abbiamo mandato."));return;}
        stat(e.status===400||e.code==="invalid_credentials"?t("Email o password sbagliate. Se hai creato l'account con il solo codice via email, usa Password dimenticata? per sceglierne una."):authErr(e,t("Non sono riuscito ad accedere. Controlla la connessione e riprova.")),"err");return;}}
    if(m==="signup"||m==="fcode"){const pw=val(P+"Pw");
      if(pw.length<8){stat(t("La password deve avere almeno 8 caratteri."),"err");return;}
      if(pw!==val(P+"Pw2")){stat(t("Le due password non coincidono."),"err");return;}
      if(m==="signup"){busy(true);stat(t("Creo l'account…"));
        try{const ok=await authSignup(em,pw);busy(false);if(ok){await done("signup",pw);return;}A.pw=pw;A.kind="signup";A.mode="code";draw();}
        catch(e){busy(false);stat(authErr(e,t("Non sono riuscito a creare l'account. Controlla la connessione e riprova.")),"err");}return;}
      const code=val(P+"Code").replace(/\D/g,"");if(code.length<6){stat(t("Scrivi il codice di 6 cifre che hai ricevuto."),"err");return;}
      busy(true);stat(t("Controllo il codice…"));
      try{await authVerify(A.email,code,"login");await authSetPw(pw);busy(false);await done("reset",pw);}
      catch(e){busy(false);stat(e.status>=400&&e.status<500&&e.status!==429&&!AU?t("Codice sbagliato o scaduto. Riprova o fatti mandare un nuovo codice."):authErr(e,t("Non sono riuscito a salvare la nuova password. Controlla la connessione e riprova.")),"err");}return;}
    if(m==="code"){const code=val(P+"Code").replace(/\D/g,"");if(code.length<6){stat(t("Scrivi il codice di 6 cifre che hai ricevuto."),"err");return;}
      busy(true);stat(t("Controllo il codice…"));
      try{await authVerify(A.email,code,A.kind);busy(false);await done(A.kind==="signup"?"signup":"login",A.pw);}
      catch(e){busy(false);stat(e.status>=400&&e.status<500&&e.status!==429?t("Codice sbagliato o scaduto. Riprova o fatti mandare un nuovo codice."):authErr(e,t("Non sono riuscito a controllare il codice. Controlla la connessione e riprova.")),"err");}return;}
    if(m==="forgot"){busy(true);stat(t("Invio del codice…"));
      try{await sbFetch("/auth/v1/otp",{auth:false,body:{email:em,create_user:false}});busy(false);A.mode="fcode";draw();}
      catch(e){busy(false);stat(e.status===422||e.status===400||e.status===404?t("Non c'è un account con questa email."):authErr(e,t("Non sono riuscito a mandare il codice. Controlla la connessione e riprova.")),"err");}}}
  box.onclick=ev=>{const b=ev.target.closest("[data-a]");if(b&&box.contains(b))act(b.dataset.a);};
  box.onkeydown=ev=>{if(ev.key==="Enter"&&ev.target.tagName==="INPUT"){ev.preventDefault();act("go");}};
  draw();return A;}
/* messaggio finale dopo l'accesso, uguale per la schermata iniziale e per il pannello */
function authResult(r){return r==="ok"?[t("Accesso eseguito. I tuoi dati sono sincronizzati su questo dispositivo."),"ok"]:
  r==="mismatch"?[t("Accesso eseguito. I dati sul server sono protetti da un'altra password: apri Sincronizzazione per ricominciare da questo dispositivo."),"err"]:
  [t("Accesso eseguito, ma la sincronizzazione non è partita. Riprova da Sincronizzazione."),"err"];}
function renderAccount(){const on=SB_ON();$("acSect").hidden=!on;$("rmBtn").hidden=!on;if(!on)return;
  $("syRow").hidden=!AU;try{syRender();}catch(e){}try{coRow();}catch(e){}
  $("acInfo").textContent=AU?t("Accesso come {e}",{e:AU.user.email}):t("Nessun account: i dati restano solo su questo dispositivo.");
  $("acBtn").textContent=AU?t("Gestisci"):t("Accedi");
  if(!$("ac").open)return;
  $("acOut").hidden=!!AU;$("acIn").hidden=!AU;
  if(AU){$("acWho").textContent=t("Hai effettuato l'accesso come {e}.",{e:AU.user.email});try{syRender();}catch(e){}$("acDelete").textContent=acDelArm>Date.now()?t("Tocca di nuovo per eliminare tutto"):t("Elimina l'account e i dati sul server");}}
function openAccount(mode){legalLinks();if($("st").open)$("st").close();if($("tl").open)$("tl").close();if($("sy").open)$("sy").close();acDelArm=0;acStat("");
  authUI($("acAuth"),{mode:typeof mode==="string"?mode:"login",onDone:async(kind,pw,stat)=>{const r=await authSync(pw,kind==="reset");const[m,c]=authResult(r);renderAccount();acStat(m,c);try{render();}catch(e){}if(r==="mismatch")openSync(pw);}});
  renderAccount();openDlg($("ac"));renderAccount();}
$("acBtn").onclick=()=>openAccount();
$("acClose").onclick=()=>$("ac").close();
async function pushSub(){try{const r=await navigator.serviceWorker.getRegistration();return r&&await r.pushManager.getSubscription();}catch(e){return null;}}
$("acLogout").onclick=async()=>{const sub=await pushSub();
  /* uscendo, sul server non restano né l'indirizzo per le notifiche né i promemoria futuri */
  try{if(sub)await sbFetch("/rest/v1/rpc/forget_push",{body:{p_endpoint:sub.endpoint}});}catch(e){}
  try{if(!NATIVE)await sbFetch("/rest/v1/rpc/set_shifts",{body:{items:[]}});}catch(e){}
  try{if(sub)await sub.unsubscribe();}catch(e){}
  try{await sbFetch("/auth/v1/logout",{});}catch(e){}
  syStop();AU=null;auSave();if(!NATIVE)S.settings.rem.on=0;mark();acStat(t("Sei uscito. I tuoi turni restano su questo dispositivo."),"ok");renderAccount();};
$("acDelete").onclick=async()=>{if(acDelArm<Date.now()){acDelArm=Date.now()+5000;renderAccount();setTimeout(renderAccount,5100);return;}
  acDelArm=0;acStat(t("Elimino l'account…"));
  try{await sbFetch("/functions/v1/delete-account",{});const sub=await pushSub();if(sub)try{await sub.unsubscribe();}catch(e){}
    syStop();AU=null;auSave();if(!NATIVE)S.settings.rem.on=0;mark();acStat(t("Account eliminato, con tutti i dati sul server. I turni su questo dispositivo restano."),"ok");}
  catch(e){acStat(t("Non sono riuscito a eliminare l'account. Controlla la connessione e riprova."),"err");}
  renderAccount();};
/* promemoria */
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
function pushProblem(){if(NATIVE)return CAP.LocalNotifications?"":"unsupported";if(!SB_ON())return"off";if(!AU)return"login";
  if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))return isIOS()&&!isStandalone()?"install":"unsupported";
  if(isIOS()&&!isStandalone())return"install";if(Notification.permission==="denied")return"denied";return"";}
function rmNeed(p){const e=$("rmNeed");const M={login:t("Per i promemoria serve un account."),install:t("Sull'iPhone le notifiche arrivano solo se l'app è sulla schermata Home: in Safari tocca Condividi, poi Aggiungi alla schermata Home, e apri l'app da lì."),unsupported:t("Questo browser non può ricevere notifiche."),denied:t("Le notifiche per questa app sono bloccate. Consentile nelle impostazioni del telefono e riprova.")};
  e.hidden=!M[p];e.innerHTML=M[p]?esc(M[p])+(p==="login"?' <button type="button" class="linkbtn" id="rmLogin">'+t("Accedi")+"</button>":""):"";if(p==="login")$("rmLogin").onclick=()=>{$("rm").close();openAccount();};}
function rmStat(msg,cls){const e=$("rmStatus");e.hidden=!msg;e.className="bpst"+(cls?" "+cls:"");e.textContent=msg||"";}
function renderRem(){const r=S.settings.rem,p=pushProblem();rmNeed(p);$("rmOn").checked=!!r.on&&!p;$("rmOn").disabled=p==="login"||p==="unsupported";
  $("rmBox").hidden=!$("rmOn").checked;$("rmMin").value=r.min;$("rmJ2L").hidden=!J2on();$("rmJ2T").textContent=t("Anche per {x}",{x:j2Name()});$("rmJ2").checked=!!r.j2;
  $("rmOcL").hidden=!S.settings.ocOn;$("rmOc").checked=!!r.oc;}
$("rmBtn").onclick=()=>{rmStat("");$("rmHelp").hidden=NATIVE;$("rmHelpN").hidden=!NATIVE;renderRem();openDlg($("rm"));};
const b64u=s=>{const p="=".repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(b,c=>c.charCodeAt(0));};
async function remEnable(){const p=pushProblem();if(p){rmNeed(p);return false;}
  if(NATIVE){try{let q=await CAP.LocalNotifications.checkPermissions();if(q.display!=="granted")q=await CAP.LocalNotifications.requestPermissions();
      if(q.display!=="granted"){rmNeed("denied");return false;}S.settings.rem.on=1;mark();await remSync(true);rmStat(t("Promemoria attivi su questo dispositivo."),"ok");return true;}
    catch(e){rmStat(t("Non sono riuscito ad attivare i promemoria. Controlla la connessione e riprova."),"err");return false;}}
  const perm=await Notification.requestPermission();if(perm!=="granted"){rmNeed("denied");return false;}
  rmStat(t("Attivo i promemoria…"));
  try{const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(SUPA.vapid)});
    const k=sub.toJSON().keys;await sbFetch("/rest/v1/rpc/save_push",{body:{p_endpoint:sub.endpoint,p_p256dh:k.p256dh,p_auth:k.auth,p_ua:navigator.userAgent}});
    S.settings.rem.on=1;mark();await remSync(true);rmStat(t("Promemoria attivi su questo dispositivo."),"ok");return true;}
  catch(e){rmStat(t("Non sono riuscito ad attivare i promemoria. Controlla la connessione e riprova."),"err");return false;}}
async function remDisable(){S.settings.rem.on=0;mark();if(NATIVE){await remLocal([]);rmStat(t("Promemoria spenti su questo dispositivo."));return;}const sub=await pushSub();
  try{if(sub)await sbFetch("/rest/v1/rpc/forget_push",{body:{p_endpoint:sub.endpoint}});await sbFetch("/rest/v1/rpc/set_shifts",{body:{items:[]}});}catch(e){}
  try{if(sub)await sub.unsubscribe();}catch(e){}rmStat(t("Promemoria spenti su questo dispositivo."));}
$("rmOn").addEventListener("change",async()=>{if($("rmOn").checked){const ok=await remEnable();if(!ok)$("rmOn").checked=false;}else await remDisable();$("rmBox").hidden=!$("rmOn").checked;});
["rmMin","rmJ2","rmOc"].forEach(id=>$(id).addEventListener("change",()=>{const r=S.settings.rem;r.min=+$("rmMin").value;r.j2=$("rmJ2").checked?1:0;r.oc=$("rmOc").checked?1:0;mark();remSync(true);}));
$("rmTest").onclick=async()=>{rmStat(t("Invio la notifica di prova…"));
  if(NATIVE){try{await CAP.LocalNotifications.schedule({notifications:[{id:1,title:t("Prova di {app}",{app:APP}),body:t("Le notifiche funzionano. Riceverai i promemoria prima dei turni."),schedule:{at:new Date(Date.now()+3000),allowWhileIdle:true}}]});
      rmStat(tn(1,"Notifica inviata a {n} dispositivo.","Notifica inviata a {n} dispositivi."),"ok");}catch(e){rmStat(t("Non sono riuscito a mandare la notifica. Controlla la connessione e riprova."),"err");}return;}
  try{const j=await sbFetch("/functions/v1/push-test",{body:{title:t("Prova di {app}",{app:APP}),body:t("Le notifiche funzionano. Riceverai i promemoria prima dei turni.")}});
    rmStat(j&&j.sent?tn(j.sent,"Notifica inviata a {n} dispositivo.","Notifica inviata a {n} dispositivi."):t("Nessun dispositivo iscritto: spegni e riaccendi i promemoria."),j&&j.sent?"ok":"err");}
  catch(e){rmStat(t("Non sono riuscito a mandare la notifica. Controlla la connessione e riprova."),"err");}};
/* turni dei prossimi 45 giorni, con il testo della notifica già nella lingua dell'utente */
function minTxt(m){const h=Math.floor(m/60),mm=m%60;if(!h)return tn(mm,"{n} minuto","{n} minuti");if(!mm)return tn(h,"{n} ora","{n} ore");return t("{a} e {b}",{a:tn(h,"{n} ora","{n} ore"),b:tn(mm,"{n} minuto","{n} minuti")});}
function remItems(){const r=S.settings.rem,now=Date.now(),lim=now+45*864e5,ms=r.min*6e4,out=[];
  const push=(start,k,title,body)=>{if(start.getTime()<=now||start.getTime()>lim)return;out.push({s:start.toISOString(),k,r:new Date(start.getTime()-ms).toISOString(),t:title,b:body});};
  const left=t("Il turno inizia tra {x}.",{x:minTxt(r.min)});
  workList().forEach(x=>{const e=S.days[x.k];if(!e)return;const nm=presetName(e);x.segs.forEach(g=>push(g.start,"w",t("{n} alle {h}",{n:nm,h:hm(g.start)}),left+" "+hm(g.start)+"–"+hm(g.end)));});
  if(r.j2&&J2on())j2List().forEach(x=>push(x.start,"j2",t("{n} alle {h}",{n:j2Name(),h:hm(x.start)}),left+" "+hm(x.start)+"–"+hm(x.end)));
  if(r.oc&&S.settings.ocOn)Object.keys(S.oc).forEach(k=>{const o=ocRange(k);push(o.start,"oc",t("Reperibilità dalle {h}",{h:hm(o.start)}),t("La reperibilità inizia tra {x}.",{x:minTxt(r.min)}))});
  const seen=new Set();return out.filter(i=>{const id=i.k+i.s;if(seen.has(id))return false;seen.add(id);return true;}).sort((a,b)=>a.s<b.s?-1:1).slice(0,400);}
let remT=null,remLast="";
/* ---------- sveglie (solo nell'app): una sveglia vera prima di ogni turno, per tipo di turno ----------
   iPhone: AlarmKit (da iOS 26); Android: AlarmManager.setAlarmClock. Il codice nativo sostituisce ogni volta tutte le sveglie di MyTurn. */
const alTxt=m=>(m>=60?Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":""):m+" min");
function alItems(){const A=S.settings.alarm,now=Date.now(),lim=now+14*864e5,out=[];if(!A.on)return out;
  workList().forEach(x=>{const e=S.days[x.k];if(!e||!x.segs.length)return;const g=x.segs[0],ty=slot(e.s),c=A[ty];if(!c||!c.on)return;
    const at=g.start.getTime()-c.min*6e4;if(at<=now+60e3||at>lim)return;
    out.push({id:x.k,at,title:t("{n} alle {h}",{n:presetName(e),h:hm(g.start)}),body:t("Turno alle {h}",{h:hm(g.start)}),color:WG_TONE[ty]});});
  return out.sort((a,b)=>a.at-b.at).slice(0,40);}
let alT=0,alLast="",alState="";
function alPlugin(){return wgPlugin();}
function alSync(now){if(!NATIVE)return;clearTimeout(alT);alT=setTimeout(async()=>{const P=alPlugin();if(!P)return;const items=alItems(),sig=JSON.stringify(items);
    if(sig===alLast&&!now)return;alLast=sig;try{await P.setAlarms({items,stop:t("Ferma"),snooze:t("Posticipa")});}catch(e){alLast="";}},now?0:900);}
async function alCheck(){const P=alPlugin();if(!P){alState="unsupported";return alState;}try{alState=(await P.alarmState()).state||"unsupported";}catch(e){alState="unsupported";}return alState;}
function renderAl(){const A=S.settings.alarm,st=alState;
  const msg=st==="unsupported"?t("Le sveglie vere richiedono iOS 26 o più recente. Puoi usare i promemoria."):st==="denied"?t("Le sveglie sono bloccate: consentile nelle impostazioni del telefono."):st==="prompt"?t("Per suonare, MyTurn ha bisogno del permesso per le sveglie."):"";
  $("alNeed").hidden=!msg;$("alNeed").textContent=msg;$("alNeed").className="bpst"+(st==="prompt"?"":" err");$("alAsk").hidden=st!=="prompt";
  $("alOn").checked=!!A.on&&st==="granted";$("alOn").disabled=st!=="granted";$("alBox").hidden=!$("alOn").checked;
  document.querySelectorAll("#al .alrow").forEach(r=>{const c=A[r.dataset.ty],sel=r.querySelector(".alM");
    if(!sel.options.length)sel.innerHTML=AL_MIN.map(m=>'<option value="'+m+'">'+esc(alTxt(m))+"</option>").join("");
    r.querySelector(".alT").checked=!!c.on;sel.value=String(c.min);sel.disabled=!c.on;});
  const it=alItems();
  $("alNext").innerHTML=!it.length?esc(t("Nessuna sveglia nei prossimi 14 giorni.")):"<b>"+esc(t("Prossima sveglia: {d} alle {h}",{d:df(new Date(it[0].at),{weekday:"short",day:"numeric",month:"short"}),h:hm(new Date(it[0].at))}))+"</b><br>"+esc(it[0].title)+" · "+esc(tn(it.length,"{n} sveglia nei prossimi 14 giorni.","{n} sveglie nei prossimi 14 giorni."));}
$("alBtn").onclick=async()=>{await alCheck();renderAl();openDlg($("al"));};
function alGranted(){if(alState==="granted"&&!S.settings.alarm.on){S.settings.alarm.on=1;mark();alSync(true);}renderAl();}
let alPoll=0;
$("alAsk").onclick=async()=>{const P=alPlugin();if(!P)return;try{alState=(await P.alarmRequest()).state||alState;}catch(e){}alGranted();
  /* su Android il permesso si dà in una finestra o nelle impostazioni: si ricontrolla per un minuto */
  clearInterval(alPoll);let n=0;if(alState==="prompt")alPoll=setInterval(async()=>{const was=alState;await alCheck();if(alState!==was)alGranted();if(alState!=="prompt"||++n>40||!$("al").open)clearInterval(alPoll);},1500);};
$("alOn").addEventListener("change",()=>{S.settings.alarm.on=$("alOn").checked?1:0;mark();alSync(true);renderAl();});
$("al").addEventListener("change",ev=>{const r=ev.target.closest(".alrow");if(!r)return;const c=S.settings.alarm[r.dataset.ty];
  c.on=r.querySelector(".alT").checked?1:0;c.min=+r.querySelector(".alM").value;mark();alSync(true);renderAl();});
/* nell'app: iPhone tiene al massimo 64 notifiche in attesa, quindi le prime 60; si riprogrammano a ogni modifica e quando l'app torna visibile */
async function remLocal(items){const L=CAP.LocalNotifications;if(!L)return;
  try{const p=(await L.getPending()).notifications.filter(n=>n.id>=1000);if(p.length)await L.cancel({notifications:p.map(n=>({id:n.id}))});
    const now=Date.now(),list=items.filter(i=>Date.parse(i.r)>now+5000).sort((a,b)=>a.r<b.r?-1:1).slice(0,60);
    if(list.length)await L.schedule({notifications:list.map((i,n)=>({id:1000+n,title:i.t,body:i.b,schedule:{at:new Date(i.r),allowWhileIdle:true},extra:{k:i.k,s:i.s}}))});}catch(e){}}
function remSync(now){if(NATIVE&&!S.settings.rem.on)return Promise.resolve();if(!NATIVE&&(!SB_ON()||!AU||!S.settings.rem.on))return Promise.resolve();clearTimeout(remT);
  return new Promise(res=>{remT=setTimeout(async()=>{const items=remItems(),sig=JSON.stringify(items);
    if(sig===remLast&&!now){res();return;}
    if(NATIVE){await remLocal(items);remLast=sig;try{localStorage.setItem("myturn-remsync",String(Date.now()));}catch(e){}res();return;}
    try{await sbFetch("/rest/v1/rpc/set_shifts",{body:{items}});remLast=sig;try{localStorage.setItem("myturn-remsync",String(Date.now()));}catch(e){}}catch(e){}res();},now?0:4000);});}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState!=="visible")return;let l=0;try{l=+localStorage.getItem("myturn-remsync")||0;}catch(e){}if(Date.now()-l>6*3600e3)remSync(true);});
renderAccount();setTimeout(()=>remSync(true),3000);
/* widget e orologio (solo nell'app): i prossimi 14 giorni già pronti da mostrare, con i testi tradotti.
   Il codice nativo li legge dal plugin MyTurnNative (iPhone: App Group + Apple Watch; Android: SharedPreferences). */
const WG_TONE={m:"#f2a900",p:"#ff6b3d",n:"#6a6ff5",f:"#22b062",x:"#9aa1b2"};
function wgData(){const t0=new Date();t0.setHours(0,0,0,0);const days=[];
  /* da ieri (un turno di notte iniziato ieri può essere ancora in corso) a 13 giorni da oggi */
  for(let i=-1;i<14;i++){const d=addDays(t0,i),k=keyOf(d),e=S.days[k],o={d:k,wd:df(d,{weekday:"short"}).replace(/\.$/,""),dn:String(d.getDate()),k:"",t:t("Libero"),h:"",c:WG_TONE.x,tn:"x"};
    if(e&&e.k==="w"){const I=info(k,e);o.k="w";o.t=presetName(e);o.h=I.segs.map(g=>hm(g.start)+"–"+hm(g.end)).join(" · ");o.tn=slot(e.s);o.c=WG_TONE[o.tn];o.s=+I.start;o.e=+I.end;}
    else if(e){o.k=e.k;o.t=kind(e.k);if(e.k==="p"&&e.h)o.h=hrs(e.h)+" h";o.tn=e.k==="f"?"f":"x";o.c=WG_TONE[o.tn];}
    const x=[],hol=holiday(k);if(hol){x.push(hol);o.ho=1;}
    if(J2on()&&S.j2[k]){const I=info(k,j2Entry(k));x.push(j2Name()+" "+hm(I.start)+"–"+hm(I.end));}
    if(S.settings.ocOn&&S.oc[k])x.push(t("Reperibilità")+" "+ocTxt(k));
    if(x.length)o.x=x.join(" · ");days.push(o);}
  return{v:1,gen:Date.now(),lang:LANG,days,s:{today:t("Oggi"),tomorrow:t("Domani"),next:t("Prossimo turno"),free:t("Libero"),app:APP,
    now:t("In turno adesso"),none:t("Nessun turno in programma"),starts:t("Inizia tra {x}"),ends:t("Finisce tra {x}")}};}
let wgT=0,wgLast="";
function wgPlugin(){return CAP.MyTurnNative||(NATIVE&&Capacitor.registerPlugin?(CAP.MyTurnNative=Capacitor.registerPlugin("MyTurnNative")):null);}
function wgSync(now){if(!NATIVE)return;clearTimeout(wgT);wgT=setTimeout(()=>{try{const P=wgPlugin();if(!P)return;const d=wgData(),sig=JSON.stringify(Object.assign({},d,{gen:0}));
    if(sig===wgLast)return;wgLast=sig;P.setData({json:JSON.stringify(d)}).catch(()=>{wgLast="";});}catch(e){}},now?0:800);}
setTimeout(()=>wgSync(true),1500);
if(NATIVE){$("alBtn").hidden=false;setTimeout(()=>alSync(true),2000);
  /* tornando nell'app (anche dalle impostazioni del telefono) si rimettono le sveglie e si ricontrolla il permesso */
  const alBack=async()=>{alSync(true);if($("al").open){const was=alState;await alCheck();if(alState!==was)alGranted();}};
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")alBack();});
  try{if(CAP.App)CAP.App.addListener("resume",alBack);}catch(e){}}
function openDeep(u){
  /* invito di un'azienda (MyTurn Business): myturn://invito/CODICE */
  const iv=/^myturn:\/\/invito\/([A-Za-z0-9-]{8,11})/.exec(u||"");if(iv){coInviteFrom(iv[1]);return;}
  if($("ob").open)return;
  /* dal Centro di Controllo (iPhone): il mese di oggi */
  if(/^myturn:\/\/today/.test(u||"")){document.querySelectorAll("dialog[open]").forEach(d=>d.close());const n=new Date();view=new Date(n.getFullYear(),n.getMonth(),1);if(mode!=="cal")setMode("cal");render();return;}
  const m=/^myturn:\/\/day\/(\d{4}-\d\d-\d\d)/.exec(u||"");if(!m)return;
  document.querySelectorAll("dialog[open]").forEach(d=>d.close());const d=dateOf(m[1]);view=new Date(d.getFullYear(),d.getMonth(),1);render();openEditor(m[1]);}
/* aperta da un comando (Centro di Controllo, Comandi rapidi): il codice nativo lascia un segno, la pagina lo legge */
function takeLink(){const P=NATIVE&&wgPlugin();if(P&&P.takeLink)P.takeLink().then(r=>{if(r&&r.url)openDeep(r.url);}).catch(()=>{});}
if(NATIVE){setTimeout(takeLink,700);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")takeLink();});try{if(CAP.App)CAP.App.addListener("resume",takeLink);}catch(e){}}
if(NATIVE&&CAP.App){try{CAP.App.addListener("appUrlOpen",e=>openDeep(e&&e.url));CAP.App.getLaunchUrl().then(r=>{if(r&&r.url)setTimeout(()=>openDeep(r.url),600);}).catch(()=>{});}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")wgSync(true);});



/* ---------- MyTurn Business, tappa 1: aziende, persone e inviti ----------
   Progetto nel documento "MyTurn Business – Progetto". Nascosto finché non è pronta la 3.0: si accende con ?business=1
   o aprendo un invito (?invito=CODICE, myturn://invito/CODICE) e resta acceso su questo dispositivo (myturn-biz).
   I dati dell'azienda stanno sul server in chiaro (decisione 2), letti solo da chi ne fa parte; tutte le scritture
   passano dalle funzioni team_* (supabase/migrations/20261125180000_aziende.sql).
   CO = le mie aziende (team_mine), con una copia in localStorage. La sezione Squadra (team.js) si carica solo per chi gestisce. */
const BIZ_K="myturn-biz",CO_K="myturn-teams";
let BIZ=false,CO=[],coInvite="",coPrevData=null,coLeaveArm="",coTeamJs=null;
const coClean=v=>String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);
const coFmt=c=>c.length>4?c.slice(0,4)+" "+c.slice(4):c;
try{const q=new URLSearchParams(location.search),iv=coClean(q.get("invito"));
  if(iv)localStorage.setItem(BIZ_K,"1");else if(q.has("business"))localStorage.setItem(BIZ_K,q.get("business")==="0"?"0":"1");
  if(iv.length===8)coInvite=iv;
  if(q.has("invito")||q.has("business")){q.delete("invito");q.delete("business");history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:"")+location.hash);}
  CO=JSON.parse(localStorage.getItem(CO_K)||"[]")||[];}catch(e){CO=[];}
/* Dalla 2.16 MyTurn Business si vede da solo per chi usa l'app in italiano: le sue frasi sono ancora solo in italiano
   e nelle altre lingue arriverà con le traduzioni (3.0). ?business=1, un invito o i 5 tocchi sulla versione lo accendono
   anche nelle altre lingue; ?business=0 o altri 5 tocchi lo spengono ("0" resta). */
function bizCalc(){let v=null;try{v=localStorage.getItem(BIZ_K);}catch(e){}return v==="1"||v!=="0"&&LANG==="it";}
BIZ=bizCalc();
const coRoleName=r=>r==="titolare"?t("Titolare"):r==="responsabile"?t("Responsabile"):t("Dipendente");
const coManages=c=>!!c&&(c.role==="titolare"||c.role==="responsabile");
function coSave(){try{localStorage.setItem(CO_K,JSON.stringify(CO));}catch(e){}}
function coErr(e){const m=String(e&&e.message||"");
  return /invalid code/.test(m)?t("Codice non valido o scaduto: chiedine uno nuovo a chi ti ha invitato."):
    /already member/.test(m)?t("Fai già parte di questa azienda."):
    /already joined/.test(m)?t("Questa persona ha già l'app."):
    /too many teams/.test(m)?t("Hai raggiunto il numero massimo di aziende."):
    /team full/.test(m)?t("La squadra ha già 200 persone."):
    /last owner/.test(m)?t("Sei l'unico titolare con l'app: prima nomina un altro titolare."):
    /forbidden/.test(m)?t("Non hai i permessi per farlo."):
    /bad range/.test(m)?t("Si possono cambiare solo i turni da due mesi fa a un anno da oggi."):
    /bad shift/.test(m)?t("Controlla l'inizio e le ore del turno."):
    /bad preset/.test(m)?t("Controlla i turni pronti: ognuno ha un nome, un inizio e le ore."):
    /not found/.test(m)?t("Questa persona non è più nella squadra: riapri la squadra."):
    e&&e.status===401?t("Accedi di nuovo all'account e riprova."):
    t("Non riesco a raggiungere il server. Controlla la connessione e riprova.");}
function coStat(msg,cls){const e=$("coStatus");e.hidden=!msg;e.className="bpst"+(cls?" "+cls:"");e.textContent=msg||"";}
async function coLoad(){if(!BIZ||!SB_ON()||!AU)return CO;
  try{const r=await sbFetch("/rest/v1/rpc/team_mine",{body:{}});CO=Array.isArray(r)?r:[];coSave();coStrip();coPull();coLang();}catch(e){}
  coRender();return CO;}
/* riga in Impostazioni → Account */
function coRow(){if(!AU&&CO.length){CO=[];coSave();coStrip();}try{acBizRender();}catch(e){}
  const on=BIZ&&SB_ON()&&!!AU&&CO.length>0;$("coRow").hidden=!on;if(!on)return;
  $("coLine").textContent=!CO.length?t("Azienda: nessuna"):CO.length===1?t("Azienda: {x}",{x:CO[0].team+" · "+coRoleName(CO[0].role)}):tn(CO.length,"{n} azienda","{n} aziende");}
function coRender(){coRow();if(!$("co").open)return;const need=!SB_ON()?"off":!AU?"login":"";
  $("coNeed").hidden=!need;
  if(need==="login"){$("coNeed").innerHTML=esc(t("Per entrare in un'azienda o crearne una serve l'account MyTurn."))+' <button type="button" class="linkbtn" id="coLogin">'+esc(t("Accedi"))+"</button>";$("coLogin").onclick=()=>{$("co").close();openAccount();};}
  $("coList").hidden=$("coBox").hidden=!!need;if(need)return;
  $("coList").innerHTML=CO.map((c,i)=>'<div class="cocard"><div class="cohead"><b>'+esc(c.team)+'</b><span class="cotag">'+esc(coRoleName(c.role))+"</span></div>"+
    '<p class="help">'+esc([c.name,c.dept,ctryName(c.country)].filter(Boolean).join(" · "))+"</p>"+
    '<div class="corow">'+(coManages(c)?'<button type="button" class="btn primary" data-open="'+i+'">'+esc(t("Apri la squadra"))+"</button>":"")+
    '<button type="button" class="linkbtn" data-leave="'+i+'">'+esc(coLeaveArm===c.team_id?t("Tocca di nuovo per uscire"):t("Esci dall'azienda"))+"</button></div></div>").join("");
  $("coList").querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>coOpenTeam(CO[+b.dataset.open]));
  $("coList").querySelectorAll("[data-leave]").forEach(b=>b.onclick=()=>coLeave(+b.dataset.leave));
  /* prima di entrare: chi ti ha invitato e cosa vedrà l'azienda */
  const d=coPrevData;$("coPrev").hidden=!d;if(!d)return;const B=s=>"<b>"+esc(s)+"</b>";
  $("coPrev").innerHTML='<div class="coprev"><p>'+t("{team} ti ha aggiunto alla squadra come {name}.",{team:B(d.team),name:B(d.name)})+"</p>"+
    '<p class="help">'+esc([coRoleName(d.role),d.dept].filter(Boolean).join(" · "))+"</p>"+
    '<p class="eyebrow">'+esc(t("L'azienda vedrà"))+"</p><ul><li>"+esc(t("il tuo nome e la tua email"))+"</li><li>"+esc(t("i turni che ti assegna e le richieste che le mandi"))+"</li></ul>"+
    '<p class="eyebrow">'+esc(t("Non vedrà"))+"</p><ul><li>"+esc(t("note, etichette e turni che segni da te"))+"</li><li>"+esc(t("stima paga, busta paga e secondo lavoro"))+"</li></ul>"+
    '<div class="corow"><button type="button" class="btn primary" id="coJoin">'+esc(t("Entra nell'azienda"))+'</button><button type="button" class="btn ghost" id="coCancel">'+esc(t("Annulla"))+"</button></div></div>";
  $("coJoin").onclick=coJoin;$("coCancel").onclick=()=>{coPrevData=null;coRender();};}
/* Account → Gestisci: la porta di MyTurn Business (in italiano per tutti dalla 2.16; nelle altre lingue con la 3.0) */
function acBizRender(){const on=BIZ&&SB_ON()&&!!AU;$("acBiz").hidden=!on;$("acBizData").hidden=!BIZ;if(!on)return;
  $("acBizTitle").textContent=CO.length?"MyTurn Business":t("Lavora con MyTurn Business");
  if(CO.length){$("acBizTxt").textContent=CO.length===1?t("Azienda: {x}",{x:CO[0].team+" · "+coRoleName(CO[0].role)}):tn(CO.length,"{n} azienda","{n} aziende");
    $("acBizActs").innerHTML='<button type="button" class="btn" id="acBizOpen">'+esc(t("La mia azienda"))+"</button>";$("acBizOpen").onclick=openCo;return;}
  $("acBizTxt").textContent=t("Per chi organizza i turni di una squadra: crei l'azienda, inviti le persone e pubblichi i turni, che arrivano nel loro calendario. Se invece un'azienda ti ha invitato, entra con il codice. Il tuo calendario resta com'è.");
  $("acBizActs").innerHTML='<button type="button" class="btn primary" id="acBizNew">'+esc(t("Crea la tua azienda"))+'</button><button type="button" class="btn" id="acBizCode">'+esc(t("Entra con un codice"))+"</button>";
  $("acBizNew").onclick=()=>{openCo();coNewOpen();showField("coTeamName");};
  $("acBizCode").onclick=()=>{openCo();showField("coCode");};}
function coInviteFrom(c){c=coClean(c);if(c.length!==8)return;coInvite=c;
  if(!BIZ){BIZ=true;try{localStorage.setItem(BIZ_K,"1");}catch(e){}}
  const go=()=>{if($("ob").open)return void setTimeout(go,1000);openCo();};setTimeout(go,600);}
function openCo(){["st","tl","ac"].forEach(id=>{if($(id).open)$(id).close();});coStat("");coPrevData=null;coLeaveArm="";
  $("coNewBox").hidden=true;$("coNewBtn").hidden=false;if(coInvite)$("coCode").value=coFmt(coInvite);
  openDlg($("co"));coRender();coLoad();if(coInvite&&AU)coPreview();}
async function coPreview(){const code=coClean($("coCode").value);
  if(code.length!==8){coStat(t("Il codice ha 8 caratteri."),"err");return;}
  coStat(t("Controllo il codice…"));
  try{const r=await sbFetch("/rest/v1/rpc/team_join_preview",{body:{p_code:code}});coPrevData=Object.assign({code},r||{});coStat("");}
  catch(e){coPrevData=null;coStat(coErr(e),"err");}
  coRender();}
async function coJoin(){const d=coPrevData;if(!d)return;coStat(t("Entro nell'azienda…"));
  try{await sbFetch("/rest/v1/rpc/team_join",{body:{p_code:d.code}});coPrevData=null;coInvite="";$("coCode").value="";await coLoad();
    coStat(t("Sei entrato in {x}. Quando pubblica i turni, li trovi nel tuo calendario.",{x:d.team}),"ok");}
  catch(e){coStat(coErr(e),"err");}
  coRender();}
async function coLeave(i){const c=CO[i];if(!c)return;
  if(coLeaveArm!==c.team_id){coLeaveArm=c.team_id;coRender();setTimeout(()=>{if(coLeaveArm===c.team_id){coLeaveArm="";coRender();}},5000);return;}
  coLeaveArm="";coStat(t("Esco dall'azienda…"));
  try{await sbFetch("/rest/v1/rpc/team_leave",{body:{p_team:c.team_id}});await coLoad();coStat(t("Sei uscito da {x}. I turni che hai già restano nel calendario.",{x:c.team}),"ok");}
  catch(e){coStat(coErr(e),"err");}
  coRender();}
function coNewOpen(){$("coNewBtn").hidden=true;$("coNewBox").hidden=false;const s=S.settings;
  $("coCountry").innerHTML=Object.keys(CTRYS).map(c=>[c,ctryName(c)]).sort((a,b)=>a[1].localeCompare(b[1],LOC)).map(([v,l])=>'<option value="'+esc(v)+'"'+(v===s.country?" selected":"")+">"+esc(l)+"</option>").join("");
  if(!$("coMyName").value&&CO[0])$("coMyName").value=CO[0].name;}
async function coCreate(){const name=$("coTeamName").value.trim(),me=$("coMyName").value.trim(),country=$("coCountry").value;
  if(!name){coStat(t("Scrivi il nome dell'azienda."),"err");showField("coTeamName");return;}
  coStat(t("Creo l'azienda…"));
  try{const id=await sbFetch("/rest/v1/rpc/team_create",{body:{p_name:name,p_country:country,p_region:country===S.settings.country&&S.settings.region||null,p_my_name:me||null}});
    $("coTeamName").value="";$("coNewBox").hidden=true;$("coNewBtn").hidden=false;await coLoad();
    coStat(t("Azienda creata. Ora aggiungi le persone della squadra."),"ok");const c=CO.find(x=>x.team_id===id);if(c)coOpenTeam(c,true);}
  catch(e){coStat(coErr(e),"err");}}
/* la sezione Squadra sta in team.js: si scarica solo per chi gestisce un'azienda */
function coTeamLoad(){
  if(!coTeamJs)coTeamJs=new Promise((ok,ko)=>{const s=document.createElement("script");s.src="team.js?v="+APP_VERSION;
    s.onload=()=>{try{ok(window.MyTurnTeamInit({t,tn,esc,sbFetch,openDlg,unlockPage,toast,ctryName,coLoad,coErr,coFmt,coRoleName,SITE,NATIVE,CAP,ls:localStorage,
      loc:()=>LOC,ctrys:()=>CTRYS,presets:()=>S.settings.presets.filter(p=>p.j!==2),stdHours,keyOf,dateOf,addDays,monday,toMin,kshort,kind,slot,fWDd,fWDM,lawWeek,showField,
      hol:k=>holidays(+k.slice(0,4))[k]||""}));}catch(e){coTeamJs=null;ko(e);}};
    s.onerror=()=>{coTeamJs=null;s.remove();ko(new Error("team.js"));};document.head.appendChild(s);});
  return coTeamJs;}
async function coOpenTeam(c,fresh){if(!c)return;
  try{const T=await coTeamLoad();if($("co").open)$("co").close();T.open(c,fresh);}
  catch(e){coStat(t("Non riesco ad aprire la squadra. Controlla la connessione e riprova."),"err");}}
/* ---------- MyTurn Business, tappa 2: i turni pubblicati arrivano nel calendario ----------
   Solo dalla prima azienda (il lavoro principale). Ogni giorno pubblicato diventa un giorno di MyTurn con il segno co
   {t: azienda, v: versione, n: nota dell'azienda}: non si cambia a mano (apply, edCoLock) ma tiene note, ore in più
   ed etichette della persona. coNew: giorni appena cambiati {t: quando, p: il turno di prima}, evidenziati per 7 giorni
   o finché si aprono. Un giorno che la persona aveva segnato in un altro modo: nel passato resta suo (sono le ore fatte),
   da oggi in poi vince l'azienda, ma "Annulla" nell'avviso lo tiene (coKeep: giorno → versione) finché l'azienda non lo cambia. */
const CO_NEW_K="myturn-co-news",CO_KEEP_K="myturn-co-keep";let coNew={},coKeep={},coPulling=false;
try{coNew=JSON.parse(localStorage.getItem(CO_NEW_K)||"{}")||{};coKeep=JSON.parse(localStorage.getItem(CO_KEEP_K)||"{}")||{};}catch(e){coNew={};coKeep={};}
function coNewSave(){try{localStorage.setItem(CO_NEW_K,JSON.stringify(coNew));localStorage.setItem(CO_KEEP_K,JSON.stringify(coKeep));}catch(e){}}
function coIsNew(k){try{const x=coNew[k],w=x&&(typeof x==="number"?x:x.t);return !!w&&Date.now()-w<7*864e5;}catch(e){return false;}}  /* render può arrivare prima di questa parte */
function coSeen(k){if(coNew[k]){delete coNew[k];coNewSave();render();}}
/* stesso turno? (orari effettivi, così 8 ore scritte o "standard" sono uguali) */
function coSame(k,a,b){if(!a||!b||a.k!==b.k)return false;if(a.k==="w")return rangeTxt(info(k,a))===rangeTxt(info(k,b));return a.k!=="p"||permH(k,a)===permH(k,b);}
const coBare=e=>{const o={k:e.k};["s","d","s2","d2","h"].forEach(x=>{if(e[x]!=null)o[x]=e[x];});return o;};
function coKeepMine(list){list.forEach(([k,e,v])=>{S.days[k]=e;coKeep[k]=v;delete coNew[k];});coNewSave();mark();render();
  toast(tn(list.length,"Tenuto il giorno che avevi segnato tu.","Tenuti i {n} giorni che avevi segnato tu."));}
/* la lingua dell'app va sul server, per scrivere l'avviso quando l'azienda pubblica (team_notice) */
function coLang(){if(!AU||!CO.length)return;const key=AU.user.id+"|"+LANG;let last="";try{last=localStorage.getItem("myturn-co-lang")||"";}catch(e){}
  if(last===key)return;
  sbFetch("/rest/v1/profiles",{body:{user_id:AU.user.id,lang:LANG},headers:{Prefer:"resolution=merge-duplicates,return=minimal"}})
    .then(()=>{try{localStorage.setItem("myturn-co-lang",key);}catch(e){}}).catch(()=>{});}
function coTeamName(id){const c=CO.find(x=>x.team_id===id);return c?c.team:t("l'azienda");}
function coEntry(v,cur,team,ver){const o={k:v.k,n:cur&&cur.n||"",co:{t:team,v:ver}};if(v.n)o.co.n=v.n;
  if(v.k==="w"){o.s=v.s;o.d=v.d;if(v.s2){o.s2=v.s2;o.d2=v.d2;}if(cur&&cur.k==="w"){o.ot=cur.ot||0;if(cur.l)o.l=cur.l;}}
  if(v.k==="p"&&v.h)o.h=v.h;return normEntry(o);}
/* toglie il segno ai giorni di aziende che non sono più il lavoro principale: restano come giorni normali */
function coStrip(){const main=CO[0]&&CO[0].team_id;let n=0;
  for(const k in S.days){const e=S.days[k];if(e.co&&e.co.t!==main){delete e.co;n++;}}if(n){mark();render();}}
async function coPull(){if(!BIZ||!SB_ON()||!AU||coPulling||!CO[0])return 0;const c=CO[0];coPulling=true;
  try{const from=keyOf(addDays(new Date(),-35)),today=keyOf(new Date());
    const rows=await sbFetch("/rest/v1/team_shifts?member_id=eq."+encodeURIComponent(c.member_id)+"&day=gte."+from+"&select=day,v,version&order=day&limit=1000",{method:"GET"});
    if(!Array.isArray(rows))return 0;
    const seen={},ch=[],mine=[],was={},first=!Object.values(S.days).some(e=>e.co&&e.co.t===c.team_id);
    for(const k in coKeep)if(k<from)delete coKeep[k];
    rows.forEach(r=>{if(!isK(r.day)||!r.v)return;seen[r.day]=1;const cur=S.days[r.day];
      if(cur&&!cur.co&&!coSame(r.day,cur,r.v)){if(r.day<today||coKeep[r.day]===r.version)return;mine.push([r.day,cur,r.version]);}
      const nv=coEntry(r.v,cur,c.team_id,r.version);
      if(nv&&JSON.stringify(cur)!==JSON.stringify(nv)){if(cur&&cur.co&&!coSame(r.day,cur,nv))was[r.day]=coBare(cur);S.days[r.day]=nv;ch.push(r.day);}});
    for(const k in S.days){const e=S.days[k];if(e.co&&e.co.t===c.team_id&&k>=from&&!seen[k]){was[k]=coBare(e);if(e.n)S.days[k]={k:"r",n:e.n};else delete S.days[k];ch.push(k);}}
    if(!ch.length){coNewSave();return 0;}
    const fut=ch.filter(k=>k>=today);if(!first)fut.forEach(k=>{coNew[k]=was[k]?{t:Date.now(),p:was[k]}:{t:Date.now()};});
    coNewSave();mark();render();
    if(fut.length){let msg=first?tn(fut.length,"Ricevuto da {x} il turno di {n} giorno.","Ricevuti da {x} i turni di {n} giorni.",{x:c.team}):tn(fut.length,"{x} ha cambiato {n} giorno nei tuoi turni.","{x} ha cambiato {n} giorni nei tuoi turni.",{x:c.team});
      if(mine.length)msg+=" "+tn(mine.length,"Un giorno l'avevi segnato tu in un altro modo: con Annulla lo tieni.","{n} giorni li avevi segnati tu in un altro modo: con Annulla li tieni.");
      toast(msg,mine.length?()=>coKeepMine(mine):null);}
    return ch.length;}
  catch(e){return 0;}finally{coPulling=false;}}
/* chi fa già parte di un'azienda la ritrova anche dove MyTurn Business non è acceso, per esempio nell'app aggiunta alla
   Home dell'iPhone (senza barra dell'indirizzo, con dati separati da Safari): con l'account, una domanda al server
   all'apertura e al ritorno nell'app, al massimo ogni 10 minuti (la sincronizzazione ne fa una ogni 2). Chi l'ha spento
   con ?business=0 resta senza. */
async function coFind(){if(BIZ||!SB_ON()||!AU)return;let off=null,last=0;
  try{off=localStorage.getItem(BIZ_K);last=+localStorage.getItem("myturn-biz-check")||0;}catch(e){}
  if(off==="0"||Date.now()-last<10*60e3)return;
  try{const r=await sbFetch("/rest/v1/rpc/team_mine",{body:{}});try{localStorage.setItem("myturn-biz-check",String(Date.now()));}catch(e){}
    if(Array.isArray(r)&&r.length&&!BIZ){BIZ=true;try{localStorage.setItem(BIZ_K,"1");}catch(e){}CO=r;coSave();coRow();coStrip();coPull();coLang();}}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&AU){if(BIZ)coLoad();else coFind();}});
setInterval(()=>{if(document.visibilityState==="visible"&&BIZ&&AU&&CO.length)coPull();},5*60e3);
$("coBtn").onclick=openCo;$("coClose").onclick=()=>$("co").close();
/* Nascosto fino alla 3.0: per provarlo dove non si può scrivere ?business=1 (l'app sulla Home dell'iPhone) si tocca 5 volte
   la riga della versione in Impostazioni → Aggiornamenti; altre 5 volte lo spengono. */
let bizTaps=[];
$("upInfo").addEventListener("click",()=>{const n=Date.now();bizTaps=bizTaps.filter(x=>n-x<4000);bizTaps.push(n);if(bizTaps.length<5)return;bizTaps=[];
  BIZ=!BIZ;try{localStorage.setItem(BIZ_K,BIZ?"1":"0");}catch(e){}
  toast(BIZ?t("MyTurn Business acceso su questo dispositivo: lo trovi in Account."):t("MyTurn Business spento su questo dispositivo."));
  renderAccount();if(BIZ&&AU)coLoad();});
$("coGo").onclick=coPreview;$("coCode").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();coPreview();}});
$("coCode").addEventListener("input",()=>{const v=coClean($("coCode").value),f=coFmt(v);if($("coCode").value!==f)$("coCode").value=f;if(coPrevData&&coPrevData.code!==v){coPrevData=null;coRender();}});
$("coNewBtn").onclick=coNewOpen;$("coCreate").onclick=coCreate;
/* dopo l'accesso, un invito in sospeso riapre La mia azienda */
$("ac").addEventListener("close",()=>{if(BIZ&&coInvite&&AU)setTimeout(openCo,250);});
if(coInvite)coInviteFrom(coInvite);
coRow();if(BIZ&&AU)setTimeout(coLoad,1500);else if(AU)setTimeout(coFind,4000);

/* ---------- sincronizzazione tra dispositivi (cifrata sul dispositivo) ----------
   Ogni dato è un "elemento": d|giorno, o|reperibilità, j|secondo lavoro, b|busta paga, s impostazioni.
   Sul server va {i,v,t} cifrato con AES-GCM; l'identificativo k è un HMAC dell'elemento, così il server
   non vede nemmeno le date. Le chiavi nascono dalla password (PBKDF2) e restano solo su questo dispositivo.
   SYB: impronta dell'ultimo valore sincronizzato; SYD: modifiche locali ancora da mandare {t,h}.
   In caso di conflitto vale la modifica più recente (t). Tema, lingua e promemoria restano locali. */
const SY_K="myturn-sync",SYB_K="myturn-syncbase",SYD_K="myturn-syncdirty",SY_ITER=600000;
let SY=null,SYB={},SYD={},syLost=false;
try{SY=JSON.parse(localStorage.getItem(SY_K)||"null");SYB=JSON.parse(localStorage.getItem(SYB_K)||"{}")||{};SYD=JSON.parse(localStorage.getItem(SYD_K)||"{}")||{};}catch(e){SY=null;SYB={};SYD={};}
/* i dati erano rovinati e si è ripresa una copia più vecchia: come per un dispositivo che si aggiunge, si riscarica tutto
   e nei conflitti vince quello che è già sincronizzato (altrimenti i giorni tornati indietro passerebbero per modifiche nuove) */
const syRejoin=()=>{if(!SY)return;SY.cur=0;SYB={};SYD={};const it=syItems();for(const id in it)SYD[id]={t:0,h:syHash(it[id])};sySave();};
if(loadNote)try{syRejoin();}catch(e){}
function sySave(){try{if(SY)localStorage.setItem(SY_K,JSON.stringify(SY));else localStorage.removeItem(SY_K);localStorage.setItem(SYB_K,JSON.stringify(SYB));localStorage.setItem(SYD_K,JSON.stringify(SYD));}catch(e){}}
const syOn=()=>!!(SB_ON()&&SY&&AU&&SY.uid===AU.user.id);
function syB64(u){u=new Uint8Array(u);let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);}
const syUn=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function syHash(s){let a=0x811c9dc5,b=0x9747b28c;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)^(b>>>13);}return(a>>>0).toString(36)+"."+(b>>>0).toString(36)+"."+s.length;}
function syItems(){const m={};
  for(const k in S.days)m["d|"+k]=S.days[k];for(const k in S.oc)m["o|"+k]=S.oc[k];
  for(const k in S.j2)m["j|"+k]=S.j2[k];for(const k in S.bp)m["b|"+k]=S.bp[k];
  const st=Object.assign({},S.settings);delete st.rem;delete st.alarm;m.s=st;
  const o={};for(const k in m)o[k]=JSON.stringify(m[k]);return o;}
/* annota le modifiche locali rispetto all'ultima sincronizzazione */
function syNote(){if(!syOn())return;const it=syItems(),now=Date.now();let ch=0;
  for(const id in it){const h=syHash(it[id]);if(SYB[id]===h){if(SYD[id]){delete SYD[id];ch++;}continue;}if(!SYD[id]||SYD[id].h!==h){SYD[id]={t:now,h};ch++;}}
  for(const id in SYB)if(!(id in it)&&(!SYD[id]||SYD[id].h!=="-")){SYD[id]={t:now,h:"-"};ch++;}
  for(const id in SYD)if(!(id in it)&&!(id in SYB)){delete SYD[id];ch++;}
  if(ch){sySave();sySoon(4000);}}
async function syDerive(pw,salt){const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw.normalize("NFC")),"PBKDF2",false,["deriveBits"]);
  const b=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt:syUn(salt),iterations:SY_ITER,hash:"SHA-256"},base,512));
  return{ek:syB64(b.slice(0,32)),hk:syB64(b.slice(32))};}
let syKC=null;
async function syKeys(sy){sy=sy||SY;if(syKC&&syKC.ek0===sy.ek)return syKC;
  const ek=await crypto.subtle.importKey("raw",syUn(sy.ek),"AES-GCM",false,["encrypt","decrypt"]);
  const hk=await crypto.subtle.importKey("raw",syUn(sy.hk),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return syKC={ek0:sy.ek,ek,hk};}
async function syEnc(K,obj){const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},K.ek,new TextEncoder().encode(JSON.stringify(obj)));return{iv:syB64(iv),data:syB64(ct)};}
async function syDec(K,iv,data){return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:syUn(iv)},K.ek,syUn(data))));}
async function syId(K,id){return syB64(new Uint8Array(await crypto.subtle.sign("HMAC",K.hk,new TextEncoder().encode("myturn|"+id))).slice(0,18)).replace(/\+/g,"-").replace(/\//g,"_");}
async function syMeta(){const r=await sbFetch("/rest/v1/sync_meta?select=salt,check_iv,check_data",{method:"GET"});return r&&r[0]||null;}
/* applica un valore arrivato da un altro dispositivo */
function syApply(id,v){
  if(id==="s"){if(!v||typeof v!=="object")return 0;const rem=S.settings.rem,alarm=S.settings.alarm;S.settings=normSettings(Object.assign({},v,{rem,alarm}));return 2;}
  const M={d:["days",normDays],o:["oc",normOc],j:["j2",normJ2],b:["bp",normBp]}[id[0]];if(!M||id[1]!=="|")return 0;
  const k=id.slice(2),nv=v==null?undefined:M[1]({[k]:v})[k];
  if(nv===undefined){if(!(k in S[M[0]]))return 0;delete S[M[0]][k];}else S[M[0]][k]=nv;return 1;}
let syBusy=null,syT=null,syErr="";
function sySoon(ms){clearTimeout(syT);syT=setTimeout(()=>{syRun().catch(()=>{});},ms||3000);}
function syRun(){if(!syOn())return Promise.resolve();if(syBusy)return syBusy;
  syBusy=(async()=>{try{
    /* la password è stata cambiata (o la copia cancellata) da un altro dispositivo? */
    const meta=await syMeta();if(!meta||meta.salt!==SY.salt){syStop();syLost=true;syRender();return;}
    syNote();const K=await syKeys(),applied=new Set();let sett=false;
    for(;;){const rows=await sbFetch("/rest/v1/sync_items?select=k,iv,data,seq&seq=gt."+(+SY.cur||0)+"&order=seq.asc&limit=500",{method:"GET"})||[];
      for(const r of rows){SY.cur=Math.max(+SY.cur||0,+r.seq);let o;try{o=await syDec(K,r.iv,r.data);}catch(e){continue;}
        if(!o||typeof o.i!=="string")continue;const d=SYD[o.i];if(d&&d.t>(+o.t||0))continue;
        const a=syApply(o.i,o.v);if(a===2)sett=true;applied.add(o.i);}
      if(rows.length<500)break;}
    if(applied.size){const it=syItems();applied.forEach(id=>{if(id in it)SYB[id]=syHash(it[id]);else delete SYB[id];delete SYD[id];});
      if(sett)applyCountry();saveLocal();try{render();}catch(e){}try{remSync();}catch(e){}}
    const ids=Object.keys(SYD);
    if(ids.length){const it=syItems();
      for(let i=0;i<ids.length;i+=100){const part=ids.slice(i,i+100),body=[],sent=[];
        for(const id of part){const d=SYD[id];if(!d)continue;const v=id in it?JSON.parse(it[id]):null,e=await syEnc(K,{i:id,v,t:d.t});
          body.push({user_id:AU.user.id,k:await syId(K,id),iv:e.iv,data:e.data});sent.push([id,d,id in it?syHash(it[id]):null]);}
        if(!body.length)continue;
        await sbFetch("/rest/v1/sync_items?on_conflict=user_id,k",{body,headers:{Prefer:"resolution=merge-duplicates,return=minimal"}});
        sent.forEach(([id,d,h])=>{if(h)SYB[id]=h;else delete SYB[id];if(SYD[id]===d)delete SYD[id];});sySave();}}
    SY.last=Date.now();syErr="";sySave();
    if(applied.size&&document.visibilityState==="visible"&&!$("sy").open)toast(t("Turni aggiornati da un altro dispositivo."));
  }catch(e){syErr=e&&e.status===401?"auth":"net";throw e;}finally{syBusy=null;syRender();}})();
  return syBusy;}
function syStop(){SY=null;SYB={};SYD={};syKC=null;clearTimeout(syT);sySave();}
/* attiva su questo dispositivo: prima volta (crea la copia) o con la password scelta altrove */
async function syEnable(pw,reset){
  if(reset){await sbFetch("/rest/v1/sync_items?user_id=eq."+AU.user.id,{method:"DELETE",headers:{Prefer:"return=minimal"}});
    await sbFetch("/rest/v1/sync_meta?user_id=eq."+AU.user.id,{method:"DELETE",headers:{Prefer:"return=minimal"}});}
  const meta=reset?null:await syMeta();
  if(!meta){const salt=syB64(crypto.getRandomValues(new Uint8Array(16))),kk=await syDerive(pw,salt),nsy={uid:AU.user.id,salt,ek:kk.ek,hk:kk.hk,cur:0,last:0};
    const c=await syEnc(await syKeys(nsy),{ok:"myturn"});
    await sbFetch("/rest/v1/sync_meta",{body:{user_id:AU.user.id,salt,check_iv:c.iv,check_data:c.data},headers:{Prefer:"return=minimal"}});
    SY=nsy;SYB={};SYD={};const it=syItems(),now=Date.now();for(const id in it)SYD[id]={t:now,h:syHash(it[id])};}
  else{const kk=await syDerive(pw,meta.salt),nsy={uid:AU.user.id,salt:meta.salt,ek:kk.ek,hk:kk.hk,cur:0,last:0};
    let ok=false;try{ok=(await syDec(await syKeys(nsy),meta.check_iv,meta.check_data)).ok==="myturn";}catch(e){}
    if(!ok){syKC=null;throw Object.assign(new Error("pw"),{wrong:true});}
    /* su un dispositivo che si aggiunge, in caso di conflitto vincono i dati già sincronizzati */
    SY=nsy;SYB={};SYD={};const it=syItems();for(const id in it)SYD[id]={t:0,h:syHash(it[id])};}
  syLost=false;sySave();await syRun();}
/* ---- schermata ---- */
let syMode="",syBusyUI=false,syPend="";
function syStat(msg,cls){const e=$("syStatus");e.hidden=!msg;e.className="bpst"+(cls?" "+cls:"");e.textContent=msg||"";}
const syWhen=ts=>{if(!ts)return"";const d=new Date(ts),n=new Date();return d.toDateString()===n.toDateString()?hm(d):fDMYl(d)+" "+hm(d);};
function syRender(){
  $("syLine").textContent=syOn()?(SY.last?t("Sincronizzazione attiva, ultima alle {h}",{h:syWhen(SY.last)}):t("Sincronizzazione attiva")):syLost?t("Sincronizzazione da riattivare"):t("Scrivi la password per sincronizzare questo dispositivo.");
  $("syBtn").textContent=t("Completa");$("syBtn").hidden=syOn();
  if($("ac").open&&AU){$("acSync").textContent=syOn()?(SY.last?t("Sincronizzazione attiva. Ultimo aggiornamento: {h}.",{h:syWhen(SY.last)}):t("Sincronizzazione attiva.")):$("syLine").textContent;
    $("syNow").textContent=syOn()?t("Sincronizza ora"):t("Completa");}
  if(!$("sy").open)return;
  const on=syOn();$("syNeed").hidden=!!AU;if(!AU)$("syNeed").textContent=t("Per sincronizzare serve un account.");
  $("sySet").hidden=!AU||on||!syMode;$("syOnBox").hidden=!on;$("syPw2Box").hidden=true;
  $("syPwBox").hidden=syMode==="reset"&&!!syPend;$("syForgot").hidden=syMode==="reset";
  $("syIntro").textContent=syMode==="enable"?t("Scrivi la password del tuo account per completare l'accesso su questo dispositivo: da lì in poi i tuoi dati restano uguali su tutti i dispositivi."):
    syMode==="reset"?t("I dati sul server sono protetti da un'altra password, forse una vecchia. Puoi ricominciare: la copia sul server verrà sostituita con i dati di questo dispositivo, e sugli altri dispositivi ti verrà chiesta la password attuale."):"";
  if(on)$("syInfo").textContent=SY.last?t("Sincronizzazione attiva. Ultimo aggiornamento: {h}.",{h:syWhen(SY.last)}):t("Sincronizzazione attiva.");
  $("syGo").hidden=on||(!!AU&&!syMode);$("syGo").textContent=!AU?t("Accedi"):syMode==="reset"?t("Ricomincia"):t("Completa");$("syGo").disabled=syBusyUI;}
function openSync(resetPw){if($("st").open)$("st").close();if($("ac").open)$("ac").close();syMode=AU&&!syOn()?(resetPw?"reset":"enable"):"";syBusyUI=false;syPend=typeof resetPw==="string"?resetPw:"";$("syPw").value="";$("syPw2").value="";
  syStat(syLost?t("La password è stata cambiata su un altro dispositivo. Scrivi quella nuova."):"",syLost?"err":"");openDlg($("sy"));syRender();}
$("syBtn").onclick=()=>openSync();
$("syClose").onclick=()=>$("sy").close();
$("sy").addEventListener("close",()=>{syPend="";$("syPw").value="";});
$("syForgot").onclick=()=>{$("sy").close();openAccount("forgot");};
$("syNow").onclick=async()=>{if(!syOn()){openSync();return;}acStat(t("Sincronizzo…"));try{await syRun();acStat(t("Fatto: tutto aggiornato."),"ok");}catch(e){acStat(t("Non sono riuscito a sincronizzare. Controlla la connessione e riprova."),"err");}syRender();};
$("syForm").addEventListener("submit",async ev=>{ev.preventDefault();if(syBusyUI)return;
  if(!AU){$("sy").close();openAccount();return;}if(!syMode||syOn())return;
  const net=t("Non sono riuscito a sincronizzare. Controlla la connessione e riprova.");
  if(syMode==="enable"){const pw=$("syPw").value;if(!pw){syStat(t("Scrivi la password."),"err");return;}
    syBusyUI=true;syRender();syStat(t("Controllo la password e scarico i dati…"));
    try{await authLogin(AU.user.email,pw);}catch(e){syBusyUI=false;syRender();syStat(e.status===400?t("Password sbagliata. Riprova."):net,"err");return;}
    try{await syEnable(pw,false);syMode="";$("syPw").value="";syStat(t("Sincronizzazione attiva su questo dispositivo."),"ok");}
    catch(e){if(e&&e.wrong){syPend=pw;syMode="reset";syStat("");}else syStat(net,"err");}}
  else{const pw=syPend||$("syPw").value;if(!pw){syStat(t("Scrivi la password."),"err");return;}
    syBusyUI=true;syRender();syStat(t("Cifro e invio i dati…"));
    try{if(!syPend)await authLogin(AU.user.email,pw);await syEnable(pw,true);syPend="";syMode="";$("syPw").value="";syStat(t("Sincronizzazione attiva su questo dispositivo."),"ok");}
    catch(e){syStat(e&&e.status===400?t("Password sbagliata. Riprova."):net,"err");}}
  syBusyUI=false;syRender();renderAccount();});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")syRun().catch(()=>{});});
addEventListener("online",()=>syRun().catch(()=>{}));
setInterval(()=>{if(document.visibilityState==="visible")syRun().catch(()=>{});},120000);
setTimeout(()=>syRun().catch(()=>{}),2500);
let syAskPw="";
function syAsk(){if(!SB_ON()||!AU||syOn()||document.querySelector("dialog[open]"))return;
  if(!syAskPw){let last=0;try{last=+localStorage.getItem("myturn-syask")||0;}catch(e){}if(Date.now()-last<20*3600e3)return;}
  try{localStorage.setItem("myturn-syask",String(Date.now()));}catch(e){}const pw=syAskPw;syAskPw="";openSync(pw||undefined);}
setTimeout(syAsk,4000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")setTimeout(syAsk,1500);});
$("ob").addEventListener("close",()=>setTimeout(syAsk,1200));
try{syRender();}catch(e){}

/* ---------- tour guidato (una volta, dopo la prima configurazione; si rivede dalla Guida) ---------- */
const TOUR_K="myturn-tour";let TR=null;
function tourSteps(){const vis=id=>{const e=$(id);return e&&!e.hidden&&e.offsetParent!==null?e:null;};return[
  [null,t("Benvenuto in {app}",{app:APP}),t("Ti mostro in un minuto come funziona. Puoi saltare quando vuoi e rivedere il tour dalla Guida.")],
  [()=>vis("chips"),t("Turni rapidi"),t("Scegli un turno e tocca i giorni del calendario per assegnarlo. Tocca di nuovo il pulsante per finire. {a}, {b} e {c} funzionano allo stesso modo.",{a:t("Riposo"),b:t("Ferie"),c:t("Cancella")})],
  [()=>vis("grid")||vis("list"),t("Il calendario"),t("Tocca un giorno per aprirne la scheda: orario, straordinari, permessi, malattia e note. Tutto si salva da solo e puoi sempre annullare dal messaggio in basso.")],
  [()=>vis("nextCard"),t("Il prossimo turno"),t("Qui in alto vedi sempre il prossimo turno, o quello in corso.")],
  [()=>vis("sumCard"),t("Il riepilogo del mese"),t("Ore lavorate, straordinari, notti e festivi del mese, con gli avvisi quando un turno non rispetta le regole sul riposo.")],
  [()=>document.querySelector(".tabs"),t("Calendario e Anno"),t("Passa ad Anno per vedere i totali di tutto l'anno, mese per mese.")],
  [()=>$("toolsBtn"),t("Strumenti"),NATIVE?t("Qui trovi tutto il resto: turnazione ciclica, ferie e permessi, banca ore, stima paga, busta paga, promemoria e sveglie prima dei turni, PDF del mese, esportazione nel calendario, copia dei dati e la Guida."):t("Qui trovi tutto il resto: turnazione ciclica, ferie e permessi, banca ore, stima paga, busta paga, promemoria prima dei turni, PDF del mese, esportazione nel calendario, copia dei dati e la Guida.")],
  [()=>$("setBtn"),t("Impostazioni"),t("Paese e festività, lingua, tema chiaro o scuro e l'account per promemoria e sincronizzazione.")],
  [null,t("Tutto pronto"),t("Comincia segnando i turni di questa settimana.")]];}
function startTour(){if(TR)return;if(document.querySelector("dialog[open]"))document.querySelectorAll("dialog[open]").forEach(d=>d.close());
  if(mode==="yr")$("tabCal").click();
  const o=document.createElement("div");o.id="tour";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-labelledby","tourH");
  o.innerHTML='<div class="thole"></div><div class="tbub" tabindex="-1"><div class="tdots" aria-hidden="true"></div><h3 id="tourH"></h3><p id="tourP"></p><div class="tfoot"><span class="tcount"></span><button type="button" class="btn ghost" data-t="skip"></button><button type="button" class="btn ghost" data-t="back"></button><button type="button" class="btn primary" data-t="next"></button></div></div>';
  document.body.appendChild(o);TR={i:0,steps:tourSteps(),el:o};lockPage();
  o.addEventListener("click",ev=>{const b=ev.target.closest("[data-t]");if(!b)return;const a=b.dataset.t;if(a==="skip")endTour();else if(a==="back")tourGo(TR.i-1);else tourGo(TR.i+1);});
  o.addEventListener("wheel",ev=>ev.preventDefault(),{passive:false});
  document.addEventListener("keydown",tourKey);addEventListener("resize",tourPlace);
  tourGo(0);}
function tourKey(ev){if(!TR)return;if(ev.key==="Escape"){ev.preventDefault();endTour();}else if(ev.key==="ArrowRight")tourGo(TR.i+1);else if(ev.key==="ArrowLeft")tourGo(TR.i-1);}
function tourGo(i){if(!TR)return;const n=TR.steps.length;if(i>=n){endTour();return;}if(i<0)return;
  /* salta i passi il cui elemento non c'è */
  let k=i;const dir=i>=TR.i?1:-1;while(k>0&&k<n-1&&TR.steps[k][0]&&!TR.steps[k][0]())k+=dir;if(k<0||k>=n)return;TR.i=k;
  const[,h,p]=TR.steps[k],o=TR.el,last=k===n-1;
  o.querySelector("#tourH").textContent=h;o.querySelector("#tourP").textContent=p;
  o.querySelector(".tcount").textContent=t("{n} di {m}",{n:k+1,m:n});
  o.querySelector(".tdots").innerHTML=TR.steps.map((_,j)=>'<i class="'+(j===k?"on":"")+'"></i>').join("");
  const sk=o.querySelector('[data-t="skip"]'),bk=o.querySelector('[data-t="back"]'),nx=o.querySelector('[data-t="next"]');
  sk.textContent=t("Salta");sk.hidden=last;bk.textContent=t("Indietro");bk.hidden=k===0;nx.textContent=last?t("Inizia"):k===0?t("Iniziamo"):t("Avanti");
  const tg=TR.steps[k][0]&&TR.steps[k][0]();
  if(tg){const r=tg.getBoundingClientRect(),H=innerHeight,bh=o.querySelector(".tbub").offsetHeight||200,fitsBelow=r.bottom+bh+30<=H,fitsAbove=r.top-bh-30>=0;
    if(r.top<60||r.bottom>H-10||!fitsBelow&&!fitsAbove){unlockPage();const want=r.height+bh+40<=H?Math.max(60,Math.min(r.top,H-bh-r.height-40)):70;scrollBy(0,r.top-want);lockPage();}}
  TR.tg=tg;tourPlace();o.querySelector(".tbub").focus({preventScroll:true});}
function tourPlace(){if(!TR)return;const o=TR.el,hole=o.querySelector(".thole"),bub=o.querySelector(".tbub"),W=innerWidth,H=innerHeight,m=16,bw=Math.min(350,W-32),bh=bub.offsetHeight||180;
  const tg=TR.tg;if(!tg){Object.assign(hole.style,{left:W/2+"px",top:H/2+"px",width:"0px",height:"0px"});Object.assign(bub.style,{left:(W-bw)/2+"px",top:Math.max(m,(H-bh)/2)+"px"});return;}
  const r=tg.getBoundingClientRect(),pd=6,x=Math.max(4,r.left-pd),y=Math.max(4,r.top-pd),w=Math.min(W-8,r.right+pd)-x;let h=Math.min(H-8,r.bottom+pd)-y,top,left=Math.min(Math.max(m,r.left+r.width/2-bw/2),W-m-bw);
  if(y+h+12+bh<=H-m)top=y+h+12;else if(y-12-bh>=m)top=y-12-bh;
  else if(W-(x+w)>=bw+2*m){left=x+w+12;top=Math.min(Math.max(m,y),H-m-bh);}
  else if(x>=bw+2*m){left=x-12-bw;top=Math.min(Math.max(m,y),H-m-bh);}
  else{h=Math.max(60,H-m-bh-12-y);top=y+h+12;}
  Object.assign(hole.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"});Object.assign(bub.style,{left:left+"px",top:Math.max(m,Math.min(top,H-m-bh))+"px"});}
function endTour(){if(!TR)return;TR.el.remove();TR=null;unlockPage();document.removeEventListener("keydown",tourKey);removeEventListener("resize",tourPlace);try{localStorage.setItem(TOUR_K,"1");}catch(e){}scrollTo(0,0);}
function tourSeen(){try{return localStorage.getItem(TOUR_K)==="1";}catch(e){return true;}}
$("hpTour").onclick=()=>{$("hp").close();setTimeout(startTour,120);};

/* ---------- guida e domande frequenti ---------- */
/* il testo della Guida (helpData) e la sua finestra stanno in guide.js, caricato quando la si apre */
const guidePart=()=>part("guide",()=>({$,NATIVE,esc,APP,t,S,mainP,fold,openDlg,openSettings,get BIZ(){return BIZ;}}));
function openHelp(){guidePart().then(G=>G.openHelp(),partFail);}
$("helpBtn").onclick=openHelp;$("stHelp").onclick=openHelp;

/* ---------- busta paga ---------- */
let bpY=0,bpM=0,bpBuf=null,bpT=null,bpFound=[];
const ymAdd=(ym,d)=>{const[y,m]=ym.split("-").map(Number);const x=new Date(y,m-1+d,1);return x.getFullYear()+"-"+pad(x.getMonth()+1);};
const ymName=ym=>{const[y,m]=ym.split("-").map(Number);return MONTHS[m-1]+" "+y;};
const bpRef=ym=>S.settings.payLag?ymAdd(ym,-1):ym;
function bpApp(ym){const list=workList().filter(x=>x.k.startsWith(ym)),P=payFor(list,ym);let f=0,p=0;
  for(const k in S.days){if(!k.startsWith(ym))continue;const e=S.days[k];if(e.k==="f")f++;else if(e.k==="p")p+=permH(k,e);}
  return{ot:P.ot,night:P.night,fest:P.sun+P.hol,ferie:f,perm:p,gross:S.settings.rate?P.tot:null,n:list.length};}
function bpRows(ym){const b=S.bp[ym];if(!b)return[];const A=bpApp(bpRef(ym)),out=[];
  const row=(f,l,u,tol)=>{if(b[f]===undefined)return;const a=A[f],d=b[f]-a;out.push({f,l,a,b:b[f],u,diff:Math.abs(d)>=tol,d});};
  row("ot",t("Straordinario"),"h",.25);row("night",t("Notturno"),"h",.25);row("fest",t("Domeniche e festivi"),"h",.25);
  row("ferie",t("Ferie godute"),"g",.5);row("perm",t("Permessi goduti"),"h",.25);
  if(b.gross!==undefined&&A.gross!==null)out.push({f:"gross",l:t("Totale lordo"),a:A.gross,b:b.gross,u:"€",diff:false,info:1});
  return out;}
const bpV=(v,u)=>u==="g"?dU(v):u==="€"?(payHidden()?"••••":money(v)):hrs(v)+" h";
function bpCmpHtml(ym){const R=bpRows(ym),ref=bpRef(ym);if(!R.length)return"";const D=R.filter(r=>r.diff);
  let h='<p class="bpsum '+(D.length?"diff":"ok")+'">'+(D.length?tn(D.length,"{n} differenza con le ore che hai segnato","{n} differenze con le ore che hai segnato"):t("Le voci in busta corrispondono a quello che hai segnato."))+"</p>";
  h+='<table class="bptab"><thead><tr><th>'+esc(ymName(ref))+"</th><th>"+t("Segnate")+"</th><th>"+t("In busta")+"</th></tr></thead><tbody>";
  R.forEach(r=>{h+='<tr class="'+(r.diff?"diff":"")+'"><td>'+r.l+(r.diff?"<small>"+(r.d<0?t("{v} in meno in busta",{v:bpV(-r.d,r.u)}):t("{v} in più in busta",{v:bpV(r.d,r.u)}))+"</small>":r.info?"<small>"+t("Stima dell'app, solo indicativa")+"</small>":"")+"</td><td>"+bpV(r.a,r.u)+"</td><td>"+bpV(r.b,r.u)+"</td></tr>";});
  h+="</tbody></table>";
  if(ref!==ym)h+='<p class="help">'+t("Busta di {a}: le ore sono confrontate con {b}.",{a:ymName(ym),b:ymName(ref)})+"</p>";
  return h;}
function renderBpCard(y,m){const ym=y+"-"+pad(m+1),c=$("bpCard"),k=Object.keys(S.bp).find(k=>bpRef(k)===ym);c.hidden=!k;if(!k)return;
  const b=S.bp[k],D=bpRows(k).filter(r=>r.diff);
  let h='<div class="eyebrow">'+t("Busta paga di {m}",{m:ymName(k)})+"</div>";
  if(D.length)h+='<p class="bpsum diff">'+tn(D.length,"{n} differenza con le ore che hai segnato","{n} differenze con le ore che hai segnato")+'</p><ul class="bplist">'+D.map(r=>"<li><b>"+r.l+"</b>: "+t("segnate {a}, in busta {b}",{a:bpV(r.a,r.u),b:bpV(r.b,r.u)})+"</li>").join("")+"</ul>";
  else h+='<p class="bpsum ok">'+t("Le voci in busta corrispondono a quello che hai segnato.")+"</p>";
  if(b.net!==undefined)h+='<dl class="pay"><dt>'+t("Netto in busta")+"</dt><dd>"+(payHidden()?"••••":money(b.net))+"</dd></dl>";
  h+='<button type="button" class="linkbtn" data-bp="'+k+'">'+t("Apri la busta paga")+"</button>";c.innerHTML=h;}
document.addEventListener("click",ev=>{const b=ev.target.closest("[data-bp]");if(!b)return;const[y,m]=b.dataset.bp.split("-").map(Number);openBp(y,m-1);});
function openBp(y,m){if($("tl").open)$("tl").close();bpY=y;bpM=m;bpBuf=null;bpFound=[];$("bpPwBox").hidden=true;bpStatus("");bpRender();openDlg($("bp"));}
function bpStatus(msg,cls){const e=$("bpStatus");e.hidden=!msg;e.className="bpst"+(cls?" "+cls:"");e.innerHTML=msg;}
function bpRender(){const ym=bpY+"-"+pad(bpM+1),b=S.bp[ym]||{};$("bpYear").textContent=bpY;let h="";
  for(let i=0;i<12;i++){const k=bpY+"-"+pad(i+1),x=S.bp[k];h+='<button type="button" data-m="'+i+'" class="'+(x?"has":"")+'" aria-pressed="'+(i===bpM)+'" aria-label="'+esc(MONTHS[i]+" "+bpY+", "+(x?t("busta inserita"):t("nessuna busta")))+'">'+MON3[i]+"<small>"+(x?"✓":"–")+"</small></button>";}
  $("bpMonths").innerHTML=h;$("bpLoadL").textContent=t("Carica il PDF di {m}",{m:MONTHS[bpM]});
  BPF.forEach(([f,id])=>{$(id).value=b[f]===undefined?"":b[f];$(id).closest(".field").classList.toggle("pdfv",bpFound.includes(f));});
  document.querySelectorAll(".bpcur").forEach(e=>e.textContent=curSym());$("bpLag").checked=!!S.settings.payLag;
  $("bpDel").hidden=!S.bp[ym];$("bpCmp").innerHTML=bpCmpHtml(ym);}
function bpSave(){const ym=bpY+"-"+pad(bpM+1),o=Object.assign({},S.bp[ym]||{});
  BPF.forEach(([f,id])=>{const v=$(id).value.trim();if(v==="")delete o[f];else o[f]=+v;});
  const n=normBp({[ym]:o})[ym];if(n)S.bp[ym]=n;else delete S.bp[ym];mark();render();
  const m=$("bpMonths").querySelector('[data-m="'+bpM+'"]');if(m){m.classList.toggle("has",!!n);m.querySelector("small").textContent=n?"✓":"–";}
  $("bpDel").hidden=!n;$("bpCmp").innerHTML=bpCmpHtml(ym);}
$("bpBtn").onclick=()=>{const v=view;openBp(v.getFullYear(),v.getMonth());};
$("bpPrev").onclick=()=>{bpY--;bpFound=[];bpRender();};
$("bpNext").onclick=()=>{bpY++;bpFound=[];bpRender();};
$("bpMonths").addEventListener("click",ev=>{const b=ev.target.closest("[data-m]");if(b){bpM=+b.dataset.m;bpFound=[];bpStatus("");bpRender();}});
$("bp").querySelector(".bpgrid").addEventListener("input",ev=>{const f=ev.target.closest(".field");if(f)f.classList.remove("pdfv");clearTimeout(bpT);bpT=setTimeout(bpSave,350);});
$("bp").addEventListener("close",()=>{if(bpT){clearTimeout(bpT);bpT=null;bpSave();}bpBuf=null;$("bpPw").value="";});
$("bpLag").addEventListener("change",()=>{S.settings.payLag=$("bpLag").checked?1:0;mark("settings","s");render();bpRender();});
$("bpDel").onclick=()=>{const ym=bpY+"-"+pad(bpM+1),old=S.bp[ym];if(!old)return;delete S.bp[ym];mark();render();bpFound=[];bpRender();
  toast(t("Busta paga di {m} eliminata.",{m:ymName(ym)}),()=>{S.bp[ym]=old;mark();render();if($("bp").open)bpRender();});};
/* lettura del PDF: pdf.js viene caricato solo quando serve, tutto resta sul dispositivo */
let bpLibP=null;
function bpLib(){if(!bpLibP)bpLibP=import(new URL("vendor/pdfjs/pdf.min.mjs",location.href).href).then(m=>{m.GlobalWorkerOptions.workerSrc=new URL("vendor/pdfjs/pdf.worker.min.mjs",location.href).href;return m;}).catch(e=>{bpLibP=null;throw e;});return bpLibP;}
/* la lettura vera e propria (bpLines, bpParse, bpRead: i modelli di 41 paesi) sta in payslip.js, caricato quando si sceglie un file */
const bpPart=()=>part("payslip",()=>({$,pad,t,CTRYS,BPF,normBp,S,mark,render,ymName,bpStatus,bpRender,bpLib,get LANG(){return LANG;},get CUR(){return CUR;},get bpY(){return bpY;},set bpY(v){bpY=v;},get bpM(){return bpM;},set bpM(v){bpM=v;},get bpBuf(){return bpBuf;},get bpFound(){return bpFound;},set bpFound(v){bpFound=v;}}));
async function bpRead(pw){let P;try{P=await bpPart();}catch(e){bpStatus(t("Non riesco a caricare il lettore di PDF. Controlla la connessione e riprova."),"err");return;}return P.bpRead(pw);}
$("bpFile").addEventListener("change",async ev=>{const f=ev.target.files&&ev.target.files[0];ev.target.value="";if(!f)return;
  if(f.size>15e6){bpStatus(t("Il file è troppo grande per essere una busta paga."),"err");return;}
  try{bpBuf=await f.arrayBuffer();}catch(e){bpStatus(t("Non riesco ad aprire questo file. È un PDF?"),"err");return;}bpRead();});
$("bpPwGo").onclick=()=>{const p=$("bpPw").value;if(p)bpRead(p);};
$("bpPw").addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();$("bpPwGo").click();}});

/* ---------- esporta nel calendario (.ics) ---------- */
let icM=3;
const icEnd=f=>{const d=dateOf(f);return new Date(d.getFullYear(),d.getMonth()+icM,d.getDate());};
function presetName(e){const p=S.settings.presets.find(p=>p.j!==2&&p.t===e.s&&(p.t2||"")===(e.s2||"")&&(!p.d||+p.d===+(e.d||0)));return p?p.n:t("Turno");}
function icEvents(){const f=$("icFrom").value,ev=[];if(!isK(f))return ev;const end=keyOf(icEnd(f)),W=$("icW").checked,J=J2on()&&$("icJ").checked,O=$("icO").checked,L=$("icL").checked,LM=lblMap();
  const inR=k=>k>=f&&k<end;
  for(const k of Object.keys(S.days).sort()){if(!inR(k))continue;const e=S.days[k];
    if(e.k==="w"&&W){const I=info(k,e),lb=labelsOf(e,LM),nm=presetName(e)+(lb.length?" · "+lb.join(", "):"");
      I.segs.forEach((g,i)=>ev.push({uid:k+"-a"+i,s:g.start,e:g.end,sum:nm+(I.split?" ("+(i+1)+"/2)":""),desc:[t("{h} ore",{h:hrs(I.dur)})+(e.ot?" ("+(e.ot>0?"+":"−")+hrs(Math.abs(e.ot))+" h)":""),e.n||""].filter(Boolean).join("\n")}));}
    else if(L&&(e.k==="f"||e.k==="p"||e.k==="m"))ev.push({uid:k+"-a0",day:k,sum:kind(e.k)+(e.k==="p"&&e.h?" "+hrs(e.h)+" h":""),desc:e.n||""});}
  if(J)for(const k of Object.keys(S.j2).sort()){if(!inR(k))continue;const I=info(k,j2Entry(k));ev.push({uid:k+"-j2",s:I.start,e:I.end,sum:j2Name(),desc:[t("{h} ore",{h:hrs(I.dur)}),S.j2[k].n||""].filter(Boolean).join("\n")});}
  if(O)for(const k of Object.keys(S.oc).sort()){if(!inR(k))continue;const r=ocRange(k),x=S.oc[k].x;ev.push({uid:k+"-oc",s:r.start,e:r.end,sum:t("Reperibilità"),desc:x?t("{h} ore di intervento",{h:hrs(x)}):"",free:1});}
  return ev;}
function icsText(ev){const z=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d+/,""),esc2=x=>String(x).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");
  const now=z(new Date()),seq=Math.max(0,Math.floor((Date.now()-1.7e12)/1000)),A=+$("icA").value,L=[];
  const fold=line=>{const out=[];let cur="",n=0;for(const ch of line){const b=new TextEncoder().encode(ch).length;if(n+b>(out.length?74:75)){out.push(cur);cur="";n=0;}cur+=ch;n+=b;}out.push(cur);return out.join("\r\n ");};
  L.push("BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//MyTurn//Shift calendar//"+LANG.toUpperCase(),"CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:"+esc2(APP+" – "+t("Turni")));
  ev.forEach(e=>{L.push("BEGIN:VEVENT","UID:"+e.uid+"@myturn.app","DTSTAMP:"+now,"SEQUENCE:"+seq);
    if(e.day){const d=dateOf(e.day),nx=keyOf(addDays(d,1));L.push("DTSTART;VALUE=DATE:"+e.day.replace(/-/g,""),"DTEND;VALUE=DATE:"+nx.replace(/-/g,""),"TRANSP:TRANSPARENT");}
    else{L.push("DTSTART:"+z(e.s),"DTEND:"+z(e.e));if(e.free)L.push("TRANSP:TRANSPARENT");}
    L.push("SUMMARY:"+esc2(e.sum));if(e.desc)L.push("DESCRIPTION:"+esc2(e.desc));
    if(A&&!e.day)L.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+esc2(e.sum),"TRIGGER:-PT"+A+"M","END:VALARM");
    L.push("END:VEVENT");});
  L.push("END:VCALENDAR");return L.map(fold).join("\r\n")+"\r\n";}
function icSum(){$("icMOut").textContent=tn(icM,"{n} mese","{n} mesi");$("icMMinus").disabled=icM<=1;$("icMPlus").disabled=icM>=12;
  const f=$("icFrom").value;$("icJL").hidden=!J2on();$("icJT").textContent=t("Turni di {x}",{x:j2Name()});$("icOL").hidden=!(S.settings.ocOn||Object.keys(S.oc).length);
  if(!isK(f)){$("icSum").textContent=t("Scegli da quale giorno partire.");$("icGo").disabled=true;return;}
  const n=icEvents().length,last=addDays(icEnd(f),-1);
  $("icSum").innerHTML=n?t("<b>{n}</b> dal {a} al {b}.",{n:tn(n,"{n} evento","{n} eventi"),a:dateIt(f),b:fDMY(last)}):t("Nessun turno da esportare dal {a} al {b}.",{a:dateIt(f),b:fDMY(last)});$("icGo").disabled=!n;}
$("icsBtn").onclick=()=>{const td=new Date(),cur=view.getFullYear()===td.getFullYear()&&view.getMonth()===td.getMonth();$("icFrom").value=keyOf(cur?td:new Date(view.getFullYear(),view.getMonth(),1));icSum();openDlg($("ic"));};
$("icMMinus").onclick=()=>{icM=Math.max(1,icM-1);icSum();};
$("icMPlus").onclick=()=>{icM=Math.min(12,icM+1);icSum();};
["icFrom","icW","icJ","icO","icL"].forEach(id=>$(id).addEventListener("input",icSum));
$("icCancel").onclick=()=>$("ic").close();
$("icForm").addEventListener("submit",ev=>{ev.preventDefault();const e=icEvents();if(!e.length)return;$("ic").close();saveFile("myturn-"+$("icFrom").value+".ics",icsText(e),"text/calendar");});

/* ---------- condividi la settimana ---------- */
let shOff=0;
const shMonday=()=>addDays(monday(new Date()),7*shOff);
function weekText(mon){const lines=[t("I miei turni, settimana dal {d}:",{d:fDM(mon)})];
  for(let i=0;i<7;i++){const d=addDays(mon,i),k=keyOf(d),e=S.days[k];let s=t("libero");
    if(e&&e.k==="w"){const x=info(k,e);s=rangeTxt(x)+(x.plus?" (+1)":"");const L=labelsOf(e,lblMap());if(L.length)s+=" ("+L.join(", ")+")";}else if(e)s=kind(e.k).toLowerCase()+(e.k==="p"&&e.h?" "+hrs(e.h)+" h":"");
    const x2=extTxt(k);if(x2)s+=(e?"; ":", ")+x2;
    lines.push(D3[d.getDay()]+" "+df(d,{day:"numeric",month:"numeric"})+": "+s);}return lines.join("\n");}
function extTxt(k){const a=[];if(J2on()&&S.j2[k])a.push(j2Name()+" "+rangeTxt(info(k,j2Entry(k))));if(S.oc[k])a.push(t("Reperibilità")+" "+ocTxt(k));return a.join("; ");}
function weekCanvas(mon){const W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
  const F=(w,sz)=>w+" "+sz+'px Geist, system-ui, -apple-system, "Segoe UI", sans-serif';
  const TINT={m:["#ffe8ad","#553800"],p:["#ffd2c0","#6b2407"],n:["#d9dbff","#24256e"],f:["#cbf1d8","#0c4927"],x:["#e4e7ee","#4a5267"]};
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  g.fillStyle="#f1f2f6";g.fillRect(0,0,W,H);
  drawLogo(g,72,68,56);
  g.fillStyle="#0d0f14";g.font=F(700,34);g.textBaseline="alphabetic";g.fillText(APP,142,108);
  const sun=addDays(mon,6);
  g.font=F(700,66);g.fillText(t("I miei turni"),72,212);
  g.fillStyle="#676e80";g.font=F(400,36);
  g.fillText(fRange(mon,sun,{day:"numeric",month:"long",year:"numeric"}),72,266);
  let tot=0,n=0;const tk=todayK();
  for(let i=0;i<7;i++){const d=addDays(mon,i),k=keyOf(d),e=S.days[k],y=318+i*122,tt=e?tint(e):null;
    if(tt){g.fillStyle=TINT[tt][0];rr(72,y,936,108,26);g.fill();}else{g.fillStyle="#ffffff";rr(72,y,936,108,26);g.fill();}
    if(k===tk){g.strokeStyle="#0d0f14";g.lineWidth=4;rr(72,y,936,108,26);g.stroke();}
    const fg=tt?TINT[tt][1]:"#0d0f14",hol=holiday(k)||d.getDay()===0,ext=extTxt(k).replace(/; /g," · ");
    g.fillStyle=hol?"#cf3a2f":(tt?fg:"#676e80");g.font=F(500,26);g.fillText(D3[d.getDay()].toLocaleUpperCase(LOC),108,y+44);
    g.fillStyle=hol?"#cf3a2f":fg;g.font=F(700,44);g.fillText(String(d.getDate()),108,y+88);
    g.textAlign="right";
    if(e&&e.k==="w"){const x=info(k,e);tot+=x.dur;n++;g.fillStyle=fg;g.font=F(700,x.split?38:50);
      g.fillText(x.split?x.segs.map(s=>hm(s.start)+"–"+hm(s.end)).join("  "):e.s+" – "+hm(x.end)+(x.plus?" ⁺¹":""),972,y+(x.split?60:64));
      const L=labelsOf(e,lblMap());let sub=t("{h} ore",{h:hrs(x.dur)})+(L.length?" · "+L.join(", "):"")+(ext?" · "+ext:"");g.font=F(500,26);while(sub.length>4&&g.measureText(sub).width>640)sub=sub.slice(0,-2)+"…";
      g.globalAlpha=.75;g.fillText(sub,972,y+96);g.globalAlpha=1;}
    else{if(e){g.fillStyle=fg;g.font=F(700,46);g.fillText(kind(e.k)+(e.k==="p"&&e.h?" "+hrs(e.h)+" h":""),972,y+(ext?60:70));}
      else{g.fillStyle="#9aa1b2";g.font=F(500,40);g.fillText(t("Libero"),972,y+(ext?58:68));}
      if(ext){let sub=ext;g.fillStyle=e?fg:"#4a5267";g.font=F(500,26);while(sub.length>4&&g.measureText(sub).width>720)sub=sub.slice(0,-2)+"…";g.globalAlpha=.8;g.fillText(sub,972,y+96);g.globalAlpha=1;}}
    g.textAlign="left";}
  g.fillStyle="#0d0f14";g.font=F(700,38);g.fillText(tn(n,"{h} ore in {n} turno","{h} ore in {n} turni",{h:hrs(tot)}),72,1262);
  g.fillStyle="#9aa1b2";g.font=F(400,26);g.textAlign="right";g.fillText(t("Creato con {app}",{app:APP}),1008,1262);g.textAlign="left";
  return c;}
let shCanvas=null;
async function shRender(){const mon=shMonday(),sun=addDays(mon,6);
  $("shRange").textContent=fRange(mon,sun,sun.getFullYear()!==new Date().getFullYear()?{day:"numeric",month:"short",year:"numeric"}:{day:"numeric",month:"short"});
  $("shRel").textContent=shOff===0?t("Questa settimana"):shOff===1?t("Settimana prossima"):shOff===-1?t("Settimana scorsa"):shOff>1?tn(shOff,"Tra {n} settimana","Tra {n} settimane"):tn(-shOff,"{n} settimana fa","{n} settimane fa");
  $("shNow").hidden=shOff===0;
  try{await document.fonts.load('700 40px Geist');}catch(e){}shCanvas=weekCanvas(mon);$("shImg").src=shCanvas.toDataURL("image/png");}
$("shareBtn").onclick=()=>{const t=new Date();shOff=mode==="cal"&&(view.getFullYear()!==t.getFullYear()||view.getMonth()!==t.getMonth())?Math.round((monday(new Date(view.getFullYear(),view.getMonth(),1))-monday(t))/6048e5)+(new Date(view.getFullYear(),view.getMonth(),1).getDay()===WS?0:1):0;shRender();openDlg($("sh"));};
$("shPrev").onclick=()=>{shOff--;shRender();};
$("shNext").onclick=()=>{shOff++;shRender();};
$("shNow").onclick=()=>{shOff=0;shRender();};
$("shText").onclick=()=>{const txt=weekText(shMonday());
  (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast(t("Turni copiati: incollali in un messaggio.")),()=>toast(t("Copia non disponibile qui.")));};
$("shForm").addEventListener("submit",ev=>{ev.preventDefault();if(!shCanvas)return;const mon=shMonday(),name="myturn-turni-"+keyOf(mon)+".png";
  shCanvas.toBlob(async blob=>{if(!blob){toast(t("Non sono riuscito a creare l'immagine."));return;}
    const file=new File([blob],name,{type:"image/png"});
    if(NATIVE){await nativeShare(name,blob,"image/png",t("I miei turni"));$("sh").close();}
    else if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:t("I miei turni")});$("sh").close();}catch(e){if(e&&e.name!=="AbortError")saveFile(name,blob,"image/png");}}
    else{saveFile(name,blob,"image/png");$("sh").close();}},"image/png");});

$("repeatBtn").onclick=()=>{const keys=Object.keys(S.days).sort();if(!keys.length){toast(t("Non c'è ancora nessuna settimana da ripetere."));return;}
  const src=monday(dateOf(keys[keys.length-1])),ch=[];
  for(let i=0;i<7;i++){const f=keyOf(addDays(src,i)),e=S.days[f],t=keyOf(addDays(src,7+i));if(e&&!S.days[t])ch.push([t,normEntry(Object.assign({},e,{ot:0,n:""}))]);
    if(S.oc[f]&&!S.oc[t])ch.push([t,{s:S.oc[f].s,d:S.oc[f].d,x:0},"oc"]);if(J2on()&&S.j2[f]&&!S.j2[t])ch.push([t,{s:S.j2[f].s,d:S.j2[f].d},"j2"]);}
  const to=addDays(src,7);view=new Date(to.getFullYear(),to.getMonth(),1);
  if(!ch.length){render();toast(t("La settimana successiva è già compilata."));return;}
  apply(ch,t("Settimana del {a} ripetuta su quella del {b}.",{a:fDMs(src),b:fDMs(to)}));};

function fromMenu(){if($("tl").open)setTimeout(()=>$("tl").close(),0);}
["cycleBtn","importBtn","shareBtn","pdfBtn","icsBtn","rmBtn"].forEach(id=>$(id).addEventListener("click",fromMenu));
$("repeatBtn").addEventListener("click",()=>$("tl").close());
$("toolsBtn").onclick=()=>{bkRender();try{localStorage.setItem("myturn-bkseen",String(Date.now()));}catch(e){}$("toolsBadge").hidden=true;openDlg($("tl"));};
$("tlClose").onclick=()=>$("tl").close();
/* backup */
function bkLast(){try{return +localStorage.getItem("myturn-lastbackup")||0;}catch(e){return 0;}}
function bkSeen(){try{return +localStorage.getItem("myturn-bkseen")||0;}catch(e){return 0;}}
function bkDue(){return Object.keys(S.days).length>=7&&Date.now()-bkLast()>30*864e5;}
function bkBadge(){return bkDue()&&Date.now()-bkSeen()>30*864e5;}
function bkRender(){const l=bkLast(),n=Object.keys(S.days).length,el=$("bkInfo");
  el.className="bkinfo"+(bkDue()?" due":"");
  el.textContent=(l?t("Ultima copia salvata il {d}.",{d:fDMYl(new Date(l))}):t("Non hai ancora salvato una copia."))+" "
    +tn(n,"I turni ({n} giornata) stanno solo su questo dispositivo: salva una copia ogni tanto, per esempio su iCloud Drive, Google Drive o in una mail a te stesso, così non li perdi se cambi telefono.","I turni ({n} giornate) stanno solo su questo dispositivo: salva una copia ogni tanto, per esempio su iCloud Drive, Google Drive o in una mail a te stesso, così non li perdi se cambi telefono.");
  $("toolsBadge").hidden=!bkBadge();}
async function nativeShare(name,data,type,title){
  try{const b=data instanceof Blob?data:new Blob([data],{type}),u8=new Uint8Array(await b.arrayBuffer());let bin="";for(let i=0;i<u8.length;i+=32768)bin+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));
    const w=await CAP.Filesystem.writeFile({path:name,data:btoa(bin),directory:"CACHE"});
    await CAP.Share.share({title:title||name,files:[w.uri],dialogTitle:title||name});return true;}
  catch(e){if(/cancel/i.test(String(e&&(e.message||e))))return false;toast(t("Download non riuscito."));return false;}}
async function shareOrSave(name,data,type,title){if(NATIVE)return nativeShare(name,data,type,title);
  try{const file=new File([data],name,{type});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title});return true;}}
  catch(e){if(e&&e.name==="AbortError")return false;}
  saveFile(name,data,type);return true;}
async function saveFile(filename,data,type){if(NATIVE){await nativeShare(filename,data,type,filename);return;}
  try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(t("File scaricato."));}catch(e){toast(t("Download non riuscito."));}}
let pdY=0,pdM=0;
const pdJob=()=>J2on()&&$("pdj2").checked?2:1;
function pdRender(){$("pdYear").textContent=pdY;let h="";$("pdJob").hidden=!J2on();$("pdj2L").textContent=j2Name();const J=pdJob();
  for(let i=0;i<12;i++){const ym=pdY+"-"+pad(i+1);let n=0;if(J===2){for(const k in S.j2)if(k.startsWith(ym))n++;}else for(const k in S.days)if(S.days[k].k==="w"&&k.startsWith(ym))n++;
    const nt=n?tn(n,"{n} turno","{n} turni"):"";h+='<button type="button" data-m="'+i+'" aria-pressed="'+(i===pdM)+'" aria-label="'+esc(MONTHS[i]+" "+pdY+", "+(n?nt:t("nessun turno")))+'">'+MON3[i]+"<small>"+(n?nt:t("vuoto"))+"</small></button>";}
  $("pdMonths").innerHTML=h;$("pdGo").textContent=t("Crea il PDF di {m}",{m:MONTHS[pdM]+" "+pdY});}
$("pdfBtn").onclick=()=>{pdfPart().then(P=>P.loadPdfFonts(),()=>{});pdY=view.getFullYear();pdM=view.getMonth();pdRender();openDlg($("pd"));};
$("pdPrev").onclick=()=>{pdY--;pdRender();};
$("pdNext").onclick=()=>{pdY++;pdRender();};
$("pdMonths").addEventListener("click",ev=>{const b=ev.target.closest("[data-m]");if(b){pdM=+b.dataset.m;pdRender();}});
$("pdCancel").onclick=()=>$("pd").close();
$("pdJob").addEventListener("change",pdRender);
$("pdForm").addEventListener("submit",async ev=>{ev.preventDefault();$("pd").close();
  let P;try{P=await pdfPart();}catch(e){toast(t("Non sono riuscito a creare il PDF."));return;}
  if(!P.fontsReady())await Promise.race([P.loadPdfFonts(),new Promise(r=>setTimeout(r,4000))]);
  const J=pdJob();let bytes=null;try{bytes=P.monthPdf(pdY,pdM,J);}catch(e){toast(t("Non sono riuscito a creare il PDF."));return;}
  saveFile("myturn-"+pdY+"-"+pad(pdM+1)+"-"+MONTHS[pdM]+(J===2?"-"+fileSafe(j2Name()):"")+".pdf",bytes,"application/pdf");});
const fileSafe=x=>String(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w-]+/g,"-").replace(/^-+|-+$/g,"").toLowerCase()||"2";
$("bakBtn").onclick=async()=>{const json=JSON.stringify({app:"myturn",v:1,saved:new Date().toISOString(),settings:S.settings,days:S.days,oc:S.oc,j2:S.j2,bp:S.bp},null,1);
  const ok=await shareOrSave("myturn-copia-"+keyOf(new Date())+".json",json,"application/json",t("Copia dei turni {app}",{app:APP}));
  if(ok){try{localStorage.setItem("myturn-lastbackup",String(Date.now()));}catch(e){}bkRender();toast(t("Copia salvata. Tienila in un posto sicuro."));}};
$("resBtn").onclick=()=>$("resFile").click();
let rcData=null;
$("resFile").addEventListener("change",()=>{const f=$("resFile").files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{$("resFile").value="";try{const data=JSON.parse(r.result);if(!data||typeof data.days!=="object")throw 0;
      const nd=normDays(data.days),ks=Object.keys(nd).sort(),cur=Object.keys(S.days).length;rcData={nd,settings:data.settings,oc:normOc(data.oc),j2:normJ2(data.j2),bp:data.bp?normBp(data.bp):null};
      $("rcText").textContent=tn(ks.length,"Il file contiene {n} giornata","Il file contiene {n} giornate")+(ks.length?" "+t("dal {a} al {b}",{a:dateIt(ks[0]),b:dateIt(ks[ks.length-1])}):"")
        +(data.saved?", "+t("salvate il {d}",{d:fDMYl(new Date(data.saved))}):"")+". "
        +(cur?tn(cur,"Prenderanno il posto dei turni che hai adesso ({n} giornata), insieme alle impostazioni.","Prenderanno il posto dei turni che hai adesso ({n} giornate), insieme alle impostazioni."):t("Verranno caricate insieme alle impostazioni."));
      openDlg($("rc"));setTimeout(()=>$("tl").close(),0);
    }catch(e){toast(t("Questo file non è una copia di {app}.",{app:APP}));}};
  r.readAsText(f);});
$("rcCancel").onclick=()=>{rcData=null;$("rc").close();};
$("rcGo").onclick=()=>{if(!rcData)return;const nd=rcData.nd,keys=new Set(Object.keys(S.days).concat(Object.keys(nd))),ch=[...keys].map(k=>[k,nd[k]||null]);
  [["oc",rcData.oc],["j2",rcData.j2]].forEach(([st,m])=>{new Set(Object.keys(STO(st)).concat(Object.keys(m))).forEach(k=>ch.push([k,m[k]||null,st]));});
  if(rcData.settings){S.settings=normSettings(rcData.settings);applyCountry();mark("settings","s");}
  if(rcData.bp)S.bp=rcData.bp;
  $("rc").close();rcData=null;apply(ch,tn(Object.keys(nd).length,"Copia caricata: {n} giornata.","Copia caricata: {n} giornate."));};

/* ---------- aggiornamenti ----------
   Sul web l'app si apre dalla copia che il service worker (sw.js) tiene sul dispositivo. Una versione nuova viene
   scaricata per intero in una copia a parte e resta in attesa (reg.waiting); prende il posto di quella in uso:
   - da sola, quando non disturba: app appena aperta (o appena ripresa) e non ancora toccata, oppure messa da parte,
     e niente di aperto;
   - con "Aggiorna" nella barra (che, se serve, prima finisce di scaricarla).
   In tutti e due i casi il service worker nuovo prende il controllo ("controllerchange") e la pagina si ricarica.
   version.json serve solo a sapere che c'è una versione nuova e a leggerne le novità. */
const UP_EVERY=30*60000;
let upLast=0,upLatest=null,upBusy=false;
try{upLast=+localStorage.getItem("myturn-upcheck")||0;}catch(e){}
const canCheck=()=>!NATIVE&&/^https?:$/.test(location.protocol);
/* il service worker si usa solo su https (nelle prove lo accende window.__MYTURN_SW) */
const SWOK=!NATIVE&&"serviceWorker" in navigator&&(location.protocol==="https:"||!!window.__MYTURN_SW);
/* la pagina è governata dal service worker di questa cartella? (la versione di prova, alla prima apertura, è ancora sotto
   quello della versione vera, che per lei non fa niente: non conta) */
const swMine=()=>{const c=SWOK&&navigator.serviceWorker.controller;return !!c&&c.scriptURL===new URL("sw.js",location.href).href;};
let swReg=null,swHad=swMine(),swAsked=false,swTouched=false,swLeft=false,swSeen=Date.now();
const swNew=()=>swReg&&swReg.waiting&&swMine()?swReg.waiting:null;
/* niente di aperto e niente che si sta scrivendo: ricaricare la pagina adesso non fa perdere nulla */
const swFree=()=>!document.querySelector("dialog[open]")&&!TR&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
function swApply(){const w=swNew();if(!w)return false;swAsked=true;try{w.postMessage({type:"skip"});}catch(e){return false;}return true;}
function swAuto(){if(!swNew())return;
  const away=document.visibilityState==="hidden",fresh=!swTouched&&Date.now()-swSeen<2500;/* appena aperta o appena ripresa, e non toccata */
  if(swFree()&&(away||fresh))swApply();
  else if(!upLatest)checkUpdate(false);/* se no compare la barra, e il passaggio avviene quando l'app viene messa da parte */}
function swReload(){if(swLeft)return;
  if(!swAsked&&document.visibilityState==="visible"&&!swFree()){setTimeout(swReload,2000);return;}
  swLeft=true;location.reload();}
/* aspetta che la copia nuova sia stata scaricata tutta (false se non c'è niente da scaricare o se non riesce) */
function swReady(ms){return new Promise(res=>{if(!swReg)return res(false);if(swReg.waiting)return res(true);const w=swReg.installing;if(!w)return res(false);
  const tm=setTimeout(()=>res(false),ms);w.addEventListener("statechange",()=>{if(w.state==="installed"||w.state==="activated"){clearTimeout(tm);res(true);}else if(w.state==="redundant"){clearTimeout(tm);res(false);}});});}
function newer(a,b){const x=String(a).split(".").map(Number),y=String(b).split(".").map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);}return false;}
function renderUpInfo(){$("upCheck").hidden=!canCheck();
  let s=t("Versione {v}.",{v:APP_VERSION})+" ";
  if(NATIVE)s+=t("Gli aggiornamenti arrivano dall'App Store o da Google Play.");
  else if(!canCheck())s+=t("Apri l'app dal suo indirizzo web per ricevere gli aggiornamenti.");
  else if(upLatest)s+=t("È disponibile la {v}.",{v:upLatest.version});
  else if(upLast)s+=t("Ultimo controllo: {d}.",{d:new Date(upLast).toLocaleString(LOC,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})});
  else s+=t("Controllo automatico attivo.");
  $("upInfo").textContent=s;}
function showUpdate(){let dis="";try{dis=sessionStorage.getItem("myturn-up-later")||"";}catch(e){}
  if(dis===upLatest.version)return;
  const notes=upLatest.notes&&typeof upLatest.notes==="object"?upLatest.notes[LANG]||upLatest.notes.en||upLatest.notes.it:LANG==="it"?upLatest.notes:"";
  $("upTitle").textContent=t("È disponibile {app} {v}",{app:APP,v:upLatest.version});
  $("upNotes").textContent=notes?String(notes).slice(0,160):t("Aggiorna per avere le ultime novità. I tuoi turni restano dove sono.");
  $("upGo").textContent=t("Aggiorna");$("upGo").disabled=false;
  $("toast").hidden=true;$("upBar").hidden=false;}
async function checkUpdate(manual){
  if(!canCheck()){if(manual)toast(t("Apri l'app dal suo indirizzo web per cercare aggiornamenti."));return;}
  if(upBusy)return;upBusy=true;if(manual)$("upCheck").textContent=t("Controllo…");
  try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;const j=await r.json();
    upLast=Date.now();try{localStorage.setItem("myturn-upcheck",String(upLast));}catch(e){}
    if(swReg)swReg.update().catch(()=>{});/* intanto il service worker comincia a scaricare la versione nuova, se c'è */
    if(j&&j.version&&newer(j.version,APP_VERSION)){upLatest=j;if(manual){try{sessionStorage.removeItem("myturn-up-later");}catch(e){}$("st").close();}showUpdate();}
    else if(manual)toast(t("Hai già l'ultima versione ({v}).",{v:APP_VERSION}));
  }catch(e){if(manual)toast(t("Non riesco a controllare gli aggiornamenti: verifica la connessione."));}
  upBusy=false;$("upCheck").textContent=t("Cerca aggiornamenti");renderUpInfo();}
async function doUpdate(){const go=$("upGo");go.textContent=t("Aggiorno…");go.disabled=true;
  if(!SWOK||!swReg){location.reload();return;}
  const reload=()=>setTimeout(()=>{if(!swLeft){swLeft=true;location.reload();}},4000);/* di norma ricarica "controllerchange": questo è il paracadute */
  if(swApply())return reload();
  let ok=false;try{await swReg.update();ok=await swReady(60000);}catch(e){}
  if(ok&&swApply())return reload();
  if(ok||(!swReg.installing&&!swReg.waiting&&!swMine())){swLeft=true;location.reload();return;}/* pagina non ancora governata dal service worker: basta ricaricare */
  go.textContent=t("Aggiorna");go.disabled=false;toast(t("Non riesco a controllare gli aggiornamenti: verifica la connessione."));}
$("upCheck").onclick=()=>checkUpdate(true);
$("upGo").onclick=doUpdate;
$("upLater").onclick=()=>{$("upBar").hidden=true;try{sessionStorage.setItem("myturn-up-later",upLatest?upLatest.version:"");}catch(e){}};
if(canCheck()){
  setTimeout(()=>checkUpdate(false),3000);
  setInterval(()=>checkUpdate(false),UP_EVERY);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&Date.now()-upLast>UP_EVERY)checkUpdate(false);});
  window.addEventListener("online",()=>checkUpdate(false));
}
if(SWOK){
  /* la prima volta (nessun service worker prima) non c'è niente da ricaricare: si richiede solo la lingua in uso, che così entra nella copia */
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!swMine())return;if(!swHad){swHad=true;if(LANG!=="it")fetch("lang/"+LANG+".js?v="+APP_VERSION).catch(()=>{});return;}swReload();});
  ["pointerdown","keydown"].forEach(ev=>addEventListener(ev,()=>{swTouched=true;},{capture:true,passive:true}));
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){swTouched=false;swSeen=Date.now();}swAuto();});
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>{swReg=r;
    const watch=w=>{if(w)w.addEventListener("statechange",()=>{if(w.state==="installed")swAuto();});};
    watch(r.installing);r.addEventListener("updatefound",()=>watch(r.installing));swAuto();
    /* a ogni apertura: se nella copia sul dispositivo manca qualcosa, il service worker la ricompleta */
    setTimeout(()=>{try{if(swMine())navigator.serviceWorker.controller.postMessage({type:"check"});}catch(e){}},5000);}).catch(()=>{});
}

/* ---------- lingua: cambio e avvio ---------- */
function loadLang(l){return new Promise(res=>{if(l==="it"||I18N[l])return res();const sc=document.createElement("script");sc.src="lang/"+l+".js?v="+APP_VERSION;sc.onload=res;sc.onerror=res;document.head.appendChild(sc);});}
/* i turni rapidi che hanno ancora il nome predefinito (Mattina, Morning, Matin…) seguono la lingua; quelli rinominati restano */
function relabelPresets(){let ch=false;const ps=S.settings.presets||[];
  DEF.presets.forEach(d=>{const names=new Set([d.n,...Object.values(I18N).map(D=>D&&D[d.n]).filter(Boolean)]),now=t(d.n);
    ps.forEach(p=>{if(p.n!==now&&names.has(p.n)){p.n=now;ch=true;}});});
  if(ch)mark();}
async function setLang(l){if(!LANGS[l])l="it";await loadLang(l);if(l!=="it"&&!I18N[l])l="it";
  LANG=l;setLoc();try{localStorage.setItem("myturn-lang",l);}catch(e){}relabelPresets();BIZ=bizCalc();
  setNames();translateDom();setStatus();render();renderUpInfo();bkRender();try{renderAccount();}catch(e){}try{wgSync(true);}catch(e){}if($("st").open)renderCountryUI();if($("ob").open)obRender();}
window.myturnSetLang=setLang;
/* ---------- benvenuto: lingua, paese, regione, ore del turno ---------- */
const OB={step:0,lang:"it",country:"IT",region:"",patron:null,wd:8,sat:6,q:"",existing:false,acct:false,auth:"",satSet:false};
function guessSetup(){const nl=(navigator.languages&&navigator.languages[0]||navigator.language||"it-IT");
  const two=nl.slice(0,2).toLowerCase(),c=(nl.split("-")[1]||"").toUpperCase(),full=two+"-"+c,l=LANGS[full]?full:LANGS[two]?two:"en";
  const home={en:"GB",fr:"FR",de:"DE",es:"ES",pt:"PT",nl:"NL",pl:"PL",ro:"RO",bg:"BG",hr:"HR",cs:"CZ",da:"DK",et:"EE",fi:"FI",el:"GR",hu:"HU",lv:"LV",lt:"LT",sk:"SK",sl:"SI",sv:"SE"}[two];
  return{lang:l,country:CTRYS[c]?c:CTRYS[home]?home:"IT"};}
function obSteps(){const C=CTRYS[OB.country]||{};const st=["lang"];if(OB.acct)st.push("account");st.push("country");if(C.reg||C.patrons)st.push("place");st.push("hours","done");return st;}
function obRender(){const steps=obSteps(),cur=steps[OB.step],C=CTRYS[OB.country]||{},opt=(v,l,sel,sub)=>'<button type="button" class="opt" data-v="'+esc(v)+'" aria-pressed="'+!!sel+'"><span>'+esc(l)+"</span>"+(sub?"<small>"+esc(sub)+"</small>":"")+"</button>";
  $("obDots").innerHTML=steps.map((_,i)=>'<i class="'+(i<=OB.step?"on":"")+'"></i>').join("");
  /* passo "account": prima la domanda (tre risposte), il modulo di accesso solo a chi lo chiede (OB.auth = "login" o "signup") */
  const form=cur==="account"&&!AU&&!!OB.auth;
  $("obBack").hidden=OB.step===0;$("obNext").textContent=cur==="done"?t("Inizia"):form?t("Continua senza account"):t("Avanti");
  $("obNext").classList.toggle("primary",!form);$("obNext").classList.toggle("ghost",form);let h="";
  if(cur==="lang"){$("obTitle").textContent=OB.existing?t("Novità: lingua e paese"):t("Benvenuto in {app}",{app:APP});
    $("obSub").textContent=OB.existing?t("Scegli lingua e paese: l'app si imposta con le regole e le festività giuste. I tuoi turni restano dove sono."):t("Il calendario dei tuoi turni. Scegli la lingua.");
    h='<div class="optlist" data-k="lang">'+Object.keys(LANGS).map(l=>opt(l,LANGS[l].n,l===OB.lang)).join("")+"</div>";}
  else if(cur==="account"){$("obTitle").textContent=t("Hai già un account?");
    $("obSub").textContent=t("Accedi per ritrovare qui turni e impostazioni. Se è la prima volta, puoi creare un account oppure continuare senza.");
    h=AU?'<p class="bpst ok">'+esc(t("Hai effettuato l'accesso come {e}.",{e:AU.user.email}))+"</p>":OB.auth?'<div id="obAuth"></div>'
      :'<div class="optlist" data-k="acct">'+opt("login",t("Sì, accedo"))+opt("no",t("No, è la prima volta"))+opt("signup",t("Voglio creare un account"))+"</div>";}
  else if(cur==="country"){$("obTitle").textContent=t("Dove lavori?");$("obSub").textContent=t("Servono per festività, riposi minimi, ore notturne e valuta.");
    const list=Object.keys(CTRYS).map(c=>[c,ctryName(c),CTRYS[c].n[CTRYS[c].lang]]).sort((a,b)=>a[1].localeCompare(b[1],LOC)).filter(x=>!OB.q||fold(x[1]+" "+(x[2]||"")).includes(fold(OB.q)));
    h=(Object.keys(CTRYS).length>8?'<div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input type="search" id="obQ" placeholder="'+esc(t("Cerca un paese"))+'" aria-label="'+esc(t("Cerca un paese"))+'" value="'+esc(OB.q)+'" autocomplete="off"></div>':"")
      +'<div class="optlist" data-k="country">'+list.map(x=>opt(x[0],x[1],x[0]===OB.country,x[2]&&x[2]!==x[1]?x[2]:"")).join("")+"</div>";}
  else if(cur==="place"){$("obTitle").textContent=t("La tua zona");$("obSub").textContent=t("Alcune feste valgono solo in una regione o in una città. Puoi saltare questo passo e cambiarlo dopo.");
    if(C.reg)h+='<div class="field"><label class="eyebrow" for="obReg">'+t("Regione o provincia")+'</label><select id="obReg"><option value="">'+esc(C.regNone?locName(C.regNone):t("Nessuna in particolare"))+"</option>"+Object.keys(C.reg).map(r=>'<option value="'+r+'"'+(r===OB.region?" selected":"")+">"+esc(locName(C.reg[r].n))+"</option>").join("")+"</select></div>";
    if(C.patrons)h+='<div class="field"><label class="eyebrow" for="obPat">'+t("Santo patrono")+'</label><select id="obPat"><option value="">'+esc(t("Nessuno"))+"</option>"+C.patrons.map(x=>'<option value="'+esc(x[0])+'"'+(OB.patron&&OB.patron.c===x[0]?" selected":"")+">"+esc(x[0]+" – "+x[2])+"</option>").join("")+'</select><p class="help">'+t("Se la tua città non c'è, potrai inserire la data in Impostazioni.")+"</p></div>";}
  else if(cur==="hours"){$("obTitle").textContent=t("Quanto dura un turno?");$("obSub").textContent=t("Così scegli solo l'orario d'inizio e la fine si calcola da sola. Si può cambiare in qualsiasi momento.");
    h='<div class="rulesgrid"><div class="field"><label class="eyebrow" for="obWd">'+t("Turno normale")+'</label><label class="unit"><input type="number" id="obWd" min="1" max="16" step="0.5" value="'+OB.wd+'"><span>'+t("ore")+'</span></label></div><div class="field"><label class="eyebrow" for="obSat">'+t("Turno di sabato")+'</label><label class="unit"><input type="number" id="obSat" min="1" max="16" step="0.5" value="'+OB.sat+'"><span>'+t("ore")+"</span></label></div></div>";}
  else{const r=C.rules||{},nt=r.night||[22,6];$("obTitle").textContent=t("Tutto pronto");$("obSub").textContent=t("Ecco come è impostata l'app. Puoi cambiare tutto in Impostazioni.");
    h='<dl class="obsum"><dt>'+t("Lingua")+"</dt><dd>"+esc(LANGS[OB.lang].n)+"</dd><dt>"+t("Paese")+"</dt><dd>"+esc(ctryName(OB.country))+"</dd>"
      +(OB.region?"<dt>"+t("Regione o provincia")+"</dt><dd>"+esc(locName(C.reg[OB.region].n))+"</dd>":"")+(OB.patron?"<dt>"+t("Santo patrono")+"</dt><dd>"+esc(OB.patron.c)+"</dd>":"")
      +"<dt>"+t("Turno")+"</dt><dd>"+t("{w} ore, sabato {s}",{w:hrs(OB.wd),s:hrs(OB.sat)})+"</dd><dt>"+t("Riposo minimo")+"</dt><dd>"+t("{h} ore",{h:r.rest||11})+"</dd><dt>"+t("Media massima")+"</dt><dd>"+t("{h} ore a settimana",{h:r.maxWeek||48})+"</dd><dt>"+t("Ore notturne")+"</dt><dd>"+pad(nt[0])+"–"+pad(nt[1])+"</dd></dl>"
      +'<p class="help">'+t("Gli avvisi su riposi e ore sono indicativi e non sostituiscono il tuo contratto.")+"</p>";}
  $("obBody").innerHTML=h;if($("obAuth"))authUI($("obAuth"),{mode:OB.auth==="signup"?"signup":"login",onDone:obAuthDone});const q=$("obQ");if(q&&OB.qFocus){q.focus();q.setSelectionRange(q.value.length,q.value.length);}}
$("obBody").addEventListener("click",async ev=>{const b=ev.target.closest(".opt");if(!b)return;const k=b.parentNode.dataset.k,v=b.dataset.v;
  if(k==="lang"){OB.lang=v;if(v!==LANG)await setLang(v);}else if(k==="country"){if(OB.country!==v){OB.country=v;OB.region="";OB.patron=null;}}
  else if(k==="acct"){if(v==="no")OB.step++;else OB.auth=v;}obRender();});
$("obBody").addEventListener("input",ev=>{const id=ev.target.id;
  if(id==="obQ"){OB.q=ev.target.value;OB.qFocus=true;obRender();OB.qFocus=false;}
  else if(id==="obReg")OB.region=ev.target.value;else if(id==="obPat")OB.patron=ev.target.value?{c:ev.target.value}:null;
  /* il sabato segue il turno normale finché non lo si cambia a mano (prima configurazione) */
  else if(id==="obWd"){OB.wd=num(ev.target.value,0.5,16,OB.wd);if(!OB.existing&&!OB.satSet){OB.sat=OB.wd;if($("obSat"))$("obSat").value=OB.sat;}}
  else if(id==="obSat"){OB.sat=num(ev.target.value,0.5,16,OB.sat);OB.satSet=true;}});
$("obBack").onclick=()=>{if(obSteps()[OB.step]==="account"&&OB.auth&&!AU){OB.auth="";obRender();return;}OB.step=Math.max(0,OB.step-1);obRender();};
$("obNext").onclick=()=>{const steps=obSteps();if(steps[OB.step]==="done"){obFinish();return;}OB.step++;obRender();};
$("ob").addEventListener("cancel",ev=>ev.preventDefault());
function obFinish(){const s=S.settings,fresh=!OB.existing;
  const o=Object.assign({},s,{country:OB.country,region:OB.region,patron:OB.patron,wd:OB.wd,sat:OB.sat,setup:1});
  if(s.country!==OB.country)o.rules=null;
  if(Math.round((5*s.wd+s.sat)*100)/100===s.week)o.week=Math.round((5*OB.wd+OB.sat)*100)/100;
  if(fresh)o.presets=DEF.presets.map(p=>({n:t(p.n),t:p.t}));
  S.settings=normSettings(o);applyCountry();mark();$("ob").close();render();
  if(fresh&&!tourSeen())setTimeout(startTour,450);}
/* accesso dalla schermata iniziale: chi ha già i dati sincronizzati salta il resto della configurazione */
async function obAuthDone(kind,pw,stat){const r=await authSync(pw,kind==="reset");
  if(r==="ok"&&kind!=="signup"&&S.settings.setup){try{localStorage.setItem(TOUR_K,"1");}catch(e){}$("ob").close();applyCountry();render();renderAccount();
    toast(t("Bentornato! Turni e impostazioni sono stati caricati."));return;}
  if(r==="mismatch")syAskPw=pw;OB.step++;obRender();if(r!=="ok")toast(authResult(r)[0]);}
function obStart(){OB.existing=Object.keys(S.days).length>0||!!S.settings.labels.length;OB.acct=SB_ON()&&!OB.existing&&!AU;
  if(OB.existing){OB.lang=LANG;OB.country=S.settings.country;OB.region=S.settings.region;OB.patron=S.settings.patron&&S.settings.patron.c?S.settings.patron:null;}
  else{const g=guessSetup();OB.lang=LANG!=="it"?LANG:g.lang;OB.country=g.country;}
  /* a chi comincia adesso si propone il sabato lungo come gli altri giorni (chi ha già i suoi dati tiene il suo) */
  OB.wd=S.settings.wd;OB.sat=OB.existing?S.settings.sat:S.settings.wd;OB.satSet=false;OB.auth="";OB.step=0;OB.q="";obRender();openDlg($("ob"));
  if(OB.lang!==LANG)setLang(OB.lang).then(obRender);}

window.myturnDebug={version:APP_VERSION,beta:BETA,sw:()=>({reg:swReg,touched:swTouched,asked:swAsked}),coLoad,coOpenTeam,coPull,coFind,coNew:()=>coNew,CO:()=>CO,BIZ:()=>BIZ,remItems,wgData,syItems,syHash,syRun:()=>syRun(),S,apply,mark,startTour,tn,t,parts:PARTS,bpLines:async(...a)=>(await bpPart()).bpLines(...a),...Object.fromEntries(["bpParse","bpNum","bpSplit"].map(n=>[n,(...a)=>PARTS.payslip[n](...a)])),
  ...Object.fromEntries(["imParse","imPlan","imOcr","imRefine","imCanvas","imPrep","imDeskew","imLines","imHeader","imCell","imPdfPages"].map(n=>[n,(...a)=>PARTS.schedule[n](...a)])),holFor:(c,y,r)=>{const o=[S.settings.country,S.settings.region,S.settings.patron];S.settings.country=c;S.settings.region=r||"";S.settings.patron=null;const h=holidays(y);[S.settings.country,S.settings.region,S.settings.patron]=o;return h;},holidays,ruleDate,easterO,RULES:()=>RULES,WS:()=>WS};
applyTheme(getTheme());
applyCountry();
(async()=>{try{await loadLang(LANG);if(LANG!=="it"&&!I18N[LANG])LANG="it";setLoc();relabelPresets();setNames();translateDom();
  setStatus();render();bkRender();}finally{/* la pagina si mostra adesso (anche se qualcosa è andato storto: meglio una pagina a metà che niente) */
    const b=$("boot");if(b)b.remove();$("betaTag").hidden=!BETA;}
  if(!S.settings.setup)obStart();loadTell();})();
/* Il giorno cambia mentre l'app resta aperta (sul telefono resta in memoria anche per giorni): si ridisegna tutto,
   e se si stava guardando il mese (o l'anno) di ieri e intanto è cambiato si passa a quello nuovo. */
let dayShown=todayK();
function dayTick(){const k=todayK();if(k===dayShown)return false;const old=dateOf(dayShown),now=dateOf(k);dayShown=k;
  if(!document.querySelector("dialog[open]")){
    if(view.getFullYear()===old.getFullYear()&&view.getMonth()===old.getMonth())view=new Date(now.getFullYear(),now.getMonth(),1);
    if(yv===old.getFullYear())yv=now.getFullYear();}
  try{if(mode==="yr")renderYear();else render();}catch(e){}return true;}
const clockTick=()=>{if(!dayTick())renderNext(workList());};
setInterval(clockTick,30000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")clockTick();});
window.addEventListener("pageshow",clockTick);window.addEventListener("focus",clockTick);
})();
