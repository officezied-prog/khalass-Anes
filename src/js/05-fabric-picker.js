/* ---------- fabric2: visual fabric picker ("Browse fabrics"), swatches, filters, press and wash notes ---------- */
/* The helpers used by syncFabric() are function declarations with their data inside, so they work at any time
   during start-up (no temporal-dead-zone risk). The dialog code below only runs from user events. */
/* extra facts from the research table: [stretch % across, length shrinkage % (estimate), care label] */
function fab2Facts(id){const d=fab2Facts.d||(fab2Facts.d={
 carded:[20,4,'Warm wash, tumble dry low'],cotton:[25,3,'Cold wash, tumble dry low'],combed:[25,3,'Cold wash, tumble dry low'],heavy:[15,3,'Cold wash, tumble dry low'],
 gdyed:[18,2,'Max 30 °C, wash inside out'],slub:[25,4,'Cold wash, line dry'],cvc:[25,2.5,'Cold wash'],triblend:[35,2.5,'Cold wash, tumble dry low'],
 polycotton:[25,2.5,'Warm wash'],pique:[15,3,'Warm wash, iron low'],rib:[70,4,'Cold wash, dry flat'],rib2:[80,4,'Cold wash, dry flat'],
 interlock:[25,3,'Warm wash'],waffle:[30,5,'Cold wash'],modal:[50,2.5,'Cold wash, dry flat'],terry:[20,4,'Cold wash, inside out'],
 fleece:[20,3,'Cold wash, tumble dry low'],heavyfleece:[15,3,'Cold wash, tumble dry low'],polar:[10,1,'Cold wash, no high heat'],sherpa:[8,1,'Cold wash, air dry'],
 velour:[30,3,'Cold wash, inside out'],perf:[30,1,'Cold wash, no fabric softener'],rpoly:[30,1,'Cold wash, no fabric softener'],mesh:[20,1,'Cold wash'],
 nylon:[75,1,'Cold wash, no fabric softener'],organic:[25,3,'Cold wash'],recycled:[25,2.5,'Cold wash'],bamboo:[60,4,'Cold wash, line dry'],
 hemp:[18,4,'Cold wash'],linen:[2,3,'Cool gentle wash'],poplin:[2,1.5,'Warm wash'],oxford:[2,1.5,'Warm wash, iron'],chambray:[2,2.5,'Cold wash, inside out'],
 twill:[2,2.5,'Warm wash'],denim:[2,4,'Cold wash, inside out'],canvas:[1,3,'Cold wash']});
 return Object.prototype.hasOwnProperty.call(d,id)?d[id]:null}
/* weight in g/m² as [min,max]; accepts '150–180' or [150,180] */
function fab2Gsm(f){const a=Array.isArray(f.gsm)?f.gsm:String(f.gsm).match(/\d+(?:\.\d+)?/g)||[],lo=+a[0]||0,hi=+(a.length>1?a[1]:a[0])||lo;return[Math.min(lo,hi),Math.max(lo,hi)]}
/* weight classes the range touches: l < 160, m 160–240, h > 240 */
function fab2WCls(f){const[lo,hi]=fab2Gsm(f),o=[];if(!hi)return o;if(lo<160)o.push('l');if(lo<=240&&hi>=160)o.push('m');if(hi>240)o.push('h');return o}
function fab2WWord(f){const c=fab2WCls(f),w={l:'light',m:'medium',h:'heavy'};return!c.length?'':c.length===1?w[c[0]]:w[c[0]]+' to '+w[c[c.length-1]]}
function fab2StLvl(f){return clamp(Math.round(+f.stretch||0),0,3)}
function fab2StCls(f){const l=fab2StLvl(f);return l===0?0:l===3?2:1}
function fab2StWord(f){return['no stretch','a little stretch','stretchy','very stretchy'][fab2StLvl(f)]}
/* polyester share in % read from the composition text, and a fibre class for press settings */
function fab2Poly(f){let m=0;for(const r of String(f.comp).matchAll(/(\d+)%\s*(?:recycled\s+)?polyester/gi))m=Math.max(m,+r[1]);return m}
function fab2Fibre(f){const c=String(f.comp).toLowerCase(),p=fab2Poly(f);if(/nylon|polyamide/.test(c))return'nylon';
 if(/rayon|viscose|modal|lyocell/.test(c))return p>=15?'tri':'rayon';return p>=90?'poly':p>=15?'blend':'cotton'}
/* press notes per print method (typical values from makers' guides; see plan section 5) */
function fab2Notes(f){const fi=fab2Fibre(f),p=fab2Poly(f),id=f.id,pile=['polar','sherpa','velour'].includes(id),
  loops=pile||['terry','fleece','heavyfleece'].includes(id),str=fab2StLvl(f)>=3||/elastane|spandex|lycra/i.test(f.comp),hi=fab2Gsm(f)[1],
  L=lum01(/^#[0-9a-f]{6}$/i.test(S.color)?S.color:'#ffffff'),dark=L<.35,light=L>=.72,pm=k=>+(f.pm&&f.pm[k])||0,o={},
  DTF={cotton:'300–320 °F / 149–160 °C',blend:'300–315 °F / 149–157 °C',tri:'290–305 °F / 143–152 °C',rayon:'290–305 °F / 143–152 °C',poly:'270–295 °F / 132–146 °C',nylon:'250–275 °F / 121–135 °C'};
 o.dtg=fi==='nylon'?'DTG ink does not hold on nylon. Use DTF or stretch vinyl instead.'
  :(pm('dtg')===0&&(pile||id==='mesh'||fi!=='poly')?'The surface is too uneven, open or fluffy for a clean DTG print. ':'')
  +(fi==='poly'?'Polyester needs a special pretreatment and low heat; DTF is usually the easier choice.'
   :fi==='cotton'?(/cotton/i.test(f.comp)?'Works best on smooth 100% cotton.':'Natural fibres take DTG ink; the weave texture shows.')+' Cure with your ink maker\'s heat-press settings.'
   :fi==='rayon'?'Rayon and modal take DTG ink, but colours look softer.'
   :'On blends the colours look softer and a little faded.')
  +(dark?' Your colour is dark: pretreat and print a white base layer first.':'');
 o.scr=(fi==='nylon'?'Needs an ink made for nylon, cured at low heat. Test first.'
  :p>=15?'Use low-bleed or low-cure plastisol, cured at about 270–310 °F / 132–154 °C, so the polyester dye does not bleed into the ink.'
  :'Plastisol ink cures at about 320 °F / 160 °C through the whole ink layer.')
  +(str?' Add a stretch additive so the print does not crack.':'')+(pile?' Heat and squeegee pressure flatten the pile.':'');
 o.dtf=`Press at ${DTF[fi]||DTF.cotton}, about 10–15 s, medium pressure.`+(fi==='rayon'||fi==='tri'?' Rayon is heat-sensitive: start at the low end.':'')
  +(fi==='nylon'?' Use a low-temperature film and powder.':'')+(pile?' Heat flattens the pile; a light touch or a patch works better.':'');
 o.sub=fi==='nylon'?'Nylon does not take sublimation ink.'
  :p>=90?'About 385–400 °F / 196–204 °C, 45–60 s, light pressure.'+(light?'':' Your colour is too dark: sublimation only shows on white or very light colours.')+(pile?' Heat flattens the pile.':'')
  :p>=40?`Only a faded, vintage look: the ink colours only the polyester part (${p}%).`+(light?'':' White or very light colours only.')
  :'Does not work: sublimation needs a polyester-rich fabric (at least 40–65%, best 100%) in a light colour.';
 o.emb=(loops?'Cutaway backing plus a water-soluble topping, so stitches do not sink into the loops or pile.'
  :f.grp==='woven'&&fab2StLvl(f)===0?'Tearaway backing is enough on a stable woven fabric.'
  :'Cutaway backing, because knits and stretch fabrics move.')+(hi&&hi<150?' Thin fabric: keep designs small and light.':'');
 o.htv=(pile?'Heat crushes the pile, so vinyl is a poor match. Use embroidery or a sewn patch.'
  :fi==='nylon'||str?'Use a stretch vinyl, e.g. Siser EasyWeed Stretch: 320 °F / 160 °C, firm pressure, 20 s'+(fi==='nylon'?' (it lists nylon).':'; EcoStretch for Lycra / spandex.')
  :'Standard vinyl, e.g. Siser EasyWeed: 305 °F / 150 °C, medium pressure, 10–15 s.')
  +(p>=90&&!pile?' On dyed polyester, test that the dye does not show through light vinyl.':'')+(pile?'':' Wait 24 h before the first wash.');
 /* when the verdict is "not suitable" on a pile fabric, give no press settings (they would contradict the verdict) */
 if(pile&&pm('scr')===0)o.scr='Heat and squeegee pressure flatten the pile, so the print looks patchy. Use embroidery or a sewn patch.';
 if(pile&&pm('dtf')===0)o.dtf='Heat flattens the pile and the film does not grip it. Use embroidery or a sewn patch.';
 if(pile&&pm('sub')===0&&p>=90)o.sub='Heat and pressure crush the pile, so the print looks patchy. Use embroidery or a sewn patch.';
 pmFabNotes(f,o,{fi,p,pile,str,dark,light,hi,L});
 return o}
function fab2Wash(f){const x=fab2Facts(f.id),c=x?x[2].replace(/^(cold wash|cool gentle wash)/i,'$1 (30 °C or less)').replace(/^warm wash/i,'$& (about 40 °C)'):'';
 return(c?c+'. ':'')+(/inside out/i.test(c)?'':'Turn printed clothes inside out to wash.')+(x?` May shrink about ${x[1]}% in length (estimate).`:'')}
function fab2Typ(){const p=document.createElement('p');p.className='fb2typ';p.textContent='Typical values from makers\' guides, not exact settings. Follow your film, vinyl or ink instructions and test on a spare piece first.';return p}
function fab2WashEl(f){const p=document.createElement('p'),b=document.createElement('b');p.className='fb2wash';b.textContent='Wash: ';p.append(b,fab2Wash(f));return p}
/* list of print methods with a verdict and the note; `only` = just the method chosen for this design */
function fab2NotesEl(f,only){const ul=document.createElement('ul'),N=fab2Notes(f),keys=PM.map(p=>p[0]),mine=keys.includes(S.pm)?S.pm:keys[0];ul.className='fb2press';
 for(const k of only?[mine]:[mine,...keys.filter(q=>q!==mine)]){const p=PM.find(q=>q[0]===k),v=clamp(Math.round(+(f.pm&&f.pm[k])||0),0,2),li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span'),t=document.createElement('span');
  if(k===mine)li.className='me';b.textContent=p[1]+(k===mine?' (yours)':'')+': ';s.className=['n','o','g'][v];s.textContent=['not suitable. ','works with care. ','good. '][v];t.textContent=N[k]||'';li.append(b,s,t);ul.append(li)}
 return ul}
/* called from syncFabric(): press and wash tips under the fabric card in the Clothes tab */
function fab2CardMore(card,f){const d=document.createElement('details'),s=document.createElement('summary');d.className='fb2care';d.open=!!fab2CardMore.open;
 d.addEventListener('toggle',()=>{fab2CardMore.open=d.open});s.textContent='Press and wash tips (typical values)';
 d.append(s,fab2NotesEl(f,true),fab2WashEl(f),fab2Typ());card.append(d)}
/* --- the "Browse fabrics" dialog --- */
const FB2SHORT={dtg:'DTG',scr:'Screen',dtf:'DTF',sub:'Sublimation',emb:'Embroidery',htv:'Vinyl'};
const fab2SwC=new Map();let fab2Gen=0,fab2Ret=null;
/* a square swatch of the fabric surface in the garment colour, drawn with the app's own texture tiles.
   About 4 px per thread, but never finer than the tile the main view uses, so texField() results are shared (texCache). */
function fab2Swatch(f,col,css){const dpr=clamp(window.devicePixelRatio||1,1,2),px=Math.round(css*dpr),k=[f.tex,f.str,col,px].join('|');let c=fab2SwC.get(k);if(c)return c;
 const T=TEX[f.tex]||TEX.jersey,base=clamp(T.hz*4,16,72),t=texTiles(f.tex,Math.min(base*dpr,Math.max(base,T.hz*4)),Math.min(1,(+f.str||.2)*1.5+.12));
 c=cv(px,px);const x=c.getContext('2d');x.fillStyle=/^#[0-9a-f]{6}$/i.test(col)?col:'#cccccc';x.fillRect(0,0,px,px);
 const g=x.createLinearGradient(0,0,px,px);g.addColorStop(0,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(0,0,0,.16)');x.fillStyle=g;x.fillRect(0,0,px,px);
 x.globalCompositeOperation='multiply';x.fillStyle=x.createPattern(t.dk,'repeat');x.fillRect(0,0,px,px);
 x.globalCompositeOperation='screen';x.fillStyle=x.createPattern(t.lt,'repeat');x.fillRect(0,0,px,px);x.globalCompositeOperation='source-over';
 if(fab2SwC.size>150)fab2SwC.delete(fab2SwC.keys().next().value);fab2SwC.set(k,c);return c}
function fab2Paint(c,f,col,css){try{const s=fab2Swatch(f,col,css);c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0)}catch(e){console.warn('fabric swatch',e)}}
function fab2List(){const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(),q=norm($('fb2Q').value).split(/\s+/).filter(Boolean),
  g=$('fb2Grp').value,w=$('fb2W').value,st=$('fb2St').value,good=$('fb2Good').checked,gi=id=>{const i=FGROUPS.findIndex(x=>x[0]===id);return i<0?99:i};
 return FABRICS.filter(f=>{if(g&&f.grp!==g)return false;if(w&&!fab2WCls(f).includes(w))return false;if(st!==''&&String(fab2StCls(f))!==st)return false;
  if(good&&!((+(f.pm&&f.pm[S.pm])||0)>=2))return false;
  if(q.length){const grp=(FGROUPS.find(x=>x[0]===f.grp)||['',''])[1],h=norm([f.id,f.name,f.comp,f.note,grp,f.gsm].join(' '));if(!q.every(t=>h.includes(t)))return false}
  return true}).map((f,i)=>[f,i]).sort((a,b)=>gi(a[0].grp)-gi(b[0].grp)||a[1]-b[1]).map(a=>a[0])}
function fab2Card(f){const b=document.createElement('button'),c=cv(64,64),t=document.createElement('span'),nm=document.createElement('b'),m1=document.createElement('span'),m2=document.createElement('span'),ch=document.createElement('span');
 b.type='button';b.className='fb2card';b.dataset.fab=f.id;b.setAttribute('aria-pressed',String(f.id===S.fabric));c.setAttribute('aria-hidden','true');
 t.className='fb2t';nm.textContent=f.name;m1.className='fb2m';m2.className='fb2m';m1.textContent=`${f.gsm} g/m² · ${fab2WWord(f)}`;m2.textContent=fab2StWord(f);ch.className='fb2pm';
 for(const[k]of PM){const v=+(f.pm&&f.pm[k])||0;if(v<1||!PM_CORE.has(k)&&k!==S.pm)continue;const s=document.createElement('span');s.className=(v>=2?'g':'o')+(k===S.pm?' me':'');s.textContent=(v>=2?'✓ ':'~ ')+(FB2SHORT[k]||k);s.title=v>=2?'Good for this fabric':'Works with care';ch.append(s)}
 t.append(nm,m1,m2,ch);b.append(c,t);b.addEventListener('click',()=>fab2Pick(f.id));return[b,c]}
function fab2Status(){const f=fabOf(S.fabric);$('fb2Count').textContent=`${fab2Render.n|0} of ${FABRICS.length} fabrics shown.`+(f?` Now using: ${f.name}.`:'')}
function fab2Render(){const grid=$('fb2Grid'),list=fab2List(),gen=++fab2Gen,jobs=[],col=S.color,heads=!$('fb2Grp').value;let last=null;grid.replaceChildren();
 for(const f of list){if(heads&&f.grp!==last){last=f.grp;const h=document.createElement('h4');h.textContent=(FGROUPS.find(x=>x[0]===f.grp)||['',f.grp])[1];grid.append(h)}
  const[b,c]=fab2Card(f);grid.append(b);jobs.push([f,c])}
 if(!list.length){const p=document.createElement('p');p.className='note';p.textContent='No fabric matches. Try fewer words or clear the filters.';grid.append(p)}
 $('fb2Reset').hidden=!($('fb2Q').value.trim()||$('fb2Grp').value||$('fb2W').value||$('fb2St').value||$('fb2Good').checked);
 fab2Render.n=list.length;fab2Status();
 /* swatches are drawn a few at a time so the dialog opens at once; the slow textures (with random slubs, flecks, curls) last */
 const slow=f=>(TEX[f.tex]||TEX.jersey).init?1:0;jobs.sort((a,b)=>slow(a[0])-slow(b[0]));
 let i=0;const step=()=>{if(gen!==fab2Gen||$('fb2Dlg').hidden)return;const t0=performance.now();
  while(i<jobs.length&&performance.now()-t0<24){const[f,c]=jobs[i++];fab2Paint(c,f,col,64)}if(i<jobs.length)setTimeout(step,0)};
 setTimeout(step,0)}
function fab2Detail(f){const d=$('fb2Det');d.replaceChildren();if(!f)return;
 const top=document.createElement('div'),c=cv(96,96),hw=document.createElement('div'),h=document.createElement('h4'),sm=document.createElement('p');
 top.className='fb2dtop';c.setAttribute('aria-hidden','true');const col=S.color;setTimeout(()=>fab2Paint(c,f,col,96),0);h.textContent=f.name;sm.className='note';sm.textContent='In use now';hw.append(h,sm);top.append(c,hw);
 const dl=document.createElement('dl'),add=(k,v)=>{const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=v;dl.append(a,b)},[lo,hi]=fab2Gsm(f),x=fab2Facts(f.id),oz=v=>(v/33.906).toFixed(1);
 add('Made of',f.comp);
 if(hi)add('Weight',`${f.gsm} g/m² · ${lo===hi?oz(lo):oz(lo)+'–'+oz(hi)} oz/yd² · ${fab2WWord(f)}`);
 add('Stretch',fab2StWord(f)+(x?` (about ${x[0]}% across)`:''));
 add('Drape',f.drape>=1.5?'flowing':f.drape<=.4?'stiff, holds its shape':'medium');
 add('Wash',fab2Wash(f));
 const nt=document.createElement('p'),h5=document.createElement('h5'),oz2=document.createElement('p');nt.textContent=f.note;h5.textContent='Printing and pressing (typical values)';
 oz2.className='fb2typ';oz2.textContent='Some labels, for example in Canada, give ounces per linear yard of the roll (oz/yd² × roll width in inches ÷ 36). That is a bigger number than oz/yd² for wide rolls, so do not mix the two.';
 d.append(top,dl,nt,h5,fab2NotesEl(f,false),fab2Typ(),oz2)}
/* choosing a card goes through the same path as the Fabric list (its change handler sets S.fabAuto=false) */
function fab2Pick(id){const s=$('fabSel');if(!fabOf(id))return;if(S.fabric!==id||S.fabAuto){s.value=id;s.dispatchEvent(new Event('change'))}
 for(const b of $('fb2Grid').querySelectorAll('.fb2card'))b.setAttribute('aria-pressed',String(b.dataset.fab===S.fabric));
 fab2Detail(fabOf(S.fabric));fab2Status();if(window.matchMedia&&matchMedia('(max-width:760px)').matches)$('fb2Det').scrollIntoView({block:'nearest'})}
function fab2Open(){const d=$('fb2Dlg');if(!d.hidden)return;fab2Ret=document.activeElement;$('fb2Pm').value=PM.some(p=>p[0]===S.pm)?S.pm:PM[0][0];$('fb2Photo').hidden=fabOn();
 d.hidden=false;fab2Render();fab2Detail(fabOf(S.fabric));(window.matchMedia&&matchMedia('(pointer:fine)').matches?$('fb2Q'):$('fb2Close')).focus()}
function fab2Close(){const d=$('fb2Dlg');if(d.hidden)return;d.hidden=true;fab2Gen++;const r=fab2Ret&&fab2Ret.isConnected&&!d.contains(fab2Ret)?fab2Ret:$('fb2Open');fab2Ret=null;try{r.focus()}catch(e){}}
(function(){const g=$('fb2Grp'),m=$('fb2Pm');for(const[k,n]of FGROUPS){const o=document.createElement('option');o.value=k;o.textContent=n;g.append(o)}
 for(const[k,n]of PM){const o=document.createElement('option');o.value=k;o.textContent=n;m.append(o)}})();
$('fb2Open').addEventListener('click',fab2Open);
$('fb2Close').addEventListener('click',fab2Close);
$('fb2Dlg').addEventListener('click',e=>{if(e.target===$('fb2Dlg'))fab2Close()});
for(const id of['fb2Grp','fb2W','fb2St','fb2Good'])$(id).addEventListener('change',()=>fab2Render());
$('fb2Q').addEventListener('input',()=>{clearTimeout(fab2Render.t);fab2Render.t=setTimeout(fab2Render,120)});
$('fb2Pm').addEventListener('change',e=>{const p=$('pmSel'),v=e.target.value;if(!PM.some(x=>x[0]===v))return;p.value=v;p.dispatchEvent(new Event('change'));fab2Render();fab2Detail(fabOf(S.fabric))});
$('fb2Reset').addEventListener('click',()=>{$('fb2Q').value='';$('fb2Grp').value='';$('fb2W').value='';$('fb2St').value='';$('fb2Good').checked=false;fab2Render();$('fb2Q').focus()});
/* keys inside the dialog stay in the dialog (so Delete or arrows never change the design behind it); Escape closes; Tab cycles */
$('fb2Dlg').addEventListener('keydown',e=>{e.stopPropagation();
 if(e.key==='Escape'){e.preventDefault();const q=$('fb2Q');if(e.target===q&&q.value){q.value='';fab2Render();return}fab2Close();return}
 if(e.key!=='Tab')return;const fs=[...$('fb2Dlg').querySelectorAll('button,input,select,summary,[tabindex]')].filter(el=>el.tabIndex>=0&&!el.disabled&&el.offsetParent!==null);if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
document.addEventListener('keydown',e=>{const d=$('fb2Dlg');if(!d||d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();fab2Close()}else if(e.key==='Tab'){e.preventDefault();$('fb2Close').focus()}});
/* paste (Ctrl+V / Cmd+V) while the dialog is open must not add an image to the design behind it; the search box still takes text.
   Capture phase on document runs before the app's own document paste handler. */
document.addEventListener('paste',e=>{const t=e.target;if([...document.querySelectorAll('.dlgwrap')].some(d=>!d.hidden)&&!(t&&t.closest&&t.closest('input,textarea')))e.stopImmediatePropagation()},true);
