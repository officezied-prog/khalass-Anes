/* ---------- stickers: "Stickers and shapes" window, badge kits and sticker colours ---------- */
/* A sticker is a picture layer whose picture is an SVG made from the library (stkLib) with up to 3 colours.
   L.stk={id,cols:[main,accent,outline]} remembers the design, so its colours can change later (the SVG is made again).
   Project files are untrusted: stkClean() (called by restore) keeps L.stk only when the id is in the library and the colours
   are #rrggbb; anything else turns the layer into a plain picture. Colours are checked again (stkCols) before they go into an SVG.
   The SVG is 3200 px on its longest side for the print file (3200 px copy). On screen a 512 px copy is enough (the design canvas is
   1024 wide and the editor shows it at 1 px per unit); that small copy also lets a sticker be made as small as about 1.5 cm,
   because the app's smallest size is 3% of the screen copy. Sticker SVGs start with a fixed header (STK_HEAD), so imgToCanvas knows them. */
function stkHex(c){return typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c.toLowerCase():null}
function stkCols(d,cols){const c=Array.isArray(cols)?cols:[];return[0,1,2].map(i=>stkHex(c[i])||d.d[i])}
const STK_HEAD=(h=>{while(h.length%3)h+=' ';return h})('<svg xmlns="http://www.w3.org/2000/svg" data-k="stk"'),STK_PFX='data:image/svg+xml;base64,'+btoa(STK_HEAD),STK_SCR=512;
function stkSVG(d,cols,long){const p=.06*Math.max(d.w,d.h),vw=d.w+2*p,vh=d.h+2*p,k=long/Math.max(vw,vh);
 return`${STK_HEAD} width="${Math.round(vw*k)}" height="${Math.round(vh*k)}" viewBox="${-p} ${-p} ${vw} ${vh}">${d.f(stkCols(d,cols))}</svg>`}
function stkScr(nw,nh){return Math.min(1,STK_SCR/Math.max(nw,nh,1))}
/* STK_RC: a screen copy made ahead of time while recolouring, handed over once, so the frame that shows the new colour does not also draw the SVG */
const STK_RC=new WeakMap();let stkRaster=null;
{const i0=imgToCanvas;stkRaster=img=>i0(img,STK_SCR);
 imgToCanvas=function(img,max){if(max===1600&&img&&typeof img.src==='string'&&img.src.startsWith(STK_PFX)){const c=STK_RC.get(img);if(c){STK_RC.delete(img);return c}max=STK_SCR}return i0(img,max)}}
function stkURL(d,cols,long){return'data:image/svg+xml;base64,'+btoa(stkSVG(d,cols,long))}
function stkNorm(L){const s=L&&L.kind==='image'?L.stk:null;if(!s||typeof s!=='object'||Array.isArray(s))return null;
 const id=typeof s.id==='string'&&s.id.length<=40?s.id:'',d=id?stkLib().by.get(id):null;if(!d)return null;
 return{id,cols:stkCols(d,Array.isArray(s.cols)?s.cols.slice(0,3):[])}}
/* restore(): every way a design comes back (undo, redo, history, opening a project file) goes through here */
function stkClean(){for(const L of S.layers){if(!L||typeof L!=='object')continue;
  if(Object.prototype.hasOwnProperty.call(L,'kit')&&!stkKitOk(L.kit))delete L.kit;
  if(!Object.prototype.hasOwnProperty.call(L,'stk'))continue;let v=null;try{v=stkNorm(L)}catch(e){}if(v)L.stk=v;else delete L.stk}
 stkKitRec()}
function stkMix(a,b,t){const A=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),B=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function stkLum(c){return(.299*parseInt(c.slice(1,3),16)+.587*parseInt(c.slice(3,5),16)+.114*parseInt(c.slice(5,7),16))/255}
/* contrast ratio of two colours (1 to 21) */
function stkCR(a,b){const l=c=>{const v=[1,3,5].map(i=>{const x=parseInt(c.slice(i,i+2),16)/255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]},A=l(a),B=l(b);return(Math.max(A,B)+.05)/(Math.min(A,B)+.05)}
/* dark clothes on the side in view (the same test the print check uses for print-and-cut film) */
function stkDark(){try{const p=stkGar();if(p)return lum01(p)<.35}catch(e){}try{return(typeof pckGarLum==='function'?pckGarLum(side):lum01(stkHex(S.color)||'#19191b'))<.35}catch(e){return stkLum(stkHex(S.color)||'#19191b')<.35}}
/* a design's own colours; on dark clothes a black outline would vanish, so it turns white when white also stands out on the main colour.
   A few designs keep it dark: there the outline colour also draws details on a light part (clock hands, a bear's eyes, ball seams). */
const STK_OWNK=new Set(['stopwatch','geo-star10','bear','basketball']);
function stkOwn(d){const c=[...d.d];if(d.u.includes('o')&&!STK_OWNK.has(d.id)&&stkLum(c[2])<.3&&stkDark()&&stkCR('#ffffff',c[0])>=2.2)c[2]='#ffffff';return c}
function stkComp(c){const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;if(d<.08)return'#e63946';
 let h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+180)%360;const s=.7,l=.55,C=(1-Math.abs(2*l-1))*s,X=C*(1-Math.abs(h/60%2-1)),o=l-C/2,q=h<60?[C,X,0]:h<120?[X,C,0]:h<180?[0,C,X]:h<240?[0,X,C]:h<300?[X,0,C]:[C,0,X];
 return'#'+q.map(v=>Math.round((v+o)*255).toString(16).padStart(2,'0')).join('')}
/* colour sets: [main, accent, outline]; 'own' = each design's own colours */
const STK_PALS=[['own','Own colours'],['street','Street'],['neon','Neon'],['pastel','Pastel'],['mono','Mono'],['earth','Earth'],['match','Match the clothes']];
function stkPal(k){const g=stkGar()||stkHex(S.color)||'#19191b',dark=stkLum(g)<.5;
 if(k==='street')return['#ff3b30','#ffd60a','#111111'];if(k==='neon')return['#39ff14','#ff2bd6','#111111'];if(k==='pastel')return['#ffb3c6','#bde0fe','#4a4a57'];
 if(k==='mono')return dark?['#ffffff','#9a9a9a','#111111']:['#1b1b1b','#8a8a8a','#ffffff'];if(k==='earth')return['#c96f3b','#7a8f47','#3b2a1e'];
 if(k==='match')return[dark?stkMix(g,'#ffffff',.72):stkMix(g,'#000000',.62),stkComp(g),stkMix(g,'#000000',dark?.55:.8)];return null}
const STK_SW=[['#ffffff','White'],['#111111','Black'],['#e63946','Red'],['#ff7b00','Orange'],['#ffd23f','Yellow'],['#8ac926','Lime'],['#06d6a0','Mint'],['#118ab2','Teal'],['#3a86ff','Blue'],['#8338ec','Purple'],['#ff006e','Pink'],['#ffafcc','Light pink'],['#8d6e63','Brown'],['#9a9a9a','Grey'],['#0b1f3a','Navy'],['#c9a227','Gold']];
const STK_FIN=[['print','Printed directly','Printed straight onto the fabric, like the rest of the design.'],['cut','Sticker cut','A cut sticker pressed on, with a thin white border around the shape.'],['patch','Embroidered patch','A sewn patch with a stitched edge.'],['gem','Rhinestones','Made from small hot-fix rhinestones.'],['glit','Glitter vinyl','Cut from glitter vinyl and pressed on with heat.']];
function stkFin(f,d,cols){if(f==='cut')return{pm:'pnc',pmFx:stkDark()?'opaque':'matte',edge:'cut',edgeC:'#ffffff',edgeW:3};
 if(f==='patch')return{pm:'pat',pmFx:'emb',edge:'stitch',edgeC:d.u.includes('o')&&stkHex(cols[2])||'#1a1a1a',edgeW:3};
 if(f==='gem')return{pm:'gem',pmFx:'crystal'};if(f==='glit')return{pm:'htv',pmFx:'glitter'};return{}}
/* badge kits: a frame sticker plus 1-3 text layers in the app's fonts. Sizes and places are in the frame's own units
   (its viewBox). m:'top'|'bottom' puts the words round a ring of radius r (the 'circle' text shape); fit: widest allowed. */
const STK_KITS=[
 {id:'seal',n:'Round seal',f:'badge-round',z:.44,t:[{s:'LIMITED EDITION',font:'Bebas Neue',px:24,c:2,m:'top',r:75,sp:6},{s:'EST. 2026',font:'Bebas Neue',px:24,c:2,m:'bottom',r:76,sp:10},{s:'ORIGINAL',font:'Anton',px:30,c:0,y:100,fit:96}]},
 {id:'tokyo',n:'Tokyo seal',f:'badge-scallop',z:.42,t:[{s:'TOKYO',font:'Bebas Neue',px:24,c:0,y:66,sp:30},{s:'東京',font:'Dela Gothic One',px:44,c:0,y:104,fit:100},{s:'EST. 2026',font:'Bebas Neue',px:19,c:0,y:140,sp:12}]},
 {id:'varsity',n:'Varsity',f:'varsity',z:.5,t:[{s:'TOKYO',font:'Graduate',px:44,c:2,y:74,fit:146},{s:'EST. 2026',font:'Graduate',px:19,c:1,y:118,fit:120}]},
 {id:'ribbon',n:'Ribbon',f:'banner',z:.62,t:[{s:'LIMITED',font:'Bungee',px:30,c:'#ffffff',y:50,arc:18,fit:170}]},
 {id:'crest',n:'Crest',f:'shield',z:.38,t:[{s:'خلاص',font:'Reem Kufi',px:52,c:1,y:98,fit:124},{s:'EST. 2026',font:'Bebas Neue',px:22,c:1,y:148,sp:10}]},
 {id:'hanko',n:'Seal stamp',f:'hanko',z:.34,t:[{s:'東京',font:'Dela Gothic One',px:52,c:0,y:100,vertical:true}]},
 {id:'ticket',n:'Ticket',f:'ticket',z:.55,t:[{s:'ADMIT ONE',font:'Bebas Neue',px:36,c:1,x:113,y:56,fit:136,sp:6},{s:'NO. 0001',font:'Bebas Neue',px:18,c:1,x:113,y:86,sp:14}]},
 {id:'tag',n:'Label tag',f:'tag',z:.55,t:[{s:'LIMITED',font:'Anton',px:40,c:1,x:156,y:70,fit:128}]},
 {id:'seoul',n:'Seoul patch',f:'oval-patch',z:.5,t:[{s:'서울',font:'Black Han Sans',px:56,c:1,y:78,fit:140},{s:'SEOUL',font:'Bebas Neue',px:22,c:1,y:124,sp:24}]},
 {id:'tehran',n:'Tehran seal',f:'badge-scallop',z:.42,t:[{s:'تهران',font:'Lalezar',px:44,c:0,y:94,fit:104},{s:'2026',font:'Bebas Neue',px:20,c:0,y:134,sp:14}]},
 {id:'mumbai',n:'Mumbai label',f:'label-rect',z:.6,t:[{s:'मुंबई',font:'Yatra One',px:34,c:1,y:56,fit:200}]},
 {id:'shanghai',n:'Shanghai stamp',f:'stamp',z:.32,t:[{s:'上海',font:'ZCOOL QingKe HuangYou',px:54,c:'#ffffff',x:85,y:110,vertical:true}]}];
const STK_A=new Map(),STK_HAY=new Map(),STK_KR=new Map(),STK_TMP=new Set();
let stkS={cat:'all',pal:'own',ov:[null,null,null],slot:0,fin:'print',ver:0},stkUI=false,stkIO=null,stkRet=null,stkBusy=false,stkPT=0,stkQ=null,stkQRun=false,stkKB=false;
function stkAsset(url){const id=STK_A.get(url);if(id&&assets[id]===url)return id;const n=addAsset(url);STK_A.set(url,n);return n}
/* a colour made while recolouring that nothing uses any more (no layer, no undo step) is let go, so dragging a colour picker does not pile up pictures */
function stkDrop(id){if(!STK_TMP.has(id)||S.layers.some(L=>L&&L.asset===id))return;const q='"'+id+'"';if(hist.some(h=>typeof h==='string'&&h.includes(q)))return;
 STK_TMP.delete(id);const u=assets[id];if(u&&STK_A.get(u)===id)STK_A.delete(u);delete assets[id];delete imgs[id]}
function stkUse(d){const b=stkS.pal==='own'?stkOwn(d):stkPal(stkS.pal);return[0,1,2].map(i=>stkS.ov[i]||b[i])}
function stkKitCols(d,k){return k.t.map(t=>typeof t.c==='number'?stkUse(d)[t.c]:stkHex(t.c)||'#ffffff')}
/* search: lower case, Arabic and Persian letters folded (أ إ آ → ا, ة → ه, ى ی → ي, ک → ك, no short vowels), every word must match.
   A word also matches without "ال" in front, without a plural s / es, and through a few Persian words and Arabic plurals (STK_SYN). */
function stkFold(s){return String(s).toLowerCase().normalize('NFKC').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/[ىی]/g,'ي').replace(/ک/g,'ك')}
const STK_SYN='دل=heart|ستاره=star|ستارگان=star|گل=flower|گلها=flower|شکوفه=sakura|برگ=leaf|خورشید=sun|ماه=moon|ابر=cloud|آتش=fire|شعله=flame|تاج=crown|بال=wing|جمجمه=skull|چشم=eye|موج=wave|کوه=mountain|پروانه=butterfly|گربه=cat|خرس=bear|سیاره=planet|موشک=rocket|فضا=space|زنجیر=chain|دایره=circle|مربع=square|مثلث=triangle|فلش=arrow|صاعقه=lightning|توپ=ball|نخل=palm|لبخند=smile|رنگین=rainbow|حباب=bubble|قاب=frame|روبان=ribbon|سپر=shield|نشان=badge|خال=dot|نقطه=dot|مروارید=pearl|پاپیون=bow|دکمه=button|تور=lace|پولک=sequin|نوار=tape|بته=boteh|جقه=paisley|نقش=pattern|طرح=pattern|برچسب=sticker|تزئین=decoration|ورزش=sport|طبیعت=nature|بامزه=cute|خیابانی=street|قلوب=heart|نجوم=star|نجمات=star|زهور=flower|ازهار=flower|ورود=rose|اوراق=leaf|فراشات=butterfly|غيوم=cloud|امواج=wave|جبال=mountain|عيون=eye|اجنحه=wing|سلاسل=chain|نقاط=dot|خطوط=stripe|اشكال=shape|دوائر=circle|مربعات=square|قطط=cat|دببه=bear|كواكب=planet|صواريخ=rocket|ملصقات=sticker|ستيكرات=sticker|شارات=badge|زخارف=ornament';
let stkSynM=null;
function stkAlts(w){if(!stkSynM){stkSynM=new Map();for(const p of STK_SYN.split('|')){const i=p.indexOf('=');stkSynM.set(stkFold(p.slice(0,i)),p.slice(i+1).split(' '))}}
 const a=[w];if(/^ال./.test(w)&&w.length>3)a.push(w.slice(2));if(/^[a-z]{4,}$/.test(w)){if(/(ch|sh|x|ss)es$/.test(w))a.push(w.slice(0,-2));if(w.endsWith('s'))a.push(w.slice(0,-1))}
 for(const x of[...a]){const s=stkSynM.get(x);if(s)a.push(...s)}return a}
function stkHay(x,kit){let h=STK_HAY.get(x);if(h)return h;const cat=stkLib().cats.find(c=>c[0]===x.c);
 h=stkFold((kit?['kit badge kits text words شارة نص كلمات',x.n,...x.t.map(t=>t.s)]:[x.id,x.n,x.t,x.a,cat?cat[1]+' '+cat[2]:'']).join(' ')+' sticker stickers shape ستيكر استيكر ملصق');STK_HAY.set(x,h);return h}
/* where a new sticker goes: a sensible size inside the print area of the side in view. It takes the first of a few spots, each a step
   lower and to the right, that has no other part's middle near it, so a new sticker does not land exactly on the last one. */
function stkPlace(nw,nh,z,sd=side){const pa=paNow(sd)||{x:W*.3,y:H*.2,w:W*.4,h:H*.5},k=stkScr(nw,nh),cw=nw*k,ch=nh*k;
 let tw=Math.min(pa.w*.96,pa.w*z),th=tw*ch/cw;if(th>pa.h*.6){th=pa.h*.6;tw=th*cw/ch}
 const st=Math.min(pa.w,pa.h)*.05,at=i=>{const s=i*st,x=Math.min(pa.x+pa.w-tw/2,pa.x+pa.w/2+s);let y=pa.y+Math.max(th/2+pa.h*.05,pa.h*.3)+s;if(y+th/2>pa.y+pa.h)y=Math.max(pa.y+th/2,pa.y+pa.h-th/2);return[x,y]};
 let x,y;for(let i=0;i<8;i++){[x,y]=at(i);if(!S.layers.some(L=>L&&L.visible!==false&&L.side===sd&&Math.abs(L.x-x)<st*.6&&Math.abs(L.y-y)<st*.6))break}
 return{x,y,scale:tw/cw,cw:tw,ch:th}}
/* the 'circle' text shape (tfxRing) bends the text picture round a ring; this finds the amount for a ring of radius R
   and where the ring's middle ends up, so the words sit on the badge's ring */
function stkRing(L,R,top){let c=renderText({...L,fx:'none',arc:0},1),a=c.width/(2*Math.PI*R);
 if(a>.44){L.size*=.44/a;c=renderText({...L,fx:'none',arc:0},1);a=c.width/(2*Math.PI*R)}
 const w=c.width,h=c.height,amt=Math.max(1,Math.min(100,Math.round(a*100))),sg=top?1:-1;L.fx='circle';L.fxAmt=sg*amt;
 let th=amt/100*2*Math.PI,r=w/th;if(r<h*.75){r=h*.75;th=w/r}const rI=r-h/2,rO=r+h/2;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(let i=0;i<=360;i++){const p=(i/360-.5)*th,sx=Math.sin(p),sy=-sg*Math.cos(p);for(const q of[rI,rO]){const X=q*sx,Y=q*sy;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}}
 return{dx:4-x0-Math.min(Math.ceil(x1-x0)+8,8000)/2,dy:4-y0-Math.min(Math.ceil(y1-y0)+8,8000)/2}}
function stkKitMake(k,d,u){const tc=stkKitCols(d,k);return k.t.map((t,i)=>({...TEXT0,text:t.s,font:t.font,size:t.px*u,color:tc[i],spacing:t.sp||0,vertical:!!t.vertical,arc:t.arc||0,scale:1}))}
/* frame unit (fx,fy) is at (ox+(fx+p)*u, oy+(fy+p)*u): p is the SVG's padding */
function stkKitPlace(T,k,d,u,ox,oy){const p=.06*Math.max(d.w,d.h),at=(fx,fy)=>[ox+(fx+p)*u,oy+(fy+p)*u];
 k.t.forEach((t,i)=>{const L=T[i];
  if(t.fit&&!t.m){const c=renderText({...L,fx:'none',arc:0},1),inner=Math.max(1,(L.vertical?c.height:c.width)-L.size*.5);if(inner>t.fit*u)L.size*=t.fit*u/inner}
  if(t.m){const[cx,cy]=at(d.w/2,d.h/2),o=stkRing(L,t.r*u,t.m==='top');L.x=cx-o.dx;L.y=cy-o.dy}
  else{const[x,y]=at(t.x??d.w/2,t.y??d.h/2);L.x=x;L.y=y}
  /* the Text panel's Size is a whole number from 12: keep it there and put the rest into the layer's scale (the letters stay the same) */
  const px=L.size*(L.scale||1);L.size=Math.max(12,Math.round(px));L.scale=px/L.size})
 return T}

/* ----- the window ----- */
function stkMk(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function stkBtn(txt,data){const b=stkMk('button',null,txt);b.type='button';for(const k in data||{})b.dataset[k]=data[k];return b}
function stkBuild(){stkUI=true;const lib=stkLib();
 $('stkCats').append(stkBtn('All',{c:'all'}),...lib.cats.map(c=>stkBtn(c[1],{c:c[0]})),stkBtn('Badge kits',{c:'kits'}));
 $('stkPals').append(...STK_PALS.map(p=>stkBtn(p[1],{p:p[0]})));
 ['Main','Accent','Outline'].forEach((n,i)=>{const b=stkBtn('',{s:i});b.append(stkMk('span','stkdot'),stkMk('span',null,n));$('stkSlots').append(b)});
 for(const[c,n]of STK_SW){const b=stkBtn('',{w:c});b.style.background=c;b.title=n;b.setAttribute('aria-label',n);$('stkSw').insertBefore(b,$('stkPick'))}
 $('stkFin').append(...STK_FIN.map(f=>stkBtn(f[1],{f:f[0]})));
 stkSyncUI()}
function stkSyncUI(){const pl=stkS.pal==='own'?null:stkPal(stkS.pal);
 for(const b of $('stkCats').children)b.setAttribute('aria-pressed',b.dataset.c===stkS.cat);
 for(const b of $('stkPals').children)b.setAttribute('aria-pressed',b.dataset.p===stkS.pal&&!stkS.ov.some(Boolean));
 [...$('stkSlots').children].forEach((b,i)=>{b.setAttribute('aria-pressed',i===stkS.slot);const c=stkS.ov[i]||pl&&pl[i],dot=b.firstChild;dot.style.background=c||'';dot.classList.toggle('own',!c)});
 const cur=stkS.ov[stkS.slot]||pl&&pl[stkS.slot];for(const b of $('stkSw').querySelectorAll('button[data-w]'))b.setAttribute('aria-pressed',b.dataset.w===cur);if(cur)$('stkPick').value=cur;
 $('stkClr').hidden=!stkS.ov.some(Boolean);
 for(const b of $('stkFin').children)b.setAttribute('aria-pressed',b.dataset.f===stkS.fin);const fn=STK_FIN.find(f=>f[0]===stkS.fin)||STK_FIN[0];
 $('stkFinNote').textContent=fn[2]+(stkS.fin==='cut'&&stkDark()?' On dark clothes it is printed on an opaque film, so the colours stay bright.':'')+(stkS.fin!=='print'?' The words of a badge kit get it too.':'');
 /* the summary says what is chosen, so it shows on phones too, where this part starts folded */
 $('stkNow').textContent=(STK_PALS.find(p=>p[0]===stkS.pal)||STK_PALS[0])[1]+(stkS.ov.some(Boolean)?' + my colours':'')+' · '+fn[1]}
function stkSay(m){$('stkMsg').textContent=m}
function stkRender(){const g=$('stkGrid'),lib=stkLib(),ws=stkFold($('stkQ').value).split(/\s+/).filter(Boolean),al=ws.map(stkAlts),ok=h=>al.every(a=>a.some(w=>h.includes(w))),items=[];
 for(const d of lib.list)if((stkS.cat==='all'||stkS.cat===d.c)&&ok(stkHay(d)))items.push(d);
 for(const k of STK_KITS)if((stkS.cat==='all'||stkS.cat==='kits')&&ok(stkHay(k,true)))items.push(k);
 if(stkIO)stkIO.disconnect();g.style.setProperty('--stkbg',stkHex(S.color)||'#19191b');{const p=stkGar();if(p)g.style.setProperty('--stkbg',p)}
 g.replaceChildren(...items.map(x=>{const kit=!!x.f&&!x.d,b=stkBtn('',kit?{k:x.id}:{id:x.id});b.className='stkcard';
  const pv=stkMk('span','stkpv');pv.append(kit?stkMk('canvas'):Object.assign(stkMk('img'),{alt:'',decoding:'async'}));b.append(pv,stkMk('span','stkn',x.n));b._x=x;b._v=-1;return b}));
 stkSay(items.length?(ws.length?`${items.length} found`:`${items.length} to choose from`)+(stkS.cat==='kits'||items.some(x=>x.f&&!x.d)?'. Badge kits add a frame and words you can change.':''):'Nothing found. Try another word, like star or قلب.');
 if(window.IntersectionObserver){if(!stkIO)stkIO=new IntersectionObserver(es=>{for(const e of es){e.target._vis=e.isIntersecting;if(e.isIntersecting)stkPaint(e.target)}},{root:$('stkDlg').firstElementChild,rootMargin:'200px 0px'});for(const c of g.children)stkIO.observe(c)}
 else for(const c of g.children)stkPaint(c)}
function stkPaint(b){if(b._v===stkS.ver)return;b._v=stkS.ver;const x=b._x;if(x.d){b.querySelector('img').src=stkURL(x,stkUse(x),240);return}stkKitPrev(b,x)}
function stkRepaint(){cancelAnimationFrame(stkPT);stkPT=requestAnimationFrame(()=>{stkS.ver++;for(const b of $('stkGrid').children)if(b._vis||!stkIO)stkPaint(b)})}
async function stkKitPrev(b,k){const v=stkS.ver,d=stkLib().by.get(k.f),cv0=b.querySelector('canvas'),im=new Image();im.src=stkURL(d,stkUse(d),240);
 try{await im.decode()}catch(e){return}const u=im.naturalWidth/(d.w+.12*Math.max(d.w,d.h)),T=stkKitMake(k,d,u);
 await kfWait(T,false);if(v!==b._v||!b.isConnected)return;stkKitPlace(T,k,d,u,0,0);
 cv0.width=im.naturalWidth;cv0.height=im.naturalHeight;const x=cv0.getContext('2d');x.drawImage(im,0,0);for(const L of T){const t=renderText(L,1);x.drawImage(t,L.x-t.width/2,L.y-t.height/2)}}
function stkOpen(cat,from){const d=$('stkDlg');if(!d.hidden)return;stkRet=from||document.activeElement;if(!stkUI)stkBuild();if(cat){stkS.cat=cat;$('stkQ').value=''}stkSyncUI();$('stkOpts').open=!(window.matchMedia&&matchMedia('(max-width:560px)').matches);d.hidden=false;stkRender();
 (window.matchMedia&&matchMedia('(pointer:fine)').matches?$('stkQ'):$('stkClose')).focus()}
function stkClose(){const d=$('stkDlg');if(d.hidden)return;d.hidden=true;if(stkIO)stkIO.disconnect();$('stkGrid').replaceChildren();
 const ok=x=>x&&x.isConnected&&!d.contains(x)&&x.offsetParent!==null,r=[stkRet,$('txtBox'),$('stkOpen'),$('stkKits')].find(ok);stkRet=null;if(r)try{r.focus()}catch(e){}}
function stkDone(name){const where=side==='back'?'the back':'the front';if($('stkKeep').checked){stkSay(`Added “${name}” to ${where}. Pick more, or close this window.`)}else{stkClose();toast(`Added “${name}” to ${where}.`)}}
async function stkAdd(d){if(stkBusy)return;stkBusy=true;try{const cols=stkUse(d),id=stkAsset(stkURL(d,cols,3200)),img=await loadAsset(id);if(!img){toast('That sticker could not be made.');return}
 const pl=stkPlace(img.naturalWidth,img.naturalHeight,d.z);newLayer({...IMG0,asset:id,x:pl.x,y:pl.y,scale:pl.scale,stk:{id:d.id,cols},...stkFin(stkS.fin,d,cols)});setTab('image');stkDone(d.n)}
 finally{stkBusy=false}}
async function stkAddKit(k){if(stkBusy)return;stkBusy=true;try{const d=stkLib().by.get(k.f),cols=stkUse(d),id=stkAsset(stkURL(d,cols,3200)),img=await loadAsset(id);if(!img){toast('That badge could not be made.');return}
 const sd=side,pl=stkPlace(img.naturalWidth,img.naturalHeight,k.z),u=pl.cw/(d.w+.12*Math.max(d.w,d.h)),T=stkKitMake(k,d,u);stkSay('Getting the fonts ready…');
 await fontsReady(T);stkKitPlace(T,k,d,u,pl.x-pl.cw/2,pl.y-pl.ch/2);
 /* the words are made the same way as the frame (a patch's words are embroidered on it, rhinestone words are stones), without the frame's border */
 const f=stkFin(stkS.fin,d,cols),tf=f.pm?{pm:f.pm,pmFx:f.pmFx}:{},kit='k'+uid(),base={side:sd,rot:0,opacity:1,visible:true,flip:false},
  fr={id:'L'+uid(),...base,x:pl.x,y:pl.y,scale:pl.scale,...IMG0,asset:id,stk:{id:d.id,cols},...f,kit},tl=T.map(L=>({id:'L'+uid(),...base,...L,...tf,kit}));
 S.layers.push(fr,...tl);stkKitRec();selId=tl[0].id;dirty(sd);commit();syncAll();setTab('text');stkDone(k.n)}
 finally{stkBusy=false}}
/* keyboard: keys stay inside the window; Escape clears the search first, then closes; Tab cycles; arrows move between designs */
function stkKeys(e){e.stopPropagation();const d=$('stkDlg');
 if(e.key==='Escape'){e.preventDefault();const q=$('stkQ');if(e.target===q&&q.value){q.value='';stkRender();return}stkClose();return}
 const card=e.target.closest&&e.target.closest('.stkcard');
 if(card&&/^Arrow(Left|Right|Up|Down)$/.test(e.key)){e.preventDefault();const cs=[...$('stkGrid').children],i=cs.indexOf(card),n=Math.max(1,cs.filter(c=>c.offsetTop===cs[0].offsetTop).length),rtl=getComputedStyle(card).direction==='rtl';
  const j=i+({ArrowRight:rtl?-1:1,ArrowLeft:rtl?1:-1,ArrowDown:n,ArrowUp:-n})[e.key];if(cs[j])cs[j].focus();return}
 if(e.key!=='Tab')return;const fs=[...d.querySelectorAll('button,input,summary')].filter(el=>!el.disabled&&el.offsetParent!==null);if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
/* "Sticker colours" in the Picture panel: change the colours of the selected sticker later (the SVG is made again, then swapped in) */
function stkSync(){const L=cur(),kit=!!(L&&stkKitOk(L.kit)&&S.layers.some(o=>o!==L&&o.kit===L.kit)),kt=$('stkKitT');if(kt)kt.hidden=!(kit&&L.kind==='text');
 const box=$('stkProps');if(!box)return;const v=stkNorm(L);box.hidden=!v;if(!v)return;const d=stkLib().by.get(v.id);$('stkPN').textContent=`From the sticker library: ${d.n}.`;$('stkKitBox').hidden=!kit;
 for(let i=0;i<3;i++){const c=$('stkC'+i);$('stkR'+i).hidden=!d.u.includes('mao'[i]);if(document.activeElement!==c)c.value=v.cols[i]}}
/* recolouring: only the newest colour is made; while one is being made, newer picks wait and replace each other, and the clothes are
   drawn between two colours, so dragging a colour picker stays smooth */
function stkApply(cols){const L=cur();if(!stkNorm(L))return;stkQ={L,cols};if(!stkQRun)stkApplyRun()}
async function stkApplyRun(){stkQRun=true;try{while(stkQ){const{L,cols:c0}=stkQ;stkQ=null;const v=stkNorm(L);if(!v||!S.layers.includes(L))continue;
  const d=stkLib().by.get(v.id),cols=stkCols(d,c0),url=stkURL(d,cols,3200),had=STK_A.get(url),id=stkAsset(url);if(had!==id)STK_TMP.add(id);
  const img=await loadAsset(id),frame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
  if(img&&L.asset!==id){try{STK_RC.set(img,stkRaster(img))}catch(e){}await frame()}
  if(img&&S.layers.includes(L)&&stkNorm(L)){const old=L.asset;L.asset=id;L.stk={id:d.id,cols};if(old!==id)stkDrop(old);dirty(L.side);commitSoon();syncLayers();stkSync()}else stkDrop(id);
  await frame()}}
 finally{stkQRun=false}}
/* ----- badge kits stay together -----
   The frame and the words of a kit share L.kit. When one part moves (drag, arrow keys, Place at, Centre, Fit, Size, Turn, Move to back),
   the others follow: moving a word moves the whole badge; a frame that is moved, resized or turned takes its words along (resized and
   turned round the frame's middle). Nothing follows while a part of the kit is locked. STK_KR keeps where each part was last time. */
function stkKitOk(v){return typeof v==='string'&&/^k[0-9a-z]{1,24}$/i.test(v)}
function stkKitRec(){STK_KR.clear();for(const L of S.layers)if(L&&L.kit)STK_KR.set(L.id,[L.x,L.y,L.scale,L.rot,L.side])}
function stkKitFollow(d0){if(!S.layers.some(L=>L&&L.kit)){if(STK_KR.size)STK_KR.clear();return}
 const gs=new Map(),num=v=>typeof v==='number'&&Number.isFinite(v);for(const L of S.layers)if(L&&L.kit){let g=gs.get(L.kit);if(!g)gs.set(L.kit,g=[]);g.push(L)}
 for(const ms of gs.values()){const ch=[],nu=[];
  for(const L of ms){const r=STK_KR.get(L.id);if(!r){nu.push(L);continue}if(r[0]!==L.x||r[1]!==L.y||r[2]!==L.scale||r[3]!==L.rot||r[4]!==L.side)ch.push(L)}
  /* a copy of one part (Copy) is a layer of its own, not part of the badge */
  if(nu.length<ms.length)for(const L of nu)delete L.kit;
  if(ch.length!==1||ms.some(L=>L.locked))continue;
  const D=ch[0],[x0,y0,s0,r0,sd0]=STK_KR.get(D.id);if(![D.x,D.y,D.scale,D.rot,x0,y0,s0,r0].every(num))continue;
  const fr=D.kind==='image'&&!!D.stk&&s0>0,f=fr?D.scale/s0:1,da=fr?D.rot-r0:0,c=Math.cos(da*DEG),s=Math.sin(da*DEG);
  for(const L of ms){if(L===D||nu.includes(L)||!num(L.x)||!num(L.y))continue;const dx=L.x-x0,dy=L.y-y0;
   L.x=D.x+f*(dx*c-dy*s);L.y=D.y+f*(dx*s+dy*c);if(f!==1&&num(L.scale))L.scale=Math.max(.001,L.scale*f);
   if(da&&num(L.rot)){const r=((L.rot+da)%360+540)%360-180;L.rot=Math.round(r*10)/10}
   if(D.side!==sd0)L.side=D.side;d0(L.side)}}
 stkKitRec()}
{const d0=dirty;dirty=function(sd){if(!stkKB){stkKB=true;try{stkKitFollow(d0)}catch(e){console.warn('badge kit',e)}finally{stkKB=false}}return d0(sd)}}
/* let the parts of a badge move on their own again (all of them, or only this word) */
function stkUnkit(all){const L=cur();if(!L||!stkKitOk(L.kit))return;const k=L.kit;for(const o of S.layers)if(o===L||all&&o.kit===k)delete o.kit;
 if(S.layers.filter(o=>o.kit===k).length<2)for(const o of S.layers)if(o.kit===k)delete o.kit;stkKitRec();commit();syncProps();
 toast(all?'The parts of this badge now move on their own.':'This word now moves on its own.')}
{const sp0=syncProps;syncProps=function(){sp0();stkSync()}}
$('stkOpen').onclick=e=>stkOpen(null,e.currentTarget);$('stkClose').onclick=stkClose;
if($('samples')&&!$('stkKits')){const b=stkBtn('Badge kits');b.id='stkKits';b.setAttribute('aria-haspopup','dialog');b.title='A badge with words you can change';b.onclick=()=>stkOpen('kits',b);$('samples').append(b)}
$('stkDlg').addEventListener('click',e=>{if(e.target===$('stkDlg'))stkClose()});
$('stkDlg').addEventListener('keydown',stkKeys);
document.addEventListener('keydown',e=>{const d=$('stkDlg');if(d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();stkClose()}else if(e.key==='Tab'){e.preventDefault();$('stkClose').focus()}},true);
$('stkQ').addEventListener('input',()=>{clearTimeout(stkRender.t);stkRender.t=setTimeout(()=>{if($('stkQ').value.trim()&&stkS.cat!=='all'){stkS.cat='all';stkSyncUI()}stkRender()},120)});
$('stkCats').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;stkS.cat=b.dataset.c;$('stkQ').value='';stkSyncUI();stkRender();$('stkDlg').firstElementChild.scrollTop=0});
$('stkPals').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;stkS.pal=b.dataset.p;stkS.ov=[null,null,null];stkSyncUI();stkRepaint()});
$('stkSlots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;stkS.slot=+b.dataset.s;stkSyncUI()});
$('stkSw').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!stkHex(b.dataset.w))return;stkS.ov[stkS.slot]=stkHex(b.dataset.w);stkSyncUI();stkRepaint()});
$('stkPick').addEventListener('input',e=>{const c=stkHex(e.target.value);if(!c)return;stkS.ov[stkS.slot]=c;stkSyncUI();stkRepaint()});
$('stkClr').onclick=()=>{stkS.ov=[null,null,null];stkSyncUI();stkRepaint();$('stkPals').firstElementChild.focus()};
$('stkFin').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;stkS.fin=b.dataset.f;stkSyncUI()});
$('stkGrid').addEventListener('click',e=>{const b=e.target.closest('.stkcard');if(!b||!b._x)return;if(b._x.d)stkAdd(b._x);else stkAddKit(b._x)});
for(let i=0;i<3;i++)$('stkC'+i).addEventListener('input',e=>{const v=stkNorm(cur()),c=stkHex(e.target.value);if(!v||!c)return;const cols=[...v.cols];cols[i]=c;stkApply(cols)});
$('stkPP').append(...STK_PALS.map(p=>stkBtn(p[1],{p:p[0]})));
$('stkPP').addEventListener('click',e=>{const b=e.target.closest('button'),v=stkNorm(cur());if(!b||!v)return;const d=stkLib().by.get(v.id);stkApply(b.dataset.p==='own'?stkOwn(d):stkPal(b.dataset.p))});
$('stkUnkit').onclick=()=>stkUnkit(true);
/* a note in the Text panel when the selected words belong to a badge */
if($('samples')&&!$('stkKitT')){const t=stkMk('div','stkkitt');t.id='stkKitT';t.hidden=true;t.append(stkMk('p','note','These words belong to a badge: moving them moves the whole badge.'));
 const b=stkBtn('Move these words on their own');b.onclick=()=>stkUnkit(false);t.append(b);$('samples').after(t)}

