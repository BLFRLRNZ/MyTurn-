/* MyTurn – foglio dei turni: da un PDF o da una foto, tutto sul telefono (pannello #im).
   La carica app.js solo quando si tocca "Leggi il foglio dei turni" (schedulePart) e le passa le sue funzioni in K:
   il codice di app.js sta dentro una funzione, quindi qui non c'è niente di globale. I valori che cambiano
   (lingua, formato delle date, mese mostrato, vista) si leggono e si scrivono come K.nome.
   1. testo con la posizione di ogni parola: PDF con pdf.js (una scansione diventa un'immagine);
      foto e scansioni con il riconoscimento del testo di Apple nell'app per iPhone, altrimenti con Tesseract.js (vendor/tesseract).
   2. imParse: "tabella" = una riga con i giorni del mese (1 2 3 …) e sotto una riga per persona;
      "elenco" = righe con una data e un orario o una sigla. Una legenda ("M = 06-14") dà gli orari delle sigle.
   3. si scelgono la persona, il mese e cosa vuol dire ogni sigla; anteprima e importazione annullabile.
   Prove: tests/schedule/gen.py e tests/schedule-import.js. */
window.MyTurnScheduleInit=function(K){
"use strict";
const {$,NATIVE,pad,esc,keyOf,dateOf,toMin,hm,t,tn,df,KIND,kind,kshort,normEntry,S,presetEntry,mark,apply,openDlg,setMode,wgPlugin,bpLib,presetName}=K;
let imData=null,imBuf=null,imBusy=false;
const imNorm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9\u0370-\u03ff\u0400-\u04ff]+/g,"");
const imMDY=()=>/-US$/.test(K.LOC)||S.settings.country==="US";
function imStatus(msg,cls){const e=$("imStatus");e.hidden=!msg;e.className="bpst"+(cls?" "+cls:"");e.innerHTML=msg||"";}
/* PDF: parole con posizione (origine in alto a sinistra); le pagine senza testo diventano immagini */
async function imPdfPages(buf,pw){const L=await bpLib(),task=L.getDocument({data:new Uint8Array(buf),password:pw||undefined,isEvalSupported:false,disableFontFace:true,verbosity:0});let doc;
  try{doc=await task.promise;}catch(e){task.destroy();throw e;}const pages=[];
  try{for(let p=1;p<=Math.min(doc.numPages,6);p++){const pg=await doc.getPage(p),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent(),toks=[];
      tc.items.forEach(i=>{const str=i.str||"";if(!str.trim())return;const h=Math.abs(i.transform[3])||Math.abs(i.height)||8,x=i.transform[4],yb=vp.height-i.transform[5],n=str.length,w=i.width||n*h*.5;
        str.replace(/\S+(?: \S+)*/g,(m,ix)=>{toks.push({s:m,x0:x+w*ix/n,x1:x+w*(ix+m.length)/n,y0:yb-h,y1:yb});return m;});});
      if(toks.length<12){const sc=Math.min(3,2600/Math.max(vp.width,vp.height)),v2=pg.getViewport({scale:sc}),cv=document.createElement("canvas");cv.width=Math.round(v2.width);cv.height=Math.round(v2.height);
        const g=cv.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,cv.width,cv.height);await pg.render({canvasContext:g,viewport:v2}).promise;pages.push({scan:cv});}
      else pages.push({toks});}}
  finally{task.destroy();}return pages;}
/* foto: dritta (EXIF), lato lungo tra 1600 e 2800 punti */
async function imCanvas(file){let src;try{src=await createImageBitmap(file,{imageOrientation:"from-image"});}
  catch(e){src=await new Promise((ok,ko)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{URL.revokeObjectURL(u);ok(im);};im.onerror=()=>{URL.revokeObjectURL(u);ko(e);};im.src=u;});}
  const W=src.width,H=src.height,M=Math.max(W,H),sc=M>2800?2800/M:M<1600?1600/M:1,cv=document.createElement("canvas");cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);
  const g=cv.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,cv.width,cv.height);g.drawImage(src,0,0,cv.width,cv.height);return cv;}
/* foto per Tesseract: bianco e nero con soglia locale (ombre e luce non uniforme) e senza le linee della griglia */
function imPrep(cv){const W=cv.width,H=cv.height,g=cv.getContext("2d"),id=g.getImageData(0,0,W,H),d=id.data,N=W*H,gr=new Float32Array(N),I=new Float64Array((W+1)*(H+1));
  for(let i=0;i<N;i++)gr[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114;
  for(let y=0;y<H;y++){let r=0;for(let x=0;x<W;x++){r+=gr[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+r;}}
  const R=Math.max(8,Math.round(Math.max(W,H)/40)),bk=new Uint8Array(N);
  for(let y=0;y<H;y++){const y0=Math.max(0,y-R),y1=Math.min(H,y+R+1);for(let x=0;x<W;x++){const x0=Math.max(0,x-R),x1=Math.min(W,x+R+1);
    const m=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/((y1-y0)*(x1-x0));bk[y*W+x]=gr[y*W+x]<m*.82&&gr[y*W+x]<200?1:0;}}
  const L=Math.max(36,Math.round(Math.max(W,H)*.02)),rm=new Uint8Array(N);
  /* linee lunghe: righe di tre pixel insieme, così anche una linea un po' storta resta continua */
  for(let y=0;y<H;y++){let st=-1;for(let x=0;x<=W;x++){const on=x<W&&(bk[y*W+x]||y>0&&bk[(y-1)*W+x]||y<H-1&&bk[(y+1)*W+x]);
    if(on&&st<0)st=x;else if(!on&&st>=0){if(x-st>=L)for(let k=st;k<x;k++)rm[y*W+k]=1;st=-1;}}}
  for(let x=0;x<W;x++){let st=-1;for(let y=0;y<=H;y++){const on=y<H&&(bk[y*W+x]||x>0&&bk[y*W+x-1]||x<W-1&&bk[y*W+x+1]);
    if(on&&st<0)st=y;else if(!on&&st>=0){if(y-st>=L*1.4)for(let k=st;k<y;k++)rm[k*W+x]=1;st=-1;}}}
  const o=document.createElement("canvas");o.width=W;o.height=H;const og=o.getContext("2d"),od=og.createImageData(W,H);
  for(let i=0;i<N;i++){const v=bk[i]&&!rm[i]?0:255;od.data[i*4]=od.data[i*4+1]=od.data[i*4+2]=v;od.data[i*4+3]=255;}og.putImageData(od,0,0);return o;}
let imTessP=null;
function imTess(){if(!imTessP)imTessP=new Promise((ok,ko)=>{if(window.Tesseract)return ok(window.Tesseract);const s=document.createElement("script");s.src="vendor/tesseract/tesseract.min.js";
  s.onload=()=>window.Tesseract?ok(window.Tesseract):ko(new Error("tesseract"));s.onerror=()=>{imTessP=null;ko(new Error("tesseract"));};document.head.appendChild(s);});return imTessP;}
async function imTessWorker(onp){const T=await imTess(),base=new URL("vendor/tesseract/",location.href).href,langs=["eng"].concat(K.LANG==="el"?["ell"]:K.LANG==="bg"?["bul"]:[]);
  return T.createWorker(langs,1,{workerPath:base+"worker.min.js",corePath:base+"core/",langPath:base+"lang",gzip:true,logger:m=>{if(onp&&m&&m.status==="recognizing text")onp(m.progress||0);}});}
async function imTessRead(w,cv,psm,minConf){await w.setParameters({tessedit_pageseg_mode:psm,preserve_interword_spaces:"1"});const {data}=await w.recognize(cv,{},{blocks:true}),out=[];
  (data.blocks||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>(l.words||[]).forEach(x=>{const s=(x.text||"").trim();
    if(s&&x.confidence>=minConf&&!/^[|_\-—–=.:;,'"`~°\[\]()]+$/.test(s))out.push({s,x0:x.bbox.x0,y0:x.bbox.y0,x1:x.bbox.x1,y1:x.bbox.y1});}))));return out;}
/* pagina intera: nell'app per iPhone il riconoscimento del testo di Apple; altrimenti Tesseract (che poi rilegge le righe, vedi imRefine) */
async function imOcr(pg,onp){const cv=pg.scan;
  if(NATIVE&&document.documentElement.classList.contains("ios")){const P=wgPlugin();
    if(P&&P.ocr){try{const r=await P.ocr({data:cv.toDataURL("image/jpeg",.9).split(",")[1]});if(r&&Array.isArray(r.words)&&r.words.length)return r.words;}catch(e){}}}
  pg.w=await imTessWorker(onp);pg.prep=imPrep(cv);return imTessRead(pg.w,pg.prep,"6",20);}
/* secondo passaggio, solo con Tesseract: le caselle di ogni persona ritagliate e messe in fila su una striscia pulita, letta come una riga sola.
   Le lettere isolate di una tabella si leggono molto meglio così che nella pagina intera. */
async function imRefine(D,pages,onp){const todo=[];D.rows.forEach(r=>(r.at||[]).forEach(a=>{if(pages[a.pi]&&pages[a.pi].w)todo.push([r,a]);}));let n=0;
  for(const [r,a] of todo){const pg=pages[a.pi],cv=pg.prep,cw=Math.max(12,Math.round(a.sp*.8)),ch=Math.max(12,Math.round(Math.min(a.pitch*.88,a.sp*1.7))),gap=Math.round(cw*.9),pad=Math.round(ch*.35),N=a.cols.length;
    const st=document.createElement("canvas");st.width=N*(cw+gap)+gap;st.height=ch+2*pad;const g=st.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,st.width,st.height);
    a.cols.forEach((c,j)=>{const q=1+a.k*a.k,ix=(c.x-a.yc*a.k)/q,iy=(a.yc+c.x*a.k)/q;g.drawImage(cv,Math.round(ix-cw/2),Math.round(iy-ch/2),cw,ch,gap+j*(cw+gap),pad,cw,ch);});
    const words=await imTessRead(pg.w,st,"7",10),cells={};
    words.forEach(t=>{const j=Math.floor(((t.x0+t.x1)/2-gap/2)/(cw+gap));if(j>=0&&j<N)(cells[j]=cells[j]||[]).push(t.s);});
    a.cols.forEach((c,j)=>{const txt=(cells[j]||[]).join(" ").trim(),ex=r.days.find(x=>x.c===c);if(txt){if(ex)ex.s=txt;else r.days.push({c,s:txt});}});
    r.days.sort((x,y)=>x.c.o-y.c.o);if(onp)onp(++n/todo.length);}}
/* una parola che può essere un giorno: "7", "07/11", "7.11.2026", "2026-11-07" */
function imDayTok(s){let m=s.match(/^(\d{1,2})\.?$/);if(m){const d=+m[1];return d>=1&&d<=31?{d}:null;}
  m=s.match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2}|\d{4}))?\.?$/);if(m){let a=+m[1],b=+m[2];if(imMDY())[a,b]=[b,a];
    if(a>=1&&a<=31&&b>=1&&b<=12)return{d:a,m:b,y:m[3]?(m[3].length===2?2000+ +m[3]:+m[3]):0};return null;}
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(m)return{d:+m[3],m:+m[2],y:+m[1]};return null;}
/* foto storta: pendenza delle righe (mediana tra parole vicine sulla stessa riga) e coordinate raddrizzate */
function imDeskew(toks){const c=toks.map(t=>({x:(t.x0+t.x1)/2,y:(t.y0+t.y1)/2,h:Math.max(1,t.y1-t.y0)})),sl=[];
  c.forEach(a=>{let b=null;c.forEach(o=>{const dx=o.x-a.x,dy=o.y-a.y;if(dx>a.h*.6&&dx<a.h*8&&Math.abs(dy)<a.h*.7&&(!b||dx<b.dx))b={dx,dy};});if(b)sl.push(b.dy/b.dx);});
  const K=a=>{a.k=a.k||0;return a;};if(sl.length<6)return K(toks.slice());sl.sort((a,b)=>a-b);const k=sl[sl.length>>1];if(Math.abs(k)<.003)return K(toks.slice());
  const o=toks.map((t,i)=>{const w=t.x1-t.x0,h=t.y1-t.y0,x=c[i].x+c[i].y*k,y=c[i].y-c[i].x*k;return{s:t.s,x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2};});o.k=k;return o;}
function imLines(toks){const hs=toks.map(t=>t.y1-t.y0).filter(h=>h>0).sort((a,b)=>a-b),mh=hs[hs.length>>1]||10,lines=[];
  toks.slice().sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1)).forEach(t=>{const yc=(t.y0+t.y1)/2;let L=null;
    for(let i=lines.length-1;i>=Math.max(0,lines.length-4);i--)if(Math.abs(lines[i].yc-yc)<mh*.55){L=lines[i];break;}
    if(L){L.t.push(t);L.yc+=(yc-L.yc)/L.t.length;}else lines.push({yc,t:[t]});});
  lines.sort((a,b)=>a.yc-b.yc);lines.forEach(L=>L.t.sort((a,b)=>a.x0-b.x0));return{lines,mh};}
/* riga dei giorni: numeri che crescono di uno da sinistra a destra (con qualche numero letto male) */
function imHeader(L){const c=L.t.map(t=>({v:imDayTok(t.s),x:(t.x0+t.x1)/2})).filter(o=>o.v);if(c.length<5)return null;
  const nxt=(a,b)=>b.d===a.d+1||b.d===1&&a.d>=28;let best=null;
  for(let i=0;i<c.length;i++){const run=[{...c[i],i:0}];
    for(let j=i+1;j<c.length;j++){const p=run[run.length-1],q=c[j],sp=run.length>1?(p.x-run[0].x)/p.i:0;
      if(nxt(p.v,q.v)&&(!sp||Math.abs(q.x-p.x-sp)<sp*.45)){run.push({...q,i:p.i+1});continue;}
      const k=q.v.d-p.v.d;if(sp&&k>=2&&k<=3&&Math.abs(q.x-p.x-k*sp)<sp*.4)run.push({...q,i:p.i+k});}
    const last=run[run.length-1];if(run.length>=5&&run.length>=(last.i+1)*.6&&(!best||run.length>best.length))best=run;}
  if(!best)return null;const cols=[];
  for(let i=0;i<=best[best.length-1].i;i++){const k=best.find(r=>r.i===i);if(k){cols.push({x:k.x,d:k.v.d,m:k.v.m||0,y:k.v.y||0});continue;}
    const a=[...best].reverse().find(r=>r.i<i),b=best.find(r=>r.i>i);cols.push({x:a.x+(b.x-a.x)*(i-a.i)/(b.i-a.i),d:0,m:0,y:0});}
  cols.forEach((c,i)=>{if(!c.d){const p=cols[i-1];c.d=p.d+1;}});
  const sp=cols.length>1?(cols[cols.length-1].x-cols[0].x)/(cols.length-1):0;
  while(sp&&!cols[0].m&&cols[0].d>1&&cols[0].d<=3&&cols[0].x-sp*1.6>0)cols.unshift({x:cols[0].x-sp,d:cols[0].d-1,m:0,y:0});return cols;}
/* legenda: "M = 06:00-14:00", "N: notte 22-6" */
const IM_T="(\\d{1,2})(?:[:.h,](\\d{2}))?",IM_SEP="\\s*(?:[-–—/>~]|\\s(?:a|to|bis|à|até|alle|al|tot|do|till|ka|kuni)\\s)\\s*";
function imRanges(s){const re=new RegExp("(?:^|[^\\d:.])"+IM_T+IM_SEP+IM_T+"(?![\\d:])","gi"),rs=[];let m;
  while((m=re.exec(s))&&rs.length<2){const h1=+m[1],m1=+(m[2]||0),h2=+m[3],m2=+(m[4]||0);if(h1>24||h2>24||m1>59||m2>59)continue;
    let d=((h2*60+m2)-(h1*60+m1))/60;if(d<=0)d+=24;if(d<1||d>16||!m[2]&&!m[4]&&d<3)continue;rs.push({s:pad(h1%24)+":"+pad(m1),d:Math.round(d*100)/100});}
  if(!rs.length){const tt=[...s.matchAll(/(^|[^\d])(\d{1,2})[:.h](\d{2})(?!\d)/g)];
    if(tt.length===2){const a=+tt[0][2]*60+ +tt[0][3],b=+tt[1][2]*60+ +tt[1][3];let d=(b-a)/60;if(d<=0)d+=24;if(+tt[0][2]<=24&&+tt[1][2]<=24&&d>=1&&d<=16)rs.push({s:pad(+tt[0][2]%24)+":"+tt[0][3],d:Math.round(d*100)/100});}}
  return rs;}
function imLegend(lines){const lg={};lines.forEach(L=>{const txt=L.t.map(t=>t.s).join(" ");
  /* senza "=" (nelle foto si perde spesso): "M 07:00-14:00 P 14:00-21:00", almeno due coppie nella riga */
  const R2=/(?:^|\s)([A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ0-9]{0,3})[=:]?\s+(\d{1,2}[:.h]\d{2}\s*[-–—]\s*\d{1,2}[:.h]\d{2})/g,pairs=[...txt.matchAll(R2)];
  if(pairs.length>=2)pairs.forEach(m=>{const rs=imRanges(m[2]);if(rs.length&&!lg[m[1]])lg[m[1]]=rs;});
  txt.replace(/(?:^|\s|[;,(])([A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ0-9]{0,3})\s*[=:]\s*([^=;]{0,40}?\d{1,2}(?:[:.h,]\d{2})?\s*[-–—/]\s*\d{1,2}(?:[:.h,]\d{2})?)/g,(m,c,r)=>{const rs=imRanges(r);if(rs.length&&!lg[c])lg[c]=rs;return m;});});return lg;}
/* nomi dei mesi e dei giorni nella lingua dell'app, in inglese e in italiano */
let imNamesC=null;
function imNames(){if(imNamesC&&imNamesC.l===K.LOC)return imNamesC;const mo={},ml={},wd=[];
  [K.LOC,"en","it"].forEach(l=>{for(let m=0;m<12;m++){const d=new Date(2026,m,15);["long","short"].forEach(f=>{try{const s=imNorm(new Intl.DateTimeFormat(l,{month:f}).format(d));if(s.length>=3){mo[s]=m+1;if(f==="long"&&s.length>=4)ml[s]=m+1;}}catch(e){}});}
    for(let i=0;i<7;i++){const d=new Date(2026,10,2+i);["long","short"].forEach(f=>{try{const s=imNorm(new Intl.DateTimeFormat(l,{weekday:f}).format(d));if(s.length>=2)wd.push(s);}catch(e){}});}});
  return imNamesC={l:K.LOC,mo,ml,wd:[...new Set(wd)]};}
function imMonthIn(txt){const N=imNames();let r=null;
  String(txt).split(/[\s,;()|]+/).some((w,i,a)=>{const n=imNorm(w),y=(a.slice(i+1,i+3).join(" ").match(/\b(20\d\d)\b/)||[])[1];
    if(N.ml[n]||N.mo[n]&&y&&!N.wd.includes(n)){r={m:N.mo[n],y:y?+y:0};return true;}return false;});
  if(!r){const m=String(txt).match(/\b(0?[1-9]|1[0-2])[./-](20\d\d)\b|\b(20\d\d)[./-](0[1-9]|1[0-2])\b/);if(m)r=m[1]?{m:+m[1],y:+m[2]}:{m:+m[4],y:+m[3]};}
  return r;}
/* elenco: una data all'inizio della riga, poi orario o sigla */
function imListRow(txt){const N=imNames();let m,d=null,rest="";
  if((m=txt.match(/(\d{4})-(\d{2})-(\d{2})/)))d={d:+m[3],m:+m[2],y:+m[1]};
  else if((m=txt.match(/(^|[^\d:.])(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?\.?(?![\d:])/))&&m.index<16){let a=+m[2],b=+m[3];if(imMDY())[a,b]=[b,a];
    if(a>=1&&a<=31&&b>=1&&b<=12)d={d:a,m:b,y:m[4]?(m[4].length===2?2000+ +m[4]:+m[4]):0};}
  if(!d){const ws=txt.split(/\s+/);for(let i=0;i<Math.min(ws.length-1,3);i++){const a=imNorm(ws[i]),b=imNorm(ws[i+1]);
      if(/^\d{1,2}$/.test(a)&&N.mo[b]&&!N.wd.includes(b)&&+a>=1&&+a<=31){d={d:+a,m:N.mo[b],y:0};m={index:txt.indexOf(ws[i]),0:ws[i]+" "+ws[i+1]};break;}
      if(N.wd.includes(a)&&/^\d{1,2}$/.test(b)&&+b>=1&&+b<=31){d={d:+b,m:0,y:0};m={index:txt.indexOf(ws[i]),0:ws[i]+" "+ws[i+1]};break;}
      if(N.mo[a]&&/^\d{1,2}$/.test(b)&&+b>=1&&+b<=31){d={d:+b,m:N.mo[a],y:0};m={index:txt.indexOf(ws[i]),0:ws[i]+" "+ws[i+1]};break;}}}
  if(!d)return null;rest=(txt.slice(0,m.index)+" "+txt.slice(m.index+m[0].length)).trim();
  const w0=rest.split(/\s+/);if(w0.length&&N.wd.includes(imNorm(w0[0])))rest=w0.slice(1).join(" ");
  return rest?{...d,s:rest}:null;}
function imParse(pages){const people={},order=[],list=[],allLines=[];let ord=0;
  const isLegend=txt=>/(^|\s)[A-ZÀ-Þ][A-ZÀ-Þ0-9]{0,3}\s*[=:]\s*\S/.test(txt)&&(imRanges(txt).length>0||/[=]/.test(txt));
  pages.forEach((pg,pi)=>{const dk=imDeskew(pg.toks),{lines,mh}=imLines(dk);allLines.push(...lines);let seg=null;const segs=[];
    lines.forEach(L=>{const h=imHeader(L);if(h){h.forEach(c=>{c.o=++ord;});seg={cols:h,sp:h.length>1?(h[h.length-1].x-h[0].x)/(h.length-1):40,ent:[]};segs.push(seg);return;}
      if(!seg)return;const txt=L.t.map(t=>t.s).join(" ");if(isLegend(txt))return;
      const {cols,sp}=seg,left=cols[0].x-sp*.6,lab=[],cells={};
      L.t.forEach(t=>{const xc=(t.x0+t.x1)/2;if(xc<left){lab.push(t.s);return;}let bi=-1,bd=1e9;cols.forEach((c,j)=>{const d=Math.abs(c.x-xc);if(d<bd){bd=d;bi=j;}});
        if(bd<sp*.62)(cells[bi]=cells[bi]||[]).push(t.s);});
      const label=lab.join(" ").replace(/\s+/g," ").trim(),named=label&&/[A-Za-zÀ-ɏͰ-Ͽ\u0400-\u04ff]{2}/.test(label);
      if(named||Object.keys(cells).length)seg.ent.push({yc:L.yc,label:named?label:"",cells});});
    /* le righe senza nome (orari su due righe, sigle sotto il nome) vanno alla persona più vicina, sopra o sotto */
    segs.forEach(sg=>{const named=sg.ent.filter(e=>e.label);if(!named.length)return;
      const gaps=named.slice(1).map((e,i)=>e.yc-named[i].yc).sort((a,b)=>a-b),pitch=gaps.length?gaps[gaps.length>>1]:mh*3,lim=Math.max(mh*1.6,pitch*.62);
      named.forEach(e=>{e.parts=[e];});
      sg.ent.filter(e=>!e.label).forEach(e=>{let b=null,bd=1e9;named.forEach(n=>{const d=Math.abs(n.yc-e.yc);if(d<bd){bd=d;b=n;}});if(b&&bd<=lim)b.parts.push(e);});
      named.forEach(n=>{const k=imNorm(n.label);if(!people[k]){people[k]={label:n.label,days:[],at:[]};order.push(k);}const P=people[k];
        P.at.push({pi,yc:n.parts.reduce((a,e)=>a+e.yc,0)/n.parts.length,cols:sg.cols,sp:sg.sp,pitch,k:dk.k});
        n.parts.sort((a,b)=>a.yc-b.yc).forEach(e=>Object.keys(e.cells).forEach(j=>{const c=sg.cols[j],txt=e.cells[j].join(" "),ex=P.days.find(x=>x.c===c);if(ex)ex.s+=" "+txt;else P.days.push({c,s:txt});}));});});
    if(!segs.length)lines.forEach(L=>{const r=imListRow(L.t.map(t=>t.s).join(" "));if(r)list.push(r);});});
  const txt=allLines.map(L=>L.t.map(t=>t.s).join(" ")).join("\n"),month=imMonthIn(txt),legend=imLegend(allLines);
  const rows=order.map(k=>people[k]).filter(p=>p.days.length>=3);rows.forEach(r=>r.days.sort((a,b)=>a.c.o-b.c.o));
  if(rows.length)return{mode:"table",rows,month,legend};
  if(list.length>=3)return{mode:"list",rows:[{label:"",days:list.map(x=>({c:{d:x.d,m:x.m,y:x.y},s:x.s}))}],month,legend};
  return null;}
/* cosa c'è in una cella: orari ("06-14", "06:00 14:00", due fasce) oppure una sigla */
function imCell(s){s=String(s||"").replace(/[|]/g," ").replace(/\s+/g," ").trim();if(!s)return null;const rs=imRanges(s);
  if(rs.length)return{r:rs};const code=s.toUpperCase().replace(/[.\s]+$/,"").slice(0,12);return code?{code}:null;}
/* la sigla scelta → giorno del calendario */
function imTargets(){const P=S.settings.presets,o=[];P.forEach((p,i)=>{if(p.j!==2)o.push(["p"+i,p.n+" "+p.t]);});
  o.push(["r",kind("r")],["f",kind("f")],["p",kind("p")],["m",kind("m")],["x",t("Lascia com'è")]);return o;}
function imGuess(code,legend){const m=(S.settings.imp.map||{})[code];if(m&&(m==="t"&&legend[code]||imTargets().some(o=>o[0]===m)))return m;
  if(legend[code])return"t";const c=imNorm(code);if(!c)return"x";const P=S.settings.presets;
  for(let i=0;i<P.length;i++){if(P[i].j===2)continue;const n=imNorm(P[i].n);if(n===c||c.length>=2&&n.startsWith(c)||c.length===1&&n[0]===c)return"p"+i;}
  for(const k of["r","f","m","p"]){const names=[kind(k),KIND[k],kshort(k)].map(imNorm);if(names.some(n=>n===c||c.length>=2&&n.startsWith(c)))return k;}
  if(/^(off|ff|fr|lib|riposo|rest|frei|libre|rp|rip)$/.test(c))return"r";
  for(const k of["r","f","m"]){if(c.length===1&&imNorm(kind(k))[0]===c)return k;}return"x";}
function imEntry(cell,map,legend){if(!cell)return null;let rs=cell.r;
  if(!rs){const tg=map[cell.code]||"x";if(tg==="x")return null;if(tg==="t")rs=legend[cell.code];
    else if(tg[0]==="p"&&tg.length>1){const p=S.settings.presets[+tg.slice(1)];return p?presetEntry(p):null;}else return{k:tg,n:""};}
  if(!rs||!rs.length)return null;const e={k:"w",s:rs[0].s,d:rs[0].d,ot:0,n:""};if(rs[1]){e.s2=rs[1].s;e.d2=rs[1].d;}return normEntry(e);}
/* le date: colonne o righe con giorno (e a volte mese), il mese scelto per il resto; dopo il 31 si passa al mese dopo */
function imDates(row,ym){let [y,m]=ym.split("-").map(Number),prev=0;const out=[];
  row.days.forEach(x=>{const c=x.c;let mm=m,yy=y;
    if(c.m){mm=c.m;yy=c.y||(Math.abs(c.m-m)>6?(c.m<m?y+1:y-1):y);}else{if(prev&&c.d<prev-20){m++;if(m>12){m=1;y++;}}mm=m;yy=y;prev=c.d;}
    const dt=new Date(yy,mm-1,c.d);if(dt.getMonth()===mm-1)out.push({k:keyOf(dt),s:x.s});});
  const seen={};return out.filter(o=>seen[o.k]?false:(seen[o.k]=1));}
function imMonths(){const o=[],t0=new Date();for(let i=-6;i<=12;i++){const d=new Date(t0.getFullYear(),t0.getMonth()+i,1);o.push([d.getFullYear()+"-"+pad(d.getMonth()+1),df(d,{month:"long",year:"numeric"})]);}return o;}
const imRowSel=()=>imData&&$("imWho").value!==""?imData.rows[+$("imWho").value]:null;
function imPlan(){if(!imData)return[];const row=imRowSel();if(!row)return[];const map={};
  $("imCodes").querySelectorAll("select").forEach(s=>{map[s.dataset.code]=s.value;});
  return imDates(row,$("imMon").value).map(o=>({k:o.k,cell:imCell(o.s),src:o.s})).map(o=>({...o,e:imEntry(o.cell,map,imData.legend)})).filter(o=>o.e);}
function imCodesRender(){const row=imRowSel();if(!row){$("imCodes").innerHTML="";$("imCodesF").hidden=true;return;}
  const cnt={};row.days.forEach(x=>{const c=imCell(x.s);if(c&&c.code)cnt[c.code]=(cnt[c.code]||0)+1;});
  const codes=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]).slice(0,16),T=imTargets();$("imCodesF").hidden=!codes.length;
  $("imCodes").innerHTML=codes.map(c=>{const lg=imData.legend[c],g=imGuess(c,imData.legend),opts=(lg?[["t",lg.map(r=>r.s+"–"+hm(new Date(2000,0,1,0,toMin(r.s)+r.d*60))).join(", ")]]:[]).concat(T);
    return'<div class="imrow"><span class="imc"><b>'+esc(c)+"</b><small>"+esc(tn(cnt[c],"{n} giorno","{n} giorni"))+'</small></span><select data-code="'+esc(c)+'" aria-label="'+esc(c)+'">'+
      opts.map(o=>'<option value="'+o[0]+'"'+(o[0]===g?" selected":"")+">"+esc(o[1])+"</option>").join("")+"</select></div>";}).join("");}
function imPreview(){const plan=imPlan(),over=$("imOver").checked,go=plan.filter(o=>over||!S.days[o.k]);
  $("imPrev").innerHTML=plan.length?plan.map(o=>{const d=dateOf(o.k),e=o.e,skip=!over&&S.days[o.k];
    const pn=presetName(e),what=e.k==="w"?esc(pn===t("Turno")&&o.cell&&o.cell.code?o.cell.code:pn)+" "+e.s+"–"+hm(new Date(2000,0,1,0,toMin(e.s)+(e.d||S.settings.wd)*60))+(e.s2?" · "+e.s2:""):esc(kind(e.k));
    return'<div'+(skip?' class="skip"':"")+'><span class="d">'+esc(df(d,{weekday:"short",day:"numeric",month:"short"}))+"</span><span>"+what+"</span></div>";}).join(""):'<p class="help">'+esc(t("Nessun turno da importare con queste scelte."))+"</p>";
  $("imGo").disabled=!go.length;$("imGo").textContent=go.length?tn(go.length,"Importa {n} giorno","Importa {n} giorni"):t("Importa");}
function imShow(){const D=imData;$("imBox").hidden=!D;if(!D){$("imGo").disabled=true;return;}
  const w=S.settings.imp.who,wk=imNorm(w);let sel=D.rows.length===1?0:-1;
  if(wk)D.rows.forEach((r,i)=>{const k=imNorm(r.label);if(sel<0&&k&&(k===wk||k.includes(wk)||wk.includes(k)))sel=i;});
  $("imWhoF").hidden=D.mode!=="table";
  $("imWho").innerHTML=(sel<0?'<option value="" selected disabled>'+esc(t("Scegli…"))+"</option>":"")+D.rows.map((r,i)=>'<option value="'+i+'"'+(i===sel?" selected":"")+">"+esc(r.label)+"</option>").join("");
  const needM=D.rows.some(r=>r.days.some(x=>!x.c.m)),ms=imMonths(),guess=D.month?(D.month.y||new Date().getFullYear())+"-"+pad(D.month.m):K.view.getFullYear()+"-"+pad(K.view.getMonth()+1);
  if(!ms.some(o=>o[0]===guess))ms.push([guess,df(new Date(+guess.slice(0,4),+guess.slice(5)-1,1),{month:"long",year:"numeric"})]);
  $("imMonF").hidden=!needM;$("imMon").innerHTML=ms.map(o=>'<option value="'+o[0]+'"'+(o[0]===guess?" selected":"")+">"+esc(o[1])+"</option>").join("");
  imCodesRender();imPreview();}
async function imRead(pw){if(!imBuf||imBusy)return;imBusy=true;imData=null;imShow();$("imPwBox").hidden=true;
  try{let pages=[];const f=imBuf;
    if(f.pdf){imStatus(esc(t("Leggo il PDF…")));try{pages=await imPdfPages(f.buf,pw);}
      catch(e){if(e&&e.name==="PasswordException"){$("imPwBox").hidden=false;imStatus(esc(pw?t("Password sbagliata. Riprova."):t("Il PDF è protetto da una password.")),"err");return;}throw e;}}
    else pages=[{scan:await imCanvas(f.file)}];
    try{for(const pg of pages)if(pg.scan){imStatus(esc(t("Leggo la foto…")));pg.toks=await imOcr(pg,p=>imStatus(esc(t("Leggo la foto…"))+" "+Math.round(p*50)+"%"));}
      imData=imParse(pages);
      if(imData&&imData.mode==="table"&&pages.some(pg=>pg.w))await imRefine(imData,pages,p=>imStatus(esc(t("Leggo la foto…"))+" "+Math.round(50+p*50)+"%"));}
    finally{for(const pg of pages){if(pg.w)try{await pg.w.terminate();}catch(e){}delete pg.w;delete pg.prep;delete pg.scan;}}
    if(!imData){imStatus(esc(t("Non ho trovato turni in questo file. Con una foto: più vicina, dritta e ben illuminata. Se puoi, usa il PDF.")),"err");imShow();return;}
    imStatus(imData.mode==="table"?esc(tn(imData.rows.length,"Ho trovato {n} persona: scegli la tua riga.","Ho trovato {n} persone: scegli la tua riga.")):esc(tn(imData.rows[0].days.length,"Ho trovato {n} giorno.","Ho trovato {n} giorni.")),"ok");imShow();}
  catch(e){console.warn(e);imStatus(esc(t("Non riesco a leggere questo file. Prova con un PDF o con un'altra foto.")),"err");}
  finally{imBusy=false;}}
async function imPick(ev){const f=ev.target.files&&ev.target.files[0];ev.target.value="";if(!f)return;
  if(f.size>25e6){imStatus(esc(t("Il file è troppo grande.")),"err");return;}
  const pdf=/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name);imBuf=pdf?{pdf:1,buf:await f.arrayBuffer()}:{file:f};imRead();}
$("imFile").addEventListener("change",imPick);$("imCam").addEventListener("change",imPick);
$("imPwGo").onclick=()=>{const p=$("imPw").value;if(p)imRead(p);};
$("imPw").addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();$("imPwGo").click();}});
$("imWho").addEventListener("change",()=>{imCodesRender();imPreview();});
$("imMon").addEventListener("change",imPreview);$("imOver").addEventListener("change",imPreview);
$("imCodes").addEventListener("change",imPreview);
function imOpen(){imData=null;imBuf=null;imStatus("");$("imPwBox").hidden=true;$("imPw").value="";imShow();openDlg($("im"));}
$("imCancel").onclick=()=>$("im").close();
$("imGo").onclick=()=>{const plan=imPlan(),over=$("imOver").checked,go=plan.filter(o=>over||!S.days[o.k]);if(!go.length)return;
  const row=imRowSel(),map={...(S.settings.imp.map||{})};$("imCodes").querySelectorAll("select").forEach(s=>{map[s.dataset.code]=s.value;});
  S.settings.imp={who:imData.mode==="table"&&row?row.label.slice(0,60):S.settings.imp.who,map:Object.fromEntries(Object.entries(map).slice(-40))};mark("settings","s");
  const changes=go.map(o=>{const old=S.days[o.k],e={...o.e};if(old&&old.n)e.n=old.n;if(old&&old.l&&e.k==="w")e.l=old.l;return[o.k,normEntry(e)];});
  $("im").close();const f=dateOf(changes[0][0]);K.view=new Date(f.getFullYear(),f.getMonth(),1);if(K.mode!=="cal")setMode("cal");
  apply(changes,tn(changes.length,"Importato {n} giorno dal foglio dei turni.","Importati {n} giorni dal foglio dei turni."));};
return {imOpen,imPdfPages,imCanvas,imPrep,imOcr,imRefine,imDeskew,imLines,imHeader,imParse,imCell,imPlan};
};
