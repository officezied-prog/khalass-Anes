/* ---------- print method per part: finishes, edges, how it looks, cut files and the methods guide (PRINTMETH) ----------
   Layer fields (all optional; pmCleanL() checks them on every load: undo/redo, project file, history):
   L.pm     a print method id from PM (absent = the clothes' method S.pm)
   L.pmFx   a finish id from PMFX[method] (absent or unknown = the method's first finish)
   L.edge   'none' | 'cut' (sticker border, cut around) | 'stitch' (sewn / merrow border)
   L.edgeC  '#rrggbb' border colour (default '#ffffff')
   L.edgeW  border width in % of the part's longer side, 0.5–10 (default 3)
   Looks are drawn by pmDraw() (called from drawOne). Print files and colour counts use the flat look (PMV.flat): only the edge is added.
   A look is worked out once per key (picture, method, finish, edge, size step, light angle) and kept in a small cache (PMC). */
const PMFX={dtg:[['std','Standard ink']],
 scr:[['plastisol','Plastisol (standard)'],['water','Water-based (soft)'],['discharge','Discharge (very soft, cotton)'],['puff','Puff (raised)'],['hd','High density (raised, sharp)'],['metal','Metallic'],['glitter','Glitter'],['glow','Glow in the dark'],['reflect','Reflective'],['neon','Neon'],['transfer','Plastisol transfer']],
 dtf:[['hot','Hot-peel film (matte)'],['cold','Cold-peel film (a little shiny)']],
 sub:[['spot','Placed print']],
 emb:[['flat','Flat'],['puff','3D puff'],['chenille','Chenille (towel loops)']],
 htv:[['matte','Matte'],['gloss','Gloss'],['glitter','Glitter'],['metal','Metallic'],['holo','Holographic'],['flock','Flock (velvet)'],['reflect','Reflective'],['glow','Glow in the dark'],['puff','Puff'],['stretch','Stretch'],['brick','Thick (brick)']],
 pnc:[['matte','Matte film'],['gloss','Gloss film'],['opaque','Opaque film (dark clothes)']],
 htp:[['light','Light paper (light clothes)'],['dark','Dark paper (any colour)']],
 fol:[['gold','Gold'],['silver','Silver']],
 pat:[['emb','Embroidered'],['woven','Woven'],['chenille','Chenille'],['pvc','PVC / rubber'],['leather','Leather'],['printed','Printed']],
 gem:[['crystal','Crystal'],['color','Coloured stones'],['studs','Metal studs']],
 lsr:[['fleece','On fleece / polyester (darker)'],['denim','On denim (bleached)']],
 aop:[['panel','Printed panels']]};
const PMSHORT={dtg:'DTG',scr:'Screen',dtf:'DTF',sub:'Sublimation',emb:'Embroidery',htv:'Vinyl',pnc:'Print & cut',htp:'Transfer paper',fol:'Foil',pat:'Patch',gem:'Rhinestones',lsr:'Laser',aop:'All-over'};
Object.assign(FB2SHORT,{pnc:'Print & cut',htp:'Transfer paper',fol:'Foil',pat:'Patch',gem:'Rhinestones',lsr:'Laser',aop:'All-over'});
const PM_CORE=new Set(['dtg','scr','dtf','sub','emb','htv']);
/* the parts a cutter cuts (cut file), what cannot be see-through, and how each finish looks.
   pass: 'n' normal (under the fabric surface; top>0 = drawn again on top of it, it hides the weave), 'mul' / 'scr': dye or laser, blended into the fabric.
   bev: raised edge in mm, prof 'r' = rounded, amp = how steep, spec/shin = shine, sh = [shadow strength, blur mm, offset mm] */
const PM_CUT=new Set(['htv','pnc','fol','htp','pat','gem']);
const PM_SOLID={emb:'Thread',htv:'Vinyl',pnc:'Printed vinyl',fol:'Foil',pat:'A patch',gem:'Rhinestones'};
const PMLOOK={
 'dtg.std':{},
 'scr.plastisol':{bev:.25,amp:.6,spec:.04,top:.6,sh:[.18,.6,.3]},'scr.water':{alpha:.88,tint:'soft'},'scr.discharge':{alpha:.93,tint:'soft',tex:'mottle'},
 'scr.puff':{bev:1.6,prof:'r',amp:1.4,spec:.03,tint:'pastel',tex:'bubble',top:1,sh:[.35,1.8,1]},'scr.hd':{bev:.45,amp:1.3,spec:.12,shin:20,top:1,sh:[.35,1.2,.9]},
 'scr.metal':{bev:.25,amp:.6,spec:.35,shin:16,tex:'metal',top:.8,sh:[.18,.6,.3]},'scr.glitter':{bev:.3,amp:.6,tex:'glitter',top:.9,sh:[.2,.6,.3]},
 'scr.glow':{bev:.25,amp:.6,tint:'glow',top:.6,sh:[.18,.6,.3]},'scr.reflect':{bev:.25,amp:.5,tint:'reflect',tex:'grain',top:.7},'scr.neon':{bev:.25,amp:.5,tint:'neon',top:.6},
 'scr.transfer':{bev:.3,amp:.6,spec:.15,shin:18,top:.7,sh:[.2,.6,.3]},
 'dtf.hot':{bev:.2,amp:.5,spec:.03,top:.5,sh:[.15,.5,.25]},'dtf.cold':{bev:.2,amp:.5,spec:.2,shin:18,tex:'sheen',top:.5,sh:[.15,.5,.25]},
 'sub.spot':{pass:'mul'},'aop.panel':{pass:'mul'},
 'emb.flat':{bev:.9,prof:'r',amp:1.1,spec:.16,tex:'thread',top:1,sh:[.4,1.2,.7]},'emb.puff':{bev:2.5,prof:'r',amp:1.6,spec:.18,tex:'thread',top:1,sh:[.45,2.4,1.5]},
 'emb.chenille':{bev:1.6,prof:'r',amp:1.2,tex:'loop',tint:'pastel',top:1,sh:[.4,2,1.2]},
 'htv.matte':{bev:.2,amp:.6,spec:.03,top:.7,sh:[.2,.5,.3]},'htv.gloss':{bev:.2,amp:.6,spec:.45,shin:24,tex:'sheen',top:.7,sh:[.2,.5,.3]},
 'htv.glitter':{bev:.35,amp:.7,tex:'glitter',top:.9,sh:[.25,.6,.35]},'htv.metal':{bev:.2,amp:.6,spec:.4,shin:18,tex:'metal',top:.8,sh:[.2,.5,.3]},
 'htv.holo':{bev:.2,amp:.6,spec:.35,shin:18,tex:'holo',top:.8,sh:[.2,.5,.3]},'htv.flock':{bev:.5,prof:'r',amp:.8,tint:'flock',tex:'flock',top:1,sh:[.3,.9,.5]},
 'htv.reflect':{bev:.2,amp:.5,spec:.15,tint:'reflect',tex:'grain',top:.8,sh:[.2,.5,.3]},'htv.glow':{bev:.2,amp:.5,tint:'glow',top:.7,sh:[.2,.5,.3]},
 'htv.puff':{bev:1.4,prof:'r',amp:1.3,tint:'pastel',tex:'bubble',top:1,sh:[.35,1.6,1]},'htv.stretch':{bev:.15,amp:.5,spec:.03,top:.6,sh:[.15,.4,.25]},
 'htv.brick':{bev:.7,amp:1.2,spec:.06,top:1,sh:[.35,1.2,.9]},
 'pnc.matte':{bev:.2,amp:.5,spec:.03,top:.7,sh:[.2,.5,.3]},'pnc.gloss':{bev:.2,amp:.5,spec:.45,shin:24,tex:'sheen',top:.7,sh:[.2,.5,.3]},'pnc.opaque':{bev:.3,amp:.6,spec:.05,top:.85,sh:[.22,.6,.35]},
 'htp.light':{pass:'mul'},'htp.dark':{bev:.25,amp:.5,spec:.15,shin:16,tex:'sheen',top:.8,sh:[.2,.5,.3]},
 'fol.gold':{bev:.15,amp:.4,spec:.5,shin:30,tex:'foil',tint:'gold',top:.9,sh:[.15,.4,.25]},'fol.silver':{bev:.15,amp:.4,spec:.5,shin:30,tex:'foil',tint:'silver',top:.9,sh:[.15,.4,.25]},
 'pat.emb':{bev:1.2,prof:'r',amp:1.1,spec:.16,tex:'thread',top:1,sh:[.45,2.2,1.4]},'pat.woven':{bev:.6,amp:.8,spec:.08,tex:'woven',top:1,sh:[.45,2,1.3]},
 'pat.chenille':{bev:1.8,prof:'r',amp:1.2,tint:'pastel',tex:'loop',top:1,sh:[.45,2.4,1.5]},'pat.pvc':{bev:1.4,prof:'r',amp:1.4,spec:.3,shin:14,tint:'pvc',top:1,sh:[.45,2.2,1.4]},
 'pat.leather':{bev:.9,amp:1,spec:.12,tex:'leather',tint:'leather',top:1,sh:[.45,2,1.3]},'pat.printed':{bev:.6,amp:.8,spec:.05,tex:'weave',top:1,sh:[.45,2,1.3]},
 'gem.crystal':{gem:'crystal',top:1,sh:[.3,.5,.35]},'gem.color':{gem:'color',top:1,sh:[.3,.5,.35]},'gem.studs':{gem:'studs',top:1,sh:[.35,.5,.35]},
 'lsr.fleece':{pass:'mul',tint:'etch'},'lsr.denim':{pass:'scr',tint:'bleach'}};
/* mirror: one setting for this visit only (not saved), so a later project never comes out mirrored by surprise.
   live: the part whose border is being changed right now (drawn at draft size until the control stops). autoE: parts whose border was set by choosing a method */
const PMV={flat:0,comp:0,pass:null,seen:false,mirror:false,live:null,liveT:0,autoE:new WeakSet(),lastPm:null,last:new WeakMap(),flatC:new WeakMap(),staleT:0,uvdT:0};
const PMC=new Map();let PMCpx=0;const PMC_MAX=12e6;

/* ----- the fields of a part ----- */
function pmOk(id){return typeof id==='string'&&PM.some(p=>p[0]===id)}
function pmM(L){return L&&pmOk(L.pm)?L.pm:pmOk(S.pm)?S.pm:'dtg'}
function pmFxOf(L,m=pmM(L)){const l=PMFX[m]||[['std','Standard']];return L&&typeof L.pmFx==='string'&&l.some(f=>f[0]===L.pmFx)?L.pmFx:l[0][0]}
function pmFxName(m,fx){const f=(PMFX[m]||[]).find(f=>f[0]===fx);return f?f[1]:''}
function pmEdge(L){return L&&(L.edge==='cut'||L.edge==='stitch')?L.edge:'none'}
function pmEdgeC(L){return L&&typeof L.edgeC==='string'&&/^#[0-9a-f]{6}$/i.test(L.edgeC)?L.edgeC.toLowerCase():'#ffffff'}
function pmEdgeW(L){const v=L&&typeof L.edgeW==='number'?L.edgeW:NaN;return Number.isFinite(v)?clamp(v,.5,10):3}
function pmName(m){return(PM.find(p=>p[0]===m)||PM[0])[1]}
function pmCap(t){return t?t[0].toUpperCase()+t.slice(1):t}
/* the border in bitmap pixels on each side (0 = no border) */
function pmPad(L,b){return pmEdge(L)==='none'||!b?0:Math.round(pmEdgeW(L)/100*Math.max(b.width,b.height))+2}
/* sizes of the art alone, without its border: picture sharpness (DPI) is measured on the art's own pixels */
function pmNoPad(fn){pmPad.off=(pmPad.off||0)+1;try{return fn()}finally{pmPad.off--}}
{const d0=dpiNote;dpiNote=function(L,s){return pmNoPad(()=>d0(L,s))}}
{const d0=pckDpi;pckDpi=function(L,s){return pmNoPad(()=>d0(L,s))}}
function pmLook(m,fx){return PMLOOK[m+'.'+fx]||{}}
/* untrusted layer data (project files, history, undo): keep only known values */
function pmCleanL(L){if(!L||typeof L!=='object')return L;
 if('pm' in L){if(L.pm==='uvd'){L.pm='dtf';const t=Date.now();if(t-PMV.uvdT>3000){PMV.uvdT=t;setTimeout(()=>toast('UV DTF is not made for clothes, so a part now uses DTF instead.'),0)}}if(!pmOk(L.pm))delete L.pm}
 if('pmFx' in L){const l=PMFX[pmM(L)]||[];if(!(typeof L.pmFx==='string'&&l.some(f=>f[0]===L.pmFx)))delete L.pmFx}
 if('edge' in L&&!['none','cut','stitch'].includes(L.edge))delete L.edge;
 if('edgeC' in L){if(typeof L.edgeC==='string'&&/^#[0-9a-f]{6}$/i.test(L.edgeC))L.edgeC=L.edgeC.toLowerCase();else delete L.edgeC}
 if('edgeW' in L){const v=typeof L.edgeW==='number'?L.edgeW:typeof L.edgeW==='string'&&L.edgeW.length<12?parseFloat(L.edgeW):NaN;if(Number.isFinite(v))L.edgeW=Math.round(clamp(v,.5,10)*10)/10;else delete L.edgeW}
 return L}

/* ----- fabric verdicts for the new methods (2 good, 1 with care, 0 not suitable), worked out from each fabric's own data ----- */
function pmFill(f){if(!f||!f.pm)return;const c=String(f.comp).toLowerCase(),p=fab2Poly(f),hi=Math.max(...(String(f.gsm).match(/\d+/g)||[0]).map(Number)),st=+f.stretch||0,
  pile=['polar','sherpa','velour'].includes(f.id),nyl=/nylon|polyamide/.test(c),h=+f.pm.htv||0,sb=+f.pm.sub||0;
 f.pm.pnc=pile?0:h;
 f.pm.htp=pile||nyl?0:Math.min(h,p>=80||st>=3?1:2);
 f.pm.fol=pile?0:Math.min(h,(+f.bump||0)>=.6||nyl?1:2);
 f.pm.pat=st>=3||(hi&&hi<140)?1:2;
 f.pm.gem=f.id==='sherpa'?0:Math.min(Math.max(h,1),nyl||st>=3||(hi&&hi<140)||pile?1:2);
 f.pm.lsr=f.id==='denim'?2:nyl?0:p>=80?(f.id==='sherpa'?0:f.id==='mesh'?1:2):0;
 f.pm.aop=sb}

/* ----- small maths ----- */
function pmHash(x,y,s){let h=(x*374761393+y*668265263+s*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function pmNoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=pmHash(xi,yi,s),b=pmHash(xi+1,yi,s),c=pmHash(xi,yi+1,s),d=pmHash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function pmRgb(h){return[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))}
/* squared distance to the nearest seed (Felzenszwalb): g holds 0 at seeds and 1e20 elsewhere */
function pmDt1(f,n,d,v,z){let k=0;v[0]=0;z[0]=-1e30;z[1]=1e30;
 for(let q=1;q<n;q++){let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);while(s<=z[k]){k--;s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}k++;v[k]=q;z[k]=s;z[k+1]=1e30}
 k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const t=q-v[k];d[q]=t*t+f[v[k]]}}
function pmEdt(g,w,h){const n=Math.max(w,h),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);
 for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];pmDt1(f,h,d,v,z);for(let y=0;y<h;y++)g[y*w+x]=d[y]}
 for(let y=0;y<h;y++){const o=y*w;for(let x=0;x<w;x++)f[x]=g[o+x];pmDt1(f,w,d,v,z);for(let x=0;x<w;x++)g[o+x]=d[x]}return g}
/* holes (outside pixels not reachable from the border) become inside */
function pmFillHoles(m,w,h){const o=new Uint8Array(w*h),st=new Int32Array(w*h);let sp=0;const push=i=>{if(!m[i]&&!o[i]){o[i]=1;st[sp++]=i}};
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(sp){const i=st[--sp],x=i%w;if(x>0)push(i-1);if(x<w-1)push(i+1);if(i>=w)push(i-w);if(i<w*h-w)push(i+w)}
 for(let i=0;i<w*h;i++)if(!o[i])m[i]=1;return m}
function pmAlpha(c){const x=c.getContext('2d',{willReadFrequently:true});return x.getImageData(0,0,c.width,c.height).data}
/* the border shape around the art (holes filled), worked out on at most ~1100 px and drawn bigger when needed; white, coloured by pmEdged */
function pmBand(A,ePx){const W0=A.width,H0=A.height,kb=Math.min(1,1100/Math.max(W0,H0)),w=Math.max(1,Math.round(W0*kb)),h=Math.max(1,Math.round(H0*kb));
 let src=A;if(kb<1){src=cv(w,h);const sx=src.getContext('2d');sx.imageSmoothingQuality='high';sx.drawImage(A,0,0,w,h)}
 const d=pmAlpha(src),n=w*h,m=new Uint8Array(n);for(let i=0;i<n;i++)m[i]=d[i*4+3]>=128?1:0;pmFillHoles(m,w,h);
 /* offset by e, with narrow notches closed (grow by 2e, shrink by e) like a real sticker or patch outline; worked out on a bigger sheet so the edge of the canvas does not stop the shrink */
 const e=ePx*kb,cl=e,C=Math.ceil(e+cl)+2,W2=w+2*C,H2=h+2*C,g=new Float32Array(W2*H2).fill(1e20);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m[y*w+x])g[(y+C)*W2+x+C]=0;pmEdt(g,W2,H2);
 const lim=(e+cl)*(e+cl);for(let i=0;i<g.length;i++)g[i]=g[i]<=lim?1e20:0;pmEdt(g,W2,H2);
 const o=new ImageData(w,h),od=o.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=Math.sqrt(g[(y+C)*W2+x+C])-cl+.5;if(a<=0)continue;const j=(y*w+x)*4;od[j]=od[j+1]=od[j+2]=255;od[j+3]=a>=1?255:Math.round(a*255)}
 const c=cv(w,h);c.getContext('2d').putImageData(o,0,0);return c}
/* the art with its border, at k pixels per bitmap pixel. The border shape is kept for the last few sizes, so a new border colour only recolours it */
const PMBAND=new Map();
function pmEdged(L,b,pad,k){const w=Math.max(1,Math.round((b.width+2*pad)*k)),h=Math.max(1,Math.round((b.height+2*pad)*k)),c=cv(w,h),x=c.getContext('2d'),o=pad*k;
 x.imageSmoothingQuality='high';
 if(pad){const ck=pmCK(L,b),key=ck&&[ck,pmEdgeW(L),pad,w,h].join('\u0003');let m=key?PMBAND.get(key):null;
  if(!m){const A=cv(w,h);A.getContext('2d').drawImage(b,o,o,b.width*k,b.height*k);m=pmBand(A,pmEdgeW(L)/100*Math.max(b.width,b.height)*k);if(key){PMBAND.set(key,m);if(PMBAND.size>4)PMBAND.delete(PMBAND.keys().next().value)}}
  const bc=cv(m.width,m.height),bx=bc.getContext('2d');bx.drawImage(m,0,0);bx.globalCompositeOperation='source-in';bx.fillStyle=pmEdgeC(L);bx.fillRect(0,0,bc.width,bc.height);x.drawImage(bc,0,0,w,h)}
 x.drawImage(b,o,o,b.width*k,b.height*k);return c}
/* print files: the flat art plus the border at full size (cached per bitmap) */
function pmEdgedFlat(L,b,pad){const key=[pmEdgeW(L),pmEdgeC(L),pad].join('|');let m=PMV.flatC.get(b);if(!m)PMV.flatC.set(b,m=new Map());
 let c=m.get(key);if(!c){c=pmEdged(L,b,pad,1);if(b.width*b.height<=4e6){if(m.size>3)m.clear();m.set(key,c)}}return c}
function pmFlat(fn){PMV.flat++;try{return fn()}finally{PMV.flat--}}
/* device pixels per design pixel of a drawing target */
function pmDs(x){try{const t=x.getTransform();return Math.sqrt(Math.abs(t.a*t.d-t.b*t.c))||1}catch(e){return 1}}
/* light from the top left of the clothes, turned into the part's own (bitmap) directions */
function pmLight(L){const r=-(Math.round((+L.rot||0)/15)*15)*DEG,gx=-.55,gy=-.65;let lx=gx*Math.cos(r)-gy*Math.sin(r),ly=gx*Math.sin(r)+gy*Math.cos(r);if(L.flip)lx=-lx;
 const lz=.75,n=Math.hypot(lx,ly,lz);return{lx:lx/n,ly:ly/n,lz:lz/n,bin:Math.round((+L.rot||0)/15)+(L.flip?'f':'')}}
function pmCK(L,b){return b===L._bmp&&typeof L._key==='string'?L._key:b===L._hbmp&&typeof L._hkey==='string'?'h'+L._hkey:null}
function pmCacheGet(k){const e=PMC.get(k);if(!e)return null;PMC.delete(k);PMC.set(k,e);return e.c}
function pmCachePut(k,c){const px=c.width*c.height+(c._pmBase?c._pmBase.width*c._pmBase.height:0);if(px>PMC_MAX/2)return;PMC.set(k,{c,px});PMCpx+=px;for(const[kk,e]of PMC){if(PMCpx<=PMC_MAX)break;if(kk===k)continue;PMC.delete(kk);PMCpx-=e.px}}

/* ----- how a finish looks: one pass over the pixels ----- */
function pmShade(E,A,cfg,o){const w=E.width,h=E.height,n=w*h,ex=E.getContext('2d',{willReadFrequently:true}),id=ex.getImageData(0,0,w,h),d=id.data;
 const st=o.edge==='stitch'&&!!A,tex=cfg.tex||'',thr=tex==='thread',needD=(cfg.bev>0)||thr||tex==='loop'||tex==='flock'||st;
 let D=null;
 if(needD){const W2=w+2,H2=h+2,g=new Float32Array(W2*H2);for(let y=0;y<h;y++)for(let x=0;x<w;x++)g[(y+1)*W2+x+1]=d[(y*w+x)*4+3]>=128?1e20:0;pmEdt(g,W2,H2);
  D=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++)D[y*w+x]=Math.sqrt(g[(y+1)*W2+x+1])}
 const pxmm=o.pxmm,Rb=Math.max(1,(cfg.bev||0)*pxmm),amp=cfg.amp||0,ew=Math.max(1.5,o.ew||0),round=cfg.prof==='r';
 let Hh=null;
 if(D&&(amp>0||st)){Hh=new Float32Array(n);
  for(let i=0;i<n;i++){if(d[i*4+3]<8)continue;let Dd=D[i];
   if(st){if(A[i]<128){const t=Math.min(1,Dd/ew);Hh[i]=Math.sin(Math.PI*t)*ew*.45;continue}Dd=Math.max(0,Dd-ew)}
   if(amp>0){const t=Math.min(1,Dd/Rb);Hh[i]=(round?1-(1-t)*(1-t):t)*Rb*amp}}}
 const lx=o.lx,ly=o.ly,lz=o.lz,hl=Math.hypot(lx,ly,lz+1),hx=lx/hl,hy=ly/hl,hz=(lz+1)/hl,l2=Math.hypot(lx,ly)||1,l2x=lx/l2,l2y=ly/l2,spec=cfg.spec||0,shin=cfg.shin||12,seed=o.seed|0;
 const sp=Math.max(1.7,.45*pxmm),stl=Math.max(3,4*pxmm),satW=Math.max(2,1.8*pxmm),big=Math.max(w,h),tint=cfg.tint||'';
 const LE=[139,92,60],GOLD=[[110,78,18],[201,160,48],[255,238,160]],SILV=[[98,104,112],[190,196,204],[255,255,255]];
 const ramp=(R,t)=>{t=clamp(t,0,1);const a=t<.5?R[0]:R[1],b=t<.5?R[1]:R[2],u=t<.5?t*2:(t-.5)*2;return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4;let a=d[j+3];if(!a)continue;let r=d[j],g=d[j+1],b=d[j+2];
  const band=st&&A[i]<128,lum=.299*r+.587*g+.114*b;
  /* colour changes */
  if(tint==='soft'){r=lum+(r-lum)*.84;g=lum+(g-lum)*.84;b=lum+(b-lum)*.84}
  else if(tint==='pastel'&&!band){r=r*.86+36;g=g*.86+36;b=b*.86+36}
  else if(tint==='glow'&&!band){r=r*.12+196;g=g*.12+210;b=b*.12+170}
  else if(tint==='reflect'&&!band){const q=150+(lum-128)*.25;r=r*.15+(q+4)*.85;g=g*.15+(q+7)*.85;b=b*.15+(q+12)*.85}
  else if(tint==='neon'){r=(lum+(r-lum)*1.45)*1.08;g=(lum+(g-lum)*1.45)*1.08;b=(lum+(b-lum)*1.45)*1.08}
  else if(tint==='flock'&&!band){r*=.86;g*=.86;b*=.86}
  else if(tint==='pvc'){r=lum+(r-lum)*1.12;g=lum+(g-lum)*1.12;b=lum+(b-lum)*1.12}
  else if(tint==='leather'){const t=band?1:A?(A[i]>=128?.72:1)*(.62+.38*lum/255):.55+.45*lum/255;r=LE[0]*t;g=LE[1]*t;b=LE[2]*t}
  else if(tint==='etch'){r=g=b=150}
  else if(tint==='bleach'){r=g=b=112}
  /* surface pattern */
  let f=1,add=0;
  if(band||(thr&&D)){let dx,dy,u,v=0,sat=band;
   if(D){const xa=x>0?D[i-1]:D[i],xb=x<w-1?D[i+1]:D[i],ya=y>0?D[i-w]:D[i],yb=y<h-1?D[i+w]:D[i];dx=xb-xa;dy=yb-ya;const m=Math.hypot(dx,dy);if(m>1e-3){dx/=m;dy/=m}else{dx=.7071;dy=.7071}
    if(!sat)sat=(st?D[i]-ew:D[i])<satW}
   else{dx=.7071;dy=.7071}
   if(sat)u=(x*-dy+y*dx)/sp;else{dx=.7071;dy=.7071;u=(x*-dy+y*dx)/sp;v=(x*dx+y*dy)/stl+(Math.floor(u)%3)*.33}
   const tt=u-Math.floor(u),pr=.5-.5*Math.cos(6.2832*tt),vr=(pmHash(Math.floor(u),sat?0:Math.floor(v),seed)-.5)*.08;
   f=.76+.32*pr+vr;if(!sat&&v-Math.floor(v)<.09)f*=.86;
   add=46*(1-Math.abs(dx*l2x+dy*l2y))*pr}
  else if(tex==='loop'){const s1=Math.max(1.4,.9*pxmm),q=pmNoise(x/s1,y/s1,seed);f=.78+.36*q*q+(pmHash(x,y,seed)-.5)*.08}
  else if(tex==='glitter'){r=r*.78+18;g=g*.78+18;b=b*.78+18;const h1=pmHash(x,y,seed);if(h1<.075)add=(110+140*pmHash(x,y,seed+1))*(h1<.018?1:.55)}
  else if(tex==='metal'){const t=(x*l2x+y*l2y)/big,br=(pmHash(Math.round(x*l2y-y*l2x),0,seed)-.5)*.1;f=.62+.5*Math.pow(.5+.5*Math.sin(t*9.4+pmNoise(x/(big*.12),y/(big*.12),seed)*.9),2)+br}
  else if(tex==='foil'){const t=.5+.42*Math.sin((x*l2x+y*l2y)/big*10.5+pmNoise(x/(big*.1),y/(big*.1),seed)*1.1)+(pmNoise(x/2.2,y/2.2,seed+3)-.5)*.16,c=ramp(tint==='gold'?GOLD:SILV,t);r=c[0];g=c[1];b=c[2]}
  else if(tex==='holo'){const hu=((x*.8+y*.6)/(big*.35)*360+pmNoise(x/20,y/20,seed)*90)%360,s6=hu/60,c6=s6-Math.floor(s6),ii=Math.floor(s6)%6,P=[[1,c6,0],[1-c6,1,0],[0,1,c6],[0,1-c6,1],[c6,0,1],[1,0,1-c6]][ii<0?ii+6:ii];
   r=r*.35+(120+120*P[0])*.65;g=g*.35+(120+120*P[1])*.65;b=b*.35+(120+120*P[2])*.65}
  else if(tex==='sheen'){const t=(x/w-.5)*l2x+(y/h-.5)*l2y+.25;add=255*.2*Math.exp(-(t*t)/.012)}
  else if(tex==='flock'){f=.94+(pmHash(x,y,seed)-.5)*.14;if(D&&D[i]<1.3)a*=.55+.45*D[i]/1.3}
  else if(tex==='bubble'){f=.95+.1*pmNoise(x/1.5,y/1.5,seed)}
  else if(tex==='mottle'){f=.93+.12*pmNoise(x/4,y/4,seed)}
  else if(tex==='grain'){f=.92+.16*pmHash(x,y,seed)}
  else if(tex==='woven'){const per=Math.max(2,.35*pxmm),p=(Math.floor(x/per)+Math.floor(y/per))&1;f=p?1.04:.9}
  else if(tex==='weave'){const per=Math.max(1.5,.3*pxmm);f=(Math.floor(x/per)+2*Math.floor(y/per))%4===0?.93:1}
  else if(tex==='leather'){const s1=Math.max(1.2,.6*pxmm);f=.86+.22*pmNoise(x/s1,y/s1,seed)+(pmHash(x,y,seed)-.5)*.06;if(pmHash(x,y,seed+5)<.01)f*=.82}
  r*=f;g*=f;b*=f;r+=add;g+=add;b+=add;
  /* light on raised parts */
  if(Hh){const xa=x>0?Hh[i-1]:Hh[i],xb=x<w-1?Hh[i+1]:Hh[i],ya=y>0?Hh[i-w]:Hh[i],yb=y<h-1?Hh[i+w]:Hh[i];let nx=-(xb-xa)/2,ny=-(yb-ya)/2;const nl=Math.hypot(nx,ny,1),nz=1/nl;nx/=nl;ny/=nl;
   const sh=clamp((nx*lx+ny*ly+nz*lz)/lz,.3,1.6);r*=sh;g*=sh;b*=sh;
   if(spec){const s=Math.pow(Math.max(0,nx*hx+ny*hy+nz*hz),shin)*spec*255;r+=s;g+=s;b+=s}}
  else if(spec){const s=Math.pow(hz,shin)*spec*255;r+=s;g+=s;b+=s}
  d[j]=r<0?0:r>255?255:r;d[j+1]=g<0?0:g>255?255:g;d[j+2]=b<0?0:b>255?255:b;d[j+3]=a}
 const c=cv(w,h);c.getContext('2d').putImageData(id,0,0);return c}
/* rhinestones and studs: one stone per grid point (about SS16: 3.9 mm stones, 1 mm apart), coloured from the art */
const PMSTONE=new Map();
function pmStone(kind,R,G2,B,r,o){const q=c=>c>>4<<4|8,key=[kind,q(R),q(G2),q(B),r.toFixed(2),Math.round(o.lx*4),Math.round(o.ly*4)].join('|');let s=PMSTONE.get(key);if(s)return s;
 const n=Math.ceil(r*2+3),c=cv(n,n),x=c.getContext('2d'),cx=n/2,cy=n/2,lum=.299*R+.587*G2+.114*B,mx=Math.max(R,G2,B),mn=Math.min(R,G2,B),hx=cx+o.lx*r*.45,hy=cy+o.ly*r*.45;
 const rgb=(a,f)=>`rgb(${clamp(a[0]*f,0,255)|0},${clamp(a[1]*f,0,255)|0},${clamp(a[2]*f,0,255)|0})`;
 if(kind==='studs'){const gold=R>G2&&G2>B&&R-B>60&&lum>80,M=gold?[[255,244,190],[214,170,62],[120,84,20],[64,44,10]]:[[255,255,255],[200,205,212],[112,118,126],[56,60,66]];
  const gr=x.createRadialGradient(hx,hy,r*.05,cx,cy,r);gr.addColorStop(0,rgb(M[0],1));gr.addColorStop(.3,rgb(M[1],1));gr.addColorStop(.8,rgb(M[2],1));gr.addColorStop(1,rgb(M[3],1));
  x.fillStyle=gr;x.beginPath();x.arc(cx,cy,r,0,7);x.fill()}
 else{const clear=kind==='crystal'&&mx-mn<40&&lum>140,base=clear?[214,222,234]:[R,G2,B],k=kind==='crystal'?1:.6;
  x.fillStyle=rgb(base,.72);x.beginPath();x.arc(cx,cy,r,0,7);x.fill();
  for(let i=0;i<8;i++){const a0=i*Math.PI/4,a1=a0+Math.PI/4,lit=Math.cos((a0+a1)/2-Math.atan2(o.ly,o.lx));x.fillStyle=rgb(base,.85+.35*k*lit);x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a0)*r*.94,cy+Math.sin(a0)*r*.94);x.lineTo(cx+Math.cos(a1)*r*.94,cy+Math.sin(a1)*r*.94);x.closePath();x.fill()}
  x.fillStyle=rgb(base,1.18);x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;x[i?'lineTo':'moveTo'](cx+Math.cos(a)*r*.46,cy+Math.sin(a)*r*.46)}x.closePath();x.fill();
  if(kind==='crystal'&&r>=2){x.fillStyle='rgba(255,120,200,.8)';x.fillRect(cx-o.lx*r*.5-.5,cy-o.ly*r*.5-.5,1,1);x.fillStyle='rgba(120,230,255,.8)';x.fillRect(cx-o.ly*r*.4,cy+o.lx*r*.4,1,1)}}
 const sg=x.createRadialGradient(hx,hy,0,hx,hy,r*.42);sg.addColorStop(0,'rgba(255,255,255,.95)');sg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=sg;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();
 x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=Math.max(.6,r*.12);x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();
 if(PMSTONE.size>400)PMSTONE.clear();PMSTONE.set(key,c);return c}
const PM_PITCH=4.9,PM_STONE=3.9;
function pmGems(E,cfg,o){const w=E.width,h=E.height,d=pmAlpha(E),out=cv(w,h),x=out.getContext('2d'),pitch=Math.max(3,PM_PITCH*o.pxmm),r=pitch*PM_STONE/PM_PITCH/2,dy=pitch*.866;
 for(let j=0,y=pitch/2;y<h;j++,y+=dy)for(let xx=pitch/2+(j&1)*pitch/2;xx<w;xx+=pitch){const i=((y|0)*w+(xx|0))*4;if(d[i+3]<128)continue;const s=pmStone(cfg.gem,d[i],d[i+1],d[i+2],r,o);x.drawImage(s,xx-s.width/2,y-s.height/2)}
 return out}
/* the look of one part at k look pixels per bitmap pixel (cached) */
function pmLookFor(L,b,pad,s,ds,m,fx,lk){
 const raw=s*ds,lim=(PMV.live===L?240:1000)/Math.max(b.width+2*pad,b.height+2*pad,1);let k=Math.min(raw,lim);k=Math.pow(2,Math.round(Math.log2(Math.max(k,1e-3))*4)/4);k=Math.min(k,lim*1.2);
 const ed=pmEdge(L),lt=pmLight(L),scm=(G[L.side]&&G[L.side].s)||8,ck=pmCK(L,b);s=Math.pow(2,Math.round(Math.log2(Math.max(s,1e-4))*8)/8);
 const key=ck&&[ck,m,fx,ed,pad?pmEdgeC(L):'',pad?pmEdgeW(L):'',k.toFixed(4),s.toFixed(5),lt.bin,scm.toFixed(2)].join('\u0002');
 if(key){const c=pmCacheGet(key);if(c){PMV.last.set(L,c);return c}}
 const ls=PMV.last.get(L);if(ls&&drag&&drag.L===L){pmStaleSoon();return ls}
 const E=pmEdged(L,b,pad,k),plain=!lk.tint&&!lk.tex&&!lk.bev&&!lk.spec&&!lk.gem;let c=E;
 if(!plain||ed==='stitch'){const o={pxmm:scm/10*k/s,lx:lt.lx,ly:lt.ly,lz:lt.lz,seed:7,edge:ed,ew:pad?(pmEdgeW(L)/100*Math.max(b.width,b.height))*k:0};
  if(lk.gem)c=pmGems(E,lk,o);
  else{let A=null;if(ed==='stitch'||(pad&&lk.tint==='leather')){const a=cv(E.width,E.height);a.getContext('2d').drawImage(b,pad*k,pad*k,b.width*k,b.height*k);const ad=pmAlpha(a);A=new Uint8Array(E.width*E.height);for(let i=0;i<A.length;i++)A[i]=ad[i*4+3]}
   c=pmShade(E,A,ed==='stitch'&&!lk.tex?{...lk,bev:lk.bev||.3,amp:lk.amp||.6}:lk,o)}}
 /* the shadow under raised parts is baked in (light from the top left of the clothes), so drawing needs no canvas blur */
 const sh=(lk.pass||'n')!=='n'?null:lk.sh||(ed==='cut'?[.25,.7,.35]:ed==='stitch'?[.35,1.2,.7]:null);
 if(sh){const mm=scm/10*k/s,bl=sh[1]*mm,of=sh[2]*mm,r=-(Math.round((+L.rot||0)/15)*15)*DEG;let sx=.6*Math.cos(r)-.8*Math.sin(r),sy=.6*Math.sin(r)+.8*Math.cos(r);if(L.flip)sx=-sx;
  const M=Math.ceil(bl*1.2+of+2),o2=cv(c.width+2*M,c.height+2*M),x2=o2.getContext('2d');x2.shadowColor=`rgba(0,0,0,${sh[0]})`;x2.shadowBlur=bl;x2.shadowOffsetX=sx*of;x2.shadowOffsetY=sy*of;x2.drawImage(c,M,M);
  o2._pmM=M/k;o2._pmBase=c;c=o2}
 if(key)pmCachePut(key,c);PMV.last.set(L,c);return c}
function pmStaleSoon(){clearTimeout(PMV.staleT);PMV.staleT=setTimeout(()=>{if(drag){pmStaleSoon();return}dirty('front');dirty('back')},140)}
/* draw one part (called from drawOne with its bitmap b and scale s) */
function pmDraw(x,L,b,s,q,mult){
 const m=pmM(L),fx=pmFxOf(L,m),lk=pmLook(m,fx),flat=PMV.flat>0,ps=lk.pass||'n';let cut=false;
 /* dye / laser pass: those parts are drawn in layer order, and every normal part above one of them cuts it out (it covers the dye) */
 if(PMV.pass){if(flat)return;if(PMV.pass==='tmask'){if(!(ps==='n'&&lk.top>0))return}else if(ps!==PMV.pass){if(ps!=='n'||!PMV.seen)return;cut=true}else PMV.seen=true}
 else if(PMV.comp&&!flat&&ps!=='n')return;
 let pad=pmPad(L,b),c=b;
 const plain=!lk.tint&&!lk.tex&&!lk.bev&&!lk.spec&&!lk.gem;
 /* while its border control moves, measuring copies (how much is off the clothes) skip the border; they are measured again when it stops */
 try{if(flat){if(pad&&PMV.live!==L)c=pmEdgedFlat(L,b,pad)}else if(pad||!plain){c=pmLookFor(L,b,pad,s,pmDs(x),m,fx,lk)}}catch(e){console.warn('print look',e);c=b}
 if(PMV.pass&&c._pmBase)c=c._pmBase;const g=c._pmM||0,e=pad+g;
 x.save();if(cut)x.globalCompositeOperation='destination-out';x.globalAlpha=PMV.pass==='tmask'?lk.top:L.opacity*mult*(flat?1:lk.alpha||1);x.translate(L.x*q,L.y*q);x.rotate(L.rot*DEG);x.scale(L.flip?-s:s,s);
 if(c===b)x.drawImage(b,-b.width/2,-b.height/2);else x.drawImage(c,-b.width/2-e,-b.height/2-e,b.width+2*e,b.height+2*e);
 x.restore()}
/* after the fabric surface: raised finishes drawn again on top (they hide the weave), then dye (multiply) and laser (screen) parts */
const PMT=cv(W,H),PMQ=cv(W,H);
function pmTopPass(x,sd){const g=G[sd];if(!g)return;const ls=S.layers.filter(L=>L.visible&&(L.side===sd||L.wrap));if(!ls.length)return;
 const ks=ls.map(L=>pmLook(pmM(L),pmFxOf(L))),top=PMV.comp>0&&fabOn()&&ks.some(k=>(k.pass||'n')==='n'&&k.top>0),tx=PMT.getContext('2d'),qx=PMQ.getContext('2d');
 /* raised and film finishes hide the weave: the shaded layers (PC, still holding this side) go back on top, through a mask of those parts at their strength */
 if(top){qx.globalCompositeOperation='source-over';qx.clearRect(0,0,W,H);PMV.pass='tmask';try{drawLayers(qx,sd)}finally{PMV.pass=null}
  tx.globalCompositeOperation='source-over';tx.clearRect(0,0,W,H);tx.drawImage(PC,0,0);if(g.hi){tx.globalCompositeOperation='screen';tx.drawImage(g.hi,0,0)}
  tx.globalCompositeOperation='destination-in';tx.drawImage(PMQ,0,0);tx.globalCompositeOperation='source-over';x.drawImage(PMT,0,0)}
 /* dye (sublimation, transfer paper on light clothes) multiplies into the fabric; laser on denim bleaches it.
    Parts above a dyed part cover it: they are cut out of the dye layer (without their shadow), so the order of the layers is kept */
 for(const[p,op]of[['mul','multiply'],['scr','screen']]){if(!ks.some(k=>k.pass===p))continue;
  tx.globalCompositeOperation='source-over';tx.clearRect(0,0,W,H);PMV.pass=p;PMV.seen=false;try{drawLayers(tx,sd)}finally{PMV.pass=null;PMV.seen=false}
  tx.globalCompositeOperation='destination-in';tx.drawImage(g.mask,0,0);tx.globalCompositeOperation='source-over';x.save();x.globalCompositeOperation=op;x.drawImage(PMT,0,0);x.restore()}}
{const c0=compose;compose=function(sd){PMV.comp++;try{return c0(sd)}finally{PMV.comp--}}}
{const p0=paintFabric;paintFabric=function(x,sd){p0(x,sd);try{pmTopPass(x,sd)}catch(e){console.warn('print look',e)}}}
/* mirrored copy for heat transfers printed at home (light transfer paper, sublimation without a RIP that mirrors); only the single print files and cut files */
function pmMirror(c){const o=cv(c.width,c.height),x=o.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(c,0,0);return o}

/* ----- the tech sheet: method and finish of each part ----- */
function pmTechQ(L,dpi,s){const m=pmM(L),fx=pmFxOf(L,m),l=PMFX[m]||[],e=pmEdge(L);let t=PMSHORT[m]||m;if(l.length>1)t+=': '+pmFxName(m,fx).replace(/ \(.*\)/,'');
 /* sharpness of the art itself (the border is drawn, it has no picture pixels) */
 if(dpi&&e!=='none'&&L.kind==='image'&&s>0){const im=imgOf(L.asset);if(im){const nw=im.naturalWidth||im.width,nh=im.naturalHeight||im.height,src=nw*Math.min(1,3200/Math.max(nw,nh)),inch=pmNoPad(()=>dims(L)).w/s/2.54;if(inch>0)dpi=Math.round(src/inch)+' DPI'}}
 if(e!=='none')t+=e==='cut'?', cut edge':', sewn edge';return(dpi?dpi+' · ':'')+t}

/* ----- print check: limits of each method (letters, thin lines, stones, separate pieces, fabric) ----- */
const PMCHK=new Map();
function pmChkMemo(k,fn){if(PMCHK.has(k))return PMCHK.get(k);const v=fn();if(PMCHK.size>60)PMCHK.clear();PMCHK.set(k,v);return v}
/* the part alone, flat, unturned, at about r pixels per mm (at most ~1400 px); returns {c, r} or null */
function pmPartAt(L,r){const s=G[L.side]&&G[L.side].s;if(!s)return null;const{w,h}=pmFlat(()=>dims(L));if(!(w>0&&h>0))return null;
 const wm=w/s*10,hm=h/s*10;r=Math.min(r,1400/Math.max(wm,hm));if(!(r>0))return null;let b;
 if(L.kind==='text'){const q=r*10/s;b=q>1.05?bitmap(L,q):bitmap(L)}else{b=procImage(L);if(b&&b.width/wm<r){const hb=procImage(L,true);if(hb&&hb.width>b.width)b=hb}}if(!b)return null;
 const pad=pmPad(L,b),E=pad?pmEdged(L,b,pad,1):b,cw=Math.max(1,Math.round(wm*r)),ch=Math.max(1,Math.round(hm*r)),c=cv(cw,ch);c.getContext('2d').drawImage(E,0,0,cw,ch);return{c,r:cw/wm}}
/* share of the ink in lines thinner than mm (morphological opening) */
function pmThin(L,mm){const P=pmPartAt(L,Math.max(2,3/mm));if(!P)return 0;const{c,r}=P,R=mm/2*r;if(R<.8)return 0;const w=c.width,h=c.height,d=pmAlpha(c),n=w*h;
 const W2=w+2,H2=h+2,g=new Float32Array(W2*H2);let ink=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const on=d[(y*w+x)*4+3]>=128;g[(y+1)*W2+x+1]=on?1e20:0;if(on)ink++}if(ink<20)return 0;
 pmEdt(g,W2,H2);const e=new Float32Array(W2*H2);for(let i=0;i<e.length;i++)e[i]=g[i]>R*R?0:1e20;pmEdt(e,W2,H2);
 let lost=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y+1)*W2+x+1;if(g[i]>0&&e[i]>R*R+.5)lost++}return lost/ink}
/* separate pieces bigger than minMm2 (and how many tiny ones) */
function pmPieces(L,minMm2){const P=pmPartAt(L,4);if(!P)return{n:0,tiny:0};const{c,r}=P,w=c.width,h=c.height,d=pmAlpha(c),m=new Uint8Array(w*h);for(let i=0;i<w*h;i++)m[i]=d[i*4+3]>=128?1:0;
 const st=new Int32Array(w*h);let n=0,tiny=0;const lim=minMm2*r*r;
 for(let s0=0;s0<w*h;s0++){if(m[s0]!==1)continue;let sp=0,a=0;st[sp++]=s0;m[s0]=2;while(sp){const i=st[--sp],x=i%w;a++;for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&m[j]===1){m[j]=2;st[sp++]=j}}if(a>=lim)n++;else if(a>=2)tiny++}
 return{n,tiny}}
function pmStones(L){const P=pmPartAt(L,1/PM_PITCH*4);if(!P)return 0;const{c,r}=P,d=pmAlpha(c),w=c.width,h=c.height,pitch=PM_PITCH*r;let n=0;
 for(let j=0,y=pitch/2;y<h;j++,y+=pitch*.866)for(let x=pitch/2+(j&1)*pitch/2;x<w;x+=pitch)if(d[((y|0)*w+(x|0))*4+3]>=128)n++;return n}
const PM_THIN={'emb.flat':1.27,'emb.puff':3,'emb.chenille':3,'pat.chenille':3,'htv.glitter':1.5,'htv.metal':1.5,'scr.glitter':.64,'dtf.hot':.5,'dtf.cold':.5,'gem.crystal':2,'gem.color':2,'gem.studs':2};
function pmPckPart(add,sd,L,Nm,lm,sL,lumG){lumG=pckLumAt(sd,L);const fx=pmFxOf(L,lm),key=lm+'.'+fx,f=fabOf(S.fabric),name=pmName(lm),ck=[L.id,L._key||'',L.scale,L.size,pmEdge(L),pmEdgeW(L),sL].join('|');
 if(L.kind==='text'&&sL){const mm=pckMm(L),grow=min=>pckEdit(L,'Make the letters bigger',o=>{const v=pckMm(o);if(v>0&&v<min)o.size=Math.ceil(o.size*min*1.04/v)}),t=`${Nm}: the letters are about ${mm.toFixed(1)} mm tall. `;
  if(lm==='emb'&&fx==='chenille'||lm==='pat'&&fx==='chenille'){if(mm<30)add(sd,L,'warn',t+'Chenille letters need to be about 30 mm tall or more.',grow(30))}
  else if(lm==='emb'){if(mm<3.8)add(sd,L,'fail',t+'Embroidery needs letters at least about 6.35 mm tall.',grow(6.4));else if(mm<6.35)add(sd,L,'warn',t+'Embroidery needs about 6.35 mm; only simple capitals with expert digitizing work this small.',grow(6.4))}
  else if(lm==='pat'&&fx==='woven'){if(mm<2)add(sd,L,'warn',t+'Woven patches can show text from about 2 mm.',grow(2.2))}
  else if(lm==='pat'&&fx==='emb'){if(mm<4)add(sd,L,'warn',t+'Embroidered patches need text about 4 mm tall or more.',grow(4.2))}
  else if(lm==='dtf'){if(mm<3.6)add(sd,L,'warn',t+'DTF text should be at least 10–12 pt (about 3.6–4.3 mm); smaller letters can peel.',grow(4))}
  else if(lm==='htv'&&(fx==='glitter'||fx==='metal')){if(mm<6.5)add(sd,L,'warn',t+'Glitter and metallic vinyl need letters at least about 6.5 mm tall.',grow(6.6))}
  else if(lm==='gem'){if(mm<15)add(sd,L,'warn',t+`With stones about ${PM_STONE} mm wide, letters under about 15 mm have too few stones to keep their shape.`,grow(15))}
  else if(mm<2)add(sd,L,'warn',`${Nm}: the letters are only about ${mm.toFixed(1)} mm tall and may not be readable.`,grow(2))}
 const tm=PM_THIN[key];if(tm&&sL){const fr=pmChkMemo('t'+ck+tm,()=>pmThin(L,tm));if(fr>.03)add(sd,L,'warn',`${Nm} has lines thinner than about ${tm} mm. ${name} cannot make them well, so they may break up or disappear.`)}
 if(lm==='gem'&&sL){const n=pmChkMemo('g'+ck,()=>pmStones(L));if(n)add(sd,L,'ok',`${Nm}: about ${n} stones of about ${PM_STONE} mm (SS16), set about 1 mm apart.`)}
 if((lm==='pnc'||lm==='htv')&&pmEdge(L)==='none'&&sL&&!pmKitOn(L)){const p=pmChkMemo('p'+ck,()=>pmPieces(L,1));if(p.n>12)add(sd,L,'warn',`${Nm} is cut into about ${p.n} separate pieces. Many small pieces are hard to weed (pick the extra vinyl away) and press${lm==='pnc'?'; a cut border makes it one sticker':''}.`,lm==='pnc'?pckEdit(L,'Add a cut border',o=>{o.edge='cut'}):null)}
 if(lm==='dtf'&&sL){const p=pmChkMemo('p'+ck,()=>pmPieces(L,1));if(p.tiny>20)add(sd,L,'warn',`${Nm} has many tiny separate dots. On DTF, dots this small can peel.`)}
 if(lm==='htp'&&fx==='light'&&lumG<.6)add(sd,L,'fail',`${Nm} uses light transfer paper, which does not show on dark clothes.`,pckEdit(L,'Use dark paper',o=>{o.pm='htp';o.pmFx='dark'}));
 if(lm==='pnc'&&fx!=='opaque'&&lumG<.35)add(sd,L,'warn',`${Nm}: on dark clothes print-and-cut vinyl needs an opaque film so the colours stay bright.`,pckEdit(L,'Use opaque film',o=>{o.pm='pnc';o.pmFx='opaque'}));
 if(lm==='htv'&&fx!=='stretch'&&f&&(fab2StLvl(f)>=3||/elastane|spandex|lycra/i.test(f.comp)))add(sd,L,'warn',`${Nm}: this fabric stretches a lot. Use stretch vinyl (e.g. Siser EasyWeed Stretch) so it does not crack.`,pckEdit(L,'Use stretch vinyl',o=>{o.pm='htv';o.pmFx='stretch'}));
 if((lm==='aop'||lm==='sub'&&S.pm!=='sub')&&lumG<.72)add(sd,L,'fail',`${Nm} is ${lm==='aop'?'an all-over print':'sublimated'}, which only shows on white or very light polyester.`);
 if(lm==='sub'&&S.pm==='sub'&&S.blk&&lumG<.72&&pckGarLum(sd)>=.72)add(sd,L,'fail',`${Nm} lies on a dark colour panel. Sublimation only shows on white or very light cloth.`);
 if(lm==='lsr'&&lumG<.12)add(sd,L,'warn',`${Nm}: laser marks show poorly on black and navy.`);
 if(pmEdge(L)==='stitch'&&lm!=='pat'&&lm!=='emb')add(sd,L,'warn',`${Nm} has a sewn border, but only patches and embroidery are sewn. Made with ${name}, the border comes out as a flat coloured band.`,pckEdit(L,'Remove the border',o=>{delete o.edge}))}
function pmPckAll(add,sides,own,f,m){const ls=sides.flatMap(sd=>own(sd));if(!ls.length)return;
 /* mirroring: light transfer paper needs it; most other ways must be sent right-reading (the setting is in Save picture) */
 const noM=ls.filter(L=>pmMirKind(L)==='no'),need=ls.filter(L=>pmMirKind(L)==='need'),sep=noM.length&&need.length?' Light transfer paper needs a mirrored file and the other parts do not: save them in separate files (hide one kind first).':'';
 if(PMV.mirror&&noM.length)add(null,null,'warn',`"Mirror print files" is on, so the print files and cut files come out back to front. ${pmCap(pmMirNames(noM))} parts must be sent right-reading.${sep}`,{label:'Turn off mirroring',run(){pmSetMirror(false);return'Mirror print files is now off.'}});
 else if(!PMV.mirror&&need.length)add(null,null,'warn',`Light transfer paper is printed mirrored. Turn on "Mirror print files" before you save the print file, or the design comes out back to front.${sep}`,{label:'Turn on mirroring',run(){pmSetMirror(true);return'Mirror print files is now on.'}});
 else if(PMV.mirror)add(null,null,'ok','"Mirror print files" is on: the print files and cut files come out mirrored for heat transfer.');
 if(!f)return;const fn=f.name.toLowerCase(),by=new Map();
 for(const L of ls){const k=pmM(L);if(k!==m)by.set(k,(by.get(k)||0)+1)}
 for(const[k,n]of by){const v=+f.pm[k]||0,t=`${n>1?n+' parts use':'One part uses'} ${pmName(k)}`;if(v===0)add(null,null,'fail',`${t}, which does not work well on ${fn}.`);else if(v===1)add(null,null,'warn',`${t}, which works on ${fn} only with care.`)}
 const used=new Set(ls.map(pmM)),heat=['dtf','htv','pnc','htp','fol','gem'].some(k=>used.has(k)),fi=fab2Fibre(f);
 if(heat&&fi==='nylon')add(null,null,'warn','Nylon is heat-sensitive: use films made for nylon, a cover sheet and about 130–135 °C.');
 if(['dtf','htv','pnc'].some(k=>used.has(k))&&fab2Poly(f)>=80&&lum01(S.color)<.72)add(null,null,'warn','Dyed polyester can bleed its colour into light vinyl or film. Use a low-temperature or anti-migration (block) film.')}

/* ----- per-part block: "How this part is made" (moved into the Picture or Text pane) ----- */
const pmUI=(()=>{const mk=(t,a={},...k)=>{const e=document.createElement(t);for(const n in a)n==='cls'?e.className=a[n]:n==='text'?e.textContent=a[n]:e.setAttribute(n,a[n]);e.append(...k);return e};
 const sel=mk('select',{id:'pmL'}),fx=mk('select',{id:'pmFxL'}),seg=mk('div',{cls:'seg wide',id:'pmEdge',role:'radiogroup','aria-labelledby':'pmEdgeLbl'}),
  col=mk('input',{type:'color',id:'pmEdgeC'}),wid=mk('input',{type:'range',id:'pmEdgeW',min:'0.5',max:'10',step:'0.5'}),out=mk('output',{id:'pmEdgeWo'}),
  tip=mk('p',{cls:'note',id:'pmTip'}),gb=mk('button',{type:'button',cls:'wide',id:'pmGuideL','aria-haspopup':'dialog',text:'Print methods and machines'});
 for(const[v,t]of[['none','None'],['cut','Cut border'],['stitch','Sewn border']])seg.append(mk('button',{type:'button',role:'radio','data-e':v,text:t}));
 const fxRow=mk('label',{cls:'f',id:'pmFxRow'},mk('span',{text:'Finish'}),fx),edRow=mk('div',{cls:'two',id:'pmEdgeRow'},mk('label',{cls:'f'},mk('span',{text:'Border colour'}),col),mk('label',{cls:'f'},mk('span',{},'Width ',out),wid));
 const box=mk('div',{cls:'pmpart',id:'pmPart',role:'group','aria-labelledby':'pmPartH'},mk('h4',{id:'pmPartH',text:'How this part is made'}),mk('label',{cls:'f'},mk('span',{text:'Method'}),sel),fxRow,
  mk('div',{cls:'f'},mk('span',{id:'pmEdgeLbl',text:'Edge'}),seg),edRow,tip,gb);
 return{box,sel,fx,seg,col,wid,out,tip,gb,fxRow,edRow}})();
function pmFillSel(){const s=pmUI.sel;if(s.options.length!==PM.length+1){s.replaceChildren();const o=document.createElement('option');o.value='';s.append(o);for(const[v,n]of PM){const e=document.createElement('option');e.value=v;e.textContent=n;s.append(e)}}
 s.options[0].textContent=`Same as the clothes (${PMSHORT[pmOk(S.pm)?S.pm:'dtg']})`}
const PMTIP={dtg:'Printed straight into the fabric. Best on cotton; photos are fine.',scr:'One screen per colour; best for 12 or more pieces.',dtf:'Printed film pressed on. Text at least 10–12 pt.',
 sub:'Dye goes into white or light polyester. There is no white ink.',emb:'Sewn with thread. Text at least about 6.35 mm tall, lines at least 1.27 mm.',htv:'Cut from vinyl and pressed on. One solid colour per layer.',
 pnc:'Printed on vinyl, cut along an outline, then pressed on. Keep the outline simple.',htp:'Printed on transfer paper, then ironed on. Light paper is printed mirrored.',
 fol:'Glue in the design shape, then metal foil pressed on. Simple bold shapes work best.',pat:'Made by a patch maker, then sewn or ironed on. Sewn lasts longest.',
 gem:'Hot-fix stones pressed on through a template. A line is at least one stone wide.',lsr:'A laser marks the fabric itself, tone on tone. Polyester and denim.',aop:'Panels are printed before sewing. White polyester only.'};
function pmSyncPart(){const L=cur(),u=pmUI;if(!L)return;const slot=document.querySelector(`[data-pmslot="${L.kind==='text'?'text':'image'}"]`);if(slot&&u.box.parentElement!==slot)slot.append(u.box);
 pmFillSel();const m=pmM(L),fx=pmFxOf(L,m),l=PMFX[m]||[],e=pmEdge(L);u.sel.value=pmOk(L.pm)?L.pm:'';
 if(u.fx.dataset.m!==m){u.fx.replaceChildren();for(const[v,n]of l){const o=document.createElement('option');o.value=v;o.textContent=n;u.fx.append(o)}u.fx.dataset.m=m}
 u.fx.value=fx;u.fxRow.hidden=l.length<2;
 u.seg.querySelectorAll('button').forEach(b=>{const on=b.dataset.e===e;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1});
 u.edRow.hidden=e==='none';if(document.activeElement!==u.col)u.col.value=pmEdgeC(L);if(document.activeElement!==u.wid)u.wid.value=pmEdgeW(L);u.out.textContent=pmEdgeW(L)+'%';
 const f=fabOf(S.fabric),v=f?+f.pm[m]||0:2;u.tip.textContent=(PMTIP[m]||'')+(f&&v<2?(v?` Works on ${f.name.toLowerCase()} with care.`:` Not suitable for ${f.name.toLowerCase()}.`):'')}
function pmSet(fn,soon){const L=cur();if(!L)return;fn(L);dirty(L.side);if(soon)commitSoon();else commit();pmSyncPart();syncLayers();syncTools()}
/* a new method for a part: a finish the method does not have is dropped. Choosing a patch or print and cut adds a sewn or cut border when the part has none;
   that automatic border goes away again when the method changes (unless it was changed by hand) */
function pmSetMethod(L,v){const was=pmM(L);if(pmOk(v))L.pm=v;else delete L.pm;const now=pmM(L);
 if('pmFx' in L&&!(PMFX[now]||[]).some(f=>f[0]===L.pmFx))delete L.pmFx;
 if(PMV.autoE.has(L)&&now!==was){delete L.edge;PMV.autoE.delete(L)}
 if(!('edge' in L)&&(v==='pat'||v==='pnc')){L.edge=v==='pat'?'stitch':'cut';PMV.autoE.add(L)}}
/* while the border width or colour is moving, the part is drawn at draft size; the full look follows when the control stops */
function pmLive(L){if(!L)return;PMV.live=L;clearTimeout(PMV.liveT);PMV.liveT=setTimeout(pmLiveEnd,220)}
function pmLiveEnd(){clearTimeout(PMV.liveT);const L=PMV.live;if(!L)return;PMV.live=null;dirty(L.side||'front');try{if(cur()===L)syncTools()}catch(e){}}
pmUI.sel.addEventListener('change',()=>pmSet(L=>pmSetMethod(L,pmUI.sel.value)));
pmUI.fx.addEventListener('change',()=>pmSet(L=>{const v=pmUI.fx.value;if((PMFX[pmM(L)]||[]).some(f=>f[0]===v))L.pmFx=v}));
pmUI.seg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pmSet(L=>{L.edge=b.dataset.e;PMV.autoE.delete(L)})});
pmUI.seg.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!k)return;e.preventDefault();e.stopPropagation();const bs=[...pmUI.seg.querySelectorAll('button')],i=bs.findIndex(b=>b.classList.contains('on')),n=bs[(i+k+bs.length)%bs.length];pmSet(L=>{L.edge=n.dataset.e;PMV.autoE.delete(L)});n.focus()});
pmUI.col.addEventListener('input',()=>{pmLive(cur());pmSet(L=>{const v=pmUI.col.value;if(/^#[0-9a-f]{6}$/i.test(v)){L.edgeC=v.toLowerCase();PMV.autoE.delete(L)}},true)});
pmUI.wid.addEventListener('input',()=>{pmUI.out.textContent=pmUI.wid.value+'%';pmLive(cur());pmSet(L=>{const v=+pmUI.wid.value;if(Number.isFinite(v)){L.edgeW=clamp(v,.5,10);PMV.autoE.delete(L)}},true)});
pmUI.col.addEventListener('change',pmLiveEnd);pmUI.wid.addEventListener('change',pmLiveEnd);
pmUI.gb.addEventListener('click',()=>{const L=cur();pmgOpen(L?pmM(L):S.pm,pmUI.gb)});
{const s0=syncProps;syncProps=function(){s0();try{pmSyncPart()}catch(e){console.warn(e)}}}
/* Layers list: a line under each part made another way than the clothes, e.g. "Patch · Woven" */
{const s0=syncLayers;syncLayers=function(){s0();try{const rows=[...$('layerList').querySelectorAll('.lay')],ls=S.layers.filter(l=>l.side===side).reverse();if(rows.length!==ls.length)return;
 ls.forEach((L,i)=>{if(!pmOk(L.pm)||L.pm===S.pm)return;const r=rows[i];if(r.querySelector('.pmtag'))return;const t=document.createElement('small');t.className='pmtag';const fx=pmFxOf(L);
  t.textContent=PMSHORT[L.pm]+((PMFX[L.pm]||[]).length>1?' · '+pmFxName(L.pm,fx).replace(/ \(.*\)/,''):'');t.title=pmName(L.pm)+((PMFX[L.pm]||[]).length>1?': '+pmFxName(L.pm,fx):'');r.classList.add('pmhas');r.append(t)})}catch(e){console.warn(e)}}}
{const s0=syncFabric;syncFabric=function(){s0();if(PMV.lastPm!==S.pm){const was=PMV.lastPm;PMV.lastPm=S.pm;if(was!==null){dirty('front');dirty('back');syncLayers()}}try{pmSyncPart()}catch(e){}}}

/* ----- the export menu: mirror and cut files ----- */
/* how a part is sent when you print or cut the transfer yourself: 'need' = always mirrored (light transfer paper), 'ok' = mirrored when your
   cutter or printer software does not do it (vinyl, foil glue film, sublimation, all-over print), 'no' = always right-reading (everything else) */
function pmMirKind(L){const m=pmM(L),fx=pmFxOf(L,m);return m==='htp'?(fx==='light'?'need':'no'):['htv','fol','sub','aop'].includes(m)?'ok':'no'}
/* "DTG, patch and dark transfer paper" (names in a sentence; short names in capitals stay as they are) */
function pmMirNames(ls){const n=[...new Set(ls.map(L=>{const m=pmM(L),t=m==='htp'?pmFxOf(L,m)+' transfer paper':PMSHORT[m]||m;return /^[A-Z]{2,}/.test(t)?t:t[0].toLowerCase()+t.slice(1)}))];
 return n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0]||''}
function pmMirNote(){const ls=S.layers.filter(l=>l.visible),no=ls.filter(L=>pmMirKind(L)==='no');
 let t='Flips the front and back print files and the cut files (not the all-sizes ZIP). Only for heat transfers you print or cut yourself; print shops and cutter software usually mirror for you.';
 if(ls.some(L=>pmMirKind(L)==='need'))t+=' Light transfer paper is always printed mirrored.';
 if(PMV.mirror&&no.length)t+=` Your ${pmMirNames(no)} parts must not be mirrored: save them in their own file.`;
 $('pmMirNote').textContent=t}
function pmSetMirror(v){PMV.mirror=!!v;$('pmMirror').checked=PMV.mirror;try{pmMirNote()}catch(e){}}
$('pmMirror').checked=PMV.mirror;
$('pmMirror').addEventListener('change',e=>pmSetMirror(e.target.checked));
$('expMenu').addEventListener('toggle',()=>{if($('expMenu').open)try{pmMirNote()}catch(e){}});
/* closed outlines of an alpha mask (marching squares), in pixel units */
function pmContours(a,w,h,th){const W1=w+2,H1=h+2,v=new Float32Array(W1*H1);for(let y=0;y<h;y++)for(let x=0;x<w;x++)v[(y+1)*W1+x+1]=a[y*w+x];
 const pt=new Map(),nb=new Map(),P=id=>{if(pt.has(id))return;const i=id>>1,x=i%W1,y=(i/W1)|0,va=v[i],vb=id&1?v[i+W1]:v[i+1],t=vb===va?.5:clamp((th-va)/(vb-va),0,1);pt.set(id,id&1?[x-.5,y+t-.5]:[x+t-.5,y-.5])},
  link=(p,q)=>{P(p);P(q);let a=nb.get(p);if(!a)nb.set(p,a=[]);a.push(q);let b=nb.get(q);if(!b)nb.set(q,b=[]);b.push(p)};
 for(let y=0;y<H1-1;y++)for(let x=0;x<W1-1;x++){const i=y*W1+x,c=(v[i]>=th)|(v[i+1]>=th)<<1|(v[i+W1+1]>=th)<<2|(v[i+W1]>=th)<<3;if(c===0||c===15)continue;
  const T=2*i,R=2*(i+1)+1,B=2*(i+W1),Lf=2*i+1,ctr=(v[i]+v[i+1]+v[i+W1+1]+v[i+W1])/4>=th;
  switch(c){case 1:case 14:link(Lf,T);break;case 2:case 13:link(T,R);break;case 3:case 12:link(Lf,R);break;case 4:case 11:link(R,B);break;case 6:case 9:link(T,B);break;case 7:case 8:link(Lf,B);break;
   case 5:if(ctr){link(T,R);link(Lf,B)}else{link(Lf,T);link(R,B)}break;case 10:if(ctr){link(Lf,T);link(R,B)}else{link(T,R);link(Lf,B)}break}}
 const seen=new Set(),out=[];
 for(const s0 of nb.keys()){if(seen.has(s0))continue;const poly=[];let prev=-1,c=s0,guard=0;
  while(guard++<4e6){seen.add(c);const p=pt.get(c);poly.push(p[0],p[1]);const ns=nb.get(c);let nx=ns[0]!==prev?ns[0]:ns[1];if(nx===undefined||nx===prev&&ns.length<2)break;if(nx===s0)break;if(seen.has(nx)){const alt=ns.find(q=>q!==prev&&!seen.has(q));if(alt===undefined)break;nx=alt}prev=c;c=nx}
  if(poly.length>=6)out.push(poly)}
 return out}
/* fewer points, same shape (Douglas–Peucker on a closed outline) */
function pmSimplify(p,tol){const n=p.length/2;if(n<5)return p;let far=0,fd=-1;for(let i=1;i<n;i++){const dx=p[2*i]-p[0],dy=p[2*i+1]-p[1],dd=dx*dx+dy*dy;if(dd>fd){fd=dd;far=i}}
 const keep=new Uint8Array(n+1);keep[0]=keep[far]=keep[n]=1;const X=i=>p[2*(i%n)],Y=i=>p[2*(i%n)+1],st=[[0,far],[far,n]],t2=tol*tol;
 while(st.length){const[a,b]=st.pop();if(b-a<2)continue;const ax=X(a),ay=Y(a),bx=X(b),by=Y(b),dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;let md=-1,mi=-1;
  for(let i=a+1;i<b;i++){let t=l2?((X(i)-ax)*dx+(Y(i)-ay)*dy)/l2:0;t=clamp(t,0,1);const ex=ax+t*dx-X(i),ey=ay+t*dy-Y(i),e2=ex*ex+ey*ey;if(e2>md){md=e2;mi=i}}
  if(md>t2){keep[mi]=1;st.push([a,mi],[mi,b])}}
 const o=[];for(let i=0;i<n;i++)if(keep[i])o.push(p[2*i],p[2*i+1]);return o}
/* SVG at real size: the parts (flat, with their borders) and their cut lines in a separate layer named CutContour */
async function pmCutSVG(sd){const all=S.layers.filter(L=>L.side===sd&&L.visible),wr=all.some(L=>L.wrap)||S.layers.some(L=>L.side!==sd&&L.visible&&L.wrap);
 let ls=all.filter(L=>!L.wrap&&(PM_CUT.has(pmM(L))||pmEdge(L)!=='none'));if(!ls.length)ls=all.filter(L=>!L.wrap);
 if(!ls.length){toast('Nothing to cut on the '+sd+' yet.');return}
 if(!(await fontsGate(ls)))return;
 const s=G[sd]&&G[sd].s,u=s?10/s:1,unit=s?'mm':'px';let a=1e9,b=1e9,e=-1e9,f=-1e9;
 for(const L of ls){const{bw,bh}=rotBox(L);a=Math.min(a,L.x-bw/2);b=Math.min(b,L.y-bh/2);e=Math.max(e,L.x+bw/2);f=Math.max(f,L.y+bh/2)}
 const M=s?2:10,DW=(e-a)*u+2*M,DH=(f-b)*u+2*M,X=gx=>(gx-a)*u+M,Y=gy=>(gy-b)*u+M,mir=PMV.mirror,F=v=>(Math.round(v*100)/100).toString();
 let art='',cut='',stones=0,np=0;
 for(const L of ls){const m=pmM(L),d0=pmFlat(()=>dims(L)),wantQ=Math.min(s?300/2.54/s:2,8,2400/Math.max(d0.w,d0.h,1));
  const Q=Math.max(1,wantQ),b1=L.kind==='text'?null:procImage(L),bb=L.kind==='text'?bitmap(L,Q):procImage(L,true)||b1;if(!bb||L.kind!=='text'&&!b1)continue;
  /* design pixels per pixel of E, worked out the way the print file draws the part (text drawn at Q, pictures from their bigger copy), so the cut line is at real size */
  const pad=pmPad(L,bb),E=pad?pmEdged(L,bb,pad,1):bb,sE=L.kind==='text'?1/Q:L.scale*b1.width/bb.width,kI=Math.min(1,2000/Math.max(E.width,E.height));
  const I=cv(E.width*kI,E.height*kI);I.getContext('2d').imageSmoothingQuality='high';I.getContext('2d').drawImage(E,0,0,I.width,I.height);
  const iw=E.width*sE*u,ih=E.height*sE*u;
  art+=`<g transform="translate(${F(X(L.x))} ${F(Y(L.y))}) rotate(${F(+L.rot||0)}) scale(${L.flip?-1:1} 1)"><image x="${F(-iw/2)}" y="${F(-ih/2)}" width="${F(iw)}" height="${F(ih)}" preserveAspectRatio="none" href="${I.toDataURL('image/png')}"/></g>\n`;
  const r=(+L.rot||0)*DEG,cs=Math.cos(r),sn=Math.sin(r),T=(px,py)=>{let lx=(px-E.width/2)*sE,ly=(py-E.height/2)*sE;if(L.flip)lx=-lx;const gx=L.x+lx*cs-ly*sn,gy=L.y+lx*sn+ly*cs;let xx=X(gx);if(mir)xx=DW-xx;return[xx,Y(gy)]};
  if(pmKitOn(L)){np++;continue}
  if(m==='gem'){const pitchE=PM_PITCH/(sE*u),hole=(PM_STONE+.4)/2,d=pmAlpha(E);if(!s||!(pitchE>=1))continue;
   for(let j=0,y=pitchE/2;y<E.height;j++,y+=pitchE*.866)for(let xx=pitchE/2+(j&1)*pitchE/2;xx<E.width;xx+=pitchE)if(d[((y|0)*E.width+(xx|0))*4+3]>=128){const[cx,cy]=T(xx,y);cut+=`<circle cx="${F(cx)}" cy="${F(cy)}" r="${F(hole)}"/>\n`;stones++}
   np++;continue}
  const kt=Math.min(1,1400/Math.max(E.width,E.height)),tw=Math.max(1,Math.round(E.width*kt)),th=Math.max(1,Math.round(E.height*kt)),tc=cv(tw,th);tc.getContext('2d').drawImage(E,0,0,tw,th);
  const d=pmAlpha(tc),al=new Float32Array(tw*th),holes=pmEdge(L)==='none'&&(m==='htv'||m==='fol');for(let i=0;i<tw*th;i++)al[i]=d[i*4+3];
  if(!holes){const mk=new Uint8Array(tw*th);for(let i=0;i<mk.length;i++)mk[i]=al[i]>=128?1:0;pmFillHoles(mk,tw,th);for(let i=0;i<mk.length;i++)if(mk[i]&&al[i]<128)al[i]=255}
  for(const poly of pmContours(al,tw,th,128)){const sp=pmSimplify(poly,.5);if(sp.length<6)continue;let dd='';for(let i=0;i<sp.length;i+=2){const[px,py]=T(sp[i]/kt,sp[i+1]/kt);dd+=(i?'L':'M')+F(px)+' '+F(py)}cut+=`<path d="${dd}Z"/>\n`}
  np++}
 const svg=`<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${F(DW)}${unit}" height="${F(DH)}${unit}" viewBox="0 0 ${F(DW)} ${F(DH)}">\n`+
  `<desc>Khalass cut file, ${sd}. ${s?'1 unit = 1 mm, real size.':'The clothes have no size in cm, so 1 unit = 1 design pixel (not real size).'}${mir?' Mirrored for heat transfer.':''} Cut lines are in the layer CutContour as a 100% magenta hairline: in your cutter or RIP software (the program that drives the printer or cutter, e.g. Roland VersaWorks, Mimaki RasterLink) make sure they use the spot colour named exactly CutContour (Summa cutters call it Thru-cut, which cuts through the backing, or Kiss-cut, which cuts only the film).${stones?` Rhinestone template: ${stones} holes for SS16 stones (about ${PM_STONE} mm).`:''}</desc>\n`+
  `<g id="Artwork" inkscape:groupmode="layer" inkscape:label="Artwork"${mir?` transform="matrix(-1 0 0 1 ${F(DW)} 0)"`:''}>\n${art}</g>\n<g id="CutContour" inkscape:groupmode="layer" inkscape:label="CutContour" fill="none" stroke="#ff00ff" stroke-width="0.25">\n${cut}</g>\n</svg>\n`;
 await saveBlob(`cut-${sd}-${Math.round(DW)}x${Math.round(DH)}${unit}${mir?'-mirrored':''}.svg`,new Blob([svg],{type:'image/svg+xml'}));
 const nt=[];if(wr)nt.push('Parts that wrap around the side are not in the cut file.');if(mir&&ls.some(L=>pmMirKind(L)==='no'))nt.push(`This cut file is mirrored, but ${pmMirNames(ls.filter(L=>pmMirKind(L)==='no'))} parts are usually cut right-reading.`);
 if(nt.length)setTimeout(()=>toast(nt.join(' ')),3500);return{svg,np,stones}}
$('pmCutF').addEventListener('click',()=>{$('expMenu').open=false;pmCutSVG('front').catch(e=>{console.error(e);toast('Could not make the cut file.')})});
$('pmCutB').addEventListener('click',()=>{$('expMenu').open=false;pmCutSVG('back').catch(e=>{console.error(e);toast('Could not make the cut file.')})});

/* ----- guide: print methods and machines (facts from makers' sheets and print-shop guides; checked 2026-12) ----- */
const PMG=[
 {id:'dtg',n:'DTG (direct to garment)',what:'An inkjet printer sprays water-based ink straight into the fabric. Dark clothes are pretreated (sprayed with a primer) and get a white ink layer first, then the print is heat-cured.',look:'Matte, photo-like full colour. Soft on cotton; a little heavier where the white layer is printed.',
  mach:[['Desktop / hybrid DTG printer','Epson SureColor F1070 (DTG + DTF), Epson SureColor F2270, Brother GTX pro'],['Industrial DTG','Brother GTX600, Kornit Atlas MAX'],['Also needed','Pretreatment sprayer, heat press or conveyor dryer']],
  fab:'Best on 100% cotton (Epson F2270: cotton to 50/50 blends). Light and dark clothes.',good:'One-offs and small runs with many colours or photos.',min:'1 piece, no setup.',col:'Full colour (CMYK + white).',det:'Lines at least 5 px in the file (about 0.4 mm at 300 DPI). Avoid half-see-through pixels.',
  wash:'Good on cotton; about 50 washes with care. Wash inside out, cool.',heat:'Cure about 160–170 °C (320–338 °F) for 90–120 s; follow the ink maker.',mir:'No. Send right-reading art.',cost:['$$$','$$'],files:'PNG with a see-through background, sRGB, 300 DPI at print size (150 DPI minimum).',src:['epson.com','brother-usa.com','dtgprinters.brother.com','kornit.com','printful.com','shopify.com']},
 {id:'scr',n:'Screen printing',what:'Ink is pushed through a fine mesh stencil, one screen per colour, then cured in a dryer. Dark clothes usually get a white base screen first.',look:'Bold, solid spot colours and many special inks. Plastisol (a thick PVC ink) sits on top and feels thicker; water-based and discharge (an ink that bleaches the shirt dye) feel very soft.',
  mach:[['Manual press','M&R Sidewinder, Vastex V-1000, Vastex V-2000HD'],['Semi-automatic / automatic press','M&R Challenger, M&R Sportsman EX'],['Also needed','Flash or conveyor dryer, exposure unit, screens']],
  fab:'Cotton, polyester, blends, fleece; light and dark. Water-based needs mostly cotton; discharge needs 100% cotton dyed with reactive dyes.',good:'Bulk orders of one design with few colours.',min:'Usually 12–48 per design; many shops charge about $20–50 per colour for screens.',
  col:'Spot colours (each ink mixed to one exact colour), one screen each; photos with halftone dots (tiny dots of different sizes, about 45–90 rows of dots per inch, LPI).',det:'Lines about 0.3–0.35 mm at least, 0.7 mm is safer; glitter about 0.64 mm; gaps about 1 mm.',wash:'Very long when fully cured; usually outlasts DTG.',
  heat:'Plastisol cures at about 160 °C (320 °F) through the ink; low-cure plastisol about 127–132 °C.',mir:'No. (Plastisol transfers are printed mirrored by the transfer maker.)',cost:['$$–$$$$','$ in bulk, $$$ for tiny runs'],files:'Vector (AI, PDF, EPS, SVG), text outlined, each ink as a named spot colour (e.g. Pantone).',src:['screenprinting.com','printavo.com','customink.com','transferexpress.com','fespa.com','mrprint.com']},
 {id:'dtf',n:'DTF (direct to film)',what:'The design is printed in reverse on PET film (colour, then white), covered with glue powder and cured. The film is heat-pressed onto the clothes and peeled off.',look:'Bright full colour. Hot-peel film (peeled off while hot) is matte, cold-peel (peeled once cool) a little glossier. A thin film that softens after washing; big solid areas feel stiff.',
  mach:[['DTF printer','Epson SureColor G6070, Mimaki TxF150-75, Roland VersaSTUDIO BY2-20, Epson SureColor F1070 / F2270 (hybrid)'],['Also needed','Powder shaker and curing oven, heat press']],
  fab:'Cotton, polyester, blends, nylon, denim, canvas, leather; light and dark. Dyed polyester may need a low-temperature or anti-migration powder.',good:'Small to medium runs, many colours, mixed fabrics; transfers can be kept and pressed later.',min:'1 piece; shops sell gang sheets (many designs printed on one sheet) by size.',
  col:'Full colour (CMYK + white).',det:'Lines about 0.5 mm; text at least 10–12 pt (about 3.6–4.3 mm tall). Tiny separate dots can peel.',wash:'Good; can crack a little in hot water. Wash inside out, cool.',
  heat:'Cotton about 150–160 °C (300–320 °F) for 10–15 s; polyester about 130–140 °C. Follow the film maker.',mir:'No. The printer software reverses it; send right-reading art.',cost:['$$$','$$'],files:'PNG at 300 DPI at print size, see-through background, sRGB, no half-see-through pixels.',src:['epson.com','mimaki.com','rolanddga.com','ninjatransfers.com','printify.com','printful.com']},
 {id:'sub',n:'Sublimation',what:'Special dye is printed on transfer paper; a heat press turns it into gas that goes into polyester fibres, so the dye becomes part of the fabric.',look:'Bright full colour with no layer and nothing to feel.',
  mach:[['Desktop sublimation printer','Sawgrass SG500 / SG1000, Epson SureColor F170, Epson SureColor F570'],['Roll printer','Epson SureColor F6470, Mimaki TS100-1600'],['Also needed','Flat heat press (or a rotary calender for rolls)']],
  fab:'White or light polyester only (blends need roughly 40–65% polyester at least; more is brighter). Not cotton, not dark colours.',good:'One-offs to bulk on white polyester sportswear.',min:'1 piece.',col:'Full colour, but no white ink: white parts show the shirt colour.',det:'Very fine detail.',
  wash:'Permanent: does not crack or peel; strong sun can fade it.',heat:'About 204 °C (400 °F), 35–40 s, medium pressure; pre-press 3–5 s (Sawgrass).',mir:'Yes, usually done by the printer driver or RIP (the printing software). Send right-reading art unless the shop asks.',cost:['$–$$$','$'],files:'High-resolution RGB (PNG or JPG), 150–300 DPI at size. Do not rely on white.',src:['sawgrassink.com','epson.com','mimaki.com','jpplus.com','vistaprint.com']},
 {id:'aop',n:'All-over print (cut and sew)',what:'Each flat panel (front, back, sleeves) is sublimated on white polyester, then cut and sewn into the garment, so there are no white creases at the seams.',look:'Print covers the whole garment, edge to edge, with nothing to feel.',
  mach:[['Roll sublimation printer','Epson SureColor F6470, Mimaki TS100-1600'],['Also needed','Rotary calender, cutting table, sewing line']],fab:'White polyester or high-polyester fabric.',good:'Full-pattern streetwear and team wear; usually ordered from a specialist or print-on-demand.',
  min:'From 1 at print-on-demand; factories set their own minimums.',col:'Full colour, no white ink.',det:'Fine, but the placement can move up to about 50 mm in production: keep text away from seams.',wash:'Permanent, like sublimation.',heat:'About 200 °C on a calender.',mir:'Yes, done by the RIP (the printing software).',cost:['$$$$','$$$'],files:'One full-bleed image per panel template, at least 150 DPI at full size.',src:['help.printful.com','printful.com','customink.com','printify.com']},
 {id:'emb',n:'Embroidery',what:'The design is turned into a stitch file (digitized), then a multi-needle machine sews it with thread. 3D puff sews satin over foam; chenille makes towel-like loops.',look:'Raised thread with a sheen; firm, with a backing inside.',
  mach:[['Single / multi-needle','Brother PR1X (1 needle), Brother PR1055X (10 needles)'],['Multi-head industrial','Tajima TMEZ-KC, Tajima TMAR-KC'],['Chenille','Tajima TCMX, Cornely (hand-guided chain stitch)']],
  fab:'Most fabrics: cotton, fleece, denim, caps, polyester. Thin or stretchy fabric needs the right backing (stabiliser).',good:'Logos, small chest prints, caps, hoodies; small and bulk runs.',min:'None at print-on-demand, 12+ at some shops; a one-time digitizing fee of about $10–60.',
  col:'Thread colours: often up to 6 per design from a chart; machines have 9–15 needles.',det:'Text at least 6.35 mm tall, lines at least 1.27 mm. Simple capitals can go down to about 3.8–5 mm with expert digitizing. 3D puff: satin columns about 3–11 mm wide (foam 1.5–3 mm). Chenille letters about 30 mm or more.',
  wash:'Very durable.',heat:'No heat press needed.',mir:'No.',cost:['$$–$$$$','$$ plus digitizing'],files:'Vector or high-resolution art; the shop makes the machine file (DST for Tajima, PES for Brother). Solid colours, no gradients.',src:['printful.com','help.fourthwall.com','piworld.com','printify.com']},
 {id:'htv',n:'Heat transfer vinyl (HTV)',what:'A cutter cuts the design into coloured vinyl, the extra is weeded away, and a heat press bonds it to the clothes. Each colour is its own layer.',look:'Solid, crisp colour on a smooth film; many finishes (glitter, metallic, holographic, flock, reflective, glow, puff).',
  mach:[['Vinyl cutter','Cricut Maker 3, Silhouette Cameo 5, Graphtec CE8000, Roland GS2-24'],['Heat press','Hotronix Fusion IQ, Geo Knight DK20S, Cricut EasyPress / Autopress']],
  fab:'Cotton, polyester, blends, leather. Nylon and spandex only with films made for them (e.g. Siser EasyWeed Extra or Stretch, EcoStretch).',good:'Names and numbers, one-offs, 1–3 colour designs.',min:'1 piece.',col:'One solid colour per layer.',
  det:'Text about 8 pt or more; glitter and metallic: lines at least about 1.5 mm and text at least about 6.5 mm tall.',wash:'Good if pressed right: wait 24 h, wash inside out, no bleach or softener.',
  heat:'Siser EasyWeed 150 °C (305 °F) 10–15 s; Glitter 160 °C 10–15 s; Holographic 160 °C 15–20 s; StripFlock Pro 155 °C 10–15 s; Easy Puff 138 °C 8–10 s.',mir:'Yes, cut mirrored. Cutter software usually does it (Cricut Design Space mirrors iron-on).',cost:['$','$ (more time per colour)'],
  files:'Vector (SVG, AI, PDF, DXF) with closed paths, text outlined, one colour per layer. "Cut file (SVG)" in Save picture gives you the outlines.',src:['Siser instructions (uscutter.com)','help.cricut.com','help.printify.com','stickeryou.com']},
 {id:'pnc',n:'Print and cut transfer',what:'A full-colour design is printed on printable heat transfer vinyl (often with an eco-solvent printer/cutter), cut along a cut line, masked and heat-pressed.',look:'Full colour with a cut outline, like a sticker; matte or gloss film that feels like vinyl.',
  mach:[['Eco-solvent printer / cutter','Roland VersaSTUDIO BN-20A / BN2-20, Roland TrueVIS VG3, Mimaki CJV200'],['Separate printer + cutter with marks','Graphtec CE8000 (ARMS marks)'],['Also needed','Heat press']],
  fab:'Siser ColorPrint: cotton, polyester, blends, leather; the PU version also spandex, the Extra version also nylon.',good:'Small full-colour logos, badges and stickers on clothes; short runs.',min:'1 piece.',col:'Full colour (some machines add white or metallic).',
  det:'The print is fine; keep the cut outline simple, with no thin spikes or tiny islands.',wash:'Good; wait 24 h before the first wash.',heat:'Siser ColorPrint Easy 149 °C (300 °F) 15 s; PU 146 °C 15–20 s; Extra 160 °C 10–15 s; Soft Opaque 155 °C 15 s.',mir:'No. Printable vinyl is printed right-reading.',cost:['$$$','$$'],
  files:'The art plus a vector cut path in a spot colour named exactly CutContour (Roland VersaWorks; Mimaki accepts names that start with CutContour; Summa cutters use Thru-cut, which cuts through the backing, or Kiss-cut, which cuts only the film). "Cut file (SVG)" makes it.',src:['Siser print and cut sheet','signwarehouse.com','downloadcenter.rolanddg.com','rolanddga.com','mimaki.com']},
 {id:'htp',n:'Heat transfer paper',what:'The design is printed on transfer paper with a normal inkjet (or a white-toner laser), trimmed, then ironed or pressed on. Light paper lets the shirt colour show; dark paper has a white base.',look:'Full colour on a slightly shiny film; on dark paper the trimmed outline shows.',
  mach:[['Inkjet + iron or heat press','Neenah JET-PRO SofStretch (light), Neenah Jet Opaque (dark), Avery dark fabric transfer'],['White-toner laser (2-step papers)','Uninet iColor 550 / 560']],fab:'Light paper: white or light cotton and blends. Dark paper: any colour.',good:'Home crafts, one-offs and samples.',min:'1 piece.',
  col:'Full colour; light paper cannot print white.',det:'Print detail is fine; the trimmed outline limits the shape.',wash:'Wash inside out, cold; no bleach; low dryer.',heat:'JET-PRO SofStretch: 190 °C (375 °F), 30 s, medium-heavy pressure. Others: follow the pack.',mir:'Light paper: yes, print it mirrored ("Mirror print files" in Save picture). Dark paper: no.',cost:['$','$'],
  files:'A high-resolution RGB picture at print size.',src:['Neenah JET-PRO and Jet Opaque sheets','avery.com','heatpressnation.com']},
 {id:'fol',n:'Foil transfer',what:'Glue is laid down in the design shape (cut glue film or screen-printed glue), then a metal foil sheet is pressed on top. The foil sticks only to the glue.',look:'Mirror-bright gold, silver or coloured metal; thin and smooth.',
  mach:[['Vinyl cutter + heat press','Stahls CAD-CUT Adhesive with heat transfer foil'],['Screen press + heat press','For screen-printed foil glue']],fab:'Fabrics that take vinyl or plastisol glue.',good:'Accents and simple bold shapes; short to medium runs.',min:'1 in-house; some shops ask about 6 or more for special prints.',
  col:'One foil colour per area (gold and silver are standard).',det:'The same limits as the glue method used (vinyl or screen print).',wash:'Needs gentle care to keep its shine.',heat:'Stahls: glue 149 °C (300 °F) 3–5 s, hot peel (lift the sheet while hot); then foil 149 °C 8–10 s, firm pressure, cold peel (lift it once cool).',mir:'Cut glue film: yes, like vinyl. Screen-printed glue: no.',cost:['$–$$','$$'],
  files:'Vector, solid shapes, one foil colour per layer.',src:['stahls.com','lawsonsp.com','transferexpress.com']},
 {id:'pat',n:'Patches (sewn or iron-on)',what:'A patch is made separately (embroidered, woven, chenille, PVC, leather or printed), then sewn, ironed or attached with hook-and-loop. It is usually ordered from a patch maker.',look:'A separate raised badge with its own edge.',
  mach:[['Made by a patch maker','Embroidery machines (e.g. Tajima), chenille machines (e.g. Tajima TCMX), woven looms, PVC moulds'],['Put on with','Heat press (iron-on) or sewing machine']],
  fab:'Any sturdy fabric. Iron-on needs a fabric that takes the heat; hook-and-loop suits jackets and bags.',good:'Brand badges, jackets, caps, bags; bulk.',min:'Usually about 10–100 per design.',col:'Embroidered: thread colours. Woven: finer thread, more detail. Printed: full colour. PVC: solid colours.',
  det:'Woven text about 2 mm; embroidered text about 4 mm; chenille letters about 30 mm. Sizes about 25–125 mm (caps 50–75 mm, jacket backs up to about 300 mm).',wash:'Sewn: very durable. Iron-on: can lift over time.',heat:'Iron-on backing: follow the patch maker\'s sheet.',mir:'No.',cost:['$ to put on ($$$$ to make in-house)','$$'],
  files:'Vector art at real size with a colour list, the edge (merrow, a thick wrapped stitch, about 3 mm for simple shapes; heat-cut or laser-cut for detailed shapes) and the backing (sew-on, iron-on, hook-and-loop, peel-and-stick).',src:['montereycompany.com','pawprintfamily.com','ninjapatches.com','patchmarks.com']},
 {id:'gem',n:'Rhinestones and studs (hot-fix)',what:'Stones or metal studs with heat glue on the back are brushed into a cut template, picked up with transfer tape and heat-pressed on. Single stones can be set with a hot-fix wand.',look:'Sparkle (glass or crystal) or metal shine; hard raised dots.',
  mach:[['Template cutter','Vinyl cutter with sticky flock template material (e.g. Graphtec, Roland GS2-24), or a laser cutter'],['Also needed','Heat press or hot-fix wand']],
  fab:'Fabric that takes at least 120 °C and soaks up the glue. Not water-repellent coatings, smooth leather, or very thin or tight weaves.',good:'Glam accents, names, logos; templates can be used again.',min:'1 in-house; transfer makers set their own minimums.',col:'Only the stone colours you can buy.',
  det:'The smallest common stone, SS6, is about 2 mm, so a line is at least one stone wide. SS10 is about 2.7–3.0 mm, SS16 about 3.8–4.0 mm, SS20 about 4.6–4.8 mm. Template holes about 0.2 mm (laser) to 0.5 mm bigger than the stone.',
  wash:'Wait 24 h; wash inside out, gently; coated stones at 30 °C at most.',heat:'Hot-fix glue melts at about 120–170 °C; start at 160 °C for 20 s (Preciosa: 160–170 °C), then let it set for 24 h.',mir:'Usually no; follow the template software.',cost:['$–$$','$$'],
  files:'Stone layout (a circle per stone, with size and colour), vector SVG or EPS to cut the template. "Cut file (SVG)" gives one circle per stone.',src:['preciosa-eshop.com','rhinestonesu.com','edutechwiki.unige.ch','crystal transfer overview (PDF)']},
 {id:'lsr',n:'Laser etching',what:'A CO2 laser burns away the top of the fabric, leaving a darker tone-on-tone mark. Nothing is added.',look:'Subtle tone on tone: darker on fleece, bleached on denim. No added layer.',
  mach:[['CO2 laser','Epilog (stand-alone); laser bridges over embroidery heads for big runs']],fab:'Polyester fleece, performance polyester, denim, leather, suede. Not cotton, or blends with more than about 20% natural fibre. Black and navy show it poorly.',
  good:'Premium, subtle logos on fleece, sportswear and denim.',min:'1 piece.',col:'One tone (a shade of the fabric).',det:'No published minimum; test first.',wash:'Permanent.',heat:'No heat press.',mir:'No.',cost:['$$$','$'],files:'Vector or greyscale art, one colour.',src:['education.sanmar.com','epiloglaser.com']},
 {id:'uvd',n:'UV DTF (not for clothes)',no:true,what:'UV ink is printed and cured on film, making a raised sticker that is rubbed onto hard things without heat.',look:'Glossy, raised decal; hard and plastic-like.',mach:[['UV DTF printer with laminator','']],
  fab:'Not for clothes: it cracks, peels and does not survive washing. Use DTF instead.',good:'Cups, tumblers, phone cases, packaging.',min:'1 piece.',col:'Full colour.',det:'Fine.',wash:'Not washable on fabric.',heat:'No heat; pressed on by hand.',mir:'Not needed.',cost:['$$$','$'],files:'The same as DTF (see-through PNG, 300 DPI).',src:['ninjatransfers.com','stickerapp.com','xtool.com']}];
let pmgRet=null;
function pmgBuild(){const list=$('pmgList'),jump=$('pmgJump');if(list.childElementCount)return;const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
 for(const g of PMG){const a=mk('article','pmgc');a.id='pmg-'+g.id;a.tabIndex=-1;a.setAttribute('aria-labelledby','pmgH-'+g.id);
  const h=mk('h4');h.id='pmgH-'+g.id;h.append(mk('span',null,g.n),mk('span','fit'));
  const dl=mk('dl'),row=(k,v)=>{if(!v)return;dl.append(mk('dt',null,k),mk('dd',null,v))};
  row('Look and feel',g.look);row('Machines',g.mach.map(m=>m[1]?m[0]+': '+m[1]:m[0]).join('. ')+'.');row('Best fabrics',g.fab);row('Good for',g.good);row('Cost',`Machines ${g.cost[0]} · each piece ${g.cost[1]}`);
  const more=mk('details','pmgmore'),sm=mk('summary',null,'More: colours, detail, washing, heat, files'),dl2=mk('dl');more.append(sm,dl2);
  for(const[k,v]of[['Smallest order',g.min],['Colours',g.col],['Smallest details',g.det],['Washing',g.wash],['Heat',g.heat],['Mirror the print',g.mir],['Files to send',g.files],['Finishes here',(PMFX[g.id]||[]).map(f=>f[1]).join(', ')]])if(v){dl2.append(mk('dt',null,k),mk('dd',null,v))}
  const src=mk('p','pmgsrc','Sources: '+g.src.join(' · '));
  const btns=mk('div','row');
  if(g.no){const b=mk('button',null,'Use DTF for the clothes');b.type='button';b.dataset.use='dtf';btns.append(b)}
  else{const b=mk('button',null,'Use for the clothes');b.type='button';b.dataset.use=g.id;const p=mk('button','pmgpart','Use for the selected part');p.type='button';p.dataset.part=g.id;btns.append(b,p)}
  a.append(h,mk('p',null,g.what),dl,more,src,btns);list.append(a);
  const j=mk('button',null,PMSHORT[g.id]||'UV DTF');j.type='button';j.dataset.go=g.id;jump.append(j)}
 list.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.use){const v=b.dataset.use;if(!pmOk(v))return;const s=$('pmSel');s.value=v;s.dispatchEvent(new Event('change'));pmgSync();$('pmgMsg').textContent=`The clothes are now made with ${pmName(v)}.`}
  else if(b.dataset.part){const v=b.dataset.part,L=cur();if(!L||!pmOk(v))return;pmSet(o=>pmSetMethod(o,v));pmgSync();$('pmgMsg').textContent=`The selected part is now made with ${pmName(v)}.`}});
 jump.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=$('pmg-'+b.dataset.go);if(a){pmgShow(a)}})}
function pmgShow(a){const B=$('pmgBody');B.scrollTop+=a.getBoundingClientRect().top-B.getBoundingClientRect().top-10;a.focus({preventScroll:true})}
function pmgSync(){const f=fabOf(S.fabric),L=cur(),pm=L?pmM(L):S.pm;
 for(const g of PMG){const a=$('pmg-'+g.id);if(!a)continue;const fit=a.querySelector('.fit'),v=g.no?0:f?+f.pm[g.id]||0:-1;
  fit.className='fit '+(v===2?'g':v===1?'o':'n');fit.textContent=g.no?'Not for clothes':f?(v===2?'Good on ':v===1?'With care on ':'Not for ')+f.name.toLowerCase():'';
  a.classList.toggle('me',g.id===S.pm);const p=a.querySelector('.pmgpart');if(p)p.hidden=!L;const u=a.querySelector('[data-use]');if(u)u.disabled=u.dataset.use===S.pm}
 $('pmgJump').querySelectorAll('button').forEach(b=>b.classList.toggle('me',b.dataset.go===pm))}
function pmgOpen(id,from){const d=$('pmgDlg');pmgBuild();pmgSync();$('pmgMsg').textContent='';pmgRet=from||document.activeElement;d.hidden=false;
 const a=$('pmg-'+(PMG.some(g=>g.id===id)?id:'dtg'));requestAnimationFrame(()=>{if(a)pmgShow(a);else $('pmgClose').focus();const j=$('pmgJump').querySelector('.me');if(j)j.scrollIntoView({block:'nearest',inline:'center'})})}
function pmgClose(){const d=$('pmgDlg');if(d.hidden)return;d.hidden=true;const r=pmgRet;pmgRet=null;try{(r&&r.isConnected&&r.offsetParent!==null?r:$('pmGuide')).focus()}catch(e){}}
$('pmGuide').addEventListener('click',()=>pmgOpen(S.pm,$('pmGuide')));
$('pmgClose').addEventListener('click',pmgClose);
$('pmgDlg').addEventListener('click',e=>{if(e.target===$('pmgDlg'))pmgClose()});
$('pmgDlg').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();pmgClose();return}
 if(e.key!=='Tab')return;const fs=[...$('pmgDlg').querySelectorAll('button,summary,[tabindex="0"]')].filter(el=>!el.disabled&&!el.hidden&&el.offsetParent!==null);if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1],ae=document.activeElement;if(!fs.includes(ae)&&!$('pmgDlg').contains(ae)){e.preventDefault();a.focus()}else if(e.shiftKey&&ae===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&ae===z){e.preventDefault();a.focus()}});
document.addEventListener('keydown',e=>{const d=$('pmgDlg');if(!d||d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();pmgClose()}else if(e.key==='Tab'){e.preventDefault();$('pmgClose').focus()}},true);
/* press notes for the new methods in the fabric browser (typical values from makers' sheets) */
function pmFabNotes(f,o,c){const{fi,p,pile,str,dark,light,hi,L}=c;
 o.pnc=pile?'Heat crushes the pile, so printed vinyl is a poor match. Use embroidery or a sewn patch.'
  :(fi==='nylon'?'Use Siser ColorPrint Extra (it lists nylon): 320 °F / 160 °C, 10–15 s.':str?'Use a stretchy printable vinyl such as Siser ColorPrint PU: 295 °F / 146 °C, 15–20 s.':'Printable vinyl, e.g. Siser ColorPrint Easy: 300 °F / 149 °C, 15 s.')
  +' Wait 24 h before the first wash.'+(dark?' On dark clothes use an opaque film (e.g. ColorPrint Soft Opaque, 155 °C, 15 s).':'');
 o.htp=pile||fi==='nylon'?'Transfer paper does not hold on this fabric.':'Inkjet transfer paper, e.g. Neenah JET-PRO SofStretch: 375 °F / 190 °C, 30 s, medium-heavy pressure.'
  +(dark?' Your colour is dark: use dark (opaque) paper such as Neenah Jet Opaque, put on face up, not mirrored.':' Light paper is printed mirrored; white parts stay see-through.');
 o.fol=pile?'Heat crushes the pile and the foil cannot lie flat.':'Cut glue film (e.g. Stahls CAD-CUT Adhesive) at 300 °F / 149 °C, 3–5 s, hot peel (lift the sheet while hot); then the foil at 149 °C, 8–10 s, firm pressure, cold peel (once cool).'+((+f.bump||0)>=.6?' The bumpy surface breaks up the shine.':'');
 o.pat='Sew it on for the longest life; iron-on patches can lift after many washes.'+(str?' The fabric stretches: sew the patch on so it does not pull.':'')+(hi&&hi<140?' Thin fabric: keep patches small and light.':'');
 o.gem=f.id==='sherpa'?'Stones sink into the pile and the glue cannot hold.':'Hot-fix glue melts at about 120–170 °C; start at 160 °C / 320 °F for 20 s, then let it set for 24 h.'+(fi==='nylon'||str||(hi&&hi<140)?' Test first: thin, slippery or stretchy fabric can lose stones.':'')+(pile?' On pile, press lightly so the stones do not sink in, and test first.':'');
 o.lsr=f.id==='denim'?'A laser bleaches the denim dye for a washed look.':fi==='nylon'?'Not suitable: nylon melts.':p>=80?'A CO2 laser lightly marks the polyester surface for a darker tone-on-tone look'+(L<.12?'; black and navy show it poorly':'')+'.':'Not for cotton or blends with much natural fibre (more than about 20%).';
 o.aop=fi==='nylon'?'Nylon does not take sublimation ink.':p>=90?'Panels are sublimated before sewing (about 200 °C).'+(light?'':' Only white or very light colours.'):'Needs white polyester panels (at least 40–65% polyester, best 100%).';
 return o}

