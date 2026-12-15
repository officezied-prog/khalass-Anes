/* ---------- colour codes: HEX, RGB, CMYK, Lab, colour names, and the user's own supplier codes ---------- */
const CCKEY='tee-studio-colcodes',CCHELP='Type a colour code: HEX (#1F2F57), RGB (31 47 87), CMYK (C100 M60 Y0 K40), Lab (L 50 a 10 b -40), a colour name, or a code you saved. The clothes change as soon as it is recognised.';let ccPending='',ccT=0,ccPrev=null;
function ccMap(){try{const o=JSON.parse(localStorage.getItem(CCKEY)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return{}}}
function ccStore(m){try{localStorage.setItem(CCKEY,JSON.stringify(m));return true}catch(e){toast('Could not save: the browser storage is full.');return false}}
const ccKey=s=>String(s).toUpperCase().replace(/[^0-9A-Z]/g,''),ccBase=k=>k.replace(/^(PANTONE|PMS)/,'').replace(/(TCX|TPX|TPG|TCH|TN|C|U)$/,'');
function ccFind(s){const m=ccMap(),k=ccKey(s);if(!k)return null;const ok=v=>v&&typeof v.c==='string'&&/^#[0-9a-f]{6}$/i.test(v.h);if(ok(m[k]))return m[k];
 const np=x=>x.replace(/^(PANTONE|PMS)/,''),sx=x=>(x.match(/(TCX|TPX|TPG|TCH|TN|C|U)$/)||[''])[0],k2=np(k);for(const v of Object.values(m))if(ok(v)&&np(ccKey(v.c))===k2)return v;
 const ts=sx(k2),b=ccBase(k);if(b.length<3)return null;for(const v of Object.values(m)){if(!ok(v))continue;const vk=np(ccKey(v.c));if(ccBase(vk)===b&&(!ts||!sx(vk)||sx(vk)===ts))return v}return null}
const ccH2=v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0'),ccRgb=(r,g,b)=>'#'+ccH2(r)+ccH2(g)+ccH2(b),ccHexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function ccLab(L,a,b){const fy=(L+16)/116,fx=fy+a/500,fz=fy-b/200,f=t=>t**3>.008856?t**3:(t-16/116)/7.787,X=.95047*f(fx),Y=f(fy),Z=1.08883*f(fz),
 g=v=>255*(v<=.0031308?12.92*v:1.055*Math.pow(Math.max(0,v),1/2.4)-.055);return ccRgb(g(3.2406*X-1.5372*Y-.4986*Z),g(-.9689*X+1.8758*Y+.0415*Z),g(.0557*X-.204*Y+1.057*Z))}
const CCX=cv(1,1).getContext('2d',{willReadFrequently:true});
function ccParse(s0){const s=String(s0||'').trim().slice(0,60);if(!s)return null;const N=(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);let m;
 if((m=s.match(/^(?:#|0x)?([0-9a-f]{6})$/i))&&(/^(#|0x)/i.test(s)||/[a-f]/i.test(m[1])))return{hex:'#'+m[1].toLowerCase(),how:'HEX'};
 if((m=s.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i)))return{hex:('#'+m[1]+m[1]+m[2]+m[2]+m[3]+m[3]).toLowerCase(),how:'HEX'};
 if(/^\s*lab\s*\(/i.test(s)){CCX.fillStyle='#010203';CCX.fillStyle=s;if(CCX.fillStyle!=='#010203'){CCX.clearRect(0,0,1,1);CCX.fillRect(0,0,1,1);const d=CCX.getImageData(0,0,1,1).data;if(d[3]>200)return{hex:ccRgb(d[0],d[1],d[2]),how:'Lab'}}}
 if(/^\s*(cie)?lab\b|^\s*l\*?\s*[:=]?\s*\d/i.test(s)){if(N.length===3&&N[0]>=0&&N[0]<=100&&Math.abs(N[1])<=128&&Math.abs(N[2])<=128)return{hex:ccLab(N[0],N[1],N[2]),how:'Lab'};return null}
 if(/cmyk|^\s*c\s*[:=]?\s*\d/i.test(s)||(N.length===4&&/^[\d\s.,;/%]+$/.test(s))){if(N.length===4&&N.every(v=>v>=0&&v<=100)){const[c,mm,y,k]=N.map(v=>v/100);return{hex:ccRgb(255*(1-c)*(1-k),255*(1-mm)*(1-k),255*(1-y)*(1-k)),how:'CMYK'}}return null}
 if((/^rgb/i.test(s)||/^[\d\s.,;/]+$/.test(s))&&!s.includes('%')&&N.length===3&&N.every(v=>v>=0&&v<=255&&Number.isInteger(v)))return{hex:ccRgb(...N),how:'RGB'};
 if(/^[a-z]{3,}$/i.test(s)||/^(hsla?|hwb|lch|oklab|oklch|rgba?)\(/i.test(s)){CCX.fillStyle='#010203';CCX.fillStyle=s;if(CCX.fillStyle!=='#010203'&&!/^transparent$/i.test(s)){CCX.clearRect(0,0,1,1);CCX.fillRect(0,0,1,1);const d=CCX.getImageData(0,0,1,1).data;if(d[3]>200)return{hex:ccRgb(d[0],d[1],d[2]),how:/\(/.test(s)?'CSS colour':'colour name'}}}
 return null}
function ccApply(final){const s=$('gHex').value.trim().slice(0,60),msg=$('colMsg');if(!s){msg.textContent=CCHELP;return}
 const hx=/^(#|0x)/i.test(s)?ccParse(s):null,own=hx?null:ccFind(s),r=own?{hex:own.h.toLowerCase(),how:'your code'+(own.n?' "'+own.n+'"':'')}:(hx||ccParse(s));
 if(r){const label=own?own.c:r.how==='HEX'?'':s.slice(0,40),[R,G,B]=ccHexRgb(r.hex);
  if(r.hex!==S.color||String(S.colorCode||'')!==label){ccPending=label;setColor(r.hex)}if(final)ccPrev={c:r.hex,k:label};
  msg.textContent=`Recognised ${r.how}: ${r.hex.toUpperCase()} (RGB ${R}, ${G}, ${B}).`+(r.how==='CMYK'||r.how==='Lab'?' Screens and inks show colours differently, so check a real fabric sample.':'');return}
 if(!final){msg.textContent='Keep typing… (press Enter when done)';return}
 if(ccPrev&&(S.color!==ccPrev.c||String(S.colorCode||'')!==ccPrev.k)){ccPending=ccPrev.k;setColor(ccPrev.c)}
 const kind=/pantone|pms|^\d{2}[-\s]?\d{4}\b/i.test(s)?'Pantone':/^ral\b/i.test(s)?'RAL':/^ncs\b|^s\s?\d{4}-/i.test(s)?'NCS':'';
 msg.textContent=(kind?`"${s.slice(0,40)}" looks like a ${kind} code. ${kind} colours belong to their company, so the app does not come with them. `:`The app does not know "${s.slice(0,40)}" yet. `)+'Set the colour once (swatch, "Any colour", or the HEX / RGB / Lab from your supplier\'s sheet), then save it under this code in "My colour codes" below. After that the code alone works.';
 $('ccBox').open=true;$('ccCode').value=s.slice(0,40)}
$('gHex').addEventListener('focus',()=>{ccPrev={c:S.color,k:String(S.colorCode||'')}});
$('gHex').addEventListener('input',()=>{clearTimeout(ccT);ccT=setTimeout(()=>ccApply(false),350)});
$('gHex').addEventListener('change',()=>{clearTimeout(ccT);ccApply(true)});
function ccRender(){const v=Object.entries(ccMap()).filter(([,o])=>o&&typeof o.c==='string'&&/^#[0-9a-f]{6}$/i.test(o.h)),L=$('ccList');$('ccN').textContent=v.length;L.replaceChildren();
 for(const[key,o]of v.slice(0,300)){const r=document.createElement('div');r.className='ccit';const i=document.createElement('i');i.style.background=o.h;const t=document.createElement('span');t.textContent=`${o.c.slice(0,40)}${o.n?' · '+String(o.n).slice(0,40):''} · ${o.h.toUpperCase()}`;t.title=t.textContent;
  const u=document.createElement('button');u.type='button';u.textContent='Use';u.onclick=()=>{$('gHex').value=o.c.slice(0,40);ccApply(true)};
  const d=document.createElement('button');d.type='button';d.textContent='Delete';d.setAttribute('aria-label','Delete code '+o.c.slice(0,40));d.onclick=()=>{const mm=ccMap();delete mm[key];ccStore(mm);ccRender()};r.append(i,t,u,d);L.append(r)}
 if(v.length>300){const p=document.createElement('p');p.className='note';p.textContent=`Showing 300 of ${v.length}. Type a code above to use any of them.`;L.append(p)}}
function ccPut(m,code,name,hex){const c=String(code).trim().slice(0,40),k=ccKey(c);if(k.length<2||!/^#[0-9a-f]{6}$/i.test(hex))return false;if(!m[k]&&Object.keys(m).length>=3000)return false;m[k]={c,n:String(name||'').trim().slice(0,40),h:hex.toLowerCase()};return true}
$('ccAdd').onclick=()=>{const code=$('ccCode').value.trim(),m=ccMap();if(ccKey(code).length<2){$('colMsg').textContent='Type the code first (at least 2 letters or numbers).';$('ccCode').focus();return}
 if(!ccPut(m,code,$('ccName').value,S.color)){$('colMsg').textContent='Could not save: you already have 3000 codes.';return}
 if(!ccStore(m))return;S.colorCode=code.slice(0,40);commitSoon();syncClothes();ccRender();$('colMsg').textContent=`Saved: code "${code.slice(0,40)}" = ${S.color.toUpperCase()}. Typing this code now gives this colour.`;$('ccName').value=''};
function ccCsv(t){const fl=t.split(/\r?\n/,1)[0].replace(/"[^"]*"/g,''),dl=[',',';','\t'].reduce((a,b)=>fl.split(b).length>fl.split(a).length?b:a),rows=[];let row=[],f='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
 else if(ch==='"'&&!f.trim())q=true;else if(ch===dl){row.push(f);f=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(f);if(row.some(c=>c.trim()))rows.push(row);row=[];f=''}else f+=ch}
 row.push(f);if(row.some(c=>c.trim()))rows.push(row);return rows}
$('ccImp').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>2e6){toast('That file is too big (over 2 MB).');return}
 const rows=ccCsv((await f.text()).replace(/^﻿/,'')),m=ccMap();let ok=0,bad=0;
 for(const r of rows){const c=r.map(v=>v.trim());if(!c[0]||/^(code|colour code|color code)$/i.test(c[0]))continue;let name='',col='';
  const num=v=>/^\d{1,3}(?:\.\d+)?%?$/.test(v);
  if(c.length>=5&&c.slice(1,5).every(num))col='cmyk '+c.slice(1,5).join(' ');else if(c.length>=6&&!num(c[1])&&c.slice(2,6).every(num)){name=c[1];col='cmyk '+c.slice(2,6).join(' ')}
  else if(c.length>=5&&!num(c[1])&&c.slice(2,5).every(v=>/^\d{1,3}$/.test(v))){name=c[1];col=c.slice(2,5).join(' ')}else if(c.length>=4&&c.slice(1,4).every(v=>/^\d{1,3}$/.test(v)))col=c.slice(1,4).join(' ');else if(c.length>=3){name=c[1];col=c[2]}else col=c[1]||'';
  const p=ccParse(col);if(p&&ccPut(m,c[0],name,p.hex))ok++;else bad++}
 if(ok){if(!ccStore(m)){$('colMsg').textContent='Nothing was imported: the browser storage is full.';return}ccRender();$('ccBox').open=true}
 $('colMsg').textContent=`Imported ${ok} code${ok===1?'':'s'}`+(bad?`, skipped ${bad} line${bad===1?'':'s'} without a readable colour (or over 3000 codes).`:'.')});
$('ccExp').onclick=()=>{const v=Object.values(ccMap()).filter(o=>o&&typeof o.c==='string'&&/^#[0-9a-f]{6}$/i.test(o.h));if(!v.length){toast('No colour codes saved yet.');return}
 const q=s=>{s=String(s||'');if(/^[=+\-@]/.test(s))s="'"+s;return /[",;\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 saveBlob('colour-codes.csv',new Blob(['﻿code,name,colour\r\n'+v.map(o=>[o.c,o.n,o.h.toUpperCase()].map(q).join(',')).join('\r\n')+'\r\n'],{type:'text/csv'}))};
ccRender();$('colMsg').textContent=CCHELP;
/* ---------- textfx: text shapes (wave, rise, slant, flag, bulge, pinch, circle) ---------- */
/* The finished text picture from renderText is bent strip by strip (pixel by pixel for the circle),
   so every language works: Arabic letters stay joined, Japanese keeps its shapes.
   L.fx: 'none'|'wave'|'rise'|'flag'|'bulge'|'pinch'|'circle'|'angle'; L.fxAmt: -100..100 (default 50).
   'none' (or a missing fx, as in old projects) returns the picture untouched. Values from project files are checked here. */
function tfxKind(L){const f=L&&L.fx;return f==='wave'||f==='rise'||f==='flag'||f==='bulge'||f==='pinch'||f==='circle'||f==='angle'?f:'none'}
function tfxAmt(L){const v=L?L.fxAmt:undefined,n=typeof v==='number'?v:typeof v==='string'&&v.trim()?Number(v):NaN;return Number.isFinite(n)?clamp(Math.round(n),-100,100):50}
function tfxWarp(L,c){
 const fx=tfxKind(L);if(fx==='none'||!c||c.width<2||c.height<2)return c;
 const a=tfxAmt(L)/100;if(!a)return c;
 try{if(L.vertical){const r=tfxTurn(c,false),o=tfxBend(fx,a,r);return o===r?c:tfxTurn(o,true)}return tfxBend(fx,a,c)}
 catch(e){return c}}
/* quarter turn: back=false turns left (top of a vertical column goes to the left), back=true undoes it */
function tfxTurn(c,back){const o=cv(c.height,c.width),x=o.getContext('2d');if(back)x.setTransform(0,1,-1,0,c.height,0);else x.setTransform(0,-1,1,0,0,c.width);x.drawImage(c,0,0);return o}
function tfxBend(fx,a,c){
 const w=c.width,h=c.height;
 if(fx==='circle')return tfxRing(a,c);
 if(fx==='angle'){/* rows slid sideways: a slant (plus amount leans the top to the right) */
  const k=a*.7,sh=Math.abs(k)*h,o=cv(Math.min(w+sh+2,8000),h),x=o.getContext('2d');
  for(let j=0;j<h;j++)x.drawImage(c,0,j,w,1,1+sh/2+k*(h/2-j-.5),j,w,1);
  return o}
 /* columns moved up/down (dy) and stretched about their middle (sc) */
 const A=a*.5*Math.min(h,w*.5),T=new Float64Array(w),Hc=new Float64Array(w);let top=1e9,bot=-1e9;
 for(let i=0;i<w;i++){const t=(i+.5)/w,s1=Math.sin(Math.PI*t),s2=Math.sin(2*Math.PI*t);let dy=0,sc=1;
  if(fx==='wave')dy=A*Math.sin(3*Math.PI*t);
  else if(fx==='rise')dy=-2*A*(2*t-1);
  else if(fx==='flag'){dy=A*s2;sc=1+.15*a*s2}
  else if(fx==='bulge')sc=Math.max(.15,1+a*s1);
  else if(fx==='pinch')sc=Math.max(.15,1-.6*a*s1);
  const hh=h*sc,y=h/2+dy-hh/2;T[i]=y;Hc[i]=hh;if(y<top)top=y;if(y+hh>bot)bot=y+hh}
 const o=cv(w,Math.min(Math.ceil(bot-top)+2,8000)),x=o.getContext('2d'),off=1-top;
 for(let i=0;i<w;i++)x.drawImage(c,i,0,1,h,i,T[i]+off,1,Hc[i]);
 return o}
/* circle / badge: x becomes an angle around a ring. Plus: text on top of the ring (letters point out).
   Minus: text on the bottom of the ring, still read left to right. 100 = a full ring (when the text is long enough). */
function tfxRing(a,c){
 const w=c.width,h=c.height,sg=a>0?1:-1;let th=Math.abs(a)*2*Math.PI,R=w/th;if(R<h*.75){R=h*.75;th=w/R}
 const rI=R-h/2,rO=R+h/2;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(let k=0;k<=360;k++){const p=(k/360-.5)*th,sx=Math.sin(p),sy=-sg*Math.cos(p);for(const r of[rI,rO]){const X=r*sx,Y=r*sy;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}}
 const cx=4-x0,cy=4-y0,o=cv(Math.min(Math.ceil(x1-x0)+8,8000),Math.min(Math.ceil(y1-y0)+8,8000)),OW=o.width,OH=o.height;
 const src=c.getContext('2d').getImageData(0,0,w,h).data,ox=o.getContext('2d'),img=ox.createImageData(OW,OH),d=img.data;
 const rI2=Math.max(0,rI-1)**2,rO2=(rO+1)**2,hw=w/2,hh=h/2;
 for(let Y=0;Y<OH;Y++){const dy=Y+.5-cy,dy2=dy*dy;if(dy2>rO2)continue;
  const xr=Math.sqrt(rO2-dy2),xa=Math.max(0,Math.floor(cx-xr)),xb=Math.min(OW,Math.ceil(cx+xr)+1);
  for(let X=xa;X<xb;X++){const dx=X+.5-cx,r2=dx*dx+dy2;if(r2>rO2||r2<rI2)continue;
   const u=hw+Math.atan2(dx,-sg*dy)*R-.5,v=hh+sg*(R-Math.sqrt(r2))-.5;if(u<=-1||v<=-1||u>=w||v>=h)continue;
   const ux=Math.floor(u),vy=Math.floor(v),fu=u-ux,fw=v-vy;let al=0,cr=0,cg=0,cb=0;
   for(let t=0;t<4;t++){const xi=ux+(t&1),yi=vy+(t>>1);if(xi<0||yi<0||xi>=w||yi>=h)continue;
    const i=(yi*w+xi)*4,wt=((t&1)?fu:1-fu)*((t>>1)?fw:1-fw)*src[i+3];if(wt<=0)continue;al+=wt;cr+=src[i]*wt;cg+=src[i+1]*wt;cb+=src[i+2]*wt}
   if(al<=0)continue;const k=(Y*OW+X)*4;d[k]=cr/al;d[k+1]=cg/al;d[k+2]=cb/al;d[k+3]=al}}
 ox.putImageData(img,0,0);return o}
