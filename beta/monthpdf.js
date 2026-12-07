/* MyTurn – PDF del mese: una pagina A4 orizzontale scritta a mano, senza librerie (monthPdf, loadPdfFonts).
   La carica app.js solo quando si apre "PDF del mese" (pdfPart) e le passa le sue funzioni in K: il codice di app.js
   sta dentro una funzione, quindi qui non c'è niente di globale. I valori che cambiano con la lingua
   (formato delle date, nomi dei mesi e dei giorni) si leggono come K.nome. */
window.MyTurnMonthpdfInit=function(K){
"use strict";
const {keyOf,addDays,monday,weekOrder,hm,APP,t,tn,df,kind,hrs,dU,LOGO_PDF,S,info,J2on,j2Name,j2Entry,ocTxt,lblMap,labelsOf,tint,holiday,workList,signed,restFlags,monthData}=K;
const PW=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]]; // Helvetica and Helvetica-Bold advance widths, WinAnsi codes 32–255
const WIN={"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"˜":152,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159};
/* lettere fuori dalla codifica del PDF: per ora senza accento o traslitterate (greco, cirillico) */
const PDFX=Object.assign({"ł":"l","Ł":"L","đ":"d","Đ":"D","ı":"i","ș":"s","Ș":"S","ț":"t","Ț":"T","ő":"ö","Ő":"Ö","ű":"ü","Ű":"Ü"},{"α":"a","Α":"A","β":"v","Β":"V","γ":"g","Γ":"G","δ":"d","Δ":"D","ε":"e","Ε":"E","ζ":"z","Ζ":"Z","η":"i","Η":"I","θ":"th","Θ":"Th","ι":"i","Ι":"I","κ":"k","Κ":"K","λ":"l","Λ":"L","μ":"m","Μ":"M","ν":"n","Ν":"N","ξ":"x","Ξ":"X","ο":"o","Ο":"O","π":"p","Π":"P","ρ":"r","Ρ":"R","σ":"s","Σ":"S","ς":"s","τ":"t","Τ":"T","υ":"y","Υ":"Y","φ":"f","Φ":"F","χ":"ch","Χ":"Ch","ψ":"ps","Ψ":"Ps","ω":"o","Ω":"O","ά":"a","Ά":"A","έ":"e","Έ":"E","ή":"i","Ή":"I","ί":"i","Ί":"I","ό":"o","Ό":"O","ύ":"y","Ύ":"Y","ώ":"o","Ώ":"O","ϊ":"i","Ϊ":"I","ϋ":"y","Ϋ":"Y","ΐ":"i","ΰ":"y","а":"a","А":"A","б":"b","Б":"B","в":"v","В":"V","г":"g","Г":"G","д":"d","Д":"D","е":"e","Е":"E","ж":"zh","Ж":"Zh","з":"z","З":"Z","и":"i","И":"I","й":"y","Й":"Y","к":"k","К":"K","л":"l","Л":"L","м":"m","М":"M","н":"n","Н":"N","о":"o","О":"O","п":"p","П":"P","р":"r","Р":"R","с":"s","С":"S","т":"t","Т":"T","у":"u","У":"U","ф":"f","Ф":"F","х":"h","Х":"H","ц":"ts","Ц":"Ts","ч":"ch","Ч":"Ch","ш":"sh","Ш":"Sh","щ":"sht","Щ":"Sht","ъ":"a","Ъ":"A","ь":"y","Ь":"Y","ю":"yu","Ю":"Yu","я":"ya","Я":"Ya"});
function pdfStr(s){let o="";for(let ch of String(s)){let c=ch.codePointAt(0),b=WIN[ch]||((c>=32&&c<127)||(c>=160&&c<256)?c:0);
  if(!b){const x=PDFX[ch];if(x){o+=x;continue;}ch=ch.normalize("NFD")[0];c=ch.codePointAt(0);b=WIN[ch]||((c>=32&&c<127)||(c>=160&&c<256)?c:0);}if(b)o+=String.fromCharCode(b);}return o;}
function pdfW(b,f,size){let w=0;for(let i=0;i<b.length;i++)w+=PW[f][b.charCodeAt(i)-32]||0;return w*size/1000;}
function pdfFit(b,f,size,max){if(pdfW(b,f,size)<=max)return b;while(b.length&&pdfW(b+"\x85",f,size)>max)b=b.slice(0,-1);return b.replace(/\s+$/,"")+"\x85";}
/* font completo per il PDF (latino con tutti gli accenti, greco, cirillico): si carica quando apri il PDF del mese */
let PDFF=null,pdffP=null;
function ttfParse(buf){const v=new DataView(buf),T={};for(let i=0,n=v.getUint16(4);i<n;i++){const o=12+i*16;T[String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3))]=v.getUint32(o+8);}
  const upm=v.getUint16(T.head+18),sc=x=>Math.round(x*1000/upm),nG=v.getUint16(T.maxp+4),nH=v.getUint16(T.hhea+34),w=new Array(nG);
  for(let g=0;g<nG;g++)w[g]=sc(v.getUint16(T.hmtx+4*Math.min(g,nH-1)));
  const u2g=new Map();let sub=0;for(let i=0,n=v.getUint16(T.cmap+2);i<n;i++){const o=T.cmap+4+i*8,pl=v.getUint16(o),en=v.getUint16(o+2),of=T.cmap+v.getUint32(o+4);if(v.getUint16(of)===4&&(pl===3&&en===1||pl===0))sub=of;}
  if(sub){const sx2=v.getUint16(sub+6),E=sub+14,S0=E+sx2+2,D0=S0+sx2,R0=D0+sx2;
    for(let i=0;i<sx2/2;i++){const e=v.getUint16(E+2*i),st=v.getUint16(S0+2*i),d=v.getInt16(D0+2*i),ro=v.getUint16(R0+2*i);
      for(let c=st;c<=e&&c!==0xFFFF;c++){let g=ro?v.getUint16(R0+2*i+ro+2*(c-st)):c;if(ro&&!g)continue;g=(g+d)&0xFFFF;if(g)u2g.set(c,g);}}}
  const os2=T["OS/2"];return{u2g,w,bbox:[38,40,42,44].map(k=>sc(v.getInt16(T.head+k-2))),asc:sc(v.getInt16(T.hhea+4)),desc:sc(v.getInt16(T.hhea+6)),
    cap:os2&&v.getUint16(os2)>=2?sc(v.getInt16(os2+88)):700,bytes:new Uint8Array(buf)};}
async function deflate(u){if(typeof CompressionStream!=="function")return null;try{const s=new Blob([u]).stream().pipeThrough(new CompressionStream("deflate"));return new Uint8Array(await new Response(s).arrayBuffer());}catch(e){return null;}}
function loadPdfFonts(){if(PDFF)return Promise.resolve(PDFF);if(pdffP)return pdffP;
  pdffP=Promise.all(["Regular","Bold"].map(async n=>{const r=await fetch("fonts/pdf-"+n+".ttf");if(!r.ok)throw 0;const F=ttfParse(await r.arrayBuffer());F.name="MyTurnSansPDF-"+n;F.z=await deflate(F.bytes);return F;}))
    .then(a=>PDFF=a).catch(()=>{pdffP=null;return null;});return pdffP;}
const latin1=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return s;};
const utf16hex=s=>{let h="";for(let i=0;i<s.length;i++)h+=s.charCodeAt(i).toString(16).padStart(4,"0");return h;};
function monthPdf(y,m,job){
  if(job===2){const d0=S.days,o0=S.oc,j={};for(const k in S.j2)j[k]=j2Entry(k);S.days=j;S.oc={};try{return monthPdf(y,m,-2);}finally{S.days=d0;S.oc=o0;}}
  const J2=job===-2,OCC="#9b34c4";
  const FN=PDFF;if(FN)FN.forEach(F=>F.used=new Map());
  /* testo come glifi del font completo; un segno che manca prova senza accento, altrimenti si salta (es. emoji) */
  const enc=(s,F)=>{const g=[];for(const ch of String(s)){let id=F.u2g.get(ch.codePointAt(0)),u=ch;
      if(id==null){u=ch.normalize("NFD")[0];id=F.u2g.get(u.codePointAt(0));}if(id==null)continue;g.push(id);if(!F.used.has(id))F.used.set(id,u);}return g;},
    gw=(g,F,size)=>g.reduce((a,id)=>a+(F.w[id]||0),0)*size/1000;
  const W=842,H=595,M=34,c=[];
  const INK="#0d0f14",MUTED="#676e80",LINE="#d6dae3",FAINT="#b3b9c6",HOL="#cf3a2f",WARN="#c96a00",SOFT="#f1f2f6";
  const TINT={m:["#ffe8ad","#553800"],p:["#ffd2c0","#6b2407"],n:["#d9dbff","#24256e"],f:["#cbf1d8","#0c4927"],x:["#e4e7ee","#4a5267"],j:["#c9efec","#0b4f4b"]};
  const DOT={m:"#f2a900",p:"#ff6b3d",n:"#6a6ff5",f:"#22b062",x:"#9aa1b2"};
  const n=v=>String(+v.toFixed(2));
  const rgb=h=>[1,3,5].map(i=>n(parseInt(h.substr(i,2),16)/255)).join(" ");
  const box=(x,yt,w,h,r,fill,stroke)=>{const yb=H-yt-h,k=r*0.5523,P=a=>a.map(n).join(" ");
    c.push((fill?rgb(fill)+" rg ":"")+(stroke?rgb(stroke)+" RG 0.6 w ":"")+P([x+r,yb])+" m "+P([x+w-r,yb])+" l "+P([x+w-r+k,yb,x+w,yb+r-k,x+w,yb+r])+" c "+P([x+w,yb+h-r])+" l "+P([x+w,yb+h-r+k,x+w-r+k,yb+h,x+w-r,yb+h])+" c "+P([x+r,yb+h])+" l "+P([x+r-k,yb+h,x,yb+h-r+k,x,yb+h-r])+" c "+P([x,yb+r])+" l "+P([x,yb+r-k,x+r-k,yb,x+r,yb])+" c h "+(fill&&stroke?"B":fill?"f":"S"));};
  const text=(x,yb,str,f,size,col,align,max)=>{let w,op;
    if(FN){const F=FN[f];let g=enc(str,F);if(max&&gw(g,F,size)>max){const el=enc("…",F);while(g.length&&gw(g.concat(el),F,size)>max)g.pop();while(g.length&&F.used.get(g[g.length-1])===" ")g.pop();g=g.concat(el);}
      w=gw(g,F,size);op="<"+g.map(id=>id.toString(16).padStart(4,"0")).join("")+"> Tj";}
    else{let b=pdfStr(str);if(max)b=pdfFit(b,f,size,max);w=pdfW(b,f,size);op="("+b.replace(/[\\()]/g,"\\$&")+") Tj";}
    if(align==="r")x-=w;else if(align==="c")x-=w/2;
    c.push("BT /F"+(f+1)+" "+size+" Tf "+rgb(col)+" rg "+n(x)+" "+n(H-yb)+" Td "+op+" ET");return w;};
  const LMP=lblMap(),list=workList(),flags=J2?{}:restFlags(list),D=monthData(y,m,list,flags),name=K.MONTHS[m][0].toUpperCase()+K.MONTHS[m].slice(1);
  // header
  box(M,24.5,16,16,3.7,"#14161e");c.push("q "+n(16/512)+" 0 0 "+n(-16/512)+" "+M+" "+n(H-24.5)+" cm "+LOGO_PDF+" Q");
  const aw=text(M+22,36.5,APP,1,11,INK);if(J2on())text(M+28+aw,36.5,J2?j2Name():t("Lavoro principale"),0,11,MUTED,"l",300);
  const tw=text(M,70,name,1,27,INK);text(M+tw+8,70,String(y),0,27,MUTED);
  text(W-M,36.5,t("Totale del mese").toLocaleUpperCase(K.LOC),0,7.5,MUTED,"r");
  const lw=text(W-M,70,tn(D.n,"ore in {n} turno","ore in {n} turni"),0,11,MUTED,"r");text(W-M-lw-6,70,hrs(D.tot),1,27,INK,"r");
  // bottom band: warnings, tiles, footer
  if(J2)D.warns=[];
  const warns=D.warns.length>3?D.warns.slice(0,2).concat([t("E altri {n} avvisi: li trovi nell'app.",{n:D.warns.length-2})]):D.warns;
  const tilesY=544-(warns.length?warns.length*11+6:0)-40,gridTop=99,gridBottom=tilesY-10;
  // calendar
  const first=monday(new Date(y,m,1)),last=new Date(y,m+1,0),rows=Math.round((monday(last)-first)/604800000)+1,gap=4;
  const cw=(W-2*M-6*gap)/7,ch=(gridBottom-gridTop-(rows-1)*gap)/rows;
  weekOrder().forEach((d,i)=>text(M+i*(cw+gap)+7,91,K.D3[d].toLocaleUpperCase(K.LOC),0,7,MUTED));
  for(let i=0;i<rows*7;i++){const d=addDays(first,i),k=keyOf(d),e=S.days[k],x=M+(i%7)*(cw+gap),yt=gridTop+Math.floor(i/7)*(ch+gap);
    if(d.getMonth()!==m){text(x+7,yt+14,String(d.getDate()),0,9,FAINT);continue;}
    const hol=holiday(k),tt=e?(J2?"j":tint(e)):null,fg=tt?TINT[tt][1]:INK;
    if(tt)box(x,yt,cw,ch,7,TINT[tt][0]);else box(x+.3,yt+.3,cw-.6,ch-.6,7,null,LINE);
    const nw=text(x+7,yt+14,String(d.getDate()),1,9.5,hol||d.getDay()===0?HOL:fg);
    if(flags[k]){box(x+11+nw,yt+6.2,9,9,4.5,WARN);text(x+15.5+nw,yt+13.6,"!",1,7.5,"#ffffff","c");}
    if(hol)text(x+cw-7,yt+13.5,hol,0,6.5,HOL,"r",cw-(flags[k]?46:34)-nw);
    const extra=e?[labelsOf(e,LMP).join(", "),(e.n||"").replace(/\s+/g," ")].filter(Boolean).join(" · "):"",oc=S.oc[k],lim=yt+ch-(oc?12:2);
    if(oc){box(x+5,yt+ch-13,cw-10,10,5,"#f3e3fa");text(x+10,yt+ch-5.6,t("Reperibilità")+" "+ocTxt(k)+(oc.x?" · +"+hrs(oc.x)+" h":""),1,6.5,OCC,"l",cw-20);}
    if(e&&e.k==="w"){const I=info(k,e);let ly=yt+(I.split?29.5:32);
      if(I.split)I.segs.forEach(g=>{text(x+7,ly,hm(g.start)+"–"+hm(g.end),1,10.5,fg);ly+=11;});
      else{const w1=text(x+7,ly,e.s+"–"+hm(I.end),1,12.5,fg);if(I.plus)text(x+9+w1,ly,"+1",0,7,fg);ly+=11.5;}
      text(x+7,ly,t("{h} ore",{h:hrs(I.dur)})+(e.ot?" ("+(e.ot>0?"+":"-")+hrs(Math.abs(e.ot))+" h)":""),0,8,fg);ly+=10;
      if(extra&&ly<lim)text(x+7,ly,extra,0,7,fg,"l",cw-14);}
    else if(e){text(x+7,yt+31,kind(e.k)+(e.k==="p"&&e.h?" "+hrs(e.h)+" h":""),1,11,fg);if(extra&&yt+43<lim)text(x+7,yt+43,extra,0,7,fg,"l",cw-14);}
  }
  // tiles
  const tiles=J2?[[D.n,t("Turni")],[hrs(D.night)+" h",t("Ore notturne")],[D.sat,t("Sabati lavorati")],[D.fest,t("Dom. e festivi")]]
    :[[D.n,t("Turni")],[hrs(D.ot)+" h",t("Ore extra")],[hrs(D.night)+" h",t("Ore notturne")],[D.sat,t("Sabati lavorati")],[D.fest,t("Dom. e festivi")],[dU(D.cnt.f),t("Ferie")],[hrs(D.permH)+" h",t("Permessi")],[dU(D.cnt.m),t("Malattia")]].concat(D.ocN?[[D.ocN+(D.ocX?" · "+hrs(D.ocX)+" h":""),t("Reperibilità")]]:[],[[D.bank===null?"–":signed(D.bank).replace("−","-")+" h",t("Banca ore")]]);
  const tg=6,tWd=(W-2*M-(tiles.length-1)*tg)/tiles.length;
  tiles.forEach((t,i)=>{const x=M+i*(tWd+tg);box(x,tilesY,tWd,40,7,SOFT);text(x+8,tilesY+18,String(t[0]),1,12.5,INK,"l",tWd-14);text(x+8,tilesY+31,t[1],0,7,MUTED,"l",tWd-14);});
  warns.forEach((t,i)=>{const yb=tilesY+54+i*11;box(M,yb-7.2,8.4,8.4,4.2,WARN);text(M+4.2,yb-.4,"!",1,7,"#ffffff","c");text(M+13,yb,t,0,8,INK,"l",W-2*M-13);});
  // footer: settings and legend
  const td=new Date();
  if(J2)text(M,560,t("Creato con {app} il {d}.",{app:APP,d:df(td,{day:"2-digit",month:"2-digit",year:"numeric"})}),0,7.5,MUTED);
  else text(M,560,t("Turno base {w} ore, sabato {s} ore. Creato con {app} il {d}.",{w:hrs(S.settings.wd),s:hrs(S.settings.sat),app:APP,d:df(td,{day:"2-digit",month:"2-digit",year:"numeric"})}),0,7.5,MUTED);
  let lx=W-M;if(!J2)[["x",t("Riposo e assenze")],["f",t("Ferie")],["n",t("Notte")],["p",t("Pomeriggio")],["m",t("Mattina")]].forEach(l=>{lx-=text(lx,560,l[1],0,7.5,MUTED,"r");box(lx-9,554.2,6,6,3,DOT[l[0]]);lx-=20;});
  // file
  const content=c.join("\n"),objs=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    "<< /Length "+content.length+" >>\nstream\n"+content+"\nendstream",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    "<< /Title <FEFF"+utf16hex(APP+" - "+K.MONTHS[m]+" "+y)+"> /Creator ("+APP+") >>"];
  /* font incorporato: Type0 + CIDFontType2 (codici = glifi), con la mappa per copiare e cercare il testo */
  if(FN)FN.forEach((F,i)=>{const b=objs.length+1,ids=[...F.used.keys()].sort((a,z)=>a-z);
    objs[4+i]="<< /Type /Font /Subtype /Type0 /BaseFont /"+F.name+" /Encoding /Identity-H /DescendantFonts ["+b+" 0 R] /ToUnicode "+(b+3)+" 0 R >>";
    objs.push("<< /Type /Font /Subtype /CIDFontType2 /BaseFont /"+F.name+" /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor "+(b+1)+" 0 R /CIDToGIDMap /Identity /DW 1000 /W ["+ids.map(id=>id+" ["+F.w[id]+"]").join(" ")+"] >>");
    objs.push("<< /Type /FontDescriptor /FontName /"+F.name+" /Flags 32 /FontBBox ["+F.bbox.join(" ")+"] /ItalicAngle 0 /Ascent "+F.asc+" /Descent "+F.desc+" /CapHeight "+F.cap+" /StemV "+(i?140:80)+" /FontFile2 "+(b+2)+" 0 R >>");
    const ff=F.z||F.bytes;objs.push("<< /Length "+ff.length+" /Length1 "+F.bytes.length+(F.z?" /Filter /FlateDecode":"")+" >>\nstream\n"+latin1(ff)+"\nendstream");
    let cm="/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def\n1 begincodespacerange <0000> <FFFF> endcodespacerange\n";
    for(let k=0;k<ids.length;k+=100){const part=ids.slice(k,k+100);cm+=part.length+" beginbfchar\n"+part.map(id=>"<"+id.toString(16).padStart(4,"0")+"> <"+utf16hex(F.used.get(id))+">").join("\n")+"\nendbfchar\n";}
    cm+="endcmap CMapName currentdict /CMap defineresource pop end end";objs.push("<< /Length "+cm.length+" >>\nstream\n"+cm+"\nendstream");});
  let out="%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";const off=[];
  objs.forEach((o,i)=>{off.push(out.length);out+=(i+1)+" 0 obj\n"+o+"\nendobj\n";});
  const xref=out.length;
  out+="xref\n0 "+(objs.length+1)+"\n0000000000 65535 f \n"+off.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+(objs.length+1)+" /Root 1 0 R /Info 7 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
  const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return u;}
return {loadPdfFonts,monthPdf,fontsReady:()=>!!PDFF};
};
