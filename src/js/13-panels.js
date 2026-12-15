/* ---------- colour panels (colour blocking): two or three fabric colours on one piece of clothing ----------
   S.blk is null for one colour. Otherwise: n (2 or 3 colours), lay (layout), p1 / p2 (line positions 0..1), ang (degrees),
   shape of the seam line (straight, curve, wave, zigzag) and amt (how strong, -100..100), seam (the look of the seam),
   tc (thread or piping colour, '' = matching thread), back (cont, same, mirr, one), bk1 (colour of a one-colour back),
   c2 / c3 (colours of panels 2 and 3; panel 1 is S.color).
   The panels are painted into each side's base picture with the same shading as one colour. The cached one-colour
   pictures (tplBase, kindTpl) are never changed: panelled pictures are new ones, kept in a small cache of their own. */
const BLK_LAY=['across','vert','chev','yoke','band','stripes','side','sleeves','raglan'],BLK_SHAPE=['straight','curve','wave','zig'],
 BLK_SEAM=['none','single','double','flat','pipe'],BLK_BACK=['cont','same','mirr','one'],BLK_TPL=['yoke','sleeves','raglan'];
const BLK_DEF={n:2,lay:'across',p1:.45,p2:.62,ang:0,shape:'straight',amt:40,seam:'double',tc:'',back:'cont',bk1:0,c2:'#2f5d3a',c3:'#e9c46a'};
/* the layout buttons: some are the same layout with a preset angle or seam shape */
const BLK_BTN=[['across','Straight across',{lay:'across',ang:0,shape:'straight'}],['vert','Up and down',{lay:'vert',ang:0,shape:'straight'}],
 ['diag','Diagonal',{lay:'across',ang:30,shape:'straight'}],['chev','V shape',{lay:'chev',ang:25,shape:'straight'}],
 ['curve','Curve',{lay:'across',ang:0,shape:'curve',amt:45}],['wave','Wave',{lay:'across',ang:0,shape:'wave',amt:50}],
 ['zig','Zigzag',{lay:'across',ang:0,shape:'zig',amt:60}],['yoke','Yoke',{lay:'yoke',ang:0,shape:'straight'}],
 ['band','Bottom band',{lay:'band',ang:0,shape:'straight'}],['stripes','Three stripes',{lay:'stripes',ang:0,shape:'straight'}],
 ['side','Side panels',{lay:'side',ang:0,shape:'straight'}],['sleeves','Sleeves',{lay:'sleeves',ang:0,shape:'straight'}],
 ['raglan','Raglan',{lay:'raglan',ang:0,shape:'straight'}]];
/* starting line positions of each layout: [two colours, three colours] */
const BLK_POS={across:[[.45,.62],[.36,.62]],vert:[[.5,.66],[.36,.64]],chev:[[.42,.62],[.36,.6]],yoke:[[.24,.6],[.24,.6]],band:[[.8,.9],[.74,.87]],
 stripes:[[.32,.46],[.32,.46]],side:[[.55,.7],[.55,.7]],sleeves:[[.62,.8],[.62,.8]],raglan:[[.62,.8],[.62,.8]]};
const BLK_LN={across:'straight across',vert:'up and down',chev:'V shape',yoke:'yoke',band:'bottom band',stripes:'three stripes across',side:'side panels',sleeves:'contrast sleeves',raglan:'contrast raglan sleeves'};
const BLK_SN={none:'no visible stitching',single:'single stitch',double:'double stitch (twin needle)',flat:'flatlock',pipe:'piping'};
const BLK_BN={cont:'continues around',same:'same as the front',mirr:'mirror of the front',one:'one colour'};
const BLK={st:null,cache:[],pool:[],ss:new WeakMap(),rc:new WeakMap(),grid:new WeakMap(),tg:new WeakMap(),sl:new WeakMap(),ids:new WeakMap(),nid:0,pc:null,last:null,iconN:0,pat:null,lim:false};
const blkHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
/* the largest angle (degrees) of each layout: the sliders and the stored value use the same limit */
const BLK_AR={chev:45,side:20,vert:30},blkAr=lay=>BLK_AR[lay]||45;
/* untrusted data (projects, history, undo): known words only, numbers clamped, colours checked */
function blkClean(v){
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 const n=+v.n===3?3:+v.n===2?2:0;if(!n)return null;
 const en=(a,x,d)=>typeof x==='string'&&a.includes(x)?x:d,nm=(x,lo,hi,d)=>typeof x==='number'&&isFinite(x)?Math.min(hi,Math.max(lo,x)):d,r3=x=>Math.round(x*1000)/1000;
 let p1=r3(nm(v.p1,0,1,BLK_DEF.p1)),p2=r3(nm(v.p2,0,1,BLK_DEF.p2));if(p2<p1)[p1,p2]=[p2,p1];
 const lay=en(BLK_LAY,v.lay,'across'),ar=blkAr(lay);
 return{n,lay,p1,p2,ang:Math.round(nm(v.ang,-ar,ar,0)),shape:en(BLK_SHAPE,v.shape,'straight'),amt:Math.round(nm(v.amt,-100,100,40)),
  seam:en(BLK_SEAM,v.seam,'double'),tc:blkHex(v.tc)?v.tc.toLowerCase():'',back:en(BLK_BACK,v.back,'cont'),bk1:Math.round(nm(v.bk1,0,n-1,0)),
  c2:blkHex(v.c2)?v.c2.toLowerCase():BLK_DEF.c2,c3:blkHex(v.c3)?v.c3.toLowerCase():BLK_DEF.c3}}
const blkId=o=>{if(!o)return 0;let i=BLK.ids.get(o);if(!i){i=++BLK.nid;BLK.ids.set(o,i)}return i};
/* an outline seen at a quarter of the size (a 256 x 320 canvas): top and bottom of each column, left and right of each row
   (in picture px), and which cells are solid (m) */
function blkGridOf(c){const GW=256,GH=320,d=c.getContext('2d').getImageData(0,0,GW,GH).data,m=new Uint8Array(GW*GH);
 const ct=new Int16Array(GW).fill(-1),cb=new Int16Array(GW).fill(-1),rl=new Int16Array(GH).fill(-1),rr=new Int16Array(GH).fill(-1);let x0=GW,x1=-1,y0=GH,y1=-1;
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(d[(j*GW+i)*4+3]>110){m[j*GW+i]=1;if(ct[i]<0)ct[i]=j;cb[i]=j;if(rl[j]<0)rl[j]=i;rr[j]=i;if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}
 const sx=W/GW,sy=H/GH;return x1<0?{GW,GH,sx,sy,ct,cb,rl,rr,m,ok:false,x0:200,x1:W-200,y0:200,y1:H-60}:{GW,GH,sx,sy,ct,cb,rl,rr,m,ok:true,x0:x0*sx,x1:(x1+1)*sx,y0:y0*sy,y1:(y1+1)*sy}}
function blkGrid(mask){let q=BLK.grid.get(mask);if(q)return q;const c=cv(256,320);c.getContext('2d').drawImage(mask,0,0,256,320);q=blkGridOf(c);BLK.grid.set(mask,q);return q}
/* ready-made shapes, on the same small grid: the clothes without hood or collar (top and bottom of each column), the body alone
   (no sleeves either: left and right of each row) and the sleeves alone */
function blkTplG(mask,g){let o=BLK.tg.get(mask);if(o&&o.g===g)return o;const SL=blkSleeves(g),hc=x=>{if(g.hood)x.fill(hoodPath(g));if(g.nk==='mock')x.fill(collarPath(g))};
 const mk=f=>{const c=cv(256,320),x=c.getContext('2d');x.drawImage(mask,0,0,256,320);x.setTransform(256/W,0,0,320/H,0,0);f(x);return blkGridOf(c)};
 o={g,col:mk(x=>{x.globalCompositeOperation='destination-out';hc(x)}),body:mk(x=>{x.globalCompositeOperation='destination-out';if(SL)x.fill(SL.both);hc(x)}),
  slv:SL?mk(x=>{x.globalCompositeOperation='destination-in';x.fill(SL.both)}):null};BLK.tg.set(mask,o);return o}
/* the run of solid cells in row j that holds column i0 (or the nearest solid cell): the body without sleeves hanging beside it */
function blkRun(q,j,i0){if(j<0||j>=q.GH)return null;const m=q.m,o=j*q.GW;let i=Math.max(0,Math.min(q.GW-1,Math.round(i0)));
 if(!m[o+i]){let f=-1;for(let d=1;d<q.GW/6;d++){if(i-d>=0&&m[o+i-d]){f=i-d;break}if(i+d<q.GW&&m[o+i+d]){f=i+d;break}}if(f<0)return null;i=f}
 let l=i,r=i;while(l>0&&m[o+l-1])l--;while(r<q.GW-1&&m[o+r+1])r++;return[l*q.sx,(r+1)*q.sx]}
/* the frame of one side: centre, top (shoulder line), bottom, half body width, px per cm (k), the neck (front),
   tw / bw (half widths where the top is the shoulder line and the bottom is the hem) and arm (where the body is measured
   for lines that run up and down: the armpit) */
function blkFrame(mask,g,sd,s){const q=blkGrid(mask);
 if(g){const P=g.pts,n=P.length,T=blkTplG(mask,g);
  return{q,b:T.col,rb:T.body,sv:T.slv,g,cx:512,top:g.Y(0),bot:g.Y(g.L),hw:g.C/2*g.s,hx:Math.max(40,512-q.x0,q.x1-512),k:g.s,est:false,arm:P[n-2][1],
   tw:.95*Math.abs(512-P[1][0]),bw:.92*g.hemW/2*g.s,band:g.bandPx||0,vb:0,
   nk:sd==='front'?{y:g.hood?g.Y(11.2*g.k):g.Y(g.fnd),y0:P[0][1],w:g.Nw/2*g.s,v:g.hood||g.nk==='v'}:null}}
 /* photos and outlines saved from photos: the body is measured on rows near the hem (long sleeves hang beside the body higher up) */
 const H0=Math.max(1,q.y1-q.y0),rs=[];let cx=(q.x0+q.x1)/2,hw=(q.x1-q.x0)/4;
 if(q.ok){for(const f of[.7,.74,.78,.82,.86,.9]){const r=blkRun(q,Math.floor((q.y0+f*H0)/q.sy),cx/q.sx);if(r)rs.push(r)}
  if(rs.length){rs.sort((a,b)=>(a[1]-a[0])-(b[1]-b[0]));const r=rs[rs.length>>1];cx=(r[0]+r[1])/2;hw=Math.max(20,(r[1]-r[0])/2)}}
 const k=s>0?s:Math.max(2,hw/26),F={q,b:null,rb:null,sv:null,g:null,cx,top:q.y0,bot:q.y1,hw,hx:Math.max(40,cx-q.x0,q.x1-cx),k,est:!(s>0),arm:q.y0+.3*H0,tw:.85*hw,bw:.85*hw,band:0,nk:null,vb:q.y1-.1*H0};
 /* lines up and down are measured down to the lowest row that still has the full body width: below it a hem photographed
    at a slight slant (or a narrower rib band) cuts the rows short */
 if(q.ok)for(let y=q.y1-2;y>q.y1-.25*H0;y-=q.sy){const r=blkRun(q,Math.floor(y/q.sy),cx/q.sx);if(r&&r[1]-r[0]>=1.9*hw){F.vb=y;break}}
 /* the sleeves of a photo are guessed: the columns outside the body (a little wider than the body, for photos taken at a slant) */
 if(q.ok){const ct=new Int16Array(q.GW).fill(-1),cb=new Int16Array(q.GW).fill(-1);let n=0;
  for(let i=0;i<q.GW;i++)if(q.ct[i]>=0&&Math.abs((i+.5)*q.sx-cx)>1.12*hw){ct[i]=q.ct[i];cb[i]=q.cb[i];n++}if(n>2)F.sv={GW:q.GW,sx:q.sx,sy:q.sy,ct,cb}}
 /* the neck of a photo is not known: a guess from the shoulder line (a hood opening goes deeper) */
 if(sd==='front'&&q.ok){const ts=[];for(let d=.6*hw;d<=.85*hw;d+=6)for(const x of[cx-d,cx+d]){const t=blkTopAt(F,x);if(t===t)ts.push(t)}
  if(ts.length){ts.sort((a,b)=>a-b);const y0=ts[ts.length>>1],hood=!!(S.info&&S.info.hood===1);F.nk={y:y0+(hood?11.2:8.5)*k,y0,w:.36*hw,v:hood}}}
 return F}
function blkTopAt(F,x){const q=F.b||F.q,i=Math.floor(x/q.sx);if(i<0||i>=q.GW||q.ct[i]<0)return NaN;let t=q.ct[i]*q.sy;const n=F.nk;
 if(n){const d=Math.abs(x-F.cx)/n.w;if(d<1)t=Math.max(t,n.y0+(n.y-n.y0)*(n.v?1-d:1-d*d))}return t}
function blkBotAt(F,x){const q=F.b||F.q,i=Math.floor(x/q.sx);if(i<0||i>=q.GW||q.cb[i]<0)return NaN;return(q.cb[i]+1)*q.sy-F.band}
/* the body's left and right edge at height y: ready-made shapes without the sleeves; photos: the part around the middle */
function blkRowAt(F,y){if(F.rb){const q=F.rb,j=Math.floor(y/q.sy);if(j<0||j>=q.GH||q.rl[j]<0)return null;return[q.rl[j]*q.sx,(q.rr[j]+1)*q.sx]}
 return blkRun(F.q,Math.floor(y/F.q.sy),F.cx/F.q.sx)}
/* how the seam line moves away from a straight line at distance d (px) from its middle */
function blkShapeF(F,b,amt,R){const a=amt/100,k=F.k;
 if(!a)return()=>0;
 if(b.shape==='curve')return d=>a*14*k*Math.cos(Math.PI/2*Math.min(1,Math.abs(d)/R));
 if(b.shape==='wave'){const L=20*k;return d=>a*5*k*Math.cos(2*Math.PI*d/L)}
 if(b.shape==='zig'){const L=10*k;return d=>{const u=d/L;return a*4*k*(4*Math.abs(u-Math.floor(u)-.5)-1)}}
 return()=>0}
const blkSlope=(b,amt)=>{const a=Math.abs(amt)/100;return b.shape==='wave'?a*1.58:b.shape==='zig'?a*1.6:b.shape==='curve'?a*.75:0};
const blkFam=lay=>lay==='vert'?'v':lay==='side'?'s':'h';
/* number of seam lines across the body (side panels: one pair) */
const blkNL=(b,lay)=>lay==='stripes'?2:lay==='yoke'||lay==='side'?1:lay==='sleeves'||lay==='raglan'?(b.n===3?1:0):b.n===3?2:1;
/* why a layout cannot be used on this shape ('' = it can) */
function blkWhy(lay,kind,g){
 if(!BLK_TPL.includes(lay))return'';
 if(kind!=='t'||!g)return'they need a ready-made shape (a photo outline does not show where the sleeves are sewn on).';
 if(lay==='yoke')return'';
 if(!g.hasS)return'this shape has no sleeves.';
 if(g.dol)return'batwing sleeves have no sleeve seam.';
 if(lay==='raglan'&&!g.raglan)return'it needs raglan sleeves (choose them in the shape maker).';
 if(lay==='sleeves'&&g.raglan)return'this shape has raglan sleeves: use Raglan.';
 return''}
/* a line across the body at position p cuts a strip thinner than 3 cm off a sleeve (sleeves are their own pieces; on photos they are a guess) */
function blkSlvBad(F,b,e,p){const sv=F.sv;if(!sv)return false;const mm=2.9*F.k,T=Math.tan(e.ang*DEG),f=blkShapeF(F,b,e.amt,Math.max(F.hw*1.15,F.hx)),yc=F.top+p*(F.bot-F.top),ch=e.lay==='chev';
 for(const sg of[-1,1]){let cross=false,dA=0,dB=0;
  for(let i=0;i<sv.GW;i++){if(sv.ct[i]<0)continue;const x=(i+.5)*sv.sx,d=x-F.cx;if(d*sg<=0)continue;
   const ly=yc+(ch?-T*Math.abs(d):T*d)+f(d),t=sv.ct[i]*sv.sy,bt=(sv.cb[i]+1)*sv.sy;
   if(ly>t&&ly<bt)cross=true;if(ly>t)dA=Math.max(dA,Math.min(ly,bt)-t);if(ly<bt)dB=Math.max(dB,bt-Math.max(ly,t))}
  if(cross&&(dA<mm||dB<mm))return true}
 return false}
/* the line positions, angle and curve actually used: every panel stays at least 3 cm wide (finished), measured on the front.
   Lines across: 3 cm below the shoulder line and neck (where the top is the shoulder) and 3 cm above the hem or rib band (where the
   bottom is the hem); they also keep 3 cm from the lowest and highest point of each sleeve they cross.
   Lines up and down: 3 cm inside the body (without the sleeves) at every height from the armpit to the hem. */
function blkEff(F,b,lay){const nl=blkNL(b,lay),fam=blkFam(lay),k=F.k,mm=3*k,e={lay,fam,nl,p1:b.p1,p2:b.p2,ang:b.ang,amt:b.shape==='straight'?0:b.amt,lim:[0,1,0],cut:false,tight:false,slv:false,slvMv:false};
 if(!nl)return e;
 const ys=Math.max(1,F.bot-F.top),mid=(F.top+F.bot)/2;let LO=0,HI=1,G=0;
 for(let it=0;it<40;it++){
  const T=Math.tan(e.ang*DEG),gap=mm*Math.hypot(1,Math.abs(T)+blkSlope(b,e.amt));let lo=-1e9,hi=1e9,span;
  if(fam==='h'){const R=Math.max(F.hw*1.15,F.hx),f=blkShapeF(F,b,e.amt,R),ch=lay==='chev',o=d=>(ch?-T*Math.abs(d):T*d)+f(d);
   for(let x=F.cx-F.tw;x<=F.cx+F.tw;x+=6){const t=blkTopAt(F,x);if(t===t)lo=Math.max(lo,t+mm-o(x-F.cx))}
   for(let x=F.cx-F.bw;x<=F.cx+F.bw;x+=6){const bt=blkBotAt(F,x);if(bt===bt)hi=Math.min(hi,bt-mm-o(x-F.cx))}
   span=ys;if(lo>-1e8)lo=(lo-F.top)/span;else lo=0;if(hi<1e8)hi=(hi-F.top)/span;else hi=1}
  else{const f=blkShapeF(F,b,e.amt,ys/2*1.1),wmin=F.g?0:1.4*F.hw;
   for(let y=F.arm,yb=F.g?F.bot-F.band-k:F.vb;y<=yb;y+=6){const r=blkRowAt(F,y);if(!r||r[1]-r[0]<wmin)continue;const t=y-mid,o=T*t+f(t);
    if(fam==='v'){lo=Math.max(lo,r[0]+mm-o);hi=Math.min(hi,r[1]-mm-o)}else{lo=Math.max(lo,mm/2-o);hi=Math.min(hi,Math.min(r[1]-F.cx,F.cx-r[0])-mm-o)}}
   if(fam==='v'){span=2*F.hw;lo=lo>-1e8?(lo-F.cx+F.hw)/span:0;hi=hi<1e8?(hi-F.cx+F.hw)/span:1}else{span=F.hw;lo=lo>-1e8?Math.max(0,lo/span):0;hi=hi<1e8?Math.max(0,hi/span):1}}
  const g=nl>1?gap/span:0;
  if(hi-lo>=g||(!e.ang&&!e.amt)||it===39){
   if(hi-lo<g){e.tight=true;const m=(lo+hi)/2;e.lim=[m-g/2,m+g/2,g];e.p1=m-g/2;e.p2=m+g/2;break}
   e.lim=[lo,hi,g];LO=lo;HI=hi;G=g;if(nl>1){e.p1=clamp(e.p1,lo,hi-g);e.p2=clamp(e.p2,e.p1+g,hi)}else e.p1=clamp(e.p1,lo,hi);break}
  e.ang=Math.trunc(e.ang*.85);e.amt=Math.trunc(e.amt*.85);e.cut=true}
 if(fam==='s'){e.p1=Math.max(0,e.p1);e.lim[0]=Math.max(0,e.lim[0]);e.lim[1]=Math.max(0,e.lim[1])}
 /* a line that would leave a thin strip on a sleeve moves to the nearest place that does not (in 2.5 mm steps, up to 15 cm) */
 if(F.sv&&fam==='h'&&!e.tight&&!BLK_TPL.includes(lay)){
  const fix=(p,lo,hi)=>{if(!blkSlvBad(F,b,e,p))return p;const st=.25*k/ys;
   for(let i=1;i<=60;i++)for(const q of[p-i*st,p+i*st])if(q>=lo&&q<=hi&&!blkSlvBad(F,b,e,q)){e.slvMv=true;return q}
   e.slv=true;return p};
  if(nl>1){e.p1=fix(e.p1,LO,e.p2-G);e.p2=fix(e.p2,e.p1+G,HI)}else e.p1=fix(e.p1,LO,HI)}
 e.p1=Math.round(e.p1*1000)/1000;e.p2=Math.round(e.p2*1000)/1000;return e}
/* sample positions along a line (every 8 px, plus the corners of a zigzag and the middle) */
function blkDs(F,b,e,a,z){const s=[];for(let d=a;d<z;d+=8)s.push(d);s.push(z);
 if(b.shape==='zig'&&e.amt){const L=5*F.k;for(let m=Math.ceil(a/L);m*L<=z;m++)s.push(m*L)}
 if(a<0&&z>0)s.push(0);return[...new Set(s)].sort((p,q)=>p-q)}
function blkHLine(F,b,e,p){const T=Math.tan(e.ang*DEG),f=blkShapeF(F,b,e.amt,Math.max(F.hw*1.15,F.hx)),yc=F.top+p*(F.bot-F.top),ch=e.lay==='chev';
 return blkDs(F,b,e,-60-F.cx,W+60-F.cx).map(d=>[F.cx+d,yc+(ch?-T*Math.abs(d):T*d)+f(d)])}
/* a line that runs up and down; x0 is its place at mid height, sg=-1 turns the slant and the shape the other way (left side panel) */
function blkVLine(F,b,e,x0,sg){const mid=(F.top+F.bot)/2,T=Math.tan(e.ang*DEG),f=blkShapeF(F,b,e.amt,Math.max(1,F.bot-F.top)/2*1.1);
 return blkDs(F,b,e,-60-mid,H+60-mid).map(t=>[x0+sg*(T*t+f(t)),mid+t])}
function blkPoly(pts){const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));return p}
function blkBelow(pts){const p=blkPoly(pts),a=pts[0],z=pts[pts.length-1];p.lineTo(z[0],5000);p.lineTo(a[0],5000);p.closePath();return p}
function blkRight(pts){const p=blkPoly(pts),a=pts[0],z=pts[pts.length-1];p.lineTo(5000,z[1]);p.lineTo(5000,a[1]);p.closePath();return p}
function blkBetween(l,r){const p=blkPoly(l);for(let i=r.length-1;i>=0;i--)p.lineTo(r[i][0],r[i][1]);p.closePath();return p}
/* the two sleeves of a ready-made shape, cut along its own sleeve seam: l (left in the picture), r and both (null when there are none) */
function blkSleeves(g){if(!g.hasS||g.dol)return null;let o=BLK.sl.get(g);if(o)return o;const P=g.pts,u=v=>v*g.k*g.s,p=new Path2D(),A=P[4],I=P[3];
 let dx=I[0]-A[0],dy=I[1]-A[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const E=[A[0]+dx*900,A[1]+dy*900];
 if(g.raglan){const n0=P[0],sx=n0[0]+u(1.2),sy=n0[1]+u(1.4);p.moveTo(sx,-80);p.lineTo(sx,sy);p.quadraticCurveTo(g.X(-g.Nw/2-(g.C/2-g.Nw/2)*.3),g.Y(g.AD*.6),A[0],A[1])}
 else{const S1=P[1];p.moveTo(S1[0],-80);p.lineTo(S1[0],S1[1]);p.quadraticCurveTo(S1[0]+(g.sl==='cuff'||g.drop?u(2.6):-u(.4)),(S1[1]+A[1])/2,A[0],A[1])}
 p.lineTo(E[0],E[1]);p.lineTo(-1200,E[1]);p.lineTo(-1200,-80);p.closePath();
 const r=new Path2D(),q=new Path2D();r.addPath(p,new DOMMatrix([-1,0,0,1,W,0]));q.addPath(p);q.addPath(r);o={l:p,r,both:q};BLK.sl.set(g,o);return o}
function blkSleeve(g){const o=blkSleeves(g);return o?o.both:null}
/* the sleeve seams as lines (both sides), ordered so the stitching lies on the body */
function blkArm(g){const P=g.pts,u=v=>v*g.k*g.s,A=P[4];let a,c;
 if(g.raglan){const n0=P[0];a=[n0[0]+u(1.2),n0[1]+u(1.4)];c=[g.X(-g.Nw/2-(g.C/2-g.Nw/2)*.3),g.Y(g.AD*.6)]}
 else{a=[P[1][0],P[1][1]];c=[P[1][0]+(g.sl==='cuff'||g.drop?u(2.6):-u(.4)),(P[1][1]+A[1])/2]}
 const l=[];for(let i=0;i<=28;i++){const t=i/28,s=1-t;l.push([s*s*a[0]+2*s*t*c[0]+t*t*A[0],s*s*a[1]+2*s*t*c[1]+t*t*A[1]])}l.reverse();
 return[l,blkMirL(l,W/2)]}
const blkMirL=(pts,c)=>pts.map(q=>[2*c-q[0],q[1]]).reverse();
/* which panel colour is at a point */
function blkAt(fills,x,y){const c=BLK.pc||(BLK.pc=cv(2,2).getContext('2d'));for(let i=fills.length-1;i>=0;i--){const f=fills[i];if(f.c&&!c.isPointInPath(f.c,x,y))continue;if(!f.p||c.isPointInPath(f.p,x,y))return f.i}return 0}
/* one side's plan: colour fills (painted in order; c = only inside this outline), seam lines across the body, sleeve seams,
   where body seams do not show, and (back in one colour) sl = lines that show only inside slc (the sleeves) */
function blkPlanOf(F,b,e,front,hc,one){
 const fills=[{i:one?b.bk1:0,p:null}],lines=[],arm=[],eL=[],n=b.n,lay=e.lay,g=F.g;let erase=null;
 const addE=p=>{if(!erase)erase=new Path2D();erase.addPath(p);eL.push(p)},H1=p=>blkHLine(F,b,e,p);
 if(!one){
  if(lay==='across'||lay==='chev'||lay==='band'||lay==='stripes'){const a=H1(e.p1);fills.push({i:1,p:blkBelow(a)});lines.push(a);
   if(e.nl>1){const c=H1(e.p2);fills.push({i:lay==='stripes'&&n===2?0:2,p:blkBelow(c)});lines.push(c)}}
  else if(lay==='vert'){const x0=p=>F.cx-F.hw+p*2*F.hw,a=blkVLine(F,b,e,x0(e.p1),1);fills.push({i:1,p:blkRight(a)});lines.push(a);
   if(e.nl>1){const c=blkVLine(F,b,e,x0(e.p2),1);fills.push({i:2,p:blkRight(c)});lines.push(c)}}
  else if(lay==='side'){const w=e.p1*F.hw,l=blkVLine(F,b,e,F.cx-w,-1),r=blkVLine(F,b,e,F.cx+w,1);fills[0].i=1;if(n===3)fills.push({i:2,p:blkRight(r)});fills.push({i:0,p:blkBetween(l,r)});lines.push(l,r.slice().reverse())}
  else if(lay==='yoke'){const a=H1(e.p1);fills[0].i=1;fills.push({i:0,p:blkBelow(a)});lines.push(a)}
  else if(e.nl){const a=H1(e.p1);fills.push({i:2,p:blkBelow(a)});lines.push(a)}}
 if(hc==null)hc=blkAt(fills,F.cx,(F.nk?F.nk.y:F.top+.06*(F.bot-F.top))+4);
 const sl=g&&BLK_TPL.includes(lay)?blkSleeve(g):null;
 if(sl){fills.push({i:lay==='yoke'?(n===3?2:0):1,p:sl});addE(sl);arm.push(...blkArm(g))}
 /* lines up and down end at the sleeve seams: each sleeve takes the colour of the body next to its armpit */
 const SL=g&&!one&&(lay==='vert'||lay==='side')?blkSleeves(g):null;
 if(SL){const A=g.pts[g.pts.length-2],d=2*g.k*g.s;fills.push({i:blkAt(fills,A[0]+d,A[1]+d),p:SL.l},{i:blkAt(fills,W-A[0]-d,A[1]+d),p:SL.r});addE(SL.both)}
 if(g&&(g.hood||g.nk==='mock')){const hp=g.hood?hoodPath(g):collarPath(g);fills.push({i:hc,p:hp});addE(hp)}
 if(front&&g&&!g.hood&&lay==='vert')addE(neckHole(g));
 return{fills,lines,arm,erase,eL,hc,sl:null,slc:null}}
function blkMir(P,c){const m=new DOMMatrix([-1,0,0,1,2*c,0]),mp=p=>{if(!p)return p;const q=new Path2D();q.addPath(p,m);return q};
 return{fills:P.fills.map(f=>({i:f.i,p:mp(f.p),c:mp(f.c)})),lines:P.lines.map(l=>blkMirL(l,c)),arm:P.arm.map(l=>blkMirL(l,c)),erase:mp(P.erase),eL:P.eL.map(mp),hc:P.hc,
  sl:P.sl?P.sl.map(l=>blkMirL(l,c)):null,slc:mp(P.slc)}}
/* both sides. The back of the picture is seen from behind: a point x on the front's outline meets W-x on the back's,
   so "continue around" is the front mirrored about the middle of the picture (the lines meet at the side seams in 3D).
   A back in one colour keeps the sleeves of ready-made shapes as they are on the front (a sleeve is one sewn tube). */
function blkPlans(Ff,Fb,b,e){const pf=blkPlanOf(Ff,b,e,true,null,false),hc=pf.hc;let pb;
 if(b.back==='one'){pb=blkPlanOf(Fb,b,e,false,hc,true);const SL=Ff.g&&!BLK_TPL.includes(e.lay)?blkSleeves(Ff.g):null;
  if(SL){const c=blkMir(blkPlanOf(Ff,b,e,false,hc,false),W/2);for(const f of c.fills)pb.fills.push({i:f.i,p:f.p,c:SL.both});
   if(e.fam==='h'){pb.sl=c.lines;pb.slc=SL.both}}}
 else if(b.back==='same')pb=blkPlanOf(Fb,b,e,false,hc,false);
 else if(b.back==='mirr')pb=blkMir(blkPlanOf(Fb,b,e,false,hc,false),Fb.cx);else pb=blkMir(blkPlanOf(Ff,b,e,false,hc,false),W/2);
 return{front:pf,back:pb}}
/* ---- seam looks ---- */
function blkNorm(pts){const n=pts.length,o=[];for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],c=pts[Math.min(n-1,i+1)];let tx=c[0]-a[0],ty=c[1]-a[1];const l=Math.hypot(tx,ty)||1;o.push([-ty/l,tx/l])}return o}
function blkOffs(pts,d){const N=blkNorm(pts);return pts.map((q,i)=>[q[0]+N[i][0]*d,q[1]+N[i][1]*d])}
function blkResample(pts,st){const o=[pts[0]];let carry=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],c=pts[i],l=Math.hypot(c[0]-a[0],c[1]-a[1]);let t=st-carry;
 while(t<=l){o.push([a[0]+(c[0]-a[0])*t/l,a[1]+(c[1]-a[1])*t/l]);t+=st}carry=l-(t-st)}return o}
function blkThread(x,pts,tc,sc){const p=blkPoly(pts);x.save();x.lineJoin='round';x.setLineDash([9*sc,7*sc]);x.lineWidth=2.2*sc;
 if(!tc){x.strokeStyle='rgba(0,0,0,.30)';x.stroke(p);x.translate(0,1.6*sc);x.strokeStyle='rgba(255,255,255,.16)';x.stroke(p)}
 else{x.save();x.translate(.7*sc,1.1*sc);x.strokeStyle='rgba(0,0,0,.30)';x.stroke(p);x.restore();x.globalAlpha=.92;x.strokeStyle=tc;x.stroke(p)}x.restore()}
function blkGroove(x,pts,sc){const p=blkPoly(pts);x.save();x.lineJoin='round';x.lineWidth=2.4*sc;x.strokeStyle='rgba(0,0,0,.32)';x.stroke(p);x.translate(0,1.5*sc);x.lineWidth=1.2*sc;x.strokeStyle='rgba(255,255,255,.12)';x.stroke(p);x.restore()}
/* multiply a picture by the clothes' shading where the picture is (piping cords get the same folds as the fabric) */
/* the clothes' shading, only inside the clothes (made once per shading picture) */
function blkSS(shade,mask){let o=BLK.ss.get(shade);if(o&&o.m===mask)return o.c;const c=cv(W,H),x=c.getContext('2d');x.drawImage(shade,0,0);x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);BLK.ss.set(shade,{m:mask,c});return c}
/* the outline of a thick line with round joins, as a path to fill or clip with (every part turns the same way) */
function blkRibbon(p,l,r){for(let i=0;i<l.length;i++){const a=l[i];p.moveTo(a[0]+r,a[1]);p.arc(a[0],a[1],r,0,2*Math.PI,true);if(i+1>=l.length)break;
  const c=l[i+1];let dx=c[0]-a[0],dy=c[1]-a[1];const d=Math.hypot(dx,dy);if(!d)continue;const nx=-dy/d*r,ny=dx/d*r;
  p.moveTo(a[0]+nx,a[1]+ny);p.lineTo(c[0]+nx,c[1]+ny);p.lineTo(c[0]-nx,c[1]-ny);p.lineTo(a[0]-nx,a[1]-ny);p.closePath()}return p}
/* keep drawing off the parts in L (sleeves, hood, neck opening): one clip per part */
function blkOut(x,L){for(const p of L){const q=new Path2D();q.rect(-6000,-6000,12000,12000);q.addPath(p);x.clip(q,'evenodd')}}
function blkLook(x,list,b,F,shade,sc){if(!list.length)return;const k=F.k,tc=b.tc;
 if(b.seam==='pipe'){const wd=Math.max(.45*k,5*sc);
  /* the cord's shadow: two soft strokes (no blur, so it stays fast while dragging) */
  x.save();x.lineJoin='round';x.lineCap='round';for(const l of list){const sp=blkPoly(blkOffs(l,wd*.45));x.strokeStyle='rgba(0,0,0,.10)';x.lineWidth=wd*1.5;x.stroke(sp);x.strokeStyle='rgba(0,0,0,.16)';x.lineWidth=wd*.9;x.stroke(sp)}
  /* the cord: its colour, then the clothes' shading on it, inside the cord's outline (no extra canvas, so nothing waits) */
  const cp=new Path2D();for(const l of list)blkRibbon(cp,l,wd/2);x.clip(cp);x.fillStyle=tc||'#f2f2f2';x.fillRect(0,0,W,H);
  x.globalCompositeOperation='multiply';x.drawImage(shade,0,0);x.restore();
  x.save();x.lineJoin='round';for(const l of list){x.lineWidth=1.1*sc;x.strokeStyle='rgba(0,0,0,.35)';x.stroke(blkPoly(blkOffs(l,wd/2)));x.stroke(blkPoly(blkOffs(l,-wd/2)));
   x.lineWidth=Math.max(1,wd*.22);x.strokeStyle='rgba(255,255,255,.30)';x.stroke(blkPoly(blkOffs(l,-wd*.18)))}x.restore();return}
 if(b.seam==='flat'){const w=Math.max(.7*k,8*sc),st=Math.max(.25*k,3*sc);x.save();x.lineJoin='round';
  for(const l of list){x.lineWidth=w;x.strokeStyle='rgba(0,0,0,.07)';x.stroke(blkPoly(l));
   const r=blkResample(l,st),N=blkNorm(r),z=r.map((q,i)=>{const s=(i%2?1:-1)*w*.45;return[q[0]+N[i][0]*s,q[1]+N[i][1]*s]}),zp=blkPoly(z);
   x.lineWidth=1.3*sc;x.save();x.translate(.6*sc,1*sc);x.strokeStyle='rgba(0,0,0,.30)';x.stroke(zp);x.restore();x.strokeStyle=tc||'rgba(255,255,255,.22)';x.stroke(zp);
   x.lineWidth=1*sc;x.strokeStyle=tc||'rgba(0,0,0,.25)';for(const s of[-1,1])x.stroke(blkPoly(blkOffs(l,s*w/2)))}x.restore();return}
 const d1=Math.max(.3*k,3.5*sc),d2=d1+Math.max(.64*k,5*sc);
 for(const l of list){blkGroove(x,l,sc);blkThread(x,blkOffs(l,d1),tc,sc);if(b.seam==='double')blkThread(x,blkOffs(l,d2),tc,sc)}}
/* seams go on top of the clothes only ('source-atop' keeps the soft edge of the outline as it is) */
function blkSeams(x,P,b,F,shade,sc){const sl=P.sl&&P.sl.length;if(b.seam==='none'||(!P.lines.length&&!P.arm.length&&!sl))return;
 x.save();x.globalCompositeOperation='source-atop';
 if(P.lines.length){x.save();if(P.eL.length)blkOut(x,P.eL);blkLook(x,P.lines,b,F,shade,sc);x.restore()}
 if(sl){x.save();x.clip(P.slc);blkLook(x,P.sl,b,F,shade,sc);x.restore()}
 blkLook(x,P.arm,b,F,shade,sc);x.restore()}
/* a photo recoloured to one colour (kept per photo, a few colours) */
function blkRc(r,col){let m=BLK.rc.get(r);if(!m)BLK.rc.set(r,m=new Map());let c=m.get(col);if(c){m.delete(col);m.set(col,c);return c}
 c=recolor(r,col);m.set(col,c);if(m.size>4)m.delete(m.keys().next().value);return c}
/* the base picture of one side. src: mask and shade, plus r (the photo) for the photo look; keep: panel 1 keeps the photo's own colours */
function blkPaint(src,P,cols,b,F,sc,reuse){const c=reuse||cv(W,H),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;
 if(src.r){/* each panel is a recoloured copy of the photo; 'copy' inside the panel's clip blends only the edge of the panel */
  for(const f of P.fills){const im=src.keep&&f.i===0?src.r.photo:blkRc(src.r,cols[f.i]);x.save();if(f.c)x.clip(f.c);if(f.p)x.clip(f.p);x.globalCompositeOperation='copy';x.drawImage(im,0,0);x.restore()}}
 else{x.globalCompositeOperation='source-over';for(const f of P.fills){x.fillStyle=cols[f.i];if(f.c){x.save();x.clip(f.c)}if(f.p)x.fill(f.p);else x.fillRect(0,0,W,H);if(f.c)x.restore()}
  x.globalCompositeOperation='multiply';x.drawImage(src.shade,0,0);x.globalCompositeOperation='destination-in';x.drawImage(src.mask,0,0)}
 x.globalCompositeOperation='source-over';blkSeams(x,P,b,F,blkSS(src.shade,src.mask),sc);return c}
/* called by rebuild() with the new sides (nG) before they are used; kind: t (ready-made shape), k (saved outline), p (photos) */
function blkApply(nG,kind,g,rs){const b=S.blk,F={front:blkFrame(nG.front.mask,g,'front',nG.front.s),back:blkFrame(nG.back.mask,g,'back',nG.back.s)};
 const why=blkWhy(b.lay,kind,g),e=blkEff(F.front,b,why?'across':b.lay),P=blkPlans(F.front,F.back,b,e),cols=[S.color,b.c2,b.c3],rc=kind==='p'&&S.look!=='clean';
 for(const sd of['front','back']){const o=nG[sd],Fs=sd==='back'&&b.back==='cont'?F.front:F[sd],sc=clamp(Fs.k/10,.6,1.2);
  const key=[sd,blkId(o.mask),blkId(o.shade),rc?(S.keep?'k':'r'):'f',JSON.stringify(b),JSON.stringify(e),cols.join()].join('|');
  let hit=BLK.cache.find(c=>c.key===key);
  if(hit){BLK.cache.splice(BLK.cache.indexOf(hit),1);BLK.cache.push(hit)}
  else{hit={key,c:blkPaint({mask:o.mask,shade:o.shade,r:rc?rs[sd]:null,keep:S.keep},P[sd],cols,b,Fs,sc,BLK.pool.pop())};BLK.cache.push(hit);
   /* the oldest picture is not on screen any more (the last two are): its canvas is used again */
   if(BLK.cache.length>4){const old=BLK.cache.shift();if(BLK.pool.length<2)BLK.pool.push(old.c)}}
  o.base=hit.c;o.blk={P:P[sd],F:Fs,e}}
 BLK.st={kind,g,why,e,F:F.front}}
/* the picture of the panels for the "all sizes" tiles (another size of the ready-made shape; nothing is cached) */
function blkSrB(t,mk){const b=S.blk,g=t.g,Ff=blkFrame(t.mask,g,'front',g.s),Fb=blkFrame(t.mask,g,'back',g.s),why=blkWhy(b.lay,'t',g),e=blkEff(Ff,b,why?'across':b.lay),P=blkPlans(Ff,Fb,b,e),cols=[S.color,b.c2,b.c3],o={};
 for(const sd of['front','back'])o[sd]=mk(blkPaint({mask:t.mask,shade:t.shade},P[sd],cols,b,sd==='back'&&b.back!=='cont'?Fb:Ff,clamp(g.s/10,.6,1.2)));return o}
function blkSoon(){if(blkSoon.r)return;blkSoon.r=requestAnimationFrame(()=>{blkSoon.r=0;try{blkSync()}catch(e){console.error(e)}})}
/* ---- print check: a design part that lies over a seam between two colours ---- */
function blkPck(sides,out,add){if(!S.blk)return;
 for(const sd of sides){const g=G[sd];if(!g||!g.blk)continue;const P=g.blk.P;if(!P.lines.length&&!P.arm.length&&!(P.sl&&P.sl.length))continue;
  const ls=S.layers.filter(L=>L.side===sd&&L.visible);if(!ls.length)continue;
  const w=256,h=320,q=w/W,sm=cv(w,h),sx=sm.getContext('2d');sx.setTransform(q,0,0,q,0,0);sx.lineWidth=Math.max(6,.8*g.blk.F.k);sx.lineJoin='round';sx.strokeStyle='#000';
  for(const l of P.lines)sx.stroke(blkPoly(l));if(P.erase&&P.lines.length){sx.globalCompositeOperation='destination-out';sx.fill(P.erase);sx.globalCompositeOperation='source-over'}
  if(P.sl&&P.sl.length){sx.save();sx.clip(P.slc);for(const l of P.sl)sx.stroke(blkPoly(l));sx.restore()}
  for(const l of P.arm)sx.stroke(blkPoly(l));sx.setTransform(1,0,0,1,0,0);sx.globalCompositeOperation='destination-in';sx.drawImage(g.mask,0,0,w,h);
  const sm2=sx.getImageData(0,0,w,h).data;let hit=false;
  for(const L of ls){if(pmKitOn(L))continue;const lc=cv(w,h),lx=lc.getContext('2d');lx.setTransform(q,0,0,q,0,0);drawLayers(lx,sd,1,1,L);const d=lx.getImageData(0,0,w,h).data;let n=0;
   for(let i=3;i<d.length;i+=4)if(d[i]>100&&sm2[i]>100)n++;
   if(n>=3){add(sd,L,'warn',`${pckCap(pckName(L))} crosses a seam between two colours: the print may look uneven over the seam. Move it, or print the panels before sewing.`);hit=true}}
  if(hit){const i=out.findIndex(o=>o.side===sd&&o.level==='ok'&&/^No problems found/.test(o.text));if(i>=0)out.splice(i,1)}}}
/* ---- colourways: only colour 1 changes; contrast is checked against the colour under each part of the design ---- */
function blkInk(){const d=$('cwDlg');let n=$('cwBlkN');
 if(!n&&d){n=document.createElement('p');n.className='note';n.id='cwBlkN';const p=d.querySelector('.note');if(p)p.after(n)}
 if(n){n.hidden=!S.blk;n.textContent='Only colour 1 (the main colour) changes here. The other panels keep their colours.'}
 if(!S.blk||!G.front||!G.front.blk)return null;
 const c=cv(128,160),x=c.getContext('2d');x.setTransform(128/W,0,0,160/H,0,0);drawLayers(x,'front',1,1);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-in';x.drawImage(G.front.mask,0,0,128,160);
 const dd=x.getImageData(0,0,128,160).data,fl=G.front.blk.P.fills,o=[];
 for(let i=0;i<dd.length;i+=16)if(dd[i+3]>160){const p=i/4;o.push([relLum(dd[i],dd[i+1],dd[i+2]),blkAt(fl,(p%128+.5)*W/128,(Math.floor(p/128)+.5)*H/160)])}
 return o}
function blkLowC(ink,c){if(!S.blk||ink.length<=20)return false;const L=[c,S.blk.c2,S.blk.c3].map(h=>relLum(parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)));
 return ink.filter(([l,i])=>{const gl=L[i]==null?L[0]:L[i];return(Math.max(l,gl)+.05)/(Math.min(l,gl)+.05)<1.6}).length/ink.length>.5}
/* ---- tech sheet ---- */
function blkHd(){const b=S.blk;return b?'colours '+[S.color,b.c2,b.c3].slice(0,b.n).map(c=>c.toUpperCase()).join(' / '):'colour '+S.color.toUpperCase()}
function blkNotes(){const b=S.blk;if(!b)return[];const st=BLK.st,e=st&&st.e,lay=e?e.lay:b.lay,ang=e?e.ang:b.ang,nl=e?e.nl:blkNL(b,lay);
 const thr=b.seam==='none'?'':b.seam==='pipe'?' in '+(b.tc||'#f2f2f2').toUpperCase():b.tc?', thread '+b.tc.toUpperCase():', matching thread';
 const o=[`Colour panels: ${b.n===2?'two':'three'} colours, ${lay==='across'&&ang?'diagonal':BLK_LN[lay]}${nl&&ang?` (${ang}°)`:''}${nl&&b.shape!=='straight'?`, ${b.shape==='zig'?'zigzag':b.shape==='curve'?'curved':'wavy'} seam line`:''}. Back: ${BLK_BN[b.back]}${b.back==='one'?' (colour '+(b.bk1+1)+')':''}.`];
 [S.color,b.c2,b.c3].slice(0,b.n).forEach((c,i)=>o.push(`Panel ${i+1}${i?'':' (main)'}: ${c.toUpperCase()}${i?', '+BLK_SN[b.seam]+thr:''}.`));
 const P=G.front&&G.front.blk&&G.front.blk.P;if(st&&st.g&&(st.g.hood||st.g.nk==='mock')&&P)o.push(`${st.g.hood?'Hood':'Collar'}: colour ${P.hc+1}.`);
 o.push('Cut along the panel lines and add 1 cm seam allowance to both pieces.'+(e&&(e.tight||e.slv)?' Some panels are thinner than 3 cm: check that they can be sewn.':' Panels are kept at least 3 cm wide'+(st&&st.F&&st.F.est?' (estimated: the real size is not known).':'.')));return o}
/* connected areas of one colour on a coarse grid; v[i] = colour or -1 outside */
function blkComps(v,N,M){const seen=new Uint8Array(N*M),out=[];
 for(let s=0;s<N*M;s++){if(seen[s]||v[s]<0)continue;const st=[s],cells=[];seen[s]=1;
  while(st.length){const c=st.pop();cells.push(c);const i=c%N,j=(c-i)/N;for(const[a,b]of[[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(a<0||b<0||a>=N||b>=M)continue;const q=b*N+a;if(!seen[q]&&v[q]===v[s]){seen[q]=1;st.push(q)}}}
  if(cells.length<3)continue;let cx=0,cy=0;for(const c of cells){cx+=c%N;cy+=Math.floor(c/N)}cx/=cells.length;cy/=cells.length;
  let best=cells[0],bd=1e9;for(const c of cells){const d=(c%N-cx)**2+(Math.floor(c/N)-cy)**2;if(d<bd){bd=d;best=c}}out.push({i:best%N,j:Math.floor(best/N),v:v[s],n:cells.length})}
 return out}
/* the flat drawings of the tech sheet: light panel colours, the panel seams and the panel numbers */
function blkFlatDraw(x,g,mk,back,f){const b=S.blk;if(!b)return;
 const Ff=blkFrame(mk,g,'front',g.s),Fb=blkFrame(mk,g,'back',g.s),why=blkWhy(b.lay,'t',g),e=blkEff(Ff,b,why?'across':b.lay),P=blkPlans(Ff,Fb,b,e)[back?'back':'front'];
 const cols=[S.color,b.c2,b.c3].map(c=>mixHex(c,'#ffffff',.5)),sil=new Path2D();for(const p of silPaths(g))sil.addPath(p);
 x.save();x.clip(sil);for(const q of P.fills){x.fillStyle=cols[q.i];if(q.c){x.save();x.clip(q.c)}if(q.p)x.fill(q.p);else x.fillRect(0,0,W,H);if(q.c)x.restore()}x.restore();
 const o=cv(W,H),ox=o.getContext('2d');ox.lineJoin='round';ox.strokeStyle='#222';ox.lineWidth=Math.max(2,1.6/f);
 const draw=L=>{for(const l of L)ox.stroke(blkPoly(l));if(b.seam==='single'||b.seam==='double'){ox.save();ox.setLineDash([5/f,4/f]);ox.lineWidth=Math.max(1,1/f);const d1=Math.max(.3*g.s,3.5/f*.4);for(const l of L){ox.stroke(blkPoly(blkOffs(l,d1*2)));if(b.seam==='double')ox.stroke(blkPoly(blkOffs(l,d1*4)))}ox.restore()}};
 draw(P.lines);
 if(P.erase&&P.lines.length){ox.globalCompositeOperation='destination-out';ox.fill(P.erase);ox.globalCompositeOperation='source-over'}
 if(P.sl&&P.sl.length){ox.save();ox.clip(P.slc);draw(P.sl);ox.restore()}
 for(const l of P.arm)ox.stroke(blkPoly(l));ox.globalCompositeOperation='destination-in';ox.fill(sil);x.drawImage(o,0,0);
 const q=Ff.q,N=24,M=30,v=[],c=BLK.pc||(BLK.pc=cv(2,2).getContext('2d')),bw=q.x1-q.x0,bh=q.y1-q.y0;
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const px=q.x0+(i+.5)*bw/N,py=q.y0+(j+.5)*bh/M;v.push(c.isPointInPath(sil,px,py)?blkAt(P.fills,px,py):-1)}
 const r=Math.max(14,11/f);x.save();x.textAlign='center';x.textBaseline='middle';x.font=`700 ${r*1.2}px Inter,Arial,sans-serif`;
 for(const k of blkComps(v,N,M)){if(k.n<6)continue;const px=q.x0+(k.i+.5)*bw/N,py=q.y0+(k.j+.5)*bh/M;x.beginPath();x.arc(px,py,r,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=Math.max(1.5,1.2/f);x.strokeStyle='#222';x.stroke();x.fillStyle='#111';x.fillText(String(k.v+1),px,py+1)}
 x.restore()}
/* ---- sewing pattern: panel lines on the body pieces (when the halves match), colours of the other pieces ---- */
/* split a line where it runs over parts that are not on this piece (sleeves, hood, neck opening) */
function blkSplit(l,keep){const o=[];let cur=[];for(const q of l){if(keep(q))cur.push(q);else{if(cur.length>1)o.push(cur);cur=[]}}if(cur.length>1)o.push(cur);return o}
/* a front or back half piece (cut on the fold) becomes a whole piece; a zip front gets a second, mirrored piece for the other side */
function blkWhole(pc,PL){const R=pc.runs,mx=q=>[-q[0],q[1]],mr=r=>({...r,pts:r.pts.map(mx).reverse(),fold:false});
 if(R[0]&&R[0].fold){const rest=R.slice(1);pc.runs=[...rest,...rest.slice().reverse().map(mr)];pc.cut='Cut 1 whole piece (not on the fold)';return null}
 const m={...pc,runs:R.slice().reverse().map(mr),grain:pc.grain&&pc.grain.map(mx),lab:mx(pc.lab),notch:(pc.notch||[]).map(mx),name:pc.name+' right',cut:'Cut 1 (wearer\'s right side)'};
 pc.name+=' left';pc.cut='Cut 1 (wearer\'s left side)';const i=PL?PL.indexOf(pc):-1;if(i>=0)PL.splice(i+1,0,m);return m}
function blkPat(g,bk,fr,PL){BLK.pat=null;const b=S.blk;if(!b)return;
 const mk=maskOf(g),Ff=blkFrame(mk,g,'front',g.s),Fb=blkFrame(mk,g,'back',g.s),why=blkWhy(b.lay,'t',g),e=blkEff(Ff,b,why?'across':b.lay),P=blkPlans(Ff,Fb,b,e);
 /* the pieces are cut on the fold only when both halves match (three-colour side panels have a different colour on each side) */
 const sym=!(e.fam==='s'&&b.n===3)&&(!e.nl||e.fam==='s'||(e.fam==='h'&&(e.lay==='chev'||!e.ang)));
 const I={sym,cross:false,slc:null,slr:null,hc:g.hood?P.front.hc:null,g},cm=q=>[(q[0]-512)/g.s,(q[1]-TOPY)/g.s],c=BLK.pc||(BLK.pc=cv(2,2).getContext('2d'));
 for(const[pc,Pl]of[[fr,P.front],[bk,P.back]]){pc.blkP=Pl;const er=Pl.erase,keep=q=>!(er&&c.isPointInPath(er,q[0],q[1]));
  if(sym){pc.blk=Pl.lines.flatMap(l=>blkSplit(l,q=>keep(q)&&q[0]>=512-g.s&&q[0]<512+(g.C/2+4)*g.s)).map(l=>l.map(cm));continue}
  pc.blk=Pl.lines.flatMap(l=>blkSplit(l,keep)).map(l=>l.map(cm));const m=blkWhole(pc,PL);if(m){m.blkP=Pl;m.blk=pc.blk}}
 /* the sleeve on the wearer's right is on the left of the front picture and on the right of the back picture */
 if(g.hasS){const Pp=g.pts,R=new Set(),L=new Set();
  for(const s of[.2,.5,.8])for(const t of[.25,.5,.75]){const top=[Pp[1][0]+(Pp[2][0]-Pp[1][0])*s,Pp[1][1]+(Pp[2][1]-Pp[1][1])*s],bot=[Pp[4][0]+(Pp[3][0]-Pp[4][0])*s,Pp[4][1]+(Pp[3][1]-Pp[4][1])*s],px=top[0]+(bot[0]-top[0])*t,py=top[1]+(bot[1]-top[1])*t;
   R.add(blkAt(P.front.fills,px,py));L.add(blkAt(P.front.fills,W-px,py));R.add(blkAt(P.back.fills,W-px,py));L.add(blkAt(P.back.fills,px,py))}
  if(R.size===1&&L.size===1){const r=[...R][0],l=[...L][0];if(r===l)I.slc=r;else I.slr=[r,l]}else I.cross=true}
 BLK.pat=I}
function blkInPoly(P,x,y){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function blkPatEnd(lay){const I=BLK.pat;if(!S.blk||!I||I.g!==lay.g)return lay;const g=lay.g,w=[];
 for(const p of lay.P){
  if(p.blkP){const xs=p.seam.map(q=>q[0]),ys=p.seam.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),N=I.sym?14:24,M=22,v=[];
   for(let j=0;j<M;j++)for(let i=0;i<N;i++){const x=x0+(i+.5)*(x1-x0)/N,y=y0+(j+.5)*(y1-y0)/M;v.push(blkInPoly(p.seam,x,y)?blkAt(p.blkP.fills,512+x*g.s,TOPY+y*g.s):-1)}
   const cs=blkComps(v,N,M),one=new Set(cs.map(k=>k.v));
   if(one.size===1)p.cut+=' · colour '+([...one][0]+1);else p.blkL=cs.filter(k=>k.n>=6).map(k=>({p:[x0+(k.i+.5)*(x1-x0)/N,y0+(k.j+.5)*(y1-y0)/M],t:'Colour '+(k.v+1)}));
   delete p.blkP}
  if(p.name==='Sleeve'&&I.slc!=null)p.cut+=' · colour '+(I.slc+1);
  if(p.name==='Sleeve'&&I.slr)p.cut+=` · colour ${I.slr[0]+1} for the wearer's right sleeve, colour ${I.slr[1]+1} for the left`;
  if(p.name==='Hood side'&&I.hc!=null)p.cut+=' · colour '+(I.hc+1)}
 const red=lay.P.some(p=>p.blk&&p.blk.length);
 if(!I.sym)w.push('Your panel lines differ between the left and right halves, so the front and back are drawn as whole pieces (not on the fold), seen from the outside: lay them on the right side of the fabric.');
 if(red)w.push('Red lines = panel seams: cut there and add 1 cm seam allowance to both pieces.');
 if(I.cross)w.push('A panel line also crosses the sleeves: mark it on the sleeve pieces too.');
 if(w.length)lay.warn=(lay.warn?lay.warn+' ':'')+w.join(' ');return lay}
function blkPatDraw(x,p,T,k){const F='Inter,Arial,sans-serif';x.save();
 x.beginPath();p.cutL.forEach((q,j)=>{const[a,b]=T(q);if(j)x.lineTo(a,b);else x.moveTo(a,b)});x.closePath();x.clip();
 x.strokeStyle='#c0392b';x.fillStyle='#c0392b';x.lineWidth=Math.max(1,.05*k);
 for(const l of p.blk||[]){x.setLineDash([.6*k,.2*k,.1*k,.2*k]);x.beginPath();l.forEach((q,j)=>{const[a,b]=T(q);if(j)x.lineTo(a,b);else x.moveTo(a,b)});x.stroke();x.setLineDash([]);
  let m=0,bd=1e9;const tx=(p.bb?p.bb.x+p.bb.w*.5:10);l.forEach((q,j)=>{const d=Math.abs(q[0]-tx);if(d<bd){bd=d;m=j}});
  const a=l[Math.max(0,m-3)],c=l[Math.min(l.length-1,m+3)],[px,py]=T(l[m]);x.save();x.translate(px,py);x.rotate(Math.atan2(c[1]-a[1],c[0]-a[0]));
  x.font=`${.36*k}px ${F}`;x.textAlign='center';x.textBaseline='bottom';x.fillText('cut here and add 1 cm seam allowance to both pieces',0,-.15*k);x.restore()}
 x.fillStyle='#333';x.font=`700 ${.55*k}px ${F}`;x.textAlign='center';x.textBaseline='middle';
 for(const o of p.blkL||[]){const[a,b]=T(o.p);x.fillText(o.t,a,b)}
 x.restore()}
function blkPatSVG(p,pt){blkPatSVG.n=(blkPatSVG.n||0)+1;const id='blkc'+blkPatSVG.n;let s=`<clipPath id="${id}"><path d="M${p.cutL.map(pt).join(' L')} Z"/></clipPath>\n<g clip-path="url(#${id})">`;
 for(const l of p.blk||[])s+=`<path d="M${l.map(pt).join(' L')}" fill="none" stroke="#c0392b" stroke-width=".4" stroke-dasharray="6 2 1 2"/>`;
 for(const o of p.blkL||[]){const c=pt(o.p).split(',');s+=`<text x="${c[0]}" y="${c[1]}" font-size="5" font-weight="700" text-anchor="middle" fill="#333">${o.t}</text>`}
 if(p.blk&&p.blk.length)s+=`<text x="${pt(p.blk[0][Math.floor(p.blk[0].length/2)]).split(',')[0]}" y="${+pt(p.blk[0][Math.floor(p.blk[0].length/2)]).split(',')[1]-2}" font-size="3.6" fill="#c0392b" text-anchor="middle">cut here and add 1 cm seam allowance to both pieces</text>`;
 return s+'</g>\n'}
/* ---- the "Colour panels" part of the Clothes tab ---- */
function blkBtnOf(b){if(b.lay!=='across')return b.lay;if(b.shape!=='straight')return b.shape;return b.ang?'diag':'across'}
function blkFresh(){const pick=no=>['#2f5d3a','#e9c46a','#1f2f57','#b3202a','#f4f3ef','#19191b'].find(c=>!no.includes(c)),c2=pick([S.color]),c3=pick([S.color,c2]);return{...BLK_DEF,c2,c3}}
function blkSet(o,how){if(!S.blk)return;S.blk=blkClean({...S.blk,...o});BLK.lim=false;rebuild();if(how==='soon')commitSoon();else commit();blkSync()}
/* while a slider moves: at most one rebuild per frame */
function blkLive(){if(blkLive.r)return;blkLive.r=requestAnimationFrame(()=>{blkLive.r=0;rebuild();try{blkSync()}catch(e){console.error(e)}})}
/* after a slider is let go: store the values that were really used (the 3 cm limit), so undo and the controls agree */
function blkSnap(){const st=BLK.st,b=S.blk;if(!st||!b)return;const e=st.e,o={};
 if(e.nl){if(Math.abs(e.p1-b.p1)>.0015)o.p1=e.p1;if(e.nl>1&&Math.abs(e.p2-b.p2)>.0015)o.p2=e.p2;if(e.ang!==b.ang)o.ang=e.ang;if(b.shape!=='straight'&&e.amt!==b.amt)o.amt=e.amt}
 if(Object.keys(o).length){S.blk=blkClean({...b,...o});BLK.lim=e.slvMv?'slv':true}}
function blkIconG(r){const k=r?'r':'t';BLK.ig=BLK.ig||{};if(!BLK.ig[k]){const g=garOf(normSpec(r?{shoulder:'raglan'}:{},'tshirt')),m=maskOf(g);BLK.ig[k]={g,F:blkFrame(m,g,'front',g.s)}}return BLK.ig[k]}
/* small pictures on the layout buttons, drawn with the same panels on a plain T-shirt */
function blkIcons(n){BLK.iconN=n;
 for(const bt of document.querySelectorAll('#blkLay button')){const r=BLK_BTN.find(q=>q[0]===bt.dataset.l),c=bt.querySelector('canvas');if(!r||!c)continue;
  const pre=r[2],I=blkIconG(pre.lay==='raglan'),pos=BLK_POS[pre.lay][n-2],b=blkClean({...BLK_DEF,...pre,n,p1:pos[0],p2:pos[1],amt:pre.shape==='curve'?90:100}),e=blkEff(I.F,b,pre.lay),P=blkPlanOf(I.F,b,e,true,null,false),q=I.F.q,x=c.getContext('2d');
  const s=Math.min(c.width/(q.x1-q.x0),c.height/(q.y1-q.y0))*.94;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
  x.setTransform(s,0,0,s,(c.width-(q.x1-q.x0)*s)/2-q.x0*s,(c.height-(q.y1-q.y0)*s)/2-q.y0*s);
  const cols=['#dcdde3','#56607a','#a2a9b8'];for(const f of P.fills){x.fillStyle=cols[f.i];if(f.p)x.fill(f.p);else x.fillRect(0,0,W,H)}
  const sil=new Path2D();for(const p of silPaths(I.g))sil.addPath(p);x.globalCompositeOperation='destination-in';x.fill(sil);x.globalCompositeOperation='source-over';
  x.lineWidth=2.5/s;x.strokeStyle='rgba(0,0,0,.55)';x.stroke(sil);x.setTransform(1,0,0,1,0,0)}}
const BLK_BH={cont:'The lines go on around the body and meet at the side seams.',same:'The back looks just like the front, so the lines do not meet at the sides.',mirr:'The back shows the front flipped left to right, fitted to the outline of the back.',one:'The whole back is one colour.'};
/* the note under "Back of the clothes": ready-made shapes are the same on both sides, and their sleeves are known */
function blkBackTxt(b,kind){if(kind==='t'&&b.back==='mirr')return'On ready-made shapes this is the same as Continue around, because both sides of the shape match.';
 if(kind==='t'&&b.back==='one')return'The back body is one colour. The sleeves and hood keep the colours they have on the front.';return BLK_BH[b.back]}
const blkTxt=(id,t)=>{const el=$(id);if(el&&el.textContent!==t)el.textContent=t};
function blkOutP(w){const st=BLK.st,b=S.blk;if(!st||!b)return'';const e=st.e,F=st.F,p=w===2?e.p2:e.p1,real=!F.est;
 if(e.fam==='h'){const cm=p*(F.bot-F.top)/F.k;return real?`${Math.round(cm)} cm from the top`:`${Math.round(p*100)}%`}
 if(e.fam==='v'){const cm=(p*2-1)*F.hw/F.k;return real?(Math.abs(cm)<.5?'middle':`${Math.round(Math.abs(cm))} cm ${cm<0?'left':'right'}`):`${Math.round(p*100)}%`}
 return real?`${Math.round(2*p*F.hw/F.k)} cm`:`${Math.round(p*100)}%`}
function blkOutA(){const b=S.blk,st=BLK.st;if(!b)return'';const a=st?st.e.amt:b.amt,cm=Math.abs(a)/100*(b.shape==='curve'?14:b.shape==='wave'?10:8);
 return(st&&st.F.est?'about ':'')+cm.toFixed(1)+' cm'+(b.shape==='curve'&&a?(a>0?' down':' up'):'')}
function blkNoteTxt(){const st=BLK.st,b=S.blk;if(!st||!b)return'';const e=st.e,o=[];
 if(e.tight)o.push('This shape is too small for these lines: some panels are thinner than 3 cm.');
 else if(e.cut)o.push('The angle or the curve was made smaller so every panel stays at least 3 cm wide.');
 else if(e.slv)o.push('A line cuts a strip thinner than 3 cm off the sleeves: move it up or down a little.');
 else if(e.slvMv||BLK.lim==='slv')o.push('The line jumps over the places where it would cut a strip thinner than 3 cm off the sleeves.');
 else if(BLK.lim||(e.nl&&(Math.abs(e.p1-b.p1)>.0015||(e.nl>1&&Math.abs(e.p2-b.p2)>.0015))))o.push('The line stops where a panel would get thinner than 3 cm.');
 if(e.nl&&st.F.est)o.push('The real size is not known, so the 3 cm limit is a guess.');
 const f=fabOf(S.fabric);if(e.nl&&(e.ang||e.amt||e.lay==='chev')&&f&&f.stretch>0)o.push('Slanted and curved seams on knit fabric stretch a little: sew them with a stretch stitch or an overlocker.');
 o.push('Each piece gets 1 cm seam allowance along the panel lines.');return o.join(' ')}
function blkSync(){const box=$('blkBox');if(!box)return;const b=S.blk,st=BLK.st;
 document.querySelectorAll('#blkN button').forEach(x=>{const on=+x.dataset.n===(b?b.n:0);x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
 box.hidden=!b;if(!b)return;
 if(BLK.iconN!==b.n)try{blkIcons(b.n)}catch(e){console.error(e)}
 const kind=st?st.kind:'t',g=st?st.g:null,cur=blkBtnOf(b),why=new Map(),act=document.activeElement;
 document.querySelectorAll('#blkLay button').forEach(x=>{const r=BLK_BTN.find(q=>q[0]===x.dataset.l),w=r?blkWhy(r[2].lay,kind,g):'',on=x.dataset.l===cur;
  x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false');x.disabled=!!w&&!on;x.title=w&&r?r[1]+': '+w:'';
  if(w&&r){if(!why.has(w))why.set(w,[]);why.get(w).push(r[1])}});
 let wt=[...why].map(([w,n])=>n.join(', ')+': '+w).join(' ');if(st&&st.why)wt='This layout does not fit this shape, so the colours run straight across. '+wt;blkTxt('blkWhy',wt);
 $('blkD1').style.background=S.color;$('blkD2').style.background=b.c2;$('blkD3').style.background=b.c3;$('blkR3').hidden=b.n<3;
 for(const i of[2,3]){const c=b['c'+i];document.querySelectorAll('#blkS'+i+' button').forEach(x=>x.classList.toggle('on',x.dataset.c===c));const inp=$('blkI'+i);if(act!==inp)inp.value=c}
 blkTxt('blkSwap',b.n===2?'Swap colours 1 and 2':'Rotate the three colours');
 const e=st&&st.e,nl=e?e.nl:blkNL(b,b.lay),fam=e?e.fam:blkFam(b.lay),lay=e?e.lay:b.lay;
 $('blkLine').hidden=!nl;$('blkP2R').hidden=nl<2;$('blkAmtR').hidden=b.shape==='straight';
 blkTxt('blkP1L',fam==='s'?'Centre panel width':nl>1?'Line 1 position':'Line position');
 const ar=blkAr(lay),an=$('blkAng'),am=$('blkAmt');an.min=-ar;an.max=ar;blkTxt('blkAngL',lay==='chev'?'Depth of the V':'Angle');
 blkTxt('blkAmtL',b.shape==='curve'?'Curve depth':b.shape==='wave'?'Wave height':'Zigzag height');
 const lim=e?e.lim:[0,1,0],sl=(id,v,lo,hi)=>{const el=$(id);if(act===el)return;el.min=Math.round(lo*1000);el.max=Math.round(Math.max(lo,hi)*1000);el.value=Math.round(v*1000)};
 if(nl){sl('blkP1',b.p1,lim[0],nl>1?lim[1]-lim[2]:lim[1]);if(nl>1)sl('blkP2',b.p2,lim[0]+lim[2],lim[1])}
 if(act!==an)an.value=b.ang;if(act!==am)am.value=b.amt;
 blkTxt('blkP1O',blkOutP(1));blkTxt('blkP2O',blkOutP(2));blkTxt('blkAngO',(e?e.ang:b.ang)+'°');blkTxt('blkAmtO',blkOutA());
 document.querySelectorAll('#blkShape button').forEach(x=>{const on=x.dataset.sh===b.shape;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
 const pipe=b.seam==='pipe';$('blkSeam').value=b.seam;$('blkTcR').hidden=b.seam==='none';$('blkTcMR').hidden=pipe;$('blkTcM').value=b.tc?'c':'';$('blkTcCR').hidden=!pipe&&!b.tc;$('blkTcR').classList.toggle('blk1',pipe||!b.tc);
 blkTxt('blkTcL',pipe?'Piping colour':'Thread colour');if(act!==$('blkTc'))$('blkTc').value=b.tc||'#f2f2f2';
 const mo=$('blkBack').querySelector('option[value="mirr"]');if(mo)mo.hidden=kind==='t'&&b.back!=='mirr';
 $('blkBack').value=b.back;$('blkBkR').hidden=b.back!=='one';blkTxt('blkBackN',blkBackTxt(b,kind));const bk=$('blkBk1');
 if(bk.options.length!==b.n){bk.replaceChildren();for(let i=0;i<b.n;i++){const o=document.createElement('option');o.value=String(i);o.textContent='Colour '+(i+1)+(i?'':' (main)');bk.append(o)}}bk.value=String(b.bk1);
 blkTxt('blkNote',blkNoteTxt())}
function blkBuild(){const lay=$('blkLay');if(!lay)return;
 for(const[id,label]of BLK_BTN){const b=document.createElement('button');b.type='button';b.dataset.l=id;const c=cv(80,100);c.setAttribute('aria-hidden','true');const s=document.createElement('span');s.textContent=label;b.append(c,s);lay.append(b)}
 for(const i of[2,3]){const box=$('blkS'+i);
  for(const[c,n]of SW){const b=document.createElement('button');b.type='button';b.style.background=c;b.dataset.c=c;b.title=n;b.setAttribute('aria-label',n);b.onclick=()=>blkSet({['c'+i]:c},'soon');box.append(b)}
  const inp=$('blkI'+i);inp.addEventListener('input',()=>{if(S.blk&&blkHex(inp.value)){S.blk=blkClean({...S.blk,['c'+i]:inp.value});blkLive()}});inp.addEventListener('change',()=>{if(S.blk){commitSoon();blkSync()}})}
 $('blkN').onclick=ev=>{const t=ev.target.closest('button');if(!t)return;const n=+t.dataset.n;
  if(!n){if(S.blk){BLK.last=S.blk;S.blk=null;rebuild();commit()}blkSync();return}
  if(S.blk&&S.blk.n===n)return;const old=S.blk||BLK.last||blkFresh(),pos=BLK_POS[old.lay][n-2];
  S.blk=blkClean({...old,n,p1:pos[0],p2:pos[1],bk1:Math.min(old.bk1|0,n-1)});BLK.lim=false;rebuild();commit();blkSync()};
 lay.onclick=ev=>{const t=ev.target.closest('button');if(!t||t.disabled||!S.blk)return;const r=BLK_BTN.find(q=>q[0]===t.dataset.l);if(!r)return;const pre=r[2],pos=BLK_POS[pre.lay][S.blk.n-2];blkSet({...pre,p1:pos[0],p2:pos[1]})};
 for(const[id,f,m]of[['blkP1','p1',1000],['blkP2','p2',1000],['blkAng','ang',1],['blkAmt','amt',1]]){const el=$(id);
  el.addEventListener('input',()=>{if(!S.blk)return;const v=+el.value/m,o={[f]:v};if(f==='p1'&&v>S.blk.p2)o.p2=v;if(f==='p2'&&v<S.blk.p1)o.p1=v;S.blk=blkClean({...S.blk,...o});BLK.lim=false;blkLive()});
  el.addEventListener('change',()=>{if(!S.blk)return;rebuild();blkSnap();rebuild();commitSoon();blkSync()})}
 $('blkShape').onclick=ev=>{const t=ev.target.closest('button');if(!t||!S.blk)return;const s=t.dataset.sh,o={shape:s};if(!BLK_SHAPE.includes(s))return;if(s!=='straight'&&!S.blk.amt)o.amt=40;blkSet(o)};
 $('blkSeam').onchange=()=>blkSet({seam:$('blkSeam').value});
 $('blkTcM').onchange=()=>blkSet({tc:$('blkTcM').value?$('blkTc').value||'#f2f2f2':''});
 const tc=$('blkTc');tc.addEventListener('input',()=>{if(S.blk&&blkHex(tc.value)){S.blk=blkClean({...S.blk,tc:tc.value});blkLive()}});tc.addEventListener('change',()=>{if(S.blk){commitSoon();blkSync()}});
 $('blkBack').onchange=()=>blkSet({back:$('blkBack').value});
 $('blkBk1').onchange=()=>blkSet({bk1:+$('blkBk1').value});
 $('blkSwap').onclick=()=>{const b=S.blk;if(!b)return;const c1=S.color;S.colorCode='';S.color=b.c2;S.blk=blkClean(b.n===2?{...b,c2:c1}:{...b,c2:b.c3,c3:c1});rebuild();commit();syncClothes();blkSync()};
 blkSync()}
try{blkBuild()}catch(e){console.error(e)}
