/* ---------- glue between colour panels, print methods and stickers ----------
   pckLumAt: how light the clothes are under one part (0 dark .. 1 light). With colour panels it is the darkest panel colour the part
   lies on (the checks warn about dark cloth), so "Check before printing" judges a part against the panel it is on, not against colour 1.
   Panels holding under 4% of the part are ignored; a part too small to measure uses the panel under its middle. */
function pckLumAt(sd,L){const base=pckGarLum(sd),g=G[sd],b=S.blk,fl=b&&g&&g.blk&&g.blk.P&&g.blk.P.fills;if(!fl||!L)return base;
 try{const lm=[base,lum01(b.c2),lum01(b.c3)],w=128,h=160,c=cv(w,h),x=c.getContext('2d',{willReadFrequently:true});
  x.setTransform(w/W,0,0,h/H,0,0);drawLayers(x,sd,1,1,L);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-in';x.drawImage(g.mask,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,n=[0,0,0];let t=0;
  for(let i=3;i<d.length;i+=4)if(d[i]>100){const p=(i-3)/4;n[blkAt(fl,(p%w+.5)*W/w,(Math.floor(p/w)+.5)*H/h)]++;t++}
  if(!t){n[blkAt(fl,L.x,L.y)]++;t=1}
  let v=1;for(let i=0;i<3;i++)if(n[i]>=Math.max(1,t*.04))v=Math.min(v,lm[i]);return v}catch(e){return base}}
/* a word of a badge kit whose frame is a cut sticker or a patch (same method, frame with a border) is printed or embroidered on that frame:
   it is not cut out letter by letter, and the frame already carries the seam warning */
function pmKitOn(L){if(!L||!L.kit||L.kind!=='text'||pmEdge(L)!=='none')return false;const m=pmM(L);if(m!=='pnc'&&m!=='pat')return false;
 return S.layers.some(o=>o!==L&&o.kit===L.kit&&o.kind==='image'&&o.visible&&o.side===L.side&&pmM(o)===m&&pmEdge(o)!=='none')}
/* the panel colour where a new sticker lands on the side in view (the spot stkPlace uses); null = colour 1 or no panels */
function stkGar(){try{const b=S.blk,g=G[side],pa=paNow(side),fl=b&&g&&g.blk&&g.blk.P&&g.blk.P.fills;if(!fl||!pa)return null;
 const i=blkAt(fl,pa.x+pa.w/2,pa.y+pa.h*.3);return i===1?b.c2:i===2?b.c3:null}catch(e){return null}}
/* same sums as dpiNote: the picture's own pixels per inch at the printed size */
function pckDpi(L,s){const im=imgOf(L.asset);if(!im||!s)return 0;const nw=im.naturalWidth||im.width,nh=im.naturalHeight||im.height,src=nw*Math.min(1,3200/Math.max(nw,nh)),inch=dims(L).w/s/2.54;return inch>0?src/inch:0}
/* letter height in mm (capitals are about 0.7 of the font size) */
function pckMm(L){const s=G[L.side]&&G[L.side].s;return s?0.7*L.size*(L.scale||1)/s*10:0}
/* share of the ink that is soft and see-through (shadows, glows, faded edges); thin anti-aliased edges are ignored.
   Small text is looked at on a bigger copy, so the smoothing of its edges is not mistaken for soft parts. */
function pckSoft(L){try{const b1=bitmap(L);if(!b1||!b1.width||!b1.height)return 0;const c0=pckSoftC.get(b1);if(c0!=null)return c0;
 let b=b1;if(L.kind==='text'){const q=Math.min(6,120/Math.max(1,(L.size||40)*(L.scale||1)),2400/Math.max(b1.width,b1.height));if(q>1.2){const bq=bitmap(L,q);if(bq&&bq.width&&bq.height)b=bq}}
 const k=Math.min(1,800/Math.max(b.width,b.height)),w=Math.max(1,Math.round(b.width*k)),h=Math.max(1,Math.round(b.height*k)),c=cv(w,h),x=c.getContext('2d');x.drawImage(b,0,0,w,h);
 const d=x.getImageData(0,0,w,h).data,sa=p=>{const a=d[p*4+3];return a>26&&a<229};let ink=0,sf=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=j*w+i,a=d[p*4+3];if(a<=26)continue;ink++;if(a<229&&i>0&&j>0&&i<w-1&&j<h-1&&sa(p-1)&&sa(p+1)&&sa(p-w)&&sa(p+w))sf++}
 const v=ink?sf/ink:0;pckSoftC.set(b1,v);return v}catch(e){return 0}}
/* rough number of separate ink colours on one side (similar shades merged, tiny specks ignored) */
function pckInks(sd){try{const g=G[sd];if(!g)return 0;const w=320,h=400,c=cv(w,h),x=c.getContext('2d'),q=w/W;x.setTransform(q,0,0,q,0,0);pmFlat(()=>drawLayers(x,sd,1,1));x.setTransform(1,0,0,1,0,0);
 x.globalCompositeOperation='destination-in';x.drawImage(g.mask,0,0,w,h);x.globalCompositeOperation='source-over';
 const d=x.getImageData(0,0,w,h).data,hist=new Map();let n=0;
 for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;n++;const k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|d[i+2]>>4;hist.set(k,(hist.get(k)||0)+1)}
 if(n<40)return 0;const cl=[];
 for(const[k,c0]of[...hist].filter(e=>e[1]>=n*.003).sort((a,b)=>b[1]-a[1])){const r=(k>>8&15)*17,gg=(k>>4&15)*17,b=(k&15)*17;let hit=null;
  for(const o of cl)if((o.r-r)**2+(o.g-gg)**2+(o.b-b)**2<2304){hit=o;break}if(hit)hit.n+=c0;else cl.push({r,g:gg,b,n:c0})}
 return cl.filter(o=>o.n>=n*.015).length}catch(e){return 0}}
/* the best print method for the chosen fabric (sublimation only on light clothes) */
function pckBest(){const f=fabOf(S.fabric);if(!f)return null;const lt=pckGarLum('front')>=.72;let b=null,bv=0;
 for(const m of['dtg','dtf','scr','emb','htv','sub']){if(m==='sub'&&!lt)continue;const v=f.pm[m]|0;if(v>bv){b=m;bv=v}}return b}
function pckAltInk(){const f=fabOf(S.fabric);if(!f)return null;const m=(f.pm.dtf|0)>(f.pm.dtg|0)?'dtf':'dtg';return(f.pm[m]|0)>0&&m!==S.pm?pckSwitch(m):null}
/* one-click fixes; run() may return a short message for the dialog */
const pckLayer=id=>S.layers.find(o=>o.id===id)||null;
function pckSel(L){if(L.side!==side)setSide(L.side);selId=L.id}
function pckAct(L,a,label){const id=L.id;return{label,run(){const o=pckLayer(id);if(!o)return'';if(o.locked)return'This part is locked. Unlock it in the Layers tab first.';pckSel(o);act(a);return'Done: '+label.toLowerCase()+'.'}}}
function pckEdit(L,label,fn){const id=L.id;return{label,run(){const o=pckLayer(id);if(!o)return'';if(o.locked)return'This part is locked. Unlock it in the Layers tab first.';pckSel(o);fn(o);dirty(o.side);commit();syncAll();return'Done: '+label.toLowerCase()+'.'}}}
function pckSwitch(m){return{label:'Switch to '+pckPMName(m),run(){if(!PM.some(p=>p[0]===m))return'';S.pm=m;commit();syncClothes();return'The print method is now '+pckPMName(m)+'.'}}}
const pckOpenClothes=()=>({label:'Open the Clothes tab',close:true,run(){setTab('clothes')}});
function printCheck(sides=['front','back']){
 sides=(Array.isArray(sides)?sides:[sides]).filter(sd=>sd==='front'||sd==='back');if(!sides.length)sides=['front','back'];
 const out=[],add=(sd,L,level,text,fix=null)=>out.push({side:sd||null,layerId:L?L.id:null,level,text,fix}),f=fabOf(S.fabric),m=pckMethod(null),best=pckBest();
 /* own(sd): parts placed on that side; wrapIn(sd): parts from the other side that wrap around onto it (when the app has wrap-around) */
 const own=sd=>S.layers.filter(L=>L.side===sd&&L.visible),wrapIn=sd=>S.layers.filter(L=>L.side!==sd&&L.visible&&L.wrap&&wrapRuns(L,sd).length>0);
 const any=sides.some(sd=>own(sd).length||wrapIn(sd).length);
 if(!any)add(null,null,'fail',sides.length>1?'There is nothing to print yet. Add a picture or text first.':'There is nothing to print on this side yet.');
 if(f){const v=f.pm[m],fn=f.name.toLowerCase(),alt=best&&best!==m?pckSwitch(best):null;
  if(v===0)add(null,null,'fail',`${pckPMName(m)} does not work well on ${fn}.`,alt);
  else if(v===1)add(null,null,'warn',`${pckPMName(m)} works on ${fn} only with care.`,alt&&f.pm[best]===2?alt:null);
  else if(v===2)add(null,null,'ok',`${pckPMName(m)} suits ${fn}.`)}
 if(m==='sub'&&pckGarLum(sides[0])<.72)add(null,null,'fail','Sublimation only shows on white or very light clothes. On this colour the design will hardly show.',best&&best!=='sub'?pckSwitch(best):null);
 try{pmPckAll(add,sides,own,f,m)}catch(e){console.warn(e)}
 const noS=sides.filter(sd=>(own(sd).length||wrapIn(sd).length)&&!(G[sd]&&G[sd].s));
 if(noS.length)add(noS.length>1?null:noS[0],null,'warn',"The clothes have no real size yet, so the print file will have no size in cm and sharpness cannot be checked. Type the clothes' measurements in the Clothes tab.",pckOpenClothes());
 for(const sd of sides){const g=G[sd],s=g&&g.s||0,other=sd==='front'?'back':'front',ls=own(sd).concat(wrapIn(sd).filter(L=>!sides.includes(L.side))),n0=out.length;
  if(!ls.length){if(wrapIn(sd).length)add(sd,null,'ok',`Only the part that wraps around from the ${other} is on this side.`);else if(any&&sides.length>1)add(sd,null,'ok','Nothing to print on this side.');continue}
  const pa=paNow(sd),dark=pckGarLum(sd)<.4,t=s?0.5*s:4;
  for(const L of ls){const{w,h}=dims(L);if(!(w>0&&h>0))continue;const dark=pckLumAt(sd,L)<.4;
   const home=L.side===sd,sL=G[L.side]&&G[L.side].s||0,wr=home&&!!L.wrap&&wrapRuns(L,other).length>0;
   const nm=pckName(L),Nm=pckCap(nm),lm=pckMethod(L),ink=lm==='dtg'||lm==='dtf'||lm==='scr',{bw,bh}=rotBox(L),big=!!pa&&(bw>pa.w+t||bh>pa.h+t);
   let off=0;if(home&&!wr)try{off=offPart(L)}catch(e){}
   /* on the clothes and inside the print area (parts that wrap around are meant to go past the side) */
   if(!home){/* checked on its own side */}
   else if(wr)add(sd,L,'ok',`${Nm} wraps around to the ${other}. The part past the side is in the ${other} print file.`);
   else if(off>=.01)add(sd,L,off>=.3?'fail':'warn',`About ${Math.max(1,Math.round(off*100))}% of ${nm} is off the clothes. That part will not be printed.`,big?pckAct(L,'fit','Shrink to fit'):pckAct(L,'inside','Move inside'));
   else if(big)add(sd,L,'warn',Nm+' is bigger than the print area'+(s&&pa.cw?` (${Math.round(bw/s)} × ${Math.round(bh/s)} cm; the area is about ${Math.round(pa.cw)} × ${Math.round(pa.ch)} cm).`:'.'),pckAct(L,'fit','Shrink to fit'));
   else if(pa&&(L.x-bw/2<pa.x-t||L.x+bw/2>pa.x+pa.w+t||L.y-bh/2<pa.y-t||L.y+bh/2>pa.y+pa.h+t))add(sd,L,'warn',Nm+' goes outside the print area. The printer may not reach that part.',pckAct(L,'inside','Move inside'));
   /* sharpness of pictures at the printed size */
   if(L.kind==='image'&&sL){const d=pckDpi(L,sL);
    if(d>=150)add(sd,L,'ok',`${Nm} is sharp (${Math.round(d)} DPI${d>=300?', great':''}).`);
    else if(d>0)add(sd,L,d>=120?'warn':'fail',`${Nm} may look ${d>=120?'a little soft':'blurry'} when printed (${Math.round(d)} DPI; 150 or more is good). Use a bigger picture or print it smaller.`,
     pckEdit(L,'Shrink until sharp',o=>{const s2=G[o.side]&&G[o.side].s,d2=pckDpi(o,s2);if(d2>0&&d2<150)o.scale=clamp(o.scale*d2/151,.03,12)}))}
   /* very small letters, thin lines and the other limits of the way this part is made */
   try{pmPckPart(add,sd,L,Nm,lm,sL,pckGarLum(sd))}catch(e){console.warn(e)}
   /* see-through parts */
   if(L.opacity<.995){const p=Math.round(L.opacity*100),solid=pckEdit(L,'Set strength to 100%',o=>{o.opacity=1});
    if(dark&&ink)add(sd,L,'warn',`${Nm} is see-through (strength ${p}%). On dark clothes see-through parts print greyish.`,solid);
    else if(PM_SOLID[lm])add(sd,L,'warn',`${Nm} is see-through (strength ${p}%). ${PM_SOLID[lm]} cannot be see-through, so it will come out solid.`,solid)}
   if(dark&&ink&&pckSoft(L)>.03){const sh=L.kind==='text'&&!!L.shadow;
    add(sd,L,'warn',`${Nm} has soft, see-through parts (${sh?'its shadow':'glows, shadows or faded edges'}). On dark clothes they print greyish.`,sh?pckEdit(L,'Remove the shadow',o=>{o.shadow=false}):null)}
  }
  /* many colours cost more in screen print and embroidery */
  if(m==='scr'||m==='emb'){const k=pckInks(sd);
   if(k>6)add(sd,null,'warn',m==='scr'?`About ${k} colours. Screen print needs one screen per colour, so this will cost more. Photos and colour fades are usually printed with DTG or DTF.`:`About ${k} colours. Embroidery usually allows up to 6 thread colours.`,m==='scr'?pckAltInk():null)}
  if(!noS.includes(sd)&&!out.slice(n0).some(i=>i.level!=='ok'))add(sd,null,'ok',`No problems found in the design (${ls.length} ${ls.length>1?'parts':'part'}).`)}
 try{tx2Pck(sides,out,add)}catch(e){console.error(e)}
 try{blkPck(sides,out,add)}catch(e){console.error(e)}
 return out.sort((a,b)=>PCK_RANK[a.level]-PCK_RANK[b.level])}
/* the dialog (made on first use) */
function pckEl(){let d=$('pckDlg');if(d)return d;
 const mk=(t,id,cl)=>{const e=document.createElement(t);if(id)e.id=id;if(cl)e.className=cl;return e};
 d=mk('div','pckDlg','dlgwrap');d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','pckTitle');d.setAttribute('aria-describedby','pckSum');
 const p=mk('div',null,'dlg pckdlg'),h=mk('h3','pckTitle'),sm=mk('p','pckSum','note'),msg=mk('p','pckMsg','note'),ul=mk('ul','pckList','pcklist'),row=mk('div',null,'row'),go=mk('button','pckGo','pri'),no=mk('button','pckNo');
 sm.setAttribute('role','status');msg.setAttribute('role','status');go.type='button';no.type='button';
 row.append(go,no);p.append(h,sm,msg,ul,row);d.append(p);document.body.append(d);
 go.onclick=()=>pckClose(true);no.onclick=()=>pckClose(false);
 d.addEventListener('click',e=>{if(e.target===d)pckClose(false)});
 return d}
function pckDraw(items,focus){
 if(!items)try{items=printCheck(pckSides)}catch(e){console.error(e);items=[{side:null,layerId:null,level:'warn',text:'The check could not finish. You can still save the file.',fix:null}]}
 const ul=$('pckList'),go=$('pckGo'),no=$('pckNo'),nf=items.filter(i=>i.level==='fail').length,nw=items.filter(i=>i.level==='warn').length,both=pckSides.length>1;
 ul.replaceChildren();
 items.forEach((it,i)=>{const li=document.createElement('li');li.className='pck '+(PCK_RANK[it.level]!=null?it.level:'warn');
  const ic=document.createElement('span');ic.className='pckic';ic.setAttribute('aria-hidden','true');ic.textContent=it.level==='ok'?'✓':it.level==='fail'?'✕':'!';
  const tx=document.createElement('span');tx.className='pcktx';tx.id='pckT'+i;
  const lv=document.createElement('span');lv.className='pckvh';lv.textContent=it.level==='ok'?'OK. ':it.level==='fail'?'Problem. ':'Warning. ';tx.append(lv);
  if(it.side&&both){const b=document.createElement('b');b.className='pcksd';b.textContent=PCK_SD[it.side]+':';tx.append(b,' ')}
  tx.append(String(it.text));li.append(ic,tx);
  if(it.fix&&typeof it.fix.run==='function'){const b=document.createElement('button');b.type='button';b.textContent=String(it.fix.label||'Fix');b.setAttribute('aria-describedby',tx.id);b.onclick=()=>pckFix(it.fix);li.append(b)}
  ul.append(li)});
 const parts=[];if(nf)parts.push(nf+(nf>1?' problems':' problem'));if(nw)parts.push(nw+(nw>1?' warnings':' warning'));
 $('pckSum').textContent=parts.length?parts.join(' and ')+' found. Use the buttons to fix them'+(pckMode==='export'?', or save anyway.':', then check again before printing.'):pckMode==='export'?'Everything looks good. You can save the print file.':'Everything looks good for printing.';
 go.hidden=pckMode!=='export';go.textContent=parts.length?'Save anyway':'Save print file';no.textContent=pckMode==='export'?'Cancel':'Close';
 if(focus){const fb=ul.querySelector('button');(fb||(pckMode==='export'?go:no)).focus()}}
function pckFix(fix){let r='';try{r=fix.run()}catch(e){console.error(e);r='That fix did not work. Please change it by hand.'}
 if(fix.close){pckClose(false);return}
 $('pckMsg').textContent=(typeof r==='string'&&r?r+' ':'')+'Checked again.';pckDraw(null,true)}
function pckOpen(sides,mode,items){const d=pckEl();if(pckRes){const r=pckRes;pckRes=null;r(false)}
 pckSides=sides;pckMode=mode==='export'?'export':'check';
 const ae=document.activeElement,sm=$('expMenu')&&$('expMenu').querySelector('summary');
 pckBack=ae&&ae!==document.body&&!d.contains(ae)&&!(ae.closest&&ae.closest('#expMenu'))&&ae.offsetParent!==null?ae:sm;
 $('pckTitle').textContent=pckMode==='export'?`Check before saving the ${PCK_SD[sides[0]]?PCK_SD[sides[0]].toLowerCase():''} print file`:'Check before printing';$('pckMsg').textContent='';
 d.hidden=false;pckDraw(items,true);return new Promise(r=>{pckRes=r})}
function pckClose(v){const d=$('pckDlg');if(!d||d.hidden)return;d.hidden=true;const r=pckRes,b=pckBack;pckRes=null;pckBack=null;
 if(b&&b.isConnected)try{b.focus()}catch(e){}if(r)r(!!v)}
/* before a front / back print file: true = go ahead and save */
async function pckGate(sd){let items;try{items=printCheck([sd])}catch(e){console.error(e);return true}
 if(!items.some(i=>i.level!=='ok'))return true;return pckOpen([sd],'export',items)}
if($('pckBtn'))$('pckBtn').onclick=async()=>{$('expMenu').open=false;await fontsReady();pckOpen(['front','back'],'check')};
/* while the dialog is open, keys stay inside it (no layer shortcuts behind it); Escape closes, Tab cycles */
document.addEventListener('keydown',e=>{const d=$('pckDlg');if(!d||d.hidden)return;e.stopPropagation();
 if(e.key==='Escape'){e.preventDefault();pckClose(false);return}
 if(e.key==='Tab'){const f=[...d.querySelectorAll('button')].filter(b=>!b.hidden&&!b.disabled);if(!f.length)return;const a=f[0],z=f[f.length-1],ae=document.activeElement;
  if(!d.contains(ae)){e.preventDefault();a.focus()}else if(e.shiftKey&&ae===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&ae===z){e.preventDefault();a.focus()}}},true);
