/* ---------- hq: big, sharp print files and a picture quality check ----------
   Pictures keep their original file: JPEG, PNG, WebP and GIF are kept byte for byte (only pictures over ~80 megapixels, or files over
   120 MB, get a high-quality copy, and the app says so); other formats the browser can open become PNG (see-through) or JPEG; SVG files
   stay drawings (cleanSVG) with a 1600 px intrinsic size. The editor still draws the small cached copies (procImage), as before.
   Print files: hqJob() lists the parts of one side, hqBand() draws rows y0..y1 of it at the chosen DPI: pictures from their original
   source (SVGs and stickers as vectors) with the same background removal, colours, tint and border (pmBand) as procImage/pmEdgedFlat,
   text at the right scale through drawOne, wrap-around parts clipped like drawWrap, then cut to the clothes (mask). hqVerify() first
   compares each picture drawn this way with its screen copy; when they differ (for example another module changed how a picture is
   drawn) that part is drawn the old way (drawOne). printFile() keeps its {c,dpi,cw,ch} shape and 16 MP cap but uses this engine.
   Encoders write PDF, PNG and TIFF band by band (zlib through CompressionStream, or stored blocks) as Blob parts, never one big canvas.
   Layer field L.hqM (optional, checked in hqRestore): {n file name, w h size of the kept picture, sz file bytes, ow oh original size when a
   smaller copy was kept}. Export choices and the screen calibration stay in this browser (localStorage 'khalass-hq'), not in projects. */
const HQ={small:null,anal:new Map(),info:new Map(),lab:new Map(),ver:new WeakMap(),th:new Map(),
 pref:{dpi:300,fmt:'pdf',crop:false,place:true,ppcm:0},busy:false,ctl:null,ret:null,estN:0,estT:0,rs:null,rsRet:null,low:null,lowRet:null,pass:null,pf0:null};
const HQ_DPI=[150,200,300,360,600],HQ_KEY='khalass-hq',HQ_SD={front:'Front',back:'Back'};
try{const o=JSON.parse(localStorage.getItem(HQ_KEY)||'null');if(o&&typeof o==='object'&&!Array.isArray(o)){if(HQ_DPI.includes(o.dpi))HQ.pref.dpi=o.dpi;if(['pdf','png','tif'].includes(o.fmt))HQ.pref.fmt=o.fmt;
 HQ.pref.crop=o.crop===true;HQ.pref.place=o.place!==false;if(typeof o.ppcm==='number'&&o.ppcm>=15&&o.ppcm<=150)HQ.pref.ppcm=o.ppcm}}catch(e){}
function hqKeep(){try{localStorage.setItem(HQ_KEY,JSON.stringify(HQ.pref))}catch(e){}}
/* phones and small tablets: smaller bands and copies (iOS allows about 16 MP per canvas) */
function hqSmall(){if(HQ.small==null){let s=false;try{s=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.deviceMemory>0&&navigator.deviceMemory<=4)}catch(e){}HQ.small=!!s}return HQ.small}
function hqBud(){return hqSmall()?{band:2e6,text:6e6,lab:2400,copy:16e6,out:60e6,view:6e6,warn:60e6,pf:16e6}:{band:4e6,text:24e6,lab:3200,copy:80e6,out:250e6,view:12e6,warn:150e6,pf:32e6}}
const hqYield=()=>new Promise(r=>setTimeout(r,0));
function hqErr(code,msg){const e=new Error(msg||code);e.hq=code;e.hqMsg=msg||'';return e}
const hqStop=()=>hqErr('stop','Stopped. Nothing was saved.');
const hqF1=v=>!isFinite(v)?'any size':v>=100?String(Math.round(v)):(Math.round(v*10)/10).toFixed(1);
const hqCmT=a=>`${hqF1(a[0])} × ${hqF1(a[1])} cm`;
const hqMB=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':n>=1e7?Math.round(n/1e6)+' MB':n>=1e6?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
const hqCap=t=>t?t[0].toUpperCase()+t.slice(1):t;

/* ----- adding a picture: keep the original file ----- */
function hqSniff(b){const s=(i,t)=>{for(let k=0;k<t.length;k++)if(b[i+k]!==t.charCodeAt(k))return false;return true};
 if(b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF)return'jpeg';if(b[0]===0x89&&s(1,'PNG'))return'png';if(s(0,'GIF8'))return'gif';if(s(0,'RIFF')&&s(8,'WEBP'))return'webp';
 if(s(0,'BM'))return'bmp';if(s(0,'II*\0')||s(0,'MM\0*'))return'tiff';
 if(s(4,'ftyp')){const br=String.fromCharCode(b[8],b[9],b[10],b[11]);return/^avi[fs]/.test(br)?'avif':/^(hei|hev|mif1|msf1)/.test(br)?'heic':''}
 if(b[0]===0&&b[1]===0&&b[2]===1&&b[3]===0)return'ico';if(b[0]===0x1F&&b[1]===0x8B)return'gz';
 let i=b[0]===0xEF&&b[1]===0xBB&&b[2]===0xBF?3:0;while(i<b.length&&(b[i]===32||b[i]===9||b[i]===10||b[i]===13))i++;return b[i]===0x3C?'svg':''}
/* an SVG (already cleaned) as a data URL whose width and height follow its viewBox, 1600 px on the longer side */
function hqSvgURL(src){const doc=new DOMParser().parseFromString(src,'image/svg+xml'),svg=doc.documentElement;
 const vb=String(svg.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);let vw=vb[2],vh=vb[3];
 if(!(vw>0&&vh>0&&isFinite(vw)&&isFinite(vh))){vw=parseFloat(svg.getAttribute('width'))||600;vh=parseFloat(svg.getAttribute('height'))||600}
 const k=1600/Math.max(vw,vh),w=clamp(Math.round(vw*k),1,1600),h=clamp(Math.round(vh*k),1,1600);svg.setAttribute('width',w);svg.setAttribute('height',h);
 return{url:hqSvgB64(svg),w,h}}
function hqSvgB64(svg){const u=new TextEncoder().encode(new XMLSerializer().serializeToString(svg));let bin='';for(let i=0;i<u.length;i+=32768)bin+=String.fromCharCode.apply(null,u.subarray(i,i+32768));
 return'data:image/svg+xml;base64,'+btoa(bin)}
/* parts cleanSVG leaves out for safety (words, style sheets, linked pictures): the designer is told, because the drawing can look different */
function hqSvgLost(src){try{const d=new DOMParser().parseFromString(String(src),'image/svg+xml');return d.querySelectorAll('text,style,use,image,foreignObject').length>0}catch(e){return false}}
function hqImg(url){return new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth?i:null);i.onerror=()=>r(null);i.src=url})}
function hqHasAlpha(im){try{const c=cv(64,64),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,64,64);const d=x.getImageData(0,0,64,64).data;for(let i=3;i<d.length;i+=4)if(d[i]<250)return true}catch(e){}return false}
/* a high-quality smaller copy (JPEG 95%, or PNG when it is see-through); tries smaller when the device cannot make a canvas that big */
async function hqCopy(img,maxPx,alpha){const w=img.naturalWidth,h=img.naturalHeight;let mp=maxPx;
 for(let t=0;t<5;t++,mp/=2){const k=Math.min(1,Math.sqrt(mp/(w*h))),cw=Math.max(1,Math.floor(w*k)),ch=Math.max(1,Math.floor(h*k));let c=null;
  try{c=cv(cw,ch);const x=c.getContext('2d');if(!x)throw 0;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(img,0,0,cw,ch);
   const b=await new Promise(r=>c.toBlob(r,alpha?'image/png':'image/jpeg',.95));if(!b||!b.size)throw 0;return{blob:b,w:cw,h:ch}}
  catch(e){}finally{if(c)c.width=c.height=0}}
 return null}
async function hqRead(f){const B=hqBud(),name=String(f.name||'').replace(/[\u0000-\u001f\u007f]/g,'').slice(0,120);let head;
 try{head=new Uint8Array(await f.slice(0,64).arrayBuffer())}catch(e){return{msg:'That file could not be read.'}}
 const k=hqSniff(head);
 if(k==='svg'){if(f.size>15e6)return{msg:'That drawing (SVG) is too big to use (over 15 MB).'};let s,lost=false;
  try{const t=await f.text();lost=hqSvgLost(t);s=hqSvgURL(cleanSVG(t))}catch(e){return{msg:'That SVG drawing could not be read.'}}
  if(!(await hqImg(s.url)))return{msg:'This browser could not show that SVG drawing.'};return{url:s.url,vec:true,lost,meta:{n:name,w:s.w,h:s.h,sz:f.size}}}
 if(k==='gz')return{msg:'Packed SVG files (.svgz) cannot be used. Save the drawing as a plain SVG.'};
 const keep=['jpeg','png','gif','webp'].includes(k),ou=URL.createObjectURL(f);let im;try{im=await hqImg(ou)}finally{URL.revokeObjectURL(ou)}
 if(!im){if(k==='heic')return{msg:'This browser cannot open HEIC photos (the iPhone photo format). Send the photo as JPG, or on the iPhone choose Settings › Camera › Formats › Most Compatible.'};
  if(k==='tiff'||k==='avif')return{msg:`This browser cannot open ${k.toUpperCase()} pictures. Save the picture as PNG or JPG and try again.`};
  return{msg:'That file is not a picture this browser can open.'}}
 const w=im.naturalWidth,h=im.naturalHeight,meta={n:name,w,h,sz:f.size};
 if(keep&&w*h<=B.copy&&f.size<=120e6){try{return{url:await readFile(new Blob([f],{type:'image/'+k})),meta,kept:true}}catch(e){return{msg:'That file could not be read. It may be too big for this device.'}}}
 const alpha=k!=='jpeg'&&hqHasAlpha(im),big=w*h>B.copy;toast(big?'Making a sharp copy of this very big picture…':'Getting the picture ready…');await hqYield();
 const c=await hqCopy(im,Math.min(w*h,B.copy),alpha);if(!c)return{msg:'This picture is too big for this device. Make it smaller (under 50 megapixels) and try again.'};
 let url;try{url=await readFile(c.blob)}catch(e){return{msg:'That file could not be read. It may be too big for this device.'}}
 meta.w=c.w;meta.h=c.h;meta.sz=c.blob.size;if(c.w!==w||c.h!==h){meta.ow=w;meta.oh=h}return{url,meta,copy:true,conv:!keep,fmt:alpha?'PNG':'JPG'}}
/* replaces addImageFile (upload button, drop, paste): the picture keeps its own file */
async function hqAddImageFile(f){if(!f)return;let r;try{r=await hqRead(f)}catch(e){console.error(e);r=null}
 if(!r||!r.url){toast(r&&r.msg||'That file is not a picture this browser can open.');return}
 let L=null;try{L=await addImageURL(r.url,r.meta?{hqM:r.meta}:undefined)}catch(e){console.error(e)}
 if(L)hqAdded(L,r).catch(e=>console.warn('hq',e))}
/* a message that stays long enough to read (the app's own toast goes after 3.4 s) */
function hqToast(m,ms){toast(m);clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.remove('on'),ms||Math.min(12000,3400+m.length*45))}
/* right after adding: say at once when it is too small for a big print, or when a copy was kept (the picture is studied first, at most 2.5 s) */
async function hqAdded(L,r){const m=r.meta||{},say=[];
 if(r.vec){hqToast('Added as a drawing (vector): it prints sharp at any size.'+(r.lost?' Words, style sheets and linked pictures inside an SVG are left out: if something is missing, save it again with the text turned into shapes, or use a big PNG.':''));return}
 try{await Promise.race([hqAnalyse(L.asset),new Promise(res=>setTimeout(res,2500))])}catch(e){}
 if(!S.layers.includes(L))return;const Q=hqQuality(L),w=Q.w/Q.factor,h=Q.h/Q.factor,lg=Math.max(w,h);
 if(m.ow)say.push(`This picture was very big (${m.ow} × ${m.oh} px), so the app keeps a sharp copy of ${m.w} × ${m.h} px.`);
 else if(r.conv)say.push(`The picture was saved as ${r.fmt} so every browser can open it.`);
 if(lg&&lg<3150){say.push(`${Q.factor>1?'This picture has little fine detail':'Small picture'} for a big print: sharp up to ${hqCmT(Q.maxCm.sharp)}, still good up to ${hqCmT(Q.maxCm.good)}.`);
  const why=Q.notes.find(t=>/screenshot|chat app/.test(t));if(why)say.push(/screenshot/.test(why)?'It looks like a screenshot: ask for the original file.':'It looks like it came through a chat app: ask for the original photo.');
  else say.push(`A full 30 × 40 cm print needs about ${m.w>m.h?'4724 × 3543':'3543 × 4724'} pixels.`)}
 if(say.length)hqToast(say.join(' '))}

/* ----- the picture behind a layer ----- */
function hqIsVec(id){const u=assets[id];return typeof u==='string'&&/^data:image\/svg\+xml[;,]/i.test(u.slice(0,40))}
/* contract: real source size of a picture layer {w,h,vector} (vector: an SVG or a sticker, sharp at any size) */
function hqOrig(L){if(!L||L.kind!=='image')return null;const im=imgOf(L.asset),v=hqIsVec(L.asset);return{w:im?im.naturalWidth||im.width:0,h:im?im.naturalHeight||im.height:0,vector:v}}
/* the file details a layer remembers, only while they still belong to its picture */
function hqMeta(L){const m=L&&L.hqM,o=L&&hqOrig(L);return m&&o&&m.w===o.w&&m.h===o.h?m:null}
const HQ_TN={'image/jpeg':'JPG','image/jpg':'JPG','image/png':'PNG','image/webp':'WebP','image/gif':'GIF','image/svg+xml':'SVG','image/avif':'AVIF','image/bmp':'BMP'};
/* type and size of a stored picture, and its first 256 KB (for the JPEG and PNG headers) */
function hqInfo(id){const u=assets[id];if(typeof u!=='string')return null;let o=HQ.info.get(id);if(o&&o.len===u.length)return o;
 const c=u.indexOf(','),hd=c>4&&c<200?u.slice(5,c).toLowerCase():'',mime=hd.split(';')[0],b64=/;base64$/.test(hd),body=c>0?u.length-c-1:0,pad=b64?(u.endsWith('==')?2:u.endsWith('=')?1:0):0;
 o={len:u.length,mime,type:HQ_TN[mime]||(mime.split('/')[1]||'').toUpperCase()||'?',bytes:b64?Math.floor(body*3/4)-pad:body,head:null};
 if(b64&&c>0&&mime!=='image/svg+xml')try{const s=atob(u.substr(c+1,Math.min(body,349524)&~3)),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);o.head=a}catch(e){}
 HQ.info.set(id,o);if(HQ.info.size>60)HQ.info.delete(HQ.info.keys().next().value);return o}
/* JPEG header: camera data (EXIF), and the quality it was saved at, worked out from its luminance table (IJG scale; the standard table adds up to 3627) */
function hqJpg(b){if(!(b&&b[0]===255&&b[1]===216))return null;const o={exif:false,q:0,prog:false};let i=2,lum=0;
 while(i+3<b.length){if(b[i]!==255){i++;continue}const m=b[i+1];if(m===255){i++;continue}if(m===216||m===1||(m>=208&&m<=215)){i+=2;continue}if(m===217||m===218)break;
  const len=b[i+2]<<8|b[i+3],s=i+4,e=Math.min(b.length,i+2+len);if(len<2)break;
  if(m===225&&b[s]===69&&b[s+1]===120&&b[s+2]===105&&b[s+3]===102)o.exif=true;
  else if(m===219){let p=s;while(p+65<=e){const pq=b[p]>>4,tq=b[p]&15;p++;let sum=0;for(let k=0;k<64;k++)sum+=pq?(b[p+2*k]<<8|b[p+2*k+1]):b[p+k];p+=pq?128:64;if(tq===0&&!lum)lum=sum}}
  else if(m===194||m===198)o.prog=true;
  i+=2+len}
 if(lum){const S=lum*100/3627;o.q=Math.round(clamp(S<=100?(200-S)/2:5000/S,1,100))}return o}
/* PNG text chunks: macOS and many tools write "Screenshot" there */
function hqPngT(b){if(!(b&&b[0]===137&&b[1]===80))return null;let i=8,shot=false;
 while(i+8<=b.length){const len=(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0,t=String.fromCharCode(b[i+4],b[i+5],b[i+6],b[i+7]);if(t==='IDAT'||t==='IEND'||len>1e8)break;
  if(t==='tEXt'||t==='iTXt'||t==='zTXt'){const e=Math.min(b.length,i+8+len,i+8+6000);let s='';for(let k=i+8;k<e;k++)s+=String.fromCharCode(b[k]);if(/screenshot|screen shot/i.test(s))shot=true}
  i+=12+len}return{shot}}
const HQ_SCR=new Set(['1170x2532','1179x2556','1284x2778','1290x2796','1125x2436','1242x2688','828x1792','750x1334','1242x2208','1080x1920','1080x2340','1080x2400','1080x2412','1440x3200','1440x3120','1080x2220','720x1600','720x1280','1920x1080','2560x1440','1366x768','1440x900','1536x864','2880x1800','2560x1600','3024x1964','3456x2234','1280x800','1600x900','3840x2160','1280x720','1680x1050','1920x1200','2048x1536','2224x1668','2388x1668','2732x2048','2360x1640']);
const HQ_CHAT=new Set([1600,1280,2560,2048,1080,4096]);
/* fine detail of a picture, measured on up to 6 of its most detailed 256 px squares at full size (no resampling):
   r = detail lost when shrunk to 1/2 and enlarged back, compared with 1/4; r8 = the same for 1/4 against 1/8.
   Calibrated on photos and on copies of them enlarged 1.5 to 4 times (bicubic, Lanczos, bilinear, with and without JPEG) and blurred:
   real photos keep r at 0.29 or more; enlarged 2 times r falls to 0.10–0.20, 3 times r8 falls to 0.18–0.35, 4 times r8 to 0.10–0.21.
   tex8 = how much edge and texture there is at all (smooth pictures cannot be judged).
   blk / blkA = how much stronger the steps at the edges of the 8×8 JPEG squares are than the steps inside them (ratio / grey levels). */
function hqUD(Y,T,k){const t=Math.floor(T/k),D=new Float32Array(t*t);for(let j=0;j<t;j++)for(let i=0;i<t;i++){let s=0;for(let b=0;b<k;b++){const o=(j*k+b)*T+i*k;for(let a=0;a<k;a++)s+=Y[o+a]}D[j*t+i]=s/(k*k)}
 let e=0,n=0;for(let y=k;y<t*k-k;y++){let fy=(y+.5)/k-.5;const y0=Math.floor(fy),wy=fy-y0,y1=Math.min(t-1,y0+1);
  for(let x=k;x<t*k-k;x++){let fx=(x+.5)/k-.5;const x0=Math.floor(fx),wx=fx-x0,x1=Math.min(t-1,x0+1);const v=(D[y0*t+x0]*(1-wx)+D[y0*t+x1]*wx)*(1-wy)+(D[y1*t+x0]*(1-wx)+D[y1*t+x1]*wx)*wy,d=Y[y*T+x]-v;e+=d*d;n++}}
 return n?e/n:0}
function hqMeasure(img){const w=img.naturalWidth,h=img.naturalHeight;let T=256;if(Math.min(w,h)<T)T=Math.max(16,Math.min(w,h)&~7);
 const c=cv(T,T),x=c.getContext('2d',{willReadFrequently:true}),seen=new Set(),cand=[];x.imageSmoothingEnabled=false;
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){const sx=Math.max(0,Math.round((w-T)*i/4/8)*8),sy=Math.max(0,Math.round((h-T)*j/4/8)*8),k=sx+','+sy;if(seen.has(k))continue;seen.add(k);
  x.fillStyle='#808080';x.fillRect(0,0,T,T);x.drawImage(img,sx,sy,T,T,0,0,T,T);const d=x.getImageData(0,0,T,T).data,Y=new Float32Array(T*T);for(let p=0;p<Y.length;p++)Y[p]=.299*d[p*4]+.587*d[p*4+1]+.114*d[p*4+2];
  let g=0;for(let y=0;y<T-1;y++)for(let q=0;q<T-1;q++){const o=y*T+q,a=Y[o+1]-Y[o],b=Y[o+T]-Y[o];g+=a*a+b*b}cand.push({Y,g:g/((T-1)*(T-1))})}
 c.width=c.height=0;cand.sort((a,b)=>b.g-a.g);const top=cand.slice(0,6);let e2=0,e4=0,e8=0,bb=0,bn=0,ib=0,inn=0;
 for(const t of top){e2+=hqUD(t.Y,T,2);e4+=hqUD(t.Y,T,4);if(T>=64)e8+=hqUD(t.Y,T,8);const Y=t.Y;
  for(let y=0;y<T;y++)for(let q=0;q<T-1;q++){const a=Math.abs(Y[y*T+q+1]-Y[y*T+q]),b=Math.abs(Y[(q+1)*T+y]-Y[q*T+y]);if(q%8===7){bb+=a+b;bn+=2}else{ib+=a+b;inn+=2}}}
 const n=top.length||1,mb=bn?bb/bn:0,mi=inn?ib/inn:0;return{T,n:top.length,r:e4>0?e2/e4:1,r8:e8>0?e4/e8:1,tex:e4/n,tex8:e8/n,g:top.length?top[0].g:0,blk:mi>0?mb/mi:1,blkA:mb-mi}}
/* the quality study of a stored picture (once per picture, in the background); hqAnal() gives the result when it is ready */
function hqAnalyse(id){const u=assets[id];if(typeof u!=='string'||hqIsVec(id))return Promise.resolve(null);const key=id+':'+u.length;let e=HQ.anal.get(key);if(e)return e.p;
 e={res:null,p:null};HQ.anal.set(key,e);if(HQ.anal.size>40)HQ.anal.delete(HQ.anal.keys().next().value);
 e.p=(async()=>{const img=await loadAsset(id);if(!img)return null;await hqYield();const r=hqMeasure(img),inf=hqInfo(id);r.w=img.naturalWidth;r.h=img.naturalHeight;
  r.jpg=inf&&inf.mime==='image/jpeg'?hqJpg(inf.head):null;r.png=inf&&inf.mime==='image/png'?hqPngT(inf.head):null;
  /* little fine detail in a picture that has edges and texture: it was enlarged before, or it is out of focus.
     factor = how many times fewer pixels (each way) would hold the same detail */
  r.judge=r.n>=2&&r.T>=64&&r.tex8>=HQ_TEX;r.factor=!r.judge?1:r.r8<HQ_R8&&r.r<.26?3:r.r<HQ_R2?2:r.r<HQ_R15?1.5:1;
  r.score=Math.round(clamp((r.r-.05)/.25,0,1)*100);
  r.cmp=!!(r.jpg&&r.jpg.q&&r.jpg.q<60)||(r.blkA>=2&&r.blk>=1.3);return r})().catch(err=>{console.warn('hq study',err);return null});
 e.p.then(r=>{e.res=r;hqCardSoon()});return e.p}
const HQ_TEX=20,HQ_R2=.155,HQ_R15=.2,HQ_R8=.2;
function hqAnal(id){const u=assets[id];if(typeof u!=='string')return null;const e=HQ.anal.get(id+':'+u.length);return e?e.res:null}
/* contract: the print quality of a picture layer now.
   {dpi, maxCm:{sharp,good,ok}:[w,h] (300 / 200 / 150 DPI), verdict:'Sharp'|'Good'|'Soft'|'Too small for this size'|'Unknown', notes:[], ...} */
function hqQuality(L){const out={dpi:0,maxCm:{sharp:[0,0],good:[0,0],ok:[0,0]},verdict:'Unknown',v:'none',notes:[],vector:false,w:0,h:0,cm:null,factor:1,an:null};
 if(!L||L.kind!=='image')return out;const o=hqOrig(L);if(!o||(!o.w&&!o.vector)){out.notes.push('The picture is still loading.');return out}
 const s=G[L.side]&&G[L.side].s,d=pmNoPad(()=>dims(L)),cm=s&&d.w>0?[d.w/s,d.h/s]:null;out.cm=cm;
 if(o.vector){out.vector=true;out.dpi=Infinity;out.maxCm={sharp:[Infinity,Infinity],good:[Infinity,Infinity],ok:[Infinity,Infinity]};out.verdict='Sharp';out.v='sharp';out.notes.push('A drawing (vector): it prints sharp at any size.');return out}
 const an=hqAnal(L.asset),f=an&&an.factor||1,ew=o.w/f,eh=o.h/f,m=hqMeta(L),mx=dp=>[ew/dp*2.54,eh/dp*2.54];out.w=o.w;out.h=o.h;out.factor=f;out.an=an;
 out.maxCm={sharp:mx(300),good:mx(200),ok:mx(150)};
 if(cm){out.dpi=ew/(cm[0]/2.54);const p=out.dpi;out.verdict=p>=290?'Sharp':p>=190?'Good':p>=145?'Soft':'Too small for this size';out.v=p>=290?'sharp':p>=190?'good':p>=145?'soft':'small'}
 const lg=Math.max(o.w,o.h),nm=m&&m.n||'',dimK=o.w+'x'+o.h,dimR=o.h+'x'+o.w;
 if(m&&m.ow)out.notes.push(`Your picture was ${m.ow} × ${m.oh} px. The app keeps a sharp copy of ${o.w} × ${o.h} px.`);
 if(lg<800)out.notes.push('Very small picture: it is only good for small prints, like a chest logo.');
 const shot=/screenshot|screen ?shot|bildschirmfoto|capture d|^scr_|^scr\d/i.test(nm)||!!(an&&an.png&&an.png.shot)||(an&&an.png&&(HQ_SCR.has(dimK)||HQ_SCR.has(dimR)));
 if(shot)out.notes.push('This looks like a screenshot. A screenshot only has the pixels of the screen: ask for the original picture file.');
 const chat=/^IMG-\d{8}-WA\d+|whatsapp|telegram|signal-\d|^received_|messenger/i.test(nm)||!!(an&&an.jpg&&!an.jpg.exif&&HQ_CHAT.has(lg)&&lg<=2560);
 if(chat&&!shot)out.notes.push('This looks like a picture sent through a chat app. WhatsApp and other chat apps make pictures smaller: use the original photo.');
 if(f>1)out.notes.push(`It has little fine detail for its size: it looks enlarged before, or it is out of focus. It prints like a picture of only about ${Math.round(ew)} × ${Math.round(eh)} px.`);
 if(an&&an.cmp)out.notes.push('Strong JPEG compression: small squares and smudges may show in a big print.'+(an.jpg&&an.jpg.q?` (saved at about ${an.jpg.q}% quality)`:''));
 return out}
/* sizes of a print on one side: pictures under 150 DPI at their size, and how big each could be */
function hqLowList(sides){const out=[];for(const sd of sides){const ls=S.layers.filter(L=>L&&L.visible&&L.kind==='image'&&(L.side===sd||(L.wrap&&L.side!==sd&&!sides.includes(L.side)&&wrapRuns(L,sd).length>0)));
  for(const L of ls){const Q=hqQuality(L);if(Q.vector||!Q.cm||!(Q.dpi>0)||Q.dpi>=150)continue;out.push({L,sd,Q})}}return out}
function hqPicName(L){const im=S.layers.filter(o=>o&&o.kind==='image'&&o.side===L.side);return(im.length>1?'Picture '+(im.indexOf(L)+1):'The picture')+' ('+(L.side==='back'?'back':'front')+')'}
function hqLowText(it){const Q=it.Q;return`${hqPicName(it.L)}: ${Math.round(Q.dpi)} DPI at ${hqCmT(Q.cm)}. It prints well up to ${hqCmT(Q.maxCm.ok)} (150 DPI), sharp up to ${hqCmT(Q.maxCm.sharp)}.`}

/* ----- the real-size print engine ----- */
/* colour changes of a picture as a canvas filter ('' = none); the same string procImage uses */
function hqFilt(L){if(L.colorMode==='tint')return'';const bw=L.colorMode==='bw';
 if(!bw&&(+L.hue||0)===0&&+L.sat===100&&+L.bri===100&&+L.con===100)return'';return`hue-rotate(${L.hue}deg) saturate(${L.sat}%) brightness(${L.bri}%) contrast(${L.con}%)`+(bw?' grayscale(100%)':'')}
/* text: output pixels per design unit its own bitmap can have (renderText stops at 8000 px; phones keep it smaller) */
function hqTextQ(L,q){const b=bitmap(L);if(!b||!b.width)return q;return Math.max(.05,Math.min(q,7900/b.width,7900/b.height,Math.sqrt(hqBud().text/(b.width*b.height))))}
/* "Remove plain background": the same flood fill as removeBg, worked out once on a copy of at most 3200 px (2400 on phones) */
function hqLabels(it){const L=it.L,B=hqBud(),key=[L.asset,L.tol,B.lab].join('|');let o=HQ.lab.get(key);if(o)return o;
 const c=imgToCanvas(it.src,B.lab),x=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height,p=x.getImageData(0,0,w,h).data,T=L.tol*2.2;c.width=c.height=0;
 const avg=(sx,sy)=>{let r=0,g=0,b=0,n=0;for(let j=0;j<6;j++)for(let i=0;i<6;i++){const X=clamp(Math.round(sx)+i,0,w-1),Y=clamp(Math.round(sy)+j,0,h-1),k=(Y*w+X)*4;r+=p[k];g+=p[k+1];b+=p[k+2];n++}return[r/n,g/n,b/n]};
 const seeds=[avg(0,0),avg(w-6,0),avg(0,h-6),avg(w-6,h-6),avg(w/2-3,0),avg(w/2-3,h-6)];
 const dist=k=>{let m=1e9;for(const s of seeds){const v=Math.hypot(p[k]-s[0],p[k+1]-s[1],p[k+2]-s[2]);if(v<m)m=v}return m};
 const vis=new Uint8Array(w*h),st=[],push=i=>{if(!vis[i]){if(p[i*4+3]<20||dist(i*4)<T){vis[i]=1;st.push(i)}else vis[i]=2}};
 for(let i=0;i<w;i++){push(i);push((h-1)*w+i)}for(let j=0;j<h;j++){push(j*w);push(j*w+w-1)}
 while(st.length){const i=st.pop(),X=i%w,Y=(i-X)/w;if(X>0)push(i-1);if(X<w-1)push(i+1);if(Y>0)push(i-w);if(Y<h-1)push(i+w)}
 o={m:vis,w,h,seeds,T};HQ.lab.set(key,o);if(HQ.lab.size>3)HQ.lab.delete(HQ.lab.keys().next().value);return o}
/* background removal on output pixels (x holds the art drawn through M: local picture units -> these pixels) */
function hqBg(it,x,w,h,M){const L=it.L,d=x.getImageData(0,0,w,h),p=d.data,T=L.tol*2.2;
 if(L.bg==='white'){const T2=T*T,T3=T*1.35*T*1.35;for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const a=255-p[i],b=255-p[i+1],c=255-p[i+2],s=a*a+b*b+c*c;
   if(s<T2)p[i+3]=0;else if(s<T3)p[i+3]=Math.min(p[i+3],255*(Math.sqrt(s)-T)/(T*.35))}}
 else{const lb=hqLabels(it),m=lb.m,lw=lb.w,lh=lb.h,sd=lb.seeds,T2=T*T,iv=M.inverse(),kx=lw/it.bw,ky=lh/it.bh,hw=it.bw/2,hh=it.bh/2;
  for(let y=0;y<h;y++){const py=y+.5;let u=iv.a*.5+iv.c*py+iv.e,v=iv.b*.5+iv.d*py+iv.f;
   for(let x2=0;x2<w;x2++,u+=iv.a,v+=iv.b){const i=(y*w+x2)*4;if(!p[i+3])continue;const lx=Math.floor((u+hw)*kx),ly=Math.floor((v+hh)*ky);if(lx<0||ly<0||lx>=lw||ly>=lh)continue;
    const j=ly*lw+lx,l=m[j];if(!l)continue;if(l===1){p[i+3]=0;continue}
    /* the edge ring of the shape: a pixel that matches the background beside it goes, the rest stays soft (as removeBg does) */
    let pass=p[i+3]<20;if(!pass){const r=p[i],g=p[i+1],b=p[i+2];for(const s of sd){const a=r-s[0],e=g-s[1],c=b-s[2];if(a*a+e*e+c*c<T2){pass=true;break}}}
    p[i+3]=pass&&(lx>0&&m[j-1]===1||lx<lw-1&&m[j+1]===1||ly>0&&m[j-lw]===1||ly<lh-1&&m[j+lw]===1)?0:Math.min(p[i+3],150)}}}
 x.putImageData(d,0,0)}
/* the art of a picture part (no border, no strength) drawn from the original through M, on a w x h canvas */
function hqArt(it,M,w,h){const L=it.L,c=cv(w,h),x=c.getContext('2d',{willReadFrequently:!!it.bgOn});x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
 x.setTransform(M);if(!it.bgOn&&it.filt)x.filter=it.filt;x.drawImage(it.src,-it.bw/2,-it.bh/2,it.bw,it.bh);x.filter='none';x.setTransform(1,0,0,1,0,0);
 if(it.bgOn){hqBg(it,x,w,h,M);if(it.filt){const c2=cv(w,h),x2=c2.getContext('2d');x2.filter=it.filt;x2.drawImage(c,0,0);c.width=c.height=0;return hqTint(it,c2)}}
 return hqTint(it,c)}
function hqTint(it,c){if(it.tint){const x=c.getContext('2d');x.globalCompositeOperation='source-in';x.fillStyle=it.L.tint;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over'}return c}
/* the border under the art, like pmEdged: the shape from pmBand (same size as on screen), coloured, then the art on top */
function hqEdge(it,M,w,h,g){const c=cv(w,h),x=c.getContext('2d'),p=it.pad;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.setTransform(M);
 x.drawImage(it.band,-it.bw/2-p,-it.bh/2-p,it.bw+2*p,it.bh+2*p);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-in';x.fillStyle=pmEdgeC(it.L);x.fillRect(0,0,w,h);
 x.globalCompositeOperation='source-over';x.drawImage(g,0,0);g.width=g.height=0;return c}
/* is a picture drawn this way the same as its screen copy? (once per screen copy) */
function hqVerify(it){const b=it.b;let v=HQ.ver.get(b);if(v!==undefined)return v;v=false;
 try{const k=Math.min(1,160/Math.max(it.bw,it.bh)),w=Math.max(1,Math.round(it.bw*k)),h=Math.max(1,Math.round(it.bh*k));
  const mine=hqArt(it,new DOMMatrix([w/it.bw,0,0,h/it.bh,w/2,h/2]),w,h),ref=cv(w,h),rx=ref.getContext('2d',{willReadFrequently:true});rx.imageSmoothingEnabled=true;rx.imageSmoothingQuality='high';rx.drawImage(b,0,0,w,h);
  const a=mine.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,r=rx.getImageData(0,0,w,h).data;let d=0;
  for(let i=0;i<a.length;i+=4){const fa=a[i+3]/255,fr=r[i+3]/255;d+=Math.abs(a[i]*fa-r[i]*fr)+Math.abs(a[i+1]*fa-r[i+1]*fr)+Math.abs(a[i+2]*fa-r[i+2]*fr)+Math.abs(a[i+3]-r[i+3])}
  d/=a.length;it.vd=d;v=d<10;mine.width=mine.height=ref.width=ref.height=0}catch(e){console.warn('hq check',e)}
 HQ.ver.set(b,v);return v}
/* one part of a job: where it lands (output pixels), how it is drawn */
function hqItem(job,L,sh,us){const b=bitmap(L);if(!b||!b.width||!b.height)return null;const q=job.q,bx=job.bx,text=L.kind==='text',img=L.kind==='image';
 const bw=b.width,bh=b.height,pad=pmPad(L,b),sx=text?q:(+L.scale||0)*q;if(!(sx>0))return null;
 const T=new DOMMatrix().translate((L.x+sh-bx.x)*q,(L.y-bx.y)*q).rotate(+L.rot||0).scale(L.flip?-sx:sx,sx);
 let x0=1e12,y0=1e12,x1=-1e12,y1=-1e12;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=T.transformPoint({x:u*(bw/2+pad),y:v*(bh/2+pad)});x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
 if(us){let a=1e9,c=1e9,e=-1e9,f=-1e9;for(const u of us){a=Math.min(a,u.side==='R'?u.lo:0);e=Math.max(e,u.side==='R'?W:u.ro);c=Math.min(c,u.y0);f=Math.max(f,u.y1)}
  x0=Math.max(x0,(a-bx.x)*q);x1=Math.min(x1,(e-bx.x)*q);y0=Math.max(y0,(c-bx.y)*q);y1=Math.min(y1,(f-bx.y)*q)}
 x0=Math.max(x0,0);y0=Math.max(y0,0);x1=Math.min(x1,job.Wd);y1=Math.min(y1,job.Hd);if(!(x1>x0&&y1>y0))return null;
 const it={L,sh,us,b,bw,bh,pad,sx,T,x0,y0,x1,y1,mode:text?'text':img?'img':'old'};
 if(img){it.src=imgOf(L.asset);it.vec=hqIsVec(L.asset);it.bgOn=L.bg!=='none';it.filt=hqFilt(L);it.tint=L.colorMode==='tint';
  if(!it.src)it.mode='old';else if(!hqVerify(it)){it.mode='old';console.warn('hq: part',L.id,'is drawn from its screen copy (it looks different when drawn from the original)',it.vd)}
  if(it.mode==='img'&&pad){const A=cv(bw+2*pad,bh+2*pad);A.getContext('2d').drawImage(b,pad,pad);it.band=pmBand(A,pmEdgeW(L)/100*Math.max(bw,bh));A.width=A.height=0}}
 if(text){it.qt=hqTextQ(L,q);it.edge=!!pad}
 return it}
/* a print job for one side. o: {q output px per design unit, box, mirror, dpi, only: one layer alone (no clothes)} */
function hqJob(sd,o){const g=G[sd];if(!g)return null;const bx=o.box||designBox(sd);if(!bx)return null;const q=o.q;if(!(q>0))return null;
 const job={sd,bx,q,Wd:Math.max(1,Math.ceil(bx.w*q)),Hd:Math.max(1,Math.ceil(bx.h*q)),mirror:!!o.mirror,mask:o.only?null:g.mask,dpi:o.dpi||0,items:[]};
 for(const L of o.only?[o.only]:S.layers){if(!L||!L.visible)continue;
  try{if(o.only||L.side===sd){const it=hqItem(job,L,0,null);if(it)job.items.push(it)}
   else if(L.wrap)for(const[sh,us]of wrapGroups(wrapRuns(L,sd))){const it=hqItem(job,L,sh,us);if(it)job.items.push(it)}}catch(e){console.error('hq part',e)}}
 job.bandH=Math.max(8,Math.min(2048,Math.floor(hqBud().band/job.Wd)));return job}
function hqTextB(it){if(!it.Bt)it.Bt=it.qt===1?bitmap(it.L):renderText(it.L,it.qt);return it.Bt}
function hqTextE(it){if(!it.E){const Bt=hqTextB(it);it.padT=pmPad(it.L,Bt);it.E=pmEdged(it.L,Bt,it.padT,1)}return it.E}
/* let go of the big pictures of parts that lie above row y */
function hqFreeTo(job,y){for(const it of job.items)if(it.y1<y){if(it.E){it.E.width=it.E.height=0;it.E=null}if(it.Bt){if(it.Bt!==it.L._bmp)it.Bt.width=it.Bt.height=0;it.Bt=null}}}
function hqJobEnd(job){if(job)hqFreeTo(job,Infinity)}
/* draw one part into a band; base: output pixels -> band pixels (and the mirror) */
function hqDrawIt(job,it,x,base,y0,h){const L=it.L,q=job.q;
 const rx0=job.mirror?job.Wd-it.x1:it.x0,rx1=job.mirror?job.Wd-it.x0:it.x1,R={x:Math.max(0,Math.floor(rx0)-2),y:Math.max(0,Math.floor(it.y0-y0)-2)};
 R.w=Math.min(job.Wd,Math.ceil(rx1)+2)-R.x;R.h=Math.min(h,Math.ceil(it.y1-y0)+2)-R.y;if(R.w<=0||R.h<=0)return;
 x.save();
 try{const C=base.translate(-job.bx.x*q,-job.bx.y*q);
  if(it.us){x.setTransform(C);wrapClip(x,it.us,q)}
  if(it.mode==='old'){x.setTransform(C.translate(it.sh*q,0));pmFlat(()=>drawOne(x,L,q,1))}
  else if(it.mode==='text'&&!it.edge){const Bt=hqTextB(it);x.setTransform(C.translate(it.sh*q,0).scale(q/it.qt));pmFlat(()=>drawOne(x,L,it.qt,1,Bt))}
  else{const M=base.multiply(it.T);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
   if(it.mode==='text'){const E=hqTextE(it),Bt=it.Bt,p=it.padT,k=it.qt;x.setTransform(M);x.globalAlpha=L.opacity;x.drawImage(E,-(Bt.width/2+p)/k,-(Bt.height/2+p)/k,(Bt.width+2*p)/k,(Bt.height+2*p)/k)}
   else if(!it.bgOn&&!it.tint&&!it.pad){x.setTransform(M);x.globalAlpha=L.opacity;if(it.filt)x.filter=it.filt;x.drawImage(it.src,-it.bw/2,-it.bh/2,it.bw,it.bh)}
   else{const Mr=new DOMMatrix([1,0,0,1,-R.x,-R.y]).multiply(M);let g=hqArt(it,Mr,R.w,R.h);if(it.pad)g=hqEdge(it,Mr,R.w,R.h,g);
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=L.opacity;x.drawImage(g,R.x,R.y);g.width=g.height=0}}}
 finally{x.restore()}}
/* rows y0..y1 of a job, on a canvas Wd x (y1-y0) with a see-through background */
function hqBand(job,y0,y1){const h=y1-y0,c=cv(job.Wd,h),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
 const base=new DOMMatrix(job.mirror?[-1,0,0,1,job.Wd,-y0]:[1,0,0,1,0,-y0]);
 for(const it of job.items){if(it.y1<y0||it.y0>y1)continue;
  try{hqDrawIt(job,it,x,base,y0,h)}catch(e){console.error('hq part',e);if(it.mode!=='old'){it.mode='old';try{hqDrawIt(job,it,x,base,y0,h)}catch(e2){console.error(e2)}}}}
 if(job.mask){x.save();x.setTransform(base);x.imageSmoothingQuality='low';x.globalCompositeOperation='destination-in';x.drawImage(job.mask,-job.bx.x*job.q,-job.bx.y*job.q,W*job.q,H*job.q);x.restore()}
 return c}
/* printFile, same result shape as before ({c,dpi,cw,ch}, 300 DPI), drawn from the original pictures. One canvas of at most 16 MP on phones
   (as before) and 32 MP on computers, so a 40 x 50 cm print still has 300 DPI there */
function hqPrintFile(sd){const bx=designBox(sd);if(!bx)return null;const s=G[sd]&&G[sd].s;
 let dpi=s?300:0,q=s?dpi/2.54/s:Math.min(8,4000/Math.max(bx.w,bx.h));const MAXPX=hqBud().pf;if(bx.w*q*bx.h*q>MAXPX){q=Math.sqrt(MAXPX/(bx.w*bx.h));if(s)dpi=Math.floor(q*s*2.54)}
 let job=null;
 try{job=hqJob(sd,{q,box:bx});if(!job)throw new Error('no job');const c=cv(job.Wd,job.Hd),x=c.getContext('2d');
  for(let y=0;y<job.Hd;y+=job.bandH){const y1=Math.min(job.Hd,y+job.bandH),b=hqBand(job,y,y1);x.drawImage(b,0,y);b.width=b.height=0;hqFreeTo(job,y1)}
  return{c,dpi,cw:s?bx.w/s:0,ch:s?bx.h/s:0}}
 catch(e){console.error('hq print file',e);return HQ.pf0?HQ.pf0(sd):null}
 finally{hqJobEnd(job)}}
/* draw a whole job band by band (async: the page stays responsive); each(c,y0,y1) gets every band */
async function hqRun(job,o,each){const n=Math.ceil(job.Hd/job.bandH);
 for(let i=0;i<n;i++){if(o.signal&&o.signal.aborted)throw hqStop();const y0=i*job.bandH,y1=Math.min(job.Hd,y0+job.bandH),c=hqBand(job,y0,y1);
  try{await each(c,y0,y1)}finally{c.width=c.height=0}hqFreeTo(job,y1);if(o.tick)o.tick();await hqYield()}}
/* the job of a real-size print file; o: {dpi, mirror} */
function hqDpiOk(v){v=+v;return Number.isFinite(v)?clamp(Math.round(v),72,1200):300}
function hqOutJob(sd,o){if(sd!=='front'&&sd!=='back')throw hqErr('side','Choose the front or the back.');
 const g=G[sd],s=g&&g.s,dpi=hqDpiOk(o.dpi),mirror=o.mirror==null?!!PMV.mirror:!!o.mirror;
 if(!s)throw hqErr('size',"The real size of these clothes is not known yet. Type the clothes' measurements in the Clothes tab first.");
 const bx=designBox(sd);if(!bx)throw hqErr('empty',`Nothing to print on the ${sd} yet.`);
 const q=dpi/2.54/s,Wd=Math.ceil(bx.w*q),Hd=Math.ceil(bx.h*q);
 if(Wd*Hd>hqBud().out)throw hqErr('big',`At ${dpi} DPI the ${sd} print would be ${Wd} × ${Hd} pixels: too big for this device. Choose a lower quality (DPI).`);
 const job=hqJob(sd,{q,box:bx,mirror,dpi});if(!job)throw hqErr('empty',`Nothing to print on the ${sd} yet.`);return job}

/* ----- writing files band by band: PNG, PDF and TIFF ----- */
const HQ_CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function hqCrc(c,u){for(let i=0;i<u.length;i++)c=HQ_CRCT[(c^u[i])&255]^(c>>>8);return c>>>0}
const hqAsc=s=>new TextEncoder().encode(s);
/* the parts of a file; every ~32 MB they go into a Blob, so the browser can keep them out of the page's memory */
function hqParts(){const P={a:[],n:0,bl:[],size:0,
 push(u){if(!u||!(u.size||u.length))return;P.a.push(u);const k=u.size!=null?u.size:u.length;P.n+=k;P.size+=k;if(P.n>32e6)P.flush()},
 flush(){if(P.a.length){P.bl.push(new Blob(P.a));P.a=[];P.n=0}},blob(type){P.flush();return new Blob(P.bl,type?{type}:undefined)}};return P}
/* a zlib stream (deflate); out(u) gets the packed bytes as they come. Without CompressionStream: stored blocks (bigger, still correct) */
function hqZ(out){
 if(typeof CompressionStream==='function'){const cs=new CompressionStream('deflate'),w=cs.writable.getWriter(),r=cs.readable.getReader();
  const rd=(async()=>{for(;;){const{value,done}=await r.read();if(done)break;if(value&&value.length)out(value)}})();rd.catch(()=>{});
  return{async write(u){await w.write(u)},async end(){await w.close();await rd},abort(){try{w.abort().catch(()=>{})}catch(e){}}}}
 let a=1,b=0;out(new Uint8Array([0x78,0x01]));
 return{async write(u){for(let i=0;i<u.length;i++){a=(a+u[i])%65521;b=(b+a)%65521}
   for(let o=0;o<u.length;o+=65535){const n=Math.min(65535,u.length-o),h=new Uint8Array([0,n&255,n>>8,~n&255,(~n>>8)&255]);out(h);out(u.slice(o,o+n))}},
  async end(){out(new Uint8Array([1,0,0,255,255]));const t=new Uint8Array(4);new DataView(t.buffer).setUint32(0,((b<<16)|a)>>>0);out(t)},abort(){}}}
/* PNG row filter "Paeth" (also used by PDF predictor 15); out[o] gets the filter byte */
function hqPae(out,o,cur,prev,bpp){out[o++]=4;const n=cur.length;
 for(let i=0;i<bpp;i++)out[o+i]=(cur[i]-prev[i])&255;
 for(let i=bpp;i<n;i++){const a=cur[i-bpp],b=prev[i],c=prev[i-bpp],p=a+b-c,pa=p>a?p-a:a-p,pb=p>b?p-b:b-p,pc=p>c?p-c:c-p;out[o+i]=(cur[i]-(pa<=pb&&pa<=pc?a:pb<=pc?b:c))&255}}
const hqPx=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
function hqProg(job,o,base,span){let i=0;const n=Math.max(1,Math.ceil(job.Hd/job.bandH));return()=>{i++;if(o.onProgress)try{o.onProgress(Math.min(1,base+span*i/n))}catch(e){}}}
/* PNG: RGBA, Paeth rows, pHYs (DPI) and sRGB; IDAT chunks straight from the packer */
async function hqPNGJob(job,o){const Wd=job.Wd,P=hqParts(),be=(v,u,i)=>new DataView(u.buffer).setUint32(i,v>>>0);
 const chunk=(type,data)=>{const h=new Uint8Array(8);be(data.length,h,0);for(let i=0;i<4;i++)h[4+i]=type.charCodeAt(i);const t=new Uint8Array(4);be(hqCrc(hqCrc(0xFFFFFFFF,h.subarray(4)),data)^0xFFFFFFFF,t,0);P.push(h);P.push(data);P.push(t)};
 P.push(new Uint8Array([137,80,78,71,13,10,26,10]));const ih=new Uint8Array(13);be(Wd,ih,0);be(job.Hd,ih,4);ih.set([8,6,0,0,0],8);chunk('IHDR',ih);
 if(job.dpi){const ph=new Uint8Array(9),ppm=Math.round(job.dpi/.0254);be(ppm,ph,0);be(ppm,ph,4);ph[8]=1;chunk('pHYs',ph)}chunk('sRGB',new Uint8Array([0]));
 const z=hqZ(u=>chunk('IDAT',u)),st=Wd*4;let prev=new Uint8Array(st);
 try{await hqRun(job,{...o,tick:hqProg(job,o,o.base||0,o.span||1)},async(c,y0,y1)=>{const d=hqPx(c),rows=y1-y0,out=new Uint8Array(rows*(st+1));
   for(let r=0;r<rows;r++){const cur=d.subarray(r*st,r*st+st);hqPae(out,r*(st+1),cur,prev,4);prev=cur}await z.write(out)});
  await z.end()}catch(e){z.abort();throw e}
 chunk('IEND',new Uint8Array(0));return P.blob('image/png')}
/* TIFF: RGBA (see-through kept), Deflate with the horizontal predictor, one strip per band, the DPI in X/YResolution */
async function hqTIFJob(job,o){const Wd=job.Wd,P=hqParts(),st=Wd*4,offs=[],cnts=[];P.push(new Uint8Array(8));let pos=8;
 await hqRun(job,{...o,tick:hqProg(job,o,o.base||0,o.span||1)},async(c,y0,y1)=>{const d=hqPx(c),rows=y1-y0,out=new Uint8Array(rows*st);
  for(let r=0;r<rows;r++){const s=r*st;for(let i=0;i<4;i++)out[s+i]=d[s+i];for(let i=4;i<st;i++)out[s+i]=(d[s+i]-d[s+i-4])&255}
  const parts=[];let n=0;const z=hqZ(u=>{parts.push(u);n+=u.length});await z.write(out);await z.end();offs.push(pos);cnts.push(n);for(const u of parts)P.push(u);pos+=n});
 if(pos&1){P.push(new Uint8Array(1));pos++}
 const ns=offs.length,tags=[[256,4,1,Wd],[257,4,1,job.Hd],[258,3,4,'bps'],[259,3,1,8],[262,3,1,2],[273,4,ns,'off'],[277,3,1,4],[278,4,1,job.bandH],[279,4,ns,'cnt'],
  [282,5,1,'xr'],[283,5,1,'yr'],[284,3,1,1],[296,3,1,2],[317,3,1,2],[338,3,1,2]];
 const ifd=pos,ext=ifd+2+tags.length*12+4,extra=[];let ep=ext;const put=(k,bytes)=>{const at=ep;extra.push(bytes);ep+=bytes.length;return at};
 const B=new Uint8Array(2+tags.length*12+4),v=new DataView(B.buffer);v.setUint16(0,tags.length,true);const dpi=job.dpi||300;
 const L32=a=>{const u=new Uint8Array(a.length*4),w=new DataView(u.buffer);a.forEach((x,i)=>w.setUint32(i*4,x>>>0,true));return u};
 tags.forEach(([tag,type,cnt,val],i)=>{const p=2+i*12;v.setUint16(p,tag,true);v.setUint16(p+2,type,true);v.setUint32(p+4,cnt,true);
  if(val==='bps'){v.setUint32(p+8,put(0,new Uint8Array([8,0,8,0,8,0,8,0])),true);return}
  if(val==='xr'||val==='yr'){v.setUint32(p+8,put(0,L32([Math.round(dpi*1000),1000])),true);return}
  if(val==='off'||val==='cnt'){const a=val==='off'?offs:cnts;if(cnt===1)v.setUint32(p+8,a[0],true);else v.setUint32(p+8,put(0,L32(a)),true);return}
  if(type===3)v.setUint16(p+8,val,true);else v.setUint32(p+8,val,true)});
 v.setUint32(2+tags.length*12,0,true);P.push(B);for(const u of extra)P.push(u);
 const blob=P.blob('image/tiff'),hd=new Uint8Array(8),hv=new DataView(hd.buffer);hd[0]=hd[1]=0x49;hv.setUint16(2,42,true);hv.setUint32(4,ifd,true);
 return new Blob([hd,blob.slice(8)],{type:'image/tiff'})}
/* PDF numbers and text (Helvetica, plain ASCII only) */
const hqN=v=>{const s=(Math.round(v*1000)/1000).toFixed(3).replace(/\.?0+$/,'');return s==='-0'?'0':s};
const hqPS=s=>'('+String(s).replace(/[^\x20-\x7e]/g,'').replace(/[\\()]/g,m=>'\\'+m)+')';
/* the art of one job as a PDF image: RGB and its see-through mask, each packed with the PNG predictor, written band by band */
async function hqPdfArt(job,o){const Wd=job.Wd,rgb=hqParts(),al=hqParts(),zr=hqZ(u=>rgb.push(u)),za=hqZ(u=>al.push(u));let p3=new Uint8Array(Wd*3),p1=new Uint8Array(Wd),solid=true;
 try{await hqRun(job,{...o,tick:hqProg(job,o,o.base||0,o.span||1)},async(c,y0,y1)=>{const d=hqPx(c),rows=y1-y0,o3=new Uint8Array(rows*(Wd*3+1)),o1=new Uint8Array(rows*(Wd+1));
   for(let r=0;r<rows;r++){const c3=new Uint8Array(Wd*3),c1=new Uint8Array(Wd);let s=r*Wd*4;
    for(let x=0;x<Wd;x++,s+=4){const a=d[s+3];c1[x]=a;if(a!==255)solid=false;if(a){c3[x*3]=d[s];c3[x*3+1]=d[s+1];c3[x*3+2]=d[s+2]}}
    hqPae(o3,r*(Wd*3+1),c3,p3,3);hqPae(o1,r*(Wd+1),c1,p1,1);p3=c3;p1=c1}
   await Promise.all([zr.write(o3),za.write(o1)])});
  await Promise.all([zr.end(),za.end()])}catch(e){zr.abort();za.abort();throw e}
 return{rgb:rgb.blob(),al:solid?null:al.blob(),w:Wd,h:job.Hd}}
/* a small picture for the "Where it goes" page (same engine, not mirrored) */
async function hqPdfSmall(c){const w=c.width,h=c.height,d=hqPx(c),rgb=[],al=[],zr=hqZ(u=>rgb.push(u)),za=hqZ(u=>al.push(u)),o3=new Uint8Array(h*(w*3+1)),o1=new Uint8Array(h*(w+1));
 let p3=new Uint8Array(w*3),p1=new Uint8Array(w);for(let y=0;y<h;y++){const c3=new Uint8Array(w*3),c1=new Uint8Array(w);for(let x=0;x<w;x++){const s=(y*w+x)*4;c1[x]=d[s+3];c3[x*3]=d[s];c3[x*3+1]=d[s+1];c3[x*3+2]=d[s+2]}hqPae(o3,y*(w*3+1),c3,p3,3);hqPae(o1,y*(w+1),c1,p1,1);p3=c3;p1=c1}
 await zr.write(o3);await za.write(o1);await zr.end();await za.end();return{rgb:new Blob(rgb),al:new Blob(al),w,h}}
/* where the print goes on the clothes, in cm (same sums as posNote) */
function hqPlaceInfo(sd,bx){const s=G[sd].s,top=(bx.y-colY(sd))/s,dx=(bx.x+bx.w/2-512)/s;
 return{w:bx.w/s,h:bx.h/s,top,dx,side:Math.abs(dx)<.3?'centred':`${Math.abs(dx).toFixed(1)} cm to the wearer's ${(dx>0)===(sd==='front')?'left':'right'}`}}
/* page 2: the clothes outline at a stated scale, the print in place, the collar and centre lines and the distances in cm */
async function hqPlacePage(sd,bx,mirror){const g=G[sd],s=g.s,mb=bbox(g.mask)||{x:0,y:0,w:W,h:H},PW=595.28,PH=841.89,cmPt=72/2.54;
 let k=1;for(const t of[1,1.5,2,2.5,3,4,5,6,8,10,12,15,20,25,30]){k=t;if(mb.w/s/t<=17.5&&mb.h/s/t<=19.5)break}
 const f=cmPt/(s*k),ox=(PW-mb.w*f)/2,oy=PH-170,X=x=>ox+(x-mb.x)*f,Y=y=>oy-(y-mb.y)*f;
 /* outline from the mask (marching squares on a small copy) */
 const sw=Math.round(256*W/H*1.25),sh=Math.round(sw*H/W),mc=cv(sw,sh),mx=mc.getContext('2d',{willReadFrequently:true});mx.drawImage(g.mask,0,0,sw,sh);
 const md=mx.getImageData(0,0,sw,sh).data,a=new Float32Array(sw*sh);for(let i=0;i<a.length;i++)a[i]=md[i*4+3];mc.width=mc.height=0;
 const kx=W/sw,ky=H/sh;let path='';for(const poly of pmContours(a,sw,sh,128)){const p=pmSimplify(poly,.6);if(p.length<6)continue;
  for(let i=0;i<p.length;i+=2)path+=`${hqN(X(p[i]*kx))} ${hqN(Y(p[i+1]*ky))} ${i?'l':'m'}\n`;path+='h\n'}
 /* the print, small (about 100 pixels per inch on this page), the right way round */
 const q=Math.min(f*100/72,1200/Math.max(bx.w,bx.h));let img=null,job=null;
 try{job=hqJob(sd,{q,box:bx});if(job){const c=cv(job.Wd,job.Hd),x=c.getContext('2d');for(let y=0;y<job.Hd;y+=job.bandH){const b=hqBand(job,y,Math.min(job.Hd,y+job.bandH));x.drawImage(b,0,y);b.width=b.height=0}img=await hqPdfSmall(c);c.width=c.height=0}}finally{hqJobEnd(job)}
 const P=hqPlaceInfo(sd,bx),x0=X(bx.x),y0=Y(bx.y+bx.h),pw=bx.w*f,ph=bx.h*f,cy=Y(colY(sd)),cx=X(512),t=[];
 t.push(`q 0.92 0.92 0.92 rg 0.35 0.35 0.35 RG 1 w 1 j\n${path}B Q`);
 if(img)t.push(`q ${hqN(pw)} 0 0 ${hqN(ph)} ${hqN(x0)} ${hqN(y0)} cm /Pl Do Q`);
 t.push(`q 0.85 0.1 0.1 RG 0.8 w [3 2] 0 d ${hqN(x0)} ${hqN(y0)} ${hqN(pw)} ${hqN(ph)} re S Q`);
 const gx0=X(mb.x)-10,gx1=X(mb.x+mb.w)+10,gy0=Y(mb.y)+10,gy1=Y(mb.y+mb.h)-10;
 t.push(`q 0.1 0.35 0.8 RG 0.6 w [6 3] 0 d ${hqN(gx0)} ${hqN(cy)} m ${hqN(gx1)} ${hqN(cy)} l S ${hqN(cx)} ${hqN(gy0)} m ${hqN(cx)} ${hqN(gy1)} l S Q`);
 /* distance arrows: collar to the top of the print, centre line to the middle of the print */
 const ay=Y(bx.y),ax=x0+pw+14,pcx=x0+pw/2;
 t.push(`q 0 0 0 RG 0.7 w ${hqN(ax)} ${hqN(cy)} m ${hqN(ax)} ${hqN(ay)} l S ${hqN(ax-3)} ${hqN(cy)} m ${hqN(ax+3)} ${hqN(cy)} l S ${hqN(ax-3)} ${hqN(ay)} m ${hqN(ax+3)} ${hqN(ay)} l S Q`);
 t.push(`BT /F1 9 Tf ${hqN(ax+5)} ${hqN((cy+ay)/2-3)} Td ${hqPS(Math.abs(P.top).toFixed(1)+' cm'+(P.top<0?' above':''))} Tj ET`);
 if(Math.abs(P.dx)>=.3){const ly=y0-12;t.push(`q 0 0 0 RG 0.7 w ${hqN(cx)} ${hqN(ly)} m ${hqN(pcx)} ${hqN(ly)} l S ${hqN(cx)} ${hqN(ly-3)} m ${hqN(cx)} ${hqN(ly+3)} l S ${hqN(pcx)} ${hqN(ly-3)} m ${hqN(pcx)} ${hqN(ly+3)} l S Q`);
  t.push(`BT /F1 9 Tf ${hqN(Math.min(cx,pcx))} ${hqN(ly-12)} Td ${hqPS(Math.abs(P.dx).toFixed(1)+' cm')} Tj ET`)}
 const lines=[[16,`${HQ_SD[sd]}: where the print goes`],[10,`Print size: ${P.w.toFixed(1)} x ${P.h.toFixed(1)} cm (red dashed box).`],
  [10,`Top of the print: ${Math.abs(P.top).toFixed(1)} cm ${P.top<0?'above':'below'} the collar line (blue).`],[10,`Middle of the print: ${P.side==='centred'?'centred on the centre line (blue)':P.side+' of the centre line (blue)'}.`],
  [10,`Clothes laid flat, seen from the ${sd}. Scale 1:${k}: 1 cm on this page is ${k} cm on the clothes.`]];
 if(mirror)lines.push([10,'The print file is mirrored for transfer printing; this page shows it the right way round.']);
 let ty=PH-50;for(const[sz,tx]of lines){t.push(`BT /F1 ${sz} Tf 40 ${hqN(ty)} Td ${hqPS(tx)} Tj ET`);ty-=sz+6}
 /* a 10 cm scale bar (at 1:k), to check the page was printed at 100% */
 const bl=10*cmPt/k,by=46;t.push(`q 0 0 0 RG 1 w 40 ${by} m ${hqN(40+bl)} ${by} l S 40 ${by-4} m 40 ${by+4} l S ${hqN(40+bl)} ${by-4} m ${hqN(40+bl)} ${by+4} l S Q`);
 t.push(`BT /F1 8 Tf 40 ${by-14} Td ${hqPS(`This bar is ${hqN(10/k)} cm long on paper = 10 cm on the clothes. Print this page at 100% (actual size).`)} Tj ET`);
 return{w:PW,h:PH,content:t.join('\n'),img}}
/* contract: a PDF at real size. opts {dpi, mirror, crop (1 cm margin and crop marks), place (page "Where it goes"), sides:['front'|'back'], onProgress, signal}.
   Each page is the design at its true size; the art is one image per side (RGB + SMask), so see-through parts stay see-through. */
async function hqPrintPDF(sd,opts={}){const sides=Array.isArray(opts.sides)?opts.sides.filter(x=>x==='front'||x==='back'):[sd],o={...opts};if(!sides.length)throw hqErr('side','Choose the front or the back.');
 const pages=[],n=sides.length;
 for(let i=0;i<n;i++){const s0=sides[i];let job=null;
  try{job=hqOutJob(s0,o);const art=await hqPdfArt(job,{...o,base:i/n,span:1/n});pages.push({sd:s0,job:{Wd:job.Wd,Hd:job.Hd,dpi:job.dpi,mirror:job.mirror},art,bx:job.bx,
   place:o.place?await hqPlacePage(s0,job.bx,job.mirror):null})}finally{hqJobEnd(job)}}
 const parts=[],xref=[0];let off=0;const raw=u=>{if(typeof u==='string')u=hqAsc(u);parts.push(u);off+=u.size!=null?u.size:u.length};
 let nobj=0;const nid=()=>++nobj;const obj=(id,body)=>{xref[id]=off;raw(`${id} 0 obj\n${body}\nendobj\n`)};
 const stream=(id,dict,data)=>{const len=data.size!=null?data.size:data.length;xref[id]=off;raw(`${id} 0 obj\n<<${dict}/Length ${len}>>\nstream\n`);raw(data);raw('\nendstream\nendobj\n')};
 raw('%PDF-1.7\n');raw(new Uint8Array([0x25,0xE2,0xE3,0xCF,0xD3,0x0A]));
 const cat=nid(),pg=nid(),font=nid(),info=nid(),kids=[];
 const imgObj=(a,name)=>{const id=nid();let sm=null;if(a.al){sm=nid()}
  stream(id,`/Type/XObject/Subtype/Image/Width ${a.w}/Height ${a.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/BitsPerComponent 8/Columns ${a.w}>>${sm?`/SMask ${sm} 0 R`:''}`,a.rgb);
  if(sm)stream(sm,`/Type/XObject/Subtype/Image/Width ${a.w}/Height ${a.h}/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 1/BitsPerComponent 8/Columns ${a.w}>>`,a.al);return id};
 const m=o.crop?72/2.54:0;
 for(const p of pages){const j=p.job,aw=j.Wd*72/j.dpi,ah=j.Hd*72/j.dpi,PW=aw+2*m,PH=ah+2*m,im=imgObj(p.art,'Im0'),cs=nid(),pid=nid();
  const cw=(j.Wd/j.dpi*2.54).toFixed(1),ch=(j.Hd/j.dpi*2.54).toFixed(1);
  let c=`q ${hqN(aw)} 0 0 ${hqN(ah)} ${hqN(m)} ${hqN(m)} cm /Im0 Do Q`;
  if(m){const L=(x1,y1,x2,y2)=>`${hqN(x1)} ${hqN(y1)} m ${hqN(x2)} ${hqN(y2)} l S`,g=3,e=m-6;const mk=[];
   for(const[x,dx]of[[m,-1],[m+aw,1]])for(const[y,dy]of[[m,-1],[m+ah,1]]){mk.push(L(x+dx*g,y,x+dx*(g+e),y),L(x,y+dy*g,x,y+dy*(g+e)))}
   c+=`\nq 0 0 0 RG 0.25 w ${mk.join(' ')} Q\nBT /F1 7 Tf ${hqN(m)} ${hqN(m/2-2.5)} Td ${hqPS(`${HQ_SD[p.sd]} print - ${cw} x ${ch} cm - ${j.dpi} DPI${j.mirror?' - mirrored':''} - print at 100%`)} Tj ET`}
  const cb=hqAsc(c);stream(cs,'',cb);
  obj(pid,`<</Type/Page/Parent ${pg} 0 R/MediaBox[0 0 ${hqN(PW)} ${hqN(PH)}]${m?`/TrimBox[${hqN(m)} ${hqN(m)} ${hqN(m+aw)} ${hqN(m+ah)}]`:''}/Resources<</XObject<</Im0 ${im} 0 R>>/Font<</F1 ${font} 0 R>>>>/Contents ${cs} 0 R>>`);kids.push(pid);
  if(p.place){const pl=p.place,pi=pl.img?imgObj(pl.img,'Pl'):0,c2=nid(),p2=nid();stream(c2,'',hqAsc(pl.content));
   obj(p2,`<</Type/Page/Parent ${pg} 0 R/MediaBox[0 0 ${hqN(pl.w)} ${hqN(pl.h)}]/Resources<<${pi?`/XObject<</Pl ${pi} 0 R>>`:''}/Font<</F1 ${font} 0 R>>>>/Contents ${c2} 0 R>>`);kids.push(p2)}}
 obj(cat,`<</Type/Catalog/Pages ${pg} 0 R>>`);obj(pg,`<</Type/Pages/Kids[${kids.map(k=>k+' 0 R').join(' ')}]/Count ${kids.length}>>`);
 obj(font,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
 const d=new Date(),z=v=>String(v).padStart(2,'0');
 obj(info,`<</Producer(Khalass)/Title${hqPS('Print file '+pages.map(p=>HQ_SD[p.sd]).join(' and '))}/CreationDate(D:${d.getUTCFullYear()}${z(d.getUTCMonth()+1)}${z(d.getUTCDate())}${z(d.getUTCHours())}${z(d.getUTCMinutes())}${z(d.getUTCSeconds())}Z)>>`);
 const xo=off;let x=`xref\n0 ${nobj+1}\n0000000000 65535 f \n`;for(let i=1;i<=nobj;i++)x+=String(xref[i]).padStart(10,'0')+' 00000 n \n';
 raw(x+`trailer\n<</Size ${nobj+1}/Root ${cat} 0 R/Info ${info} 0 R>>\nstartxref\n${xo}\n%%EOF\n`);
 if(o.onProgress)try{o.onProgress(1)}catch(e){}return new Blob(parts,{type:'application/pdf'})}
/* contract: a PNG at real size (opts {dpi, mirror, onProgress, signal}) */
async function hqPrintPNG(sd,opts={}){const job=hqOutJob(sd,opts);try{return await hqPNGJob(job,opts)}finally{hqJobEnd(job)}}
async function hqPrintTIF(sd,opts={}){const job=hqOutJob(sd,opts);try{return await hqTIFJob(job,opts)}finally{hqJobEnd(job)}}
/* about how big the file will be: a few rows across the design are drawn and packed, the rest is worked out from them */
async function hqEstimate(sd,dpi,fmt,signal){const job=hqOutJob(sd,{dpi,mirror:false});
 try{const rows=Math.max(1,Math.min(32,job.Hd)),st=job.Wd*4;let packed=0,done=0;
  for(const f of[.1,.3,.5,.7,.9]){if(signal&&signal.aborted)throw hqStop();const y0=Math.min(job.Hd-rows,Math.max(0,Math.round(job.Hd*f-rows/2))),c=hqBand(job,y0,y0+rows),d=hqPx(c);c.width=c.height=0;
   const out=new Uint8Array(rows*(st+1));let prev=new Uint8Array(st);for(let r=0;r<rows;r++){const cur=d.subarray(r*st,r*st+st);hqPae(out,r*(st+1),cur,prev,4);prev=cur}
   let n=0;const z=hqZ(u=>{n+=u.length});await z.write(out);await z.end();packed+=n;done+=rows;await hqYield()}
  const k=fmt==='tif'?1.12:fmt==='pdf'?1.05:1;return{w:job.Wd,h:job.Hd,bytes:Math.round(packed/done*job.Hd*k+2000),raw:job.Wd*job.Hd*4}}
 finally{hqJobEnd(job)}}

/* ----- the "Print quality" card (Selected picture) ----- */
const hqEl=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
function hqCardBuild(){if($('hqQc'))return;const slot=document.querySelector('#imgProps .pmslot')||$('imgProps').querySelector('h3');if(!slot)return;
 const c=hqEl('section','hqcard');c.id='hqQc';c.setAttribute('aria-labelledby','hqCardH');
 const hd=hqEl('div','hqhd'),h=hqEl('b',null,'Print quality');h.id='hqCardH';const bd=hqEl('span','hqbadge');bd.id='hqBadge';hd.append(h,bd);
 const adv=hqEl('p','hqadv');adv.id='hqAdv';adv.setAttribute('role','status');adv.setAttribute('aria-live','polite');
 const dl=hqEl('dl','hqdl');dl.id='hqDl';const row=(id,t)=>{const dt=hqEl('dt',null,t),dd=hqEl('dd');dd.id=id;dt.id=id+'T';dl.append(dt,dd)};
 row('hqPxD','Picture');row('hqNow','Printed now');row('hqM300','Sharp (300 DPI)');row('hqM200','Good (200 DPI)');row('hqM150','Acceptable (150 DPI)');row('hqSc','Sharpness');
 const ul=hqEl('ul','hqnotes');ul.id='hqNotes';const b=hqEl('button','hqsee','See it at real size');b.type='button';b.id='hqSee';b.setAttribute('aria-haspopup','dialog');
 c.append(hd,adv,dl,ul,b);slot.after(c);b.addEventListener('click',()=>{const L=cur();if(L&&L.kind==='image')hqRsOpen(L,b)})}
let hqCardF=0;function hqCardSoon(){if(hqCardF)return;hqCardF=requestAnimationFrame(()=>{hqCardF=0;try{hqCard()}catch(e){console.warn('hq card',e)}})}
function hqCard(){hqCardBuild();const c=$('hqQc');if(!c)return;const L=cur();if(!L||L.kind!=='image'){c.hidden=true;return}
 const o=hqOrig(L);if(!o||(!o.w&&!o.vector)){c.hidden=true;return}c.hidden=false;
 const Q=hqQuality(L),inf=hqInfo(L.asset),m=hqMeta(L),an=Q.an,set=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t},show=(id,v)=>{$(id).hidden=!v;$(id+'T').hidden=!v};
 if(!o.vector&&!an)hqAnalyse(L.asset);
 const bd=$('hqBadge');bd.textContent=Q.verdict==='Unknown'?'':Q.verdict==='Too small for this size'?'Too small':Q.verdict;bd.dataset.v=Q.v;bd.hidden=!bd.textContent;
 set('hqPxD',o.vector?'A drawing (SVG): no pixels, sharp at any size':`${o.w} × ${o.h} px · ${inf?inf.type:'?'} · ${hqMB(m&&m.sz||inf&&inf.bytes||0)}`+(m&&m.ow?` (your file: ${m.ow} × ${m.oh} px)`:''));
 const raw=Q.cm&&o.w?o.w/(Q.cm[0]/2.54):0;
 set('hqNow',!Q.cm?"Type the clothes' measurements (Clothes tab) to see it in cm.":o.vector?hqCmT(Q.cm):`${hqCmT(Q.cm)} · ${Math.round(raw)} DPI`+(Q.factor>1?` (detail of about ${Math.round(Q.dpi)} DPI)`:''));
 for(const[id,k]of[['hqM300','sharp'],['hqM200','good'],['hqM150','ok']]){show(id,!o.vector);if(!o.vector)set(id,'up to '+hqCmT(Q.maxCm[k]))}
 show('hqSc',!o.vector);if(!o.vector)set('hqSc',!an?'Checking…':!an.judge?(an.T<64||an.n<2?'Too small to measure':'Smooth picture: no fine detail to measure'):`${an.score} / 100`+(an.score>=60?' (crisp)':an.score>=42?' (a little soft)':' (soft)'));
 let a;if(o.vector)a='Sharp at any size.';else if(!Q.cm)a=`Sharp up to ${hqCmT(Q.maxCm.sharp)}.`;
 else if(Q.v==='sharp')a=`Sharp at this size. Keep it at most ${hqCmT(Q.maxCm.sharp)} to stay sharp.`;
 else if(Q.v==='good')a=`Good at this size. For the sharpest print, keep it at most ${hqCmT(Q.maxCm.sharp)}.`;
 else if(Q.v==='soft')a=`It may look a little soft. Keep it at most ${hqCmT(Q.maxCm.good)} for a good print.`;
 else a=`Too small for this size: it will look blurry. Keep it at most ${hqCmT(Q.maxCm.ok)}, or use a bigger picture.`;
 set('hqAdv',a);$('hqAdv').dataset.v=Q.v;
 const ul=$('hqNotes'),key=Q.notes.join('\n');if(ul.dataset.k!==key){ul.dataset.k=key;ul.replaceChildren(...Q.notes.filter(t=>!/^A drawing/.test(t)).map(t=>hqEl('li',null,t)))}ul.hidden=!ul.children.length}

/* ----- "See it at real size": part of the picture at its printed size on this screen ----- */
const hqPPcm=()=>HQ.pref.ppcm||96/2.54;
function hqRsOpen(L,from){const d=$('hqRsDlg');HQ.rs={id:L.id,z:1};HQ.rsRet=from||document.activeElement;d.hidden=false;$('hqRsK').value=hqPPcm().toFixed(1);$('hqRsCalBox').hidden=true;
 for(const r of document.querySelectorAll('input[name="hqRsZ"]'))r.checked=r.value==='1';hqRuler();$('hqRsX').focus();hqRsDraw()}
function hqRsClose(){const d=$('hqRsDlg');if(d.hidden)return;d.hidden=true;HQ.rs=null;const c=$('hqRsCv');c.width=c.height=0;const r=HQ.rsRet;HQ.rsRet=null;try{if(r&&r.isConnected&&r.offsetParent!==null)r.focus()}catch(e){}}
function hqRuler(){$('hqRsRuler').style.width=(5*hqPPcm())+'px'}
async function hqRsDraw(){const st=HQ.rs;if(!st)return;const tok=st.tok={};const L=S.layers.find(l=>l.id===st.id),info=$('hqRsInfo'),cvs=$('hqRsCv');
 if(!L||L.kind!=='image'){info.textContent='That picture is not there any more.';return}const s=G[L.side]&&G[L.side].s;
 if(!s){info.textContent="Type the clothes' measurements (Clothes tab) first: then the app knows the real size.";cvs.width=cvs.height=0;return}
 const dpr=Math.min(3,Math.max(1,window.devicePixelRatio||1)),q=hqPPcm()*dpr*st.z/s,{bw,bh}=rotBox(L),B=hqBud();
 let ww=Math.min(bw*q,4096),wh=Math.min(bh*q,Math.floor(B.view/Math.max(1,Math.min(bw*q,4096))));ww=Math.max(1,Math.floor(ww));wh=Math.max(1,Math.floor(wh));
 const box={x:L.x-ww/q/2,y:L.y-wh/q/2,w:ww/q,h:wh/q};let job=null;
 try{job=hqJob(L.side,{q,box,only:L});if(!job){info.textContent='Nothing to show.';return}
  cvs.width=job.Wd;cvs.height=job.Hd;cvs.style.width=(job.Wd/dpr)+'px';cvs.style.height=(job.Hd/dpr)+'px';const x=cvs.getContext('2d');x.fillStyle=S.color;x.fillRect(0,0,job.Wd,job.Hd);
  const all=bw*q<=ww+1&&bh*q<=wh+1,cm=hqCmT([bw/s,bh/s]);
  info.textContent=(all?`The whole picture (${cm} with any turn), `:`The middle of the picture: ${hqCmT([box.w/s,box.h/s])} of ${cm}, `)+(st.z>1?'shown 2 times bigger than it will print.':'at the size it will print.');
  for(let y=0;y<job.Hd;y+=job.bandH){if(st.tok!==tok||HQ.rs!==st)return;const b=hqBand(job,y,Math.min(job.Hd,y+job.bandH));x.drawImage(b,0,y);b.width=b.height=0;hqFreeTo(job,y+job.bandH);await hqYield()}
  const v=$('hqRsView');v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;v.scrollTop=(v.scrollHeight-v.clientHeight)/2}
 catch(e){console.error(e);info.textContent='This view could not be drawn on this device.'}finally{hqJobEnd(job)}}

/* ----- "Big print file at real size" (PDF, PNG, TIFF) ----- */
const HQ_FMT={pdf:'PDF',png:'PNG',tif:'TIFF'};
function hqSides(){const v=$('hqSide').value;return v==='both'?['front','back']:[v==='back'?'back':'front']}
function hqHas(sd){return!!designBox(sd)}
const hqCmN=v=>{const r=Math.round(v*10)/10;return(r>=10?Math.round(r):r).toString()};
function hqName(sides,fmt,dpi,mirror){const p=sides.map(sd=>{const b=designBox(sd),s=G[sd]&&G[sd].s;return b&&s?`${sd}-${hqCmN(b.w/s)}x${hqCmN(b.h/s)}cm`:sd});
 return`print-${p.join('-')}-${dpi}dpi${mirror?'-mirrored':''}.${fmt}`}
function hqDlgOpen(from){const d=$('hqDlg');HQ.ret=from||$('expMenu').querySelector('summary');
 if(!HQ.busy){$('hqDpi').value=String(HQ.pref.dpi);$('hqFmt').value=HQ.pref.fmt;$('hqCrop').checked=HQ.pref.crop;$('hqPlace').checked=HQ.pref.place;
  const sd=hqHas(side)?side:hqHas(side==='front'?'back':'front')?(side==='front'?'back':'front'):side;$('hqSide').value=sd;$('hqMsg').textContent=''}
 $('hqMir').checked=!!PMV.mirror;d.hidden=false;hqDlgSync();(HQ.busy?$('hqStop'):$('hqSide')).focus()}
function hqDlgClose(){const d=$('hqDlg');if(d.hidden)return;if(HQ.busy){hqCancel();return}d.hidden=true;HQ.estT++;const r=HQ.ret;HQ.ret=null;
 try{(r&&r.isConnected&&r.offsetParent!==null?r:$('expMenu').querySelector('summary')).focus()}catch(e){}}
function hqCancel(){if(HQ.ctl)HQ.ctl.abort()}
/* what will be saved, the pictures that may look blurry, and (after a moment) about how big the file will be */
function hqDlgSync(){if($('hqDlg').hidden)return;const sides=hqSides(),fmt=$('hqFmt').value,dpi=hqDpiOk($('hqDpi').value),B=hqBud(),lines=[],bad=[];let px=0;
 $('hqPdfOpt').hidden=fmt!=='pdf';
 for(const sd of sides){const bx=designBox(sd),s=G[sd]&&G[sd].s;if(!bx){bad.push(`Nothing to print on the ${sd} yet.`);continue}
  if(!s){bad.push("The real size of these clothes is not known yet. Type the clothes' measurements in the Clothes tab first.");continue}
  const w=Math.ceil(bx.w*dpi/2.54/s),h=Math.ceil(bx.h*dpi/2.54/s);px+=w*h;lines.push(`${HQ_SD[sd]}: ${hqF1(bx.w/s)} × ${hqF1(bx.h/s)} cm = ${w} × ${h} pixels at ${dpi} DPI.`);
  if(w*h>B.out)bad.push(`The ${sd} is too big for this device at ${dpi} DPI. Choose a lower quality (DPI).`)}
 $('hqSum').textContent=lines.join(' ');const er=$('hqBad');er.textContent=[...new Set(bad)].join(' ');er.hidden=!bad.length;$('hqGo').disabled=!!bad.length||HQ.busy;
 /* pictures under 150 DPI (item 5), and a word when the DPI is higher than the pictures can fill */
 const low=hqLowList(sides),ul=$('hqLowList');ul.replaceChildren(...low.map(it=>hqEl('li',null,hqLowText(it))));$('hqLow').hidden=!low.length;
 const ls=S.layers.filter(L=>L&&L.visible&&sides.includes(L.side)),onlyPics=ls.length&&ls.every(L=>L.kind==='image'&&!hqIsVec(L.asset));let best=0;
 if(onlyPics)for(const L of ls){const Q=hqQuality(L);if(Q.dpi>best)best=Q.dpi}
 $('hqDpiNote').textContent=onlyPics&&best>0&&best<dpi*.8?`Your pictures have about ${Math.round(best)} DPI at their size, so ${dpi} DPI makes the file bigger but not sharper.`:'';
 $('hqEstT').textContent=bad.length?'':px?'Working out the file size…':'';$('hqEstT').dataset.v='';
 if(!bad.length&&px){const t=++HQ.estT;clearTimeout(HQ.estW);HQ.estW=setTimeout(()=>hqEst(t,sides,dpi,fmt),250)}}
async function hqEst(t,sides,dpi,fmt){let n=0;try{for(const sd of sides){if(t!==HQ.estT||HQ.busy)return;n+=(await hqEstimate(sd,dpi,fmt)).bytes}}catch(e){if(t===HQ.estT)$('hqEstT').textContent='';return}
 if(t!==HQ.estT)return;const big=n>hqBud().warn,el=$('hqEstT');el.dataset.v=big?'big':'';
 el.textContent=`File size: about ${hqMB(n)}${sides.length>1&&fmt!=='pdf'?' (two files)':''}.`+(big?` That is very big: saving can take a few minutes and some apps may not open it. A lower quality (DPI) makes it smaller.`:'')}
function hqUI(busy){HQ.busy=busy;for(const id of['hqSide','hqFmt','hqDpi','hqCrop','hqPlace','hqMir'])$(id).disabled=busy;$('hqGo').hidden=busy;$('hqStop').hidden=!busy;$('hqProgBox').hidden=!busy;
 $('hqClose').textContent=busy?'Stop and close':'Close';if(!busy)hqDlgSync()}
function hqBar(p,t){const v=Math.round(clamp(p,0,1)*100);$('hqBarI').style.width=v+'%';$('hqProgBox').setAttribute('aria-valuenow',v);$('hqProgT').textContent=`${t} ${v}%`}
async function hqSave(){if(HQ.busy)return;const sides=hqSides().filter(hqHas),fmt=['pdf','png','tif'].includes($('hqFmt').value)?$('hqFmt').value:'pdf',dpi=hqDpiOk($('hqDpi').value),
  mirror=!!PMV.mirror,crop=$('hqCrop').checked,place=$('hqPlace').checked,msg=$('hqMsg');
 if(!sides.length){msg.textContent='There is nothing to print yet.';return}
 HQ.pref={...HQ.pref,dpi:HQ_DPI.includes(dpi)?dpi:300,fmt,crop,place};hqKeep();HQ.estT++;
 const ctl=HQ.ctl=new AbortController();hqUI(true);msg.textContent='';const t0=performance.now();let saved=[];
 try{if(fmt==='pdf'){const name=hqName(sides,'pdf',dpi,mirror);hqBar(0,'Drawing the print…');
   const b=await hqPrintPDF(sides[0],{sides,dpi,mirror,crop,place,signal:ctl.signal,onProgress:p=>hqBar(p,'Drawing the print…')});hqBar(1,'Saving…');await saveBlob(name,b);saved.push(`${name} (${hqMB(b.size)})`)}
  else for(let i=0;i<sides.length;i++){const sd=sides[i],name=hqName([sd],fmt,dpi,mirror),lab=`Drawing the ${sd}…`;hqBar(i/sides.length,lab);
   const o={dpi,mirror,signal:ctl.signal,onProgress:p=>hqBar((i+p)/sides.length,lab)},b=fmt==='png'?await hqPrintPNG(sd,o):await hqPrintTIF(sd,o);
   if(ctl.signal.aborted)throw hqStop();await saveBlob(name,b);saved.push(`${name} (${hqMB(b.size)})`)}
  msg.textContent=`Done in ${Math.max(1,Math.round((performance.now()-t0)/1000))} s: ${saved.join(', ')}.`}
 catch(e){if(e&&e.hq)msg.textContent=(saved.length?`Saved ${saved.join(', ')}. `:'')+e.hqMsg;else{console.error('hq save',e);msg.textContent='The print file could not be made. This device may not have enough memory: choose a lower quality (DPI) and try again.'}}
 finally{HQ.ctl=null;hqUI(false);if($('hqDlg').hidden===false)$('hqGo').focus()}}
/* keys stay in the open dialog: Escape closes (or stops a running save), Tab goes round */
function hqTrap(d,close){d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();return}if(e.key!=='Tab')return;
  const fs=[...d.querySelectorAll('button,select,input,[tabindex="0"]')].filter(el=>!el.disabled&&!el.hidden&&el.offsetParent!==null&&!(el.type==='radio'&&!el.checked));if(!fs.length)return;
  const a=fs[0],z=fs[fs.length-1],ae=document.activeElement;if(!d.contains(ae)){e.preventDefault();a.focus()}else if(e.shiftKey&&ae===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&ae===z){e.preventDefault();a.focus()}});
 document.addEventListener('keydown',e=>{if(d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='Tab'){e.preventDefault();const f=d.querySelector('button:not([hidden]):not(:disabled),select:not(:disabled)');if(f)f.focus()}},true);
 d.addEventListener('click',e=>{if(e.target===d)close()})}
function hqInitUI(){
 const back=document.querySelector('#expMenu [data-exp="back"]');if(back&&!$('hqExpBtn')){const b=hqEl('button',null,'Big print file at real size (PDF, PNG, TIFF)');b.type='button';b.id='hqExpBtn';b.setAttribute('aria-haspopup','dialog');back.after(b);
  b.addEventListener('click',async()=>{$('expMenu').open=false;if(!HQ.busy&&!(await fontsGate(S.layers)))return;hqDlgOpen($('expMenu').querySelector('summary'))})}
 for(const id of['hqSide','hqFmt','hqDpi'])$(id).addEventListener('change',hqDlgSync);
 for(const id of['hqCrop','hqPlace'])$(id).addEventListener('change',()=>{HQ.pref[id==='hqCrop'?'crop':'place']=$(id).checked;hqKeep()});
 $('hqMir').addEventListener('change',()=>{try{pmSetMirror($('hqMir').checked)}catch(e){PMV.mirror=$('hqMir').checked}});
 $('hqGo').addEventListener('click',hqSave);$('hqStop').addEventListener('click',hqCancel);$('hqClose').addEventListener('click',hqDlgClose);hqTrap($('hqDlg'),hqDlgClose);
 $('hqRsX').addEventListener('click',hqRsClose);hqTrap($('hqRsDlg'),hqRsClose);
 for(const r of document.querySelectorAll('input[name="hqRsZ"]'))r.addEventListener('change',()=>{if(HQ.rs&&r.checked){HQ.rs.z=r.value==='2'?2:1;hqRsDraw()}});
 $('hqRsCal').addEventListener('click',()=>{const b=$('hqRsCalBox');b.hidden=!b.hidden;$('hqRsCal').setAttribute('aria-expanded',!b.hidden);if(!b.hidden)$('hqRsK').focus()});
 $('hqRsK').addEventListener('input',()=>{const v=clamp(+$('hqRsK').value||37.8,15,150);HQ.pref.ppcm=v;hqRuler()});
 $('hqRsK').addEventListener('change',()=>{hqKeep();hqRsDraw()});
 $('hqRsCalReset').addEventListener('click',()=>{HQ.pref.ppcm=0;hqKeep();$('hqRsK').value=hqPPcm().toFixed(1);hqRuler();hqRsDraw()});
 /* the card follows the picture while it changes (size slider, background, colours, border) */
 document.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('[data-p],#imgProps'))hqCardSoon()});
 hqCardBuild()}

/* ----- project files and undo: the layer field hqM is checked like any other untrusted value ----- */
function hqMClean(m,L){if(!L||L.kind!=='image'||!m||typeof m!=='object'||Array.isArray(m))return null;const I=v=>Number.isInteger(v)&&v>0&&v<=1e6?v:0,w=I(m.w),h=I(m.h);if(!w||!h)return null;
 const o={n:typeof m.n==='string'?m.n.replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g,'').slice(0,120):'',w,h,sz:Number.isFinite(m.sz)&&m.sz>=0&&m.sz<=2e9?Math.round(m.sz):0};
 const ow=I(m.ow),oh=I(m.oh);if(ow&&oh){o.ow=ow;o.oh=oh}return o}
function hqRestore(o){for(const L of S.layers){if(!L||typeof L!=='object'||!Object.prototype.hasOwnProperty.call(L,'hqM'))continue;let m=null;try{m=hqMClean(L.hqM,L)}catch(e){}if(m)L.hqM=m;else delete L.hqM}
 if(HQ.rs&&!S.layers.some(l=>l&&l.id===HQ.rs.id))hqRsClose();hqCardSoon()}

/* ----- the existing app uses the real pictures from here on ----- */
HQ.pf0=printFile;printFile=hqPrintFile;
addImageFile=hqAddImageFile;
/* sharpness sums with the real pixels of the picture (no 3200 px limit); drawings (SVG, stickers) have no pixels: 0 here, "vector" in the notes */
function hqRawDpi(L,s){const o=hqOrig(L);if(!o||!o.w||o.vector||!s)return 0;const inch=pmNoPad(()=>dims(L)).w/s/2.54;return inch>0?o.w/inch:0}
pckDpi=function(L,s){return hqRawDpi(L,s)};
dpiNote=function(L,s){const o=hqOrig(L);if(!o||(!o.w&&!o.vector))return'';if(o.vector)return' · a drawing: sharp at any size';const d=Math.round(hqRawDpi(L,s));if(!(d>0))return'';
 return` · sharpness ${d} DPI `+(d>=300?'(sharp)':d>=200?'(good)':d>=150?'(OK for most prints)':'(low: it may look blurry; use a bigger picture or make it smaller)')};
{const p0=printCheck;printCheck=function(sides){const out=p0(sides);
 try{let sd=(Array.isArray(sides)?sides:[sides]).filter(v=>v==='front'||v==='back');if(!sd.length)sd=['front','back'];
  for(const it of out){const L=it.layerId?pckLayer(it.layerId):null;if(!L||L.kind!=='image'||!/DPI/.test(String(it.text)))continue;const Q=hqQuality(L);
   if(it.level!=='ok'&&Q.cm&&Q.maxCm.ok[0]>0)it.text+=` It prints well up to ${hqCmT(Q.maxCm.ok)} and sharp up to ${hqCmT(Q.maxCm.sharp)}.`;
   else if(it.level==='ok'&&Q.factor>1&&Q.dpi<150){it.level='warn';it.text+=` But it looks enlarged from a smaller picture (detail of about ${Math.round(Q.dpi)} DPI), so it may print soft. Use the original picture.`}}
  for(const L of S.layers)if(L&&L.visible&&L.kind==='image'&&sd.includes(L.side)&&hqIsVec(L.asset))out.push({side:L.side,layerId:L.id,level:'ok',text:`${pckCap(pckName(L))} is a drawing (vector): it prints sharp at any size.`,fix:null});
  out.sort((a,b)=>(PCK_RANK[a.level]??2)-(PCK_RANK[b.level]??2))}catch(e){console.warn('hq check',e)}
 return out}}
{const t0=pmTechQ;pmTechQ=function(L,dpi,s){try{if(L&&L.kind==='image'&&s>0){const o=hqOrig(L);if(o&&(o.w||o.vector)){const d=o.vector?'vector':Math.round(hqRawDpi(L,s))+' DPI';return d+' · '+t0(L,'',s)}}}catch(e){}return t0(L,dpi,s)}}
{const s0=syncTools;syncTools=function(){s0();hqCardSoon()}}
/* layer list: big pictures get a small thumbnail (a 40 MB data URL per row is slow) */
function hqThumb(id){const u=assets[id];if(typeof u!=='string'||u.length<1.5e6)return u;let t=HQ.th.get(id);if(t&&t.len===u.length)return t.url;const im=imgOf(id);if(!im)return null;
 const k=Math.min(1,120/Math.max(im.naturalWidth,im.naturalHeight)),c=cv(Math.max(1,im.naturalWidth*k),Math.max(1,im.naturalHeight*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 t={len:u.length,url:c.toDataURL('image/png')};c.width=c.height=0;HQ.th.set(id,t);if(HQ.th.size>40)HQ.th.delete(HQ.th.keys().next().value);return t.url}
{const s0=syncLayers;syncLayers=function(){s0();try{const rows=[...$('layerList').querySelectorAll('.lay')],ls=S.layers.filter(l=>l.side===side).reverse();if(rows.length!==ls.length)return;
  ls.forEach((L,i)=>{if(L.kind!=='image')return;const u=assets[L.asset];if(typeof u!=='string'||u.length<1.5e6)return;const im=rows[i].querySelector('.th img');if(!im)return;const t=hqThumb(L.asset);if(t&&t!==u)im.src=t;else if(!t)im.removeAttribute('src')})}catch(e){console.warn(e)}}}
/* ----- project files with big pictures -----
   The app's own "Save project" builds the whole file as one string. That is fine for most projects and stays as it is. For very big
   projects (or when it fails) the same file is put together piece by piece here, one picture at a time, so nothing has to fit in one
   string: {app,v,state,assets,fonts,kinds} with every stored picture the state mentions. */
function hqProjSize(){let n=0;const st=snap();for(const id in assets){const u=assets[id];if(typeof u==='string'&&st.includes('"'+id+'"'))n+=u.length}return n}
function hqProjBlob(){const st=snap(),parts=['{"app":"tee-studio-3d","v":1,"state":',st,',"assets":{'];let n=0;
 for(const id in assets){const u=assets[id];if(typeof u!=='string'||!st.includes('"'+id+'"'))continue;parts.push((n++?',':'')+JSON.stringify(id)+':');
  if(/^[\w:;,+\/=.\- %]*$/.test(u))parts.push('"',u,'"');else parts.push(JSON.stringify(u))}
 parts.push('},"fonts":',JSON.stringify(customFonts.filter(f=>S.layers.some(l=>l.font===f.name))),',"kinds":',JSON.stringify(kinds.filter(k=>'k:'+k.id===S.type)),'}');
 return new Blob(parts,{type:'application/json'})}
{const h0=$('saveProj').onclick;if(typeof h0==='function')$('saveProj').onclick=function(e){let n=0;
  try{n=hqProjSize();if(n<=(hqSmall()?4e7:15e7))return h0.call(this,e)}catch(err){console.warn('save project',err)}
  try{commit();const b=hqProjBlob();if(n>3e8)hqToast(`This project is very big (${hqMB(b.size)}) because of its pictures. Saving it can take a moment.`);return saveBlob('my-design.json',b)}
  catch(err){console.error('save project',err);hqToast(`This project is too big to save on this device (its pictures are about ${hqMB(n*.75)}). Remove pictures you do not use, or save the print files now.`,9000)}}}
/* opening: a file too big for the browser gets a clear message (instead of "not a Khalass project") */
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='openFile'||!t.files||!t.files[0])return;const f=t.files[0],max=hqSmall()?2e8:5e8;
 if(f.size>max){e.stopImmediatePropagation();t.value='';hqToast(`This project file is too big to open on this device (${hqMB(f.size)}; up to about ${hqMB(max)} works here). Open it on a computer.`,9000)}},true);

/* ----- History and big pictures -----
   The History module keeps its versions in localStorage, where a picture over 600 000 characters does not fit. Original pictures are
   much bigger, so the ones History cannot keep go into IndexedDB here: database 'khalass-hq', store 'pics' (picture id -> its data
   URL) and 'meta' (picture id -> {n characters, t time}). Pictures no version uses any more are removed. All of it is best effort:
   without IndexedDB (some private windows, the claude.ai frame) History works as before and says which pictures were not kept. */
const HQH={p:null,ok:false,have:new Set(),said:false,gcT:0};
function hqDb(){if(!HQH.p)HQH.p=new Promise(res=>{try{const r=indexedDB.open('khalass-hq',1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('pics'))d.createObjectStore('pics');if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta')};
   r.onsuccess=()=>{HQH.ok=true;r.result.onversionchange=()=>{try{r.result.close()}catch(e){}HQH.ok=false;HQH.p=null};res(r.result)};r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}});return HQH.p}
function hqDbTx(mode,fn){return hqDb().then(db=>db?new Promise((res,rej)=>{let out;try{const tx=db.transaction(['pics','meta'],mode);out=fn(tx.objectStore('pics'),tx.objectStore('meta'));tx.oncomplete=()=>res(out&&out.result!==undefined&&'readyState' in out?out.result:out);tx.onabort=tx.onerror=()=>rej(tx.error||new Error('db'))}catch(e){rej(e)}}):null)}
function hqDbMeta(){return hqDbTx('readonly',(p,m)=>{const o={ids:[],n:0},rq=m.openCursor();rq.onsuccess=()=>{const c=rq.result;if(!c)return;o.ids.push(String(c.key));o.n+=c.value&&Number.isFinite(c.value.n)?c.value.n:0;c.continue()};return o})}
/* every picture the kept versions (and the design now) still use */
function hqHistRefs(){const ids=new Set(hvRefs(S));for(const e of hvIdx().v){const r=hvRec(e.id);if(!r)continue;try{for(const a of hvRefs(JSON.parse(r.state)))ids.add(a)}catch(_){}}return ids}
function hqHistGC(){clearTimeout(HQH.gcT);HQH.gcT=setTimeout(async()=>{try{const mt=await hqDbMeta();if(!mt)return;const keep=hqHistRefs(),gone=mt.ids.filter(id=>!keep.has(id));
  if(gone.length)await hqDbTx('readwrite',(p,m)=>{for(const id of gone){p.delete(id);m.delete(id);HQH.have.delete(id)}})}catch(e){}},4000)}
function hqHistFull(){if(HQH.said)return;HQH.said=true;hvSay('This browser has no room left for big pictures, so History cannot keep all of them. Use "Save project" to keep your work.')}
/* after History saved a version: the pictures it left out go into IndexedDB; r.x (pictures not kept) is lowered for the ones that will be kept */
function hqHistKeep(r){if(!HQH.ok||!r||r.r!=='ok'||!r.x)return;const idx=hvIdx(),e=idx.v[idx.v.length-1];if(!e)return;const inLS=new Set(e.a),todo=[];
 for(const id of hvRefs(S)){const u=assets[id];if(inLS.has(id)||typeof u!=='string'||!u.startsWith('data:image/')||u.length<=HV.big)continue;todo.push([id,u])}
 if(!todo.length)return;r.x=Math.max(0,r.x-todo.length);const vid=e.id,max=hqSmall()?15e7:6e8;
 (async()=>{let kept=0,full=false;try{const mt=await hqDbMeta();let n=mt?mt.n:0;for(const id of mt?mt.ids:[])HQH.have.add(id);
   for(const[id,u]of todo){if(HQH.have.has(id)){kept++;continue}if(n+u.length>max){full=true;continue}
    try{await hqDbTx('readwrite',(p,m)=>{p.put(u,id);m.put({n:u.length,t:Date.now()},id)});HQH.have.add(id);n+=u.length;kept++}catch(err){full=true}}}catch(err){}
  try{const ix=hvIdx(),en=ix.v.find(o=>o.id===vid);if(en&&kept){en.x=Math.max(0,en.x-kept);hvSetIdx(ix);if(!$('hvDlg').hidden&&!hvView)hvList()}}catch(err){}
  if(full||kept<todo.length)hqHistFull();hqHistGC()})()}
{const h0=hvSave;hvSave=function(manual){const r=h0(manual);try{hqHistKeep(r)}catch(e){console.warn('hq history',e)}return r}}
/* before History brings a version back: its big pictures come out of IndexedDB */
{const h0=hvRestore;hvRestore=async function(id){try{const rec=hvRec(id),st=rec?JSON.parse(rec.state):null,want=st?hvRefs(st).filter(a=>!assets[a]&&localStorage.getItem(hvAK(a))===null):[];
   if(want.length&&await hqDb())for(const a of want){const u=await hqDbTx('readonly',p=>p.get(a));if(typeof u==='string'&&u.startsWith('data:image/')&&!assets[a]){assets[a]=u;delete imgs[a];loadAsset(a)}}}catch(e){console.warn('hq history',e)}
  return h0(id)}}
try{hqDb().then(db=>{if(db)hqHistGC()})}catch(e){}

/* ----- drawings made in the Ideas tab stay drawings: the same square picture as before, kept as an SVG (sharp at any size) instead of a 1200 px PNG ----- */
{const r0=rasterSVG;rasterSVG=function(src,size){if(size===1200)try{const doc=new DOMParser().parseFromString(String(src),'image/svg+xml'),svg=doc.documentElement;
   if(svg&&svg.nodeName.toLowerCase()==='svg'&&!doc.getElementsByTagName('parsererror').length){svg.setAttribute('width',1600);svg.setAttribute('height',1600);const url=hqSvgB64(svg);return hqImg(url).then(i=>i?url:r0(src,size))}}catch(e){}
  return r0(src,size)}}
/* the contracts, also reachable from the page (async functions in a block are not global by themselves) */
try{Object.assign(window,{hqOrig,hqQuality,hqPrintPDF,hqPrintPNG,hqPrintTIF})}catch(e){}
hqInitUI();
