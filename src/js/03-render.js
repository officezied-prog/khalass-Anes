/* ---------- garment build ---------- */
const G={front:null,back:null};let gKey=null;
/* each side: mask, base, shade, hi, det, plus s (px per cm, or null when unknown) and pa (print area, or null) */
function rebuild(){
 const pf=S.photos.front,pb=S.photos.back,photo=S.mode==='photo'&&(pf||pb),cmH=+S.info.m.height||0,hood=S.info.hood===1,B=S.blk;
 const key=[photo?'p':'t',S.type,JSON.stringify(S.spec),S.color,S.look,pf,pb,S.tol,S.keep,cmH,hood,!!(pf&&imgOf(pf)),!!(pb&&imgOf(pb)),B?JSON.stringify(B):''].join('|');
 if(key===gKey)return;gKey=key;
 /* colour panels: blkApply() paints the bases of both sides (B = S.blk); if it fails, one colour is shown */
 const pan=(nG,kind,g,rs)=>{if(!B)return;try{blkApply(nG,kind,g,rs)}catch(e){console.error(e);for(const sd of['front','back'])if(!nG[sd].base)nG[sd].base=flatBase(nG[sd].mask,nG[sd].shade,S.color)}};
 let ok=false;
 if(photo){
  ok=true;const nG={},rs={};
  for(const sd of['front','back']){const own=sd==='front'?pf:pb,id=own||(sd==='front'?pb:pf);const r=procPhoto(id,S.tol,!own,cmH,hood);if(!r){ok=false;break}rs[sd]=r;
   if(S.look==='clean'){if(!r.cs){r.cs=genShade(r.photo);r.hi=tplHi(r.photo)}nG[sd]={mask:r.photo,base:B?null:flatBase(r.photo,r.cs,S.color),shade:r.cs,hi:r.hi,det:null,s:r.s,pa:null}}
   else nG[sd]={mask:r.photo,base:B?null:S.keep?r.photo:recolor(r,S.color),shade:r.shade,hi:null,det:null,s:r.s,pa:null}}
  if(ok){pan(nG,'p',null,rs);Object.assign(G,nG)}
 }
 const kd=!ok&&kindOf(S.type);
 if(kd&&!kd.spec){const t=kindTpl(kd);if(t){ok=true;const nG={};for(const sd of['front','back']){const s=t.sides[sd];nG[sd]={mask:s.mask,base:B?null:s.bases[S.color]||(s.bases={},s.bases[S.color]=flatBase(s.mask,s.shade,S.color)),shade:s.shade,hi:s.hi,det:null,s:kd.s||null,pa:null}}pan(nG,'k',null,null);Object.assign(G,nG)}else if(G.front){return}}
 if(!ok){const t=tplFor(S.spec),base=B?null:tplBase(t,S.color),nG={};for(const sd of['front','back'])nG[sd]={mask:t.mask,base,shade:t.shade,hi:t.hi,det:t.det[sd],s:t.g.s,pa:t.g.pa[sd],col:sd==='front'?t.g.Y(t.g.fnd):t.g.Y(2*t.g.k)};pan(nG,'t',t.g,null);Object.assign(G,nG)}
 updateGeo();dirty('front');dirty('back');blkSoon()}

/* ---------- layers rendering ---------- */
const RTL=/[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const ROT_V='ー－—–-~〜()（）「」『』[]<>〈〉《》【】…';
/* split text into the letters a reader sees (keeps Hindi vowel signs and emoji in one piece) */
const GSEG=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
function glyphs(t){return GSEG?Array.from(GSEG.segment(t),g=>g.segment):Array.from(t)}
function renderText(L,q){
 ensureFont(L);
 const text=L.text||' ',rtl=RTL.test(text),lines=text.split('\n');
 const px=Math.max(4,L.size*L.scale*q),lw=L.strokeW*L.scale*q,pad=px*.25+lw,lh=px*L.lineH/100,sp=rtl?0:L.spacing/100*px;
 const setup=(x,ls)=>{x.font=fontStr(L,px);x.textBaseline='middle';if('letterSpacing' in x)x.letterSpacing=(ls?sp:0)+'px';x.direction=rtl?'rtl':'ltr';x.lineJoin='round';x.miterLimit=2};
 const m=cv(2,2).getContext('2d');setup(m,true);
 const items=[];let w,h;
 if(L.vertical){
  const cols=lines.map(l=>glyphs(l)),step=px*(1.04+L.spacing/100),rows=Math.max(1,...cols.map(c=>c.length));
  w=cols.length*lh+pad*2;h=rows*step+pad*2;
  cols.forEach((col,ci)=>col.forEach((ch,j)=>items.push({s:ch,x:w-pad-lh*(ci+.5),y:pad+step*(j+.5),r:ROT_V.includes(ch)?Math.PI/2:0,a:'center',ls:false})));
 }else if(L.arc&&!rtl&&lines.length===1&&Math.abs(L.arc)>=2){
  setup(m,false);const chars=glyphs(lines[0]),ws=chars.map(c=>m.measureText(c).width+sp),tot=ws.reduce((a,b)=>a+b,0)||1;
  const A=clamp(Math.abs(L.arc),2,340)*DEG,r=tot/A,sg=L.arc>0?1:-1;let acc=-tot/2;
  const raw=chars.map((ch,i)=>{const s=acc+ws[i]/2;acc+=ws[i];const t=s/r;return{s:ch,x:r*Math.sin(t),y:sg>0?-r*Math.cos(t):r*Math.cos(t),r:sg>0?t:-t,a:'center',ls:false}});
  const e=px*.75+lw;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const it of raw){x0=Math.min(x0,it.x-e);x1=Math.max(x1,it.x+e);y0=Math.min(y0,it.y-e);y1=Math.max(y1,it.y+e)}
  w=x1-x0;h=y1-y0;for(const it of raw){it.x-=x0;it.y-=y0;items.push(it)}
 }else{
  const ws=lines.map(l=>m.measureText(l).width),mw=Math.max(1,...ws);w=mw+pad*2;h=lines.length*lh+pad*2;
  lines.forEach((l,i)=>items.push({s:l,x:L.align==='left'?pad:L.align==='right'?w-pad:w/2,y:pad+lh*(i+.5),r:0,a:L.align==='left'?'left':L.align==='right'?'right':'center',ls:true}));
 }
 const c=cv(Math.min(w,8000),Math.min(h,8000)),x=c.getContext('2d');
 const passes=[];if(L.shadow)passes.push('sh');if(lw>0)passes.push('st');tx2Passes(L,passes);passes.push('fi');
 for(const ps of passes){x.save();if(ps==='sh'){x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=px*.12;x.shadowOffsetY=px*.06;x.shadowOffsetX=px*.03}
  for(const it of items){x.save();setup(x,it.ls);x.textAlign=it.a;x.translate(it.x,it.y);if(it.r)x.rotate(it.r);if(tx2Draw(x,L,it,ps,lw,px)){x.restore();continue}if(ps==='st'){x.lineWidth=lw*2;x.strokeStyle=L.stroke;x.strokeText(it.s,0,0)}else{x.fillStyle=L.color;x.fillText(it.s,0,0)}x.restore()}
  x.restore()}
 if(!L.vertical&&Math.abs(L.arc||0)>=2&&(rtl||lines.length>1)){const amp=c.width*clamp(Math.abs(L.arc),2,340)/340*.35,o=cv(c.width,c.height+amp),ox=o.getContext('2d'),up=L.arc>0;
  for(let i=0;i<c.width;i+=2){const t=(i+1)/c.width*2-1;ox.drawImage(c,i,0,2,c.height,i,up?amp*t*t:amp*(1-t*t),2,c.height)}return tfxWarp(L,o)}
 return tfxWarp(L,c)}
const TK=['fx','fxAmt','text','font','size','scale','color','stroke','strokeW','bold','italic','vertical','arc','spacing','lineH','align','shadow'];
function bitmap(L,q=1){
 if(L.kind==='image')return procImage(L);
 if(q!==1)return renderText(L,q);
 const k=TK.map(t=>L[t]).join('\u0001')+fv;if(L._key!==k){L._bmp=renderText(L,1);L._key=k}return L._bmp}
/* hi=true: a bigger copy (up to 3200 px) used only for print files; sizes on screen always use the 1600 px copy */
function procImage(L,hi=false){
 const img=imgOf(L.asset);if(!img)return null;const P=hi?'_h':'_';
 const k1=[L.asset,L.bg,L.tol].join('|');if(L[P+'k1']!==k1){let c=imgToCanvas(img,hi?3200:1600);if(L.bg!=='none')c=removeBg(c,L.bg,L.tol);L[P+'c1']=c;L[P+'k1']=k1;L[P+'key']=null}
 const k=[k1,L.colorMode,L.tint,L.hue,L.sat,L.bri,L.con].join('|');if(L[P+'key']===k)return L[P+'bmp'];
 const c=L[P+'c1'],o=cv(c.width,c.height),x=o.getContext('2d');let f=`hue-rotate(${L.hue}deg) saturate(${L.sat}%) brightness(${L.bri}%) contrast(${L.con}%)`;if(L.colorMode==='bw')f+=' grayscale(100%)';
 x.filter=f;x.drawImage(c,0,0);x.filter='none';
 if(L.colorMode==='tint'){x.globalCompositeOperation='source-in';x.fillStyle=L.tint;x.fillRect(0,0,o.width,o.height)}
 L[P+'bmp']=o;L[P+'key']=k;return o}
function dims(L){const b=bitmap(L);if(!b)return{w:0,h:0};const p=pmPad.off?0:2*pmPad(L,b);return L.kind==='text'?{w:b.width+p,h:b.height+p}:{w:(b.width+p)*L.scale,h:(b.height+p)*L.scale}}
function drawLayers(x,sd,q=1,mult=1,only=null){if(only)PMV.flat++;try{
 for(const L of S.layers){if(!L.visible||(only&&L!==only))continue;if(L.side!==sd){if(L.wrap)drawWrap(x,L,sd,q,mult);continue}drawOne(x,L,q,mult)}}finally{if(only)PMV.flat--}}
/* one part: finish look, border and shadow come from pmDraw (flat with only the border in print files) */
function drawOne(x,L,q,mult,b0){let b=b0||bitmap(L,q);if(!b)return;
  let s=L.kind==='text'?1:L.scale*q;if(L.kind==='image'&&q>1.5){const hb=procImage(L,true);if(hb&&hb.width>b.width){s*=b.width/hb.width;b=hb}}pmDraw(x,L,b,s,q,mult)}

/* ---------- compose ---------- */
const comp={front:cv(W,H),back:cv(W,H)},PC=cv(W,H),QC=cv(W,H);
function compose(sd){
 const g=G[sd];if(!g)return;const x=comp[sd].getContext('2d');
 x.globalCompositeOperation='source-over';x.globalAlpha=1;x.clearRect(0,0,W,H);x.drawImage(g.base,0,0);
 const px=PC.getContext('2d'),qx=QC.getContext('2d');
 px.globalCompositeOperation='source-over';px.clearRect(0,0,W,H);drawLayers(px,sd);
 px.globalCompositeOperation='destination-in';px.drawImage(g.mask,0,0);
 qx.clearRect(0,0,W,H);qx.drawImage(PC,0,0);
 px.globalCompositeOperation='multiply';px.drawImage(g.shade,0,0);
 px.globalCompositeOperation='destination-in';px.drawImage(QC,0,0);px.globalCompositeOperation='source-over';
 x.drawImage(PC,0,0);
 if(g.hi){x.globalCompositeOperation='screen';x.drawImage(g.hi,0,0);x.globalCompositeOperation='source-over'}
 paintFabric(x,sd);
 if(g.det)x.drawImage(g.det,0,0);
 if(tex[sd]){paint3(sd);tex[sd].needsUpdate=true;need=true}}
const dirtySet=new Set();let edDirty=false,raf=0;
let wrapWas=false;function dirty(sd){const w=S.layers.some(l=>l.wrap);dirtySet.add(sd);if(w||wrapWas)dirtySet.add(sd==='front'?'back':'front');wrapWas=w;edDirty=true;sched()}
function redrawEd(){edDirty=true;sched()}
function sched(){if(!raf)raf=requestAnimationFrame(flush)}
function flush(){raf=0;for(const s of dirtySet)compose(s);dirtySet.clear();if(edDirty){edDirty=false;drawEditor()}}

/* ---------- editor ---------- */
const ed=$('ed'),ew=$('ewrap');let vs=.5;
/* print area: from the shape, or worked out from the outline of a photo (30 x 40 cm at most when the scale is known) */
function paNow(sd){const g=G[sd];if(!g)return null;if(g.pa)return g.pa;if(!g._pa){const b=bbox(g.mask)||{x:300,y:200,w:424,h:800},s=g.s,w=Math.min(b.w*.42,s?30*s:1e9),h=Math.min(b.h*.48,s?40*s:1e9);g._pa={x:b.x+b.w/2-w/2,y:b.y+b.h*.17,w,h,cw:s?w/s:0,ch:s?h/s:0}}return g._pa}
function fitEd(){const r=ew.getBoundingClientRect(),cw=r.width-20,ch=r.height-20;if(cw<20||ch<20)return;vs=Math.max(.1,Math.min(cw/W,ch/H));const dpr=Math.min(2,devicePixelRatio||1);ed.style.width=W*vs+'px';ed.style.height=H*vs+'px';ed.width=Math.round(W*vs*dpr);ed.height=Math.round(H*vs*dpr);redrawEd()}
const OVc=cv(W,H);let HATCH=null;
function hatchTile(){const t=cv(18,18),x=t.getContext('2d');x.fillStyle='rgba(255,255,255,.25)';x.fillRect(0,0,18,18);x.strokeStyle='rgba(222,30,20,.85)';x.lineWidth=3;x.beginPath();for(const o of[-18,0,18]){x.moveTo(o,18);x.lineTo(o+18,0)}x.stroke();return t}
function drawEditor(){
 const x=ed.getContext('2d'),k=ed.width/W;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,ed.width,ed.height);x.setTransform(k,0,0,k,0,0);
 if(G[side]){const o=OVc.getContext('2d');o.globalCompositeOperation='source-over';o.clearRect(0,0,W,H);for(const L of S.layers)if(L.side===side&&L.visible&&!L.wrap)drawOne(o,L,1,1);o.globalCompositeOperation='destination-out';o.drawImage(G[side].mask,0,0);
  o.globalCompositeOperation='source-atop';o.fillStyle=HATCH||(HATCH=o.createPattern(hatchTile(),'repeat'));o.fillRect(0,0,W,H);o.globalCompositeOperation='source-over';x.save();x.globalAlpha=.6;x.drawImage(OVc,0,0);x.restore();
  if(S.layers.some(L=>L.side===side&&L.visible&&L.wrap)){o.clearRect(0,0,W,H);for(const L of S.layers)if(L.side===side&&L.visible&&L.wrap)drawOne(o,L,1,1);o.globalCompositeOperation='destination-out';o.drawImage(G[side].mask,0,0);o.globalCompositeOperation='source-over';x.save();x.globalAlpha=.3;x.drawImage(OVc,0,0);x.restore()}}
 x.drawImage(comp[side],0,0);
 const PA=paNow(side);if(PA&&$('guides').checked){x.save();x.setLineDash([12,9]);x.lineWidth=1.6/vs;x.strokeStyle='rgba(232,37,26,.85)';x.strokeRect(PA.x,PA.y,PA.w,PA.h);x.setLineDash([]);x.font=`600 ${13/vs}px Inter,sans-serif`;x.fillStyle='rgba(232,37,26,.95)';x.fillText('Print area'+(PA.cw?` · ${Math.round(PA.cw)} × ${Math.round(PA.ch)} cm`:''),PA.x+4/vs,PA.y-6/vs);x.restore()}
 if(drag&&drag.gl){x.save();x.lineWidth=1.4/vs;x.strokeStyle='#d0f';x.setLineDash([6/vs,4/vs]);for(const[a,v]of drag.gl){x.beginPath();if(a==='x'){x.moveTo(v,0);x.lineTo(v,H)}else{x.moveTo(0,v);x.lineTo(W,v)}x.stroke()}x.restore()}
 const L=cur();if(L&&L.side===side){const{w,h}=dims(L);x.save();x.translate(L.x,L.y);x.rotate(L.rot*DEG);x.lineWidth=2/vs;x.strokeStyle=L.locked?'#888':thAccNow();x.strokeRect(-w/2,-h/2,w,h);
  if(!L.locked){const tc=matchMedia('(pointer:coarse)').matches,hs=(tc?26:14)/vs;x.fillStyle='#fff';x.fillRect(w/2-hs/2,h/2-hs/2,hs,hs);x.strokeRect(w/2-hs/2,h/2-hs/2,hs,hs);
  x.beginPath();x.moveTo(0,-h/2);x.lineTo(0,-h/2-34/vs);x.stroke();x.beginPath();x.arc(0,-h/2-40/vs,(tc?13:7)/vs,0,7);x.fill();x.stroke()}x.restore()}
 else if(L&&L.wrap&&L.visible)wrapOutline(x,L)}
$('guides').addEventListener('change',redrawEd);
function toC(e){const r=ed.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
function local(L,p){const a=-L.rot*DEG,dx=p.x-L.x,dy=p.y-L.y;return{x:dx*Math.cos(a)-dy*Math.sin(a),y:dx*Math.sin(a)+dy*Math.cos(a)}}
function hitTest(p){for(let i=S.layers.length-1;i>=0;i--){const L=S.layers[i];if(!L.visible||L.locked)continue;if(L.side!==side){if(L.wrap&&wrapHit(L,p))return L;continue}const{w,h}=dims(L),l=local(L,p);if(Math.abs(l.x)<=w/2&&Math.abs(l.y)<=h/2)return L}return null}
let drag=null,pend=null;const tp=new Map();
function onHandle(L,p,touch){if(!L||L.side!==side||L.locked)return null;const{w,h}=dims(L),l=local(L,p),R=(touch?30:15)/vs;if(Math.hypot(l.x-w/2,l.y-h/2)<R)return'scale';if(Math.hypot(l.x,l.y+h/2+40/vs)<R)return'rot';return null}
function pinchStart(){const L=(drag&&drag.L)||cur();if(!L||L.locked||!(L.side===side||L.wrap))return;const[a,b]=[...tp.values()];
 drag={m:'pinch',L,s0:L.scale,r0:L.rot,x0:L.x,y0:L.y,d0:Math.hypot(b.x-a.x,b.y-a.y)||1,a0:Math.atan2(b.y-a.y,b.x-a.x),m0:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};pend=null}
ed.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const p=toC(e),touch=e.pointerType==='touch';if(touch)tp.set(e.pointerId,p);
 if(touch&&tp.size===2){pinchStart();if(drag)ed.setPointerCapture(e.pointerId);return}if(tp.size>2)return;
 const L=cur(),hd=onHandle(L,p,touch);
 if(hd==='scale')drag={m:'scale',L,s0:L.scale,d0:Math.hypot(p.x-L.x,p.y-L.y)||1};else if(hd==='rot')drag={m:'rot',L};
 if(!drag){const hit=hitTest(p);if(hit){select(hit.id,true);drag={m:'move',L:hit,ux:hit.x,uy:hit.y,cx:e.clientX,cy:e.clientY}}else if(touch)pend=e.pointerId;else select(null)}
 if(drag){drag.pid=e.pointerId;ed.setPointerCapture(e.pointerId)}});
/* on touch screens one finger on an empty part scrolls the page; on a picture or text it moves it; two fingers resize and turn */
ed.addEventListener('touchstart',e=>{const L=cur(),ok=L&&!L.locked&&(L.side===side||L.wrap);if(e.touches.length>1){if(ok)e.preventDefault();return}
 const p=toC(e.touches[0]);if(onHandle(L,p,true)||hitTest(p))e.preventDefault()},{passive:false});
ed.addEventListener('pointermove',e=>{
 if(drag&&drag.pid===e.pointerId&&e.pointerType==='mouse'&&!(e.buttons&1)){endDrag(e);return}
 const p=toC(e);if(tp.has(e.pointerId))tp.set(e.pointerId,p);
 if(!drag){if(e.pointerType==='touch')return;const L=cur();let c='default';if(L&&L.side===side&&!L.locked){const{w,h}=dims(L),l=local(L,p),R=15/vs;if(Math.hypot(l.x-w/2,l.y-h/2)<R)c='nwse-resize';else if(Math.hypot(l.x,l.y+h/2+40/vs)<R)c='grab'}if(c==='default'&&hitTest(p))c='move';ed.style.cursor=c;return}
 const L=drag.L;
 if(drag.m==='pinch'){if(tp.size<2)return;const[a,b]=[...tp.values()],d=Math.hypot(b.x-a.x,b.y-a.y),an=Math.atan2(b.y-a.y,b.x-a.x);
  L.scale=clamp(drag.s0*d/drag.d0,.03,12);let r=drag.r0+(an-drag.a0)/DEG;r=((r%360)+540)%360-180;for(const k of[-180,-90,0,90,180])if(Math.abs(r-k)<3)r=k;L.rot=Math.round(r);
  L.x=drag.x0+(a.x+b.x)/2-drag.m0.x;L.y=drag.y0+(a.y+b.y)/2-drag.m0.y}
 else if(drag.m==='move'){const k=W/ed.getBoundingClientRect().width;drag.ux+=(e.clientX-drag.cx)*k;drag.uy+=(e.clientY-drag.cy)*k;drag.cx=e.clientX;drag.cy=e.clientY;L.x=drag.ux;L.y=drag.uy;drag.gl=e.altKey||L.side!==side?null:snapMove(L)}
 else if(drag.m==='scale')L.scale=clamp(drag.s0*Math.hypot(p.x-L.x,p.y-L.y)/drag.d0,.03,12);
 else{let a=Math.atan2(p.y-L.y,p.x-L.x)/DEG+90;if(a>180)a-=360;for(const k of[-180,-90,0,90,180])if(Math.abs(a-k)<4)a=k;L.rot=Math.round(a)}
 dirty(L.side);syncTools()});
const endDrag=e=>{tp.delete(e.pointerId);if(pend===e.pointerId){pend=null;if(e.type==='pointerup')select(null)}
 if(drag&&drag.m==='pinch'&&tp.size>=2){pinchStart();return}
 if(drag){const g=drag.gl;drag=null;commit();syncTools();if(g)redrawEd()}};
ed.addEventListener('pointerup',endDrag);ed.addEventListener('pointercancel',endDrag);
ed.addEventListener('lostpointercapture',e=>{if(tp.has(e.pointerId)||(drag&&drag.pid===e.pointerId))endDrag(e)});
ew.addEventListener('dragover',e=>{e.preventDefault();ew.classList.add('over')});
ew.addEventListener('dragleave',()=>ew.classList.remove('over'));
ew.addEventListener('drop',e=>{e.preventDefault();ew.classList.remove('over');let n=0;for(const f of e.dataTransfer.files)if(f.type.startsWith('image/')){addImageFile(f);n++}if(!n&&typeof webFromDrop==='function'&&webFromDrop(e.dataTransfer))setTab('ideas')});

/* ---------- history ---------- */
const hist=[];let hpos=-1,ct=0;
const clean=L=>{const o={};for(const k in L)if(k[0]!=='_')o[k]=L[k];return o};
const snap=()=>JSON.stringify({...S,layers:S.layers.map(clean)});
function commit(){clearTimeout(ct);const s=snap();if(hist[hpos]===s)return;hist.splice(hpos+1);hist.push(s);if(hist.length>80)hist.shift();hpos=hist.length-1;updUndo();hvOnCommit()}
function commitSoon(){clearTimeout(ct);ct=setTimeout(commit,400)}
function restore(s){const o=JSON.parse(s);Object.assign(S,o);S.color=/^#[0-9a-f]{6}$/i.test(String(o.color))?String(o.color).toLowerCase():'#19191b';S.colorCode=typeof o.colorCode==='string'?o.colorCode.slice(0,40):'';S.look=o.look==='clean'?'clean':'photo';S.photos={...o.photos};S.layers=o.layers.map(l=>pmCleanL({...l}));
 if(!(typeof S.type==='string'&&(PRE[S.type]||S.type==='custom'||kindOf(S.type))))S.type='tshirt';S.spec=normSpec(o.spec,S.type);S.info=normInfo(o.info);S.fabric=fabOf(o.fabric)?o.fabric:'cotton';S.pm=PM.some(p=>p[0]===o.pm)?o.pm:'dtg';S.fabAuto=o.fabAuto!==false;S.blk=blkClean(o.blk);
 stkClean();hqRestore(o);lsoRestore(o);tx2Restore(o);lblRestore(o);ordRestore(o);shpRestore(o);if(!cur())selId=null;gKey=null;$('puff').value=S.puff;rebuild();dirty('front');dirty('back');syncAll()}
function updUndo(){$('undo').disabled=hpos<=0;$('redo').disabled=hpos>=hist.length-1}
$('undo').onclick=()=>{commit();if(hpos>0){hpos--;restore(hist[hpos]);updUndo()}};
$('redo').onclick=()=>{if(hpos<hist.length-1){hpos++;restore(hist[hpos]);updUndo()}};

/* ---------- layer actions ---------- */
const lum=c=>.299*parseInt(c.slice(1,3),16)+.587*parseInt(c.slice(3,5),16)+.114*parseInt(c.slice(5,7),16);
const contrast=()=>lum(S.color)>140?'#111111':'#ffffff';
function newLayer(o){const L={id:'L'+uid(),side,x:512,y:500,scale:1,rot:0,opacity:1,visible:true,flip:false,...o};S.layers.push(L);selId=L.id;dirty(L.side);commit();syncAll();return L}
const TEXT0={kind:'text',fx:'none',fxAmt:50,font:'Anton',size:110,stroke:'#000000',strokeW:0,bold:false,italic:false,vertical:false,arc:0,spacing:0,lineH:115,align:'center',shadow:false};
function addText(t,extra){const L=newLayer({...TEXT0,text:t,color:contrast(),...extra});setTab('text');return L}
const IMG0={kind:'image',bg:'none',tol:30,colorMode:'orig',tint:'#ffffff',hue:0,sat:100,bri:100,con:100};
async function addImageURL(url,extra){const id=addAsset(url);const img=await loadAsset(id);if(!img){toast('That picture could not be opened.');return null}const c=imgToCanvas(img,1600);const L=newLayer({...IMG0,asset:id,scale:Math.min(340/c.width,340/c.height),...extra});setTab('image');return L}
function readFile(f){return new Promise((r,j)=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.onerror=j;fr.readAsDataURL(f)})}
async function fileToURL(f,max=2400){
 if(f.type==='image/svg+xml'){try{return await rasterSVG(cleanSVG(await f.text()),1400)}catch(e){return null}}
 const url=await readFile(f);const img=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=url});if(!img)return null;
 if(Math.max(img.naturalWidth,img.naturalHeight)<=max&&f.size<4e6)return url;
 const c=imgToCanvas(img,max);return/png|webp|gif/.test(f.type)?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.92)}
async function addImageFile(f){const u=await fileToURL(f);if(!u){toast('That file is not a picture this browser can open.');return}await addImageURL(u)}
function select(id,fromCanvas){selId=id;if(fromCanvas&&id&&tab!=='layers'){const L=cur();setTab(L.kind==='text'?'text':'image')}syncAll();redrawEd()}
function act(a){
 const L=cur();if(!L)return;const i=S.layers.indexOf(L);
 if(a==='del'){S.layers.splice(i,1);selId=null}
 else if(a==='lock'){L.locked=!L.locked;toast(L.locked?'Locked: it cannot be moved by mistake':'Unlocked')}
 else if(L.locked&&a!=='del'&&a!=='dup'){toast('This layer is locked. Unlock it first.');return}
 else if(a==='center')L.x=512;
 else if(a==='inside'){const pa=paNow(L.side);if(pa){const{bw,bh}=rotBox(L);if(bw>pa.w||bh>pa.h){act('fit');return}L.x=clamp(L.x,pa.x+bw/2,pa.x+pa.w-bw/2);L.y=clamp(L.y,pa.y+bh/2,pa.y+pa.h-bh/2)}}
 else if(a==='fit'){const pa=paNow(L.side);if(pa){const{w,h}=dims(L),r=L.rot*DEG,bw=Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r)),bh=Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r)),f=Math.min(1,pa.w/bw,pa.h/bh)*.98;
  if(f<1){if(L.kind==='text')L.size=Math.max(8,L.size*f);else L.scale*=f}L.x=pa.x+pa.w/2;L.y=clamp(L.y,pa.y+bh*f/2,pa.y+pa.h-bh*f/2)}}
 else if(a==='flip')L.flip=!L.flip;
 else if(a==='dup'){const c={...clean(L),id:'L'+uid(),x:L.x+30,y:L.y+30};S.layers.splice(i+1,0,c);selId=c.id}
 else if(a==='swap'){const o=L.side==='front'?'back':'front';L.side=o;setSide(o)}
 else if(a==='up'||a==='down'){const d=a==='up'?1:-1;let j=i+d;while(j>=0&&j<S.layers.length&&S.layers[j].side!==L.side)j+=d;if(j>=0&&j<S.layers.length){S.layers[i]=S.layers[j];S.layers[j]=L}}
 dirty('front');dirty('back');commit();syncAll()}
document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act));


/* ---------- snapping, collar line and quick placements ---------- */
function posNote(L,s){const{bh}=rotBox(L),dx=(L.x-512)/s,top=(L.y-bh/2-colY(L.side))/s;return` · top edge ${top.toFixed(1)} cm below the collar, `+(Math.abs(dx)<.3?'centred':`${Math.abs(dx).toFixed(1)} cm ${(dx>0)===(L.side==='front')?'to the wearer\'s left':'to the wearer\'s right'}`)}
function colY(sd){const g=G[sd];if(!g)return 0;if(g.col)return g.col;if(g._col==null){const b=bbox(g.mask)||{y:200,h:900};g._col=b.y+b.h*.07}return g._col}
function rotBox(L){const{w,h}=dims(L),r=L.rot*DEG;return{bw:Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r)),bh:Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r))}}
function snapMove(L){const T=7/vs,pa=paNow(L.side),{bw,bh}=rotBox(L),gl=[];
 const xs=[[512,0]],ys=[];if(pa){xs.push([pa.x,-1],[pa.x+pa.w,1],[pa.x+pa.w/2,0]);ys.push([pa.y,-1],[pa.y+pa.h,1],[pa.y+pa.h/2,0])}
 for(const o of S.layers)if(o!==L&&o.side===L.side&&o.visible){xs.push([o.x,0]);ys.push([o.y,0])}
 const pick=(c,half,arr)=>{let best=null;for(const[v,e]of arr){const d=v-(c+e*half*(e?1:0));if(Math.abs(d)<T&&(!best||Math.abs(d)<Math.abs(best[0])))best=[d,v]}return best};
 const bx=pick(L.x,bw/2,xs);if(bx){L.x+=bx[0];gl.push(['x',bx[1]])}
 const by=pick(L.y,bh/2,ys);if(by){L.y+=by[0];gl.push(['y',by[1]])}
 return gl.length?gl:null}
const PLACES=[['full','Full front',{w:28,top:0,side:'front'}],['chest','Centre chest',{w:22,top:7,side:'front'}],['lchest','Left chest (logo)',{w:9,top:8,dx:10,side:'front'}],['rchest','Right chest',{w:9,top:8,dx:-10,side:'front'}],
 ['hem','Lower corner',{w:8,fromBottom:8,dx:-14,side:'front'}],['neck','Back neck (under collar)',{w:8,top:2.5,side:'back'}],['yoke','Upper back',{w:26,top:6,side:'back'}],['fullback','Full back',{w:30,top:0,side:'back'}]];
(()=>{const s=$('placeSel');for(const[v,n]of PLACES){const o=document.createElement('option');o.value=v;o.textContent=n;s.append(o)}
 s.onchange=()=>{const v=s.value;s.value='';if(v)place(v)}})();
function place(v){const L=cur(),P=PLACES.find(e=>e[0]===v);if(!L||!P)return;if(L.locked)return toast('This layer is locked. Unlock it first.');const o=P[2];
 if(L.side!==o.side){L.side=o.side;setSide(o.side)}
 const g=G[L.side],s=g&&g.s||8,pa=paNow(L.side);if(!pa)return;
 const wpx=Math.min(o.w*s,pa.w),{w,h}=dims(L),f=wpx/Math.max(1,w),hpx=h*f,maxH=pa.h,f2=hpx>maxH?maxH/hpx:1,ff=f*f2;
 if(L.kind==='text')L.size=Math.max(8,L.size*ff);else L.scale=clamp(L.scale*ff,.03,12);L.rot=0;
 const H2=h*ff/2,y0=o.top===0?pa.y:colY(L.side)+(o.top??0)*s;
 L.x=512+(o.dx||0)*s*(L.side==='back'?-1:1);
 L.y=o.fromBottom?pa.y+pa.h-H2:y0+H2;
 dirty('front');dirty('back');commit();syncAll();toast(P[1]+': '+o.w+' cm wide')}

/* ---------- body measurements → clothes measurements (ease by fit, EN 13402 size) ---------- */
const EASE={slim:4,regular:10,relaxed:18,oversized:30},EN13402=[['XS',78,86],['S',86,94],['M',94,102],['L',102,110],['XL',110,118],['XXL',118,129],['3XL',129,141]];
$('bGo').onclick=()=>{const ch=+$('bChest').value,hv=+$('bHeight').value,fit=$('bFit').value,note=$('bNote');
 if(!(ch>=50&&ch<=180)){note.textContent='Type the chest measurement around the body, between 50 and 180 cm.';return}
 const h=hv>=90&&hv<=220?hv:174,f=fabOf(S.fabric),st=f?f.stretch:1,ease=EASE[fit]-(st>=2?4:st>=1?1:0),sp=S.spec;
 const C=Math.round((ch+ease)/2*2)/2,back=.1*ch+34.8+.25*(h-174),lf=sp.length==='crop'?.72:sp.length==='long'?1.11:1,L=Math.round(1.15*(back+20.5)*lf*(sp.band?.965:1));
 const Sh=Math.round((.46*ch+(fit==='oversized'?8:fit==='relaxed'?3:0))*2)/2,arm=.36*h;
 const sl={long:Math.round(arm+1-(fit==='oversized'?5:0)),'34':Math.round(arm*.72),elbow:Math.round(arm*.5),short:Math.round(18+ch*.04+(fit==='oversized'?4:0)),cap:Math.round(8+ch*.02)}[sp.sleeve]||0;
 const z=(EN13402.find(r=>ch<r[2])||EN13402[EN13402.length-1])[0],size=ch<78?'XS':z;
 S.spec=normSpec({...sp,size,fit:fit==='relaxed'?'regular':fit,m:{...sp.m,chest:C,length:L,shoulder:Sh,sleeve:sl}},'custom');S.type='custom';rebuild();commit();syncClothes();
 note.textContent=`Suggested size ${size} (EN 13402: chest ${(EN13402.find(r=>r[0]===size)||[])[1]}–${(EN13402.find(r=>r[0]===size)||[])[2]} cm). Clothes chest ${C} cm flat = ${C*2} cm around: +${(C*2-ch).toFixed(0)} cm room (${fit}${st>=2?', less because this fabric stretches':''}). Length ${L} cm, shoulder ${Sh} cm${sl?', sleeve '+sl+' cm':''}. These are estimates: check them on a garment that fits.`};

/* ---------- shop barcodes: link a code to a garment so scanning it later opens that garment ---------- */
const CODEKEY='tee-studio-codes';let lastCode=null;
function codeMap(){try{const o=JSON.parse(localStorage.getItem(CODEKEY)||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}}
$('linkCode').onclick=()=>{if(!lastCode)return;const m=codeMap(),name=kindLabel(S.type).slice(0,24),k=Object.keys(m);if(k.length>=500)delete m[k[0]];
 m[lastCode]={n:name,t:tagText(name)};try{localStorage.setItem(CODEKEY,JSON.stringify(m));$('linkCode').hidden=true;$('scanMsg').textContent=`Linked. Scanning this code again opens "${name}" with these measurements, fabric and colour.`}catch(e){toast('Could not save: the browser storage is full.')}};
async function decodeMore(img){try{const H5=await lib('h5q'),F=window.Html5QrcodeSupportedFormats,fm=F?[F.QR_CODE,F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128,F.CODE_39,F.DATA_MATRIX,F.ITF]:undefined;
 const q=new H5('h5q',fm?{formatsToSupport:fm,verbose:false}:{verbose:false});for(const m of[1600,1000]){const blob=await new Promise(r=>imgToCanvas(img,m).toBlob(r,'image/jpeg',.92));
  try{const r=await q.scanFileV2(new File([blob],'scan.jpg',{type:'image/jpeg'}),false);if(r&&r.decodedText)return[{format:(r.result&&r.result.format&&r.result.format.formatName)||'barcode',text:r.decodedText}]}catch(e){}}}catch(e){}return[]}

/* ---------- colourways: the design on every swatch colour, with a contrast warning ---------- */
function relLum(r,g,b){const f=v=>(v/=255)<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);return .2126*f(r)+.7152*f(g)+.0722*f(b)}
function designInk(){const c=cv(128,160),x=c.getContext('2d');x.setTransform(128/W,0,0,160/H,0,0);drawLayers(x,'front',1,1);x.setTransform(1,0,0,1,0,0);
 if(G.front){x.globalCompositeOperation='destination-in';x.drawImage(G.front.mask,0,0,128,160)}const d=x.getImageData(0,0,128,160).data,px=[];for(let i=0;i<d.length;i+=16)if(d[i+3]>160)px.push(relLum(d[i],d[i+1],d[i+2]));return px}
let cwRun=0;
$('cwBtn').onclick=async()=>{await fontsReady();const run=++cwRun,keep=S.color,bInk=blkInk(),dl=$('cwDlg'),grid=$('cwGrid'),ink=designInk();grid.replaceChildren();dl.hidden=false;$('cwClose').focus();
 for(const[c,n]of SW){if(dl.hidden||run!==cwRun)break;const was=S.color;S.color=c;rebuild();compose('front');const t=cv(150,188),x=t.getContext('2d');x.fillStyle='#e4e3df';x.fillRect(0,0,150,188);x.drawImage(comp.front,0,0,150,188);S.color=was;rebuild();
  const gl=relLum(parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)),low=bInk?blkLowC(bInk,c):ink.length>20&&ink.filter(l=>(Math.max(l,gl)+.05)/(Math.min(l,gl)+.05)<1.6).length/ink.length>.5;
  const b=document.createElement('button');b.className='cw'+(c===keep?' on':'');b.append(t);const s=document.createElement('span');s.textContent=n;b.append(s);if(low){const w=document.createElement('span');w.className='bad';w.textContent='Low contrast';b.append(w)}
  b.onclick=()=>{dl.hidden=true;setColor(c)};grid.append(b);await new Promise(r=>setTimeout(r,0))}
 dirty('front');dirty('back')};
$('cwClose').onclick=()=>{$('cwDlg').hidden=true;$('cwBtn').focus()};
$('cwDlg').addEventListener('click',e=>{if(e.target===$('cwDlg'))$('cwClose').click()});
document.addEventListener('keydown',e=>{if($('cwDlg').hidden)return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();$('cwClose').click()}});

/* ---------- background behind the clothes, and the light / dark look ---------- */
const UIKEY='tee-studio-ui',BGS=[['auto','Auto (follows the app look)',null,null],['white','White','#ffffff','#e6e5e1'],['light','Light grey','#f4f3f0','#cbc9c4'],['grey','Grey','#a6a7ad','#66676d'],['dark','Dark grey','#4a4b52','#222327'],['black','Black','#26262a','#000000'],
 ['beige','Beige','#f7eedf','#d8c5a4'],['sky','Sky blue','#e3effa','#99bce0'],['mint','Mint','#e6f6ed','#a2d3b9'],['pink','Pink','#fde9ef','#e5abbc'],['lilac','Lilac','#efe8fb','#b9a5e0'],['custom','Your own colour',null,null]];
const TH_LIST=[['black','Black','#111113'],['charcoal','Charcoal','#3b3d42'],['navy','Navy','#1f2f5f'],['ocean','Ocean','#1d5a8a'],['teal','Teal','#11605f'],['forest','Forest','#1f5132'],['olive','Olive','#5a5a24'],
 ['burgundy','Burgundy','#6e1f30'],['plum','Plum','#5e2456'],['purple','Purple','#4d2c82'],['rose','Rose','#a34d68'],['coffee','Coffee','#5c4030'],['sand','Sand','#a89272'],['slate','Slate','#4a5a6a']],
 TH_ACCS=[['Red','#e8251a'],['Orange','#d4440c'],['Gold','#a87b00'],['Lime','#668c00'],['Green','#14904a'],['Turquoise','#0a9396'],['Blue','#2b6ef2'],['Violet','#8f52f2'],['Pink','#db2f7a']],
 TH_BLK=[{bg:'#ecebe8',panel:'#ffffff',soft:'#f4f3f0',line:'#dcdad5',mute:'#5b5b64'},{bg:'#111113',panel:'#1b1c20',soft:'#25262b',line:'#2e2f35',mute:'#a7a7b0'}],TH_INK=['#141417','#f2f1ee'],TH_RED='#e8251a';
const UI={ui:'auto',bg:'auto',col:'#a9c7e8',shot:true,theme:'black',acc:'#e8251a'};
try{const o=JSON.parse(localStorage.getItem(UIKEY)||'null');if(o&&typeof o==='object'){if(['auto','light','dark'].includes(o.ui))UI.ui=o.ui;if(BGS.some(b=>b[0]===o.bg))UI.bg=o.bg;if(/^#[0-9a-f]{6}$/i.test(o.col||''))UI.col=o.col;UI.shot=o.shot!==false;thLoad(o)}}catch(e){}
function mixHex(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function bgPair(){if(UI.bg==='custom')return[mixHex(UI.col,'#ffffff',.3),mixHex(UI.col,'#000000',.32)];const b=BGS.find(b=>b[0]===UI.bg);return b&&b[2]?[b[2],b[3]]:null}
function shotBg(){return UI.shot&&bgPair()||['#fbfaf8','#d4d2cd']}
function applyUI(){const r=document.documentElement,p=bgPair();r.style.colorScheme=UI.ui==='auto'?'':UI.ui;
 if(p){r.style.setProperty('--st1',p[0]);r.style.setProperty('--st2',p[1]);r.style.setProperty('--stage',`radial-gradient(120% 90% at 50% 30%,${p[0]},${p[1]})`)}
 else for(const k of['--st1','--st2','--stage'])r.style.removeProperty(k);thApply(r,p);
 document.querySelectorAll('[data-ui]').forEach(b=>{const on=b.dataset.ui===UI.ui;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
 document.querySelectorAll('#bgSw button').forEach(b=>{const on=b.dataset.bg===UI.bg;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 $('bgCol').value=UI.col;$('bgShot').checked=UI.shot;try{localStorage.setItem(UIKEY,JSON.stringify(UI))}catch(e){}}
for(const[id,n,a,b]of BGS){const e=document.createElement('button');e.type='button';e.dataset.bg=id;e.title=n;e.setAttribute('aria-label',n);
 e.style.background=id==='auto'?'linear-gradient(135deg,#f4f3f0 50%,#26262a 50%)':id==='custom'?'conic-gradient(#f44,#fd4,#4d6,#4cf,#46f,#d4f,#f44)':`radial-gradient(circle at 40% 35%,${a},${b})`;
 e.onclick=()=>{UI.bg=id;applyUI();if(id==='custom')try{$('bgCol').showPicker()}catch(err){$('bgCol').focus()}};$('bgSw').append(e)}
document.querySelectorAll('[data-ui]').forEach(b=>b.onclick=()=>{UI.ui=b.dataset.ui;applyUI()});
$('bgCol').addEventListener('input',e=>{UI.col=e.target.value;UI.bg='custom';applyUI()});
$('bgShot').onchange=e=>{UI.shot=e.target.checked;applyUI()};
/* ---------- app colour and highlight colour (UI.theme: preset id or '#rrggbb'; UI.acc: '#rrggbb') ---------- */
function thOkl(h){const f=c=>(c/=255)<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4),[r,g,b]=[1,3,5].map(i=>f(parseInt(h.slice(i,i+2),16))),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;return[.2104542553*l+.793617785*m-.0040720468*s,Math.hypot(A,B),Math.atan2(B,A)]}
function thOkHex(L,C,H){L=clamp(L,0,1);const t=c=>{const a=c*Math.cos(H),b=c*Math.sin(H),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]},inG=v=>v.every(x=>x>-1e-4&&x<1.0001);let v=t(C);if(!inG(v)){let lo=0,hi=C;for(let i=0;i<24;i++){const md=(lo+hi)/2;inG(t(md))?lo=md:hi=md}v=t(lo)}return'#'+v.map(x=>(x=clamp(x,0,1),Math.round(255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055)).toString(16).padStart(2,'0'))).join('')}
function thCon(a,b){const y=h=>relLum(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))),p=y(a),q=y(b);return(Math.max(p,q)+.05)/(Math.min(p,q)+.05)}
function thPal(hex){const[L0,C0,H]=thOkl(hex),w=clamp((.04-C0)/.02,0,1),d=w*clamp(L0-.2,0,.06),e=w*clamp(Math.min(L0-.2,.92-L0),0,.06),T=[[.93-.6*e,.03],[.985-.2*e,.01],[.955-.6*e,.02],[.86-.6*e,.03],[.48,.025],[.19+d,.06],[.235+d,.06],[.28+d,.06],[.34+d,.06],[.75,.03]];// [light, dark]; d,e: a lighter grey (Charcoal) moves the surfaces so it does not look like Black
 return[0,1].map(m=>{const o={},f=(i,ok)=>{let[L,c]=T[m*5+i],h;c=Math.min(C0,c);while(!ok(h=thOkHex(L,c,H))&&L>.01&&L<.99)L+=(i<4)===!m?.005:-.005;return h};// surfaces move away from the text colour, grey text moves away from the surfaces
  ['bg','panel','soft','line'].forEach((k,i)=>o[k]=f(i,h=>i>2||thCon(TH_INK[m],h)>=7));o.mute=f(4,h=>thCon(h,o.panel)>=4.5&&thCon(h,o.soft)>=4.5);return o})}
function thInk(a){return thCon(a,'#ffffff')>=thCon(a,'#111111')?'#ffffff':'#111111'}
function thAccFit(a,P){const[L0,C,H]=thOkl(a),ok=h=>Math.min(thCon(h,P.panel),thCon(h,P.soft))>=3&&(h===TH_RED||thCon(h,thInk(h))>=4.5);if(ok(a))return a;// nearest lightness that stands out from the panels (3:1) with easy-to-read text on it (4.5:1); today's red is kept as it is
 const r=[-.005,.005].map(d=>{let L=L0,h=a;while(!ok(h)&&(d<0?L>0:L<1))h=thOkHex(L+=d,C,H);return[ok(h)?Math.abs(L-L0):9,h]}).sort((x,y)=>x[0]-y[0])[0];return r[0]<9?r[1]:a}
let thA=[TH_RED,TH_RED];
function thDark(){return UI.ui==='dark'||UI.ui==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches}
function thAccNow(){return thA[thDark()?1:0]}
function thLoad(o){const hx=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);if(TH_LIST.some(t=>t[0]===o.theme)||hx(o.theme))UI.theme=o.theme.toLowerCase();if(hx(o.acc))UI.acc=o.acc.toLowerCase()}
function thApply(r,p){const own=UI.theme[0]==='#',blk=UI.theme==='black',base=own?UI.theme:(TH_LIST.find(t=>t[0]===UI.theme)||TH_LIST[0])[2],P=blk?TH_BLK:thPal(base),ld=(a,b)=>a===b?a:`light-dark(${a}, ${b})`,set=(k,v)=>v?r.style.setProperty(k,v):r.style.removeProperty(k);
 for(const k of['bg','panel','soft','line','mute'])set('--'+k,blk?'':ld(P[0][k],P[1][k]));
 thA=[0,1].map(m=>thAccFit(UI.acc,P[m]));const I=thA.map(thInk);set('--acc',thA[0]===thA[1]&&thA[0]===TH_RED?'':ld(...thA));set('--acc-ink',I[0]===I[1]&&I[0]==='#ffffff'?'':ld(...I));
 if(!p&&!blk){const[,C,H]=thOkl(base),t=(L,c)=>thOkHex(L,Math.min(C,c),H);set('--st1',ld(t(.985,.012),t(.37,.045)));set('--st2',ld(t(.86,.03),t(.225,.04)))}
 const tc=UI.ui==='auto'?[P[0].bg,P[1].bg]:Array(2).fill(P[UI.ui==='dark'?1:0].bg);document.querySelectorAll('meta[name=theme-color]').forEach((m,i)=>m.content=tc[i]);
 document.querySelectorAll('#thSw button').forEach(b=>{const on=b.dataset.th===UI.theme;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('thCol').classList.toggle('on',own);if(own&&$('thCol').value!==UI.theme)$('thCol').value=UI.theme;
 let ap=false;document.querySelectorAll('#acSw button').forEach(b=>{const on=b.dataset.acc===UI.acc;ap=ap||on;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('acCol').classList.toggle('on',!ap);if(!ap&&$('acCol').value!==UI.acc)$('acCol').value=UI.acc;
 UI.pre={css:Object.fromEntries(['--bg','--panel','--soft','--line','--mute','--acc','--acc-ink','--st1','--st2','--stage'].map(k=>[k,r.style.getPropertyValue(k)]).filter(a=>a[1])),tc};redrawEd()}
for(const[id,n,c]of TH_LIST){const e=document.createElement('button');e.type='button';e.dataset.th=id;e.title=n;e.setAttribute('aria-label',n);e.style.background=`radial-gradient(circle at 40% 35%,${mixHex(c,'#ffffff',.22)},${c})`;e.onclick=()=>{UI.theme=id;applyUI()};$('thSw').insertBefore(e,$('thCol'))}
for(const[n,c]of TH_ACCS){const e=document.createElement('button');e.type='button';e.dataset.acc=c;e.title=n;e.setAttribute('aria-label',n);e.style.background=c;e.onclick=()=>{UI.acc=c;applyUI()};$('acSw').insertBefore(e,$('acCol'))}
for(const[id,k]of[['thCol','theme'],['acCol','acc']])for(const ev of['input','change'])$(id).addEventListener(ev,e=>{const v=e.target.value.toLowerCase();if(UI[k]!==v){UI[k]=v;applyUI()}});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',redrawEd);
document.addEventListener('click',e=>{if(!e.target.closest('#bgMenu'))$('bgMenu').open=false});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;for(const id of['bgMenu','expMenu']){const m=$(id);if(m&&m.open){m.open=false;m.querySelector('summary').focus();e.preventDefault();e.stopImmediatePropagation();return}}});
applyUI();

/* ---------- wrap-around: a layer that runs past the side of the clothes continues on the other side ----------
   Seen from the front, the right edge is the wearer's left side; seen from the back it is the left edge.
   So the part past the right edge continues from the other side's left edge (and the other way round),
   row by row, following the outline of the body. */
const WRC=cv(W,H);
function rowEdges(sd){const g=G[sd];if(!g||!g.mask)return null;if(g._rows&&g._rowsM===g.mask)return g._rows;
 const x=WRC.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,W,H);x.drawImage(g.mask,0,0,W,H);const d=x.getImageData(0,0,W,H).data,A=(px,y)=>px>=0&&px<W&&d[(y*W+px)*4+3]>=128;
 const l=new Float32Array(H).fill(-1),r=new Float32Array(H).fill(-1);
 for(let y=0;y<H;y++){const c=W>>1;let a=-1,b=-1;if(A(c,y))a=b=c;else for(let k=1;k<240&&(a<0||b<0);k++){if(a<0&&A(c-k,y))a=c-k;if(b<0&&A(c+k,y))b=c+k}
  if(a<0&&b<0)continue;if(a<0)a=b;else if(b<0)b=a;while(A(a-1,y))a--;while(A(b+1,y))b++;l[y]=a;r[y]=b+1}
 const sm=v=>{const o=new Float32Array(H).fill(-1),tt=[];for(let y=0;y<H;y++){if(v[y]<0)continue;tt.length=0;for(let k=-4;k<=4;k++){const w=v[y+k];if(w>=0)tt.push(w)}tt.sort((a,b)=>a-b);o[y]=tt[tt.length>>1]}return o};
 g._rows={l:sm(l),r:sm(r)};g._rowsM=g.mask;return g._rows}
function wrapRuns(L,sd){const eh=rowEdges(L.side),eo=rowEdges(sd);if(!eh||!eo)return[];const{bw,bh}=rotBox(L),y0=Math.max(0,Math.floor(L.y-bh/2)),y1=Math.min(H,Math.ceil(L.y+bh/2)),xl=L.x-bw/2,xr=L.x+bw/2,runs=[],Q=v=>Math.round(v/3)*3;
 for(const sdn of['R','L']){let u=null;
  for(let y=y0;y<y1;y++){const lh=eh.l[y],rh=eh.r[y],lo=eo.l[y],ro=eo.r[y];let ok=lh>=0&&lo>=0,sh=0,ed=0;
   if(ok){if(sdn==='R'){ok=xr>rh;sh=Q(lo-rh);ed=Q(lo)}else{ok=xl<lh;sh=Q(ro-lh);ed=Q(ro)}}
   if(ok&&u&&u.sh===sh&&u.ed===ed&&u.y1===y){u.y1=y+1;continue}
   if(u)runs.push(u);u=ok?{side:sdn,sh,ed,lo:ed,ro:ed,y0:y,y1:y+1}:null}
  if(u)runs.push(u)}
 return runs}
function wrapGroups(rs){const by=new Map();for(const u of rs){if(!by.has(u.sh))by.set(u.sh,[]);by.get(u.sh).push(u)}return by}
function wrapClip(x,us,q){x.beginPath();for(const u of us){if(u.side==='R')x.rect(u.lo*q,u.y0*q,(W-u.lo)*q,(u.y1-u.y0)*q);else x.rect(0,u.y0*q,u.ro*q,(u.y1-u.y0)*q)}x.clip()}
function drawWrap(x,L,sd,q,mult){const rs=wrapRuns(L,sd);if(!rs.length)return;const b=bitmap(L,q);if(!b)return;for(const[sh,us]of wrapGroups(rs)){x.save();wrapClip(x,us,q);x.translate(sh*q,0);drawOne(x,L,q,mult,b);x.restore()}}
function wrapHit(L,p){const{w,h}=dims(L);for(const u of wrapRuns(L,side)){if(p.y<u.y0||p.y>=u.y1||(u.side==='R'?p.x<u.lo:p.x>u.ro))continue;const l=local(L,{x:p.x-u.sh,y:p.y});if(Math.abs(l.x)<=w/2&&Math.abs(l.y)<=h/2)return true}return false}
function wrapOutline(x,L){const{w,h}=dims(L),e=2/vs;x.save();x.lineWidth=e;x.strokeStyle=thAccNow();x.setLineDash([8/vs,6/vs]);
 for(const[sh,us]of wrapGroups(wrapRuns(L,side))){x.save();x.beginPath();for(const u of us){if(u.side==='R')x.rect(u.lo,u.y0-e,W-u.lo,u.y1-u.y0+2*e);else x.rect(0,u.y0-e,u.ro,u.y1-u.y0+2*e)}x.clip();x.translate(L.x+sh,L.y);x.rotate(L.rot*DEG);x.strokeRect(-w/2,-h/2,w,h);x.restore()}x.restore()}

/* ---------- phone: bottom bar and hints ---------- */
document.querySelectorAll('#mnav [data-go]').forEach(b=>b.onclick=()=>{const g=b.dataset.go;let el;
 if(g==='design')el=document.querySelector('.editor');else if(g==='3d')el=$('v3');else{setTab(g);el=document.querySelector('.side')}
 el.scrollIntoView({behavior:'smooth',block:'start'})});
if(matchMedia('(pointer:coarse)').matches)$('toolsNone').textContent='Tap a picture or text to choose it, then drag it. Use two fingers to make it bigger or smaller and to turn it. Drag an empty part to scroll.';

