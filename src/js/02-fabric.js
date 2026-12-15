/* ---------- fabric surface ----------
   Each fabric has a surface pattern drawn in code (no image files). A pattern is a height field over a square tile
   that is `cm` centimetres wide. From it come: a darkening layer and a lightening layer for the 2D picture,
   and a bump map for the 3D view. All numbers are in cm, so the weave keeps its real size on every garment. */
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
/* smooth value noise on a periodic grid (n cells across the tile) */
function vnoise(R,n){const g=new Float32Array(n*n);for(let i=0;i<g.length;i++)g[i]=R()*2-1;
 return(u,v)=>{const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),G=(a,b)=>g[((b%n+n)%n)*n+((a%n+n)%n)];
  return(G(i,j)*(1-sx)+G(i+1,j)*sx)*(1-sy)+(G(i,j+1)*(1-sx)+G(i+1,j+1)*sx)*sy}}
const TEX={
 /* plain knit: tiny vertical loops, slightly uneven */
 jersey:{hz:18,cm:2,f(u,v,R,N){const w=Math.sin(u*2*Math.PI*28)*.5,l=Math.abs(Math.sin(v*2*Math.PI*36+(Math.floor(u*28)%2)*1.6));return .35*w*l+.25*N[0](u,v)}},
 slub:{hz:18,cm:8,init(R){const s=[];for(let i=0;i<70;i++)s.push([R(),R(),.04+R()*.4,.004+R()*.006]);return s},
  f(u,v,R,N,S){let h=.25*Math.sin(u*2*Math.PI*112)*Math.abs(Math.sin(v*2*Math.PI*144))+.2*N[0](u,v);for(const[a,b,l,t]of S){let du=u-a;du-=Math.round(du);let dv=v-b;dv-=Math.round(dv);if(Math.abs(du)<l/2&&Math.abs(dv)<t){const e=1-Math.abs(dv)/t,m=1-Math.pow(Math.abs(du)/(l/2),4);h+=.9*e*m}}return h}},
 heather:{hz:20,cm:2,init(R){const s=[];for(let i=0;i<220;i++)s.push([R(),R(),R()<.5?-1:1,.02+R()*.05]);return s},
  f(u,v,R,N,S){let h=.15*N[0](u,v);for(const[a,b,sg,l]of S){let du=u-a;du-=Math.round(du);let dv=v-b;dv-=Math.round(dv);if(Math.abs(dv)<.008&&Math.abs(du)<l)h+=sg*.9*(1-Math.abs(du)/l)}return h},color:true},
 pique:{hz:9,cm:1,f(u,v){const x=u*7,y=v*9,cx=x-Math.round(x),cy=y-Math.round(y)+(Math.round(x)%2?.5:0),d=Math.hypot(cx,cy-Math.round(cy));return .9*(1-Math.min(1,d/.42))-.35}},
 rib:{hz:4.5,cm:2,f(u,v,R,N){return .8*Math.sin(u*2*Math.PI*9)+.12*Math.sin(v*2*Math.PI*60)+.1*N[0](u,v)}},
 rib2:{hz:2.5,cm:2,f(u,v,R,N){const p=(u*5)%1;return(p<.5?.8:-.6)*Math.sin((p%.5)*2*Math.PI)+.1*N[0](u,v)}},
 interlock:{hz:16,cm:1,f(u,v,R,N){return .2*Math.sin(u*2*Math.PI*14)*Math.sin(v*2*Math.PI*16)+.2*N[0](u,v)}},
 waffle:{hz:3,cm:2,f(u,v){const x=(u*6)%1,y=(v*6)%1,e=Math.min(x,1-x,y,1-y);return e<.12?.9:-.45+.3*Math.min(1,(e-.12)*4)}},
 terry:{hz:15,cm:2,f(u,v,R,N){return .3*Math.sin(u*2*Math.PI*24)*Math.abs(Math.sin(v*2*Math.PI*30))+.35*N[1](u,v)}},
 fleece:{hz:3,cm:4,f(u,v,R,N){return .55*N[1](u,v)+.3*N[2](u,v)}},
 sherpa:{hz:5,cm:4,init(R){const s=[];for(let i=0;i<180;i++)s.push([R(),R(),.012+R()*.02]);return s},
  f(u,v,R,N,S){let h=-.5;for(const[a,b,r]of S){let du=u-a;du-=Math.round(du);let dv=v-b;dv-=Math.round(dv);const d=Math.hypot(du,dv);if(d<r)h=Math.max(h,.9*Math.sqrt(1-(d/r)**2)-.2)}return h+.2*N[2](u,v)}},
 velour:{hz:3,cm:4,f(u,v,R,N){return .25*N[1](u,v)}},
 mesh:{hz:7,cm:1,f(u,v){const x=u*6,y=v*7,cx=x-Math.round(x),oy=Math.round(x)%2?.5:0,cy=y+oy-Math.round(y+oy),d=Math.hypot(cx,cy);return d<.26?-1:.4}},
 twill:{hz:20,cm:1,f(u,v,R,N){return .7*Math.sin((u+v)*2*Math.PI*14)+.15*N[0](u,v)}},
 denim:{hz:16,cm:6,init(R){const s=[];for(let i=0;i<60;i++)s.push([R(),R(),.05+R()*.3,.002+R()*.003]);return s},
  f(u,v,R,N,S){let h=.55*Math.sin((u*1.2+v)*2*Math.PI*60)+.2*N[0](u,v);for(const[a,b,l,t]of S){let du=u-a;du-=Math.round(du);let dv=v-b;dv-=Math.round(dv);if(Math.abs(du)<t&&Math.abs(dv)<l/2)h+=.6*(1-Math.abs(du)/t)}return h},color:true},
 poplin:{hz:40,cm:1,f(u,v,R,N){return .25*Math.sin(u*2*Math.PI*40)*Math.sin(v*2*Math.PI*24)+.1*N[0](u,v)}},
 oxford:{hz:28,cm:1,f(u,v){const a=Math.floor(u*14)%2,b=Math.floor(v*14)%2;return(a^b?.5:-.3)*Math.abs(Math.sin(u*2*Math.PI*28))}},
 linen:{hz:14,cm:6,init(R){const s=[];for(let i=0;i<90;i++)s.push([R(),R(),.05+R()*.25,.002+R()*.004,R()<.5]);return s},
  f(u,v,R,N,S){let h=.25*Math.sin(u*2*Math.PI*84)*Math.sin(v*2*Math.PI*84)+.25*N[0](u,v);for(const[a,b,l,t,vert]of S){let du=u-a;du-=Math.round(du);let dv=v-b;dv-=Math.round(dv);const p=vert?du:dv,q=vert?dv:du;if(Math.abs(p)<t&&Math.abs(q)<l/2)h+=.7*(1-Math.abs(p)/t)}return h},color:true},
 canvas:{hz:12,cm:1,f(u,v){return .6*Math.sin(u*2*Math.PI*12)*Math.sin(v*2*Math.PI*12)}},
 satin:{hz:1,cm:4,f(u,v,R,N){return .12*N[1](u,v)}},
};
/* height field of one tile, cached: Float32Array size n*n with values about -1..1 */
const texCache=new Map();
function texField(id,n){const key=id+'|'+n;if(texCache.has(key))return texCache.get(key);const T=TEX[id]||TEX.jersey,R=rng(7+id.length*131),N=[vnoise(R,24),vnoise(R,10),vnoise(R,5)],S=T.init?T.init(R):null,a=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=T.f(i/n,j/n,R,N,S);a[j*n+i]=v>1?1:v<-1?-1:v}
 if(texCache.size>40)texCache.delete(texCache.keys().next().value);texCache.set(key,a);return a}
/* tile canvases for a fabric at `pxcm` pixels per cm: dk (multiply), lt (screen), bump (grey).
   The pattern is first drawn with at least 4 pixels per thread and then shrunk smoothly, so threads finer than a
   screen pixel blend into an even tone instead of making stripes (moiré). */
function texTiles(id,pxcm,strength){const T=TEX[id]||TEX.jersey,n=clamp(Math.round(T.cm*pxcm),8,512),r=clamp(Math.round(T.cm*T.hz*4),n,512),a=texField(id,r);
 const mk=()=>{const c=cv(r,r);return[c,c.getContext('2d').createImageData(r,r)]},[dk,dd]=mk(),[lt,ld]=mk(),[bp,bd]=mk(),st=strength;
 for(let i=0;i<a.length;i++){const v=a[i],o=i*4,d=255*(1-st*Math.max(0,-v)),l=255*st*.7*Math.max(0,v),b=128+127*v;
  dd.data[o]=dd.data[o+1]=dd.data[o+2]=d;dd.data[o+3]=255;ld.data[o]=ld.data[o+1]=ld.data[o+2]=l;ld.data[o+3]=255;bd.data[o]=bd.data[o+1]=bd.data[o+2]=b;bd.data[o+3]=255}
 dk.getContext('2d').putImageData(dd,0,0);lt.getContext('2d').putImageData(ld,0,0);bp.getContext('2d').putImageData(bd,0,0);
 const down=c=>{if(r===n)return c;let src=c,w=r;while(w/2>=n){const h=cv(Math.round(w/2),Math.round(w/2)),hx=h.getContext('2d');hx.imageSmoothingQuality='high';hx.drawImage(src,0,0,h.width,h.height);src=h;w=h.width}
  const o=cv(n,n),ox=o.getContext('2d');ox.imageSmoothingQuality='high';ox.drawImage(src,0,0,n,n);return o};
 return{dk:down(dk),lt:down(lt),bp:down(bp),n}}
/* ---------- fabrics ----------
   pm = print methods: 2 good, 1 possible with care, 0 not suitable.
   rough = 3D roughness, bump = 3D bump strength, str = 2D surface strength, drape: 0 stiff .. 2 fluid. */
const PM=[['dtg','Direct to garment (DTG)'],['scr','Screen print'],['dtf','Transfer film (DTF)'],['sub','Sublimation'],['emb','Embroidery'],['htv','Vinyl (HTV)'],
 ['pnc','Print and cut transfer'],['htp','Heat transfer paper'],['fol','Foil transfer'],['pat','Patch (sewn or iron-on)'],['gem','Rhinestones and studs (hot-fix)'],['lsr','Laser etching'],['aop','All-over print (cut and sew)']];
const FGROUPS=[['knit','T-shirt knits'],['sweat','Sweatshirt and fleece'],['sport','Sport and performance'],['eco','Natural and eco'],['woven','Woven (shirts, jackets)']];
const F=(id,grp,name,comp,gsm,stretch,tex,rough,bump,str,drape,pm,note)=>({id,grp,name,comp,gsm,stretch,tex,rough,bump,str,drape,pm:Object.fromEntries(PM.map((p,i)=>[p[0],pm[i]])),note});
const FABRICS=[
 F('cotton','knit','Cotton jersey','100% ring-spun cotton','150–180',2,'jersey',.92,.35,.28,1,[2,2,2,0,1,2],'The classic T-shirt. Soft, breathable, best for DTG.'),
 F('carded','knit','Carded heavy cotton','100% carded (open-end) cotton; heathers 50/50 or 90/10','170–200',1,'jersey',.95,.42,.32,.8,[1,2,2,0,1,2],'Budget promo tee (Gildan 5000 type, 5.3 oz). Slightly fuzzy and matte; screen print and DTF give the best results.'),
 F('combed','knit','Fine combed cotton','100% combed ring-spun cotton','135–150',2,'jersey',.9,.25,.2,1.4,[2,2,2,0,1,2],'Light and smooth. Fashion-fit tees.'),
 F('heavy','knit','Heavyweight cotton','100% cotton, tight knit','200–260',1,'jersey',.94,.45,.34,.6,[2,2,2,0,2,2],'Thick, boxy, premium. Holds its shape; good for oversized tees.'),
 F('gdyed','knit','Garment-dyed heavyweight','100% ring-spun cotton, dyed after sewing','200–240',1,'jersey',.95,.45,.32,.6,[1,2,2,0,2,2],'Washed, slightly mottled vintage colour (Comfort Colors 1717 type, 6.1 oz). Already pre-shrunk; colour varies between batches.'),
 F('slub','knit','Slub jersey','100% cotton slub yarn','140–170',2,'slub',.93,.55,.4,1.3,[1,2,2,0,1,2],'Uneven yarn gives a textured, vintage look. Prints look slightly broken.'),
 F('cvc','knit','Heather CVC','52% cotton, 48% polyester','145–165',2,'heather',.88,.3,.3,1.2,[1,2,2,0,1,2],'Speckled heather colour. DTG prints look a little softer.'),
 F('triblend','knit','Tri-blend','50% polyester, 25% cotton, 25% rayon','110–135',3,'heather',.85,.25,.32,1.8,[1,1,2,1,1,1],'Very soft and drapey. Vintage faded print look.'),
 F('polycotton','knit','Poly-cotton 50/50','50% cotton, 50% polyester','150–180',2,'jersey',.86,.3,.26,1.1,[1,2,2,0,1,2],'Less shrinking, keeps colour. Use low-bleed inks on dark colours.'),
 F('pique','knit','Piqué','100% cotton or cotton/poly piqué','200–230',1,'pique',.94,.7,.45,.6,[1,1,2,0,2,1],'Honeycomb knit of polo shirts. Embroidery is the classic choice.'),
 F('rib','knit','Rib 1×1','95% cotton, 5% elastane','180–220',3,'rib',.9,.7,.45,1.2,[1,1,1,0,1,1],'Very stretchy. Fitted tees, tanks, crops. Print may crack when stretched.'),
 F('rib2','knit','Rib 2×2','95% cotton, 5% elastane','220–260',3,'rib2',.9,.85,.5,1,[0,1,1,0,1,1],'Bold ribs. Cuffs, bands and fitted tops.'),
 F('interlock','knit','Interlock','100% cotton double knit','200–240',1,'interlock',.9,.2,.18,.8,[2,2,2,0,2,2],'Smooth on both sides, thicker, no curling.'),
 F('waffle','knit','Waffle (thermal)','100% cotton or cotton/poly waffle','200–260',2,'waffle',.95,1,.5,.7,[0,1,1,0,2,1],'Grid texture. Long sleeves and layering. Too uneven for DTG.'),
 F('modal','knit','Modal jersey','92% modal, 8% elastane','160–190',3,'interlock',.72,.15,.15,2,[1,1,2,0,1,1],'Silky and cool with fluid drape.'),
 F('terry','sweat','French terry','80% cotton, 20% polyester (loops inside)','240–320',1,'terry',.93,.4,.3,.5,[2,2,2,0,2,2],'Sweatshirts and hoodies. Smooth face, loops inside. Not brushed.'),
 F('fleece','sweat','Brushed fleece','80% cotton, 20% polyester (brushed inside)','270–350',1,'fleece',.95,.25,.22,.4,[2,2,2,0,2,2],'Warm classic hoodie fabric. Smooth face, soft brushed inside.'),
 F('heavyfleece','sweat','Heavy fleece','80% cotton, 20% polyester','400–500',1,'fleece',.96,.3,.26,.2,[1,2,2,0,2,2],'Premium thick hoodies. Very structured.'),
 F('polar','sweat','Polar fleece','100% polyester, both sides brushed','200–300',1,'fleece',.98,.8,.55,.5,[0,1,1,1,2,1],'Fuzzy jackets and blankets. Embroidery works best.'),
 F('sherpa','sweat','Sherpa','100% polyester pile','250–350',0,'sherpa',.99,1,.6,.3,[0,0,0,0,1,0],'Curly pile like wool. Use embroidered patches only.'),
 F('velour','sweat','Velour','80% cotton, 20% polyester velour','260–300',1,'velour',.55,.2,.2,1.2,[0,0,1,0,2,1],'Soft pile with a sheen. Embroidery looks best.'),
 F('perf','sport','Performance polyester','100% polyester, moisture-wicking','120–150',2,'interlock',.62,.12,.14,1.4,[0,1,2,2,1,2],'Sport tees. Sublimation on white or light colours; DTF on dark.'),
 F('rpoly','sport','Recycled polyester','100% recycled polyester','115–150',2,'interlock',.62,.12,.14,1.4,[0,1,2,2,1,2],'Behaves like performance polyester (Sport-Tek ST720 type). Sublimation on white or light colours; DTF on dark.'),
 F('mesh','sport','Sport mesh','100% polyester birdseye mesh','130–160',2,'mesh',.7,.9,.55,1.2,[0,1,1,2,1,1],'Breathable jerseys. Sublimation all over.'),
 F('nylon','sport','Nylon-spandex','80% nylon, 20% elastane','180–230',3,'satin',.45,.08,.1,1.6,[0,1,1,0,1,2],'Activewear. Needs stretch inks or stretch vinyl; nylon does not sublimate.'),
 F('organic','eco','Organic cotton','100% organic cotton (GOTS)','155–185',2,'jersey',.93,.35,.28,1,[2,2,2,0,1,2],'Same feel as cotton, certified organic.'),
 F('recycled','eco','Recycled blend','50% recycled polyester, 50% organic cotton','150–170',2,'heather',.88,.3,.28,1.1,[1,2,2,0,1,2],'Eco blend with a light heather look.'),
 F('bamboo','eco','Bamboo viscose','70% bamboo viscose, 30% cotton','160–200',2,'interlock',.78,.18,.16,1.8,[1,1,2,0,1,1],'Silky, cool and drapey.'),
 F('hemp','eco','Hemp blend','55% hemp, 45% cotton','170–210',1,'slub',.95,.6,.42,.6,[1,2,2,0,2,1],'Strong and textured, gets softer with washing.'),
 F('linen','woven','Linen','100% linen','140–200',0,'linen',.96,.7,.45,.4,[1,1,1,0,2,1],'Cool summer shirts. Slubby, wrinkles easily.'),
 F('poplin','woven','Cotton poplin','100% cotton poplin','110–130',0,'poplin',.85,.15,.15,.6,[2,2,2,0,2,2],'Smooth crisp shirt fabric.'),
 F('oxford','woven','Oxford','100% cotton oxford','120–150',0,'oxford',.92,.4,.3,.4,[1,1,2,0,2,1],'Button-down shirts with a small basket weave.'),
 F('chambray','woven','Chambray','100% cotton, coloured warp × white weft','140–170',0,'poplin',.9,.4,.3,.5,[1,1,2,0,2,1],'Light denim look for shirts. Embroidery suits it best.'),
 F('twill','woven','Cotton twill','100% cotton twill','200–280',0,'twill',.9,.45,.32,.3,[1,1,2,0,2,2],'Work shirts and jackets. Diagonal weave.'),
 F('denim','woven','Denim','100% cotton denim, 8–12 oz','270–400',0,'denim',.95,.7,.5,.1,[0,1,1,0,2,1],'Jackets and shirts. Embroidery or patches suit it best.'),
 F('canvas','woven','Canvas','100% cotton canvas','300–400',0,'canvas',.95,.6,.4,0,[1,2,2,0,2,2],'Very stiff. Totes and work jackets.'),
];
const fabOf=id=>FABRICS.find(f=>f.id===id)||null;
FABRICS.forEach(pmFill);

/* 2D: the fabric surface laid over one side, cut to the clothes; cached per side */
const fabC={};
function fabLayer(sd){const g=G[sd],f=fabOf(S.fabric);if(!g||!f)return null;const s=g.s||8,c=fabC[sd];if(c&&c.mask===g.mask&&c.id===f.id&&c.s===s)return c;
 const t=texTiles(f.tex,s,f.str),mk=tile=>{const o=cv(W,H),x=o.getContext('2d');x.fillStyle=x.createPattern(tile,'repeat');x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-in';x.drawImage(g.mask,0,0);return o};
 return fabC[sd]={mask:g.mask,id:f.id,s,dk:mk(t.dk),lt:mk(t.lt)}}
/* the photo look already shows the real fabric, so the surface is only added to drawn shapes and the clean look */
const fabOn=()=>!(S.mode==='photo'&&(S.photos.front||S.photos.back)&&S.look==='photo');
function paintFabric(x,sd){if(!fabOn())return;const L=fabLayer(sd);if(!L)return;x.save();x.globalCompositeOperation='multiply';x.drawImage(L.dk,0,0);x.globalCompositeOperation='screen';x.drawImage(L.lt,0,0);x.restore()}
/* 3D: a bump map at twice the picture's detail, and roughness from the fabric */
let bumpKey=null;
function apply3DFabric(){if(!renderer)return;const f=fabOf(S.fabric)||fabOf('cotton'),on=fabOn(),s=(G.front&&G.front.s)||8,key=[f.id,on,s.toFixed(2)].join('|');if(key===bumpKey)return;bumpKey=key;
 let bt=null;if(on){const t=texTiles(f.tex,2*s,1),c=cv(W*2,H*2),x=c.getContext('2d');x.fillStyle=x.createPattern(t.bp,'repeat');x.fillRect(0,0,c.width,c.height);bt=new THREE.CanvasTexture(c);bt.anisotropy=renderer.capabilities.getMaxAnisotropy()}
 for(const sd of['front','back']){const m=meshes[sd].material;if(m.bumpMap&&m.bumpMap!==bt)m.bumpMap.dispose();m.bumpMap=bt;m.bumpScale=.16*f.bump;m.roughness=f.rough;m.needsUpdate=true}need=true}
/* print method check for the chosen fabric and colour */
function lum01(c){const r=parseInt(c.slice(1,3),16)/255,g=parseInt(c.slice(3,5),16)/255,b=parseInt(c.slice(5,7),16)/255;return .2126*r+.7152*g+.0722*b}
function printAdvice(){const f=fabOf(S.fabric);if(!f)return'';const m=PM.some(p=>p[0]===S.pm)?S.pm:'dtg',v=+f.pm[m]||0,name=PM.find(p=>p[0]===m)[1],
  ord=['dtg','dtf','scr','emb','htv','sub','pnc','pat','htp','fol','gem','lsr','aop'],nm=k=>PM.find(p=>p[0]===k)[1],good=ord.filter(k=>+f.pm[k]===2).slice(0,4).map(nm),
  care=ord.filter(k=>k!==m&&+f.pm[k]===1).slice(0,4).map(nm),fn=f.name.toLowerCase(),lc=lum01(S.color);let t='';
 /* only name methods that are rated for this fabric */
 if(v===0)t=`${name} does not work well on ${fn}.`+(good.length?` Better: ${good.join(', ')}.`:care.length?` These work with care: ${care.join(', ')}.`:'');
 else if(v===1)t=`${name} works on ${fn} with care.`+(good.length?` Best: ${good.join(', ')}.`:'');
 const add=s=>{t=(t?t+' ':'')+s};
 if((m==='sub'||m==='aop')&&lc<.72)add('Sublimation only shows on white or very light colours.');
 if(m==='dtg'&&lc<.35&&v>0)add('On dark colours DTG needs a white base layer; colours look a little less bright.');
 if(m==='emb')add('Embroidery: text at least about 6.35 mm tall and lines at least 1.27 mm; often up to 6 thread colours; no fine gradients.');
 if(m==='htp')add(lc<.6?'On dark clothes use dark (opaque) transfer paper; light paper lets the shirt colour show through.':'Light transfer paper is printed mirrored; white parts stay see-through.');
 if(m==='pnc'&&lc<.35)add('On dark clothes use an opaque printable vinyl.');
 if(m==='lsr'&&lc<.12)add('Laser marks show poorly on black and navy.');
 if(m==='gem')add('The smallest common stone (SS6) is about 2 mm, so a line is at least one stone wide.');
 if(m==='pat')add('Patches are made by a patch maker, then sewn or ironed on; sewn lasts longest.');
 return t}
/* ---------- libraries loaded only when needed: from the app's own lib/ folder, else from cdnjs (checked with SRI) ---------- */
const LIBS={
 jszip:['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','sha512-XMVd28F1oH/O71fzwBnV7HucLxVwtxf26XV8P4wPk26EDxuGZ91N8bsOttmnomcCD3CS5ZMRL50H0GgOHvegtg==','JSZip'],
 jsqr:['https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.min.js','sha512-km2iymd3n1jAWdN6++f1GnldlL9NWguUZjno1ipEzYzbY4pXjNh4LQ0/LuK8mCmi58kpGy6AmLS3xMhPdyGMFA==','jsQR'],
 qr:['https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js','sha512-ZDSPMa/JM1D+7kdg2x3BsruQ6T/JpJo3jWDWkCZsP+5yVyp1KfESqLI+7RqB5k24F7p2cV7i2YHh/890y6P6Sw==','qrcode'],
 pdf:['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','sha512-qZvrmS2ekKPF2mSznTQsxqPgnpkI4DNTlrdUmTzrDgektczlKNRRhy5X5AAOnx5S09ydFYWWNSfcEqDTTHgtNA==','jspdf'],
 h5q:['https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js','sha512-r6rDA7W6ZeQhvl8S7yRVQUKVHdexq+GAlNkNNqVC7YyIV+NwqCTJe2hDWCiffTyRNOeGEzRRJ9ifvRm/HCzGYg==','Html5Qrcode']};
const libP={};
const LIBF={jszip:'jszip.min.js',jsqr:'jsQR.min.js',qr:'qrcode.min.js',pdf:'jspdf.umd.min.js',h5q:'html5-qrcode.min.js'};
function lib(k){if(!libP[k])libP[k]=new Promise((res,rej)=>{const[u,h,g]=LIBS[k];if(window[g])return res(window[g]);
 /* the local copy has no SRI/CORS attributes: a page opened from a file cannot make CORS requests */
 const add=cdn=>{const s=document.createElement('script');s.src=cdn?u:'lib/'+LIBF[k];if(cdn){s.integrity=h;s.crossOrigin='anonymous';s.referrerPolicy='no-referrer'}
  s.onload=()=>{if(window[g])res(window[g]);else if(cdn)rej(new Error('lib'));else{s.remove();add(1)}};
  s.onerror=()=>{s.remove();if(cdn){delete libP[k];rej(new Error('lib'))}else add(1)};document.head.append(s)};
 add(0)});return libP[k]}

/* ---------- garment QR tag ----------
   The tag holds the whole garment as short text: TS1|name=..|sleeve=long|...|chest=56|...|fabric=..|color=19191b
   Keys are the shape options and measurement names, so new measurements are carried without changing the format. */
const QR_PREFIX='TS1';
function tagText(name){const sp=S.spec,a=[QR_PREFIX];if(name)a.push('name='+encodeURIComponent(name.slice(0,24)));
 for(const k in OPT)a.push(k+'='+sp[k]);a.push('size='+sp.size);for(const k in sp.m)if(+sp.m[k]>0)a.push('m.'+k+'='+(+sp.m[k]).toFixed(1).replace(/\.0$/,''));
 if(S.fabric)a.push('fabric='+S.fabric);a.push('color='+S.color.slice(1));return a.join('|')}
function readTag(txt){if(typeof txt!=='string'||!txt.startsWith(QR_PREFIX+'|'))return null;const o={m:{}},r={};
 for(const part of txt.split('|').slice(1)){const i=part.indexOf('=');if(i<1)continue;const k=part.slice(0,i),v=part.slice(i+1);
  if(k==='name')try{r.name=decodeURIComponent(v).slice(0,24)}catch(e){}
  else if(k==='fabric')r.fabric=v;else if(k==='color'){if(/^[0-9a-f]{6}$/i.test(v))r.color='#'+v.toLowerCase()}
  else if(k==='size')o.size=v;else if(k.startsWith('m.')){const mk=k.slice(2);if([...MKEYS,...MX].some(e=>e[0]===mk)&&isFinite(+v))o.m[mk]=+v}else if(OPT[k])o[k]=typeof OPT[k][0][0]==='number'?+v:v}
 r.spec=normSpec(o);return r}
/* a printable tag: QR on the left, the main facts on the right (about 9 x 5.5 cm at 300 DPI) */
async function makeTag(name){const Q=await lib('qr'),q=Q(0,'M');q.addData(unescape(encodeURIComponent(tagText(name))),'Byte');q.make();
 const n=q.getModuleCount(),c=cv(1063,650),x=c.getContext('2d'),cell=Math.floor(560/(n+8)),qs=cell*(n+8);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 x.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect(40+(k+4)*cell,(650-qs)/2+(r+4)*cell,cell,cell);
 const sp=S.spec,fx=40+qs+20;let y=95;x.fillStyle='#111';x.font='700 44px Inter,sans-serif';x.fillText((name||kindLabel(S.type)).slice(0,24),fx,y);y+=46;
 x.font='500 26px Inter,sans-serif';x.fillStyle='#444';const lines=[describe(sp),'Size '+sp.size+(S.fabric&&fabOf(S.fabric)?' · '+fabOf(S.fabric).name:''),...MKEYS.filter(e=>sp.m[e[0]]>0).map(e=>`${e[1]}: ${sp.m[e[0]]} cm`)];
 const maxW=1063-fx-30,wrap=(l,max)=>{const out=[];let cur='';for(const w of l.split(' ')){const t=cur?cur+' '+w:w;if(x.measureText(t).width>maxW&&cur){out.push(cur);cur=w}else cur=t}if(cur)out.push(cur);
  if(out.length>max){out.length=max;let s=out[max-1];while(x.measureText(s+'…').width>maxW&&s.length>4)s=s.slice(0,-1);out[max-1]=s+'…'}return out};
 for(const[i,l]of lines.entries())for(const s of wrap(l,i===0?3:1)){x.fillText(s,fx,y);y+=34}
 x.font='500 20px Inter,sans-serif';x.fillStyle='#888';x.fillText('Scan with Khalass to open this garment',fx,610);return c}

/* ---------- scan: QR tag, shop barcode, or a label read by Claude ---------- */
async function decodeCodes(img){const out=[];
 if('BarcodeDetector'in window){try{const d=new BarcodeDetector();for(const b of await d.detect(img))out.push({format:b.format,text:b.rawValue})}catch(e){}}
 if(!out.some(o=>o.format==='qr_code')){try{const J=await lib('jsqr');for(const m of[1600,900,500]){const c=imgToCanvas(img,m),d=c.getContext('2d').getImageData(0,0,c.width,c.height),r=J(d.data,c.width,c.height,{inversionAttempts:'attemptBoth'});if(r&&r.data){out.push({format:'qr_code',text:r.data});break}}}catch(e){}}
 return out}
function applyTag(r,saveName){S.spec=r.spec;S.type='custom';S.mode='shape';if(r.fabric&&fabOf(r.fabric))S.fabric=r.fabric;if(r.color&&r.color!==S.color){S.color=r.color;S.colorCode=''}
 if(saveName){const k={id:uid(),name:saveName,spec:normSpec(r.spec)};if(r.fabric)k.fabric=r.fabric;kinds.push(k);storeKinds();S.type='k:'+k.id;buildClothesUI()}
 gKey=null;rebuild();commit();syncClothes()}
async function readLabel(blob){const fab=FABRICS.map(f=>JSON.stringify(f.id)).join(' | '),list=k=>OPT[k].map(e=>JSON.stringify(e[0])).join(' | ');
 const prompt=`The attached photo shows a clothing label, hang tag or size tag (or the garment itself). Read it for a clothing design app. Reply with only a JSON object:
{"kind": one of ${Object.keys(PRE).map(v=>JSON.stringify(v)).join(' | ')} or "",
 "size": one of ${SIZES.map(v=>JSON.stringify(v)).join(' | ')} or "",
 "fibres": [{"fibre": "cotton", "percent": 100}],
 "fabric": the closest of ${fab} or "",
 "sleeve": ${list('sleeve')} or "", "hood": ${list('hood')} or "",
 "measurements_cm": {"chest": number or null, "length": number or null, "shoulder": number or null, "sleeve": number or null},
 "care": "short care summary in plain English, or empty",
 "text": "the label text you can read, max 200 characters"}
Only give measurements that are printed on the label; convert inches to cm. Use "" or null when you cannot tell.`;
 return sampleFn.json(prompt,{images:[blob]})}
