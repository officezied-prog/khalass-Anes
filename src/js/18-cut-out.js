/* ---------- cut out a part of a picture (LSO) ----------
   The designer draws around the part to keep (Draw around, Points, Snap to edges, Magic tap, Brush add / erase; Keep or
   Remove, so a second shape adds more or makes a hole). The cut stays on the layer as
   L.lso = {src, out, sw, sh, box, shapes, feather, grow, inv[, bg]}: src = the original picture (kept in the project),
   out = the cut picture made from it (the cut is "live" only while the layer still shows that picture), box = the part
   in pixels of the original (sw x sh), and every shape uses 0..1 of its width and height, so "Edit the cut" opens the
   shapes again on the original.
   The window works on a copy of at most 2048 px (1536 on phones). Done builds the mask at the picture's full size in
   tiles (shapes are drawn exactly, Magic tap areas are scaled up smoothly), copies the pixels inside as they are, makes
   the rest see-through and writes the PNG here row by row (lossless), so a big picture never needs one huge canvas. */
const LSO={wmax:2048,wmaxT:1536,shapes:300,pts:60000,tile:4096,R:240,auto:150,tolK:1.6,vec:4096,prev:1.1e6,add:'#1d8cf0',sub:'#e5484d'};
let lsoS=null,lsoRet=null,lsoChipId=null,lsoChipT=0;const lsoPref={tool:'free',br:28,tol:30,all:false,view:'pic'};
const lsoOkId=v=>typeof v==='string'&&/^[\w.:-]{1,64}$/.test(v);
const lsoHas=id=>lsoOkId(id)&&Object.prototype.hasOwnProperty.call(assets,id)&&typeof assets[id]==='string';
const lsoCoarse=()=>{try{return matchMedia('(pointer:coarse)').matches}catch(e){return false}};
function lsoN(v,a,b){return typeof v==='number'&&Number.isFinite(v)?Math.min(b,Math.max(a,v)):null}
/* one shape, checked and rounded: poly {p:[x,y,…]}, brush {r,p} (r = radius / picture width), magic {x,y,tol,all} */
function lsoShape(s){if(!s||typeof s!=='object'||Array.isArray(s))return null;const op=s.op==='sub'?'sub':s.op==='add'?'add':null;if(!op)return null;
 if(s.t==='magic'){const x=lsoN(s.x,0,1),y=lsoN(s.y,0,1),t=lsoN(s.tol,0,100);return x===null||y===null||t===null?null:{t:'magic',op,x,y,tol:Math.round(t),all:s.all===true}}
 if(s.t!=='poly'&&s.t!=='brush')return null;const p=s.p;if(!Array.isArray(p)||p.length<2||p.length%2||p.length>LSO.pts)return null;
 const q=new Array(p.length);for(let i=0;i<p.length;i++){const v=lsoN(p[i],-1,2);if(v===null)return null;q[i]=Math.round(v*1e5)/1e5}
 if(s.t==='poly')return q.length>=6?{t:'poly',op,p:q}:null;
 const r=lsoN(s.r,1e-6,.5);return r===null?null:{t:'brush',op,r:Math.round(r*1e6)/1e6||1e-6,p:q}}
/* a whole cut (from a project file, undo, History or this window): null when it cannot be used */
function lsoClean(v){if(!v||typeof v!=='object'||Array.isArray(v)||!lsoHas(v.src)||!lsoOkId(v.out)||v.out===v.src)return null;
 const sw=lsoN(v.sw,1,1e5),sh=lsoN(v.sh,1,1e5),b=Array.isArray(v.box)&&v.box.length===4?v.box.map(n=>lsoN(n,0,1e5)):null;
 if(!sw||!sh||!b||b.includes(null))return null;const W0=Math.round(sw),H0=Math.round(sh),box=b.map(Math.round);
 if(box[2]<1||box[3]<1||box[0]+box[2]>W0||box[1]+box[3]>H0)return null;
 const shapes=[];let n=0;for(const s of Array.isArray(v.shapes)?v.shapes.slice(0,LSO.shapes):[]){const c=lsoShape(s);if(!c)continue;n+=c.p?c.p.length:2;if(n>LSO.pts)break;shapes.push(c)}
 const inv=v.inv===true;if(!shapes.length&&!inv)return null;const fe=lsoN(v.feather,0,10),gr=lsoN(v.grow,-25,25),
  o={src:v.src,out:v.out,sw:W0,sh:H0,box,shapes,feather:fe===null?0:Math.round(fe*2)/2,grow:gr===null?0:Math.round(gr),inv};
 if(v.bg==='edges')o.bg='edges';return o}
/* the cut of a layer, only while the layer still shows the picture that the cut made (another tool may have changed it) */
function lsoLive(L){const v=L&&typeof L==='object'&&L.kind==='image'&&!L.stk?L.lso:null;return v&&typeof v==='object'&&v.out===L.asset&&lsoHas(v.src)&&Array.isArray(v.box)&&Array.isArray(v.shapes)?v:null}
/* restore() (undo, redo, History, open project): every cut is checked. A cut whose original picture is not there can no
   longer be edited, so only its link is dropped (the cut picture itself stays on the clothes) */
function lsoRestore(o){for(const L of S.layers){if(!L||typeof L!=='object'||!Object.prototype.hasOwnProperty.call(L,'lso'))continue;
  let v=null;try{v=L.kind==='image'&&!L.stk?lsoClean(L.lso):null}catch(e){}
  if(v&&(v.out===L.asset||lsoHas(v.out)))L.lso=v;else delete L.lso}
 lsoChipHide();const s=lsoS;
 if(s){const L=S.layers.find(l=>l&&l.id===s.id);if(!L||L.kind!=='image'||L.asset!==s.a0){if(s.busy)s.busy.stop=true;lsoClose();toast('The design changed, so the cutting window was closed.')}}}
/* the original pictures of the cut parts that are on the clothes: saved with the project (lsoUsed) and kept by History (hvRefs, wrapped below) */
function lsoRefs(ls){const r=[];if(Array.isArray(ls))for(const L of ls){const v=L&&typeof L==='object'?L.lso:null;if(v&&typeof v==='object'&&lsoOkId(v.src)&&v.out===L.asset&&!r.includes(v.src))r.push(v.src)}return r}
function lsoUsed(used){try{for(const id of lsoRefs(S.layers))if(lsoHas(id))used.add(id)}catch(e){console.warn('cut out',e)}}

/* ----- the Picture panel and the offer next to a new picture ----- */
function lsoSync(){const L=cur(),b=$('lsoBox');if(!b)return;const ok=!!(L&&L.kind==='image'&&!L.stk);b.hidden=!ok;
 if(lsoChipId&&(!L||L.id!==lsoChipId))lsoChipHide();if(!ok)return;
 const v=lsoLive(L);$('lsoGo').hidden=!!v;$('lsoEdRow').hidden=!v;$('lsoSave').hidden=!v;
 $('lsoNote').textContent=v?`This is a part cut out of a bigger picture (${v.box[2]} × ${v.box[3]} px, full quality). The whole picture is kept in your project, so you can change the cut.`:'Keep only one part of this picture: draw around it and the rest becomes see-through. The part keeps its full quality.'}
function lsoOffer(L){if(!L||L.kind!=='image'||L.stk||!S.layers.includes(L)||!$('lsoDlg').hidden)return;const c=$('lsoChip');if(!c)return;
 lsoChipId=L.id;c.hidden=false;lsoChipPos();clearTimeout(lsoChipT);lsoChipT=setTimeout(lsoChipHide,15000)}
function lsoChipPos(){const c=$('lsoChip');if(!c||c.hidden)return;const L=S.layers.find(l=>l.id===lsoChipId);if(!L||L.side!==side||!L.visible){lsoChipHide();return}
 const er=ed.getBoundingClientRect(),wr=ew.getBoundingClientRect(),k=er.width/W;if(!(k>0)||!wr.width){lsoChipHide();return}
 const{bh}=rotBox(L),cw=c.offsetWidth,ch=c.offsetHeight,top=er.top-wr.top,left=er.left-wr.left;let y=top+(L.y+bh/2)*k+8;if(y+ch>wr.height-6)y=top+(L.y-bh/2)*k-ch-8;
 c.style.left=clamp(left+L.x*k-cw/2,6,Math.max(6,wr.width-cw-6))+'px';c.style.top=clamp(y,6,Math.max(6,wr.height-ch-6))+'px'}
function lsoChipHide(){const c=$('lsoChip');if(c)c.hidden=true;lsoChipId=null;clearTimeout(lsoChipT)}

/* ----- where a picture sits on the clothes ----- */
/* the size of the copy the app draws for a layer (at most 1600 px) */
function lsoBm(L){let b=null;try{b=procImage(L)}catch(e){}return b&&b.width>0&&b.height>0?{bw:b.width,bh:b.height}:null}
/* the full size of a picture. A drawing made of shapes (SVG) has no pixels of its own: it is cut at about 4096 px */
function lsoDims(id,im){im=im||imgOf(id);if(!im)return null;const nw=im.naturalWidth||im.width,nh=im.naturalHeight||im.height;if(!(nw>0&&nh>0))return null;
 const vec=/^data:image\/svg\+xml/i.test(String(assets[id]||'')),k=vec?clamp(LSO.vec/Math.max(nw,nh),1,16):1;return{nw,nh,vec,W0:Math.max(1,Math.round(nw*k)),H0:Math.max(1,Math.round(nh*k))}}
/* in pixels of the layer's original picture (W0 x H0): pixel (cx,cy) is at the layer's middle; sx, sy = clothes pixels per picture pixel */
function lsoFrame(L,W0,H0){const z=lsoBm(L);if(!z)return null;const v=lsoLive(L);
 if(v){const ux=W0/v.sw,uy=H0/v.sh,bw=v.box[2]*ux,bh=v.box[3]*uy;return{cx:v.box[0]*ux+bw/2,cy:v.box[1]*uy+bh/2,sx:L.scale*z.bw/bw,sy:L.scale*z.bh/bh}}
 return{cx:W0/2,cy:H0/2,sx:L.scale*z.bw/W0,sy:L.scale*z.bh/H0}}
/* the middle and size for a layer that shows the part `box` of that picture with the picture `id`, so nothing moves */
function lsoPut(L,fr,box,id){const z=lsoBm({...IMG0,asset:id});if(!z)return null;const u=(box[0]+box[2]/2-fr.cx)*fr.sx*(L.flip?-1:1),v=(box[1]+box[3]/2-fr.cy)*fr.sy,r=(+L.rot||0)*DEG;
 return{x:L.x+u*Math.cos(r)-v*Math.sin(r),y:L.y+u*Math.sin(r)+v*Math.cos(r),scale:(fr.sx*box[2]/z.bw+fr.sy*box[3]/z.bh)/2}}
/* "Whole picture again": the original picture comes back exactly where it was (Undo cuts it again) */
async function lsoWhole(){const L=cur(),v=lsoLive(L);if(!v){lsoSync();toast('The whole picture is not in this project any more.');return}
 const im=imgOf(v.src)||await loadAsset(v.src),d=im&&lsoDims(v.src,im);if(!d||cur()!==L||lsoLive(L)!==v){toast('The whole picture could not be opened.');return}
 const fr=lsoFrame(L,d.W0,d.H0),pl=fr&&lsoPut(L,fr,[0,0,d.W0,d.H0],v.src);if(!pl){toast('The whole picture could not be opened.');return}
 L.asset=v.src;if(v.bg==='edges'&&L.bg==='none')L.bg='edges';delete L.lso;L.x=pl.x;L.y=pl.y;L.scale=pl.scale;L._k1=L._key=null;commit();dirty(L.side);syncAll();redrawEd();toast('The whole picture is back. Undo brings the cut part back.')}
/* the cut part as a file of its own (the same PNG the project keeps) */
async function lsoSavePart(){const L=cur(),v=lsoLive(L),u=v?assets[L.asset]:null;if(typeof u!=='string'||!/^data:image\/png;base64,/.test(u)){toast('This part cannot be saved as a file.');return}
 try{await saveBlob(`cut-part-${v.box[2]}x${v.box[3]}px.png`,new Blob([b64buf(u.slice(u.indexOf(',')+1))],{type:'image/png'}))}catch(e){console.error(e);toast('The file could not be made.')}}

/* ----- the cutting window ----- */
/* opens the window for a picture layer (the layer, its id, or the selected one). Promise<boolean>: true when it is open and ready */
function lsoOpen(L,from){
 if(typeof L==='string'){const id=L;L=S.layers.find(l=>l&&l.id===id)||null}else L=L||cur();if(lsoS)return Promise.resolve(false);
 if(!L||L.kind!=='image'||!S.layers.includes(L)){toast('Pick a picture on the clothes first.');return Promise.resolve(false)}
 if(L.stk){toast('Stickers are drawn by the app, so they cannot be cut. Use your own picture instead.');return Promise.resolve(false)}
 const v=lsoLive(L),src=v?v.src:L.asset;if(!lsoHas(src)){toast('This picture could not be opened.');return Promise.resolve(false)}
 lsoRet=from&&from.focus?from:document.activeElement;lsoChipHide();const d=$('lsoDlg'),c=$('lsoC'),P=lsoPref;
 const s=lsoS={id:L.id,a0:L.asset,src,ed:!!v,img:null,vec:false,W0:1,H0:1,nx:1,ny:1,kx:1,ky:1,ww:1,wh:1,work:null,wd:null,wm:null,wmv:-1,ver:0,cost:null,wb:null,wq:null,wire:null,mc:new Map(),ms:null,mi:null,mk:'',
  shapes:v?v.shapes.slice():[],fe:v?v.feather:0,gr:v?v.grow:0,inv:v?v.inv:false,h:[],hp:-1,tool:P.tool,mode:'add',view:P.view,br:P.br,tol:P.tol,all:P.all,
  cur:null,g:null,ptr:new Map(),hov:null,space:false,z:1,zfit:1,fit:true,ox:0,oy:0,dpr:1,c,x:null,T:null,chk:null,hi:null,hiT:0,infT:0,raf:0,busy:null,ready:false,lastMagic:null};
 $('lsoAsk').hidden=true;$('lsoRep').checked=true;$('lsoAll').checked=s.all;$('lsoBr').value=s.br;$('lsoTol').value=s.tol;$('lsoInfo').textContent='';
 $('lsoTtl').textContent=v?'Edit the cut':'Cut out a part';$('lsoRepT').textContent=v?'Replace the part':'Replace this picture';$('lsoAddS').textContent=v?'The part you have now stays too; the new one goes on top of it.':'The whole picture stays too; the part goes on top of it.';
 $('lsoMore').open=!matchMedia('(max-width:760px)').matches;$('lsoGarI').style.background=S.color;
 d.hidden=false;lsoBusy('Getting the picture ready…',null);lsoSyncUI();try{$('lsoCancel').focus()}catch(e){}
 return(async()=>{let img=imgOf(src);if(!img)img=await loadAsset(src);if(lsoS!==s)return false;
  const dm=img&&lsoDims(src,img);if(!dm){lsoClose();toast('This picture could not be opened.');return false}
  await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));await lsoDecode(img);if(lsoS!==s)return false;
  try{const W0=dm.W0,H0=dm.H0,k=Math.min(1,(lsoCoarse()?LSO.wmaxT:LSO.wmax)/Math.max(W0,H0)),ww=Math.max(1,Math.round(W0*k)),wh=Math.max(1,Math.round(H0*k));
   const wc=cv(ww,wh),wx=wc.getContext('2d',{willReadFrequently:true});wx.imageSmoothingEnabled=true;wx.imageSmoothingQuality='high';wx.drawImage(img,0,0,ww,wh);
   Object.assign(s,{img,vec:dm.vec,W0,H0,nx:dm.nw/W0,ny:dm.nh/H0,ww,wh,kx:ww/W0,ky:wh/H0,work:wc,wd:wx.getImageData(0,0,ww,wh)})}
  catch(e){console.error(e);lsoClose();toast('This picture is too big for this device. Try a smaller copy of it.');return false}
  s.x=c.getContext('2d');s.T=document.createElement('canvas');s.ready=true;lsoResize(true);lsoHist();lsoBusy(null);lsoSyncUI();lsoInfoSoon();
  try{c.focus({preventScroll:true})}catch(e){}return true})()}
function lsoClose(){const s=lsoS;if(!s)return;lsoS=null;cancelAnimationFrame(s.raf);clearTimeout(s.hiT);clearTimeout(s.infT);clearTimeout(lsoSay.t);
 const d=$('lsoDlg');d.hidden=true;$('lsoAsk').hidden=true;$('lsoBusy').hidden=true;$('lsoSide').inert=false;
 for(const c of[s.work,s.wm,s.T,s.chk,s.ms,s.hi&&s.hi.c])if(c){c.width=0;c.height=0}s.mc.clear();s.wd=s.mi=s.cost=s.wb=s.wq=null;const c=$('lsoC');c.width=c.height=1;
 const ok=x=>x&&x.isConnected&&x.offsetParent!==null&&!d.contains(x),r=[lsoRet,$('lsoGo'),$('lsoEdit')].find(ok);lsoRet=null;if(r)try{r.focus({preventScroll:true})}catch(e){}}
function lsoDirty(){const s=lsoS;return!!s&&(s.hp>0||!!s.cur)}
function lsoCancel(){const s=lsoS;if(!s)return;if(s.busy){s.busy.stop=true;return}
 if(lsoDirty()&&$('lsoAsk').hidden){$('lsoAsk').hidden=false;$('lsoAskKeep').focus();return}lsoClose()}
function lsoBusy(msg,pct){const b=$('lsoBusy');b.hidden=!msg;$('lsoSide').inert=!!msg;if(!msg)return;$('lsoBusyT').textContent=msg;const p=$('lsoProg');if(pct==null)p.removeAttribute('value');else p.value=Math.round(pct);$('lsoStop').hidden=!(lsoS&&lsoS.busy)}
function lsoSay(m){const t=$('lsoTipT');t.textContent=m;clearTimeout(lsoSay.t);lsoSay.t=setTimeout(()=>{if(lsoS)lsoSyncUI()},4500)}

/* ----- window state: tool, mode, view, edge options, its own undo ----- */
function lsoTip(){const s=lsoS,c=s.cur,keep=s.mode!=='sub',n=c&&c.a?c.a.length/2:0,fin=lsoCoarse(),has=s.shapes.length>0||s.inv,ok=' When it looks right, press Done.';
 switch(s.tool){
  case'free':return keep?has?'Draw around another part to add it.'+ok:'Press and draw a line around the part you want to keep. Let go and the line closes by itself.':'Draw around a part to remove it, for example the inside of a ring.';
  case'pts':return n?'Tap the next corner. Tap the first point (or Close the shape) to finish.':keep?has?'Tap the corners of another part to add it.'+ok:'Tap the corners of the part one by one. Straight lines join them.':'Tap the corners of a part to remove it.';
  case'snap':return fin?(n?'Slide your finger slowly along the edge: the line sticks to it. Lift it and go on as often as you like. Tap the first point to finish.':'Put your finger on the edge of the part and slide slowly along the edge: the line sticks to it.')
   :n?'Move slowly along the edge: the line sticks to it. Click to fix a point. Click the first point to finish.':'Click on the edge of the part, then move slowly along the edge: the line sticks to it.';
  case'magic':return keep?has?'Tap another colour area to add it, or change Colour match.'+ok:'Tap a colour area to take it. Then change Colour match to take more or less.':'Tap a colour area to remove it (for example the background).';
  case'badd':return'Paint over the parts you want to keep.'+(has?ok:'');
  case'bsub':return'Paint over the parts you want to remove.'+(has?ok:'');
  default:return fin?'Drag to move the picture. Two fingers move and zoom it with every tool.':'Drag to move the picture. Scroll or use + and − to zoom.'}}
function lsoSyncUI(){const s=lsoS;if(!s)return;
 for(const b of $('lsoTools').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.t===s.tool);
 const br=s.tool==='badd'||s.tool==='bsub',n=s.cur&&(s.cur.t==='pts'||s.cur.t==='snap')?s.cur.a.length/2:0;
 $('lsoBrR').hidden=!br;$('lsoMagR').hidden=s.tool!=='magic';$('lsoPtR').hidden=!(s.tool==='pts'||s.tool==='snap');$('lsoMode').hidden=br||s.tool==='move';
 for(const b of $('lsoMode').querySelectorAll('button')){const on=b.dataset.m===s.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}
 for(const b of $('lsoView').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===s.view);
 $('lsoFe').value=s.fe;$('lsoFeO').textContent=s.fe?s.fe+' px':'Sharp';$('lsoGr').value=s.gr;$('lsoGrO').textContent=s.gr>0?'+'+s.gr+' px (bigger)':s.gr<0?'−'+(-s.gr)+' px (smaller)':'None';
 $('lsoInv').checked=s.inv;$('lsoBrO').textContent=s.br+' px';$('lsoTolO').textContent=s.tol;$('lsoAll').checked=s.all;
 $('lsoUndo').disabled=s.hp<=0;$('lsoRedo').disabled=s.hp>=s.h.length-1;$('lsoClose').disabled=n<3;$('lsoBack').disabled=!n;$('lsoClear').disabled=!s.shapes.length&&!s.inv;
 clearTimeout(lsoSay.t);$('lsoTipT').textContent=lsoTip();s.c.classList.toggle('lsopan',s.tool==='move'||s.space)}
function lsoTool(t){const s=lsoS;if(!s||s.busy)return;if(s.cur&&t!==s.tool)lsoCloseCur(true);s.tool=lsoPref.tool=t;s.g=null;lsoSyncUI();lsoReq()}
function lsoHist(){const s=lsoS;s.h.splice(s.hp+1);s.h.push({shapes:s.shapes,fe:s.fe,gr:s.gr,inv:s.inv});if(s.h.length>100)s.h.shift();s.hp=s.h.length-1;lsoSyncUI()}
function lsoGo(i){const s=lsoS;if(!s||s.busy||i<0||i>=s.h.length)return;s.cur=null;s.hp=i;const h=s.h[i],lm=h.shapes[h.shapes.length-1];Object.assign(s,{shapes:h.shapes,fe:h.fe,gr:h.gr,inv:h.inv,lastMagic:null});
 /* the last Magic tap stays adjustable after undo/redo; its Colour match is shown again */
 if(lm&&lm.t==='magic'){s.lastMagic=lm;s.tol=lsoPref.tol=lm.tol;s.all=lsoPref.all=lm.all;$('lsoTol').value=s.tol}s.ver++;lsoSyncUI();lsoInfoSoon();lsoReq()}
function lsoUndo(){const s=lsoS;if(!s)return;if(s.cur){s.cur=null;lsoSyncUI();lsoReq();return}lsoGo(s.hp-1)}
function lsoRedo(){const s=lsoS;if(s)lsoGo(s.hp+1)}
function lsoPush(sh){const s=lsoS;if(s.shapes.length>=LSO.shapes||s.shapes.reduce((n,x)=>n+(x.p?x.p.length:2),0)+(sh.p?sh.p.length:2)>LSO.pts){lsoSay('That is the most shapes one cut can have. Press Done, then cut the new picture again if you need more.');return false}
 s.shapes=[...s.shapes,sh];s.ver++;lsoHist();lsoInfoSoon();lsoReq();return true}
function lsoInfoSoon(){const s=lsoS;if(!s)return;clearTimeout(s.infT);s.infT=setTimeout(lsoInfo,250)}
function lsoInfo(){const s=lsoS;if(!s||!s.ready)return;const el=$('lsoInfo'),all=s.vec?'This picture is a drawing made of shapes: the cut part becomes a normal picture.':`The picture is ${s.W0} × ${s.H0} px.`;
 if(!s.shapes.length&&!s.inv){el.textContent='Nothing is chosen yet. '+all;return}
 const b=lsoWBox();if(!b){el.textContent='Nothing is kept: the shapes remove everything. '+all;return}
 el.textContent=`The part will be about ${Math.round(b[2]/s.kx)} × ${Math.round(b[3]/s.ky)} px, at full quality. ${all}`}
/* box of the working mask in working pixels, or null when it is empty */
function lsoWBox(){const s=lsoS,m=lsoWM(),d=m.getContext('2d',{willReadFrequently:true}).getImageData(0,0,s.ww,s.wh).data,w=s.ww,h=s.wh;let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0;y<h;y++){const o=y*w;let a=-1,b=-1;for(let x=0;x<w;x++)if(d[(o+x)*4+3]){a=x;break}if(a<0)continue;for(let x=w-1;x>=a;x--)if(d[(o+x)*4+3]){b=x;break}if(a<x0)x0=a;if(b>x1)x1=b;if(y<y0)y0=y;y1=y}
 return x1<0?null:[x0,y0,x1-x0+1,y1-y0+1]}

/* ----- masks: shapes painted into any canvas (X = x*ax+ox, Y = y*ay+oy, in picture pixels), then the edge ----- */
function lsoBlitA(t,im,kx,ky,ax,ay,ox,oy,smooth){/* draws a raster of the whole picture (kx, ky = its pixels per picture pixel), only the part on the canvas */
 const cw=t.canvas.width,ch=t.canvas.height,iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,sx=Math.max(0,Math.floor(-ox/ax*kx)-2),sy=Math.max(0,Math.floor(-oy/ay*ky)-2),
  ex=Math.min(iw,Math.ceil((cw-ox)/ax*kx)+2),ey=Math.min(ih,Math.ceil((ch-oy)/ay*ky)+2);if(ex<=sx||ey<=sy)return;
 t.imageSmoothingEnabled=smooth!==false;t.drawImage(im,sx,sy,ex-sx,ey-sy,ox+sx/kx*ax,oy+sy/ky*ay,(ex-sx)/kx*ax,(ey-sy)/ky*ay);t.imageSmoothingEnabled=true}
function lsoPaint(t,ax,ay,ox,oy,shapes){const s=lsoS,W0=s.W0,H0=s.H0;t.save();t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='source-over';t.clearRect(0,0,t.canvas.width,t.canvas.height);
 t.fillStyle=t.strokeStyle='#fff';t.lineCap=t.lineJoin='round';
 for(const sh of shapes||s.shapes){t.globalCompositeOperation=sh.op==='sub'?'destination-out':'source-over';const p=sh.p;
  if(sh.t==='poly'){t.beginPath();t.moveTo(p[0]*W0*ax+ox,p[1]*H0*ay+oy);for(let i=2;i<p.length;i+=2)t.lineTo(p[i]*W0*ax+ox,p[i+1]*H0*ay+oy);t.closePath();t.fill('nonzero')}
  else if(sh.t==='brush'){const r=sh.r*W0*ax;t.beginPath();if(p.length<4){t.arc(p[0]*W0*ax+ox,p[1]*H0*ay+oy,r,0,2*Math.PI);t.fill()}else{t.lineWidth=2*r;t.moveTo(p[0]*W0*ax+ox,p[1]*H0*ay+oy);for(let i=2;i<p.length;i+=2)t.lineTo(p[i]*W0*ax+ox,p[i+1]*H0*ay+oy);t.stroke()}}
  else{const m=lsoMagic(sh);if(m)lsoBlitA(t,m,s.kx,s.ky,ax,ay,ox,oy,true)}}
 t.restore()}
/* invert a mask canvas inside the rectangle x0,y0..x1,y1 (the picture) */
function lsoFlip(t,x0,y0,x1,y1){t.save();t.setTransform(1,0,0,1,0,0);t.beginPath();t.rect(x0,y0,x1-x0,y1-y0);t.clip();t.globalCompositeOperation='source-out';t.fillStyle='#fff';t.fillRect(x0,y0,x1-x0,y1-y0);t.restore()}
function lsoAlpha(id){const d=id.data,n=d.length>>2,A=new Uint8ClampedArray(n);for(let i=0;i<n;i++)A[i]=d[i*4+3];return A}
function lsoPutA(id,A){const d=id.data;for(let i=0,n=A.length;i<n;i++){const j=i*4;d[j]=d[j+1]=d[j+2]=255;d[j+3]=A[i]}}
function lsoFlat(A){const u=A[0];for(let i=1,n=A.length;i<n;i++)if(A[i]!==u)return false;return true}
/* outside the picture, the mask repeats its border (so the edge options never eat into the picture's own sides) */
function lsoRep(A,w,h,x0,y0,x1,y1){x0=clamp(Math.round(x0),0,w);x1=clamp(Math.round(x1),0,w);y0=clamp(Math.round(y0),0,h);y1=clamp(Math.round(y1),0,h);if(x1<=x0||y1<=y0)return;
 if(x0>0||x1<w)for(let y=y0;y<y1;y++){const r=y*w,a=A[r+x0],b=A[r+x1-1];A.fill(a,r,r+x0);A.fill(b,r+x1,r+w)}
 for(let y=0;y<y0;y++)A.copyWithin(y*w,y0*w,y0*w+w);for(let y=y1;y<h;y++)A.copyWithin(y*w,(y1-1)*w,y1*w)}
/* smooth edge: sigma = feather / 2. Three box blurs (close to a Gaussian), or one small 3-tap blur for a very light feather */
function lsoBoxes(sig){const n=3,wI=Math.sqrt(12*sig*sig/n+1);let wl=Math.floor(wI);if(wl%2===0)wl--;const wu=wl+2,m=Math.round((12*sig*sig-n*wl*wl-4*n*wl-3*n)/(-4*wl-4)),r=[];for(let i=0;i<n;i++)r.push(((i<m?wl:wu)-1)/2);return r}
function lsoBlurR(sig){return sig<.12?0:sig<.9?1:lsoBoxes(sig).reduce((a,b)=>a+b,0)}
function lsoMargin(g,fe){return Math.ceil(Math.abs(g))+3+lsoBlurR(fe/2)}
function lsoEdge(A,w,h,g,fe){if(Math.abs(g)>=.5)lsoGrow(A,w,h,g);if(fe/2>=.12)lsoBlur(A,w,h,fe/2)}
/* grow or shrink by g pixels: exact distances (Felzenszwalb), with a soft one-pixel edge */
function lsoGrow(A,w,h,g){const n=w*h,F=new Float64Array(n),up=g>0,r=Math.abs(g);let any=false,all=true;
 for(let i=0;i<n;i++){const f=up?A[i]>=128:A[i]<128;F[i]=f?0:1e10;if(f)any=true;else all=false}if(!any||all)return;lsoEdt(F,w,h);
 if(up){for(let i=0;i<n;i++){const t=(r+1-Math.sqrt(F[i]))*255;if(t>A[i])A[i]=t}}else{for(let i=0;i<n;i++){const t=(Math.sqrt(F[i])-r)*255;if(t<A[i])A[i]=t}}}
function lsoEdt(F,w,h){const m=Math.max(w,h),f=new Float64Array(m),d=new Float64Array(m),v=new Int32Array(m),z=new Float64Array(m+1);
 for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=F[y*w+x];lsoEdt1(f,d,v,z,h);for(let y=0;y<h;y++)F[y*w+x]=d[y]}
 for(let y=0;y<h;y++){const o=y*w;for(let x=0;x<w;x++)f[x]=F[o+x];lsoEdt1(f,d,v,z,w);for(let x=0;x<w;x++)F[o+x]=d[x]}}
function lsoEdt1(f,d,v,z,n){let k=0;v[0]=0;z[0]=-Infinity;z[1]=Infinity;
 for(let q=1;q<n;q++){let r=v[k],s=((f[q]+q*q)-(f[r]+r*r))/(2*q-2*r);while(s<=z[k]){k--;r=v[k];s=((f[q]+q*q)-(f[r]+r*r))/(2*q-2*r)}k++;v[k]=q;z[k]=s;z[k+1]=Infinity}
 k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=(q-r)*(q-r)+f[r]}}
function lsoBlur(A,w,h,sig){const n=w*h;let a=Float32Array.from(A),b=new Float32Array(n);
 if(sig<.9){const e=Math.min(.3,sig*sig/2),c=1-2*e;for(let y=0;y<h;y++){const o=y*w;for(let x=0;x<w;x++)b[o+x]=c*a[o+x]+e*(a[o+(x?x-1:0)]+a[o+(x<w-1?x+1:x)])}
  for(let y=0;y<h;y++){const o=y*w,u=y?o-w:o,d=y<h-1?o+w:o;for(let x=0;x<w;x++)A[o+x]=c*b[o+x]+e*(b[u+x]+b[d+x])}return}
 for(const r of lsoBoxes(sig)){if(r<1)continue;lsoBoxH(a,b,w,h,r);lsoBoxV(b,a,w,h,r)}for(let i=0;i<n;i++)A[i]=a[i]}
function lsoBoxH(s,t,w,h,r){const k=1/(2*r+1);for(let y=0;y<h;y++){const o=y*w,L=w-1;let acc=r*s[o];for(let x=0;x<r;x++)acc+=s[o+Math.min(x,L)];
 for(let x=0;x<w;x++){acc+=s[o+Math.min(x+r,L)];t[o+x]=acc*k;acc-=s[o+Math.max(x-r,0)]}}}
function lsoBoxV(s,t,w,h,r){const k=1/(2*r+1),L=h-1;for(let x=0;x<w;x++){let acc=r*s[x];for(let y=0;y<r;y++)acc+=s[Math.min(y,L)*w+x];
 for(let y=0;y<h;y++){acc+=s[Math.min(y+r,L)*w+x];t[y*w+x]=acc*k;acc-=s[Math.max(y-r,0)*w+x]}}}
/* the edge options on the part x,y,w,h of a mask canvas (pic = the picture's rectangle on it, null = the whole canvas).
   On screen a big part is worked out on a smaller copy, so the sliders stay quick; Done never does that */
function lsoEdgeRect(t,x,y,w,h,g,fe,pic){x=Math.max(0,Math.floor(x));y=Math.max(0,Math.floor(y));w=Math.min(t.canvas.width-x,Math.ceil(w));h=Math.min(t.canvas.height-y,Math.ceil(h));if(w<1||h<1)return;
 const f=Math.min(1,Math.sqrt(LSO.prev/(w*h))),sw=f<1?Math.max(1,Math.round(w*f)):w,sh=f<1?Math.max(1,Math.round(h*f)):h;let c=null,u=t,px=x,py=y;
 if(f<1){c=cv(sw,sh);u=c.getContext('2d',{willReadFrequently:true});u.drawImage(t.canvas,x,y,w,h,0,0,sw,sh);px=py=0}
 const id=u.getImageData(px,py,sw,sh),A=lsoAlpha(id),fx=sw/w,fy=sh/h;if(pic)lsoRep(A,sw,sh,(pic[0]-x)*fx,(pic[1]-y)*fy,(pic[2]-x)*fx,(pic[3]-y)*fy);
 lsoEdge(A,sw,sh,g*fx,fe*fx);lsoPutA(id,A);u.putImageData(id,px,py);
 if(c){t.save();t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='source-over';t.imageSmoothingEnabled=true;t.clearRect(x,y,w,h);t.drawImage(c,0,0,sw,sh,x,y,w,h);t.restore();c.width=c.height=0}}
/* the mask at the working size (with the edge options scaled to it): used on screen, for the size note and to find the box */
function lsoWM(){const s=lsoS;if(s.wm&&s.wmv===s.ver)return s.wm;if(!s.wm)s.wm=cv(s.ww,s.wh);const t=s.wm.getContext('2d',{willReadFrequently:true}),g=s.gr*s.kx,fe=s.fe*s.kx;lsoPaint(t,s.kx,s.ky,0,0);
 if(s.inv)lsoFlip(t,0,0,s.ww,s.wh);
 if(Math.abs(g)>=.5||fe/2>=.12){const e=lsoEst(s,true);if(e)lsoEdgeRect(t,e[0]*s.kx-2,e[1]*s.ky-2,(e[2]-e[0])*s.kx+4,(e[3]-e[1])*s.ky+4,g,fe,null)}
 s.wmv=s.ver;return s.wm}
/* Magic tap: the colour area around a point (or that colour everywhere), found on the working copy. Each area is kept as
   one bit per pixel with its box; one shared canvas shows the area that is being painted */
function lsoMagicB(sh){const s=lsoS,k=[sh.x,sh.y,sh.tol,sh.all?1:0].join('|');let m=s.mc.get(k);if(m){s.mc.delete(k);s.mc.set(k,m);return m}if(!s.wd)return null;
 const w=s.ww,h=s.wh,d=s.wd.data,sx=clamp(Math.floor(sh.x*w),0,w-1),sy=clamp(Math.floor(sh.y*h),0,h-1),i0=(sy*w+sx)*4,r0=d[i0],g0=d[i0+1],b0=d[i0+2],a0=d[i0+3],t=sh.tol*LSO.tolK,t2=9*t*t,ta=Math.max(16,t),clear=a0<16;
 const ok=i=>{const j=i*4,a=d[j+3];if(clear)return a<=ta;if(Math.abs(a-a0)>ta)return false;const dr=d[j]-r0,dg=d[j+1]-g0,db=d[j+2]-b0;return 2*dr*dr+4*dg*dg+3*db*db<=t2};
 const n=w*h,out=new Uint8Array(n);
 if(sh.all){for(let i=0;i<n;i++)if(ok(i))out[i]=1}
 else{const st=new Int32Array(n);let q=0;const i=sy*w+sx;st[q++]=i;out[i]=1;
  while(q){const i=st[--q],x=i%w;if(x>0&&!out[i-1]&&ok(i-1)){out[i-1]=1;st[q++]=i-1}if(x<w-1&&!out[i+1]&&ok(i+1)){out[i+1]=1;st[q++]=i+1}if(i>=w&&!out[i-w]&&ok(i-w)){out[i-w]=1;st[q++]=i-w}if(i<n-w&&!out[i+w]&&ok(i+w)){out[i+w]=1;st[q++]=i+w}}}
 const B=new Uint8Array((n+7)>>3);let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0,i=0;y<h;y++){let any=false;for(let x=0;x<w;x++,i++)if(out[i]){B[i>>3]|=1<<(i&7);if(x<x0)x0=x;if(x>x1)x1=x;any=true}if(any){if(y<y0)y0=y;y1=y}}
 m={k,B,box:x1<0?null:[x0,y0,x1-x0+1,y1-y0+1]};s.mc.set(k,m);if(s.mc.size>40)s.mc.delete(s.mc.keys().next().value);return m}
function lsoMagic(sh){const s=lsoS,m=lsoMagicB(sh);if(!m||!m.box)return null;if(s.ms&&s.mk===m.k)return s.ms;const w=s.ww,h=s.wh,n=w*h;
 if(!s.ms){s.ms=cv(w,h);s.mi=s.ms.getContext('2d').createImageData(w,h)}
 const D=new Uint32Array(s.mi.data.buffer),B=m.B;for(let i=0;i<n;i++)D[i]=B[i>>3]>>(i&7)&1?0xFFFFFFFF:0;
 s.ms.getContext('2d').putImageData(s.mi,0,0);s.mk=m.k;return s.ms}

/* ----- Snap to edges: the cheapest path along strong edges (intelligent scissors), on the working copy ----- */
function lsoCost(){const s=lsoS;if(s.cost)return s.cost;const w=s.ww,h=s.wh,d=s.wd.data,G=new Float32Array(w*h),W4=w*4,hist=new Uint32Array(1024);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4;let best=0;for(let c=0;c<4;c++){const j=i+c,a=d[j-W4-4],b=d[j-W4],e=d[j-W4+4],l=d[j-4],r=d[j+4],f=d[j+W4-4],g=d[j+W4],k=d[j+W4+4];
   const gx=e+2*r+k-a-2*l-f,gy=f+2*g+k-a-2*b-e,m=gx*gx+gy*gy;if(m>best)best=m}const v=Math.sqrt(best);G[y*w+x]=v;hist[Math.min(1023,v>>1)]++}
 let tot=0,p=1023;const lim=w*h*.02;for(;p>0;p--){tot+=hist[p];if(tot>=lim)break}const top=Math.max(40,p*2),C=new Uint8Array(w*h);
 for(let i=0;i<w*h;i++){const g=1-Math.min(1,G[i]/top);C[i]=1+Math.round(40*g*g)}return s.cost=C}
function lsoWire(sx,sy){const s=lsoS,C=lsoCost(),w=s.ww,h=s.wh,R=LSO.R,x0=Math.max(0,sx-R),y0=Math.max(0,sy-R),x1=Math.min(w-1,sx+R),y1=Math.min(h-1,sy+R),ww=x1-x0+1,hh=y1-y0+1,n=ww*hh;
 let B=s.wb;if(!B||B.n<n)B=s.wb={n,dist:new Int32Array(n),prev:new Int32Array(n),done:new Uint8Array(n)};const dist=B.dist,prev=B.prev,done=B.done;dist.fill(2147483647,0,n);prev.fill(-1,0,n);done.fill(0,0,n);
 const NB=41*14+1,Q=s.wq||(s.wq=Array.from({length:NB},()=>[]));for(const q of Q)q.length=0;const DX=[-1,0,1,-1,1,-1,0,1],DY=[-1,-1,-1,0,0,1,1,1],DW=[14,10,14,10,10,14,10,14];
 const st=(sy-y0)*ww+(sx-x0);dist[st]=0;Q[0].push(st);let cnt=1,cur=0;
 while(cnt>0){const q=Q[cur%NB];while(q.length){const i=q.pop();cnt--;if(done[i]||dist[i]!==cur)continue;done[i]=1;const ix=i%ww,iy=(i-ix)/ww;
   for(let k=0;k<8;k++){const nx=ix+DX[k],ny=iy+DY[k];if(nx<0||ny<0||nx>=ww||ny>=hh)continue;const j=ny*ww+nx;if(done[j])continue;const nd=cur+C[(ny+y0)*w+nx+x0]*DW[k];if(nd<dist[j]){dist[j]=nd;prev[j]=i;Q[nd%NB].push(j);cnt++}}}cur++}
 s.wire={x0,y0,ww,hh,sx,sy}}
function lsoTrace(tx,ty){const s=lsoS,W=s.wire;if(!W)return[];tx=clamp(Math.round(tx),W.x0,W.x0+W.ww-1);ty=clamp(Math.round(ty),W.y0,W.y0+W.hh-1);
 const xs=[],ys=[],prev=s.wb.prev;let i=(ty-W.y0)*W.ww+(tx-W.x0),g=W.ww*W.hh;while(i>=0&&g-->0){const x=i%W.ww;xs.push(x+W.x0);ys.push((i-x)/W.ww+W.y0);i=prev[i]}
 const out=[];for(let k=xs.length-1;k>=0;k--)out.push(xs[k],ys[k]);return out}
function lsoWpt(p){const s=lsoS;return[clamp(Math.floor(p.x*s.kx),0,s.ww-1),clamp(Math.floor(p.y*s.ky),0,s.wh-1)]}
/* the strongest edge a few screen pixels around the finger or mouse */
function lsoSnapAt(p){const s=lsoS,C=lsoCost(),[x,y]=lsoWpt(p),r=clamp(Math.round(7*s.dpr/s.z*s.kx),0,6);let bx=x,by=y,bc=1e9;
 for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=s.ww||Y>=s.wh||dx*dx+dy*dy>r*r)continue;const c=C[Y*s.ww+X]*4+dx*dx+dy*dy;if(c<bc){bc=c;bx=X;by=Y}}return[bx,by]}
function lsoSrcPts(wp){const s=lsoS,o=[];for(let i=0;i<wp.length;i+=2)o.push((wp[i]+.5)/s.kx,(wp[i+1]+.5)/s.ky);return o}
function lsoSnapStart(wp){const s=lsoS;s.cur={t:'snap',op:s.mode,a:lsoSrcPts(wp),w0:wp.slice(),live:[],lw:[],anc:[2]};lsoWire(wp[0],wp[1])}
function lsoSnapLive(p){const s=lsoS,c=s.cur;if(!c||c.t!=='snap')return;const tp=lsoSnapAt(p);let path=lsoTrace(tp[0],tp[1]),k=0;
 /* a long live line is fixed up to 60% of the way, and the edge search starts again from there (it keeps sticking as you go round) */
 while(path.length/2>LSO.auto&&k++<30){const m=Math.floor(path.length/2*.6)*2;c.a.push(...lsoSrcPts(path.slice(2,m+2)));c.anc.push(c.a.length);lsoWire(path[m],path[m+1]);path=lsoTrace(tp[0],tp[1])}
 c.lw=path;c.live=lsoSrcPts(path)}
function lsoSnapCommit(p){const s=lsoS,c=s.cur;lsoSnapLive(p);const w=c.lw;if(w.length>=4){c.a.push(...lsoSrcPts(w.slice(2)));c.anc.push(c.a.length);lsoWire(w[w.length-2],w[w.length-1])}c.live=[];c.lw=[]}
function lsoNearFirst(c,p,touch){const s=lsoS,d=Math.hypot((c.a[0]-p.x)*s.z,(c.a[1]-p.y)*s.z);return d<(touch?24:13)*s.dpr}
/* a line that went all the way round and was let go on its first point closes by itself */
function lsoSnapRound(c,p,touch){const s=lsoS,a=c.a;if(a.length<60||!lsoNearFirst(c,p,touch))return false;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(let i=0;i<a.length;i+=2){if(a[i]<x0)x0=a[i];if(a[i]>x1)x1=a[i];if(a[i+1]<y0)y0=a[i+1];if(a[i+1]>y1)y1=a[i+1]}return Math.min(x1-x0,y1-y0)*s.z>40*s.dpr}

/* ----- finishing shapes ----- */
function lsoSmooth(a,n){let p=a;const m=p.length/2;if(m<5)return p.slice();for(let k=0;k<n;k++){const q=new Array(p.length);for(let i=0;i<m;i++){const j=(i+m-1)%m,l=(i+1)%m;q[2*i]=(p[2*j]+2*p[2*i]+p[2*l])/4;q[2*i+1]=(p[2*j+1]+2*p[2*i+1]+p[2*l+1])/4}p=q}return p}
/* extra points on long straight bits (a quick stroke), so smoothing only rounds the line a little and never cuts corners off */
function lsoDense(a,step){const m=a.length/2,o=[];if(!(step>0))return a.slice();for(let i=0;i<m;i++){const x=a[2*i],y=a[2*i+1],j=(i+1)%m,dx=a[2*j]-x,dy=a[2*j+1]-y,n=Math.min(400,Math.floor(Math.hypot(dx,dy)/step));o.push(x,y);for(let k=1;k<=n;k++)o.push(x+dx*k/(n+1),y+dy*k/(n+1))}return o}
function lsoRdp(a,eps){const m=a.length/2;if(m<=3||!(eps>0))return a.slice();const keep=new Uint8Array(m);keep[0]=keep[m-1]=1;const st=[0,m-1];
 while(st.length){const e=st.pop(),b=st.pop(),ax=a[2*b],ay=a[2*b+1],dx=a[2*e]-ax,dy=a[2*e+1]-ay,L=Math.hypot(dx,dy)||1e-9;let md=0,mi=-1;
  for(let i=b+1;i<e;i++){const d=Math.abs((a[2*i]-ax)*dy-(a[2*i+1]-ay)*dx)/L;if(d>md){md=d;mi=i}}if(mi>=0&&md>eps){keep[mi]=1;st.push(b,mi,mi,e)}}
 const o=[];for(let i=0;i<m;i++)if(keep[i])o.push(a[2*i],a[2*i+1]);return o}
function lsoNorm(a){const s=lsoS,o=new Array(a.length);for(let i=0;i<a.length;i+=2){o[i]=Math.round(clamp(a[i]/s.W0,-1,2)*1e5)/1e5;o[i+1]=Math.round(clamp(a[i+1]/s.H0,-1,2)*1e5)/1e5}return o}
function lsoAddPoly(a,op,eps){const s=lsoS;let p=eps>0?lsoRdp(a,eps):a;if(p.length<6)return false;let ar=0;for(let i=0,m=p.length/2;i<m;i++){const j=(i+1)%m;ar+=p[2*i]*p[2*j+1]-p[2*j]*p[2*i+1]}
 if(Math.abs(ar)/2*s.z*s.z<20*s.dpr*s.dpr){lsoSay('That shape is too small. Draw a bigger line around the part.');return false}return lsoPush({t:'poly',op,p:lsoNorm(p)})}
/* close the shape being drawn with Points or Snap to edges (quiet: switching tools keeps a shape with 3 points or more) */
function lsoCloseCur(quiet){const s=lsoS,c=s.cur;if(!c)return;s.cur=null;
 if(c.t==='pts'){if(c.a.length>=6)lsoAddPoly(c.a,c.op,0);else if(!quiet)lsoSay('Tap at least 3 points.')}
 else if(c.t==='snap'){const a=c.a.slice(),W=s.wire;if(W&&a.length>=4){const[fx,fy]=c.w0;if(fx>=W.x0&&fy>=W.y0&&fx<W.x0+W.ww&&fy<W.y0+W.hh){const p=lsoTrace(fx,fy);a.push(...lsoSrcPts(p.slice(2,-2)))}}
  if(a.length>=6)lsoAddPoly(lsoSmooth(a,1),c.op,.45/s.kx);else if(!quiet)lsoSay('Go further round the part first.')}
 lsoSyncUI();lsoReq()}
function lsoBackPt(){const s=lsoS,c=s.cur;if(!c||!(c.t==='pts'||c.t==='snap'))return;
 if(c.t==='pts'){c.a.splice(-2);if(!c.a.length)s.cur=null}
 else{/* back to the previous fixed point */if(c.anc.length<=1)s.cur=null;else{c.anc.pop();c.a.length=c.anc[c.anc.length-1];const n=c.a.length;lsoWire(...lsoWpt({x:c.a[n-2],y:c.a[n-1]}))}c.live=[];c.lw=[]}
 lsoSyncUI();lsoReq()}

/* ----- the view: zoom, move, draw ----- */
function lsoResize(first){const s=lsoS;if(!s||!s.ready)return;const st=$('lsoStage'),r=st.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
 if(!first&&w===s.c.width&&h===s.c.height&&dpr===s.dpr)return;const k=dpr/s.dpr;
 s.dpr=dpr;s.c.width=w;s.c.height=h;s.T.width=w;s.T.height=h;s.chk=null;s.hi=null;
 const pad=20*dpr;s.zfit=Math.max(1e-5,Math.min((w-2*pad)/s.W0,(h-2*pad)/s.H0));
 /* a view that shows the whole picture keeps doing that; a view the designer chose stays where it is (the panel grows and shrinks with the tool) */
 if(first||s.fit){s.fit=true;s.z=s.zfit;s.ox=(w-s.W0*s.z)/2;s.oy=(h-s.H0*s.z)/2}else{s.z=lsoZC(s.z*k);s.ox*=k;s.oy*=k}lsoViewed()}
function lsoZC(z){const s=lsoS;return clamp(z,s.zfit*.5,Math.max(s.zfit*2,16*s.dpr))}
function lsoZoomAt(f,X,Y){const s=lsoS,nz=lsoZC(s.z*f),k=nz/s.z;s.ox=X-(X-s.ox)*k;s.oy=Y-(Y-s.oy)*k;s.z=nz;s.fit=false;lsoViewed()}
function lsoZoomC(f){const s=lsoS;if(s&&s.ready)lsoZoomAt(f,s.c.width/2,s.c.height/2)}
function lsoFit(){const s=lsoS;if(!s||!s.ready)return;s.fit=true;s.z=s.zfit;s.ox=(s.c.width-s.W0*s.z)/2;s.oy=(s.c.height-s.H0*s.z)/2;lsoViewed()}
function lsoViewed(){const s=lsoS,w=s.c.width,h=s.c.height,m=40*s.dpr,pw=s.W0*s.z,ph=s.H0*s.z;s.ox=clamp(s.ox,Math.min(m-pw,(w-pw)/2),Math.max(w-m,(w-pw)/2));s.oy=clamp(s.oy,Math.min(m-ph,(h-ph)/2),Math.max(h-m,(h-ph)/2));
 $('lsoZv').textContent=Math.round(s.z/s.dpr*100)+'%';$('lsoZo').disabled=s.z<=s.zfit*.5+1e-9;$('lsoZi').disabled=s.z>=Math.max(s.zfit*2,16*s.dpr)-1e-9;lsoReq()}
function lsoReq(){const s=lsoS;if(s&&!s.raf)s.raf=requestAnimationFrame(lsoDraw)}
const lsoVK=s=>[s.ver,s.z,s.ox,s.oy,s.c.width,s.c.height].join();
/* when zoomed in further than the working copy, the mask on screen is made again at screen size once the view is still */
function lsoHiSoon(){const s=lsoS;clearTimeout(s.hiT);s.hiT=setTimeout(lsoHiMake,160)}
function lsoHiMake(){const s=lsoS;if(!s||!s.ready||s.busy||s.g)return;const key=lsoVK(s);if(s.hi&&s.hi.key===key||!(s.z>s.kx*1.15))return;
 const w=s.c.width,h=s.c.height,g=s.gr*s.z,fe=s.fe*s.z,edge=Math.abs(g)>=.5||fe/2>=.12,m=edge?lsoMargin(g,fe):0,W2=w+2*m,H2=h+2*m;if(W2*H2>12e6)return;
 const T=m?cv(W2,H2):null,c=s.hi&&s.hi.c&&s.hi.c.width===w&&s.hi.c.height===h?s.hi.c:cv(w,h),t=(T||c).getContext('2d',{willReadFrequently:true}),pic=[s.ox+m,s.oy+m,s.ox+m+s.W0*s.z,s.oy+m+s.H0*s.z];
 lsoPaint(t,s.z,s.z,s.ox+m,s.oy+m);if(s.inv)lsoFlip(t,pic[0],pic[1],pic[2],pic[3]);
 if(T){lsoEdgeRect(t,0,0,W2,H2,g,fe,pic);const x=c.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,w,h);x.drawImage(T,-m,-m);T.width=T.height=0}
 s.hi={key,c};lsoReq()}
function lsoMaskOn(t){const s=lsoS;if(s.hi&&s.hi.key===lsoVK(s)){t.drawImage(s.hi.c,0,0);return}lsoBlitA(t,lsoWM(),s.kx,s.ky,s.z,s.z,s.ox,s.oy,true);if(s.z>s.kx*1.15)lsoHiSoon()}
function lsoPic(t){const s=lsoS;if(s.z>s.kx*1.15)lsoBlitA(t,s.img,s.nx,s.ny,s.z,s.z,s.ox,s.oy,s.vec||s.z<3);else lsoBlitA(t,s.work,s.kx,s.ky,s.z,s.z,s.ox,s.oy,true)}
function lsoDraw(){const s=lsoS;if(!s)return;s.raf=0;if(!s.ready)return;const c=s.c,V=s.x,w=c.width,h=c.height,d=s.dpr,has=s.shapes.length>0||s.inv,v=s.view,px=s.ox,py=s.oy,pw=s.W0*s.z,ph=s.H0*s.z;
 V.setTransform(1,0,0,1,0,0);V.globalCompositeOperation='source-over';V.globalAlpha=1;V.clearRect(0,0,w,h);
 if(v!=='pic'){if(v==='chk'){if(!s.chk){const k=Math.round(10*d),t=cv(2*k,2*k),tx=t.getContext('2d');tx.fillStyle='#ffffff';tx.fillRect(0,0,2*k,2*k);tx.fillStyle='#cfcfcf';tx.fillRect(0,0,k,k);tx.fillRect(k,k,k,k);s.chk=t}V.fillStyle=V.createPattern(s.chk,'repeat')}
  else V.fillStyle=v==='gar'?S.color:v==='blk'?'#000':'#fff';V.fillRect(0,0,w,h)}
 if(v==='pic'||!has){V.globalAlpha=v==='pic'?1:.28;lsoPic(V);V.globalAlpha=1;
  if(v==='pic'&&has){const T=s.T,U=T.getContext('2d');U.globalCompositeOperation='source-over';U.clearRect(0,0,w,h);U.fillStyle='rgba(10,10,14,.66)';U.fillRect(px,py,pw,ph);U.globalCompositeOperation='destination-out';lsoMaskOn(U);U.globalCompositeOperation='source-over';V.drawImage(T,0,0)}}
 else{const T=s.T,U=T.getContext('2d');U.globalCompositeOperation='source-over';U.clearRect(0,0,w,h);lsoPic(U);U.globalCompositeOperation='destination-in';lsoMaskOn(U);U.globalCompositeOperation='source-over';V.drawImage(T,0,0)}
 /* the picture's border, the shapes' outlines, the shape being drawn, the brush */
 V.lineWidth=d;V.setLineDash([4*d,4*d]);V.strokeStyle=v==='blk'?'rgba(255,255,255,.45)':'rgba(0,0,0,.35)';V.strokeRect(px-.5*d,py-.5*d,pw+d,ph+d);V.setLineDash([]);
 const P=(a,i)=>[a[i]*s.z+px,a[i+1]*s.z+py],path=(a,close)=>{V.beginPath();for(let i=0;i<a.length;i+=2){const[X,Y]=P(a,i);i?V.lineTo(X,Y):V.moveTo(X,Y)}if(close)V.closePath()};
 for(const sh of s.shapes)if(sh.t==='poly'){const a=sh.p.map((n,i)=>n*(i%2?s.H0:s.W0));path(a,true);V.lineWidth=2.5*d;V.strokeStyle='rgba(0,0,0,.6)';V.stroke();V.lineWidth=1.2*d;V.setLineDash(sh.op==='sub'?[3*d,3*d]:[6*d,4*d]);V.strokeStyle=sh.op==='sub'?LSO.sub:'#fff';V.stroke();V.setLineDash([])}
 const c0=s.cur,col=c0&&c0.op==='sub'?LSO.sub:LSO.add,touch=!!(s.g&&s.g.touch);
 if(c0&&c0.t==='brush'){V.save();V.globalAlpha=.45;V.strokeStyle=V.fillStyle=col;V.lineCap=V.lineJoin='round';V.lineWidth=2*c0.r*s.z;path(c0.a,false);if(c0.a.length<4){const[X,Y]=P(c0.a,0);V.beginPath();V.arc(X,Y,c0.r*s.z,0,7);V.fill()}else V.stroke();V.restore()}
 else if(c0&&c0.a&&c0.a.length){const a=c0.a.slice();if(c0.t==='snap'&&c0.live.length)a.push(...c0.live.slice(2));else if(c0.t==='pts'&&s.hov&&!touch)a.push(s.hov.x,s.hov.y);
  path(a,c0.t==='free');V.lineCap=V.lineJoin='round';V.lineWidth=4*d;V.strokeStyle='rgba(255,255,255,.9)';V.stroke();V.lineWidth=2*d;V.strokeStyle=col;V.stroke();
  if(c0.t==='pts'||c0.t==='snap'){const near=s.hov&&c0.a.length>=6&&lsoNearFirst(c0,s.hov,touch);for(let i=0;i<(c0.t==='pts'?c0.a.length:2);i+=2){const[X,Y]=P(c0.a,i),r=(i?4:near?9:6)*d;V.beginPath();V.arc(X,Y,r,0,7);V.fillStyle=i?col:near?'#2fb35a':'#fff';V.fill();V.lineWidth=2*d;V.strokeStyle=i?'#fff':col;V.stroke()}}}
 if(s.hov&&(s.tool==='badd'||s.tool==='bsub')&&!touch){const r=s.br/2*d;V.beginPath();V.arc(s.hov.X,s.hov.Y,r,0,7);V.lineWidth=3*d;V.strokeStyle='rgba(0,0,0,.55)';V.stroke();V.lineWidth=1.4*d;V.strokeStyle=s.tool==='bsub'?LSO.sub:'#fff';V.stroke()}}

/* ----- pointer: one finger or the mouse uses the tool; two fingers, the middle button, Space or Move move the view ----- */
function lsoPt(e){const s=lsoS,r=s.c.getBoundingClientRect(),X=(e.clientX-r.left)*s.dpr,Y=(e.clientY-r.top)*s.dpr;return{X,Y,x:(X-s.ox)/s.z,y:(Y-s.oy)/s.z}}
function lsoGestCancel(){const s=lsoS,g=s.g;if(!g||g.m!=='tool')return;const c=s.cur;if(c&&(c.t==='free'||c.t==='brush'))s.cur=null;else if(c&&c.t==='snap'){if(g.fresh)s.cur=null;else{c.live=[];c.lw=[]}}s.g=null;lsoSyncUI();lsoReq()}
function lsoDown(e){const s=lsoS;if(!s||!s.ready||s.busy)return;if(e.pointerType==='mouse'&&e.button>1)return;e.preventDefault();
 try{s.c.focus({preventScroll:true})}catch(_){}const p=lsoPt(e);s.ptr.set(e.pointerId,p);try{s.c.setPointerCapture(e.pointerId)}catch(_){}
 if(s.ptr.size>=2){lsoGestCancel();const[a,b]=[...s.ptr.values()];s.g={m:'pinch',d:Math.hypot(b.X-a.X,b.Y-a.Y)||1,cx:(a.X+b.X)/2,cy:(a.Y+b.Y)/2};return}
 if(e.button===1||s.space||s.tool==='move'){s.g={m:'pan',id:e.pointerId,X:p.X,Y:p.Y};s.c.classList.add('lsodrag');return}
 s.g={m:'tool',id:e.pointerId,X0:p.X,Y0:p.Y,p0:p,moved:false,touch:e.pointerType!=='mouse'};s.hov=p;const t=s.tool;
 if(t==='free')s.cur={t:'free',op:s.mode,a:[p.x,p.y]};
 else if(t==='badd'||t==='bsub')s.cur={t:'brush',op:t==='bsub'?'sub':'add',r:s.br/2*s.dpr/s.z,a:[p.x,p.y]};
 lsoReq()}
function lsoMove(e){const s=lsoS;if(!s||!s.ready)return;const p=lsoPt(e);if(s.ptr.has(e.pointerId))s.ptr.set(e.pointerId,p);const g=s.g;
 if(g&&g.m==='pinch'){if(s.ptr.size<2)return;const[a,b]=[...s.ptr.values()],dd=Math.hypot(b.X-a.X,b.Y-a.Y)||1,cx=(a.X+b.X)/2,cy=(a.Y+b.Y)/2,nz=lsoZC(s.z*dd/g.d),k=nz/s.z;
  s.ox=cx-(g.cx-s.ox)*k;s.oy=cy-(g.cy-s.oy)*k;s.z=nz;s.fit=false;g.d=dd;g.cx=cx;g.cy=cy;lsoViewed();return}
 if(g&&g.m==='dead')return;
 if(g&&g.m==='pan'){if(g.id!==e.pointerId)return;s.ox+=p.X-g.X;s.oy+=p.Y-g.Y;s.fit=false;g.X=p.X;g.Y=p.Y;lsoViewed();return}
 s.hov=p;
 if(g&&g.m==='tool'){if(g.id!==e.pointerId)return;if(!g.moved&&Math.hypot(p.X-g.X0,p.Y-g.Y0)>(g.touch?12:5)*s.dpr)g.moved=true;const c=s.cur;
  const pts=e.getCoalescedEvents?e.getCoalescedEvents().map(lsoPt):[p];if(!pts.length)pts.push(p);
  if(c&&c.t==='free'){const a=c.a,min=1.5*s.dpr/s.z;for(const q of pts){if(Math.hypot(q.x-a[a.length-2],q.y-a[a.length-1])>=min)a.push(q.x,q.y)}}
  else if(c&&c.t==='brush'){const a=c.a,min=Math.max(c.r/4,.5);for(const q of pts){if(Math.hypot(q.x-a[a.length-2],q.y-a[a.length-1])>=min)a.push(q.x,q.y)}}
  else if(s.tool==='snap'&&g.moved){if(!s.cur){lsoSnapStart(lsoSnapAt(g.p0));g.fresh=true}lsoSnapLive(p)}
  if(s.cur&&s.cur.a&&s.cur.a.length>LSO.pts){s.cur=null;s.g=null;lsoSay('That line is too long. Let go now and then go on in shorter pieces.');lsoSyncUI()}
  lsoReq();return}
 if(s.tool==='snap'&&s.cur&&e.pointerType!=='touch')lsoSnapLive(p);lsoReq()}
function lsoUp(e){const s=lsoS;if(!s)return;s.ptr.delete(e.pointerId);const g=s.g;
 if(g&&(g.m==='pinch'||g.m==='dead')){s.g=s.ptr.size?{m:'dead'}:null;if(!s.g)lsoViewed();return}
 if(g&&g.m==='pan'){if(g.id===e.pointerId){s.g=null;s.c.classList.remove('lsodrag');lsoViewed()}return}
 if(!g||g.m!=='tool'||g.id!==e.pointerId)return;if(e.type==='pointercancel'){lsoGestCancel();return}s.g=null;
 const p=lsoPt(e),t=s.tool,c=s.cur;
 if(c&&c.t==='free'){s.cur=null;if(c.a.length>=6)lsoAddPoly(lsoSmooth(lsoDense(c.a,3*s.dpr/s.z),2),c.op,.6*s.dpr/s.z)}
 else if(c&&c.t==='brush'){s.cur=null;const a=c.a.length>=6?lsoRdp(c.a,Math.max(.3,c.r*.08)):c.a;lsoPush({t:'brush',op:c.op,r:Math.round(c.r/s.W0*1e6)/1e6||1e-6,p:lsoNorm(a)})}
 else if(t==='pts'){if(!g.moved){let k=s.cur;if(!k||k.t!=='pts')k=s.cur={t:'pts',op:s.mode,a:[]};if(k.a.length>=6&&lsoNearFirst(k,p,g.touch))lsoCloseCur();else k.a.push(p.x,p.y)}}
 else if(t==='magic'){if(!g.moved){if(p.x<0||p.y<0||p.x>=s.W0||p.y>=s.H0)lsoSay('Tap on the picture.');else{const sh={t:'magic',op:s.mode,x:Math.round(p.x/s.W0*1e5)/1e5,y:Math.round(p.y/s.H0*1e5)/1e5,tol:s.tol,all:s.all};if(lsoMagicB(sh)&&lsoPush(sh))s.lastMagic=sh}}}
 else if(t==='snap'){if(g.moved&&s.cur){lsoSnapCommit(p);if(lsoSnapRound(s.cur,p,g.touch))lsoCloseCur()}else if(!g.moved){if(!s.cur)lsoSnapStart(lsoSnapAt(p));else if(s.cur.a.length>=6&&lsoNearFirst(s.cur,p,g.touch))lsoCloseCur();else lsoSnapCommit(p)}}
 if(e.pointerType==='touch')s.hov=null;lsoSyncUI();lsoReq()}

/* ----- Done: build the part at full size and put it on the clothes ----- */
/* a pause for the browser (drawing, the Stop button). A message channel is not slowed down when the page is in the background, as timers are */
const lsoYQ=[],lsoYC=typeof MessageChannel==='function'?new MessageChannel():null;if(lsoYC)lsoYC.port1.onmessage=()=>{const r=lsoYQ.shift();if(r)r()};
function lsoYield(){return new Promise(r=>{if(lsoYC){lsoYQ.push(r);lsoYC.port2.postMessage(0)}else setTimeout(r,0)})}
/* a big photo is unpacked by the browser in the background, so the page does not stop while it does that */
async function lsoDecode(im){try{if(im&&im.decode)await im.decode()}catch(e){}}
function lsoStopped(job){if(job.stop||!lsoS)throw'stop'}
/* in a long job: a pause about every 50 ms, and the place where Stop takes effect */
async function lsoBreath(job){lsoStopped(job);if(performance.now()-job.t>50){await lsoYield();job.t=performance.now();lsoStopped(job)}}
/* zlib data for the PNG: the browser's own compressor, or stored blocks when there is none (bigger file, same pixels) */
function lsoZ(){const out=[];if(typeof CompressionStream==='function'){try{const cs=new CompressionStream('deflate'),w=cs.writable.getWriter(),r=cs.readable.getReader();
  const rd=(async()=>{for(;;){const{value,done}=await r.read();if(done)break;out.push(value)}})();rd.catch(()=>{});return{out,write:u=>w.write(u),end:async()=>{await w.close();await rd},drop:()=>{out.length=0;w.abort().catch(()=>{});r.cancel().catch(()=>{})}}}catch(e){out.length=0}}
 let a=1,b=0;out.push(new Uint8Array([120,1]));
 return{out,write:async u=>{for(let i=0;i<u.length;i+=65535){const n=Math.min(65535,u.length-i),hd=new Uint8Array([0,n&255,n>>8,~n&255,(~n>>8)&255]);out.push(hd,u.slice(i,i+n))}for(let i=0;i<u.length;i++){a+=u[i];b+=a;if((i&4095)===4095){a%=65521;b%=65521}}a%=65521;b%=65521},
  end:async()=>{const t=new Uint8Array(9);t.set([1,0,0,255,255]);new DataView(t.buffer).setUint32(5,(b*65536+a)>>>0);out.push(t)},drop:()=>{out.length=0}}}
function lsoCrc(u,c){let T=lsoCrc.t;if(!T){T=lsoCrc.t=new Uint32Array(256);for(let n=0;n<256;n++){let k=n;for(let j=0;j<8;j++)k=k&1?0xEDB88320^(k>>>1):k>>>1;T[n]=k>>>0}}for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return c}
function lsoChunk(type,data){const n=data.length,b=new Uint8Array(12+n),dv=new DataView(b.buffer);dv.setUint32(0,n);for(let i=0;i<4;i++)b[4+i]=type.charCodeAt(i);b.set(data,8);dv.setUint32(8+n,(lsoCrc(b.subarray(4,8+n),0xFFFFFFFF)^0xFFFFFFFF)>>>0);return b}
async function lsoPng(w,h,z,job){const ih=new Uint8Array(13),dv=new DataView(ih.buffer);dv.setUint32(0,w);dv.setUint32(4,h);ih[8]=8;ih[9]=6;
 const parts=[new Uint8Array([137,80,78,71,13,10,26,10]),lsoChunk('IHDR',ih)];let acc=[],n=0;const fl=()=>{if(!n)return;const b=new Uint8Array(n);let o=0;for(const u of acc){b.set(u,o);o+=u.length}parts.push(lsoChunk('IDAT',b));acc=[];n=0};
 for(let i=0;i<z.out.length;i++){const u=z.out[i];z.out[i]=null;acc.push(u);n+=u.length;if(n>=1<<20){fl();await lsoBreath(job)}}fl();z.out.length=0;parts.push(lsoChunk('IEND',new Uint8Array(0)));return new Blob(parts,{type:'image/png'})}
/* a first guess of the part's box in picture pixels [x0,y0,x1,y1]: the shapes to keep, grown by the edge options (raw: as if not inverted) */
function lsoEst(s,raw){const W0=s.W0,H0=s.H0;if(s.inv&&!raw)return[0,0,W0,H0];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add=(a,b,c,d)=>{x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,c);y1=Math.max(y1,d)};
 for(const sh of s.shapes){if(sh.op!=='add')continue;if(sh.t==='magic'){const m=lsoMagicB(sh),b=m&&m.box;if(b)add((b[0]-1)/s.kx,(b[1]-1)/s.ky,(b[0]+b[2]+1)/s.kx,(b[1]+b[3]+1)/s.ky);continue}
  const r=sh.t==='brush'?sh.r*W0:0;for(let i=0;i<sh.p.length;i+=2){const x=sh.p[i]*W0,y=sh.p[i+1]*H0;add(x-r,y-r,x+r,y+r)}}
 if(x1<x0)return null;const m=lsoMargin(Math.max(0,s.gr),s.fe)+2;x0=Math.max(0,Math.floor(x0-m));y0=Math.max(0,Math.floor(y0-m));x1=Math.min(W0,Math.ceil(x1+m));y1=Math.min(H0,Math.ceil(y1+m));return x1>x0&&y1>y0?[x0,y0,x1,y1]:null}
async function lsoMake(s,job,say){const W0=s.W0,H0=s.H0,e=lsoEst(s);if(!e)return null;const bx=e[0],by=e[1],bw=e[2]-bx,bh=e[3]-by,edge=Math.abs(s.gr)>=.5||s.fe/2>=.12;
 const small=lsoCoarse(),px=(small?2e6:4e6)/(edge?2:1),m=edge?lsoMargin(s.gr,s.fe):0,TW=Math.min(LSO.tile,bw),TH=clamp(Math.floor(px/(TW+2*m))-2*m,Math.max(16,2*m),LSO.tile);
 let M;try{M=new Uint8Array(bw*bh)}catch(err){throw'mem'}
 /* 1: the mask at full size, tile by tile (with a margin so the edge options are exact), and the exact box */
 const T=cv(TW+2*m,Math.min(TH,bh)+2*m),t=T.getContext('2d',{willReadFrequently:true}),nt=Math.ceil(bw/TW)*Math.ceil(bh/TH);let k=0,ex0=bw,ey0=bh,ex1=-1,ey1=-1;
 try{for(let ty=0;ty<bh;ty+=TH)for(let tx=0;tx<bw;tx+=TW){lsoStopped(job);const tw=Math.min(TW,bw-tx),th=Math.min(TH,bh-ty),cw=tw+2*m,ch=th+2*m,ox=-(bx+tx-m),oy=-(by+ty-m);
   lsoPaint(t,1,1,ox,oy);const A=lsoAlpha(t.getImageData(0,0,cw,ch));
   if(lsoFlat(A)){if(s.inv)A.fill(255-A[0])}
   else if(s.inv||edge){lsoRep(A,cw,ch,ox,oy,ox+W0,oy+H0);if(s.inv)for(let i=0;i<A.length;i++)A[i]=255-A[i];if(edge)lsoEdge(A,cw,ch,s.gr,s.fe)}
   for(let y=0;y<th;y++){const r=(y+m)*cw+m,o=(ty+y)*bw+tx;let any=false;for(let x=0;x<tw;x++){const a=A[r+x];M[o+x]=a;if(a){if(!any){any=true;if(tx+x<ex0)ex0=tx+x}if(tx+x>ex1)ex1=tx+x}}if(any){if(ty+y<ey0)ey0=ty+y;if(ty+y>ey1)ey1=ty+y}}
   say('Making the edge at full size…',++k/nt*30);await lsoBreath(job)}}
 finally{T.width=T.height=0}
 if(ex1<0)return null;
 /* 2: the picture's own pixels inside (copied 1:1, never scaled), see-through outside, written as PNG rows */
 const ew=ex1-ex0+1,eh=ey1-ey0+1,X0=bx+ex0,Y0=by+ey0,st=ew*4,CW=Math.min(LSO.tile,ew),RB=clamp(Math.floor((small?1e6:2e6)/ew),1,LSO.tile),z=lsoZ(),ZC=1<<20;await lsoDecode(s.img);lsoStopped(job);
 const P=cv(CW,Math.min(RB,eh)),p=P.getContext('2d',{willReadFrequently:true});let prev=new Uint8Array(st);
 try{for(let ry=0;ry<eh;ry+=RB){lsoStopped(job);const rh=Math.min(RB,eh-ry),row=new Uint8Array(st*rh);
   for(let cx=0;cx<ew;cx+=CW){const cw=Math.min(CW,ew-cx);p.globalCompositeOperation='copy';p.imageSmoothingEnabled=s.vec;p.clearRect(0,0,P.width,P.height);p.drawImage(s.img,(X0+cx)*s.nx,(Y0+ry)*s.ny,cw*s.nx,rh*s.ny,0,0,cw,rh);const d=p.getImageData(0,0,cw,rh).data;
    for(let y=0;y<rh;y++){const mo=(ey0+ry+y)*bw+ex0+cx,so=y*cw*4,dof=y*st+cx*4;for(let x=0;x<cw;x++){const a=M[mo+x];if(!a)continue;const si=so+x*4,di=dof+x*4;row[di]=d[si];row[di+1]=d[si+1];row[di+2]=d[si+2];row[di+3]=a===255?d[si+3]:Math.round(d[si+3]*a/255)}}}
   const out=new Uint8Array((st+1)*rh);for(let y=0;y<rh;y++){const o=y*(st+1),r=y*st,pr=y?row.subarray(r-st,r):prev;out[o]=2;for(let i=0;i<st;i++)out[o+1+i]=row[r+i]-pr[i]}
   prev=row.slice((rh-1)*st);
   for(let o=0;o<out.length;o+=ZC){await z.write(out.subarray(o,Math.min(out.length,o+ZC)));say('Saving the part at full quality…',30+65*(ry+rh*Math.min(1,(o+ZC)/out.length))/eh);await lsoBreath(job)}}
  await z.end();return{blob:await lsoPng(ew,eh,z,job),box:[X0,Y0,ew,eh]}}
 catch(err){try{z.drop()}catch(e){}throw err}
 finally{P.width=P.height=0}}
async function lsoDone(){const s=lsoS;if(!s||!s.ready||s.busy)return;if(s.cur)lsoCloseCur(true);
 if(!s.shapes.length&&!s.inv){lsoSay('Nothing is chosen yet. Draw around the part you want to keep, then press Done.');return}
 const job={stop:false,t:performance.now()},mode=$('lsoAdd').checked?'add':'rep',say=(m,p)=>{if(lsoS===s)lsoBusy(m,p)};s.busy=job;$('lsoAsk').hidden=true;say('Making the cut part…',0);$('lsoStop').focus();
 try{const r=await lsoMake(s,job,say);lsoStopped(job);if(!r){s.busy=null;lsoBusy(null);lsoSay('Nothing is kept: the shapes remove everything. Change them, or press Cancel.');try{s.c.focus()}catch(e){}return}
  say('Putting it on the clothes…',97);const url=await new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=()=>rej(f.error);f.readAsDataURL(r.blob)});lsoStopped(job);
  const id=addAsset(url),im=await loadAsset(id);if(!im){delete imgs[id];delete assets[id];throw'decode'}await lsoDecode(im);if(lsoS!==s)return;
  const off=lsoApply(s,id,r.box,mode);s.busy=null;lsoClose();
  toast((mode==='add'?`The part (${r.box[2]} × ${r.box[3]} px, full quality) was added on top.`:`Cut out: ${r.box[2]} × ${r.box[3]} px at full quality. Undo brings the whole picture back.`)+(off?' Background removal is now off for this part.':''))}
 catch(err){if(lsoS!==s)return;s.busy=null;lsoBusy(null);try{s.c.focus()}catch(e){}if(err==='stop')lsoSay('Stopped. Nothing was changed.');else{console.error(err);lsoSay(err==='mem'?'This part is too big for the memory of this device. Cut a smaller part, or use a smaller copy of the picture.':'The part could not be made. Try again, or cut a smaller part.')}}}
/* puts the cut on the clothes (one undo step). Returns true when "Remove plain background" had to be switched off for the part:
   it works from the picture's sides, which are see-through now */
function lsoApply(s,id,box,mode){const L=S.layers.find(l=>l&&l.id===s.id),v=L?lsoLive(L):null,lso={src:s.src,out:id,sw:s.W0,sh:s.H0,box,shapes:s.shapes.slice(),feather:s.fe,grow:s.gr,inv:s.inv};
 if(!L||L.kind!=='image'||(v?v.src!==s.src:L.asset!==s.src)){const z=lsoBm({...IMG0,asset:id});newLayer({...IMG0,lso,asset:id,scale:z?Math.min(340/z.bw,340/z.bh):.5});return false}
 const fr=lsoFrame(L,s.W0,s.H0),pl=fr&&lsoPut(L,fr,box,id);if(!pl)throw'frame';const off=!v&&L.bg==='edges';if(off||v&&v.bg==='edges')lso.bg='edges';
 if(mode==='add'){const c={...clean(L),asset:id,lso,id:'L'+uid(),x:pl.x,y:pl.y,scale:pl.scale};delete c.kit;delete c.stk;delete c.locked;if(off)c.bg='none';S.layers.splice(S.layers.indexOf(L)+1,0,c);selId=c.id}
 else{L.asset=id;L.lso=lso;L.x=pl.x;L.y=pl.y;L.scale=pl.scale;if(off)L.bg='none';L._k1=L._key=null;selId=L.id}
 commit();dirty(L.side);syncAll();redrawEd();return off}

/* ----- keys: everything stays in the window (the design behind never gets Delete, arrows or Ctrl+Z) ----- */
function lsoTrap(e){const dl=$('lsoDlg'),list=[...dl.querySelectorAll('button,input,canvas[tabindex],summary')].filter(el=>!el.disabled&&!el.closest('[inert]')&&el.getClientRects().length&&!(el.type==='radio'&&!el.checked)),n=list.length;if(!n)return;
 const i=list.indexOf(document.activeElement),go=i<0?(e.shiftKey?n-1:0):e.shiftKey&&i===0?n-1:!e.shiftKey&&i===n-1?0:-1;if(go>=0){e.preventDefault();list[go].focus()}}
function lsoKey(e){e.stopPropagation();const s=lsoS;if(!s)return;const k=e.key,mod=e.ctrlKey||e.metaKey,t=e.target,tag=t&&t.tagName||'';
 if(k==='Tab'){lsoTrap(e);return}
 if(s.busy||!s.ready){if(k==='Escape'){e.preventDefault();if(s.busy)s.busy.stop=true;else lsoClose()}return}
 if(k==='Escape'){e.preventDefault();if(!$('lsoAsk').hidden){$('lsoAsk').hidden=true;try{s.c.focus()}catch(_){}return}if(s.cur){s.cur=null;s.g=null;lsoSyncUI();lsoReq();return}lsoCancel();return}
 if(mod&&(k==='z'||k==='Z')){e.preventDefault();e.shiftKey?lsoRedo():lsoUndo();return}
 if(mod&&(k==='y'||k==='Y')){e.preventDefault();lsoRedo();return}
 if(k==='Enter'){if(tag==='BUTTON'||tag==='SUMMARY')return;e.preventDefault();if(s.cur&&(s.cur.t==='pts'||s.cur.t==='snap')&&s.cur.a.length>=6){lsoCloseCur();return}lsoDone();return}
 if(mod||e.altKey||tag==='INPUT'&&t.type==='range')return;
 const btn=tag==='BUTTON'||tag==='SUMMARY'||tag==='INPUT';
 if(k===' '){if(btn)return;e.preventDefault();if(!s.space){s.space=true;lsoSyncUI()}return}
 if(k==='+'||k==='='){e.preventDefault();lsoZoomC(1.25);return}if(k==='-'||k==='_'){e.preventDefault();lsoZoomC(.8);return}if(k==='0'){e.preventDefault();lsoFit();return}
 if(k==='Backspace'||k==='Delete'){e.preventDefault();lsoBackPt();return}
 if(t===s.c&&/^Arrow/.test(k)){e.preventDefault();const st=(e.shiftKey?160:40)*s.dpr;s.ox+=k==='ArrowLeft'?st:k==='ArrowRight'?-st:0;s.oy+=k==='ArrowUp'?st:k==='ArrowDown'?-st:0;s.fit=false;lsoViewed();return}
 const tl={d:'free',p:'pts',s:'snap',w:'magic',b:'badd',e:'bsub',h:'move'}[k.toLowerCase()];if(tl){e.preventDefault();lsoTool(tl);return}
 if(k.toLowerCase()==='x'&&s.tool!=='move'){e.preventDefault();s.mode=s.mode==='add'?'sub':'add';if(s.cur&&s.cur.t!=='brush')s.cur.op=s.mode;lsoSyncUI();lsoReq()}}

/* ----- set up: the panel box after "Selected picture", the offer next to a new picture, the window's controls ----- */
(()=>{const ip=$('imgProps'),h=ip&&ip.querySelector('h3'),b=$('lsoBox');if(h&&b)h.after(b);else if(ip&&b)ip.prepend(b);const ch=$('lsoChip');if(ch)ew.append(ch);
 $('lsoGo').onclick=e=>lsoOpen(cur(),e.currentTarget);$('lsoEdit').onclick=e=>lsoOpen(cur(),e.currentTarget);$('lsoWhole').onclick=lsoWhole;$('lsoSave').onclick=lsoSavePart;
 $('lsoChipGo').onclick=()=>{const L=S.layers.find(l=>l.id===lsoChipId);lsoChipHide();if(!L)return;if(selId!==L.id)select(L.id);lsoOpen(L,$('lsoGo'))};$('lsoChipX').onclick=lsoChipHide;
 ed.addEventListener('pointerdown',lsoChipHide);window.addEventListener('resize',()=>{if(lsoChipId)lsoChipPos()});
 const c=$('lsoC'),d=$('lsoDlg'),unspace=()=>{const s=lsoS;if(s&&s.space){s.space=false;lsoSyncUI()}};
 c.addEventListener('pointerdown',lsoDown);c.addEventListener('pointermove',lsoMove);c.addEventListener('pointerup',lsoUp);c.addEventListener('pointercancel',lsoUp);
 c.addEventListener('pointerleave',e=>{const s=lsoS;if(s&&!s.g&&e.pointerType==='mouse'){s.hov=null;lsoReq()}});
 c.addEventListener('dblclick',e=>{const s=lsoS;if(!s||!s.cur||!(s.cur.t==='pts'||s.cur.t==='snap'))return;e.preventDefault();const a=s.cur.a;if(s.cur.t==='pts'&&a.length>=8&&Math.hypot((a[a.length-2]-a[a.length-4])*s.z,(a[a.length-1]-a[a.length-3])*s.z)<6*s.dpr)a.splice(-2);lsoCloseCur()});
 c.addEventListener('contextmenu',e=>e.preventDefault());
 c.addEventListener('wheel',e=>{const s=lsoS;if(!s||!s.ready)return;e.preventDefault();const p=lsoPt(e),dy=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*400:e.deltaY;lsoZoomAt(Math.exp(-dy*(e.ctrlKey?.01:.0018)),p.X,p.Y)},{passive:false});
 d.addEventListener('keydown',lsoKey);d.addEventListener('keyup',e=>{e.stopPropagation();if(e.key===' ')unspace()});
 document.addEventListener('keydown',e=>{if(d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();lsoKey(e)},true);
 document.addEventListener('keyup',e=>{if(!d.hidden&&e.key===' ')unspace()},true);window.addEventListener('blur',unspace);
 if(window.ResizeObserver)new ResizeObserver(()=>{if(lsoS&&lsoS.ready)lsoResize()}).observe($('lsoStage'));
 $('lsoTools').addEventListener('click',e=>{const b=e.target.closest('button');if(b)lsoTool(b.dataset.t)});
 $('lsoMode').addEventListener('click',e=>{const b=e.target.closest('button'),s=lsoS;if(!b||!s)return;s.mode=b.dataset.m;if(s.cur&&s.cur.t!=='brush')s.cur.op=s.mode;lsoSyncUI();lsoReq()});
 $('lsoView').addEventListener('click',e=>{const b=e.target.closest('button'),s=lsoS;if(!b||!s)return;s.view=lsoPref.view=b.dataset.v;lsoSyncUI();lsoReq()});
 $('lsoBr').addEventListener('input',e=>{const s=lsoS;if(!s)return;s.br=lsoPref.br=clamp(+e.target.value||28,4,160);$('lsoBrO').textContent=s.br+' px';lsoReq()});
 /* Colour match and "everywhere" change the last Magic tap while it is the last shape (one undo step when the slider is let go) */
 const magic=fin=>{const s=lsoS;if(!s)return;const l=s.lastMagic;if(l&&s.shapes[s.shapes.length-1]===l&&(l.tol!==s.tol||l.all!==s.all)){const n={...l,tol:s.tol,all:s.all};s.shapes=[...s.shapes.slice(0,-1),n];s.lastMagic=n;s.ver++;lsoInfoSoon();lsoReq()}
  if(fin&&s.h[s.hp]&&s.h[s.hp].shapes!==s.shapes)lsoHist()};
 $('lsoTol').addEventListener('input',e=>{const s=lsoS;if(!s)return;s.tol=lsoPref.tol=clamp(Math.round(+e.target.value||0),0,100);$('lsoTolO').textContent=s.tol;magic(false)});
 $('lsoTol').addEventListener('change',()=>magic(true));
 $('lsoAll').addEventListener('change',e=>{const s=lsoS;if(!s)return;s.all=lsoPref.all=e.target.checked;magic(true)});
 const edge=(id,key,lo,hi,fin)=>$(id).addEventListener(fin?'change':'input',e=>{const s=lsoS;if(!s)return;const v=clamp(+e.target.value||0,lo,hi);if(!fin){s[key]=v;s.ver++;lsoSyncUI();lsoInfoSoon();lsoReq()}else{const h=s.h[s.hp];if(!h||h.fe!==s.fe||h.gr!==s.gr)lsoHist()}});
 edge('lsoFe','fe',0,10,false);edge('lsoFe','fe',0,10,true);edge('lsoGr','gr',-25,25,false);edge('lsoGr','gr',-25,25,true);
 $('lsoInv').addEventListener('change',e=>{const s=lsoS;if(!s)return;s.inv=e.target.checked;s.ver++;lsoHist();lsoInfoSoon();lsoReq()});
 $('lsoClose').onclick=()=>lsoCloseCur();$('lsoBack').onclick=lsoBackPt;
 $('lsoClear').onclick=()=>{const s=lsoS;if(!s||!s.shapes.length&&!s.inv)return;s.cur=null;s.shapes=[];s.inv=false;s.lastMagic=null;s.ver++;lsoHist();lsoInfoSoon();lsoReq();lsoSay('Cleared. Undo brings the shapes back.')};
 $('lsoUndo').onclick=lsoUndo;$('lsoRedo').onclick=lsoRedo;$('lsoCancel').onclick=lsoCancel;$('lsoDone').onclick=lsoDone;
 $('lsoAskKeep').onclick=()=>{$('lsoAsk').hidden=true;try{$('lsoC').focus()}catch(e){}};$('lsoAskGo').onclick=lsoClose;
 $('lsoZi').onclick=()=>lsoZoomC(1.25);$('lsoZo').onclick=()=>lsoZoomC(.8);$('lsoFit').onclick=lsoFit;$('lsoStop').onclick=()=>{const s=lsoS;if(s&&s.busy)s.busy.stop=true}})();
{const lsoSP=syncProps;syncProps=function(){lsoSP();try{lsoSync()}catch(e){console.warn('cut out',e)}}}
{const lsoAI=addImageURL;addImageURL=async function(...a){const L=await lsoAI(...a);if(L)setTimeout(()=>{try{lsoOffer(L)}catch(e){}},60);return L}}
/* History keeps (and brings back) the original picture of every cut part */
{const lsoHR=hvRefs;hvRefs=function(st){const r=lsoHR(st);try{for(const id of lsoRefs(st&&st.layers))if(!r.includes(id))r.push(id)}catch(e){}return r}}
