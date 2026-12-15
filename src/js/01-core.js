{
const W=1024,H=1280;
const $=id=>document.getElementById(id);
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const uid=()=>Math.random().toString(36).slice(2,9);
const DEG=Math.PI/180;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),3400)}

/* ---------- fonts ---------- */
const OLDF=[['Inter','Clean sans'],['Anton','Bold tall'],['Bebas Neue','Tall capitals'],['Bungee','Street block'],['Permanent Marker','Marker pen'],['Pacifico','Script'],['Playfair Display','Fashion serif'],['Noto Sans JP','日本語 ゴシック'],['Dela Gothic One','日本語 極太'],['Yuji Syuku','日本語 筆'],['Noto Sans SC','中文 黑体'],['ZCOOL KuaiLe','中文 快乐体'],['Ma Shan Zheng','中文 毛笔'],['Cairo','عربي حديث'],['Amiri','عربي كلاسيكي'],['Reem Kufi','عربي كوفي'],['Lalezar','عربي عريض']];
/* font library: fonts/catalog.js sets window.KF_CATALOG (about 260 free, open-source fonts; makers and licences in fonts/LICENSES.txt).
   Each face is a file fonts/f/<file>.js that calls KFONT("<file>","<base64 woff2>"). It is added with a plain <script> only when a text needs it,
   so it works on claude.ai, on a web host, and from a double-clicked file without internet (fetch and @font-face url() of file:// are blocked).
   Without the fonts folder (or when even the app's own fonts cannot load) the app goes back to the old 17 fonts from Google Fonts (needs the internet). */
const KF=window.KF_CATALOG&&Array.isArray(window.KF_CATALOG.fonts)&&window.KF_CATALOG.sets?window.KF_CATALOG:null;
const GF_URL='https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=Anton&family=Bebas+Neue&family=Bungee&family=Permanent+Marker&family=Pacifico&family=Playfair+Display:ital,wght@0,700;1,700&family=Noto+Sans+JP:wght@400;900&family=Dela+Gothic+One&family=Yuji+Syuku&family=Noto+Sans+SC:wght@400;900&family=ZCOOL+KuaiLe&family=Ma+Shan+Zheng&family=Cairo:wght@400;900&family=Amiri:wght@400;700&family=Reem+Kufi:wght@400;700&family=Lalezar&display=swap';
function gfLink(){const l=document.createElement('link');l.rel='stylesheet';l.href=GF_URL;document.head.append(l)}
if(!KF)gfLink();
let kfGF=false; /* true when the library files cannot load and the old Google Fonts are used instead */
const KLANG=[['latin','English & Latin','Latin'],['arabic','Arabic','Arabic'],['persian','Persian','Persian'],['zh','中文 Chinese','中文'],['zht','繁體 Traditional Chinese','繁體'],['ja','日本語 Japanese','日本語'],['ko','한국어 Korean','한국어'],['hi','हिन्दी Hindi','हिन्दी']];
const KSAMP={latin:'Street Style',arabic:'خلاص',ja:'東京ナイト',zh:'自由梦想'};
/* every font as {id, f: family, d: description, lang, s: scripts it can write, t: style tags, p: 1 = most popular, faces: [{file,w,i}], set, miss, cov, sample} */
const KFL=KF?KF.fonts.filter(f=>f&&typeof f.id==='string'&&typeof f.f==='string'&&Array.isArray(f.faces)).map(f=>({...f,t:Array.isArray(f.t)?f.t.filter(t=>typeof t==='string'):[],s:Array.isArray(f.s)?f.s.filter(t=>typeof t==='string'):[],faces:f.faces.filter(c=>c&&typeof c.file==='string').map(c=>({file:c.file,w:+c.w||400,i:c.i?1:0,kb:+c.kb||0}))}))
 :OLDF.map(([f,d])=>{const lang=/日本語/.test(d)?'ja':/中文/.test(d)?'zh':/عربي/.test(d)?'arabic':'latin';return{id:f.toLowerCase().replace(/[^a-z0-9]/g,''),f,d,lang,t:[],s:[],p:1,faces:[],sample:KSAMP[lang]}});
const KFI=new Map(KFL.map(f=>[f.id,f])),KFN=new Map(KFL.map(f=>[f.f,f])),FACE=new Map(),KSET={};
for(const f of KFL)for(const c of f.faces)FACE.set(c.file,{w:c.w,i:c.i,fam:f.f});
if(KF)for(const k in KF.sets)KSET[k]=new Set(Array.from(String(KF.sets[k])));
/* is font f listed under language k: made for it, or able to write it (not for Latin: nearly every font can write Latin) */
const kfIn=(f,k)=>f.lang===k||k!=='latin'&&f.s.includes(k);
const FONTS=KF?KFL.map(f=>[f.f,String(f.d||'')]):OLDF;
const FONT_NAMES=FONTS.map(f=>f[0]);
const FALL='"Noto Sans JP","Noto Sans SC","Cairo",system-ui,sans-serif';
const customFonts=[];
let fv=0;
const fontReq=new Set();
const qf=n=>'"'+String(n).replace(/["\\\r\n]/g,'')+'"';
/* the chosen font first, then the library fonts that fill in the letters it does not have (see fontPlan), then the system font */
function fontStr(L,px){const fb=KF?fontPlan(L).fams.map(qf).concat('system-ui','sans-serif').join(', '):FALL;return `${L.italic?'italic ':''}${L.bold?'700':'400'} ${px}px ${qf(L.font)}, ${fb}`}
function ensureFont(L){if(KF&&!kfGF){for(const f of fontPlan(L).files)if(!faceOK.has(f))loadFace(f);return}const f=fontStr(L,40),t=L.text||'a',k=f+'|'+t;if(fontReq.has(k))return;fontReq.add(k);try{if(!document.fonts.check(f,t))document.fonts.load(f,t).then(()=>{fv++;invalidateText()}).catch(()=>{})}catch(e){}}
function invalidateText(){for(const l of S.layers)if(l.kind==='text')l._key=null;dirty('front');dirty('back')}
/* the Font list: one group per language (a font that can write Persian is also under Persian, and so on), then the user's own fonts;
   a font that is not in the list (an old project) keeps its own entry */
function fillFontSel(){const s=$('fontSel'),L=cur(),v=L&&L.kind==='text'?String(L.font):s.value;s.replaceChildren();
 const grp=(n,a)=>{if(!a.length)return;const g=document.createElement('optgroup');g.label=n;for(const[f,d]of a){const o=document.createElement('option');o.value=f;o.textContent=f+' · '+d;g.append(o)}s.append(g)},by=(a,b)=>a.f.localeCompare(b.f),fd=f=>[f.f,String(f.d||'')];
 for(const[k,n]of KLANG)grp(n,KFL.filter(f=>kfIn(f,k)).sort(by).map(fd));
 grp('Other',KFL.filter(f=>!KLANG.some(l=>l[0]===f.lang)).sort(by).map(fd));
 grp('Your fonts',customFonts.map(c=>[c.name,'Your font']));
 if(v&&![...s.options].some(o=>o.value===v)){const o=document.createElement('option');o.value=v;o.textContent=v;s.append(o)}if(v)s.value=v}
/* which face of a font a text uses, by the CSS rules: bold wants 700 or heavier (else the heaviest lighter one); normal wants 400-500, then lighter, then heavier */
function pickFace(f,L){const a=f&&f.faces||[];if(!a.length)return null;const it=!!L.italic&&a.some(c=>c.i),g=a.filter(c=>!!c.i===it),c=g.length?g:a,up=(x,y)=>x.w-y.w,dn=(x,y)=>y.w-x.w;
 return L.bold?c.filter(x=>x.w>=700).sort(up)[0]||c.filter(x=>x.w<700).sort(dn)[0]:c.filter(x=>x.w>=400&&x.w<=500).sort(up)[0]||c.filter(x=>x.w<400).sort(dn)[0]||c.filter(x=>x.w>500).sort(up)[0]}
/* can font f write the character c: the shared character set it was cut to (minus what it lacks), or its own code point ranges */
function kfCan(f,c){if(!KF)return true;if(!f)return false;
 if(f.set&&KSET[f.set]&&KSET[f.set].has(c)&&!(f._m||(f._m=new Set(Array.from(String(f.miss||''))))).has(c))return true;
 const r=Array.isArray(f.cov)?f.cov:[],p=c.codePointAt(0);let lo=0,hi=r.length-1;while(lo<=hi){const m=lo+hi>>1;if(p<r[m][0])hi=m-1;else if(p>r[m][1])lo=m+1;else return true}return false}
const KRX={kana:/[぀-ヿㇰ-ㇿｦ-ﾟ]/,hang:/[ᄀ-ᇿ㄰-㆏ꥠ-꥿가-퟿]/,han:/[⺀-⿟　-〿㐀-䶿一-鿿豈-﫿︰-﹏＀-￯]|[\u{20000}-\u{3134f}]/u,
 ar:/[؀-ۿݐ-ݿࡰ-ࣿﭐ-﷿ﹰ-﻿]/,fa:/[پچژگکی]/,hi:/[ऀ-ॿ꣠-ꣿ᳐-᳿]/,skip:/[\s\p{Cc}\p{Cf}⃣︀-️\u{1f3fb}-\u{1f3ff}\u{e0000}-\u{e01ef}]|\p{Extended_Pictographic}/u};
const KFB={ja:'Noto Sans JP',ko:'Noto Sans KR',zh:'Noto Sans SC',zht:'Noto Sans TC',arabic:'Cairo',persian:'Vazirmatn',hi:'Noto Sans Devanagari',latin:'Inter'},kfbC={};
/* the font that fills in one language: the one named above, or (when the library lacks it) the first popular clean font of that language */
function kfFall(g){if(g in kfbC)return kfbC[g];const a=KFL.filter(f=>f.lang===g&&f.faces.length),cl=f=>f.t.includes('clean'),n=KFN.get(KFB[g]);
 return kfbC[g]=(n&&n.faces.length?n:null)||a.find(f=>f.p===1&&cl(f))||a.find(cl)||a.find(f=>f.p===1)||a[0]||null}
/* for one text: the fallback families in order, and the face files to load (the chosen font's face first) */
const PLAN=new Map();
function fontPlan(L){const t=String(L.text==null?'':L.text),k=[L.font,L.bold?1:0,L.italic?1:0,t].join('\u0001');let p=PLAN.get(k);if(p)return p;
 const E=KFN.get(L.font)||null,cs=[...new Set(Array.from(t))].filter(c=>!KRX.skip.test(c)),has=r=>cs.some(c=>r.test(c)),
  hz=cs.some(c=>KSET.zht&&KSET.zht.has(c)&&!(KSET.zh&&KSET.zh.has(c)))?['zht','zh']:['zh','zht'],cjk=has(KRX.kana)?['ja',...hz,'ko']:has(KRX.hang)?['ko',...hz,'ja']:[...hz,'ja','ko'],
  ara=has(KRX.fa)?['persian','arabic']:['arabic','persian'],order=[...cjk,...ara,'hi','latin'],need=new Set();
 for(const c of cs){if(E&&kfCan(E,c))continue;
  const gs=KRX.kana.test(c)?['ja']:KRX.hang.test(c)?['ko']:KRX.han.test(c)?cjk:KRX.ar.test(c)?ara:KRX.hi.test(c)?['hi']:['latin'];
  for(const g of gs){const f=kfFall(g);if(f&&kfCan(f,c)){if(f!==E)need.add(f);break}}}
 const fl=[...need].sort((a,b)=>order.indexOf(a.lang)-order.indexOf(b.lang)),files=[];
 for(const f of[E,...fl]){const fc=f&&pickFace(f,L);if(fc)files.push(fc.file)}
 if(PLAN.size>300)PLAN.clear();PLAN.set(k,p={fams:fl.map(f=>f.f),files});return p}
/* loading one face: <script src="fonts/f/<file>.js"> once; a file that fails or takes over 25 s is dropped and tried again later. KFONT turns its base64 into a FontFace */
const faceP=new Map(),faceOK=new Set(),faceBad=new Map(),faceW=new Map();let kfSaid=false,KFP=null;
function b64buf(s){if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s).buffer;const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer}
window.KFONT=(file,b64)=>{const w=faceW.get(file),c=FACE.get(file);if(!w||!c)return;faceW.delete(file);
 try{const ff=new FontFace(c.fam,b64buf(String(b64)),{weight:String(c.w),style:c.i?'italic':'normal'});ff.load().then(()=>{document.fonts.add(ff);w.ok()},w.no)}catch(e){w.no(e)}};
/* fonts/previews.js: one tiny font per library font with only its sample text, for the font browser */
window.KFPREV=m=>{if(m&&typeof m==='object')KFP=m};
function loadFace(file,force){if(!KF||!FACE.has(file))return Promise.resolve(false);let p=faceP.get(file);if(p)return p;
 if(!force&&Date.now()-(faceBad.get(file)||0)<15e3)return Promise.resolve(false);
 p=new Promise((ok,no)=>{const s=document.createElement('script'),tm=setTimeout(()=>{if(faceW.get(file)===w)faceW.delete(file);s.remove();w.no(new Error('slow'))},25e3),w={ok:v=>{clearTimeout(tm);ok(v)},no:e=>{clearTimeout(tm);no(e)}};faceW.set(file,w);
  s.onload=()=>{s.remove();if(faceW.get(file)===w){faceW.delete(file);w.no(new Error('empty'))}};s.onerror=()=>{s.remove();if(faceW.get(file)===w)faceW.delete(file);w.no(new Error('missing'))};
  s.src='fonts/f/'+encodeURIComponent(file)+'.js';document.head.append(s)})
 .then(()=>{faceOK.add(file);fv++;if(S.layers.some(l=>l.kind==='text'&&fontPlan(l).files.includes(file)))invalidateText();return true},
  ()=>{faceP.delete(file);faceBad.set(file,Date.now());if(!kfSaid){kfSaid=true;toast('Some fonts could not load.')}return false});
 faceP.set(file,p);return p}
/* the app's own lettering (Inter, and Anton for the name) comes from the library too */
const UIF=['Inter','Anton'].flatMap(n=>{const f=KF&&KFN.get(n);return f?f.faces.map(c=>c.file):[]});
function kfFiles(layers){const s=new Set(UIF);for(const L of layers||[])if(L&&L.kind==='text')for(const f of fontPlan(L).files)s.add(f);return[...s]}
/* with the old Google Fonts only those 17 fonts (and the user's own) can be right */
const kfGFok=n=>OLDF.some(o=>o[0]===n)||customFonts.some(c=>c.name===n);
/* the names of the fonts that those text layers still wait for (empty = ready) */
function kfMissing(layers){const tx=(layers||[]).filter(L=>L&&L.kind==='text');
 if(KF&&!kfGF)return[...new Set(kfFiles(tx).filter(f=>!faceOK.has(f)).map(f=>FACE.get(f).fam))];
 return[...new Set(tx.filter(L=>{if(KF&&fontPlan(L).files.every(f=>faceOK.has(f)))return false;try{return!((!KF||kfGFok(L.font))&&document.fonts.check(fontStr(L,40),String(L.text||'a')))}catch(e){return false}}).map(L=>String(L.font)))]}
function fontsOk(layers=S.layers){return!kfMissing(layers).length}
/* waits until every face and fallback those text layers need is loaded (true), or gives up after about 15 s (false), so a file can always be made */
function kfWait(layers,say){const tx=(layers||[]).filter(L=>L&&L.kind==='text'),wait=p=>Promise.race([p,new Promise(r=>setTimeout(r,15e3))]);let t=0;
 return(async()=>{try{if(!kfMissing(tx).length)return true;if(say)t=setTimeout(()=>toast('Getting the fonts ready…'),600);
  const lf=KF?kfFiles(tx).filter(f=>!faceOK.has(f)).map(f=>loadFace(f,true)):[];
  if((!KF||kfGF)&&document.fonts)lf.push(...tx.map(L=>document.fonts.load(fontStr(L,40),String(L.text||'a')).catch(()=>{})));
  await wait(Promise.all(lf));
  await new Promise(r=>{requestAnimationFrame(()=>r());setTimeout(r,200)});return!kfMissing(tx).length}
 catch(e){return false}finally{clearTimeout(t)}})()}
/* before a picture: true when the fonts are ready; if not, it says so every time (quiet: no messages) */
function fontsReady(layers=S.layers,quiet){return kfWait(layers,!quiet).then(ok=>{if(!ok&&!quiet)toast('Some fonts are not ready yet, so some letters use a stand-in font. Try again in a moment.');return ok})}
/* before a file to print: true = make it; when fonts are missing it asks first (#fwDlg: Try again / Make it anyway / Cancel) */
function fontsGate(layers=S.layers,from){return kfWait(layers,true).then(ok=>ok||fwAsk(layers,from))}
/* start-up: the app's own fonts and the first design's fonts. If even the app's own fonts cannot load, the font files are missing: use the old Google Fonts */
function kfNoFiles(){if(!KF||kfGF)return;kfGF=true;gfLink();toast('Some font files are missing. Only a few fonts will work, and only with the internet.');invalidateText()}
function kfStart(){if(KF&&UIF.length)Promise.all(UIF.map(f=>loadFace(f,true))).then(r=>{if(!r.some(Boolean))kfNoFiles()});fontsReady(S.layers,true)}
/* the Ideas prompt lists only the most popular fonts (and any font already used), so it stays short; any library name is accepted back */
function aiFonts(){const u=new Set(S.layers.map(l=>l.font));return FONT_NAMES.filter(n=>{const f=KFN.get(n);return!f||f.p===1||u.has(n)})}

/* ---------- state ---------- */
const S={type:'tshirt',color:'#19191b',colorCode:'',mode:'shape',look:'photo',keep:false,tol:30,photos:{front:null,back:null},puff:100,layers:[],spec:null,info:null,fabric:'cotton',pm:'dtg',fabAuto:true,blk:null};
let side='front',selId=null,tab='clothes';
const assets={},imgs={};
const cur=()=>S.layers.find(l=>l.id===selId)||null;
function addAsset(url){const id='a'+uid();assets[id]=url;loadAsset(id);return id}
function loadAsset(id){if(imgs[id])return imgs[id].p;const i=new Image();const p=new Promise(r=>{i.onload=()=>r(i);i.onerror=()=>r(null)});i.src=assets[id];imgs[id]={i,p};p.then(()=>{for(const L of S.layers)if(L.asset===id){L._k1=null;L._key=null;dirty(L.side)}if(S.photos.front===id||S.photos.back===id){gKey=null;rebuild()}syncLayers()});return p}
const imgOf=id=>{const o=imgs[id];return o&&o.i.complete&&o.i.naturalWidth?o.i:null};

/* ---------- garment shapes: built from a few answers and flat measurements in cm ---------- */
const SPX=11,TOPY=200; /* at most 11 px per cm, so a design keeps its real size when the clothes change; top of the neck sits at y=200 */
const SIZES=['Kids S','Kids M','Kids L','XS','S','M','L','XL','XXL','3XL'];
/* regular crew T-shirt, flat cm [chest width 2.5 cm below the armpit, length from the high point of the shoulder]: Bella+Canvas 3001 / Gildan 64000 spec sheets; kids from CustomInk youth chart */
const SIZE_T={'Kids S':[41,52],'Kids M':[43,56],'Kids L':[46,60],XS:[42,69],S:[46,71],M:[51,74],L:[56,76],XL:[61,79],XXL:[66,81],'3XL':[71,84]};
/* sleeve length from the shoulder seam at size M; each size step adds about 1.5 cm (short) or 2.3 cm (long) */
const SLV_CM={none:0,cap:10,short:22,elbow:32,'34':43,long:66};
const OPT={
 sleeve:[['short','Short'],['cap','Very short (cap)'],['elbow','To the elbow'],['34','Three-quarter'],['long','Long'],['none','No sleeves']],
 hood:[[0,'No hood'],[1,'Hood']],
 length:[['regular','Regular'],['crop','Cropped (short)'],['long','Long (longline)']],
 neck:[['crew','Round'],['v','V'],['scoop','Wide scoop'],['boat','Boat (wide and flat)'],['henley','Buttons (henley)'],['polo','Polo collar'],['mock','High (mock neck)']],
 fit:[['regular','Regular'],['slim','Slim'],['oversized','Oversized']],
 shoulder:[['set','Normal'],['drop','Dropped'],['raglan','Raglan (diagonal seam)'],['dolman','Batwing (very wide)']],
 band:[[0,'Plain hem'],[1,'Rib band and cuffs']],
 pocket:[['none','No pocket'],['chest','Chest pocket'],['kangaroo','Front pouch']],
 zip:[[0,'No zip'],[2,'Short zip at the neck'],[1,'Zip down the front']]};
const OPT_LBL={sleeve:'Sleeves',hood:'Hood',length:'Length',neck:'Neck',fit:'Fit',shoulder:'Shoulders',band:'Bottom edge',pocket:'Pocket',zip:'Zip'};
const PRE={
 tshirt:{name:'T-shirt'},vneck:{name:'V-neck',neck:'v'},scoop:{name:'Scoop neck',neck:'scoop',fit:'slim'},henley:{name:'Henley',neck:'henley'},
 polo:{name:'Polo',neck:'polo'},pocket:{name:'Pocket tee',pocket:'chest'},raglan:{name:'Raglan tee',shoulder:'raglan',sleeve:'34'},
 oversized:{name:'Oversized',fit:'oversized',shoulder:'drop'},longline:{name:'Longline',length:'long'},crop:{name:'Crop top',length:'crop',fit:'slim'},
 capsl:{name:'Cap sleeve',sleeve:'cap',fit:'slim'},long:{name:'Long sleeve',sleeve:'long'},mock:{name:'Mock neck',sleeve:'long',neck:'mock',fit:'slim'},
 muscle:{name:'Muscle tee',sleeve:'none',shoulder:'drop'},tank:{name:'Tank top',sleeve:'none'},
 sweat:{name:'Sweatshirt',sleeve:'long',band:1},hoodie:{name:'Hoodie',sleeve:'long',band:1,hood:1,pocket:'kangaroo'},
 zip:{name:'Zip hoodie',sleeve:'long',band:1,hood:1,zip:1,pocket:'kangaroo'},sshood:{name:'Short-sleeve hoodie',hood:1,pocket:'kangaroo'},
 crophood:{name:'Cropped hoodie',sleeve:'long',band:1,hood:1,length:'crop',fit:'oversized',shoulder:'drop'},
 boat:{name:'Boat neck',neck:'boat',sleeve:'34',fit:'slim'},batwing:{name:'Batwing',shoulder:'dolman',fit:'oversized'},jersey:{name:'Sports jersey',neck:'v',shoulder:'raglan'},
 rugby:{name:'Rugby shirt',neck:'polo',sleeve:'long',band:1},qzip:{name:'Quarter-zip',neck:'mock',sleeve:'long',band:1,zip:2}};
const SPEC0={sleeve:'short',hood:0,length:'regular',neck:'crew',fit:'regular',shoulder:'set',band:0,pocket:'none',zip:0,size:'M'};
const MKEYS=[['chest','Chest width','armpit to armpit'],['length','Length','top of the shoulder, next to the collar, down to the bottom edge'],['shoulder','Shoulder width','shoulder seam to shoulder seam'],['sleeve','Sleeve length','shoulder seam to the end of the sleeve']];
/* extra points of measure from tech packs (Orvis / Gildan / Bella+Canvas definitions); empty means worked out automatically */
const MX=[['neckw','Neck width','seam to seam across the neck opening, at the top of the shoulders (about 17–18 cm)'],['fdrop','Front neck drop','from the line between the two shoulder tops straight down to the front neck seam (crew about 8–9 cm)'],['armhole','Armhole','straight line from the shoulder seam point down to the armpit (about 23–25 cm)'],['opening','Sleeve opening','straight across the end of the sleeve, edge to edge (short sleeve about 16–18 cm)'],['hem','Bottom width','straight across the bottom edge, side to side'],['bandh','Rib band height','height of the bottom rib band or hem (hoodie about 6–7 cm)'],['pocketh','Pocket height','height of the front pouch pocket (about 20–22 cm)']];
const SIZE_STEP=s=>SIZES.indexOf(s)-SIZES.indexOf('M');
const MDEP={neck:['neckw','fdrop'],sleeve:['sleeve','opening'],length:['length'],fit:['chest','shoulder','sleeve'],size:['chest','length','shoulder','sleeve'],band:['chest','length'],hood:['chest'],shoulder:['shoulder','sleeve']};
/* hoodies and sweatshirts run about one size wider and 2-3 cm shorter (Gildan 18500); oversized adds 4-10 cm; crop is about 0.72 of the length; longline adds 6-10 cm */
function defM(sp){const[c0,l0]=SIZE_T[sp.size]||SIZE_T.M,si=SIZE_STEP(sp.size),kid=sp.size.startsWith('Kids');
 const chest=Math.round(c0*({slim:.94,regular:1,oversized:1.15}[sp.fit]||1)*(sp.band||sp.hood?1.1:1));
 const length=Math.round(l0*({crop:.72,regular:1,long:1.11}[sp.length]||1)*(sp.band?.965:1));
 const shoulder=Math.round(chest*(sp.shoulder==='drop'||sp.shoulder==='dolman'?1.1:sp.fit==='slim'?.88:.9));
 const b=SLV_CM[sp.sleeve]||0,sleeve=b?Math.round((kid?b*.72:b+si*(b>40?2.3:1.5))*(sp.shoulder==='drop'||sp.shoulder==='dolman'?.85:1)):0;
 return{chest,length,shoulder,sleeve}}
const optOk=(k,v)=>OPT[k].some(e=>e[0]===v);
function normSpec(o,type){const p=PRE[type]||{},sp={...SPEC0};for(const k in OPT){if(optOk(k,p[k]))sp[k]=p[k];if(o&&optOk(k,o[k]))sp[k]=o[k]}
 if(o&&SIZES.includes(o.size))sp.size=o.size;const d=defM(sp),m={};for(const k in d){const v=+(o&&o.m&&o.m[k]);m[k]=o&&o.m&&o.m[k]!==''&&o.m[k]!=null&&isFinite(v)&&v>=0?Math.min(200,v):d[k]}for(const[k]of MX){const v=+(o&&o.m&&o.m[k]);m[k]=o&&o.m&&o.m[k]!==''&&o.m[k]!=null&&isFinite(v)&&v>0?Math.min(200,v):''}sp.m=m;return sp}
function presetSpec(k,size){return normSpec({size:size||'M'},k)}
const optLabel=(k,v)=>(OPT[k].find(e=>e[0]===v)||[,''])[1];
function describe(sp){return Object.keys(OPT).map(k=>OPT_LBL[k]+': '+optLabel(k,sp[k]).toLowerCase()).join(', ')+`; size ${sp.size}; chest ${sp.m.chest} cm, length ${sp.m.length} cm`+(sp.m.sleeve?`, sleeve ${sp.m.sleeve} cm`:'')}

function garOf(sp){
 const m=sp.m,C=clamp(+m.chest||52,20,120),L=clamp(+m.length||72,20,160),hasS=sp.sleeve!=='none',Sl=hasS?clamp(+m.sleeve||20,3,95):0,k=C/52,ex=n=>+m[n]>0?+m[n]:0;
 const Sh=clamp(+m.shoulder||C*.88,C*.6,C*1.4),nk=sp.hood?'hood':sp.neck,drop=sp.shoulder==='drop';
 const dol=sp.shoulder==='dolman'&&hasS;let Nw=(nk==='scoop'?22:nk==='boat'?27:nk==='mock'?15.5:nk==='polo'?16:18)*k;if(!hasS&&!drop)Nw+=6*k;if(ex('neckw'))Nw=clamp(ex('neckw'),8,C*.8);
 let AD=C*(dol?.74:drop||!hasS?.5:sp.fit==='slim'?.42:.44),hemW=C*(sp.fit==='slim'?.96:1)*(sp.band?.92:1);
 const P=[[-Nw/2,0,.9]];let ms={},SoV=0;if(ex('hem'))hemW=clamp(ex('hem'),C*.6,C*1.5);
 if(ex('armhole')&&hasS&&!dol){const dx=Math.max(0,(C-Sh)/2);AD=(drop?3.2:2.2)+Math.sqrt(Math.max(9,ex('armhole')**2-dx*dx))}
 if(hasS){
  const t=clamp((Sl-20)/42,-.3,1),a=((drop?44:36)+t*(drop?28:34))*DEG,ca=Math.cos(a),sa=Math.sin(a);
  const So=ex('opening')?clamp(ex('opening'),4,C*.8):C*(Sl<12?.4:.37-.17*Math.max(0,t))*(sp.band&&Sl>30?.85:1);
  SoV=So;const S=[-Sh/2,drop?3.2:2.2],O=[S[0]-Sl*ca,S[1]+Sl*sa];let I=[O[0]+So*sa,O[1]+So*ca];
  /* the underarm edge runs nearly parallel to the top of the sleeve (at most 8° steeper); otherwise the inner corner
     drops below the armpit and makes a sharp point. Then the inner corner is where that edge meets the opening line. */
  if(ex('opening')){if(I[0]>-C/2-1)I=[-C/2-1,I[1]];if(!ex('armhole'))AD=Math.max(AD,I[1]-.3);else I=[I[0],Math.max(I[1],AD+1)]}
  else{const A=[-C/2,AD],b=a+8*DEG,cb=Math.cos(b),sb=Math.sin(b),dx=A[0]-I[0],dy=I[1]-A[1];
   if(dx>0&&Math.atan2(dy,dx)>b){const tt=(-(O[0]-A[0])*ca+sa*(O[1]-A[1]))/Math.cos(b-a);if(tt>2)I=[A[0]-tt*cb,A[1]+tt*sb]}}
  if(!ex('opening')&&I[0]>-C/2-1)I=[-C/2-1,Math.max(AD+1,Math.min(I[1],O[1]+So))]; /* very short sleeves: the sleeve edge runs straight to the armpit */
  P.push([S[0],S[1],2.8],[O[0],O[1],1],[I[0],I[1],1.4],[-C/2,AD,3.4]);ms={shoulder:[S,[-S[0],S[1]]],sleeve:[S,[(O[0]+I[0])/2,(O[1]+I[1])/2]]};
 }else{const strap=drop?Math.max(4*k,(Sh-Nw)/2):5*k,so=-Nw/2-strap;P.push([so,drop?2:0,.8],[so+2.2*k,AD*.58,8*k],[-C/2,AD+1,2]);ms={shoulder:[[so,drop?2:0],[-so,drop?2:0]]}}
 P.push([-hemW/2,L,sp.band?1.2:1.8]);
 ms.chest=[[-C/2,AD+1],[C/2,AD+1]];ms.length=[[-Nw/2,0],[-Nw/2,L]];
 const fnd=ex('fdrop')&&nk!=='hood'?clamp(ex('fdrop'),1,40):nk==='v'?14*k:nk==='scoop'?12*k:nk==='boat'?3.5*k:nk==='polo'?6*k:nk==='mock'?2.5*k:8.5*k;
 const hd=sp.hood?{hw:Nw/2+3.5*k,ht:9*k,y0:6.5*k}:null;
 let maxX=0,maxY=L,minY=0;for(const p of P){maxX=Math.max(maxX,-p[0]);maxY=Math.max(maxY,p[1])}
 if(hd){maxX=Math.max(maxX,hd.hw+3.2*k);minY=-hd.ht}else if(nk==='mock')minY=-3.6*k;
 const s=Math.min(SPX,W*.47/maxX,(H-24-TOPY)/maxY,minY<0?(TOPY-16)/-minY:99);
 const X=x=>512+x*s,Y=y=>TOPY+y*s,pt=p=>[X(p[0]),Y(p[1])];
 const bandH=sp.band?(ex('bandh')?clamp(ex('bandh'),1,20):6.5*k):0,botCm=L-bandH;
 let ph=0;if(sp.pocket==='kangaroo')ph=ex('pocketh')?clamp(ex('pocketh'),5,L*.6):clamp(.32*L,10*k,23*k);
 const fTop=(hd?13*k:Math.max(fnd,2.5*k)+3*k),fBot=(ph?botCm-ph-2*k:L-(sp.band?8.5*k:5*k));
 const fw=Math.min(30,C*.6),fh=clamp(fBot-fTop,5,40),bTop=hd?12*k:9*k,bh=clamp(L-(sp.band?8.5*k:5*k)-bTop,5,45);
 const g={sp,s,k,C,L,Nw,AD,fnd,hasS,drop,nk,X,Y,Sh,Sl,So:SoV,hemW,bandH,phC:ph,dol,
  pts:P.map(p=>[X(p[0]),Y(p[1]),p[2]*s]),neck:[512,Y(2.2*k),Nw*.6*s],
  sl:hasS?(sp.band&&Sl>30?'cuff':'hem'):null,band:sp.band,hood:!!hd,pocket:sp.pocket,zip:sp.zip,raglan:sp.shoulder==='raglan'&&hasS,
  hd:hd&&{hw:hd.hw*s,top:Y(-hd.ht),y0:Y(hd.y0),c1x:3.2*k*s,c1y:Y(-2.4*k)},
  bandPx:bandH*s,ph:ph*s,
  pa:{front:{x:512-fw/2*s,y:Y(fTop),w:fw*s,h:fh*s,cw:fw,ch:fh},back:{x:512-fw/2*s,y:Y(bTop),w:fw*s,h:bh*s,cw:fw,ch:bh}},
  ms:Object.fromEntries(Object.entries(ms).map(([n,[a,b]])=>[n,[pt(a),pt(b)]]))};
 return g}
function roundPath(pts){const p=new Path2D(),n=pts.length,a=pts[n-1],b=pts[0];p.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);for(let i=0;i<n;i++){const q=pts[i],r=pts[(i+1)%n];p.arcTo(q[0],q[1],r[0],r[1],q[2])}p.closePath();return p}
function bodyPath(g){const L=g.pts,R=L.slice().reverse().map(p=>[W-p[0],p[1],p[2]]);return roundPath([...L,...R,g.neck])}
function hoodPath(g){const h=g.hd,p=new Path2D();p.moveTo(512-h.hw,h.y0);p.bezierCurveTo(512-h.hw-h.c1x,h.c1y,512-h.hw*.75,h.top,512,h.top);p.bezierCurveTo(512+h.hw*.75,h.top,512+h.hw+h.c1x,h.c1y,512+h.hw,h.y0);p.closePath();return p}
function collarPath(g){const w=g.Nw*.48*g.s,t=g.Y(-3.6*g.k),b=g.Y(1.4*g.k),p=new Path2D();p.moveTo(512-w,b);p.lineTo(512-w*.96,t+6);p.quadraticCurveTo(512,t-6,512+w*.96,t+6);p.lineTo(512+w,b);p.closePath();return p}
function silPaths(g){const a=[bodyPath(g)];if(g.hood)a.push(hoodPath(g));if(g.nk==='mock')a.push(collarPath(g));return a}
function maskOf(g){const c=cv(W,H),x=c.getContext('2d');x.fillStyle='#000';for(const p of silPaths(g))x.fill(p);return c}
const line=(a,b)=>{const p=new Path2D();p.moveTo(a[0],a[1]);p.lineTo(b[0],b[1]);return p};
function mirror(x,f){f();x.save();x.translate(W,0);x.scale(-1,1);f();x.restore()}
function soft(x,path,w,col,blur){const s=Math.sign(x.getTransform().a)||1;x.save();x.shadowColor=col;x.shadowBlur=blur;x.shadowOffsetX=W*3;x.translate(-W*3*s,0);x.lineWidth=w;x.lineCap='round';x.strokeStyle='#000';x.stroke(path);x.restore()}
function stitch(x,path,dash=true){x.save();x.setLineDash(dash?[9,7]:[]);x.lineWidth=2.2;x.strokeStyle='rgba(0,0,0,.30)';x.stroke(path);x.translate(0,1.6);x.strokeStyle='rgba(255,255,255,.16)';x.stroke(path);x.restore()}
let noiseC=null;
function noise(x){if(!noiseC){noiseC=cv(128,128);const nx=noiseC.getContext('2d'),d=nx.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){const v=238+Math.random()*17;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}nx.putImageData(d,0,0)}x.save();x.globalCompositeOperation='multiply';x.fillStyle=x.createPattern(noiseC,'repeat');x.fillRect(0,0,W,H);x.restore()}
function innerShade(mask){
 const c=cv(W,H),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
 const o=cv(W,H),ox=o.getContext('2d');ox.fillStyle='#000';ox.fillRect(0,0,W,H);ox.globalCompositeOperation='destination-out';ox.drawImage(mask,0,0);
 x.save();x.shadowColor='rgba(0,0,0,.42)';x.shadowBlur=50;x.shadowOffsetX=W*3;x.drawImage(o,-W*3,0);x.restore();return{c,x}}
function genShade(mask){const{c,x}=innerShade(mask);noise(x);return c}
function flatBase(mask,shade,color){const c=cv(W,H),x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,W,H);x.globalCompositeOperation='multiply';x.drawImage(shade,0,0);x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);return c}
function tplShade(g,mask){
 const{c,x}=innerShade(mask),P=g.pts,hem=P[P.length-1],hy=hem[1],ny=P[0][1];
 mirror(x,()=>{if(g.sl){const A=P[4],q=new Path2D();q.moveTo(A[0]+6,A[1]+24);q.quadraticCurveTo(A[0]+(512-A[0])*.35,A[1]+(hy-A[1])*.18,A[0]+(512-A[0])*.6,A[1]+(hy-A[1])*.25);soft(x,q,16,'rgba(0,0,0,.10)',26)}
  const w=new Path2D(),wy=ny+(hy-ny)*.79;w.moveTo(hem[0]+30,wy);w.quadraticCurveTo(hem[0]+(512-hem[0])*.5,wy+30,hem[0]+(512-hem[0])*.8,wy+(hy-wy)*.4);soft(x,w,14,'rgba(0,0,0,.07)',24)});
 noise(x);return c}
function tplHi(mask){const c=cv(W,H),x=c.getContext('2d');const g=x.createRadialGradient(512,560,40,512,560,470);g.addColorStop(0,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);return c}
function hoodOpening(g){const s=g.s,k=g.k,Y=g.Y,ow=(g.Nw/2+.9*k)*s,o=new Path2D();o.moveTo(512-ow,Y(3.9*k));o.bezierCurveTo(512-ow-.8*k*s,Y(-3.5*k),512-ow*.55,Y(-5.1*k),512,Y(-5.1*k));o.bezierCurveTo(512+ow*.55,Y(-5.1*k),512+ow+.8*k*s,Y(-3.5*k),512+ow,Y(3.9*k));o.lineTo(512,Y(11.2*k));o.closePath();return o}
/* the dark inside of the neck seen from the front: used on the clothes and on the small pictures */
function neckHole(g){
 if(g.hood)return hoodOpening(g);
 const n0=g.pts[0],ny=n0[1],nx=n0[0],by=2*g.neck[1]-ny,p=new Path2D();
 if(g.nk==='mock'){p.ellipse(512,g.Y(-3.6*g.k)+5,g.Nw*.42*g.s,1.1*g.k*g.s,0,0,7);return p}
 p.moveTo(nx,ny);if(g.nk==='v')p.lineTo(512,g.Y(g.fnd));else if(g.nk==='polo')p.lineTo(512,g.Y(5.7*g.k));else p.quadraticCurveTo(512,2*g.Y(g.fnd)-ny,W-nx,ny);
 if(g.nk==='v'||g.nk==='polo')p.lineTo(W-nx,ny);p.quadraticCurveTo(512,by,nx,ny);p.closePath();return p}
function frontNeckLine(g){const n0=g.pts[0],ny=n0[1],p=new Path2D();p.moveTo(n0[0],ny);if(g.nk==='v'){p.lineTo(512,g.Y(g.fnd));p.lineTo(W-n0[0],ny)}else p.quadraticCurveTo(512,2*g.Y(g.fnd)-ny,W-n0[0],ny);return p}
function button(x,cx,cy,r){x.beginPath();x.arc(cx,cy,r,0,7);x.fillStyle='rgba(245,245,240,.95)';x.fill();x.lineWidth=1.5;x.strokeStyle='rgba(0,0,0,.4)';x.stroke()}
function tplDet(g,sd,mask){
 const c=cv(W,H),x=c.getContext('2d'),P=g.pts,n0=P[0],ny=n0[1],front=sd==='front',hy=P[P.length-1][1],s=g.s,k=g.k,Y=g.Y,u=v=>v*k*s;
 if(g.band){const bh=g.bandPx;x.fillStyle='rgba(0,0,0,.07)';x.fillRect(0,hy-bh,W,bh);x.save();x.strokeStyle='rgba(0,0,0,.10)';x.lineWidth=2;for(let i=0;i<W;i+=11){x.beginPath();x.moveTo(i,hy-bh);x.lineTo(i,hy);x.stroke()}x.restore();stitch(x,line([0,hy-bh],[W,hy-bh]),false)}
 else stitch(x,line([0,hy-u(2.4)],[W,hy-u(2.4)]));
 if(g.sl)mirror(x,()=>{
  const a=P[2],b=P[3],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],m=[(P[1][0]+P[4][0])/2,(P[1][1]+P[4][1])/2];
  let dx=m[0]-mid[0],dy=m[1]-mid[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  const ex=(b[0]-a[0])*.15,ey=(b[1]-a[1])*.15,A=[a[0]-ex,a[1]-ey],B=[b[0]+ex,b[1]+ey];
  if(g.sl==='hem'){const o=Math.min(u(2.2),l*.3);stitch(x,line([A[0]+dx*o,A[1]+dy*o],[B[0]+dx*o,B[1]+dy*o]))}
  else{const D=Math.min(u(6),l*.4),band=new Path2D();band.moveTo(A[0],A[1]);band.lineTo(B[0],B[1]);band.lineTo(B[0]+dx*D,B[1]+dy*D);band.lineTo(A[0]+dx*D,A[1]+dy*D);band.closePath();x.save();x.fillStyle='rgba(0,0,0,.07)';x.fill(band);x.strokeStyle='rgba(0,0,0,.10)';x.lineWidth=2;for(let t=0;t<=1.001;t+=1/16){const px=A[0]+(B[0]-A[0])*t,py=A[1]+(B[1]-A[1])*t;x.beginPath();x.moveTo(px,py);x.lineTo(px+dx*D,py+dy*D);x.stroke()}x.restore();stitch(x,line([A[0]+dx*D,A[1]+dy*D],[B[0]+dx*D,B[1]+dy*D]),false)}
  const sm=new Path2D();x.save();x.lineWidth=2;x.strokeStyle='rgba(0,0,0,.22)';
  if(g.raglan){sm.moveTo(n0[0]+u(1.2),ny+u(1.4));sm.quadraticCurveTo(g.X(-g.Nw/2-(g.C/2-g.Nw/2)*.3),g.Y(g.AD*.6),P[4][0],P[4][1]);x.stroke(sm);x.restore();stitch(x,sm)}
  else if(g.sp.shoulder!=='dolman'){sm.moveTo(P[1][0],P[1][1]);sm.quadraticCurveTo(P[1][0]+(g.sl==='cuff'||g.drop?u(2.6):-u(.4)),(P[1][1]+P[4][1])/2,P[4][0],P[4][1]);x.stroke(sm);x.restore()}else x.restore()
 });
 if(!g.sl)mirror(x,()=>{const a=new Path2D();a.moveTo(P[1][0],P[1][1]);a.quadraticCurveTo(P[2][0]+u(1.2),P[2][1]+u(1.6),P[3][0],P[3][1]);stitch(x,a)});
 if(g.hood){
  if(front){
   const o=hoodOpening(g);
   x.fillStyle='rgba(0,0,0,.45)';x.fill(o);x.save();x.lineWidth=18;x.strokeStyle='rgba(255,255,255,.07)';x.stroke(o);x.restore();stitch(x,o);
   x.save();x.lineWidth=3;x.strokeStyle='rgba(0,0,0,.18)';x.stroke(hoodPath(g));x.restore();
   if(g.pocket==='kangaroo'&&g.zip!==1){const bt=hy-g.bandPx,top=bt-g.ph,tw=.18*g.C*s,bw=.27*g.C*s,cs=bt-g.ph*.49,kp=new Path2D();
    kp.moveTo(512-tw,top);kp.lineTo(512+tw,top);kp.quadraticCurveTo(512+tw+(bw-tw)*.55,top+(cs-top)*.68,512+bw,cs);kp.lineTo(512+bw,bt);kp.lineTo(512-bw,bt);kp.lineTo(512-bw,cs);kp.quadraticCurveTo(512-tw-(bw-tw)*.55,top+(cs-top)*.68,512-tw,top);kp.closePath();
    x.fillStyle='rgba(0,0,0,.05)';x.fill(kp);stitch(x,kp);mirror(x,()=>{const q=new Path2D();q.moveTo(512-tw,top+2);q.quadraticCurveTo(512-tw-(bw-tw)*.55,top+(cs-top)*.68,512-bw,cs);soft(x,q,6,'rgba(0,0,0,.35)',10)})}
   const vb=Y(11.2*k);
   for(const sgn of[-1,1]){const sx=512+sgn*u(1.9),ex=512+sgn*u(2.7),sy=vb-u(2.5),ey=vb+u(11.4);x.save();x.lineCap='round';x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.22)';x.stroke(line([sx,sy],[ex,ey]));x.lineWidth=6;x.strokeStyle='rgba(242,242,242,.92)';x.stroke(line([sx,sy],[ex,ey]));x.lineWidth=8;x.strokeStyle='rgba(40,40,40,.85)';x.stroke(line([ex+(sx-ex)*.12,ey-u(1.7)],[ex,ey]));x.restore()}
  }else{stitch(x,line([512,g.hd.top+6],[512,g.hd.y0-4]),false);soft(x,line([512-g.hd.hw+12,g.hd.y0+4],[512+g.hd.hw-12,g.hd.y0+4]),8,'rgba(0,0,0,.30)',14)}
 }else if(front){
  const ins=neckHole(g);
  if(g.nk==='mock'){const cp=collarPath(g);x.save();x.clip(cp);x.fillStyle='rgba(0,0,0,.06)';x.fillRect(0,0,W,H);x.strokeStyle='rgba(0,0,0,.10)';x.lineWidth=2;for(let i=0;i<W;i+=10){x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke()}x.restore();x.fillStyle='rgba(0,0,0,.42)';x.fill(ins);
   const sl=new Path2D();sl.moveTo(512-g.Nw*.48*s,Y(1.2*k));sl.quadraticCurveTo(512,Y(3*k),512+g.Nw*.48*s,Y(1.2*k));stitch(x,sl)}
  else if(g.nk==='polo'){
   x.fillStyle='rgba(0,0,0,.4)';x.fill(ins);
   const py=Y(5.7*k);x.save();x.strokeStyle='rgba(0,0,0,.3)';x.lineWidth=2;x.strokeRect(512-u(1.5),py,u(3),u(12.6));x.restore();stitch(x,line([512-u(1.5),py+u(12.4)],[512+u(1.5),py+u(12.4)]));
   const nx=n0[0];mirror(x,()=>{const f=new Path2D();f.moveTo(nx,ny-2);f.lineTo(nx-u(2.7),ny+u(3.5));f.quadraticCurveTo(nx,ny+u(7),512-u(2.4),ny+u(9.6));f.lineTo(512,py);f.closePath();x.fillStyle='rgba(255,255,255,.06)';x.fill(f);soft(x,f,4,'rgba(0,0,0,.35)',10);x.save();x.lineWidth=2.5;x.strokeStyle='rgba(0,0,0,.35)';x.stroke(f);x.restore()});
   for(const d of[8.7,12.3,15.9])button(x,512,ny+u(d),u(.55)+2);
  }else{
   x.fillStyle='rgba(0,0,0,.42)';x.fill(ins);const fp=frontNeckLine(g);
   x.save();x.translate(0,u(.95));x.lineWidth=u(1.9);x.strokeStyle='rgba(0,0,0,.08)';x.stroke(fp);x.restore();
   x.save();x.translate(0,u(1.9));stitch(x,fp);x.restore();
   x.save();x.lineWidth=2;x.strokeStyle='rgba(255,255,255,.14)';x.stroke(fp);x.restore();
   if(g.nk==='henley'){const t=Y(g.fnd)+u(1.4);x.save();x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=2;x.strokeRect(512-u(1.4),t,u(2.8),u(11));x.restore();stitch(x,line([512-u(1.4),t+u(10.8)],[512+u(1.4),t+u(10.8)]));for(const d of[2.6,5.6,8.6])button(x,512,t+u(d),u(.5)+2)}
  }
 }else{
  const bp=new Path2D();bp.moveTo(n0[0],ny);bp.quadraticCurveTo(512,2*g.neck[1]-ny,W-n0[0],ny);
  if(g.nk==='mock'){const cp=collarPath(g);x.save();x.clip(cp);x.fillStyle='rgba(0,0,0,.06)';x.fillRect(0,0,W,H);x.restore();stitch(x,bp)}
  else{x.save();x.translate(0,u(.8));x.lineWidth=g.nk==='polo'?u(2.4):u(1.6);x.strokeStyle='rgba(0,0,0,.08)';x.stroke(bp);x.restore();
   x.save();x.translate(0,g.nk==='polo'?u(2.1):u(1.6));stitch(x,bp);x.restore()}
 }
 if(front&&g.pocket==='chest'){const px=512+.12*g.C*s,py=Y(Math.max(g.fnd,8*k)+7*k),pw=u(11),ph=u(13),pk=new Path2D();pk.moveTo(px,py);pk.lineTo(px+pw,py);pk.lineTo(px+pw,py+ph-u(1.6));pk.lineTo(px+pw/2,py+ph);pk.lineTo(px,py+ph-u(1.6));pk.closePath();x.fillStyle='rgba(0,0,0,.05)';x.fill(pk);stitch(x,pk);soft(x,line([px+2,py+1],[px+pw-2,py+1]),5,'rgba(0,0,0,.3)',8)}
 if(front&&g.zip){const zt=g.hood?Y(11.2*k):g.nk==='mock'?Y(-3.4*k):Y(g.fnd),ze=g.zip===2?Math.min(hy-u(4),zt+u(20)):hy;x.save();x.setLineDash([3,3]);x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.5)';x.stroke(line([512,zt],[512,ze]));x.setLineDash([]);x.lineWidth=2;x.strokeStyle='rgba(210,210,210,.5)';x.stroke(line([512,zt],[512,ze]));x.fillStyle='rgba(215,215,215,.95)';x.fillRect(503,zt+8,18,42);x.restore();
  if(g.pocket==='kangaroo'&&g.zip===1){const bt=hy-g.bandPx,bw=.27*g.C*s;mirror(x,()=>stitch(x,line([512-bw*.95,bt-g.ph*.85],[512-bw*.72,bt-g.ph*.05])))}}
 x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);return c}
const tplCache=new Map();
function tplFor(sp){const key=JSON.stringify(sp);let t=tplCache.get(key);if(t)return t;const g=garOf(sp),mask=maskOf(g);
 t={g,mask,shade:tplShade(g,mask),hi:tplHi(mask),det:{front:tplDet(g,'front',mask),back:tplDet(g,'back',mask)},bases:{}};
 if(tplCache.size>4)tplCache.delete(tplCache.keys().next().value);tplCache.set(key,t);return t}
function tplBase(t,color){if(t.bases[color])return t.bases[color];t.bases={};return t.bases[color]=flatBase(t.mask,t.shade,color)}
/* small picture of a shape, for the buttons */
function iconOf(g){const c=cv(108,135),x=c.getContext('2d');x.scale(108/W,135/H);x.fillStyle='#a0a0a8';for(const p of silPaths(g))x.fill(p);x.fillStyle='rgba(0,0,0,.35)';x.fill(neckHole(g));return c.toDataURL()}

/* ---------- saved kinds of clothes: shapes from photos (front/back outlines) or from the shape maker (spec) ---------- */
let kinds=[];const kindImgs={};
const KEY='teestudio.kinds';
function loadKinds(){try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');kinds=Array.isArray(v)?v.filter(okKind).map(cleanKind):[]}catch(e){kinds=[]}}
function storeKinds(){try{localStorage.setItem(KEY,JSON.stringify(kinds));return true}catch(e){return false}}
const okKind=k=>!!k&&typeof k.id==='string'&&typeof k.name==='string'&&(['front','back'].every(s=>typeof k[s]==='string'&&k[s].startsWith('data:image/png'))||(!!k.spec&&typeof k.spec==='object'));
/* keep only known fields; a spec kind is rebuilt from its answers and measurements */
function cleanKind(k){const o={id:k.id,name:String(k.name).slice(0,24)};if(typeof k.fabric==='string'&&/^[a-z0-9]{2,16}$/.test(k.fabric))o.fabric=k.fabric;if(k.spec&&typeof k.spec==='object'&&!(typeof k.front==='string'))o.spec=normSpec(k.spec);else{o.front=k.front;o.back=k.back;if(+k.s>0&&+k.s<=SPX)o.s=+k.s;if(k.info&&typeof k.info==='object')o.info=normInfo(k.info)}return o}
const kindOf=t=>typeof t==='string'&&t.startsWith('k:')?kinds.find(k=>'k:'+k.id===t)||null:null;
const kindLabel=t=>PRE[t]?PRE[t].name:t==='custom'?'My shape':(kindOf(t)?.name||'piece of clothing');
function kindImg(k,sd){const key=k.id+sd;let o=kindImgs[key];if(!o){const i=new Image();o=kindImgs[key]={i};i.onload=()=>{gKey=null;rebuild();buildClothesUI();syncClothes()};i.src=k[sd]}return o.i.complete&&o.i.naturalWidth?o.i:null}
let kC={id:null};
function kindTpl(k){
 if(kC.id===k.id)return kC;const sides={};
 for(const sd of['front','back']){const im=kindImg(k,sd);if(!im)return null;const m=cv(W,H);m.getContext('2d').drawImage(im,0,0,W,H);const shade=genShade(m);sides[sd]={mask:m,shade,hi:tplHi(m),bases:{}}}
 return kC={id:k.id,sides}}

/* ---------- image helpers ---------- */
function imgToCanvas(img,max){let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;const k=Math.min(1,max/Math.max(w,h));const c=cv(w*k,h*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c}
function hasAlphaBorder(c){const x=c.getContext('2d'),w=c.width,h=c.height,d=x.getImageData(0,0,w,h).data;let n=0,t=0;const chk=i=>{t++;if(d[i*4+3]<30)n++};for(let i=0;i<w;i+=3){chk(i);chk((h-1)*w+i)}for(let j=0;j<h;j+=3){chk(j*w);chk(j*w+w-1)}return n/t>.3}
function removeBg(c,mode,tol){
 if(mode==='none')return c;const o=cv(c.width,c.height),x=o.getContext('2d');x.drawImage(c,0,0);
 const w=o.width,h=o.height,d=x.getImageData(0,0,w,h),p=d.data,T=tol*2.2;
 if(mode==='white'){for(let i=0;i<p.length;i+=4){const ds=Math.hypot(255-p[i],255-p[i+1],255-p[i+2]);if(ds<T)p[i+3]=0;else if(ds<T*1.35)p[i+3]=Math.min(p[i+3],255*(ds-T)/(T*.35))}}
 else{
  const avg=(sx,sy)=>{let r=0,g=0,b=0,n=0;for(let j=0;j<6;j++)for(let i=0;i<6;i++){const X=clamp(Math.round(sx)+i,0,w-1),Y=clamp(Math.round(sy)+j,0,h-1),k=(Y*w+X)*4;r+=p[k];g+=p[k+1];b+=p[k+2];n++}return[r/n,g/n,b/n]};
  const seeds=[avg(0,0),avg(w-6,0),avg(0,h-6),avg(w-6,h-6),avg(w/2-3,0),avg(w/2-3,h-6)];
  const dist=k=>{let m=1e9;for(const s of seeds){const v=Math.hypot(p[k]-s[0],p[k+1]-s[1],p[k+2]-s[2]);if(v<m)m=v}return m};
  const vis=new Uint8Array(w*h),st=[];
  const push=i=>{if(!vis[i]){if(p[i*4+3]<20||dist(i*4)<T){vis[i]=1;st.push(i)}else vis[i]=2}};
  for(let i=0;i<w;i++){push(i);push((h-1)*w+i)}for(let j=0;j<h;j++){push(j*w);push(j*w+w-1)}
  while(st.length){const i=st.pop();p[i*4+3]=0;const X=i%w,Y=(i-X)/w;if(X>0)push(i-1);if(X<w-1)push(i+1);if(Y>0)push(i-w);if(Y<h-1)push(i+w)}
  for(let i=0;i<w*h;i++)if(vis[i]===2)p[i*4+3]=Math.min(p[i*4+3],150);
 }
 x.putImageData(d,0,0);return o}
function bbox(c){const x=c.getContext('2d'),w=c.width,h=c.height,d=x.getImageData(0,0,w,h).data;let a=w,b=h,e=-1,f=-1;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>40){if(i<a)a=i;if(i>e)e=i;if(j<b)b=j;if(j>f)f=j}return e<0?null:{x:a,y:b,w:e-a+1,h:f-b+1}}

/* ---------- garment from photos ---------- */
/* answers about clothes in the designer's photos; '' means "not sure" */
const KIND_EXTRA=[['dress','Dress'],['jacket','Jacket'],['shirt','Shirt with buttons'],['other','Something else']];
const FABRIC=[['','Not sure'],['cotton','Cotton'],['poly','Polyester'],['blend','Cotton and polyester mix']];
const INFO_KEYS=['sleeve','hood','length','neck','fit','shoulder','band','pocket','zip'];
const INFO_M=[['height','Full height','highest point (top of the shoulder by the collar, or top of the hood) to the bottom edge'],['chest','Chest width','straight across, 2.5 cm below the armpits'],['shoulder','Shoulder width','shoulder seam to shoulder seam'],['sleeve','Sleeve length','shoulder seam to the end of the sleeve']];
function normInfo(o){const r={kind:'',fabric:'',m:{height:'',chest:'',shoulder:'',sleeve:''}};for(const k of INFO_KEYS)r[k]='';if(!o||typeof o!=='object')return r;
 if(typeof o.kind==='string'&&(PRE[o.kind]||KIND_EXTRA.some(e=>e[0]===o.kind)))r.kind=o.kind;
 for(const k of INFO_KEYS)if(optOk(k,o[k]))r[k]=o[k];
 if(FABRIC.some(f=>f[0]===o.fabric))r.fabric=o.fabric;
 for(const k in r.m){const v=+(o.m&&o.m[k]);if(o.m&&o.m[k]!==''&&o.m[k]!=null&&isFinite(v)&&v>0)r.m[k]=Math.min(250,v)}return r}
S.spec=presetSpec('tshirt');S.info=normInfo(null);
const phC={};
/* cmH: the real height of the clothes in the photo (cm). With it the photo is drawn at the same px-per-cm as the
   ready-made shapes (at most SPX), so the design keeps its real size and sizes in cm can be shown. */
function procPhoto(id,tol,flip,cmH,hood){
 const key=[id,tol,flip,cmH,hood].join('|');if(phC[key])return phC[key];const img=imgOf(id);if(!img)return null;
 let c=imgToCanvas(img,1300);if(!hasAlphaBorder(c))c=removeBg(c,'edges',tol);
 const b=bbox(c);if(!b)return null;
 const kf=Math.min(W*.94/b.w,H*.95/b.h),k=cmH>0?Math.min(kf,cmH*SPX/b.h):kf,dw=b.w*k,dh=b.h*k,pxcm=cmH>0?dh/cmH:null;
 const top=cmH>0&&k<kf?clamp(TOPY-(hood?9*pxcm:0),12,H-12-dh):(H-dh)/2;
 const out=cv(W,H),x=out.getContext('2d');
 x.save();if(flip){x.translate(W,0);x.scale(-1,1)}x.drawImage(c,b.x,b.y,b.w,b.h,(W-dw)/2,top,dw,dh);x.restore();
 const d=x.getImageData(0,0,W,H).data,hist=new Uint32Array(256);let n=0;
 for(let i=0;i<d.length;i+=4)if(d[i+3]>128){hist[Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2])]++;n++}
 let m=128,acc=0;for(let v=0;v<256;v++){acc+=hist[v];if(acc>=n/2){m=Math.max(20,v);break}}
 const sh=cv(W,H),sx=sh.getContext('2d'),sd=sx.createImageData(W,H),s=sd.data;
 for(let i=0;i<d.length;i+=4){const L=.299*d[i]+.587*d[i+1]+.114*d[i+2],g=255*Math.min(1,L/m);s[i]=s[i+1]=s[i+2]=g;s[i+3]=255}
 sx.putImageData(sd,0,0);
 const keys=Object.keys(phC);if(keys.length>3)delete phC[keys[0]];
 return phC[key]={photo:out,shade:sh,m,s:pxcm}}
function recolor(r,color){
 const c=cv(W,H),x=c.getContext('2d'),src=r.photo.getContext('2d').getImageData(0,0,W,H),d=src.data;
 const R=parseInt(color.slice(1,3),16),G=parseInt(color.slice(3,5),16),B=parseInt(color.slice(5,7),16);
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const k=(.299*d[i]+.587*d[i+1]+.114*d[i+2])/r.m;if(k<=1){d[i]=R*k;d[i+1]=G*k;d[i+2]=B*k}else{const t=Math.min(1,(k-1)*1.2);d[i]=R+(255-R)*t;d[i+1]=G+(255-G)*t;d[i+2]=B+(255-B)*t}}
 x.putImageData(src,0,0);return c}

