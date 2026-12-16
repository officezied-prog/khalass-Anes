/* ---------- tx2: more text effects (fills, neon glow, second outline, 3D depth, shadow settings, worn look, ready-made looks) ----------
   New fields of a text layer. All are optional: a missing or bad value means the default, so old layers draw exactly as before.
   txFill  'solid' | 'linear' | 'radial' | 'gold' | 'chrome' | 'sunset' | 'ocean' | 'fire' | 'rainbow' | 'pastel'
   txC2, txC3 '#rrggbb' gradient colours (colour 1 is L.color); txMid true = txC3 in the middle; txAng 0-359 (0 = left to right, 90 = top to bottom)
   txGlow 0-100 glow size in % of the letter size (0 = off); txGlowC colour; txGlowA 0-100 strength; txCore bright core (neon tube)
   txO2 0-60 second outline width (same units as strokeW, 0 = off); txO2C colour
   tx3d 0-150 depth in % of the letter size (0 = off); tx3dA 0-359 direction; tx3dC side colour; tx3dS 0-100 shading (long shadow: fade); tx3dT 'block' | 'long'
   txShD 0-60 distance %, txShA 0-359 direction, txShB 0-60 softness %, txShC colour, txShO 0-100 strength: used when L.shadow is on.
     At these defaults, without glow, 3D and outline 2, the old shadow is drawn exactly as before.
   txWorn 0-100 worn amount (0 = off); txSeed 1-999 worn pattern.
   txPre  (not drawn) the plain colour, outline colour and outline width a ready-made look started from, and what the look set them to:
     'c,s,w,c2,s2,w2'. The next look, or "No effects", starts from the plain values again unless the designer changed them by hand since.
   Fill and outline 2 are drawn with the letters (renderText's passes call tx2Passes / tx2Draw), so shapes, curves and vertical text bend them too.
   Glow, 3D, shadow and worn are made on the finished (shaped) text picture by the renderText wrapper below. The picture grows by the same
   amount on opposite sides, so the letters stay where they were and the editor's box and handles take the whole effect in.
   Every size comes from the letter size at the drawing scale q, so a print file (big q) looks like the screen, only sharper. */
const TX2D={txFill:'solid',txC2:'#ffd166',txMid:false,txC3:'#ffffff',txAng:90,txGlow:0,txGlowC:'#ff2bd6',txGlowA:70,txCore:true,txO2:0,txO2C:'#ffffff',
 tx3d:0,tx3dA:45,tx3dC:'#3a3a3a',tx3dS:60,tx3dT:'block',txShD:7,txShA:63,txShB:12,txShC:'#000000',txShO:45,txWorn:0,txSeed:1};
const TX2F=Object.keys(TX2D);
const TX2N={txAng:[0,359],txGlow:[0,100],txGlowA:[0,100],txO2:[0,60],tx3d:[0,150],tx3dA:[0,359],tx3dS:[0,100],txShD:[0,60],txShA:[0,359],txShB:[0,60],txShO:[0,100],txWorn:[0,100],txSeed:[1,999]};
/* fills: line = the gradient is repeated on every line (metal shine); ang = the direction it starts with */
const TX2FILL={solid:{n:'One colour'},linear:{n:'Straight gradient'},radial:{n:'Round gradient'},
 gold:{n:'Gold',line:1,ang:90,st:[[0,'#fff6c2'],[.3,'#f7cc4a'],[.48,'#c98d12'],[.53,'#9a6406'],[.72,'#e9b331'],[1,'#fff0a0']]},
 chrome:{n:'Silver chrome',line:1,ang:90,st:[[0,'#ffffff'],[.42,'#c3cdd7'],[.5,'#56636f'],[.55,'#252e38'],[.78,'#a8b3bd'],[1,'#f4f7fa']]},
 sunset:{n:'Sunset',ang:90,st:[[0,'#ffe259'],[.4,'#ff8a3d'],[.72,'#ef457e'],[1,'#7b2ff7']]},
 ocean:{n:'Ocean',ang:90,st:[[0,'#b8f3ff'],[.45,'#2bb3e6'],[1,'#0a3a7a']]},
 fire:{n:'Fire',ang:90,st:[[0,'#c3141b'],[.45,'#ff6a13'],[.8,'#ffc21a'],[1,'#fff27a']]},
 rainbow:{n:'Rainbow',ang:0,st:[[0,'#ff3b30'],[.17,'#ff9500'],[.33,'#ffd60a'],[.5,'#34c759'],[.67,'#0a84ff'],[.83,'#5e5ce6'],[1,'#bf5af2']]},
 pastel:{n:'Pastel',ang:0,st:[[0,'#ffb3c7'],[.35,'#ffe5a8'],[.68,'#b5ead7'],[1,'#c7ceea']]}};
/* working sizes: per-pixel work is done on at most TX2LIM pixels (TX2SCR for the screen copy, which is shown small and redrawn while
   a control moves), blurs on TX2BL; no picture gets wider or taller than TX2MAX */
const TX2LIM=2.6e6,TX2SCR=1e6,TX2BL=1.2e6,TX2MAX=8000;
const TX2HEX=/^#[0-9a-f]{6}$/i,TX2PRE=/^#[0-9a-f]{6},#[0-9a-f]{6},\d{1,2}(\.\d)?,#[0-9a-f]{6},#[0-9a-f]{6},\d{1,2}(\.\d)?$/;
let tx2K=null,tx2Was=null;

/* ----- the fields: checked values, defaults ----- */
function tx2Val(k,v){if(!Object.prototype.hasOwnProperty.call(TX2D,k))return undefined;const d=TX2D[k];
 if(k==='txFill')return typeof v==='string'&&Object.prototype.hasOwnProperty.call(TX2FILL,v)?v:undefined;
 if(k==='tx3dT')return v==='block'||v==='long'?v:undefined;
 if(typeof d==='boolean')return typeof v==='boolean'?v:undefined;
 if(typeof d==='string')return typeof v==='string'&&TX2HEX.test(v)?v.toLowerCase():undefined;
 const n=typeof v==='number'?v:typeof v==='string'&&v.length<12&&v.trim()?Number(v):NaN;if(!Number.isFinite(n))return undefined;const r=TX2N[k],c=clamp(n,r[0],r[1]);
 return k==='txSeed'?Math.round(c):Math.round(c*10)/10}
function tx2Get(L,k){const v=L&&typeof L==='object'?tx2Val(k,L[k]):undefined;return v===undefined?TX2D[k]:v}
function tx2O2(L){return tx2Get(L,'txO2')}
/* every layer field this module owns (for other parts of the app that copy a text's look) */
function tx2Fields(){return[...TX2F,'txPre']}
/* untrusted layers (project files, history, undo): keep only good values */
function tx2Clean(L){if(!L||typeof L!=='object')return;const own=k=>Object.prototype.hasOwnProperty.call(L,k);
 for(const k of TX2F)if(own(k)){const v=L.kind==='text'?tx2Val(k,L[k]):undefined;if(v===undefined)delete L[k];else L[k]=v}
 if(own('txPre')&&!(L.kind==='text'&&typeof L.txPre==='string'&&L.txPre.length<64&&TX2PRE.test(L.txPre)))delete L.txPre}
function tx2Restore(o){try{for(const L of S.layers)tx2Clean(L)}catch(e){console.warn('text effects',e)}tx2Was=null;tx2Thumbs.k=''}
function tx2ShDef(L){for(const k of['txShD','txShA','txShB','txShC','txShO'])if(tx2Get(L,k)!==TX2D[k])return false;return true}
Object.assign(TEXT0,TX2D);
TK.push(...TX2F);
Object.assign(MAP,Object.fromEntries(TX2F.map(k=>[k,[L=>tx2Get(L,k),(L,v)=>{const r=tx2Val(k,v);if(r!==undefined)L[k]=r}]])));

/* ----- small helpers ----- */
function tx2Rgb(h){h=TX2HEX.test(String(h))?h:'#000000';return[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))}
function tx2Mix(a,b,t){const A=tx2Rgb(a),B=tx2Rgb(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function tx2Step(a,b,v){const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
function tx2Free(c){if(c){c.width=0;c.height=0}}
function tx2H(x,y,s){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function tx2N(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=tx2H(xi,yi,s),b=tx2H(xi+1,yi,s),c=tx2H(xi,yi+1,s),d=tx2H(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
/* distance to the nearest cell border of a cell pattern (cracks follow the borders) */
function tx2Cell(u,v,s){const xi=Math.floor(u),yi=Math.floor(v);let f1=9,f2=9;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=xi+i,Y=yi+j,dx=X+.15+.7*tx2H(X,Y,s+11)-u,dy=Y+.15+.7*tx2H(X,Y,s+23)-v,q=dx*dx+dy*dy;if(q<f1){f2=f1;f1=q}else if(q<f2)f2=q}
 return Math.sqrt(f2)-Math.sqrt(f1)}
/* the most pixels one picture may have here: phones (iOS) give an empty canvas above about 16.7 million. Found out once, the first time a picture gets that big */
function tx2Cap(){if(tx2Cap.v===undefined){let ok=false;try{const c=cv(4200,4200),x=c.getContext('2d');x.fillRect(4190,4190,4,4);ok=x.getImageData(4191,4191,1,1).data[3]>0;tx2Free(c)}catch(e){}tx2Cap.v=ok?TX2MAX*TX2MAX:16.7e6}return tx2Cap.v}

/* ----- fill and outline 2: called from inside renderText's passes. tx2K = what the wrapper below worked out for the text being drawn ----- */
/* outline 2 is one more pass under the first outline (the wrapper has made the outline width outline 1 + outline 2, so the border and curves have room) */
function tx2Passes(L,passes){const K=tx2K;if(!K||!(K.w2>0))return;const i=passes.indexOf('st');if(i>=0)passes.splice(i,1,...(K.sw>0?['o2','st']:['o2']))}
/* draws one item (a line, or one letter of curved or vertical text) of a pass when it is not plain; false = the old code draws it */
function tx2Draw(x,L,it,ps,lw,px){const K=tx2K;if(!K)return false;
 if(ps==='o2'){x.lineWidth=lw*2;x.strokeStyle=K.o2c;x.strokeText(it.s,0,0);return true}
 if(ps==='st'){if(!(K.w2>0))return false;x.lineWidth=Math.max(0,lw-K.w2)*2;x.strokeStyle=L.stroke;x.strokeText(it.s,0,0);return true}
 if(K.fill==='solid')return false;
 x.fillStyle=tx2Fs(x,L,it,px,K);x.fillText(it.s,0,0);return true}
function tx2Stops(L,f){const F=TX2FILL[f];if(F&&F.st)return F.st;const a=L.color,b=tx2Get(L,'txC2');return tx2Get(L,'txMid')?[[0,a],[.5,tx2Get(L,'txC3')],[1,b]]:[[0,a],[1,b]]}
/* the fill of one item. The gradient is laid out on the straight text (for curved text: along the curve), then turned with the letter, so it follows every shape */
function tx2Fs(x,L,it,px,K){const f=K.fill;
 try{const F=TX2FILL[f],rad=f==='radial',ang=tx2Get(L,'txAng')*DEG;let bx,by,bw,bh,ox=0,oy=0,rot=0;
  if(K.arc&&!L.vertical){const A=K.arc;bx=-A.tot/2;bw=A.tot;by=-A.asc;bh=A.asc+A.desc;ox=(A.sg>0?it.r:-it.r)*A.R}
  else if(F.line){const m=x.measureText(it.s),w=m.width||px,asc=m.actualBoundingBoxAscent||px*.36,desc=m.actualBoundingBoxDescent||px*.36;bx=it.a==='left'?0:it.a==='right'?-w:-w/2;bw=w;by=-asc;bh=asc+desc}
  else{const c=x.canvas;bx=K.pad;by=K.pad;bw=Math.max(1,c.width-2*K.pad);bh=Math.max(1,c.height-2*K.pad);ox=it.x;oy=it.y;rot=it.r||0}
  bw=Math.max(1,bw);bh=Math.max(1,bh);
  const cx=bx+bw/2,cy=by+bh/2,cr=Math.cos(-rot),sr=Math.sin(-rot),loc=(X,Y)=>{const dx=X-ox,dy=Y-oy;return[dx*cr-dy*sr,dx*sr+dy*cr]};let g;
  if(rad){const[a,b]=loc(cx,cy);g=x.createRadialGradient(a,b,0,a,b,Math.hypot(bw,bh)/2)}
  else{const dx=Math.cos(ang),dy=Math.sin(ang),hl=Math.max(.5,(Math.abs(bw*dx)+Math.abs(bh*dy))/2),[a,b]=loc(cx-dx*hl,cy-dy*hl),[c2,d2]=loc(cx+dx*hl,cy+dy*hl);g=x.createLinearGradient(a,b,c2,d2)}
  for(const[o,c]of tx2Stops(L,f))g.addColorStop(o,c);return g}catch(e){return L.color}}
/* what the passes need to know about the text before it is drawn: fill, outline 2, the empty border and, for text on a curve, the curve */
function tx2Ctx(L,q){const k=L.scale*q,px=Math.max(4,L.size*k),o2=tx2O2(L),sw=+L.strokeW||0,K={fill:tx2Get(L,'txFill'),o2,sw,w2:o2*k,o2c:tx2Get(L,'txO2C'),pad:px*.25+(sw+o2)*k,arc:null};
 if(K.fill==='solid')return K;
 const text=L.text||' ',lines=text.split('\n');
 if(!L.vertical&&L.arc&&!RTL.test(text)&&lines.length===1&&Math.abs(L.arc)>=2){const m=cv(2,2).getContext('2d');m.font=fontStr(L,px);m.textBaseline='middle';if('letterSpacing' in m)m.letterSpacing='0px';m.direction='ltr';
  const sp=L.spacing/100*px,tot=glyphs(lines[0]).reduce((a,c)=>a+m.measureText(c).width+sp,0)||1,mm=m.measureText(lines[0]);
  K.arc={R:tot/(clamp(Math.abs(L.arc),2,340)*DEG),sg:L.arc>0?1:-1,tot,asc:mm.actualBoundingBoxAscent||px*.36,desc:mm.actualBoundingBoxDescent||px*.36}}
 return K}

/* ----- glow, 3D, shadow and worn: on the finished text picture ----- */
/* sizes in picture pixels at scale q, or null when the layer has none of them */
function tx2Eff(L,q){const px=Math.max(4,L.size*L.scale*q);if(!Number.isFinite(px))return null;const v=k=>tx2Get(L,k);
 const g=v('txGlow'),d=v('tx3d'),wn=v('txWorn'),sh=!!L.shadow&&!(tx2ShDef(L)&&!g&&!d&&!v('txO2'));
 if(!g&&!d&&!wn&&!sh)return null;const E={px,lim:q===1?TX2SCR:TX2LIM};
 if(g)E.g={s:g/100*px*.32,a:v('txGlowA')/100,c:v('txGlowC'),core:v('txCore')};
 if(d)E.d={d:d/100*px,a:v('tx3dA'),c:v('tx3dC'),s:v('tx3dS')/100,long:v('tx3dT')==='long',lim:E.lim};
 if(sh){const ds=v('txShD')/100*px,an=v('txShA')*DEG;E.s={dx:ds*Math.cos(an),dy:ds*Math.sin(an),b:v('txShB')/100*px/2,c:v('txShC'),o:v('txShO')/100}}
 if(wn)E.w={a:wn/100,seed:v('txSeed')};
 return E}
/* a gaussian blur of size s on an alpha array, made of three box blurs. The box widths are chosen so that the three together match
   s closely, for small sizes too, so the screen copy and a print file get the same softness */
function tx2Box3(a,w,h,s){if(!(s>.3))return a;let wl=Math.floor(Math.sqrt(4*s*s+1));if(wl%2===0)wl--;wl=Math.max(1,wl);
 const m=clamp(Math.round((12*s*s-3*wl*wl-12*wl-9)/(-4*wl-4)),0,3),b=new Float32Array(a.length),acc=new Float64Array(w);let src=a,dst=b,t;
 for(let p=0;p<3;p++){const r=(p<m?wl:wl+2)>>1;if(r<1)continue;const inv=1/(2*r+1);
  /* along the rows */
  for(let y=0;y<h;y++){const o=y*w;let s0=0;for(let i=0;i<=r&&i<w;i++)s0+=src[o+i];
   for(let x=0;x<w;x++){dst[o+x]=s0*inv;const ad=x+r+1,rm=x-r;if(ad<w)s0+=src[o+ad];if(rm>=0)s0-=src[o+rm]}}
  t=src;src=dst;dst=t;
  /* down the columns, a whole row at a time */
  acc.fill(0);for(let i=0;i<=r&&i<h;i++){const o=i*w;for(let x=0;x<w;x++)acc[x]+=src[o+x]}
  for(let y=0;y<h;y++){const o=y*w,ad=y+r+1,rm=y-r;for(let x=0;x<w;x++)dst[o+x]=acc[x]*inv;
   if(ad<h){const u=ad*w;for(let x=0;x<w;x++)acc[x]+=src[u+x]}if(rm>=0){const u=rm*w;for(let x=0;x<w;x++)acc[x]-=src[u+x]}}
  t=src;src=dst;dst=t}
 if(src!==a)a.set(src);return a}
/* a soft copy of a picture placed at (sx,sy) in an ow x oh area: its ink blurred by s (gaussian size), worked out small (the blur hides it)
   and returned as a small canvas coloured col, with alpha fa(blurred ink 0..1); draw it stretched over the whole area */
function tx2Soft(src,sx,sy,ow,oh,s,col,fa){const k=Math.min(1,4/Math.max(s,.01),Math.sqrt(TX2BL/(ow*oh))),aw=Math.max(1,Math.round(ow*k)),ah=Math.max(1,Math.round(oh*k)),kx=aw/ow,ky=ah/oh;
 const c=cv(aw,ah),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(src,sx*kx,sy*ky,src.width*kx,src.height*ky);
 const id=x.getImageData(0,0,aw,ah),d=id.data,n=aw*ah,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=d[i*4+3]/255;tx2Box3(a,aw,ah,s*kx);
 const[r,g,b]=tx2Rgb(col);for(let i=0;i<n;i++){const j=i*4;d[j]=r;d[j+1]=g;d[j+2]=b;d[j+3]=Math.round(255*clamp(fa(a[i]),0,1))}
 x.putImageData(id,0,0);return c}
function tx2Post(L,T,E){const tw=T.width,th=T.height;let ex=0,ey=0,dX=0,dY=0;
 if(E.g){ex=ey=3*E.g.s+2}
 if(E.d){const a=E.d.a*DEG;dX=Math.abs(E.d.d*Math.cos(a));dY=Math.abs(E.d.d*Math.sin(a));ex=Math.max(ex,dX+2);ey=Math.max(ey,dY+2)}
 if(E.s){const e=3*E.s.b+2;ex=Math.max(ex,dX+Math.abs(E.s.dx)+e);ey=Math.max(ey,dY+Math.abs(E.s.dy)+e)}
 let Px=Math.max(0,Math.min(Math.ceil(ex),Math.floor((TX2MAX-tw)/2))),Py=Math.max(0,Math.min(Math.ceil(ey),Math.floor((TX2MAX-th)/2)));
 /* a very big picture stays under what this device can hold, even if the far end of a glow or shadow is cut */
 if((tw+2*Px)*(th+2*Py)>16.7e6){const cap=tx2Cap();while((tw+2*Px)*(th+2*Py)>cap&&(Px>0||Py>0)){Px=Math.floor(Px*.7);Py=Math.floor(Py*.7)}}
 const ow=tw+2*Px,oh=th+2*Py,O=E.d?tx2Ext(T,Px,Py,ow,oh,E.d):cv(ow,oh),x=O.getContext('2d');x.drawImage(T,Px,Py);
 /* the shadow falls from the letters and their 3D sides */
 let sh=null,sa=1;
 if(E.s){if(E.s.b>=.6)sh=tx2Soft(O,0,0,ow,oh,E.s.b,E.s.c,v=>v*E.s.o);else{sh=cv(ow,oh);const sx=sh.getContext('2d');sx.drawImage(O,0,0);sx.globalCompositeOperation='source-in';sx.fillStyle=E.s.c;sx.fillRect(0,0,ow,oh);sa=E.s.o}}
 if(E.g){const G=E.g,gain=.3+1.9*G.a;
  /* neon: a white-hot middle in the thick parts of the letters, then a tight bright glow and a wide soft one behind them */
  if(G.core){const c=tx2Soft(T,Px,Py,ow,oh,Math.max(.6,E.px*.02),tx2Mix(G.c,'#ffffff',.8),v=>tx2Step(.7,.97,v)*.95);x.globalCompositeOperation='source-atop';x.drawImage(c,0,0,ow,oh);tx2Free(c)}
  const inr=tx2Soft(T,Px,Py,ow,oh,Math.max(.6,G.s/3.5),G.c,v=>Math.min(1,gain*v)),out=tx2Soft(T,Px,Py,ow,oh,Math.max(.6,G.s),G.c,v=>Math.min(1,gain*.75*v));
  x.globalCompositeOperation='destination-over';x.drawImage(inr,0,0,ow,oh);x.drawImage(out,0,0,ow,oh);tx2Free(inr);tx2Free(out)}
 if(sh){x.globalCompositeOperation='destination-over';x.globalAlpha=sa;x.drawImage(sh,Math.round(E.s.dx),Math.round(E.s.dy),ow,oh);x.globalAlpha=1;tx2Free(sh)}
 x.globalCompositeOperation='source-over';
 if(E.w)tx2Worn(O,E);
 return O}
/* 3D sides: the letters pushed back along the direction (crisp outline made by doubling copies), coloured from a depth map */
function tx2Ext(T,ox,oy,ow,oh,P){const a=P.a*DEG,ux=Math.cos(a),uy=Math.sin(a),D=Math.min(P.d,Math.hypot(ow,oh));let A=cv(ow,oh),B=cv(ow,oh);A.getContext('2d').drawImage(T,ox,oy);
 let cov=0;while(cov<D-1e-3){const s=Math.min(cov+1,D-cov),bx=B.getContext('2d');bx.globalCompositeOperation='copy';bx.drawImage(A,0,0);bx.globalCompositeOperation='source-over';bx.drawImage(A,ux*s,uy*s);const t=A;A=B;B=t;cov+=s}
 tx2Free(B);const ax=A.getContext('2d');ax.globalCompositeOperation='source-in';ax.fillStyle=P.c;ax.fillRect(0,0,ow,oh);ax.globalCompositeOperation='source-over';
 if(P.s>0){let M=null;try{M=tx2Depth(T,ox,oy,ow,oh,P)}catch(e){console.warn('text effects',e)}
  if(M){ax.globalCompositeOperation=P.long?'destination-in':'source-atop';ax.imageSmoothingQuality='high';ax.drawImage(M,0,0,ow,oh);ax.globalCompositeOperation='source-over';tx2Free(M)}}
 return A}
/* the depth map, worked out on a turned copy where the 3D direction runs left to right: each pixel knows how far it is behind
   the letter edge it comes from and which way that edge faces (light from the top left makes some sides lighter, some darker).
   A long shadow fades out towards its end instead */
function tx2Depth(T,ox,oy,ow,oh,P){const a=P.a*DEG,ca=Math.cos(a),sa=Math.sin(a),k=Math.min(1,Math.sqrt((P.lim||TX2LIM)/(ow*oh*1.6))),aw=Math.max(2,Math.round(ow*k)),ah=Math.max(2,Math.round(oh*k)),kx=aw/ow,
  rw=Math.ceil(Math.abs(aw*ca)+Math.abs(ah*sa))+6,rh=Math.ceil(Math.abs(aw*sa)+Math.abs(ah*ca))+6,Dw=Math.max(1,P.d*kx);
 const R=cv(rw,rh),rx=R.getContext('2d',{willReadFrequently:true});rx.translate(rw/2,rh/2);rx.rotate(-a);rx.drawImage(T,(ox-ow/2)*kx,(oy-oh/2)*kx,T.width*kx,T.height*kx);rx.setTransform(1,0,0,1,0,0);
 const id=rx.getImageData(0,0,rw,rh),d=id.data,n=rw*rh,al=new Uint8Array(n);for(let i=0;i<n;i++)al[i]=d[i*4+3];
 const f=new Float32Array(n),has=new Uint8Array(n),lrx=-.6*ca-.8*sa,lry=.6*sa-.8*ca,S0=P.s,lg=P.long,
  shd=(t,nx,ny)=>{const lit=.5+.5*(nx*lrx+ny*lry),v=(.3+.85*lit)*(1-.5*t);return 1-S0*(1-v)},fade=t=>{const u=1-Math.min(1,t/Dw);return 1-S0*(1-u*Math.sqrt(u))};
 for(let y=1;y<rh-1;y++){let last=-1e9,nx=1,ny=0;const o=y*rw;
  for(let x=1;x<rw-1;x++){const i=o+x;
   if(al[i]>=128){last=x;if(al[i+1]<128){const gx=al[i-rw+1]+2*al[i+1]+al[i+rw+1]-al[i-rw-1]-2*al[i-1]-al[i+rw-1],gy=al[i+rw-1]+2*al[i+rw]+al[i+rw+1]-al[i-rw-1]-2*al[i-rw]-al[i-rw+1],g=Math.hypot(gx,gy);if(g>1){nx=-gx/g;ny=-gy/g}else{nx=1;ny=0}}
    has[i]=1;f[i]=lg?1:shd(0,nx,ny)}
   else{const t=x-last;if(t<=Dw+2){has[i]=1;f[i]=lg?fade(t):shd(Math.min(1,t/Dw),nx,ny)}}}}
 /* reach the anti-aliased rim, then soften the shading across rows */
 for(let p=0;p<2;p++){const h2=has.slice();for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){const i=y*rw+x;if(h2[i])continue;const u=y>0&&h2[i-rw]?i-rw:y<rh-1&&h2[i+rw]?i+rw:x>0&&h2[i-1]?i-1:x<rw-1&&h2[i+1]?i+1:-1;if(u>=0){has[i]=1;f[i]=f[u]}}}
 const g0=f.slice();for(let y=1;y<rh-1;y++)for(let x=0;x<rw;x++){const i=y*rw+x;if(!has[i])continue;let s=2*g0[i],w=2;if(has[i-rw]){s+=g0[i-rw];w++}if(has[i+rw]){s+=g0[i+rw];w++}f[i]=s/w}
 const[r,g,b]=tx2Rgb(P.c);
 for(let i=0;i<n;i++){const j=i*4;if(!has[i]){d[j+3]=0;continue}const v=f[i];
  if(lg){d[j]=r;d[j+1]=g;d[j+2]=b;d[j+3]=Math.round(255*clamp(v,0,1))}
  else{const sh=c=>v<1?c*Math.max(0,v):c+(255-c)*Math.min(1,v-1);d[j]=sh(r);d[j+1]=sh(g);d[j+2]=sh(b);d[j+3]=255}}
 rx.putImageData(id,0,0);const M=cv(aw,ah),mx=M.getContext('2d');mx.translate(aw/2,ah/2);mx.rotate(a);mx.drawImage(R,-rw/2,-rh/2);tx2Free(R);return M}
/* worn / vintage: ink taken away in worn patches, cracks along a cell pattern and small specks. The pattern is measured in letter
   sizes from the middle of the picture, so screen and print files get the same pattern; the edges stay one pixel wide at any size */
function tx2Worn(O,E){const ow=O.width,oh=O.height,k=Math.min(1,Math.sqrt((E.lim||TX2LIM)/(ow*oh))),aw=Math.max(1,Math.round(ow*k)),ah=Math.max(1,Math.round(oh*k)),kx=aw/ow;
 const c=cv(aw,ah),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(O,0,0,aw,ah);const id=x.getImageData(0,0,aw,ah),d=id.data;
 const a=E.w.a,sd=E.w.seed|0,du=1/(kx*E.px),ox=(sd*7.31)%97,oy=(sd*3.17)%89,cx=aw/2,cy=ah/2,c1=Math.cos(.6),s1=Math.sin(.6),c2=Math.cos(-1.1),s2=Math.sin(-1.1),
  f1=3.4,t1=1-a*.4,b1=Math.max(.004,2*f1*du),fc=6,wc=.014+.04*a,bc=Math.max(.002,1.4*fc*du),tg=.8-.42*a,fs=38,ts=1-.1*a,bs=Math.min(.16,Math.max(.004,3.5*fs*du));
 for(let j=0;j<ah;j++)for(let i=0;i<aw;i++){const p=(j*aw+i)*4;if(!d[p+3])continue;const u=(i+.5-cx)*du,v=(j+.5-cy)*du;
  /* worn patches: smooth noise in a few sizes */
  const n=.5+1.9*(.55*tx2N(u*f1+ox,v*f1+oy,sd)+.3*tx2N(u*f1*2.3+oy,v*f1*2.3+ox,sd+1)+.15*tx2N(u*f1*5.1+ox,v*f1*5.1,sd+2)-.5);
  let r=clamp((n-t1)/b1+.5,0,1);
  /* cracks: borders of a wobbly cell pattern, only in some areas, of uneven width */
  if(r<1){const g=tx2N(u*1.3+ox*2,v*1.3+oy,sd+3);if(g>tg){const wu=u*fc+ox+.4*(tx2N(u*3.7+oy,v*3.7,sd+5)-.5),wv=v*fc+oy+.4*(tx2N(u*3.7,v*3.7+ox,sd+6)-.5),
    w=wc*(.5+tx2N(u*8+ox,v*8+oy,sd+7)),rc=clamp((w-tx2Cell(wu,wv,sd))/bc+.5,0,1)*clamp((g-tg)/.12,0,1);if(rc>r)r=rc}}
  /* specks: two turned noise layers (no grid look), more of them near the worn patches */
  if(r<1){const ru=u*fs,rv=v*fs,sn=.62*tx2N(c1*ru-s1*rv+oy,s1*ru+c1*rv+ox,sd+4)+.38*tx2N(1.9*(c2*ru-s2*rv)+ox,1.9*(s2*ru+c2*rv)+oy,sd+8),
    rs=clamp((.5+2.2*(sn-.5)+.5*(n-t1)-ts)/bs+.5,0,1);if(rs>r)r=rs}
  d[p]=d[p+1]=d[p+2]=0;d[p+3]=Math.round(r*255)}
 x.putImageData(id,0,0);const o=O.getContext('2d');o.globalCompositeOperation='destination-out';o.imageSmoothingQuality='high';o.drawImage(c,0,0,ow,oh);o.globalCompositeOperation='source-over';tx2Free(c)}
/* renderText with effects. Fill and outline 2 come from the passes (tx2K tells them what to draw; the text is drawn from a copy whose
   outline width is outline 1 + outline 2). Glow, 3D, a changed shadow and the worn look are added afterwards (the old shadow pass is
   switched off on the copy when the shadow is made here). A layer with none of this goes through untouched. */
{const r0=renderText;let own=false;try{own=/^function renderText\(L,q\)\{\s*ensureFont\(L\);/.test(Function.prototype.toString.call(r0))}catch(e){}
 renderText=function(L,q){let E=null,K=null;try{E=tx2Eff(L,q);K=tx2Ctx(L,q)}catch(e){E=K=null}
 let M=L;if(E&&E.s||K&&K.w2>0){M={...L};if(E&&E.s)M.shadow=false;if(K&&K.w2>0)M.strokeW=K.sw+K.o2}
 const K0=tx2K;tx2K=K;let c;try{c=r0(M,q)}finally{tx2K=K0}
 if(!E||!c)return c;
 /* the plain picture is only an in-between step: freed at once when the app's own renderText made it (nobody else holds it then) */
 try{const o=tx2Post(L,c,E);if(own&&o!==c)tx2Free(c);return o}catch(e){console.warn('text effects',e);return c}};
 /* the same function under its page-level name, so renderText(L,q) gives the same picture from anywhere */
 try{window.renderText=renderText}catch(e){}}

/* ----- tech sheet: what the factory should know about a text's look (nothing for plain text) ----- */
function tx2Tech(L){try{if(!L||L.kind!=='text')return'';const g=k=>tx2Get(L,k),a=[],f=g('txFill');
 if(f!=='solid')a.push(TX2FILL[f].st?TX2FILL[f].n.toLowerCase()+' fill':'fade to '+g('txC2').toUpperCase());
 if(g('txO2')>0)a.push('2 outlines');if(g('tx3d')>0)a.push(g('tx3dT')==='long'?'long shadow':'3D');if(g('txGlow')>0)a.push('glow');
 if(L.shadow)a.push('shadow');if(g('txWorn')>0)a.push('worn');return a.length?' · '+a.join(', '):''}catch(e){return''}}

/* ----- print check: soft ink, colour fades and the worn look against the way each text is made ----- */
function tx2Pck(sides,out,add){
 const GRAD={scr:'Screen print uses solid spot colours (one screen each), so a colour fade needs halftone dots: ask your printer for halftones, or use DTG or DTF.',
  htv:'Vinyl comes in solid colours, so a colour fade cannot be cut. Use print and cut vinyl, DTF or DTG.',emb:'Thread comes in solid colours, so a colour fade cannot be stitched. Use one colour, or DTF or DTG.',
  fol:'Foil is one solid metal colour, so a colour fade cannot be made. Use one colour, or DTF or DTG.',gem:'Stones come in solid colours, so a colour fade cannot be set. Use one colour.',
  lsr:'A laser marks the fabric in one tone, so a colour fade cannot be made.',pat:'This kind of patch is made in solid colours, so a colour fade cannot be made. A printed patch can show it.'},
 WORN=new Set(['emb','gem','htv','fol','pat','pnc']),list=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0],
 sharp=o=>{o.txGlow=0;if(o.shadow)o.txShB=0;if(tx2Get(o,'tx3dT')==='long')o.tx3dS=0};
 for(const sd of sides){let n=0;
  for(const L of S.layers){if(!L||L.side!==sd||!L.visible||L.kind!=='text')continue;
   const m=pckMethod(L),fx=typeof pmFxOf==='function'?pmFxOf(L,m):'',printed=m==='pat'&&fx==='printed',Nm=pckCap(pckName(L)),mn=pckPMName(m),g=k=>tx2Get(L,k);
   /* soft ink works where ink or dye goes straight into or onto the fabric; a film that is cut out (print and cut, dark transfer paper) has a hard edge */
   const softOk=m==='dtg'||m==='dtf'||m==='sub'||m==='aop'||m==='htp'&&fx==='light'||printed,film=m==='pnc'||m==='htp';
   const d3=g('tx3d')>0,lng=d3&&g('tx3dT')==='long'&&g('tx3dS')>0,sl=[];if(g('txGlow')>0)sl.push('a glow');if(L.shadow&&g('txShB')>0)sl.push('a soft shadow');if(lng)sl.push('a long shadow that fades out');
   /* the app's own warning about soft parts on dark clothes gets a one-click fix when the soft part is a glow or a changed shadow */
   if(sl.length)for(const it of out)if(it&&it.layerId===L.id&&it.side===sd&&!it.fix&&/soft, see-through parts/.test(String(it.text)))it.fix=pckEdit(L,'Make it sharp',sharp);
   if(sl.length&&!softOk){n++;
    add(sd,L,'warn',`${Nm} has ${list(sl)}. That is soft, see-through ink: it needs DTG, DTF or sublimation. `+(film?`${mn} is a film with a hard cut edge, so the soft part shows the film around it.`
      :`${mn} cannot make it${m==='scr'?' (only as halftone dots, if your printer offers them)':''}, so it comes out with a hard edge or goes missing.`),pckEdit(L,'Make it sharp',sharp))}
   const fade=g('txFill')!=='solid'||(d3&&!lng&&g('tx3dS')>0);
   if(fade&&GRAD[m]&&!printed){n++;add(sd,L,'warn',`${Nm} has a colour fade (${g('txFill')!=='solid'?TX2FILL[g('txFill')].n.toLowerCase()+' fill':'shaded 3D sides'}). ${GRAD[m]}`,
    pckEdit(L,'Use one colour',o=>{o.txFill='solid';if(tx2Get(o,'tx3dT')!=='long')o.tx3dS=0}))}
   if(g('txWorn')>0&&WORN.has(m)&&!printed){n++;add(sd,L,'warn',`${Nm} has the worn look: many tiny specks and cracks that ${mn} cannot make${m==='htv'||m==='pnc'?' or weed':''}. It works with DTG, DTF, screen print and sublimation.`,pckEdit(L,'Remove the worn look',o=>{o.txWorn=0}))}}
  /* "No problems found" for this side is not true any more */
  if(n)for(let i=out.length-1;i>=0;i--){const it=out[i];if(it&&it.side===sd&&!it.layerId&&it.level==='ok'&&/^No problems found/.test(String(it.text)))out.splice(i,1)}}}
/* ----- ready-made looks: tx2Apply(L, name) sets a text layer's look (it does not redraw or record an undo step) ----- */
const TX2P=[['neon','Neon'],['gold3d','Gold 3D'],['chrome','Chrome'],['sunset','Retro sunset'],['varsity','Varsity'],['comic','Comic pop'],['worn','Vintage worn'],['ice','Ice']];
function tx2Hex(v){return typeof v==='string'&&TX2HEX.test(v)?v.toLowerCase():null}
function tx2W(v){const n=+v;return Number.isFinite(n)?Math.round(clamp(n,0,99)*10)/10:0}
/* a colour that glows well: clear and not too dark or too pale */
function tx2Vivid(c){const[r,g,b]=tx2Rgb(c),mx=Math.max(r,g,b),mn=Math.min(r,g,b);return mx>90&&(mx-mn)/mx>.45&&lum01(c)<.85}
/* what a look sets, for a text with the plain colour L.color; w(f) = an outline width that is f of the letter size */
function tx2Look(id,L,w,seed){const c=tx2Hex(L.color)||'#ffffff',light=lum01(c)>=.6;
 switch(id){
  case'neon':{const g=tx2Vivid(c)?c:'#ff2bd6';return{color:g,strokeW:0,txGlow:45,txGlowC:g,txGlowA:80,txCore:true}}
  case'gold3d':return{txFill:'gold',txAng:90,strokeW:w(.018),stroke:'#4a2a00',tx3d:14,tx3dA:60,tx3dC:'#7a4a10',tx3dS:70,tx3dT:'block',shadow:true,txShD:6,txShA:60,txShB:12,txShO:40}
  case'chrome':return{txFill:'chrome',txAng:90,strokeW:w(.022),stroke:'#1d242b',txO2:w(.03),txO2C:'#e9eef2',shadow:true,txShD:5,txShA:70,txShB:16,txShO:50}
  case'sunset':return{txFill:'sunset',txAng:90,strokeW:w(.02),stroke:'#2a0a3d',tx3d:11,tx3dA:45,tx3dC:'#5b1a7a',tx3dS:45,tx3dT:'block'}
  case'varsity':return{strokeW:w(.045),stroke:light?'#14213d':'#ffffff',txO2:w(.045),txO2C:light?'#c8102e':'#14213d'}
  case'comic':return{color:'#ffd23f',strokeW:w(.05),stroke:'#111111',shadow:true,txShD:9,txShA:40,txShB:0,txShC:'#111111',txShO:100}
  case'worn':return{txWorn:50,txSeed:seed}
  case'ice':return{color:'#ffffff',txFill:'linear',txC2:'#4cc4ff',txMid:true,txC3:'#d6f3ff',txAng:90,strokeW:w(.012),stroke:'#2a7fc0',txGlow:20,txGlowC:'#7fdcff',txGlowA:50,txCore:false}}
 return{}}
/* the text's plain colour, outline colour and outline width: what it has now, or (while a look's own values are untouched) what it had before the look */
function tx2Base(L){const cur=[tx2Hex(L.color),tx2Hex(L.stroke),tx2W(L.strokeW)],b=cur.slice(),m=typeof L.txPre==='string'&&TX2PRE.test(L.txPre)?L.txPre.split(','):null;
 if(m)for(let i=0;i<3;i++)if(i<2?cur[i]===m[3+i]:cur[2]===+m[5])b[i]=i<2?m[i]:+m[2];
 return b}
function tx2Wf(L){const sz=Math.max(8,+L.size||110);return f=>clamp(Math.round(sz*f),1,30)}
function tx2Apply(L,name){if(!L||typeof L!=='object'||L.kind!=='text')return false;const nk=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,''),k=nk(name),p=TX2P.find(e=>e[0]===k||nk(e[1])===k);
 if(!p&&k!=='none'&&k!=='noeffects')return false;
 const b=tx2Base(L);Object.assign(L,TX2D);L.shadow=false;if(b[0])L.color=b[0];if(b[1])L.stroke=b[1];if(tx2W(L.strokeW)!==b[2])L.strokeW=b[2];
 if(p)Object.assign(L,tx2Look(p[0],L,tx2Wf(L),1+Math.floor(Math.random()*999)));
 const now=[tx2Hex(L.color),tx2Hex(L.stroke),tx2W(L.strokeW)];
 if(b[0]&&b[1]&&now[0]&&now[1]&&(now[0]!==b[0]||now[1]!==b[1]||now[2]!==b[2]))L.txPre=[...b,...now].join(',');else delete L.txPre;
 return true}
/* which look the text has right now ('' = none of them, or one that was changed by hand) */
function tx2Is(L){const b=tx2Base(L),w=tx2Wf(L),cur={color:tx2Hex(L.color),stroke:tx2Hex(L.stroke),strokeW:tx2W(L.strokeW),shadow:!!L.shadow};for(const k of TX2F)cur[k]=tx2Get(L,k);
 for(const[id]of TX2P){const Q={...TX2D,shadow:false,color:b[0],stroke:b[1],strokeW:b[2]};Object.assign(Q,tx2Look(id,Q,w,cur.txSeed));Q.strokeW=tx2W(Q.strokeW);
  if(Object.keys(cur).every(k=>Q[k]===cur[k]))return id}
 return''}
/* one colour that stands for the fill (for picking a side colour that suits it) */
function tx2FillC(L){const f=tx2Get(L,'txFill'),F=TX2FILL[f],c=tx2Hex(L.color)||'#ffffff';return F.st?F.st[F.st.length>>1][1]:f==='solid'?c:tx2Mix(c,tx2Get(L,'txC2'),.5)}

/* ----- the Effects part of the Selected text pane ----- */
function tx2Dir(a,grad){const i=Math.round(((+a%360)+360)%360/45)%8;
 return(grad?['left to right','top left to bottom right','top to bottom','top right to bottom left','right to left','bottom right to top left','bottom to top','bottom left to top right']
  :['to the right','down and right','down','down and left','to the left','up and left','up','up and right'])[i]}
function tx2Sync(){const L=cur(),box=$('tx2Box');if(!box||!L||L.kind!=='text')return;const g=k=>tx2Get(L,k),f=g('txFill'),lg=g('tx3dT')==='long';
 const set=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
 set('tx2sFill',TX2FILL[f].n);$('tx2GradR').hidden=!(f==='linear'||f==='radial');$('tx2C3R').hidden=!g('txMid');$('tx2AngR').hidden=f==='solid'||f==='radial';$('tx2ReadyN').hidden=!TX2FILL[f].st;
 set('tx2AngW','· '+tx2Dir(g('txAng'),true));
 set('tx2sGlow',g('txGlow')?`On · ${g('txGlow')}%`:'Off');
 set('tx2sO2',g('txO2')?`On · ${g('txO2')}`:'Off');
 set('tx2s3d',g('tx3d')?`${lg?'Long shadow':'Block'} · ${g('tx3d')}%`:'Off');set('tx23dW','· '+tx2Dir(g('tx3dA')));set('tx2ShdL',lg?'Fade out':'Shading (darker sides)');
 set('tx2sSh',L.shadow?(tx2ShDef(L)?'On · classic':g('txShB')?'On · soft':'On · sharp'):'Off');set('tx2ShW','· '+tx2Dir(g('txShA')));
 set('tx2sWorn',g('txWorn')?`On · ${g('txWorn')}%`:'Off');
 let now='';try{now=tx2Is(L)}catch(e){}for(const b of $('tx2Pre').children){if(b.dataset.tx2===now)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')}
 tx2Was={id:L.id,txGlow:g('txGlow'),tx3d:g('tx3d')};tx2ThumbSoon()}
/* the look buttons show the selected text's first letters in its own font and plain colours, on the clothes colour */
function tx2Thumbs(){const L=cur(),pre=$('tx2Pre');if(!pre||!L||L.kind!=='text'||$('txtProps').hidden||!pre.clientWidth)return;
 const t=String(L.text||'').trim().split(/\s+/)[0]||'Aa',smp=glyphs(t).slice(0,3).join('')||'Aa',b=tx2Base(L),sw=Math.round(b[2]*400/Math.max(8,+L.size||110))/10,
  key=[L.font,L.bold,L.italic,smp,b[0],b[1],sw,S.color,fv,pre.clientWidth].join('|');if(tx2Thumbs.k===key)return;tx2Thumbs.k=key;
 const dpr=Math.min(2,devicePixelRatio||1);
 for(const bt of pre.querySelectorAll('button[data-tx2]')){const c=bt.querySelector('canvas');if(!c)continue;const cw=Math.max(30,c.clientWidth||60),ch=Math.max(20,c.clientHeight||36);c.width=Math.round(cw*dpr);c.height=Math.round(ch*dpr);
  const x=c.getContext('2d');x.fillStyle=TX2HEX.test(S.color)?S.color:'#19191b';x.fillRect(0,0,c.width,c.height);
  const P={...TEXT0,text:smp,font:L.font,bold:!!L.bold,italic:!!L.italic,size:40,scale:1,color:b[0]||'#ffffff',stroke:b[1]||'#000000',strokeW:sw,spacing:0};tx2Apply(P,bt.dataset.tx2);if(P.txWorn)P.txSeed=7;
  let r=null;try{r=renderText(P,1)}catch(e){r=null}if(!r||!r.width)continue;const s=Math.min(c.width*.92/r.width,c.height*.92/r.height,dpr*1.2);
  x.imageSmoothingQuality='high';x.drawImage(r,(c.width-r.width*s)/2,(c.height-r.height*s)/2,r.width*s,r.height*s)}}
function tx2ThumbSoon(){cancelAnimationFrame(tx2ThumbSoon.r);tx2ThumbSoon.r=requestAnimationFrame(()=>{try{tx2Thumbs()}catch(e){console.warn(e)}})}
function tx2Do(fn){const L=cur();if(!L||L.kind!=='text')return;fn(L);dirty(L.side);commit();syncProps();syncLayers();syncTools()}
$('tx2Pre').addEventListener('click',e=>{const b=e.target.closest('button[data-tx2]');if(!b)return;const n=(TX2P.find(p=>p[0]===b.dataset.tx2)||[0,''])[1];tx2Do(L=>tx2Apply(L,b.dataset.tx2));toast(n+' look added. Change it in the parts below, or Undo.')});
$('tx2Off').addEventListener('click',()=>tx2Do(L=>tx2Apply(L,'none')));
$('tx2Shuf').addEventListener('click',()=>tx2Do(L=>{const o=tx2Get(L,'txSeed');let v=o;while(v===o)v=1+Math.floor(Math.random()*999);L.txSeed=v;if(!tx2Get(L,'txWorn'))L.txWorn=45}));
$('tx2ShReset').addEventListener('click',()=>tx2Do(L=>{for(const k of['txShD','txShA','txShB','txShC','txShO'])L[k]=TX2D[k];L.shadow=true}));
/* runs after the shared property handler has stored the value */
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.closest||!t.closest('#txtProps'))return;const L=cur();if(!L||L.kind!=='text')return;
 const el=t.closest('[data-p]'),p=el?el.dataset.p:'',g=k=>tx2Get(L,k);
 if(!t.closest('#tx2Box')){if(p==='shadow')syncFields($('tx2Box'),L);tx2Sync();
  /* a ready-made fill hides the text colour: say so, not more than once in a while */
  if(p==='color'&&TX2FILL[g('txFill')].st&&!(Date.now()-(tx2Sync.said||0)<9000)){tx2Sync.said=Date.now();toast(`The ${TX2FILL[g('txFill')].n} fill covers this colour. To use it, open Fill in Effects and choose One colour.`)}
  return}
 if(!p)return;const was=tx2Was&&tx2Was.id===L.id?tx2Was:null,sideC=()=>{const c=tx2FillC(L);return lum01(c)<.12?'#5a5a5a':tx2Mix(c,'#000000',.45)};
 /* a ready-made fill starts in its own direction */
 if(p==='txFill'){const F=TX2FILL[g('txFill')];if(F&&F.ang!=null)L.txAng=F.ang}
 /* glow and 3D get a colour that suits the text the first time they are turned on (only while their colour was never changed) */
 if(p==='txGlow'&&was&&!was.txGlow&&g('txGlow')>0&&g('txGlowC')===TX2D.txGlowC){const c=tx2Hex(L.color);if(c&&tx2Vivid(c))L.txGlowC=c}
 if(p==='tx3d'&&was&&!was.tx3d&&g('tx3d')>0&&g('tx3dC')===TX2D.tx3dC)L.tx3dC=sideC();
 /* changing a setting of a part that is still off turns the part on, so there is always something to see */
 if(/^txSh/.test(p)&&!L.shadow)L.shadow=true;
 if((p==='txGlowC'||p==='txGlowA'||p==='txCore')&&!g('txGlow'))L.txGlow=30;
 if(p==='txO2C'&&!g('txO2'))L.txO2=tx2Wf(L)(.04);
 if((p==='tx3dA'||p==='tx3dC'||p==='tx3dS'||p==='tx3dT')&&!g('tx3d')){L.tx3d=g('tx3dT')==='long'?60:12;if(p!=='tx3dC'&&g('tx3dC')===TX2D.tx3dC)L.tx3dC=sideC()}
 if(p==='txSeed'&&!g('txWorn'))L.txWorn=45;
 dirty(L.side);syncFields($('txtProps'),L);tx2Sync();syncTools()});
{const s0=syncProps;syncProps=function(){s0();try{tx2Sync()}catch(e){console.warn('text effects',e)}}}
{const i0=invalidateText;invalidateText=function(){i0();tx2Thumbs.k='';tx2ThumbSoon()}}
for(const d of document.querySelectorAll('#tx2Box details'))d.addEventListener('toggle',()=>{if(d.open)tx2ThumbSoon()});
/* the look buttons are drawn when they come into view (the Text tab opens) and again when their size changes */
if(window.ResizeObserver)try{new ResizeObserver(()=>tx2ThumbSoon()).observe($('tx2Pre'))}catch(e){}
else window.addEventListener('resize',tx2ThumbSoon);
