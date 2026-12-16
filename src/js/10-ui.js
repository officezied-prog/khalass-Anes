/* ---------- property binding ---------- */
const MAP={wrap:[L=>!!L.wrap,(L,v)=>L.wrap=!!v],scalePct:[L=>Math.round(L.scale*100),(L,v)=>L.scale=v/100],opPct:[L=>Math.round(L.opacity*100),(L,v)=>L.opacity=v/100]};
Object.assign(MAP,{fx:[L=>tfxKind(L),(L,v)=>L.fx=v],fxAmt:[L=>tfxAmt(L),(L,v)=>L.fxAmt=v]});
const getP=(L,p)=>MAP[p]?MAP[p][0](L):L[p];
const setP=(L,p,v)=>MAP[p]?MAP[p][1](L,v):(L[p]=v);
function outFor(el){const o=el.parentElement.querySelector('output');if(o)o.textContent=el.value+(o.dataset.u||'')}
function syncFields(root,L){root.querySelectorAll('[data-p]').forEach(el=>{const v=getP(L,el.dataset.p);if(v===undefined)return;if(el.type==='checkbox')el.checked=!!v;else if(document.activeElement!==el)el.value=v;if(el.type==='range')outFor(el)})}
document.addEventListener('input',e=>{const el=e.target.closest('[data-p]');if(!el)return;const L=cur();if(!L)return;const p=el.dataset.p;const v=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value;setP(L,p,v);if(el.type==='range')outFor(el);if(p==='colorMode'||p==='bg')syncProps();if(p==='text')syncLayers();dirty(L.side);if(p==='wrap')syncTools();commitSoon()});
function syncProps(){const L=cur();$('imgProps').hidden=!(L&&L.kind==='image');$('txtProps').hidden=!(L&&L.kind==='text');fdBtn(L);if(!L)return;
 if(L.kind==='image'){syncFields($('imgProps'),L);$('tintRow').hidden=L.colorMode!=='tint';$('tolRow').hidden=L.bg==='none'}
 else{if(![...$('fontSel').options].some(o=>o.value===L.font)){const o=document.createElement('option');o.value=L.font;o.textContent=L.font;$('fontSel').append(o)}syncFields($('txtProps'),L)}}
/* print sharpness of a picture: its own pixels per inch at the printed size */
function dpiNote(L,s){const im=imgOf(L.asset);if(!im)return'';const nw=im.naturalWidth||im.width,nh=im.naturalHeight||im.height,src=nw*Math.min(1,3200/Math.max(nw,nh)),inch=dims(L).w/s/2.54;if(!(inch>0))return'';const d=Math.round(src/inch);
 return ` · sharpness ${d} DPI `+(d>=200?'(good)':d>=150?'(OK for most prints)':'(low: it may look blurry; use a bigger picture or make it smaller)')}
/* how much of a layer lies outside the clothes (0..1), measured on a small copy */
const offC=cv(256,320);
function offPart(L){const g=G[L.side];if(!g||!L.visible)return 0;const x=offC.getContext('2d'),q=256/W;x.globalCompositeOperation='source-over';x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,256,320);x.setTransform(q,0,0,q,0,0);drawLayers(x,L.side,1,1,L);x.setTransform(1,0,0,1,0,0);
 const d0=x.getImageData(0,0,256,320).data;let a=0;for(let i=3;i<d0.length;i+=4)a+=d0[i];if(!a)return 0;
 x.globalCompositeOperation='destination-out';x.drawImage(g.mask,0,0,256,320);const d1=x.getImageData(0,0,256,320).data;let o=0;for(let i=3;i<d1.length;i+=4)o+=d1[i];x.globalCompositeOperation='source-over';return o/a}
function syncTools(){const L=cur(),on=!!L;if(!on)$('offNote').hidden=true;$('toolsNone').hidden=on;document.querySelectorAll('#tools [data-on]').forEach(e=>e.hidden=!on);if(on){syncFields($('tools'),L);$('swapBtn').textContent=L.side==='front'?'Move to back':'Move to front';$('lockBtn').textContent=L.locked?'Unlock':'Lock';$('lockBtn').setAttribute('aria-pressed',!!L.locked);
  const off=drag?-1:offPart(L),wr=!!L.wrap&&wrapRuns(L,L.side==='front'?'back':'front').length>0;if(off>=0)$('offNote').hidden=off<.01;if(off>=.01)$('offText').textContent=wr?`This wraps around: the part past the side of the clothes continues on the ${L.side==='front'?'back':'front'}. Parts above or below the clothes are not printed.`:`About ${Math.max(1,Math.round(off*100))}% of this is off the clothes. That part stays in your project (shown with red stripes) but is not printed: the printer only prints on the fabric.`;
  $('offNote').querySelectorAll('button').forEach(b=>b.hidden=wr);
  const s=G[L.side]&&G[L.side].s,{w,h}=dims(L),pa=paNow(L.side);$('cmNote').textContent=s?`Printed size about ${(w/s).toFixed(1)} × ${(h/s).toFixed(1)} cm`+(pa&&pa.cw&&(w/s>pa.cw+.5||h/s>pa.ch+.5)?' · bigger than the print area':'')+(L.kind==='image'?dpiNote(L,s):'')+posNote(L,s):'Type the clothes\' measurements (Clothes tab) to see the printed size in cm.'}}
$('resetImg').onclick=()=>{const L=cur();if(!L)return;Object.assign(L,{colorMode:'orig',hue:0,sat:100,bri:100,con:100});syncProps();dirty(L.side);commit()};

/* ---------- side panel ---------- */
function setTab(t){tab=t;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));for(const n of['clothes','ideas','image','text','layers'])$('p-'+n).hidden=n!==t}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
function setSide(s){side=s;const L=cur();if(L&&L.side!==s)selId=null;document.querySelectorAll('#sideSeg button').forEach(b=>b.classList.toggle('on',b.dataset.side===s));syncAll();redrawEd();viewTo(s)}
document.querySelectorAll('#sideSeg button').forEach(b=>b.onclick=()=>setSide(b.dataset.side));
const SW=[['#f4f3ef','White'],['#19191b','Black'],['#8b8d91','Grey'],['#1f2f57','Navy'],['#b3202a','Red'],['#2f5d3a','Forest green'],['#e9c46a','Mustard'],['#f3b5c4','Pink'],['#5aa9e6','Sky blue'],['#6b4f3a','Brown'],['#7b4fa0','Purple'],['#e76f2d','Orange'],['#d9cdb4','Sand'],['#0f7c80','Teal']];
/* choose a kind: a ready-made one (keeps the chosen size), a saved shape, or a saved shape from photos */
function chooseKind(t){
 if(PRE[t]){S.spec=presetSpec(t,S.spec&&S.spec.size);S.type=t;if(S.fabAuto)S.fabric=PRE_FAB[t]||(S.spec.hood?'fleece':'cotton')}
 else{const k=kindOf(t);if(!k)return;S.type=t;if(k.spec)S.spec=normSpec(k.spec);else kC={id:null};if(k.fabric&&fabOf(k.fabric))S.fabric=k.fabric}
 S.mode='shape';gKey=null;rebuild();commit();syncClothes()}
const preIcons={};
function kindIcon(k){if(k.spec)return iconOf(garOf(normSpec(k.spec)));const mi=kindImg(k,'front');if(!mi)return'';const c=cv(108,135),x=c.getContext('2d');x.drawImage(mi,0,0,108,135);x.globalCompositeOperation='source-in';x.fillStyle='#a0a0a8';x.fillRect(0,0,108,135);return c.toDataURL()}
function typeButton(t,name,src){const b=document.createElement('button');b.dataset.type=t;const im=document.createElement('img');im.alt='';if(src)im.src=src;const s=document.createElement('span');s.textContent=name;b.append(im,s);b.onclick=()=>chooseKind(t);return b}
function buildClothesUI(){
 const tw=$('types');tw.replaceChildren();
 for(const t in PRE)tw.append(typeButton(t,PRE[t].name,preIcons[t]||(preIcons[t]=iconOf(garOf(presetSpec(t))))));
 for(const k of kinds){
  const wrap=document.createElement('div');wrap.className='kw';const b=typeButton('k:'+k.id,k.name,kindIcon(k));
  const del=document.createElement('button');del.className='x';del.textContent='✕';del.setAttribute('aria-label','Delete '+k.name);del.title='Delete this kind';
  del.onclick=e=>{e.stopPropagation();if(!del.classList.contains('sure')){del.classList.add('sure');del.textContent='Delete?';setTimeout(()=>{del.classList.remove('sure');del.textContent='✕'},3000);return}
   kinds=kinds.filter(o=>o.id!==k.id);storeKinds();if(S.type==='k:'+k.id){if(k.spec)S.type='custom';else{S.type='tshirt';S.spec=presetSpec('tshirt',S.spec.size)}}kC={id:null};gKey=null;rebuild();buildClothesUI();commit();syncClothes();toast('Deleted "'+k.name+'"')};
  wrap.append(b,del);tw.append(wrap)}
 const sw=$('sw');sw.replaceChildren();for(const[c,n]of SW){const b=document.createElement('button');b.style.background=c;b.dataset.c=c;b.title=n;b.setAttribute('aria-label',n);b.onclick=()=>setColor(c);sw.append(b)}
 const qs=$('qswRow');qs.replaceChildren();for(const[c,n]of SW){const b=document.createElement('button');b.type='button';b.style.background=c;b.dataset.c=c;b.title=n;b.setAttribute('aria-label',n);b.onclick=()=>setColor(c);qs.append(b)}
 $('qswAny').oninput=e=>setColor(e.target.value);
 const ik=$('ideaKind'),iv=ik.value;ik.replaceChildren();const opt=(v,n)=>{const o=document.createElement('option');o.value=v;o.textContent=n;ik.append(o)};
 opt('','The clothes I have now');for(const t in PRE)opt(t,PRE[t].name);for(const k of kinds)opt('k:'+k.id,k.name+' (mine)');ik.value=[...ik.options].some(o=>o.value===iv)?iv:''}
/* the shape maker and the photo questions are built once */
const LETTERS={chest:'A',length:'B',shoulder:'C',sleeve:'D'};
function selectOf(list,attr,key,blank){const s=document.createElement('select');s.dataset[attr]=key;if(blank){const o=document.createElement('option');o.value='';o.textContent='Not sure';s.append(o)}for(const[v,n]of list){const o=document.createElement('option');o.value=String(v);o.textContent=n;s.append(o)}return s}
function fieldOf(label,el,hint){const l=document.createElement('label');l.className='f';const sp=document.createElement('span');sp.textContent=label;l.append(sp);if(hint){const h=document.createElement('small');h.textContent=hint;l.append(h)}l.append(el);return l}
function numIn(attr,key){const i=document.createElement('input');i.type='number';i.min='1';i.max='250';i.step='0.5';i.inputMode='decimal';i.dataset[attr]=key;return i}
function buildForms(){
 const og=$('optGrid');for(const k in OPT)og.append(fieldOf(OPT_LBL[k],selectOf(OPT[k],'o',k)));og.append(fieldOf('Size',selectOf(SIZES.map(s=>[s,s]),'o','size')));
 const mf=$('measF');for(const[k,n,h]of MKEYS)mf.append(fieldOf(LETTERS[k]+' · '+n,numIn('m',k),h));
 const xf=$('mxF');for(const[k,n,h]of MX){const i=numIn('x',k);i.placeholder='auto';xf.append(fieldOf(n+' (cm)',i,h))}
 const ig=$('infoGrid');ig.append(fieldOf('What kind is it?',selectOf([...Object.entries(PRE).map(([t,p])=>[t,p.name]),...KIND_EXTRA],'i','kind',true)));
 for(const k of INFO_KEYS)ig.append(fieldOf(OPT_LBL[k],selectOf(OPT[k],'i',k,true)));
 ig.append(fieldOf('Fabric',selectOf(FABRIC.slice(1),'i','fabric',true),'Cotton suits direct-to-garment printing; polyester suits sublimation on light colours.'));
 const im=$('infoM');for(const[k,n,h]of INFO_M)im.append(fieldOf(n+' (cm)',numIn('im',k),h))}
const optVal=(k,raw)=>k==='size'?raw:typeof OPT[k][0][0]==='number'?(raw===''?'':+raw):raw;
$('optGrid').addEventListener('change',e=>{const el=e.target.closest('[data-o]');if(!el)return;const k=el.dataset.o,v=optVal(k,el.value);
 if(k==='size'?!SIZES.includes(v):!optOk(k,v))return;const sp={...S.spec,m:{...S.spec.m},[k]:v},d=defM(sp);for(const f of MDEP[k]||[])sp.m[f]=d[f]??'';if(k==='size')for(const[f]of MX)sp.m[f]='';
 S.spec=sp;S.type='custom';S.mode='shape';rebuild();commit();syncClothes()});
let measT=0;
$('measF').addEventListener('input',e=>{const el=e.target.closest('[data-m]');if(!el)return;const v=+el.value;if(!(v>0))return;
 S.spec={...S.spec,m:{...S.spec.m,[el.dataset.m]:clamp(v,1,200)}};S.type='custom';clearTimeout(measT);measT=setTimeout(()=>{rebuild();commitSoon();syncClothes()},250)});
let mxT=0;
$('mxF').addEventListener('input',e=>{const el=e.target.closest('[data-x]');if(!el)return;const v=+el.value;if(el.value!==''&&!(v>0))return;
 S.spec={...S.spec,m:{...S.spec.m,[el.dataset.x]:el.value===''?'':clamp(v,1,200)}};S.type='custom';clearTimeout(mxT);mxT=setTimeout(()=>{rebuild();commitSoon();syncClothes()},300)});
$('specSave').onclick=()=>{const name=($('specName').value.trim()||'My shape '+(kinds.length+1)).slice(0,24);
 const k={id:uid(),name,spec:normSpec(S.spec),fabric:S.fabric};kinds.push(k);const stored=storeKinds();S.type='k:'+k.id;buildClothesUI();commit();syncClothes();$('specName').value='';
 toast(stored?`Saved "${name}". It is now under Kind of clothes.`:`"${name}" is ready, but this browser could not keep it. Save the project to keep it.`)};
$('infoGrid').addEventListener('change',e=>{const el=e.target.closest('[data-i]');if(!el)return;const k=el.dataset.i,raw=el.value,inf={...S.info,m:{...S.info.m}};
 if(k==='kind'){inf.kind=raw;if(PRE[raw]){const p=presetSpec(raw);for(const f of INFO_KEYS)if(inf[f]==='')inf[f]=p[f]}}
 else if(k==='fabric')inf.fabric=raw;else inf[k]=optVal(k,raw);
 S.info=normInfo(inf);rebuild();commit();syncClothes()});
let infoT=0;
$('infoM').addEventListener('input',e=>{const el=e.target.closest('[data-im]');if(!el)return;const v=+el.value;S.info={...S.info,m:{...S.info.m,[el.dataset.im]:v>0?Math.min(250,v):''}};
 clearTimeout(infoT);infoT=setTimeout(()=>{rebuild();commitSoon();syncTools();redrawEd()},300)});
/* a clean ready-made shape from the answers about the photo */
$('infoShape').onclick=()=>{const i=S.info,base=PRE[i.kind]?presetSpec(i.kind,S.spec.size):presetSpec('tshirt',S.spec.size),o={...base};
 for(const k of INFO_KEYS)if(i[k]!=='')o[k]=i[k];const d=defM(o),k=(+i.m.chest||d.chest)/52;
 o.m={chest:+i.m.chest||d.chest,length:+i.m.height?Math.max(20,+i.m.height-(o.hood?9*k:o.neck==='mock'?3.6*k:0)):d.length,shoulder:+i.m.shoulder||d.shoulder,sleeve:o.sleeve==='none'?0:(+i.m.sleeve||d.sleeve)};
 S.spec=normSpec(o);S.type='custom';S.mode='shape';rebuild();commit();syncClothes();$('mkBox').open=true;
 toast('Made a ready-made shape from your answers. Change it below, then save it as a new kind.')};
/* Claude looks at the front photo and fills in the answers */
async function photoBlob(){const id=S.photos.front||S.photos.back,img=id&&imgOf(id);if(!img)return null;const c=camSolid(imgToCanvas(img,1100));return new Promise(r=>c.toBlob(r,'image/jpeg',.9))}
$('infoAI').onclick=async()=>{if(!sampleFn)return;const blob=await photoBlob();if(!blob){$('infoMsg').textContent='Add a photo first.';return}
 const b=$('infoAI');b.disabled=true;$('infoMsg').textContent='Claude is looking at the photo…';
 const list=k=>OPT[k].map(e=>JSON.stringify(e[0])).join(' | ');
 const prompt=`The attached photo shows one piece of clothing, probably laid flat. Describe its construction for a clothing design app. Reply with only a JSON object:
{"kind": one of ${[...Object.keys(PRE),...KIND_EXTRA.map(e=>e[0])].map(v=>JSON.stringify(v)).join(' | ')},
 "sleeve": ${list('sleeve')}, "hood": ${list('hood')}, "length": ${list('length')}, "neck": ${list('neck')}, "fit": ${list('fit')},
 "shoulder": ${list('shoulder')}, "band": ${list('band')}, "pocket": ${list('pocket')}, "zip": ${list('zip')},
 "name": "a short name for this kind of clothes, at most 24 characters"}
Use "" for anything you cannot tell from the photo. Do not guess measurements.`;
 try{const r=await sampleFn.json(prompt,{images:[blob]});const inf=normInfo({...S.info,...r,m:S.info.m});for(const k of['kind',...INFO_KEYS])if(r&&(r[k]===''||r[k]==null))inf[k]=S.info[k];
  S.info=inf;if(r&&typeof r.name==='string'&&!$('kindName').value)$('kindName').value=r.name.slice(0,24);rebuild();commit();syncClothes();$('infoMsg').textContent='Filled in. Check the answers and add the measurements.'}
 catch(e){$('infoMsg').textContent=AIERR[e&&e.code]||'Claude could not read the photo. Try again.'}finally{b.disabled=false}};
function setColor(c){if(!/^#[0-9a-f]{6}$/i.test(c))return;S.color=c.toLowerCase();S.colorCode=ccPending;if(!ccPending)$('colMsg').textContent=CCHELP;ccPending='';rebuild();commitSoon();syncClothes()}
$('gColor').addEventListener('input',e=>setColor(e.target.value));

document.querySelectorAll('#modeSeg button').forEach(b=>b.onclick=()=>{S.mode=b.dataset.mode;rebuild();commit();syncClothes()});
for(const[inp,sd]of[['phF','front'],['phB','back']])$(inp).addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=await fileToURL(f,1800);if(!u){toast('That file is not a picture this browser can open.');return}S.photos[sd]=addAsset(u);S.mode='photo';await loadAsset(S.photos[sd]);gKey=null;rebuild();commit();syncClothes();toast('Photo added. If the edges look wrong, move "Background removal". Then answer the questions below.')});
$('gTol').addEventListener('input',e=>{$('gTolO').textContent=e.target.value});
$('gTol').addEventListener('change',e=>{S.tol=+e.target.value;rebuild();commit()});
$('gKeep').addEventListener('change',e=>{S.keep=e.target.checked;rebuild();commit();syncClothes()});
document.querySelectorAll('#lookSeg button').forEach(b=>b.onclick=()=>{S.look=b.dataset.look;rebuild();commit();syncClothes()});
$('kindSave').onclick=()=>{
 if(S.mode!=='photo'||!(S.photos.front||S.photos.back)||!G.front||!G.back){toast('Add a front or back photo first.');return}
 const sil=sd=>{const c=cv(W,H),x=c.getContext('2d');x.drawImage(G[sd].mask,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#000';x.fillRect(0,0,W,H);return c.toDataURL('image/png')};
 const name=($('kindName').value.trim()||'My clothes '+(kinds.length+1)).slice(0,24);
 const k={id:uid(),name,front:sil('front'),back:sil('back'),info:normInfo(S.info)};if(G.front.s)k.s=G.front.s;kinds.push(k);const stored=storeKinds();
 S.type='k:'+k.id;S.mode='shape';kC={id:null};gKey=null;rebuild();buildClothesUI();commit();syncClothes();$('kindName').value='';
 toast(stored?`Saved "${name}". It is now under Kind of clothes.`:`"${name}" is ready, but this browser could not keep it. Save the project to keep it.`)};
$('phClear').onclick=()=>{S.photos={front:null,back:null};S.mode='shape';rebuild();commit();syncClothes()};
/* small drawing of the current shape with the four measurements A-D */
function drawMeasure(){
 const c=$('measC'),x=c.getContext('2d'),t=tplFor(S.spec),g=t.g,P=g.pts;x.clearRect(0,0,c.width,c.height);x.fillStyle='#f1f0ed';x.fillRect(0,0,c.width,c.height);
 const x0=Math.min(...P.map(p=>p[0]))-6,y0=(g.hood?g.hd.top:g.nk==='mock'?g.Y(-3.6*g.k):P[0][1])-6,y1=Math.max(...P.map(p=>p[1]))+6,w=W-2*x0,h=y1-y0;
 const sc=Math.min((c.width-24)/w,(c.height-24)/h),dx=(c.width-w*sc)/2,dy=(c.height-h*sc)/2,M=p=>[dx+(p[0]-x0)*sc,dy+(p[1]-y0)*sc];
 const o=cv(c.width,c.height),ox=o.getContext('2d');ox.drawImage(t.mask,x0,y0,w,h,dx,dy,w*sc,h*sc);ox.globalCompositeOperation='source-in';ox.fillStyle='#b9b8b4';ox.fillRect(0,0,o.width,o.height);x.drawImage(o,0,0);
 x.lineWidth=2;x.strokeStyle=x.fillStyle='#d4201a';x.font='700 13px Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';
 for(const k in LETTERS){const ms=g.ms[k];if(!ms)continue;const a=M(ms[0]),b=M(ms[1]);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();
  for(const p of[a,b]){x.beginPath();x.arc(p[0],p[1],2.6,0,7);x.fill()}
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;x.beginPath();x.arc(mx,my,9,0,7);x.fillStyle='#fff';x.fill();x.stroke();x.fillStyle='#d4201a';x.fillText(LETTERS[k],mx,my+.5)}}
function syncClothes(){
 document.querySelectorAll('#modeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.mode===S.mode));
 $('shapeBox').hidden=S.mode!=='shape';$('photoBox').hidden=S.mode!=='photo';
 document.querySelectorAll('#types button').forEach(b=>b.classList.toggle('on',b.dataset.type===S.type));
 document.querySelectorAll('#sw button,#qswRow button').forEach(b=>b.classList.toggle('on',b.dataset.c===S.color));$('qswAny').value=S.color;
 $('gColor').value=S.color;if(document.activeElement!==$('gHex'))$('gHex').value=String(S.colorCode||'').slice(0,40)||S.color.toUpperCase();
 $('gTol').value=S.tol;$('gTolO').textContent=S.tol;$('gKeep').checked=S.keep;
 document.querySelectorAll('#lookSeg button').forEach(b=>b.classList.toggle('on',b.dataset.look===S.look));
 $('keepRow').hidden=S.look!=='photo';
 $('lookNote').textContent=S.look==='photo'?'Uses the real folds and seams from the photo.':'Uses only the outline of the photo, with a smooth new colour.';
 for(const[im,sd]of[['phFi','front'],['phBi','back']]){const id=S.photos[sd];$(im).hidden=!id;if(id)$(im).src=assets[id]}
 const photoKind=!!(kindOf(S.type)&&!kindOf(S.type).spec);$('mkBox').hidden=photoKind;
 document.querySelectorAll('#optGrid [data-o]').forEach(el=>{el.value=String(S.spec[el.dataset.o])});
 document.querySelectorAll('#mxF [data-x]').forEach(el=>{if(document.activeElement!==el)el.value=S.spec.m[el.dataset.x]??''});
 document.querySelectorAll('#measF [data-m]').forEach(el=>{if(document.activeElement!==el)el.value=S.spec.m[el.dataset.m];el.closest('label').hidden=el.dataset.m==='sleeve'&&S.spec.sleeve==='none'});
 if(!photoKind){const g=tplFor(S.spec).g;$('measNote').textContent=`Shown at real size: ${g.C} cm chest × ${g.L} cm long. Front print area about ${Math.round(g.pa.front.cw)} × ${Math.round(g.pa.front.ch)} cm.`;drawMeasure()}
 document.querySelectorAll('#infoGrid [data-i]').forEach(el=>{el.value=String(S.info[el.dataset.i])});
 document.querySelectorAll('#infoM [data-im]').forEach(el=>{if(document.activeElement!==el)el.value=S.info.m[el.dataset.im]});
 $('infoAI').hidden=!sampleFn;syncFabric();clearTimeout(syncClothes.pt);syncClothes.pt=setTimeout(patPreview,120)}
$('mkBox').addEventListener('toggle',patPreview);
buildForms();

/* ---------- fabric, print method, scan and QR tag ---------- */
const PRE_FAB={polo:'pique',rugby:'heavy',jersey:'mesh',hoodie:'fleece',zip:'fleece',qzip:'fleece',sweat:'fleece',sshood:'terry',crophood:'terry',mock:'interlock',oversized:'heavy',muscle:'cotton',tank:'cotton'};
(function(){const s=$('fabSel');for(const[g,n]of FGROUPS){const og=document.createElement('optgroup');og.label=n;for(const f of FABRICS.filter(f=>f.grp===g)){const o=document.createElement('option');o.value=f.id;o.textContent=`${f.name} · ${f.gsm} g/m²`;og.append(o)}s.append(og)}
 const m=$('pmSel');for(const[v,n]of PM){const o=document.createElement('option');o.value=v;o.textContent=n;m.append(o)}})();
$('fabSel').addEventListener('change',e=>{if(!fabOf(e.target.value))return;S.fabric=e.target.value;S.fabAuto=false;dirty('front');dirty('back');apply3DFabric();commit();syncClothes()});
$('pmSel').addEventListener('change',e=>{S.pm=e.target.value;commit();syncClothes()});
function syncFabric(){const f=fabOf(S.fabric)||fabOf('cotton');$('fabSel').value=f.id;$('pmSel').value=S.pm;
 const st=['no stretch','a little stretch','stretchy','very stretchy'][f.stretch],dr=f.drape>=1.5?'flowing drape':f.drape<=.4?'stiff, holds its shape':'medium drape',card=$('fabCard');card.replaceChildren();
 const p1=document.createElement('div'),b=document.createElement('b');b.textContent=f.comp;p1.append(b,` · ${f.gsm} g/m² · ${st} · ${dr}`);const p2=document.createElement('div');p2.textContent=f.note;
 const ch=document.createElement('div');ch.className='chips';for(const[k,n]of PM){const sp=document.createElement('span');sp.className=['n','o','g'][f.pm[k]];sp.textContent=n.replace(/ \(.*\)/,'');sp.title=['Not suitable','Possible with care','Good'][f.pm[k]];ch.append(sp)}
 card.append(p1,p2,ch);fab2CardMore(card,f);const a=printAdvice();$('pmNote').hidden=!a;$('pmNote').textContent=a}
function applyLabel(r,msg){if(!r||typeof r!=='object'){msg.textContent='Claude could not read the label.';return}
 const base=PRE[r.kind]?r.kind:(S.type in PRE?S.type:'tshirt'),o={...presetSpec(base,SIZES.includes(r.size)?r.size:S.spec.size)};
 for(const k of['sleeve','hood'])if(optOk(k,r[k]))o[k]=r[k];const mm=r.measurements_cm||{},d=defM(o);o.m={...d};let nm=0;for(const k in d){const v=+mm[k];if(mm[k]!=null&&isFinite(v)&&v>0){o.m[k]=Math.min(200,v);nm++}}
 S.spec=normSpec(o);S.type=nm||r.kind?'custom':S.type;S.mode='shape';if(fabOf(r.fabric)){S.fabric=r.fabric;S.fabAuto=false}gKey=null;rebuild();commit();syncClothes();
 const fib=Array.isArray(r.fibres)?r.fibres.filter(x=>x&&x.fibre).map(x=>(x.percent?x.percent+'% ':'')+String(x.fibre)).join(', '):'';
 msg.textContent=['Read from the label:',PRE[r.kind]?PRE[r.kind].name:'',SIZES.includes(r.size)?'size '+r.size:'',fib,fabOf(r.fabric)?'→ '+fabOf(r.fabric).name:'',nm?nm+' measurements':'',typeof r.care==='string'&&r.care?'Care: '+r.care.slice(0,120):''].filter(Boolean).join(' · ')+'. Check the shape below and fix anything wrong.'}
$('scanIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const msg=$('scanMsg');msg.textContent='Reading the photo…';
 const url=await fileToURL(f,2000),img=url&&await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=url});if(!img){msg.textContent='That file is not a picture this browser can open.';return}
 let codes=await decodeCodes(img);if(!codes.length){msg.textContent='Looking for barcodes…';codes=await decodeMore(img)}$('linkCode').hidden=true;lastCode=null;
 /* catalog: QR tags, GS1 web links, checked EAN/UPC numbers and linked codes (catRoute) */
 const cr=catRoute(codes);if(cr.done){msg.textContent=cr.msg;return}const found=cr.msg;
 if(!sampleFn){msg.textContent=(found||'No code found in the photo. ')+'Use a Khalass QR tag, or open this page on claude.ai so Claude can read the label.';return}
 msg.textContent=found+'Claude is reading the label…';
 try{const blob=await new Promise(r=>imgToCanvas(img,1400).toBlob(r,'image/jpeg',.9));applyLabel(await readLabel(blob),msg)}catch(err){msg.textContent=AIERR[err&&err.code]||'Claude could not read the label. Try a closer, sharper photo.'}});
$('tagBtn').onclick=async()=>{const name=($('specName').value.trim()||kindLabel(S.type)).slice(0,24);
 try{await fontsReady([],true);const c=await makeTag(name);saveBlob('qr-tag-'+(name.replace(/[^\w-]+/g,'-').replace(/^-|-$/g,'')||'garment')+'.png',await pngWithDpi(await blobOf(c),300))}catch(e){toast('Could not make the QR tag. Check the internet connection and try again.')}};
function syncLayers(){
 $('layHead').textContent=side==='front'?'Front':'Back';
 const list=$('layerList');list.replaceChildren();
 const ls=S.layers.filter(l=>l.side===side).reverse();
 if(!ls.length){const p=document.createElement('p');p.className='note';p.textContent='Nothing on this side yet. Add a picture or text.';list.append(p)}
 for(const L of ls){const r=document.createElement('div');r.className='lay'+(L.id===selId?' on':'');r.onclick=()=>select(L.id);
  const th=document.createElement('div');th.className='th';if(L.kind==='image'){const im=document.createElement('img');im.src=assets[L.asset]||'';im.alt='';th.append(im)}else{th.textContent='T';th.style.color=L.color;th.style.background=S.color}
  const nm=document.createElement('span');nm.className='nm';nm.textContent=L.kind==='text'?(L.text||'Text').replace(/\n/g,' '):'Picture';if(!L.visible)nm.style.opacity=.45;
  const mk=(t,lab,f)=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-label',lab);b.title=lab;b.onclick=e=>{e.stopPropagation();f()};return b};
  r.append(th,nm,mk(L.visible?'◉':'○',L.visible?'Hide':'Show',()=>{L.visible=!L.visible;dirty(L.side);commit();syncLayers()}),mk(L.locked?'🔒':'🔓',L.locked?'Unlock':'Lock',()=>{selId=L.id;act('lock')}),mk('↑','Forward',()=>{selId=L.id;act('up')}),mk('↓','Backward',()=>{selId=L.id;act('down')}),mk('✕','Delete',()=>{selId=L.id;act('del')}));
  list.append(r)}}
function syncAll(){syncClothes();syncProps();syncTools();syncLayers();updUndo()}
$('addText').onclick=()=>{addText('YOUR TEXT');setTimeout(()=>{const t=$('txtBox');t.focus();t.select()},50)};
const SAMPLES={en:['STREET KING',{font:'Bungee',size:80}],ja:['東京',{font:'Dela Gothic One',size:150,vertical:true}],zh:['龙之力',{font:'Ma Shan Zheng',size:140}],ar:['الحرية',{font:'Reem Kufi',size:140,bold:true}]};
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const[t,o]=SAMPLES[b.dataset.s];addText(t,o)});
$('imgFile').addEventListener('change',async e=>{for(const f of [...e.target.files])await addImageFile(f);e.target.value=''});
$('fontFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const url=await readFile(f);const name=f.name.replace(/\.[^.]+$/,'').replace(/[^\w\- ]/g,'').slice(0,40)||'My font';await registerFont(name,url);const L=cur();if(L&&L.kind==='text'){L.font=name;dirty(L.side);commit()}syncProps();toast('Font added: '+name)}catch(err){toast('That font file could not be used.')}});
function dataToBuf(url){const b=atob(url.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer}
async function registerFont(name,url){if(customFonts.some(c=>c.name===name))return;const ff=new FontFace(name,dataToBuf(url));await ff.load();document.fonts.add(ff);customFonts.push({name,data:url});fillFontSel();fv++;invalidateText()}

/* ---------- keyboard & paste ---------- */
document.addEventListener('keydown',e=>{
 const t=e.target;if(t.closest&&t.closest('input,textarea,select,[contenteditable]'))return;
 const L=cur(),mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(mod&&k==='z'){e.preventDefault();e.shiftKey?$('redo').click():$('undo').click();return}
 if(mod&&k==='y'){e.preventDefault();$('redo').click();return}
 if(mod&&k==='y'){e.preventDefault();$('redo').click();return}
 if(!L)return;
 if(mod&&k==='d'){e.preventDefault();act('dup');return}
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();act('del');return}
 if(k==='l'&&!mod){e.preventDefault();act('lock');return}
 const pc=G[L.side]&&G[L.side].s||8,st=e.shiftKey?pc:pc/10,mv={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];
 if(mv){e.preventDefault();if(L.locked)return toast('This layer is locked. Press L to unlock.');L.x+=mv[0];L.y+=mv[1];dirty(L.side);commitSoon();syncTools();return}
 if(e.key==='Escape')select(null)});
document.addEventListener('paste',e=>{const t=e.target;if(t.closest&&t.closest('input,textarea'))return;const f=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));if(!f)return;e.preventDefault();if(tab==='ideas')setRef(f);else addImageFile(f)});

/* ---------- ideas ---------- */
const SEARCH=[['Google Images','https://www.google.com/search?tbm=isch&q='],['Pinterest','https://www.pinterest.com/search/pins/?q='],['Behance','https://www.behance.net/search/projects?search='],['Dribbble','https://dribbble.com/search/']];
function showLinks(q){const box=$('srchLinks');box.replaceChildren();for(const[n,u]of SEARCH){const a=document.createElement('a');a.href=u+encodeURIComponent(q)+(n==='Google Images'&&$('webFree').checked?'&tbs=sur:cl':'');a.target='_blank';a.rel='noopener';a.textContent='Open '+n;box.append(a)}}
$('q').addEventListener('input',e=>showLinks(e.target.value.trim()||'t-shirt design'));
$('srch').addEventListener('submit',e=>{e.preventDefault();showLinks($('q').value.trim()||'t-shirt design');const a=$('srchLinks').firstChild;if(a)a.click()});
showLinks('t-shirt design');
let refBlob=null,refCanvas=null,aiResult=null,aiCtl=null,sampleFn=null;
async function setRef(f){
 const url=await fileToURL(f,1600);if(!url){toast('That file is not a picture this browser can open.');return}
 const img=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=url});if(!img)return;
 refCanvas=imgToCanvas(img,1200);refBlob=await new Promise(r=>refCanvas.toBlob(r,'image/png'));
 $('refImg').src=url;$('refImg').hidden=false;$('refTxt').textContent='Choose another picture';$('refBox').hidden=false;aiResult=null;$('aiOut').hidden=true;$('aiMsg').textContent='';
 buildVariants();setTab('ideas')}
$('refFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)setRef(f)});
const rd=$('refDrop');rd.addEventListener('dragover',e=>{e.preventDefault();rd.classList.add('over')});rd.addEventListener('dragleave',()=>rd.classList.remove('over'));rd.addEventListener('drop',e=>{e.preventDefault();rd.classList.remove('over');const f=[...e.dataTransfer.files].find(f=>f.type.startsWith('image/'));if(f)setRef(f);else webFromDrop(e.dataTransfer)});
/* ---- pictures from the internet: dragged links, the Paste button, the paste box, who owns it ---- */
function webMsg(m){$('webMsg').textContent=m||''}
const WEB_HELP='The site did not let the picture be taken this way. Right-click it (on a phone: press and hold), choose "Copy image", then press "Paste picture". Or save it and use "Choose a picture".';
async function webPic(u){
 u=String(u||'').trim();if(!/^(https:\/\/|data:image\/)/i.test(u)||u.length>8e7){webMsg(WEB_HELP);return false}
 webMsg('Getting the picture…');
 try{const r=await fetch(u,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});const b=await r.blob();
  if(!r.ok||!b.type.startsWith('image/')||b.size>6e7)throw 0;
  await setRef(new File([b],'picture.'+(b.type.split('/')[1]||'png').replace(/[^a-z0-9]/gi,'').slice(0,5),{type:b.type}));webMsg('');return true}
 catch(e){webMsg(WEB_HELP);return false}}
function webFromDrop(dt){if(!dt)return false;
 let u=(dt.getData('text/uri-list')||'').split(/\r?\n/).find(l=>l&&!l.startsWith('#'));
 const h=dt.getData('text/html');if(h){const d=new DOMParser().parseFromString(h,'text/html'),im=d.querySelector('img[src]');if(im)u=im.getAttribute('src')}
 if(!u)u=(dt.getData('text/plain')||'').trim();
 if(!u){webMsg(WEB_HELP);return false}webPic(u);return true}
$('webFree').addEventListener('change',()=>showLinks($('q').value.trim()||'t-shirt design'));
$('refPaste').onclick=async()=>{webMsg('');
 try{if(!navigator.clipboard||!navigator.clipboard.read)throw 0;const items=await navigator.clipboard.read();
  for(const it of items){const ty=it.types.find(t=>t.startsWith('image/'));if(ty){const b=await it.getType(ty);await setRef(new File([b],'pasted.'+ty.split('/')[1],{type:ty}));return}}
  for(const it of items)if(it.types.includes('text/plain')){const t=await(await it.getType('text/plain')).text();if(/^(https:|data:image)/i.test(t.trim())){webPic(t);return}}
  webMsg('There is no picture copied yet. Copy a picture first ("Copy image"), then press Paste picture.')}
 catch(e){webMsg('This browser did not let the app read the copied picture. Press Ctrl+V now, or on a phone press and hold the paste box and choose Paste.');$('refPasteBox').focus()}};
const pb=$('refPasteBox');
pb.addEventListener('paste',e=>{e.preventDefault();e.stopPropagation();const f=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));if(f){setRef(f);webMsg('');return}
 const h=e.clipboardData?.getData('text/html')||'',m=h&&new DOMParser().parseFromString(h,'text/html').querySelector('img[src]');const t=m?m.getAttribute('src'):(e.clipboardData?.getData('text/plain')||'');
 if(t)webPic(t);else webMsg('There is no picture copied yet. Copy a picture first ("Copy image").')});
pb.addEventListener('input',()=>{pb.textContent=''});pb.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)&&e.key.length===1)e.preventDefault()});
$('webMine').onclick=()=>{const a=$('aiBox');(a&&!a.hidden?a:$('vars')).scrollIntoView({behavior:'smooth',block:'start'});if(a&&!a.hidden)setTimeout(()=>$('aiWant').focus(),400)};
$('webFreeOk').onclick=()=>{$('vars').scrollIntoView({behavior:'smooth',block:'center'});toast('Pick a version below to put it on the clothes.')};
function pixelMap(c,fn){const o=cv(c.width,c.height),x=o.getContext('2d');x.drawImage(c,0,0);const d=x.getImageData(0,0,o.width,o.height);fn(d.data);x.putImageData(d,0,0);return o}
function filtered(c,f,flip){const o=cv(c.width,c.height),x=o.getContext('2d');x.filter=f;if(flip){x.translate(o.width,0);x.scale(-1,1)}x.drawImage(c,0,0);return o}
function buildVariants(){
 const box=$('vars');box.replaceChildren();if(!refCanvas)return;
 const cut=removeBg(refCanvas,'edges',28),ink=contrast(),ir=parseInt(ink.slice(1,3),16),ig=parseInt(ink.slice(3,5),16),ib=parseInt(ink.slice(5,7),16);
 const V=[['As it is',refCanvas],['Background removed',cut],['New colours',filtered(cut,'hue-rotate(150deg) saturate(140%)')],
  ['Pop art',pixelMap(filtered(cut,'saturate(190%) contrast(125%)'),p=>{for(let i=0;i<p.length;i+=4){p[i]=Math.round(p[i]/85)*85;p[i+1]=Math.round(p[i+1]/85)*85;p[i+2]=Math.round(p[i+2]/85)*85}})],
  ['One-colour stencil',pixelMap(cut,p=>{for(let i=0;i<p.length;i+=4){const l=.299*p[i]+.587*p[i+1]+.114*p[i+2],on=p[i+3]>60&&l<150;p[i]=ir;p[i+1]=ig;p[i+2]=ib;p[i+3]=on?255:0}})],
  ['Mirrored',filtered(cut,'none',true)]];
 for(const[n,c]of V){const b=document.createElement('button'),im=document.createElement('img'),s=document.createElement('span');const u=c.toDataURL('image/png');im.src=u;im.alt='';s.textContent=n;b.append(im,s);b.onclick=()=>{ideaTarget();addImageURL(u,{y:ideaY()})};box.append(b)}}
/* "Put it on": switch to the chosen clothes and side before adding the picture */
function ideaTarget(){const v=$('ideaKind').value,sd=$('ideaSide').value;if(v&&v!==S.type)chooseKind(v);if(sd&&sd!==side)setSide(sd)}
function ideaY(){const pa=paNow(side);return pa?pa.y+pa.h*.42:500}
function ideaGarment(){const v=$('ideaKind').value,t=v||S.type;if(!v&&S.mode==='photo'&&(S.photos.front||S.photos.back))return'piece of clothing from the designer\'s photo'+(S.info.kind?' ('+kindLabel(S.info.kind)+')':'');const k=kindOf(t);
 return kindLabel(t)+(PRE[t]?' ('+describe(presetSpec(t,S.spec.size))+')':k&&k.spec?' ('+describe(normSpec(k.spec))+')':t==='custom'?' ('+describe(S.spec)+')':'')}
function aiPrompt(){
 const want=$('aiWant').value.trim();
 return `You are a professional T-shirt graphic designer. The attached image is a reference picture the designer found online.
Create a NEW, ORIGINAL print design inspired by it: keep a similar subject, mood, composition and style, and apply these changes: ${want||'make your own tasteful changes so it is clearly a fresh design'}.
Do not copy logos, brand names, trademarks or recognisable characters from the reference; reinterpret them in your own way.
The garment is a ${ideaGarment()} in colour ${S.color}. Design for screen printing: bold clean shapes, at most 6 flat colours, a strong silhouette that reads from a distance, and colours that contrast with the garment.
Reply with only a JSON object, no other text:
{"title": "short design name",
 "svg": "a complete standalone SVG, xmlns=\\"http://www.w3.org/2000/svg\\", viewBox=\\"0 0 600 600\\", transparent background, using only path, circle, ellipse, rect, polygon, polyline, line, g, defs, linearGradient, radialGradient, stop and clipPath; no text elements, no images, no scripts, no external links; under 14000 characters",
 "texts": [up to 3 items {"text": "words in any language the request asks for", "font": one of ${JSON.stringify(aiFonts())}, "color": "#rrggbb", "size": 40 to 160, "place": "above" or "below", "arc": -120 to 120}],
 "garmentColor": "#rrggbb suggestion",
 "changes": "one sentence telling the designer what is different from the reference"}`}
function cleanSVG(s){
 const doc=new DOMParser().parseFromString(String(s),'image/svg+xml'),svg=doc.documentElement;
 if(!svg||svg.nodeName.toLowerCase()!=='svg'||doc.getElementsByTagName('parsererror').length)throw new Error('bad svg');
 svg.querySelectorAll('script,foreignObject,image,use,a,iframe,style,text').forEach(n=>n.remove());
 for(const el of[svg,...svg.querySelectorAll('*')])for(const a of[...el.attributes]){const n=a.name.toLowerCase();if(n.startsWith('on')||((n==='href'||n==='xlink:href')&&!a.value.startsWith('#'))||/url\((?!\s*['"]?#)/i.test(a.value))el.removeAttribute(a.name)}
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg');if(!svg.getAttribute('viewBox')){const w=parseFloat(svg.getAttribute('width'))||600,h=parseFloat(svg.getAttribute('height'))||600;svg.setAttribute('viewBox',`0 0 ${w} ${h}`)}
 return new XMLSerializer().serializeToString(svg)}
function rasterSVG(src,size){return new Promise((res,rej)=>{const doc=new DOMParser().parseFromString(src,'image/svg+xml'),svg=doc.documentElement;svg.setAttribute('width',size);svg.setAttribute('height',size);const s=new XMLSerializer().serializeToString(svg);const i=new Image();i.onload=()=>{const c=cv(size,size);c.getContext('2d').drawImage(i,0,0,size,size);try{res(c.toDataURL('image/png'))}catch(e){rej(e)}};i.onerror=rej;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)})}
const AIERR={not_granted:'Claude was not allowed for this page.',sampling_disabled:'Claude is not available for this account.',rate_limited:'Too many requests just now. Wait a little and try again.',session_expired:'Please sign in to Claude again.',image_rejected:'Claude could not read this picture. Try a JPG or PNG.',refused:'Claude would not make this one. Try different words.',invalid_json:'The answer came back in the wrong shape. Try again.',images_unavailable:'Sending pictures to Claude is not available here.'};
async function runAI(again){
 if(!sampleFn||!refBlob)return;
 aiCtl=new AbortController();$('aiGo').disabled=true;$('aiAgain').disabled=true;$('aiStop').hidden=false;$('aiMsg').textContent='Claude is looking at the picture and drawing. This can take up to a minute…';
 try{
  const opts={images:[refBlob],signal:aiCtl.signal};if(again)opts.cache=false;
  const r=await sampleFn.json(aiPrompt(),opts);
  if(!r||typeof r.svg!=='string')throw{code:'invalid_json'};
  const png=await rasterSVG(cleanSVG(r.svg),1200);
  aiResult={png,texts:Array.isArray(r.texts)?r.texts.slice(0,3):[],color:/^#[0-9a-f]{6}$/i.test(r.garmentColor||'')?r.garmentColor.toLowerCase():null};
  $('aiImg').src=png;$('aiOut').style.setProperty('--aibg',aiResult.color||S.color);
  const parts=[r.title?String(r.title):'New design'];if(r.changes)parts.push(String(r.changes));if(aiResult.texts.length)parts.push('Text: '+aiResult.texts.map(t=>String(t.text||'')).join(' · '));
  $('aiInfo').textContent=parts.join(' — ');$('aiOut').hidden=false;$('aiMsg').textContent='';
 }catch(e){
  if(e&&e.code==='cancelled')$('aiMsg').textContent='Stopped.';
  else $('aiMsg').textContent=AIERR[e&&e.code]||'Something went wrong. Try again.';
  if(e&&['not_granted','sampling_disabled','images_unavailable'].includes(e.code))$('aiGo').hidden=true;
 }finally{$('aiGo').disabled=false;$('aiAgain').disabled=false;$('aiStop').hidden=true}}
$('aiGo').onclick=()=>runAI(false);
$('aiAgain').onclick=()=>runAI(true);
$('aiStop').onclick=()=>aiCtl&&aiCtl.abort();
$('aiAdd').onclick=async()=>{
 if(!aiResult)return;
 ideaTarget();const before=snap();
 if($('aiColor').checked&&aiResult.color&&S.mode==='shape'&&aiResult.color!==S.color){S.color=aiResult.color;S.colorCode='';rebuild()}
 if($('aiReplace').checked){S.layers=S.layers.filter(l=>l.side!==side);selId=null;dirty('front');dirty('back')}
 const y0=ideaY(),L=await addImageURL(aiResult.png,{y:y0});if(!L){restore(before);return}const{h}=dims(L);
 for(const t of aiResult.texts){const font=FONT_NAMES.includes(t.font)?t.font:'Anton',size=clamp(+t.size||80,30,180),below=t.place==='below';
  addText(String(t.text||'').slice(0,120),{font,size,color:/^#[0-9a-f]{6}$/i.test(t.color||'')?t.color:contrast(),arc:clamp(+t.arc||0,-180,180),y:below?y0+h/2+size*.7:y0-h/2-size*.7})}
 setTab('layers');syncAll();toast('Design added. Drag it to move it, use the corner square to resize.')};
function aiAvailable(on){$('aiBox').hidden=!on;$('aiOff').hidden=on}
async function initSample(){
 aiAvailable(false);
 if(!(window.claude&&claude.use))return;
 try{const s=await claude.use('sample');if(!s)return;const lim=await s.limits().catch(()=>null);if(!lim||!lim.images)return;sampleFn=s;aiAvailable(true);syncClothes()}catch(e){}}

