/* ---------- mockups and try-on: pictures for Instagram and the shop, and the design on a photo of a person ---------- */
const MOK_F=[['post','Instagram post',1080,1080],['portrait','Instagram portrait',1080,1350],['story','Story / Reels',1080,1920],['shop','Shop (4:5)',1600,2000],['wide','Wide (banner)',1920,1080]];
const MOK={f:'post',lay:'front',bg:'studio',col:'#e9e6e1',t1:'',t2:'',gar:null};
function mokDlgs(){if($('mokDlg'))return;const d=document.createElement('div');d.innerHTML=`
<div class="dlgwrap" id="mokDlg" hidden role="dialog" aria-modal="true" aria-labelledby="mokTitle"><div class="dlg">
 <div class="mokhead"><h3 id="mokTitle">Mockups for Instagram and the shop</h3><button type="button" id="mokClose">Close</button></div>
 <div class="mokgrid">
  <div class="mokprev"><canvas id="mokC" aria-label="Mockup preview"></canvas></div>
  <div>
   <label class="f"><span>Size</span><select id="mokF"></select></label>
   <label class="f"><span>Show</span><select id="mokLay"><option value="front">Front</option><option value="back">Back</option><option value="both">Front and back</option></select></label>
   <label class="f"><span>Background</span><select id="mokBg"><option value="studio">Studio light</option><option value="floor">Wall and floor</option><option value="plain">Plain colour</option><option value="app">Same as the app</option></select></label>
   <label class="f"><span>Background colour</span><input type="color" id="mokCol"></label>
   <label class="f"><span>Big words (brand or product name)</span><input type="text" id="mokT1" maxlength="40" dir="auto" autocomplete="off"></label>
   <label class="f"><span>Small words (price, "New", a date)</span><input type="text" id="mokT2" maxlength="60" dir="auto" autocomplete="off"></label>
   <button type="button" class="pri wide" id="mokSave">Save this picture (PNG)</button>
   <button type="button" class="wide" id="mokAll" style="margin-top:8px">Save every size (ZIP)</button>
   <p class="note">The pictures show your clothes as drawn here, ready to post. They are not print files.</p>
  </div>
 </div>
</div></div>
<div class="dlgwrap" id="tonDlg" hidden role="dialog" aria-modal="true" aria-labelledby="tonTitle"><div class="dlg">
 <div class="mokhead"><h3 id="tonTitle">Try it on</h3><button type="button" id="tonClose">Close</button></div>
 <p class="note">Take or choose a photo of a person facing the camera, best in a plain T-shirt. Then move the design onto the chest with your finger or the mouse; two fingers (or the mouse wheel) make it bigger or smaller.</p>
 <div class="row"><label class="btn pri" for="tonCam">Take a photo</label><input type="file" id="tonCam" accept="image/*" capture="user" hidden><label class="btn" for="tonFile">Choose a photo</label><input type="file" id="tonFile" accept="image/*" hidden></div>
 <p class="note" id="tonMsg" role="status"></p>
 <div class="mokgrid" id="tonBody" hidden>
  <div class="tonstage"><canvas id="tonC" aria-label="The photo with your design"></canvas></div>
  <div>
   <div class="seg" id="tonSide"><button type="button" data-s="front" class="on">Front</button><button type="button" data-s="back">Back</button></div>
   <label class="f"><span>What to show</span><select id="tonWhat"><option value="design">Only the design (on their own clothes)</option><option value="clothes">The whole clothes</option></select></label>
   <label class="f"><span>Size <output id="tonSzO"></output></span><input type="range" id="tonSz" min="5" max="150" value="35"></label>
   <label class="f"><span>Turn <output id="tonRotO"></output></span><input type="range" id="tonRot" min="-45" max="45" value="0"></label>
   <label class="f"><span>Follow the folds of the fabric <output id="tonBlO"></output></span><input type="range" id="tonBl" min="0" max="100" value="45"></label>
   <button type="button" class="pri wide" id="tonSave">Save the picture (PNG)</button>
   <p class="note">Only a preview to show a customer or yourself: the print file does not change.</p>
  </div>
 </div>
</div></div>`;document.body.append(...d.children);mokWire();tonWire()}
function mokGar(sd){compose(sd);const g=G[sd],m=g&&bbox(g.mask);if(!m)return null;const c=cv(Math.ceil(m.w),Math.ceil(m.h));c.getContext('2d').drawImage(comp[sd],-m.x,-m.y);return c}
function mokBgFill(x,w,h){const col=MOK.col;
 if(MOK.bg==='plain'){x.fillStyle=col;x.fillRect(0,0,w,h);return col}
 if(MOK.bg==='app'){const p=shotBg(),gr=x.createRadialGradient(w/2,h*.35,0,w/2,h*.35,Math.max(w,h)*.8);gr.addColorStop(0,p[0]);gr.addColorStop(1,p[1]);x.fillStyle=gr;x.fillRect(0,0,w,h);return p[0]}
 if(MOK.bg==='floor'){const fy=h*.72;x.fillStyle=mixHex(col,'#ffffff',.25);x.fillRect(0,0,w,fy);const gr=x.createLinearGradient(0,fy,0,h);gr.addColorStop(0,mixHex(col,'#000000',.12));gr.addColorStop(1,mixHex(col,'#000000',.28));x.fillStyle=gr;x.fillRect(0,fy,w,h-fy);return col}
 const gr=x.createRadialGradient(w/2,h*.4,0,w/2,h*.4,Math.max(w,h)*.75);gr.addColorStop(0,mixHex(col,'#ffffff',.45));gr.addColorStop(1,mixHex(col,'#000000',.18));x.fillStyle=gr;x.fillRect(0,0,w,h);return col}
function mokRender(fid,q=1){const f=MOK_F.find(f=>f[0]===fid)||MOK_F[0],w=Math.round(f[2]*q),h=Math.round(f[3]*q),c=cv(w,h),x=c.getContext('2d');
 const base=mokBgFill(x,w,h),ink=relLum(...[1,3,5].map(i=>parseInt(base.slice(i,i+2),16)))<.35?'#f4f3ef':'#1b1b1f';
 const t1=MOK.t1.trim(),t2=MOK.t2.trim(),txtH=(t1?.11:0)+(t2?.06:0),items=(MOK.lay==='both'?['front','back']:[MOK.lay]).map(s=>MOK.gar&&MOK.gar[s]).filter(Boolean);
 const top=h*.06,bot=h*(.07+txtH),gap=w*.04,aw=w*.9,ah=h-top-bot;
 if(items.length){const sumW=items.reduce((a,g)=>a+g.width/g.height,0),s=Math.min((aw-gap*(items.length-1))/sumW,ah);
  const tw=sumW*s+gap*(items.length-1);let px=(w-tw)/2;
  for(const g of items){const gw=g.width/g.height*s,gh=s,py=top+(ah-gh)/2;
   x.save();x.fillStyle='rgba(0,0,0,.22)';x.filter=`blur(${Math.round(14*q)}px)`;x.beginPath();x.ellipse(px+gw/2,py+gh+gh*.01,gw*.42,gh*.035,0,0,7);x.fill();x.restore();
   x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=30*q;x.shadowOffsetY=12*q;x.drawImage(g,px,py,gw,gh);x.restore();px+=gw+gap}}
 x.fillStyle=ink;x.textAlign='center';x.textBaseline='alphabetic';let ty=h-h*.06;
 const fit=(t,sz,wt)=>{let s=sz;x.font=`${wt} ${s}px Inter, sans-serif`;while(x.measureText(t).width>w*.88&&s>10){s-=2;x.font=`${wt} ${s}px Inter, sans-serif`}};
 if(t2){fit(t2,Math.round(h*.035),600);x.globalAlpha=.85;x.fillText(t2,w/2,ty);x.globalAlpha=1;ty-=h*.055}
 if(t1){fit(t1,Math.round(h*.07),800);x.fillText(t1,w/2,ty)}
 return c}
let mokRaf=0;function mokDraw(){if(mokRaf)return;mokRaf=requestAnimationFrame(()=>{mokRaf=0;const c=mokRender(MOK.f,.5),o=$('mokC');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0)})}
async function mokOpen(){mokDlgs();await fontsReady();MOK.gar={front:mokGar('front'),back:mokGar('back')};
 $('mokCol').value=MOK.col;$('mokT1').value=MOK.t1;$('mokT2').value=MOK.t2;$('mokF').value=MOK.f;$('mokLay').value=MOK.lay;$('mokBg').value=MOK.bg;
 $('mokDlg').hidden=false;mokDraw();$('mokClose').focus()}
function mokWire(){const sel=$('mokF');for(const[k,n,w,h]of MOK_F){const o=document.createElement('option');o.value=k;o.textContent=`${n} · ${w} × ${h}`;sel.append(o)}
 for(const[id,k]of[['mokF','f'],['mokLay','lay'],['mokBg','bg'],['mokCol','col'],['mokT1','t1'],['mokT2','t2']])$(id).addEventListener('input',e=>{MOK[k]=String(e.target.value).slice(0,60);mokDraw()});
 $('mokClose').onclick=()=>{$('mokDlg').hidden=true;$('mokBtn').focus()};
 $('mokDlg').addEventListener('click',e=>{if(e.target===$('mokDlg'))$('mokClose').click()});
 $('mokSave').onclick=async()=>{const f=MOK_F.find(f=>f[0]===MOK.f);saveBlob(`mockup-${f[0]}-${f[2]}x${f[3]}.png`,await blobOf(mokRender(MOK.f)))};
 $('mokAll').onclick=async()=>{try{const Z=await lib('jszip'),z=new Z();toast('Making every size…');for(const f of MOK_F)z.file(`mockup-${f[0]}-${f[2]}x${f[3]}.png`,await blobOf(mokRender(f[0])));saveBlob('mockups.zip',await z.generateAsync({type:'blob'}))}catch(e){toast('Could not make the ZIP. Check the internet connection and try again.')}}}

/* ---- try-on ---- */
const TON={img:null,sd:'front',what:'design',x:.5,y:.42,w:.35,rot:0,bl:45,ov:{}};
function tonOverlay(){const sd=TON.sd,k=sd+TON.what;if(k in TON.ov)return TON.ov[k];let c=null;
 if(TON.what==='clothes')c=mokGar(sd);
 else{const bx=designBox(sd),g=G[sd];if(bx&&g){const full=cv(W,H),fx=full.getContext('2d');drawLayers(fx,sd);fx.globalCompositeOperation='destination-in';fx.drawImage(g.mask,0,0);
  c=cv(Math.ceil(bx.w),Math.ceil(bx.h));c.getContext('2d').drawImage(full,-bx.x,-bx.y)}}
 return TON.ov[k]=c}
function tonRender(maxSide){const im=TON.img;if(!im)return null;const k=Math.min(1,maxSide/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k),c=cv(w,h),x=c.getContext('2d');x.drawImage(im,0,0,w,h);
 const ov=tonOverlay();if(!ov)return c;const ow=TON.w*w,oh=ow*ov.height/ov.width,b=TON.bl/100;
 const t1=cv(w,h),a=t1.getContext('2d');a.translate(TON.x*w,TON.y*h);a.rotate(TON.rot*DEG);a.drawImage(ov,-ow/2,-oh/2,ow,oh);
 x.globalAlpha=1-b*.15;x.drawImage(t1,0,0);x.globalAlpha=1;
 if(b>0){const t2=cv(w,h),s=t2.getContext('2d');s.filter='grayscale(1) contrast(1.15) brightness(1.2)';s.drawImage(im,0,0,w,h);s.filter='none';s.globalCompositeOperation='destination-in';s.drawImage(t1,0,0);
  x.globalCompositeOperation='multiply';x.globalAlpha=b*.85;x.drawImage(t2,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1}
 return c}
let tonRaf=0;function tonDraw(){$('tonSzO').textContent=Math.round(TON.w*100)+'%';$('tonRotO').textContent=TON.rot+'°';$('tonBlO').textContent=TON.bl+'%';
 if(tonRaf||!TON.img)return;tonRaf=requestAnimationFrame(()=>{tonRaf=0;const c=tonRender(1100),o=$('tonC');if(!c)return;o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0)})}
const tonEmpty=()=>{$('tonMsg').textContent=tonOverlay()?'':'There is nothing on this side yet. Choose the other side or "The whole clothes".'};
async function tonPhoto(f){if(!f)return;$('tonMsg').textContent='Opening the photo…';const url=await fileToURL(f,2400);
 const im=url&&await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=url});
 if(!im){$('tonMsg').textContent='That file is not a picture this browser can open.';return}
 TON.img=im;TON.x=.5;TON.y=im.height>im.width?.55:.5;$('tonBody').hidden=false;tonEmpty();tonDraw()}
async function tonOpen(){mokDlgs();await fontsReady();TON.ov={};$('tonDlg').hidden=false;$('tonClose').focus();if(TON.img)tonEmpty();tonDraw()}
function tonWire(){
 for(const id of['tonCam','tonFile'])$(id).addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';tonPhoto(f)});
 $('tonSide').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;TON.sd=b.dataset.s;$('tonSide').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));tonEmpty();tonDraw()});
 $('tonWhat').addEventListener('change',e=>{TON.what=e.target.value==='clothes'?'clothes':'design';if(TON.what==='clothes'&&TON.w<.5)TON.w=.6;$('tonSz').value=Math.round(TON.w*100);tonEmpty();tonDraw()});
 $('tonSz').addEventListener('input',e=>{TON.w=e.target.value/100;tonDraw()});
 $('tonRot').addEventListener('input',e=>{TON.rot=+e.target.value;tonDraw()});
 $('tonBl').addEventListener('input',e=>{TON.bl=+e.target.value;tonDraw()});
 const cvs=$('tonC'),pts=new Map();let pd=0;
 const pos=e=>{const r=cvs.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
 cvs.addEventListener('pointerdown',e=>{try{cvs.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,pos(e));if(pts.size===2){const[a,b]=[...pts.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1])}});
 cvs.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const n=pos(e);
  if(pts.size===1){TON.x=clamp(TON.x+n[0]-p[0],0,1);TON.y=clamp(TON.y+n[1]-p[1],0,1)}
  pts.set(e.pointerId,n);if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd&&d)TON.w=clamp(TON.w*d/pd,.05,1.5);pd=d;$('tonSz').value=Math.round(TON.w*100)}tonDraw()});
 const up=e=>{pts.delete(e.pointerId);pd=0};cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
 cvs.addEventListener('wheel',e=>{e.preventDefault();TON.w=clamp(TON.w*(1-e.deltaY*.001),.05,1.5);$('tonSz').value=Math.round(TON.w*100);tonDraw()},{passive:false});
 $('tonSave').onclick=async()=>{const c=tonRender(2400);if(c)saveBlob('try-on.png',await blobOf(c))};
 $('tonClose').onclick=()=>{$('tonDlg').hidden=true;$('tonBtn').focus()};
 $('tonDlg').addEventListener('click',e=>{if(e.target===$('tonDlg'))$('tonClose').click()})}
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;for(const id of['mokDlg','tonDlg'])if($(id)&&!$(id).hidden){e.preventDefault();$(id.replace('Dlg','Close')).click()}});
$('mokBtn').onclick=mokOpen;$('tonBtn').onclick=tonOpen;

