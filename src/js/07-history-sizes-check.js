/* ---------- history module: autosave, the last 10 versions, and before/after compare ---------- */
/* Versions are kept in localStorage: an index under HV.k, one record per version (the snap() state, a small front
   thumbnail and front/back pictures for Compare), and each picture or uploaded font only once, under its own key.
   All of it is best effort: when the storage is full the oldest versions go first, and nothing here throws. */
/* budget: at most this many characters for History, so the rest of the app (saved kinds, colour codes, scan codes)
   still has room; big: a single picture or font larger than this is not kept; free: room always left for the app */
const HV={k:'teestudio.hist',max:10,gap:20000,tw:160,pw:300,budget:12e5,big:6e5,free:3e5};
let hvBase=null,hvT=0,hvSwept=false,hvView=null,hvSide='front',hvBusy=false;const hvSaid=new Set(),hvFH=new WeakMap();
const hvVK=id=>HV.k+'.v.'+id,hvAK=id=>HV.k+'.a.'+id,hvFK=id=>HV.k+'.f.'+id;
const hvOkId=v=>typeof v==='string'&&/^[\w.:-]{1,64}$/.test(v);
const hvOkImg=u=>typeof u==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
const hvQuota=e=>!!e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014);
const hvCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function hvHash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)+'-'+s.length.toString(36)}
/* the index, checked field by field (another page on this site could have written anything there) */
function hvIdx(){let o=null;try{o=JSON.parse(localStorage.getItem(HV.k)||'null')}catch(e){}
 const ids=a=>Array.isArray(a)?a.filter(hvOkId):[],num=v=>Number.isFinite(v)?Math.max(0,Math.round(v)):0,nums=(a,n)=>Array.from({length:n},(_,i)=>Array.isArray(a)?num(a[i]):0);
 return{v:(o&&Array.isArray(o.v)?o.v:[]).filter(e=>e&&typeof e==='object'&&hvOkId(e.id)&&Number.isFinite(e.t)&&e.t>0&&e.t<1e14).map(e=>{const a=ids(e.a),f=ids(e.f);
  return{id:e.id,t:e.t,h:typeof e.h==='string'?e.h:'',n:num(e.n),k:typeof e.k==='string'?e.k.slice(0,80):'',m:e.m===true,x:num(e.x),r:num(e.r),a,z:nums(e.z,a.length),f,fz:nums(e.fz,f.length)}})}}
const hvSetIdx=idx=>localStorage.setItem(HV.k,JSON.stringify({v:idx.v}));
function hvRec(id){try{const r=JSON.parse(localStorage.getItem(hvVK(id))||'null');return r&&typeof r==='object'&&typeof r.state==='string'?r:null}catch(e){return null}}
/* characters used by these versions: records plus every stored picture and font counted once */
function hvUse(list){const m=new Map();let t=0;for(const e of list){t+=e.r;e.a.forEach((id,i)=>m.set('a'+id,e.z[i]||0));e.f.forEach((k,i)=>m.set('f'+k,e.fz[i]||0))}for(const v of m.values())t+=v;return t}
/* remove the pictures and fonts of a dropped version that no other version (or `keep`) still uses */
function hvGC(idx,keep,gone){const ra=new Set(keep?keep.a:[]),rf=new Set(keep?keep.f:[]);for(const e of idx.v){e.a.forEach(x=>ra.add(x));e.f.forEach(x=>rf.add(x))}
 for(const a of gone.a)if(!ra.has(a))try{localStorage.removeItem(hvAK(a))}catch(e){}
 for(const f of gone.f)if(!rf.has(f))try{localStorage.removeItem(hvFK(f))}catch(e){}}
function hvDrop(idx,keep){const e=idx.v.shift();if(!e)return false;try{localStorage.removeItem(hvVK(e.id))}catch(_){}hvGC(idx,keep,e);try{hvSetIdx(idx)}catch(_){}return true}
/* store one value; when the storage is full, drop the oldest versions (keeping at least keepN) and try again */
function hvPut(idx,k,val,keepN,keep){for(;;){try{localStorage.setItem(k,val);return true}catch(e){if(!hvQuota(e)||idx.v.length<=keepN||!hvDrop(idx,keep))return false}}}
/* once per visit: remove leftovers that no version points to (for example after the page closed in the middle of a save) */
function hvSweep(idx){hvSwept=true;try{const p=HV.k+'.',rv=new Set(idx.v.map(e=>e.id)),ra=new Set(),rf=new Set(),bad=[];for(const e of idx.v){e.a.forEach(x=>ra.add(x));e.f.forEach(x=>rf.add(x))}
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(p))continue;const t=k.slice(p.length,p.length+2),id=k.slice(p.length+2);if(t==='v.'?!rv.has(id):t==='a.'?!ra.has(id):t==='f.'?!rf.has(id):false)bad.push(k)}
 for(const k of bad)localStorage.removeItem(k)}catch(e){}}
/* the composed clothes of one side, drawn small on a plain background */
function hvDraw(c,sd){const x=c.getContext('2d');x.fillStyle='#e4e3df';x.fillRect(0,0,c.width,c.height);
 if(dirtySet.has(sd)&&G[sd]){compose(sd);dirtySet.delete(sd)}
 let s=comp[sd];while(s.width>c.width*2.5){const t=cv(s.width/2,s.height/2);t.getContext('2d').drawImage(s,0,0,t.width,t.height);s=t}
 x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(s,0,0,c.width,c.height)}
function hvShot(sd,w,q){try{const c=cv(w,w*H/W);hvDraw(c,sd);const u=c.toDataURL('image/jpeg',q);return hvOkImg(u)?u:''}catch(e){return''}}
function hvRefs(st){const p=st.photos&&typeof st.photos==='object'?st.photos:{};return[...new Set([p.front,p.back,...(Array.isArray(st.layers)?st.layers:[]).map(l=>l&&l.asset)].filter(hvOkId))]}
function hvKind(){try{return S.mode==='photo'&&(S.photos.front||S.photos.back)?'From your photos':String(kindLabel(S.type)).slice(0,60)}catch(e){return''}}
/* save the design as a version. Returns {r:'ok'|'same'|'full'|'off', x: pictures or fonts that could not be kept} */
function hvSave(manual){
 try{localStorage.getItem(HV.k)}catch(e){return{r:'off',x:0}}
 const idx=hvIdx(),gone=[];idx.v=idx.v.filter(e=>{let ok=false;try{ok=localStorage.getItem(hvVK(e.id))!==null}catch(_){}if(!ok)gone.push(e);return ok});for(const e of gone)hvGC(idx,null,e);if(!hvSwept)hvSweep(idx);
 const s=snap(),h=hvHash(s),last=idx.v[idx.v.length-1];
 if(last&&last.h===h||!manual&&(s===hvBase||idx.v.some(e=>e.h===h)))return{r:'same',x:0};
 const t=Date.now(),ent={id:'v'+t.toString(36)+uid().slice(0,4),t,h,n:S.layers.length,k:hvKind(),m:!!manual,x:0,r:0,a:[],z:[],f:[],fz:[]},had=new Map(),pa=[],pf=[];
 for(const e of idx.v){e.a.forEach((id,i)=>had.set('a'+id,e.z[i]||0));e.f.forEach((k,i)=>had.set('f'+k,e.fz[i]||0))}
 for(const id of hvRefs(S)){const d=assets[id];if(typeof d!=='string'||!d.startsWith('data:image/'))continue;
  if(had.has('a'+id)){ent.a.push(id);ent.z.push(had.get('a'+id))}else if(d.length<=HV.big)pa.push([id,d]);else ent.x++}
 /* a font is kept under a key made from its name and its data (two different files can have the same name); the key is worked out once per visit */
 for(const c of customFonts)if(S.layers.some(l=>l.font===c.name)){let k=hvFH.get(c);if(!k){k='f'+hvHash(String(c.name)+'\u0000'+String(c.data));hvFH.set(c,k)}
  if(had.has('f'+k)){ent.f.push(k);ent.fz.push(had.get('f'+k))}else{const d=JSON.stringify({name:c.name,data:c.data});if(d.length<=HV.big)pf.push([k,d]);else ent.x++}}
 const keep={a:[...ent.a,...pa.map(p=>p[0])],f:[...ent.f,...pf.map(p=>p[0])]};
 const rec={t,state:s,thumb:hvShot('front',HV.tw,.72),pf:hvShot('front',HV.pw,.72),pb:hvShot('back',HV.pw,.72)};let rs=JSON.stringify(rec);
 const plan={...ent,r:rs.length,a:keep.a,z:[...ent.z,...pa.map(p=>p[1].length)],f:keep.f,fz:[...ent.fz,...pf.map(p=>p[1].length)]};
 while(idx.v.length&&hvUse([...idx.v,plan])>HV.budget)hvDrop(idx,keep);
 let room=HV.budget-hvUse([...idx.v,{...ent,r:rs.length}]);
 for(const[id,d]of pa){if(d.length<=room&&hvPut(idx,hvAK(id),d,2,keep)){ent.a.push(id);ent.z.push(d.length);room-=d.length}else ent.x++}
 for(const[k,d]of pf){if(d.length<=room&&hvPut(idx,hvFK(k),d,2,keep)){ent.f.push(k);ent.fz.push(d.length);room-=d.length}else ent.x++}
 let ok=hvPut(idx,hvVK(ent.id),rs,2,keep);
 if(!ok){rec.pf=rec.pb='';rs=JSON.stringify(rec);ok=hvPut(idx,hvVK(ent.id),rs,0,keep)}
 if(!ok){hvGC(idx,null,ent);return{r:'full',x:ent.x}}
 ent.r=rs.length;idx.v.push(ent);while(idx.v.length>HV.max)hvDrop(idx,null);
 for(;;){try{hvSetIdx(idx);break}catch(e){if(!hvQuota(e)||idx.v.length<2){try{localStorage.removeItem(hvVK(ent.id))}catch(_){}idx.v=idx.v.filter(o=>o!==ent);hvGC(idx,null,ent);return{r:'full',x:ent.x}}hvDrop(idx,null)}}
 /* leave room for the rest of the app: drop the oldest versions (never this one) until HV.free more characters still fit */
 const pk=HV.k+'.probe';for(;;){try{localStorage.setItem(pk,'x'.repeat(HV.free));localStorage.removeItem(pk);break}catch(e){try{localStorage.removeItem(pk)}catch(_){}if(!hvQuota(e)||idx.v.length<=1||!hvDrop(idx,null))break}}
 return{r:'ok',x:ent.x}}
function hvWarn(r){const m=r.r==='full'?'The browser storage is full, so History could not keep a version. Use "Save project" to keep your work.':r.x?'Some pictures are too big for the browser storage, so History cannot keep them. Use "Save project" to keep them.':'';
 if(m&&!hvSaid.has(m)){hvSaid.add(m);hvSay(m)}}
/* a message in the dialog when it is open (the toast would sit behind it), otherwise a toast */
function hvSay(m){const d=$('hvDlg');if(d&&!d.hidden)$('hvMsg').textContent=m;else toast(m)}
/* autosave: at most one version every 20 seconds, only after a real change */
function hvAuto(){hvT=0;try{const r=hvSave(false);hvWarn(r);if(r.r==='ok'&&!$('hvDlg').hidden&&!hvView&&!$('hvList').contains(document.activeElement))hvList()}catch(e){}}
function hvSoon(){try{if(hvBase!==null&&!hvT)hvT=setTimeout(hvFontAuto,HV.gap)}catch(e){}}
function hvOnCommit(){try{if(hvBase===null)hvBase=hist[hpos];else hvSoon()}catch(e){}}
function hvFlush(){try{if(hvT){clearTimeout(hvT);hvAuto()}}catch(e){}}
function hvAgo(t){const s=(Date.now()-t)/1e3;if(s<45)return'just now';if(s<3600)return Math.max(1,Math.round(s/60))+' min ago';
 if(s<86400){const h=Math.round(s/3600);return h+(h===1?' hour ago':' hours ago')}
 try{return new Date(t).toLocaleString(undefined,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}catch(e){return new Date(t).toLocaleString()}}
/* bring a version back through the normal restore path; the design you had stays in Undo and in History */
async function hvRestore(id){if(hvBusy)return;hvBusy=true;
 try{let st,miss=0;const fonts=[];
  try{const e=hvIdx().v.find(o=>o.id===id),rec=e&&hvRec(id);st=rec?JSON.parse(rec.state):null;
   if(!st||typeof st!=='object'||!Array.isArray(st.layers))throw 0;
   st.layers=st.layers.filter(l=>l&&typeof l==='object');
   for(const a of hvRefs(st))if(!assets[a]){const d=localStorage.getItem(hvAK(a));if(typeof d==='string'&&d.startsWith('data:image/')){assets[a]=d;delete imgs[a];loadAsset(a)}else miss++}
   /* a photo of the clothes that was not kept: drop it, and go back to the ready-made shape when no photo is left */
   if(st.photos&&typeof st.photos==='object'){let cut=false;for(const sd of['front','back'])if(st.photos[sd]&&!assets[st.photos[sd]]){st.photos[sd]=null;cut=true}
    if(cut&&st.mode==='photo'&&!st.photos.front&&!st.photos.back)st.mode='shape'}
   for(const k of e.f)try{const o=JSON.parse(localStorage.getItem(hvFK(k))||'null');if(o&&typeof o.name==='string'&&typeof o.data==='string'&&o.data.startsWith('data:')&&!customFonts.some(c=>c.name===o.name))fonts.push(o)}catch(_){}
  }catch(err){hvSay('This version could not be opened.');return}
  commit();if(hvBase!==null&&hist[hpos]!==hvBase)hvWarn(hvSave(false));
  for(const o of fonts)await registerFont(o.name.slice(0,100),o.data).catch(()=>{});
  const before=hist[hpos];
  try{selId=null;restore(JSON.stringify(st))}catch(err){try{restore(before)}catch(_){}hvSay('This version could not be opened.');return}
  commit();hvClose();toast(miss?'Version restored, but some pictures were not kept in this browser. Press Undo to go back.':'Version restored. Press Undo to go back.')}
 finally{hvBusy=false}}
function hvList(){const ul=$('hvList');ul.replaceChildren();let n=0;
 for(const e of hvIdx().v.slice().reverse()){const r=hvRec(e.id);if(!r)continue;n++;const ago=hvAgo(e.t),li=document.createElement('li'),im=document.createElement('img');
  im.alt='';im.width=64;im.height=80;if(hvOkImg(r.thumb))im.src=r.thumb;
  const tx=document.createElement('div'),tm=document.createElement('time'),sm=document.createElement('small'),d=new Date(e.t);tx.className='hvt';
  try{tm.dateTime=d.toISOString();tm.title=d.toLocaleString()}catch(_){}tm.textContent=hvCap(ago);
  sm.textContent=[e.k,e.n+(e.n===1?' layer':' layers'),e.m?'saved by you':'saved automatically'].filter(Boolean).join(' · ');tx.append(tm,sm);
  if(e.x){const w=document.createElement('small');w.className='hvx';w.textContent='Some pictures were not kept';tx.append(w)}
  const bx=document.createElement('div'),rb=document.createElement('button'),cb=document.createElement('button');bx.className='hvb';
  rb.textContent='Restore';rb.setAttribute('aria-label','Restore the version from '+ago);rb.onclick=()=>hvRestore(e.id);
  cb.textContent='Compare';cb.dataset.hv=e.id;cb.setAttribute('aria-label','Compare the version from '+ago+' with your design now');cb.onclick=()=>hvCompare(e.id);
  bx.append(rb,cb);li.append(im,tx,bx);ul.append(li)}
 $('hvEmpty').hidden=n>0}
function hvShowList(){hvView=null;$('hvCmp').hidden=true;$('hvListBox').hidden=false;hvList()}
function hvCompare(id){const e=hvIdx().v.find(o=>o.id===id),r=e&&hvRec(id);if(!r){hvSay('This version could not be opened.');return}
 hvView={id,e,r};hvSide='front';$('hvListBox').hidden=true;$('hvCmp').hidden=false;$('hvCapA').textContent='This version · '+hvAgo(e.t);hvDrawCmp();$('hvCmpT').focus()}
function hvDrawCmp(){const v=hvView;if(!v)return;const sd=hvSide,u=sd==='front'?v.r.pf||v.r.thumb:v.r.pb,ok=hvOkImg(u),im=$('hvImgA');
 im.hidden=!ok;$('hvNoA').hidden=ok;if(ok){im.src=u;im.alt='The saved version, '+sd}else im.removeAttribute('src');
 const c=$('hvNow');try{hvDraw(c,sd)}catch(e){}c.setAttribute('aria-label','Your design now, '+sd);
 for(const[b,s2]of[['hvSF','front'],['hvSB','back']]){const on=s2===sd;$(b).classList.toggle('on',on);$(b).setAttribute('aria-pressed',on)}}
function hvOpen(){const m=$('hvMsg');m.textContent='';try{localStorage.getItem(HV.k)}catch(e){m.textContent='This browser does not allow saving here. Use "Save project" to keep your work.'}
 hvShowList();$('hvDlg').hidden=false;$('hvSave').focus()}
function hvClose(){const d=$('hvDlg');if(d.hidden)return;d.hidden=true;hvView=null;$('histBtn').focus()}
/* keep Tab inside the dialog */
function hvTrap(e){const d=$('hvDlg'),f=[...d.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(el=>!el.disabled&&el.getClientRects().length);if(!f.length)return;
 const a=f[0],b=f[f.length-1],at=document.activeElement;
 if(!d.contains(at)){e.preventDefault();(e.shiftKey?b:a).focus()}else if(e.shiftKey&&at===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&at===b){e.preventDefault();a.focus()}}
$('histBtn').onclick=hvOpen;$('hvClose').onclick=hvClose;
$('hvSave').onclick=async()=>{await fontsReady();commit();const r=hvSave(true);
 $('hvMsg').textContent=r.r==='ok'?(r.x?'Saved. Some pictures are too big for the browser storage, so use "Save project" to keep them.':'Saved. This version is now at the top of the list.'):r.r==='same'?'Already saved: nothing has changed since the last version.':r.r==='full'?'The browser storage is full, so this version could not be saved. Use "Save project" instead.':'This browser does not allow saving here. Use "Save project" instead.';
 hvShowList()};
$('hvBack').onclick=()=>{const id=hvView&&hvView.id;hvShowList();const b=[...$('hvList').querySelectorAll('button[data-hv]')].find(x=>x.dataset.hv===id);(b||$('hvSave')).focus()};
$('hvCmpRestore').onclick=()=>{if(hvView)hvRestore(hvView.id)};
$('hvSF').onclick=()=>{hvSide='front';hvDrawCmp()};$('hvSB').onclick=()=>{hvSide='back';hvDrawCmp()};
$('hvDlg').addEventListener('click',e=>{if(e.target===$('hvDlg'))hvClose()});
/* while the dialog is open: Escape closes it, Tab stays inside, and editor shortcuts (Delete, arrows, Ctrl+Z) do not reach the design */
document.addEventListener('keydown',e=>{const d=$('hvDlg');if(d.hidden)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hvClose();return}
 if(e.key==='Tab'){hvTrap(e);return}
 if(!d.contains(e.target))e.stopPropagation()},true);
$('hvDlg').addEventListener('keydown',e=>e.stopPropagation());
for(const b of['undo','redo'])$(b).addEventListener('click',()=>hvSoon());
window.addEventListener('pagehide',hvFlush);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hvFlush()});
setTimeout(()=>{try{if(hvBase!==null&&hist[hpos]===hvBase&&$('hvDlg').hidden&&hvIdx().v.length)toast('Your earlier designs are kept. Press History to bring one back.')}catch(e){}},2500);
/* ---------- sizerun: every size at true scale, and the print files of all sizes in one ZIP ----------
   Works only on copies: for each size the layers are copied and moved by the chosen rule, and that size's garment is put
   into G only for the moment its print files are drawn (synchronously, restored in finally). S.spec is never changed, so
   the project, the editor, the history and the 3D view stay as they are. */
const SR={job:0,items:null,base:null,P:2,U:null,dpr:1,opener:null,busy:false,rule:'same'};
const srFm=v=>String(Math.round(v*10)/10);
const srWait=ms=>new Promise(r=>setTimeout(r,ms||0));
function srWhyNot(){
 if(S.mode==='photo'&&(S.photos.front||S.photos.back))return'Your clothes come from your photos right now, so the app cannot draw the other sizes. In the Clothes tab choose "Ready-made shape" (or "Make a clean ready-made shape from these answers"), then open this again.';
 const k=kindOf(S.type);if(k&&!k.spec)return'This kind of clothes was saved from photos, so the app does not know its other sizes. Pick a ready-made kind, or a shape you made with the shape maker, then open this again.';
 if(!S.spec||!SIZES.includes(S.spec.size))return'Pick a kind of clothes and a size first.';
 return''}
/* collar line of a shape, the same as rebuild() uses */
function srCol(g,sd){return sd==='front'?g.Y(g.fnd):g.Y(2*g.k)}
/* outline of a size in cm around the top of the neck (x to the right, y down), from the shape points, with a small margin */
function srExt(g){let x0=0,y0=0,y1=0;for(const p of g.pts){x0=Math.min(x0,(p[0]-512)/g.s);y0=Math.min(y0,(p[1]-TOPY)/g.s);y1=Math.max(y1,(p[1]-TOPY)/g.s)}
 if(g.hd){x0=Math.min(x0,-(g.hd.hw+g.hd.c1x)/g.s);y0=Math.min(y0,(g.hd.top-TOPY)/g.s)}
 if(g.nk==='mock')y0=Math.min(y0,-3.6*g.k);
 return{x0:x0-1.5,x1:-x0+1.5,y0:y0-1.5,y1:y1+1.5}}
/* the sizes of the current size range; the size on screen keeps its own spec */
function srSizes(){const sp=S.spec,g0=garOf(sp);
 return sizeRun(sp).map(z=>{const own=z===sp.size,s2=own?sp:gradeSpec(sp,z);return{z,own,sp:s2,g:own?g0:garOf(s2),gc:null}})}
/* box around the visible layers of one side (canvas px), or null */
function srBoxOf(ls,sd){let B=null;for(const L of ls){if(L.side!==sd||!L.visible)continue;const{bw,bh}=rotBox(L);if(!(bw>0&&bh>0))continue;
  const a={x0:L.x-bw/2,y0:L.y-bh/2,x1:L.x+bw/2,y1:L.y+bh/2};B=B?{x0:Math.min(B.x0,a.x0),y0:Math.min(B.y0,a.y0),x1:Math.max(B.x1,a.x1),y1:Math.max(B.y1,a.y1)}:a}return B}
/* the design as it is on the size on screen: px per cm, collar line and the box around each side's layers */
function srBase(g0,ls){const o={C0:g0.C,ls};for(const sd of['front','back'])o[sd]={s0:g0.s,c0:srCol(g0,sd),B:srBoxOf(ls,sd),Bf:srBoxOf(ls.filter(l=>!l.wrap),sd)};return o}
/* where one side's design goes on size g. The group of layers keeps the distance of its top edge from the collar line and
   of its middle from the centre line, in cm. 'grow' scales it by the chest ratio; 'fit' makes it smaller (never bigger)
   and moves it inside that size's print area when it does not fit. */
function srParams(g,sd,rule,bs){const b=bs[sd],u=g.s/b.s0,c1=srCol(g,sd),pa=g.pa&&g.pa[sd],F=rule==='fit'&&pa?b.Bf:null,B=F||b.B;
 if(!B)return{m:u,ax0:512,ay0:b.c0,ax1:512,ay1:c1};
 const bw=(B.x1-B.x0)*u,bh=(B.y1-B.y0)*u;let k=rule==='grow'?g.C/bs.C0:1;
 if(F){k=Math.min(1,pa.w/bw,pa.h/bh);if(k>.999)k=1}
 const ax0=(B.x0+B.x1)/2,ay0=B.y0;let ax1=512+(ax0-512)*u,ay1=c1+(ay0-b.c0)*u;
 if(F){const w=bw*k,h=bh*k,l=ax1-w/2;if(l<pa.x)ax1+=pa.x-l;else if(l+w>pa.x+pa.w)ax1-=l+w-pa.x-pa.w;if(ay1<pa.y)ay1=pa.y;else if(ay1+h>pa.y+pa.h)ay1=pa.y+pa.h-h}
 return{m:k*u,ax0,ay0,ax1,ay1}}
/* copies of all layers (same order) moved and scaled for size g; the real layers are never changed */
function srMap(g,rule,bs){const P={front:srParams(g,'front',rule,bs),back:srParams(g,'back',rule,bs)};
 return bs.ls.map(L=>{const p=P[L.side];return p?{...L,x:p.ax1+(L.x-p.ax0)*p.m,y:p.ay1+(L.y-p.ay0)*p.m,scale:L.scale*p.m}:{...L}})}
/* small pictures of one size's garment for the tiles (made once per dialog, both sides), all at SR.P css px per cm.
   The full-size template of another size is dropped from tplCache right away, so the cache keeps the clothes on screen. */
function srGar(it){if(it.gc)return it.gc;
 const t=tplFor(it.sp),g=t.g,d=SR.dpr,r=SR.P*d/g.s,ox=512+it.ext.x0*g.s,oy=TOPY+SR.U.y0*g.s,w=(it.ext.x1-it.ext.x0)*SR.P,h=(SR.U.y1-SR.U.y0)*SR.P;
 const mk=src=>{const c=cv(w*d,h*d),x=c.getContext('2d');x.imageSmoothingQuality='high';x.setTransform(r,0,0,r,-ox*r,-oy*r);if(src)x.drawImage(src,0,0);return c};
 /* fm: this size's full mask, kept only when a layer wraps around, so the wrap-around part follows this size's outline */
 it.gc={base:S.blk?blkSrB(t,mk):mk(tplBase(t,S.color)),mask:mk(t.mask),det:{front:mk(t.det&&t.det.front),back:mk(t.det&&t.det.back)},r,ox,oy,w,h,
  fm:!it.own&&SR.base&&SR.base.ls.some(l=>l.wrap&&l.visible)?t.mask:null,rows:null};
 if(!it.own)tplCache.delete(JSON.stringify(it.sp));
 return it.gc}
function srTile(it,sd,rule){const gc=srGar(it),g=it.g,d=SR.dpr,pa=g.pa&&g.pa[sd],ls=srMap(g,rule,SR.base),c=cv(gc.w*d,gc.h*d),x=c.getContext('2d');
 x.drawImage(gc.base[sd]||gc.base,0,0);
 const dc=cv(c.width,c.height),dx=dc.getContext('2d');dx.imageSmoothingQuality='high';dx.setTransform(gc.r,0,0,gc.r,-gc.ox*gc.r,-gc.oy*gc.r);
 /* wrap-around layers read the outline from G (rowEdges): for another size put temporary copies of G with that size's mask in
    place while drawing (the real G objects are not changed); the row edges are worked out once per size and kept in gc.rows */
 const keep=S.layers,kg={front:G.front,back:G.back},wr=!!gc.fm&&ls.some(l=>l.wrap&&l.visible);let wi=false;
 try{S.layers=ls;
  if(wr){const o={mask:gc.fm,_rows:gc.rows,_rowsM:gc.rows?gc.fm:null};G.front={...kg.front,...o};G.back={...kg.back,...o};
   gc.rows=rowEdges('front');G.back._rows=gc.rows;G.back._rowsM=gc.fm;wi=ls.some(l=>l.side!==sd&&l.wrap&&l.visible&&wrapRuns(l,sd).length>0)}
  drawLayers(dx,sd,1)}
 finally{S.layers=keep;G.front=kg.front;G.back=kg.back}
 dx.setTransform(1,0,0,1,0,0);dx.globalCompositeOperation='destination-in';dx.drawImage(gc.mask,0,0);x.drawImage(dc,0,0);x.drawImage(gc.det[sd],0,0);
 if(pa){x.save();x.setLineDash([4*d,3*d]);x.lineWidth=d;x.strokeStyle='rgba(232,37,26,.8)';x.strokeRect((pa.x-gc.ox)*gc.r,(pa.y-gc.oy)*gc.r,pa.w*gc.r,pa.h*gc.r);x.restore()}
 c.style.width=gc.w+'px';c.style.height=gc.h+'px';c.setAttribute('role','img');c.setAttribute('aria-label',`Size ${it.z} with the design, drawn at true scale`);
 const B=srBoxOf(ls,sd),el=document.createElement('div'),add=(tag,txt,cls)=>{const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;el.append(e)};
 el.className='srt'+(it.own?' on':'');el.append(c);add('b',it.z+(it.own?' (yours)':''));add('span',`Chest ${srFm(g.C)} cm`);add('span',`Length ${srFm(g.L)} cm`);
 if(B){const w=(B.x1-B.x0)/g.s,h=(B.y1-B.y0)/g.s;add('span',`Print ${srFm(w)} × ${srFm(h)} cm`);if(pa&&(w>pa.cw+.5||h>pa.ch+.5))add('span','Bigger than the print area','bad')}
 else add('span',wi?'Only the part that wraps around from the other side':'No design on this side');
 return el}
function srNote(){const r=$('srRule').value,it=SR.items;let t;
 if(r==='grow'&&it&&it.length){const k0=it[0].g.C/SR.base.C0,k1=it[it.length-1].g.C/SR.base.C0;t=`The design grows and shrinks with the chest width: ×${k0.toFixed(2)} on ${it[0].z} up to ×${k1.toFixed(2)} on ${it[it.length-1].z}.`}
 else if(r==='fit')t='The design keeps its size in cm, but where it does not fit a size\'s print area it is made smaller and moved inside.';
 else t='The design is printed at exactly the same size in cm on every size.';
 $('srRuleNote').textContent=t+' It keeps its distance from the collar and from the centre line.'}
async function srDraw(){if(!SR.items)return;const job=++SR.job,grid=$('srGrid'),rule=$('srRule').value,sd=$('srSide').value,msg=$('srMsg'),out=[];await fontsReady();if(!SR.items||job!==SR.job)return;
 for(const it of SR.items){if(job!==SR.job||$('srDlg').hidden)return;const slow=!it.gc;
  if(slow){if(!SR.busy)msg.textContent=`Drawing size ${it.z}…`;await srWait(30);if(job!==SR.job||$('srDlg').hidden)return}
  try{out.push(srTile(it,sd,rule))}catch(e){console.error(e)}
  if(slow)grid.replaceChildren(...out)}
 if(job!==SR.job)return;const bar=document.createElement('div'),i=document.createElement('i');bar.className='srbar';i.style.width=Math.round(10*SR.P)+'px';bar.append(i,'10 cm');
 grid.replaceChildren(...out,bar);if(!SR.busy)msg.textContent=''}
function srOpen(from){const dl=$('srDlg');if(!dl)return;SR.opener=from||null;const why=srWhyNot();dl.hidden=false;
 $('srOff').textContent=why;$('srOff').hidden=!why;$('srBody').hidden=!!why;$('srZip').hidden=!!why;if(!SR.busy)$('srMsg').textContent='';
 if(why){SR.items=null;$('srGrid').replaceChildren();$('srClose').focus();return}
 const items=srSizes(),own=items.find(i=>i.own)||items[0],n=items.length;
 SR.items=items;SR.base=srBase(own.g,S.layers.slice());SR.dpr=Math.min(2,devicePixelRatio||1);
 for(const it of items)it.ext=srExt(it.g);
 const U={y0:Math.min(...items.map(i=>i.ext.y0)),y1:Math.max(...items.map(i=>i.ext.y1))},ws=items.map(i=>i.ext.x1-i.ext.x0),
  avail=Math.max(280,($('srGrid').clientWidth||860)-4),need=P=>ws.reduce((a,w)=>a+Math.max(w*P+14,96)+10,0);
 let P=clamp((avail-n*24)/ws.reduce((a,w)=>a+w,0),1.3,4);P=Math.min(P,Math.max(1.3,340/(U.y1-U.y0)));while(P>1.3&&need(P)>avail)P*=.95;
 SR.U=U;SR.P=Math.max(1.2,P);
 $('srIntro').textContent=`Sizes ${items[0].z} to ${items[n-1].z}, all drawn at the same scale, so you see the real difference. Your size (${own.z}) has a red frame; the dashed box is each size's print area.`;
 $('srRule').value=SR.rule;$('srSide').value=side==='back'?'back':'front';srNote();$('srGrid').replaceChildren();$('srRule').focus();srDraw()}
function srClose(){const dl=$('srDlg');if(!dl||dl.hidden)return;dl.hidden=true;SR.job++;SR.items=null;$('srGrid').replaceChildren();
 const o=SR.opener;SR.opener=null;if(o&&o.isConnected&&o.offsetParent)o.focus();else{const s=document.querySelector('#expMenu summary');if(s)s.focus()}}
/* one size's print files: that size's garment goes into G and the moved copies into S.layers only while printFile() runs */
function srPrint(it,rule,bs){const t=tplFor(it.sp),g=t.g,keepG={front:G.front,back:G.back},keepL=S.layers,out={front:null,back:null};
 try{for(const sd of['front','back'])G[sd]={...(keepG[sd]||{}),mask:t.mask,base:tplBase(t,S.color),shade:t.shade,hi:t.hi,det:t.det&&t.det[sd],s:g.s,pa:g.pa[sd],col:srCol(g,sd),_pa:null,_col:null};
  S.layers=srMap(g,rule,bs);for(const sd of['front','back'])out[sd]=printFile(sd)}
 finally{G.front=keepG.front;G.back=keepG.back;S.layers=keepL;if(!it.own)tplCache.delete(JSON.stringify(it.sp))}
 return out}
async function srZip(){if(SR.busy)return;const why=srWhyNot();if(why){toast(why);return}
 const btn=$('srZip'),msg=$('srMsg'),rule=$('srRule').value,say=t=>{msg.textContent=t;toast(t)};SR.busy=true;btn.disabled=true;
 try{if(!(await fontsGate(S.layers,btn)))return;say('Getting the ZIP maker ready…');let JZ;
  try{JZ=await lib('jszip')}catch(e){console.error(e);say('Could not load the ZIP maker. Check the internet connection and try again.');return}
  /* copies of the layers taken now, so edits made while the ZIP is being made (the dialog can be closed) do not mix in */
  const zip=new JZ(),items=srSizes(),own=items.find(i=>i.own)||items[0],bs=srBase(own.g,S.layers.map(L=>({...L}))),rows=[];
  const kind=kindLabel(S.type).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'garment';let n=0,low=0;
  for(const L of bs.ls)if(L.kind==='image'&&L.visible)procImage(L,true);
  for(const[i,it]of items.entries()){say(`Making print files: size ${it.z} (${i+1} of ${items.length})…`);await srWait(30);
   const pf=srPrint(it,rule,bs),dir=it.z.replace(/\s+/g,'-'),row=[it.z,srFm(it.g.C),srFm(it.g.L)];
   for(const sd of['front','back']){const f=pf[sd];if(!f){row.push('','','');continue}
    const b=await blobOf(f.c);f.c.width=f.c.height=1;if(!b)throw new Error('png');
    zip.file(`${dir}/${sd}-${Math.round(f.cw)}x${Math.round(f.ch)}cm-${f.dpi}dpi.png`,await pngWithDpi(b,f.dpi));row.push(srFm(f.cw),srFm(f.ch),f.dpi);n++;if(f.dpi<300)low++}
   rows.push(row.join(','))}
  if(!n){say('Nothing to print yet. Add a picture or text to the clothes first.');return}
  zip.file('sizes.csv',['size,chest_cm,length_cm,front_width_cm,front_height_cm,front_dpi,back_width_cm,back_height_cm,back_dpi',...rows].join('\r\n')+'\r\n');
  say('Packing the ZIP file…');await srWait(30);const blob=await zip.generateAsync({type:'blob',compression:'STORE'});
  msg.textContent=`Made ${n} print files for ${items.length} sizes at real size`+(low?' (the biggest ones at a little under 300 DPI).':', 300 DPI.');
  await saveBlob(`print-files-${kind}.zip`,blob)}
 catch(e){console.error(e);say('Could not make the ZIP file. The design may be too big for this device. Try smaller pictures or fewer layers.')}
 finally{SR.busy=false;btn.disabled=false;redrawEd()}}
(()=>{
 const ml=document.querySelector('#expMenu .mlist');
 if(ml){const b=document.createElement('button');b.type='button';b.id='srMenuBtn';b.textContent='All sizes: side by side and print files (ZIP)';
  const ref=ml.querySelector('[data-exp="back"]');if(ref)ref.after(b);else ml.append(b);b.onclick=()=>{$('expMenu').open=false;srOpen(b)}}
 const mk=$('mkBox');
 if(mk){const b=document.createElement('button');b.type='button';b.id='srBtn';b.className='wide';b.style.marginTop='10px';b.textContent='All sizes side by side (true scale)';mk.after(b);b.onclick=()=>srOpen(b)}
 const dl=$('srDlg');if(!dl)return;
 $('srRule').onchange=()=>{SR.rule=$('srRule').value;srNote();srDraw()};
 $('srSide').onchange=()=>srDraw();
 $('srZip').onclick=srZip;$('srClose').onclick=srClose;
 dl.addEventListener('click',e=>{if(e.target===dl)srClose()});
 /* while the dialog is open: Escape closes it, Tab stays inside, and the editor's keyboard shortcuts are switched off */
 document.addEventListener('keydown',e=>{if(dl.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();srClose();return}
  if(e.key==='Tab'){const f=[...dl.querySelectorAll('button,select,input')].filter(el=>!el.disabled&&el.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1],ae=document.activeElement;
   if(!dl.contains(ae)){e.preventDefault();a.focus()}else if(e.shiftKey&&ae===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&ae===z){e.preventDefault();a.focus()}return}
  e.stopImmediatePropagation()});
})();
/* ---------- printcheck: check before printing, with one-click fixes ----------
   printCheck(sides) returns [{side, layerId|null, level:'ok'|'warn'|'fail', text, fix:{label,run()}|null}], worst first.
   It runs from the "Check before printing" menu button and before the front / back print files are saved. */
const PCK_SD={front:'Front',back:'Back'},PCK_RANK={fail:0,warn:1,ok:2},pckSoftC=new WeakMap();
let pckRes=null,pckMode='check',pckSides=['front','back'],pckBack=null;
const pckPMName=id=>(PM.find(p=>p[0]===id)||PM[0])[1];
const pckCap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function pckMethod(L){const m=L&&typeof L.pm==='string'?L.pm:S.pm;return PM.some(p=>p[0]===m)?m:'dtg'}
function pckName(L){if(L.kind==='text'){const t=String(L.text||'').replace(/\s+/g,' ').trim();return t?'the text "'+(t.length>28?t.slice(0,27)+'…':t)+'"':'a text'}
 const im=S.layers.filter(o=>o.kind==='image'&&o.side===L.side);return im.length>1?'picture '+(im.indexOf(L)+1):'the picture'}
/* how light the clothes are (0 dark .. 1 light); photos that keep their own colours are measured */
function pckGarLum(sd){const g=G[sd];
 if(S.mode==='photo'&&(S.photos.front||S.photos.back)&&S.look!=='clean'&&S.keep&&g&&g.base){try{const c=cv(64,80),x=c.getContext('2d');x.drawImage(g.base,0,0,64,80);const d=x.getImageData(0,0,64,80).data;let r=0,gr=0,b=0,n=0;
  for(let i=0;i<d.length;i+=4)if(d[i+3]>200){r+=d[i];gr+=d[i+1];b+=d[i+2];n++}if(n>20)return(.2126*r+.7152*gr+.0722*b)/n/255}catch(e){}}
 return lum01(S.color)}
