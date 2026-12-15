/* ---------- font browser: search, language and style chips, favourites, "can write my text" and "show my text" ----------
   Cards show each font's sample in a tiny preview font (fonts/previews.js, loaded the first time the dialog opens; a face is made when its card
   scrolls into view). Picking a card goes through the Font list (#fontSel) and its input event, so undo works the same way. */
const FDTAG=[['street','Street'],['brush','Brush'],['hand','Hand'],['script','Script'],['retro','Retro'],['pixel','Pixel'],['gothic','Gothic'],['horror','Horror'],['cute','Cute'],['stencil','Stencil'],['serif','Serif'],['tech','Tech'],['calli','Calligraphy'],['sport','Sport'],['bold','Bold'],['clean','Clean'],['round','Round']];
/* more words people search with, per style and per language */
const FDSYN={street:'graffiti urban spray tag hip hop',brush:'paint painted',hand:'handwriting handwritten',script:'cursive',retro:'vintage 70s 80s 90s',pixel:'8-bit game arcade',gothic:'blackletter medieval old english',horror:'scary spooky halloween',cute:'fun kawaii',stencil:'army military',serif:'classic elegant',tech:'future futuristic digital sci-fi',calli:'calligraphy khat',sport:'college varsity jersey team',bold:'heavy thick fat',clean:'simple modern',round:'rounded soft',
 latin:'english',arabic:'arab عربي',persian:'farsi فارسی',zh:'chinese mandarin simplified 简体',zht:'chinese traditional taiwan hong kong',ja:'japanese kanji kana',ko:'korean hangul',hi:'hindi devanagari',cyrillic:'cyrillic russian'};
const FDF={q:'',lang:'',tag:'',fav:false},FAVK='tee-studio-favfonts',fdQ=[],prevOK=new Set();
const KCJK=/[ᄀ-ᇿ぀-ヿ㄰-㆏㐀-䶿一-鿿가-힯豈-﫿ｦ-ﾟ]|[\u{20000}-\u{3134f}]/u;
let fdRet=null,fdIO=null,fdN=0,fdUI=false,kfpP=null;
function fdBtn(L){const b=$('fontBrowse');if(b)b.disabled=!(L&&L.kind==='text')}
function fdText(){const L=cur();return L&&L.kind==='text'?String(L.text||''):''}
/* the letters a font must have to write a text: spaces, 0-9, punctuation, symbols and emoji do not count */
function fdChars(t){return[...new Set(Array.from(String(t||'')))].filter(c=>/[\p{L}\p{M}\p{N}]/u.test(c)&&!/[0-9⃣︀-️]|[\u{e0100}-\u{e01ef}]/u.test(c))}
function fdFavs(){try{const a=JSON.parse(localStorage.getItem(FAVK)||'[]');return new Set(Array.isArray(a)?a.filter(x=>typeof x==='string'):[])}catch(e){return new Set()}}
function fdFav(id,on){const s=fdFavs();if(on)s.add(id);else s.delete(id);try{localStorage.setItem(FAVK,JSON.stringify([...s]))}catch(e){toast('This browser cannot keep your favourites.')}}
/* the words a font is found by: name, description, styles, and every language it can write (the same rule as the language chips) */
function fdHay(f){return f._hay||(f._hay=[f.f,f.d,...f.t,...f.t.map(t=>(FDTAG.find(x=>x[0]===t)||[])[1]),...f.t.map(t=>FDSYN[t]),...KLANG.filter(l=>kfIn(f,l[0])).flatMap(l=>[l[1],l[2],FDSYN[l[0]]]),f.s.includes('cyrillic')&&FDSYN.cyrillic].filter(Boolean).join(' ').toLowerCase())}
/* the cards to show: popular first; under a language chip, the fonts made for that language before the others that can write it */
function fdList(){const cs=$('fdFit').checked?fdChars(fdText()):[],fav=FDF.fav?fdFavs():null,ws=FDF.q.toLowerCase().split(/\s+/).filter(Boolean),k=FDF.lang;
 return KFL.filter(f=>(!k||kfIn(f,k))&&(!FDF.tag||f.t.includes(FDF.tag))&&(!fav||fav.has(f.id))&&ws.every(w=>fdHay(f).includes(w))&&cs.every(c=>kfCan(f,c))).sort((a,b)=>(a.p||3)-(b.p||3)||(k?(a.lang!==k)-(b.lang!==k):0))}
function fdPrevLoad(){return kfpP||(kfpP=new Promise(r=>{const s=document.createElement('script'),end=()=>{clearTimeout(tm);s.remove();if(!KFP)kfpP=null;r()},tm=setTimeout(end,1e4);s.onload=s.onerror=end;s.src='fonts/previews.js';document.head.append(s)}))}
function fdPrev(id){if(prevOK.has(id)||!KFP||typeof KFP[id]!=='string')return;prevOK.add(id);try{const ff=new FontFace('kfp-'+id,b64buf(KFP[id]));ff.load().then(()=>document.fonts.add(ff),()=>{})}catch(e){}}
/* a card in view: the sample in its preview font, or ("Show my text") the selected text in the real font with the same fill-in fonts as on the clothes;
   Chinese, Japanese and Korean fonts load only for text in those letters */
function fdShow(c){const f=KFI.get(c.dataset.id),s=c.firstChild&&c.firstChild.firstChild;if(!f||!s)return;const L=cur(),t=$('fdMine').checked&&L?fdText().replace(/\s+/g,' ').trim().slice(0,60):'',cjk=!!f.set||['zh','zht','ja','ko'].includes(f.lang);
 if(t&&(!cjk||KCJK.test(t))){const P=KF?fontPlan({...L,font:f.f,text:t}):{fams:[],files:[]},miss=P.files.filter(x=>!faceOK.has(x));
  s.textContent=t;s.style.fontFamily=[f.f,...P.fams].map(qf).concat('system-ui','sans-serif').join(',');s.style.fontWeight=L.bold?'700':'400';s.style.fontStyle=L.italic?'italic':'normal';
  if(miss.length){c.classList.add('ld');c.dataset.files=miss.join(' ');fdQ.push(c);fdPump()}else c.classList.remove('ld');return}
 c.classList.remove('ld');s.textContent=f.sample||f.f;s.style.fontWeight='400';s.style.fontStyle='normal';
 if(KFP&&typeof KFP[f.id]==='string'){s.style.fontFamily=qf('kfp-'+f.id)+',system-ui,sans-serif';fdPrev(f.id)}else s.style.fontFamily=qf(f.f)+',system-ui,sans-serif'}
/* real faces for "Show my text": one file at a time per card, at most 4 at a time, only for cards still in view */
function fdPump(){while(fdN<4&&fdQ.length){const c=fdQ.shift();if(!c.isConnected||!c._vis)continue;const file=String(c.dataset.files||'').split(' ').find(x=>x&&!faceOK.has(x));if(!file){c.classList.remove('ld');continue}
 fdN++;loadFace(file).then(ok=>{if(ok)fdQ.unshift(c);else c.classList.remove('ld')}).finally(()=>{fdN--;fdPump()})}}
function fdCard(f,L,favs){const c=document.createElement('div'),b=document.createElement('button'),s=document.createElement('span'),n=document.createElement('b'),d=document.createElement('span'),g=document.createElement('span'),st=document.createElement('button'),on=favs.has(f.id);
 c.className='fdcard';c.dataset.id=f.id;b.type='button';b.className='fdpick';b.setAttribute('aria-pressed',String(!!L&&L.font===f.f));s.className='fds';s.dir='auto';s.setAttribute('aria-hidden','true');s.textContent=f.sample||f.f;
 n.textContent=f.f;d.className='fdd';d.textContent=f.d||'';g.className='fdb';g.textContent=(KLANG.find(l=>l[0]===f.lang)||[0,0,f.lang||''])[2];b.append(s,n,d,g);b.onclick=()=>fdPick(f);
 st.type='button';st.className='fdstar';st.setAttribute('aria-label','Favourite: '+f.f);st.setAttribute('aria-pressed',String(on));st.textContent=on?'★':'☆';
 st.onclick=()=>{const v=st.getAttribute('aria-pressed')!=='true';fdFav(f.id,v);st.setAttribute('aria-pressed',String(v));st.textContent=v?'★':'☆'};
 c.append(b,st);return c}
function fdRender(){const g=$('fdGrid'),L=cur(),favs=fdFavs(),list=fdList(),fit=$('fdFit').checked&&fdChars(fdText()).length>0,n=list.length;fdQ.length=0;if(fdIO)fdIO.disconnect();
 g.replaceChildren(...list.map(f=>fdCard(f,L,favs)));
 if(window.IntersectionObserver){if(!fdIO)fdIO=new IntersectionObserver(es=>{for(const e of es){e.target._vis=e.isIntersecting;if(e.isIntersecting)fdShow(e.target)}},{root:$('fontDlg').firstElementChild,rootMargin:'240px 0px'});for(const c of g.children)fdIO.observe(c)}
 else for(const c of g.children){c._vis=true;fdShow(c)}
 $('fdCount').textContent=n?`${n} ${n>1?'fonts':'font'}${fit?' can write your text':''}`:`No fonts match.${fit?' Try switching off "Can write my text".':' Try another word or style.'}`;
 $('fdReset').hidden=!(FDF.q||FDF.lang||FDF.tag||FDF.fav);
 for(const b of $('fdLang').children)b.setAttribute('aria-pressed',String(b.dataset.l===FDF.lang));
 for(const b of $('fdTags').children)b.setAttribute('aria-pressed',String(b.dataset.t?b.dataset.t===FDF.tag:FDF.fav))}
function fdChips(){const mk=(box,k,v,label)=>{const b=document.createElement('button');b.type='button';b.dataset[k]=v;b.textContent=label;box.append(b)},tags=new Set(KFL.flatMap(f=>f.t)),lg=$('fdLang'),tg=$('fdTags');
 mk(lg,'l','','All');for(const[k,,s]of KLANG)if(KFL.some(f=>f.lang===k))mk(lg,'l',k,s);
 mk(tg,'fav','1','★ Favourites');for(const[k,n]of FDTAG)if(tags.has(k))mk(tg,'t',k,n);for(const k of tags)if(!FDTAG.some(x=>x[0]===k))mk(tg,'t',k,k.charAt(0).toUpperCase()+k.slice(1))}
/* use the font through the Font list and its input event, as if it was chosen there: same redraw, same undo step */
function fdPick(f){const L=cur(),s=$('fontSel');if(!L||L.kind!=='text')return;
 if(L.font!==f.f){if(![...s.options].some(o=>o.value===f.f)){const o=document.createElement('option');o.value=f.f;o.textContent=f.f;s.append(o)}s.value=f.f;s.dispatchEvent(new Event('input',{bubbles:true}))}
 for(const b of $('fdGrid').querySelectorAll('.fdpick'))b.setAttribute('aria-pressed',String(b.parentNode.dataset.id===f.id))}
function fdOpen(){const d=$('fontDlg'),L=cur();if(!d.hidden||!L||L.kind!=='text')return;fdRet=document.activeElement;if(!fdUI){fdUI=true;fdChips()}
 $('fdFit').checked=fdChars(L.text).length>0;$('fdQ').value=FDF.q;$('fdGrid').replaceChildren();$('fdCount').textContent='Getting the fonts…';d.hidden=false;
 (window.matchMedia&&matchMedia('(pointer:fine)').matches?$('fdQ'):$('fdClose')).focus();
 (KF&&!KFP?fdPrevLoad():Promise.resolve()).then(()=>{if(!d.hidden)fdRender()})}
function fdClose(){const d=$('fontDlg');if(d.hidden)return;d.hidden=true;fdQ.length=0;if(fdIO)fdIO.disconnect();$('fdGrid').replaceChildren();
 const r=fdRet&&fdRet.isConnected&&!d.contains(fdRet)&&fdRet.offsetParent!==null?fdRet:$('fontBrowse');fdRet=null;try{r.focus()}catch(e){}}
$('fontBrowse').onclick=fdOpen;$('fdClose').onclick=fdClose;
$('fontDlg').addEventListener('click',e=>{if(e.target===$('fontDlg'))fdClose()});
$('fdQ').addEventListener('input',()=>{clearTimeout(fdRender.t);fdRender.t=setTimeout(()=>{FDF.q=$('fdQ').value.trim();fdRender()},150)});
$('fdFit').addEventListener('change',fdRender);$('fdMine').addEventListener('change',fdRender);
$('fdLang').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;FDF.lang=b.dataset.l;fdRender()});
$('fdTags').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.fav)FDF.fav=!FDF.fav;else FDF.tag=FDF.tag===b.dataset.t?'':b.dataset.t;fdRender()});
$('fdReset').onclick=()=>{Object.assign(FDF,{q:'',lang:'',tag:'',fav:false});$('fdQ').value='';fdRender();$('fdQ').focus()};
/* keys inside the dialog stay in it (Delete, arrows, Ctrl+Z never reach the design behind it); Escape closes; Tab cycles. Paste is held back by the shared .dlgwrap paste guard. */
$('fontDlg').addEventListener('keydown',e=>{e.stopPropagation();
 if(e.key==='Escape'){e.preventDefault();const q=$('fdQ');if(e.target===q&&q.value){q.value='';FDF.q='';fdRender();return}fdClose();return}
 if(e.key!=='Tab')return;const fs=[...$('fontDlg').querySelectorAll('button,input,a[href]')].filter(el=>!el.disabled&&el.offsetParent!==null);if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
document.addEventListener('keydown',e=>{const d=$('fontDlg');if(d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();fdClose()}else if(e.key==='Tab'){e.preventDefault();$('fdClose').focus()}});
(()=>{const ft=$('fdFoot');if(KF){const a=document.createElement('a');a.href='fonts/LICENSES.txt';a.target='_blank';a.rel='noopener';a.textContent='fonts/LICENSES.txt';ft.append(`${KFL.length} fonts · free and open source · details in `,a)}
 else ft.textContent=`${KFL.length} fonts from Google Fonts · free and open source`;$('fontBrowse').textContent=`Browse fonts (${KFL.length})`})();
/* history: an automatic version waits for the fonts, so its pictures show the right letters */
function hvFontAuto(){if(fontsOk())hvAuto();else fontsReady(S.layers,true).then(()=>{if(hvT)hvAuto()})}
/* "Some fonts are not ready" (asked by fontsGate before a print file): Try again, Make it anyway (true) or Cancel (false) */
let fwRes=null,fwRet=null,fwL=null,fwBusy=false;
function fwNames(){const n=kfMissing(fwL);$('fwList').textContent=n.length?'Not ready: '+n.join(', '):''}
function fwAsk(layers,from){const d=$('fwDlg');if(fwRes)fwEnd(false);fwL=layers;fwBusy=false;const ae=document.activeElement,sm=$('expMenu')&&$('expMenu').querySelector('summary');
 fwRet=from||(ae&&ae!==document.body&&!(ae.closest&&ae.closest('#expMenu'))&&ae.offsetParent!==null?ae:sm);fwNames();$('fwMsg').textContent='';d.hidden=false;$('fwAgain').focus();return new Promise(r=>{fwRes=r})}
/* closes, answers, then gives focus back to the button that asked (or the first button of its dialog) unless something else took it */
function fwEnd(v){const d=$('fwDlg'),r=fwRes,b=fwRet;fwRes=fwRet=fwL=null;d.hidden=true;if(r)r(!!v);
 setTimeout(()=>{const ae=document.activeElement;if(ae&&ae!==document.body&&!d.contains(ae))return;const ok=x=>x&&x.isConnected&&x.offsetParent!==null&&!x.disabled,w=b&&b.closest&&b.closest('.dlgwrap'),t=ok(b)?b:w&&!w.hidden?[...w.querySelectorAll('button,select,input')].find(ok):null;if(t)try{t.focus()}catch(e){}},0)}
$('fwAgain').onclick=async()=>{const r=fwRes;if(!r||fwBusy)return;fwBusy=true;$('fwMsg').textContent='Getting the fonts ready…';const ok=await kfWait(fwL,false);if(fwRes!==r)return;fwBusy=false;
 if(ok)fwEnd(true);else{fwNames();$('fwMsg').textContent='Still not ready. Check the internet connection, then try again.'}};
$('fwGo').onclick=()=>fwEnd(true);$('fwNo').onclick=()=>fwEnd(false);
$('fwDlg').addEventListener('click',e=>{if(e.target===$('fwDlg'))fwEnd(false)});
$('fwDlg').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();fwEnd(false);return}
 if(e.key!=='Tab')return;const fs=[...$('fwDlg').querySelectorAll('button')].filter(el=>!el.disabled&&el.offsetParent!==null);if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
/* capture: runs before the other dialogs' key handlers, so Escape here never closes the dialog underneath (the sizes dialog) */
document.addEventListener('keydown',e=>{const d=$('fwDlg');if(d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();fwEnd(false)}else if(e.key==='Tab'){e.preventDefault();$('fwAgain').focus()}},true);
/* ---------- camera: photograph real clothes (front, then back), cut them out, guess the kind ----------
   Live camera when the page may use it; otherwise the phone's own camera app (a file input with capture).
   The photos never leave the device: they are cut out here and kept as pictures in the design. */
/* cutGarment: cut the clothes out of a photo. img = {data (RGBA), width, height}; opts.bias -1..1 (+ = cut closer, - = keep more);
   opts.cache = {} (optional): pass the same object again with the same img to redo only the cut, faster (for the Edge slider).
   Pure (no page objects), so it also runs in node. Works on a copy of at most 640 px: background colours from the border
   (k-means, 3 groups, in OKLab), a threshold found by itself (Otsu), a fill from the border that also follows soft shadows
   and uneven light, the biggest piece, holes filled, a small clean-up of the edge, then a soft edge at full size. */
function cutGarment(img,opts){
 const D=img.data,W0=img.width|0,H0=img.height|0,N0=W0*H0,bias=Math.max(-1,Math.min(1,+(opts&&opts.bias)||0)),K=opts&&opts.cache;
 let pre=K&&K.img===img&&K.pre;
 if(!pre){
 const sc=Math.min(1,640/Math.max(W0,H0)),w=Math.max(8,Math.round(W0*sc)),h=Math.max(8,Math.round(H0*sc)),n=w*h;
 const acc=new Float64Array(n*3),cnt=new Uint32Array(n),mx=new Int32Array(W0);for(let X=0;X<W0;X++)mx[X]=Math.min(w-1,X*w/W0|0);
 for(let Y=0,i=0;Y<H0;Y++){const r=Math.min(h-1,Y*h/H0|0)*w;for(let X=0;X<W0;X++,i+=4){const j=(r+mx[X])*3;acc[j]+=D[i];acc[j+1]+=D[i+1];acc[j+2]+=D[i+2];cnt[r+mx[X]]++}}
 const lin=new Float64Array(256);for(let i=0;i<256;i++){const c=i/255;lin[i]=c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)}
 const lab=new Float32Array(n*3);
 for(let j=0;j<n;j++){const k=cnt[j]||1,R=lin[Math.round(acc[j*3]/k)],G=lin[Math.round(acc[j*3+1]/k)],B=lin[Math.round(acc[j*3+2]/k)];
  const l=Math.cbrt(.4122214708*R+.5363325363*G+.0514459929*B),m=Math.cbrt(.2119034982*R+.6806995451*G+.1073969566*B),s=Math.cbrt(.0883024619*R+.2817188376*G+.6299787005*B);
  lab[j*3]=65*(.2104542553*l+.793617785*m-.0040720468*s);lab[j*3+1]=100*(1.9779984951*l-2.428592205*m+.4505937099*s);lab[j*3+2]=100*(.0259040371*l+.7827717662*m-.808675766*s)}
 /* light 3x3 blur against camera noise (lightness counts 0.65: shadows and uneven light matter less than colour) */
 {const t=new Float32Array(n*3);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(y*w+Math.max(0,x-1))*3,b=(y*w+x)*3,c=(y*w+Math.min(w-1,x+1))*3;for(let q=0;q<3;q++)t[b+q]=(lab[a+q]+lab[b+q]+lab[c+q])/3}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(Math.max(0,y-1)*w+x)*3,b=(y*w+x)*3,c=(Math.min(h-1,y+1)*w+x)*3;for(let q=0;q<3;q++)lab[b+q]=(t[a+q]+t[b+q]+t[c+q])/3}}
 const dist=(j,c)=>{const a=lab[j*3]-c[0],b=lab[j*3+1]-c[1],e=lab[j*3+2]-c[2];return Math.sqrt(a*a+b*b+e*e)};
 /* background colours: k-means (k=3) on a band along the border; keep groups with at least 10% of it */
 const bt=Math.max(2,Math.round(Math.min(w,h)*.015)),bd=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<bt||y<bt||x>=w-bt||y>=h-bt)bd.push(y*w+x);
 let C=[[0,0,0]];for(const j of bd)for(let q=0;q<3;q++)C[0][q]+=lab[j*3+q]/bd.length;
 while(C.length<3){let bj=bd[0],bv=-1;for(const j of bd){let v=1e9;for(const c of C)v=Math.min(v,dist(j,c));if(v>bv){bv=v;bj=j}}if(bv<1)break;C.push([lab[bj*3],lab[bj*3+1],lab[bj*3+2]])}
 let cn=[];for(let it=0;it<10;it++){const S=C.map(()=>[0,0,0]);cn=C.map(()=>0);
  for(const j of bd){let b=0,bv=1e9;C.forEach((c,i)=>{const v=dist(j,c);if(v<bv){bv=v;b=i}});cn[b]++;for(let q=0;q<3;q++)S[b][q]+=lab[j*3+q]}
  C=C.map((c,i)=>cn[i]?S[i].map(v=>v/cn[i]):c)}
 let bg=C.filter((c,i)=>cn[i]>=bd.length*.1),share=C.map((c,i)=>cn[i]/bd.length).filter(v=>v>=.1);
 /* a small group the same colour as the middle of the photo is the clothes touching the edge, not background */
 {const md=[[],[],[]];for(let y=Math.round(h*.4);y<h*.6;y++)for(let x=Math.round(w*.4);x<w*.6;x++)for(let q=0;q<3;q++)md[q].push(lab[(y*w+x)*3+q]);
  const mid=md.map(a=>Float32Array.from(a).sort()[a.length>>1]),keep=bg.filter((c,i)=>!(share[i]<.4&&Math.hypot(c[0]-mid[0],c[1]-mid[1],c[2]-mid[2])<6));if(keep.length)bg=keep}
 const d=new Float32Array(n);for(let j=0;j<n;j++){let v=1e9;for(const c of bg){const e=dist(j,c);if(e<v)v=e}d[j]=v}
 /* threshold: Otsu on the distance to the background (eta near 1 = a clear split); qB / qF: 95% of the background is
    below qB, 5% of the clothes below qF, so the Edge slider never cuts into the clothes */
 const NB=256,BW=.25,hs=new Float64Array(NB);for(let j=0;j<n;j++)hs[Math.min(NB-1,d[j]/BW|0)]++;
 let sum=0;for(let i=0;i<NB;i++)sum+=i*hs[i];let sB=0,wB=0,best=-1,ti=0;
 for(let i=0;i<NB;i++){wB+=hs[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*hs[i];const a=sB/wB-(sum-sB)/wF,v=wB*wF*a*a;if(v>best){best=v;ti=i}}
 let vt=0;const mu=sum/n;for(let i=0;i<NB;i++)vt+=hs[i]*(i-mu)*(i-mu);
 const t0=Math.max(3,Math.min(20,(ti+1)*BW)),i0=Math.ceil(t0/BW);let nB=0,nF=0,qB=t0,qF=t0;for(let i=0;i<NB;i++)i<i0?nB+=hs[i]:nF+=hs[i];
 for(let i=0,c=0;i<i0;i++){c+=hs[i];if(c>=nB*.95){qB=(i+1)*BW;break}}for(let i=i0,c=0;i<NB;i++){c+=hs[i];if(c>=nF*.05){qF=i*BW;break}}
 pre={w,h,n,lab,d,t0,qB,qF,eta:vt?best/(n*vt):0};if(K){K.img=img;K.pre=pre}}
 const{w,h,n,lab,d,t0,qB,qF,eta}=pre;
 const t=bias>=0?t0+bias*Math.max((qF-t0)*.6,t0*.2):t0+bias*Math.max(0,t0-Math.max(1.5,qB*1.05)),t2=Math.max(t,Math.min(t*1.35,qF*.9)),g=.7+.035*t;
 /* fill the background from the border; it may also creep a little along smooth changes (soft shadows, uneven light) */
 const B=new Uint8Array(n),st=new Int32Array(n);let sp=0;
 for(let x=0;x<w;x++)for(const j of[x,(h-1)*w+x])if(!B[j]&&d[j]<t){B[j]=1;st[sp++]=j}
 for(let y=0;y<h;y++)for(const j of[y*w,y*w+w-1])if(!B[j]&&d[j]<t){B[j]=1;st[sp++]=j}
 while(sp){const p=st[--sp],x=p%w;for(const q of[x>0?p-1:-1,x<w-1?p+1:-1,p>=w?p-w:-1,p+w<n?p+w:-1]){if(q<0||B[q])continue;
  if(d[q]<t||d[q]<t2&&Math.hypot(lab[q*3]-lab[p*3],lab[q*3+1]-lab[p*3+1],lab[q*3+2]-lab[p*3+2])<g){B[q]=1;st[sp++]=q}}}

 /* the biggest piece (8 neighbours) */
 const big=M=>{const L=new Int32Array(n);let id=0,bi=0,bn=0;for(let s=0;s<n;s++){if(!M[s]||L[s])continue;id++;let c=0;sp=0;st[sp++]=s;L[s]=id;
   while(sp){const p=st[--sp],x=p%w,y=p/w|0;c++;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const q=Y*w+X;if(M[q]&&!L[q]){L[q]=id;st[sp++]=q}}}
   if(c>bn){bn=c;bi=id}}const o=new Uint8Array(n);for(let j=0;j<n;j++)o[j]=L[j]===bi&&bi?1:0;return o};
 let P=big(B.map(v=>v?0:1));
 /* holes: fill small ones, and any in the upper middle (a print the colour of the background); keep big gaps at the sides (between a sleeve and the body) */
 {let x0=w,x1=0,y0=h,y1=0,pa=0;for(let j=0;j<n;j++)if(P[j]){const x=j%w,y=j/w|0;pa++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const O=new Uint8Array(n);sp=0;const out=j=>{if(!P[j]&&!O[j]){O[j]=1;st[sp++]=j}};for(let x=0;x<w;x++){out(x);out((h-1)*w+x)}for(let y=0;y<h;y++){out(y*w);out(y*w+w-1)}
  while(sp){const p=st[--sp],x=p%w;if(x>0)out(p-1);if(x<w-1)out(p+1);if(p>=w)out(p-w);if(p+w<n)out(p+w)}
  const cx=(x0+x1)/2,pw=x1-x0+1,ph=y1-y0+1;
  for(let s=0;s<n;s++){if(P[s]||O[s])continue;const hole=[];sp=0;st[sp++]=s;O[s]=2;let sx=0,sy=0;
   while(sp){const p=st[--sp],x=p%w;hole.push(p);sx+=x;sy+=p/w|0;for(const q of[x>0?p-1:-1,x<w-1?p+1:-1,p>=w?p-w:-1,p+w<n?p+w:-1])if(q>=0&&!P[q]&&!O[q]){O[q]=2;st[sp++]=q}}
   const k=hole.length;if(k<pa*.04||Math.abs(sx/k-cx)<pw*.13&&sy/k-y0<ph*.7)for(const p of hole)P[p]=1}}
 /* clean the edge: open then close with a 3x3 square, then the biggest piece again */
 const morph=(M,grow)=>{const t=new Uint8Array(n),o=new Uint8Array(n),f=grow?(a,b,c)=>a|b|c:(a,b,c)=>a&b&c;
   for(let y=0;y<h;y++){const r=y*w;for(let x=0;x<w;x++)t[r+x]=f(M[r+Math.max(0,x-1)],M[r+x],M[r+Math.min(w-1,x+1)])}
   for(let y=0;y<h;y++){const a=Math.max(0,y-1)*w,b=y*w,c=Math.min(h-1,y+1)*w;for(let x=0;x<w;x++)o[b+x]=f(t[a+x],t[b+x],t[c+x])}return o};
 P=big(morph(morph(morph(morph(P,0),1),1),0));
 let area=0,touch=0,ring=0,left=0;for(let j=0;j<n;j++){area+=P[j];if(!P[j]&&d[j]>=t)left++}left/=Math.max(1,n-area);area/=n;
 for(let j=0;j<n;j++){const x=j%w,y=j/w|0;if(x&&y&&x<w-1&&y<h-1)continue;ring++;touch+=P[j]}touch/=ring;
 /* soft edge: [1 2 1] blur, bilinear up to full size, then a ramp of about 2 px */
 const m=new Float32Array(n),m2=new Float32Array(n);for(let j=0;j<n;j++)m[j]=P[j]*255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=y*w+x;m2[j]=(m[y*w+Math.max(0,x-1)]+2*m[j]+m[y*w+Math.min(w-1,x+1)])/4}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=y*w+x;m[j]=(m2[Math.max(0,y-1)*w+x]+2*m2[j]+m2[Math.min(h-1,y+1)*w+x])/4}
 const A=new Uint8Array(N0),k=Math.max(1,W0/w),ax=new Float32Array(W0),ix=new Int32Array(W0);
 for(let X=0;X<W0;X++){const s=Math.max(0,Math.min(w-1.001,(X+.5)*w/W0-.5));ix[X]=s|0;ax[X]=s-(s|0)}
 let bx0=W0,bx1=-1,by0=H0,by1=-1;
 for(let Y=0;Y<H0;Y++){const s=Math.max(0,Math.min(h-1.001,(Y+.5)*h/H0-.5)),y=s|0,ay=s-y,r0=y*w,r1=r0+w;
  for(let X=0;X<W0;X++){const x=ix[X],a=ax[X],v=(m[r0+x]*(1-a)+m[r0+x+1]*a)*(1-ay)+(m[r1+x]*(1-a)+m[r1+x+1]*a)*ay,o=Math.round(Math.max(0,Math.min(255,(v-127.5-bias*50)*k+127.5)));
   A[Y*W0+X]=o;if(o>=128){if(X<bx0)bx0=X;if(X>bx1)bx1=X;if(Y<by0)by0=Y;by1=Y}}}
 const ok=area>=.02&&area<=.95&&bx1>=0;
 const warn=area<.03?'We could not find the clothes. Come closer so they fill the outline, on a plain background.':
  touch>.35||area>.9?'The clothes touch the edges of the photo. Step back so there is a little floor or wall all round.':
  eta<.6||left>.04?'The background is busy. Try a plain background with more light.':'';
 return{alpha:A,tol:Math.round(t*10)/10,box:bx1<0?{x:0,y:0,w:W0,h:H0}:{x:bx0,y:by0,w:bx1-bx0+1,h:by1-by0+1},ok,warn,eta:Math.round(eta*100)/100,left:Math.round(left*1000)/1000,area:Math.round(area*1000)/1000,touch:Math.round(touch*100)/100}}

/* guessKind: what kind of clothes is this outline? alpha = mask (0..255), w x h. Pure.
   Reads the outline row by row: sleeves stick out near the top (short) or reach far down (long); no sleeves = the top is no
   wider than the body; a hood is a narrow bump in the middle above the shoulders; a dress is long and gets wider at the
   bottom; two legs with a gap in the middle are trousers or shorts. sure: 0..1 */
function guessKind(alpha,w,h){
 const none={kind:'other',sleeve:'',hood:'',length:'',label:'Something else',sure:0},sure=v=>Math.round(Math.max(0,Math.min(1,v))*100)/100;
 let x0=w,x1=-1,y0=h,y1=-1,np=0;for(let y=0;y<h;y++){const o=y*w;for(let x=0;x<w;x++)if(alpha[o+x]>127){np++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}}
 if(np<w*h*.005||x1-x0<16||y1-y0<16)return none;
 /* a grid of at most 240 cells across; k = height of one row in cells */
 const bw=x1-x0+1,bh=y1-y0+1,gw=Math.max(8,Math.min(240,bw)),c=bw/gw,gh=Math.max(8,Math.min(720,Math.round(bh/c))),cy=bh/gh,k=cy/c;
 /* runs of each row (in cells): gaps of 1 cell are closed, bits of 1 cell dropped */
 const R=[];for(let r=0;r<gh;r++){const o=(y0+Math.min(bh-1,(r+.5)*cy|0))*w,runs=[];let a=-1;
  for(let q=0;q<=gw;q++){const on=q<gw&&alpha[o+x0+Math.min(bw-1,(q+.5)*c|0)]>127;if(on&&a<0)a=q;if(!on&&a>=0){const l=runs[runs.length-1];if(l&&a-l[1]<=2)l[1]=q-1;else runs.push([a,q-1]);a=-1}}
  R.push(runs.filter(u=>u[1]>u[0]))}
 const med=a=>{const s=Float64Array.from(a.filter(v=>v>0)).sort();return s.length?s[s.length>>1]:0},wid=v=>v?v[1]-v[0]+1:0,ext=u=>u.length?u[u.length-1][1]-u[0][0]+1:0;
 const rows=(f0,f1)=>R.slice(Math.round(f0*(gh-1)),Math.round(f1*(gh-1))+1);
 const ctr=med(rows(.2,.9).map(u=>u.length?(u[0][0]+u[u.length-1][1])/2+.01:0))||gw/2;
 const mid=u=>{let b=null,bd=1e9;for(const v of u){const d=ctr<v[0]?v[0]-ctr:ctr>v[1]?ctr-v[1]:0;if(d<bd){bd=d;b=v}}return b},mw=u=>wid(mid(u));
 /* two legs with a gap in the middle, under one waistband */
 const lr=rows(.7,.95),legs=lr.filter(u=>u.length===2&&u[0][1]<ctr&&u[1][0]>ctr&&u[1][0]-u[0][1]>gw*.03&&Math.min(wid(u[0]),wid(u[1]))>gw*.15).length/lr.length;
 const tr=rows(.03,.15),top1=tr.filter(u=>u.length===1&&wid(u[0])>gw*.6).length/tr.length;
 if(legs>.7&&top1>.6)return{kind:'other',sleeve:'',hood:'',length:'',label:bh/bw>=1.3?'Trousers':'Shorts',sure:sure(.9*Math.min(1,(legs-.5)*2.5))};
 /* shoulders: first row as wide as 72% of the widest middle run in the upper half; a hood is a narrow centred bump above them */
 let Wu=0;for(const u of rows(0,.5))Wu=Math.max(Wu,mw(u));
 let rs=0;while(rs<gh-1&&mw(R[rs])<Wu*.72)rs++;
 const above=R.slice(0,rs),hw=med(above.map(mw)),hoodN=above.filter(u=>{const v=mid(u);return v&&u.length<=2&&wid(v)>Wu*.15&&wid(v)<Wu*.7&&Math.abs((v[0]+v[1])/2-ctr)<Wu*.08}).length;
 const hoodH=rs/gh,hood=hoodH>.07&&hoodN>=above.length*.75&&hw<mw(R[rs])*.65;
 /* body below the shoulders: widths at the waist and the hem; the body width low down */
 const body=R.slice(rs),bh2=body.length,at=(f0,f1)=>body.slice(Math.round(f0*bh2),Math.max(Math.round(f0*bh2)+1,Math.round(f1*bh2)));
 const Wb=med(rows(.6,.88).map(mw))||gw,wWaist=med(at(.3,.5).map(mw)),wHem=med(at(.88,.97).map(mw)),wEnd=med(at(.93,1).map(mw));
 const dress=!hood&&wWaist>0&&bh2*k/wWaist>1.6&&wHem>wWaist*1.2,Wr=dress?wWaist:Wb;
 /* sleeves: how far the outline sticks out past the body near the top, how far down that goes, and rows of arm-body-arm low down */
 let maxTop=0;for(const u of at(0,dress?.3:.4))maxTop=Math.max(maxTop,ext(u));const ratio=maxTop/Wr;
 let s0=-1,s1=-1;for(let i=0;i<bh2;i++)if(ext(body[i])>Wr*1.12){if(s0<0)s0=i;s1=i}const span=s0<0?0:(s1-s0+1)/bh2;
 let three=0;const lo=at(.45,.95);for(const u of lo){const i=u.indexOf(mid(u));if(u.length>=3&&i>0&&i<u.length-1)three++}three/=Math.max(1,lo.length);
 const topExt=med(R.slice(0,Math.max(2,Math.round(gh*.06))).map(ext))/Wr;
 /* arms laid along the body and touching it: the outline steps in below the cuffs, or (cuffs at the hem) nothing sticks out
    at the top and the outline keeps getting wider all the way down. Never sure (0.45), so it is only shown, never filled in */
 const p90=at(.5,.9).map(mw).sort((a,b)=>a-b),wLow=med(at(.7,.88).map(mw));let mono=true,mx=0;for(const v of at(.3,.88).map(mw)){if(v<mx*.96)mono=false;mx=Math.max(mx,v)}
 const armsDown=!dress&&(wEnd>0&&wEnd<(p90[Math.floor(p90.length*.9)]||0)*.85||ratio<1.1&&wWaist>0&&wLow>wWaist*1.08&&mono);
 /* length: from the top of the shoulders (not the hood) to the hem, against the body width */
 let rt=0;while(rt<gh-1&&ext(R[rt])<Wb*.6)rt++;if(hood)rt=Math.max(rt,rs);const lr2=(gh-rt)*k/Wb;
 let sleeve='',ss=.3;
 if(armsDown){sleeve='long';ss=.5}
 else if(ratio<1.1&&topExt<.68){sleeve='none';ss=.55+Math.min(.45,(1.1-ratio)*3+Math.max(0,.68-topExt)*2);
  /* this wide for its length, it may also be long sleeves laid straight down the sides: not sure */
  if(lr2<1.18)ss=Math.min(ss,.35)}
 else if(dress?three>.15||ratio>2.3:three>.2||ratio>2.3||span>=.5){sleeve='long';ss=Math.min(1,.55+Math.max(three,(ratio-2.3)*.6,dress?0:(span-.5)*1.5))}
 else if(ratio>=1.2){sleeve='short';ss=Math.min(1,.55+Math.min(ratio-1.2,dress?.3:.5-span)*1.5)}
 const length=dress?'':lr2<1?'crop':lr2>1.8?'long':lr2>=1.15&&lr2<=1.65?'regular':'';
 const sl={long:' with long sleeves',short:' with short sleeves',none:' without sleeves','':''}[sleeve];
 if(dress)return{kind:'dress',sleeve,hood:0,length:'',label:'Dress'+sl,sure:sure(Math.min(1,.55+(wHem/wWaist-1.2)*1.5+(bh2*k/wWaist-1.6)*.3)*Math.max(.6,ss))};
 if(hood)return{kind:'hoodie',sleeve,hood:1,length,label:'Hoodie'+sl,sure:sure(Math.min(1,.5+hoodH*3)*(sleeve?Math.max(.7,ss):.7))};
 if(sleeve==='none')return{kind:'tank',sleeve,hood:0,length,label:'Tank top (no sleeves)',sure:sure(ss)};
 if(sleeve==='long'){const sw=!armsDown&&wEnd>0&&wEnd<Wb*.93;return{kind:sw?'sweat':'long',sleeve,hood:0,length,label:sw?'Sweatshirt':'Long sleeve top',sure:sure(ss*(sw?.8:.9))}}
 if(sleeve==='short')return{kind:'tshirt',sleeve,hood:0,length,label:'T-shirt with short sleeves',sure:sure(ss)};
 return{...none,hood:0,length,sure:.2}}
const CAM={step:0,ret:false,skip:false,shots:[null,null],stream:null,tok:0,sess:0,ends:0,live:true,devs:[],guess:null,from:null,t:[0,0],auto:null};
const camLive=on=>{$('camLive').hidden=$('camBar').hidden=!on};
const camOn=()=>!!CAM.stream&&CAM.stream.getVideoTracks().some(t=>t.readyState==='live');
function camFallback(why){camLive(false);$('camFb').hidden=false;$('camBusy').textContent='';
 $('camFbMsg').textContent=why==='NotFoundError'||why==='OverconstrainedError'?'No camera was found. Choose a picture of the clothes instead.':'Here the camera opens in your phone\'s camera app. On a computer, choose a picture.'}
function camStop(){CAM.tok++;if(CAM.stream){for(const t of CAM.stream.getTracks())t.stop();CAM.stream=null}const v=$('camVid');if(v.srcObject)v.srcObject=null}
/* vc: which camera (none = the one at the back); alt: the one to try if vc fails */
async function camStart(vc,alt){$('camFb').hidden=true;if(CAM.stream){if(camOn()){camLive(true);return}camStop()}const tok=++CAM.tok;$('camBusy').textContent='Starting the camera…';
 /* the browser may be waiting for the designer to allow the camera: offer the other way meanwhile */
 setTimeout(()=>{if(tok===CAM.tok&&CAM.live&&!CAM.stream&&!$('camDlg').hidden){$('camFb').hidden=false;$('camFbMsg').textContent='Waiting for the camera. Allow it when the browser asks, or use these buttons.'}},4000);
 try{const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1920},height:{ideal:1440},...(vc||{facingMode:{ideal:'environment'}})},audio:false});
  if(tok!==CAM.tok||$('camDlg').hidden||CAM.step>1){for(const t of s.getTracks())t.stop();return}
  CAM.stream=s;
  /* a camera that stops by itself (unplugged, taken by another app): start it again; after a few times, offer the pictures */
  for(const t of s.getVideoTracks())t.onended=()=>{if(CAM.stream!==s)return;camStop();if($('camDlg').hidden||CAM.step>1)return;if(++CAM.ends>2){CAM.live=false;camFallback()}else camStart()};
  const v=$('camVid');v.srcObject=s;v.play().catch(()=>{});camLive(true);$('camFb').hidden=true;$('camBusy').textContent='';
  try{CAM.devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput')}catch(e){CAM.devs=[]}$('camFlip').hidden=CAM.devs.length<2}
 catch(e){if(tok!==CAM.tok)return;if(vc)return camStart(alt);CAM.live=false;camFallback(e&&e.name)}}
/* the live picture box takes the shape of the camera picture, so the outline lies on the picture itself */
function camAR(){const v=$('camVid');if(v.videoWidth&&v.videoHeight)$('camLive').style.setProperty('--ar',String(Math.round(v.videoWidth/v.videoHeight*1e4)/1e4))}
function camGo(s){CAM.step=s;const shoot=s<2;if(!shoot)CAM.ret=false;
 for(let i=0;i<3;i++){const li=$('camS'+i);li.classList.toggle('on',i===s);li.classList.toggle('done',i!==s&&!!(CAM.shots[i]||i===1&&CAM.skip||i===2&&CAM.shots[0]&&(CAM.shots[1]||CAM.skip)));if(i===s)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')}
 $('camShoot').hidden=!shoot;$('camCheck').hidden=shoot;$('camBusy').textContent='';
 $('camWhat').textContent=['Front: lay the clothes face up, or hang them facing you.','Back: turn the clothes over and take the same photo.','Check: the clothes should be cut out cleanly. If not, move Edge or take the photo again.'][s];
 if(shoot){$('camSkip').hidden=s!==1;$('camBack').hidden=!CAM.ret;if(CAM.live)camStart();else camFallback()}else{camStop();camLive(false);camShow()}
 $('camWhat').focus()}
/* give back a photo's canvas memory at once (phones have little room for canvases) */
function camFree(s){if(s)for(const c of[s.src,s.tmp,s.oc])if(c)c.width=c.height=0}
function camOpen(from){CAM.sess++;CAM.from=from||$('camBtn');CAM.shots=[null,null];CAM.skip=CAM.ret=false;CAM.guess=null;CAM.ends=0;CAM.live=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);$('camDlg').hidden=false;camGo(0)}
function camClose(done){if($('camDlg').hidden)return;CAM.sess++;camStop();for(const i of[0,1])clearTimeout(CAM.t[i]);$('camDlg').hidden=true;for(const s of CAM.shots)camFree(s);CAM.shots=[null,null];$('camBusy').textContent='';
 const f=CAM.from;if(f&&f.offsetParent)f.focus({preventScroll:!!done})}
/* a new photo for the current step: cut it out, then go on (front -> back -> check) */
async function camTake(c){const i=CAM.step,ss=CAM.sess;if(i>1)return;$('camBusy').textContent='Cutting out the clothes…';await new Promise(r=>setTimeout(r,40));
 if(ss!==CAM.sess||CAM.step!==i){c.width=c.height=0;return}
 try{camFree(CAM.shots[i]);CAM.shots[i]={src:c,bias:0,cache:{}};if(i===1)CAM.skip=false;$('camE'+i).value=0;$('camE'+i).setAttribute('aria-valuetext','Middle');camCut(i);camGo(i===0&&!CAM.ret?1:2)}
 catch(e){camFree(CAM.shots[i]);CAM.shots[i]=null;$('camBusy').textContent='';toast('That photo could not be used. Try again.')}}
/* cut out shot i; a picture that already has a see-through background is used as it is */
function camCut(i){const s=CAM.shots[i];if(!s)return;const c=s.src,w=c.width,h=c.height;if(!s.id)s.id=c.getContext('2d').getImageData(0,0,w,h);const q=s.id.data;
 if(s.own===undefined)s.own=hasAlphaBorder(c);let r;
 if(s.own){const A=new Uint8Array(w*h);for(let j=0;j<A.length;j++)A[j]=q[j*4+3];r={alpha:A,box:bbox(c)||{x:0,y:0,w,h},ok:true,warn:''}}else r=cutGarment(s.id,{bias:s.bias,cache:s.cache});
 s.cut=r;s.out=null;
 /* the clothes on a see-through background, cropped (+2%), at most 1300 px (all that procPhoto uses); the same two canvases are reused when Edge moves */
 if(r.ok){const b=r.box,m=Math.round(Math.max(b.w,b.h)*.02),ow=b.w+2*m,oh=b.h+2*m,X0=b.x-m,Y0=b.y-m,f=Math.min(1,1300/Math.max(ow,oh)),A=s.own?null:r.alpha;
  const t=s.tmp||(s.tmp=cv(1,1));t.width=ow;t.height=oh;const x=t.getContext('2d'),o=x.createImageData(ow,oh),p=o.data;
  for(let y=Math.max(0,-Y0);y<oh&&y+Y0<h;y++)for(let X=Math.max(0,-X0),j=(y+Y0)*w+X+X0,d=(y*ow+X)*4;X<ow&&X+X0<w;X++,j++,d+=4){const k=j*4;p[d]=q[k];p[d+1]=q[k+1];p[d+2]=q[k+2];p[d+3]=A?q[k+3]*A[j]/255:q[k+3]}
  x.putImageData(o,0,0);const out=s.oc||(s.oc=cv(1,1));out.width=Math.max(1,Math.round(ow*f));out.height=Math.max(1,Math.round(oh*f));
  const ox=out.getContext('2d');ox.imageSmoothingQuality='high';ox.drawImage(t,0,0,out.width,out.height);s.out=out}
 if(i===0)CAM.guess=r.ok?guessKind(r.alpha,w,h):null}
/* the guess is filled in only when it is fairly sure and the front was cut out without a warning */
function camFill(){const g=CAM.guess,r=CAM.shots[0]&&CAM.shots[0].cut;return g&&g.sure>=.5&&r&&r.ok&&!r.warn?g:null}
function camDraw(i){const c=$('camC'+i),x=c.getContext('2d'),s=CAM.shots[i],f=CAM.shots[0],im=s?s.out||s.src:i===1&&f?f.out||f.src:null;x.clearRect(0,0,c.width,c.height);if(!im)return;
 const k=Math.min(c.width*.92/im.width,c.height*.92/im.height),dw=im.width*k,dh=im.height*k;x.save();if(!s){x.globalAlpha=.5;x.translate(c.width,0);x.scale(-1,1)}x.drawImage(im,(c.width-dw)/2,(c.height-dh)/2,dw,dh);x.restore()}
function camShow(){for(const i of[0,1]){const s=CAM.shots[i],r=s&&s.cut,wn=$('camW'+i),e=$('camE'+i);camDraw(i);
  wn.textContent=r&&r.warn?r.warn+(r.ok?'':' Try moving Edge, or the whole photo is used.'):'';wn.hidden=!wn.textContent;e.closest('label').hidden=$('camE'+i+'H').hidden=!(r&&!s.own)}
 $('camN1').hidden=!!CAM.shots[1];$('camR1').textContent=CAM.shots[1]?'Retake':'Add a back photo';
 const g=CAM.guess,f=CAM.shots[0],fill=camFill();
 $('camGuess').textContent=fill?'Looks like: '+g.label+'. You can change it in the Clothes tab.':g&&g.sure>=.4?'It might be: '+g.label+'. Choose the kind in the Clothes tab.':f&&f.cut&&f.cut.ok?'Could not tell what kind of clothes these are. You can pick it in the Clothes tab.':''}
/* the picture given to the app: the cut-out as WebP (PNG where the browser cannot make WebP); if the cut failed, the photo as JPEG.
   At most 1300 px, so it stays small enough for History and project files */
function camURL(s){if(s.out){const u=s.out.toDataURL('image/webp',.9);return u.startsWith('data:image/webp')?u:s.out.toDataURL('image/png')}
 const c=s.src,k=Math.min(1,1300/Math.max(c.width,c.height)),t=cv(c.width*k,c.height*k);t.getContext('2d').drawImage(c,0,0,t.width,t.height);const u=t.toDataURL('image/jpeg',.9);t.width=t.height=0;return u}
/* "Use these photos": both photos, the answers that were "Not sure" (or that the camera filled in last time), one undo step */
async function camUse(){const f=CAM.shots[0],btn=$('camUse');if(!f||btn.disabled)return;const b=CAM.skip?null:CAM.shots[1],ss=CAM.sess;btn.disabled=true;btn.textContent='Getting your clothes ready…';
 try{await new Promise(r=>setTimeout(r,30));if(ss!==CAM.sess)return;
  const uf=camURL(f),ub=b?camURL(b):null,pf=addAsset(uf),pb=ub?addAsset(ub):null,[i0,i1]=await Promise.all([loadAsset(pf),pb&&loadAsset(pb)]);
  if(ss!==CAM.sess||!i0||pb&&!i1){for(const id of[pf,pb])if(id){delete assets[id];delete imgs[id]}if(ss===CAM.sess)toast('The photos could not be used. Try again.');return}
  const was=!!(S.photos.front||S.photos.back),A=CAM.auto&&CAM.auto.front===S.photos.front?CAM.auto.v:{},g=camFill(),inf={...S.info,m:{...S.info.m}},auto={};let kept=false;
  for(const k of['kind','sleeve','hood','length']){if(k in A&&inf[k]===A[k])inf[k]='';const v=g&&g[k];if(v===''||v==null)continue;if(inf[k]===''){inf[k]=v;auto[k]=v}else if(inf[k]!==v)kept=true}
  S.photos.front=pf;S.photos.back=pb;S.mode='photo';S.keep=true;S.info=normInfo(inf);for(const k in auto)if(S.info[k]!==auto[k])delete auto[k];CAM.auto={front:pf,v:auto};
  gKey=null;rebuild();syncClothes();commit();
  const gs=CAM.guess,mOld=was&&Object.values(S.info.m).some(v=>v!=='');
  $('infoMsg').textContent=(g?'Looks like: '+g.label+'. Change it below if not.'+(kept?' Your own answers were kept.':''):gs&&gs.sure>=.4?'It might be: '+gs.label+'. Choose the kind below.':'Now answer the questions below about these clothes.')+
   (mOld?' The sizes below are from your last clothes: change them if these are different.':'')+
   ' The clothes keep their real colours. To dye them another colour, untick "Keep the photo\'s own colours".';
  camClose(true);toast('Your clothes are ready. Add pictures and text, then turn them in 3D.');
  const nav=document.querySelector('#mnav [data-go="design"]');if(nav&&nav.offsetParent)nav.click()}
 catch(e){if(ss===CAM.sess)toast('The photos could not be used. Try again.')}
 finally{btn.disabled=false;btn.textContent='Use these photos'}}
$('camBtn').onclick=()=>camOpen($('camBtn'));$('camBtn2').onclick=()=>camOpen($('camBtn2'));
$('camClose').onclick=()=>camClose();$('camUse').onclick=camUse;
$('camDlg').addEventListener('click',e=>{if(e.target===$('camDlg')&&!CAM.shots[0])camClose()});
$('camVid').addEventListener('loadedmetadata',camAR);$('camVid').addEventListener('resize',camAR);
$('camSnap').onclick=()=>{const v=$('camVid'),w=v.videoWidth,h=v.videoHeight;if(!camOn()||!w||!h)return;const k=Math.min(1,1800/Math.max(w,h)),c=cv(w*k,h*k);c.getContext('2d').drawImage(v,0,0,c.width,c.height);camTake(c)};
/* switch camera: the other side (front / back); if that fails or the side is unknown, the next camera in the list */
$('camFlip').onclick=()=>{const tr=CAM.stream&&CAM.stream.getVideoTracks()[0];if(!tr)return;const st=tr.getSettings?tr.getSettings():{},i=CAM.devs.findIndex(d=>d.deviceId===st.deviceId),nx=CAM.devs[(i+1)%CAM.devs.length];
 const fm=st.facingMode?{facingMode:{exact:st.facingMode==='user'?'environment':'user'}}:null,dv=nx&&nx.deviceId&&nx.deviceId!==st.deviceId?{deviceId:{exact:nx.deviceId}}:null;
 if(!fm&&!dv)return;camStop();camStart(fm||dv,fm&&dv)};
for(const id of['camTake','camPick'])$(id).addEventListener('change',async e=>{const f=e.target.files[0],ss=CAM.sess,st=CAM.step;e.target.value='';if(!f)return;$('camBusy').textContent='Opening the picture…';let img=null;
 try{const u=await fileToURL(f,1800);img=u&&await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u})}catch(err){img=null}
 if(ss!==CAM.sess||st!==CAM.step)return;
 if(!img){$('camBusy').textContent='';toast('That file is not a picture this browser can open.');return}camTake(imgToCanvas(img,1800))});
$('camSkip').onclick=()=>{CAM.skip=true;camFree(CAM.shots[1]);CAM.shots[1]=null;camGo(2)};$('camBack').onclick=()=>camGo(2);
for(const i of[0,1]){$('camR'+i).onclick=()=>{CAM.ret=true;camGo(i)};const e=$('camE'+i);
 e.addEventListener('input',()=>{e.setAttribute('aria-valuetext',+e.value<0?'Looser':+e.value>0?'Tighter':'Middle');clearTimeout(CAM.t[i]);CAM.t[i]=setTimeout(()=>{const s=CAM.shots[i];if(!s||$('camDlg').hidden)return;s.bias=e.value/10;camCut(i);camShow()},120)})}
/* while the dialog is open: Escape closes it, Tab stays inside, Enter or Space opens a picture button, and the editor's shortcuts are off */
document.addEventListener('keydown',e=>{const d=$('camDlg');if(d.hidden)return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();camClose();return}
 if(e.key==='Tab'){const f=[...d.querySelectorAll('button,input,[tabindex="0"]')].filter(el=>!el.disabled&&el.offsetParent!==null),a=f[0],z=f[f.length-1],ae=document.activeElement;if(!a)return;
  if(!d.contains(ae)){e.preventDefault();a.focus()}else if(e.shiftKey&&ae===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&ae===z){e.preventDefault();a.focus()}return}
 const t=e.target;if((e.key==='Enter'||e.key===' ')&&t.matches&&t.matches('label[for][tabindex]')&&d.contains(t)){e.preventDefault();$(t.htmlFor).click()}});
addEventListener('pagehide',camStop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)camStop();else if(!$('camDlg').hidden&&CAM.step<2&&CAM.live)camStart()});
/* a photo sent as JPEG (to Claude, by photoBlob): see-through parts would turn black and hide dark clothes,
   so put a plain background behind them, light for dark clothes and dark for light ones */
function camSolid(c){const x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let n=0,l=0,t=0;
 for(let i=0;i<d.length;i+=16){if(d[i+3]<250)t++;if(d[i+3]>128){n++;l+=.299*d[i]+.587*d[i+1]+.114*d[i+2]}}if(!t)return c;
 x.globalCompositeOperation='destination-over';x.fillStyle=n&&l/n>150?'#4a4a4a':'#e6e4df';x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over';return c}

