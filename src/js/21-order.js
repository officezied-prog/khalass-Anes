/* ---------- order (ORD): team names and numbers, the order list, prices, the quote and the job sheet ----------
   S.order is null (no order yet) or {no, created, customer:{name,phone,email,due,notes}, rows:[{name,number,size,qty,note}] (at most 500),
   price:{cur,dec,garment,big,bigFrom,side:{method:price},scrCol,scrSet,cols:{front,back},name,num,setup,disc:[[from pieces,% off]],profit,tax,ship,dep}}.
   ordRestore() checks all of it on every restore (undo, redo, History, opened projects); old projects without it get null.
   A text layer can be filled from the list: L.bind 'name' | 'number', L.bindCaps (capital letters), L.bindMaxW (widest, in cm).
   On screen it shows the first row's value (or NAME / 10). The preview and the team print files show one player by putting that
   row in ORD.at for a moment (the text cache key _ordV follows it); S, Undo and History are never changed by them.
   Shop settings (name, phone, logo, default prices) are kept in localStorage, checked every time they are read. */
const ORD={at:null,frame:null,tab:'cust',opener:null,busy:null,pv:0,fit:new Map(),wait:new Map(),draft:null,ink:new Map(),logo:{u:'',i:null},sure:null,pvJob:0,nul:null};
const ORD_TABS=['cust','list','team','price','save'],ORD_MAXR=500,ORD_SQ=.8,ORD_SHOP='khalass.ord.shop',ORD_SEQ='khalass.ord.seq';
const ORD_MONEY=['garment','big','scrCol','scrSet','name','num','setup','ship'];
TK.push('_ordV');
/* the state field exists from the start (before the app's first Undo step), so a step taken before and after a restore is the same text */
S.order=null;

/* ----- untrusted values: strings without control characters and cut to a length, numbers clamped, dates checked ----- */
const ORD_BAD=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufeff]/g;
function ordStr(v,n,multi){if(typeof v==='number'&&Number.isFinite(v))v=String(v);if(typeof v!=='string')return'';if(v.length>n*4+64)v=v.slice(0,n*4+64);
 v=v.replace(/\r\n?/g,'\n').replace(ORD_BAD,'');v=multi?v.replace(/[\t\u2028\u2029]/g,' ').replace(/\n{3,}/g,'\n\n').trim():v.replace(/[\s\u2028\u2029]+/g,' ').trim();
 if(v.length>n){const a=Array.from(v);if(a.length>n)v=a.slice(0,n).join('')}return v}
function ordNum(v,a,b,d){const n=typeof v==='number'?v:typeof v==='string'&&v.trim()&&v.length<40?Number(v.trim()):NaN;return Number.isFinite(n)?clamp(n,a,b):d}
const ordMoney=v=>Math.round(ordNum(v,0,1e7,0)*1000)/1000;
const ordPct=(v,hi,d)=>Math.round(ordNum(v,0,hi,d)*100)/100;
function ordDate(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return'';const[y,m,d]=v.split('-').map(Number),t=new Date(y,m-1,d);return y>=2000&&y<=2100&&t.getMonth()===m-1&&t.getDate()===d?v:''}
function ordDay(v){const s=ordDate(v);if(!s)return'';const[y,m,d]=s.split('-').map(Number);try{return new Date(y,m-1,d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}catch(e){return s}}
function ordRound(v,d){const f=10**d,r=Math.round((v+(v<0?-1e-9:1e-9))*f)/f;return r||0}
function ordFmt(v,dec,cur){const r=ordRound(+v||0,dec);let s;try{s=r.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})}catch(e){s=r.toFixed(dec)}return cur?s+' '+cur:s}
function ordRowClean(r){if(!r||typeof r!=='object'||Array.isArray(r))return null;return{name:ordStr(r.name,40),number:ordStr(r.number,4),size:ordStr(r.size,12),qty:Math.round(ordNum(r.qty,0,9999,1)),note:ordStr(r.note,80)}}
function ordPriceClean(p){p=p&&typeof p==='object'&&!Array.isArray(p)?p:{};const own=(o,k)=>o&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
 const side={};for(const[k]of PM)side[k]=ordMoney(own(p.side,k));
 const cols={};for(const sd of['front','back']){const v=own(p.cols,sd);cols[sd]=v==null||v===''?null:Math.round(ordNum(v,0,24,0))}
 const disc=(Array.isArray(p.disc)?p.disc.slice(0,8):[]).filter(d=>Array.isArray(d)).map(d=>[Math.round(ordNum(d[0],1,1e5,1)),ordPct(d[1],100,0)]);
 return{cur:ordStr(p.cur,8),dec:Math.round(ordNum(p.dec,0,3,2)),garment:ordMoney(p.garment),big:ordMoney(p.big),bigFrom:ORD_BIG.includes(p.bigFrom)?p.bigFrom:ORD_BIG.includes('XXL')?'XXL':ORD_BIG[0],side,
  scrCol:ordMoney(p.scrCol),scrSet:ordMoney(p.scrSet),cols,name:ordMoney(p.name),num:ordMoney(p.num),setup:ordMoney(p.setup),disc,profit:ordPct(p.profit,1000,0),tax:ordPct(p.tax,100,0),ship:ordMoney(p.ship),dep:ordPct(p.dep,100,50)}}
function ordClean(o){if(!o||typeof o!=='object'||Array.isArray(o))return null;const c=o.customer&&typeof o.customer==='object'&&!Array.isArray(o.customer)?o.customer:{};
 return{no:ordStr(o.no,24),created:Math.round(ordNum(o.created,0,4e12,0)),customer:{name:ordStr(c.name,80),phone:ordStr(c.phone,40),email:ordStr(c.email,120),due:ordDate(c.due),notes:ordStr(c.notes,1000,true)},
  rows:(Array.isArray(o.rows)?o.rows.slice(0,ORD_MAXR):[]).map(ordRowClean).filter(Boolean),price:ordPriceClean(o.price)}}
/* layer fields: only on text, known words only, width clamped */
function ordCleanL(L){if(!L||typeof L!=='object')return;if(L.kind!=='text'||(L.bind!=='name'&&L.bind!=='number')){delete L.bind;delete L.bindCaps;delete L.bindMaxW;delete L._ordV;return}
 if(L.bindCaps!==true)delete L.bindCaps;const w=ordNum(L.bindMaxW,0,100,0);if(w>0)L.bindMaxW=Math.round(w*10)/10;else delete L.bindMaxW}

/* ----- sizes: the run of the clothes on screen, other sizes people type, and their order (for "big sizes from") ----- */
const ORD_SYN={'2XL':'XXL','XXXL':'3XL','XXXXL':'4XL','SMALL':'S','MEDIUM':'M','MED':'M','LARGE':'L','X-LARGE':'XL','XLARGE':'XL','X LARGE':'XL','EXTRA LARGE':'XL','XX-LARGE':'XXL','XXLARGE':'XXL','XX LARGE':'XXL',
 'X-SMALL':'XS','XSMALL':'XS','X SMALL':'XS','EXTRA SMALL':'XS','KS':'Kids S','KM':'Kids M','KL':'Kids L','YS':'Kids S','YM':'Kids M','YL':'Kids L','KID S':'Kids S','KID M':'Kids M','KID L':'Kids L','KIDS SMALL':'Kids S','KIDS MEDIUM':'Kids M','KIDS LARGE':'Kids L'};
function ordSize(t){const u=String(t==null?'':t).trim().toUpperCase().replace(/\s+/g,' ');if(!u||u.length>12)return null;for(const z of SIZES)if(z.toUpperCase()===u)return z;
 if(Object.prototype.hasOwnProperty.call(ORD_SYN,u))return ORD_SYN[u];if(/^[4-9]XL$/.test(u)||u==='XXS')return u;return null}
function ordRank(z){const i=SIZES.indexOf(z);if(i>=0)return i;const m=/^([4-9])XL$/.exec(z||'');if(m)return SIZES.length-1+(+m[1]-3);return z==='XXS'?SIZES.indexOf('XS')-.5:-1}
const ORD_BIG=[...SIZES.slice(Math.max(0,SIZES.indexOf('L'))),'4XL','5XL'];
function ordRun(){try{const sp=S.spec;if(sp&&SIZES.includes(sp.size))return sizeRun(sp)}catch(e){}return SIZES.filter(z=>!z.startsWith('Kids'))}
function ordSizesOf(o){const m=new Map();let none=0;for(const r of o.rows){if(!r.qty)continue;if(r.size)m.set(r.size,(m.get(r.size)||0)+r.qty);else none+=r.qty}
 const a=[...m].sort((p,q)=>{const x=ordRank(p[0]),y=ordRank(q[0]);return(x<0?999:x)-(y<0?999:y)||p[0].localeCompare(q[0])});return{list:a,none}}

/* ----- shop settings on this device ----- */
function ordShop(){let o=null;try{o=JSON.parse(localStorage.getItem(ORD_SHOP)||'null')}catch(e){}if(!o||typeof o!=='object'||Array.isArray(o))o={};
 const lg=o.logo,logo=typeof lg==='string'&&lg.length<=4e5&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(lg)?lg:'';
 return{name:ordStr(o.name,60),phone:ordStr(o.phone,40),addr:ordStr(o.addr,120),logo,price:ordPriceClean(o.price)}}
function ordShopPut(s){try{localStorage.setItem(ORD_SHOP,JSON.stringify(s));return true}catch(e){return false}}
function ordLogoImg(u){if(!u)return Promise.resolve(null);if(ORD.logo.u===u&&ORD.logo.i)return Promise.resolve(ORD.logo.i);
 return new Promise(r=>{const i=new Image();i.onload=()=>{ORD.logo={u,i};r(i)};i.onerror=()=>r(null);i.src=u})}

/* ----- the order: S.order, or a draft that is only shown until the first change ----- */
function ordPeek(save){const d=new Date(),ds=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');let n=1;
 try{const o=JSON.parse(localStorage.getItem(ORD_SEQ)||'null');if(o&&o.d===ds&&Number.isInteger(o.n)&&o.n>0&&o.n<9998)n=o.n+1;if(save)localStorage.setItem(ORD_SEQ,JSON.stringify({d:ds,n}))}catch(e){}
 return ds+'-'+String(n).padStart(2,'0')}
function ordBlank(no){return{no,created:Date.now(),customer:{name:'',phone:'',email:'',due:'',notes:''},rows:[],price:ordPriceClean(ordShop().price)}}
function ordView(){return S.order||ORD.draft||(ORD.draft=ordBlank(ordPeek(false)))}
function ordMake(){if(!S.order){const d=ordView();S.order={no:ordPeek(true),created:Date.now(),customer:d.customer,rows:d.rows,price:d.price};ORD.draft=null}return S.order}
function ordEdit(fn,soon){const o=ordMake();fn(o);if(soon)commitSoon();else commit()}
/* called by restore() once the layers are copied: o = the loaded state */
function ordRestore(o){try{S.order=ordClean(o&&o.order);for(const L of S.layers)ordCleanL(L);ordRefresh(true)}catch(e){console.warn('order',e);S.order=null}
 const d=$('ordDlg');if(d&&!d.hidden&&!ORD.busy)setTimeout(()=>{try{ordUI(true)}catch(e){console.warn(e)}},0)}

/* ----- text filled from the list ----- */
function ordBindOf(L){return L&&L.kind==='text'&&(L.bind==='name'||L.bind==='number')?L.bind:''}
function ordFor(L,r){return r?String(r[L.bind==='name'?'name':'number']||''):''}
function ordVal(L){if(ORD.at)return ordFor(L,ORD.at);const o=S.order;if(o)for(const r of o.rows){const v=ordFor(L,r);if(v)return v}return L.bind==='name'?'NAME':'10'}
const ordCaps=(L,v)=>L.bindCaps?v.toUpperCase():v;
function ordShown(L){return ordCaps(L,ordVal(L))}
function ordKey(L){const g=G[L.side];return ordShown(L)+'\u0001'+(+L.bindMaxW||0)+'\u0001'+(g&&g.s?(+g.s).toFixed(3):0)}
/* keeps each filled text's cache key (_ordV, part of TK) in step with what it shows; quiet: no redraw asked */
function ordRefresh(quiet){let ch=false;for(const L of S.layers){if(ordBindOf(L)){const k=ordKey(L);if(L._ordV!==k){L._ordV=k;ch=true;if(!quiet)dirty(L.side)}}else if(L._ordV!==undefined){delete L._ordV;ch=true;if(!quiet)dirty(L.side)}}
 if(ch&&!quiet&&!ORD.sync)ORD.sync=requestAnimationFrame(()=>{ORD.sync=0;if(ORD.at)return;try{syncLayers();ordSyncBind()}catch(e){}})}
function ordSetAt(r,quiet){ORD.at=r?{name:String(r.name||''),number:String(r.number||'')}:null;ordRefresh(quiet)}
/* ink width of a text picture in its own pixels (measured on a small copy) */
function ordInk(c){if(!c||c.width<3||c.height<1)return 0;const k=Math.min(1,600/c.width),w=Math.max(1,Math.round(c.width*k)),h=Math.max(1,Math.round(c.height*Math.min(1,240/c.height))),t=cv(w,h),x=t.getContext('2d',{willReadFrequently:true});
 x.drawImage(c,0,0,w,h);const d=x.getImageData(0,0,w,h).data,col=i=>{for(let j=0;j<h;j++)if(d[(j*w+i)*4+3]>20)return true;return false};let a=0,b=w-1;while(a<w&&!col(a))a++;t.width=t.height=0;if(a>=w)return 0;while(b>a&&!col(b))b--;return(b-a+1)/k}
/* "keep inside this width": straight text first gets narrower (down to 80 %), then smaller; curved or shaped text only smaller */
function ordFit(L,V,r0){const mw=+L.bindMaxW||0,g=G[L.side],s=g&&+g.s;if(!(mw>0&&s>0))return null;
 const lim=mw*s,k=TK.map(t=>V[t]).join('\u0001')+'\u0001'+lim.toFixed(2)+'\u0001'+fv;let f=ORD.fit.get(k);if(f)return f;
 const straight=!V.vertical&&Math.abs(+V.arc||0)<2&&tfxKind(V)==='none';let size=+V.size||40,w=ordInk(r0({...V,size},1));f={size,sx:1};
 if(w>lim){if(straight&&lim/w>=ORD_SQ)f.sx=lim/w;
  else{const t=lim/(straight?ORD_SQ:1);for(let i=0;i<4&&w>t;i++){size=Math.max(4,size*t/w*(i?.97:1));w=ordInk(r0({...V,size},1))}f.size=size;f.sx=w>lim?lim/w:1}}
 if(ORD.fit.size>1500)ORD.fit.clear();ORD.fit.set(k,f);return f}
function ordDraw(L,q,r0){const v=ordShown(L);if(!v)return cv(1,1);
 const V={...clean(L),text:v,_ordIn:true},f=ordFit(L,V,r0);if(f)V.size=f.size;let c=r0(V,q);
 if(f&&f.sx<.999&&c&&c.width>2){const o=cv(Math.max(1,Math.round(c.width*f.sx)),c.height),x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,o.width,o.height);c=o}
 ordFontWait(V);return c}
/* a name in another script may need a font file that is not loaded yet: load it, then draw again (tried again at most every 30 s) */
function ordFontWait(V){if(!KF||kfGF)return;let miss=false;try{miss=fontPlan(V).files.some(f=>!faceOK.has(f))}catch(e){return}if(!miss)return;
 const k=[V.font,V.bold?1:0,V.italic?1:0,V.text].join('\u0001'),t=ORD.wait.get(k);if(t!==undefined&&(t===0||Date.now()-t<3e4))return;if(ORD.wait.size>2000)ORD.wait.clear();ORD.wait.set(k,0);
 kfWait([V],false).then(ok=>{ORD.wait.set(k,Date.now());if(!ok)return;dirty('front');dirty('back');const d=$('ordDlg');if(d&&!d.hidden&&ORD.tab==='team'&&!ORD.busy)ordPreview()})}

/* ----- prices ----- */
/* rough number of ink colours of the screen-printed parts of one side (names and numbers are priced on their own) */
function ordInks(sd){const ls=S.layers.filter(L=>L.visible&&L.side===sd&&!ordBindOf(L)&&pmM(L)==='scr');if(!ls.length)return 0;
 const k=fv+'|'+S.color+'|'+JSON.stringify(ls.map(clean)),c0=ORD.ink.get(sd);if(c0&&c0.k===k)return c0.v;let n=0;
 try{const w=240,h=300,c=cv(w,h),x=c.getContext('2d',{willReadFrequently:true}),q=w/W;x.setTransform(q,0,0,q,0,0);pmFlat(()=>{for(const L of ls)drawOne(x,L,1,1)});x.setTransform(1,0,0,1,0,0);
  if(G[sd]&&G[sd].mask){x.globalCompositeOperation='destination-in';x.drawImage(G[sd].mask,0,0,w,h);x.globalCompositeOperation='source-over'}
  const d=x.getImageData(0,0,w,h).data,hs=new Map();let a=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;a++;const kk=(d[i]>>4)<<8|(d[i+1]>>4)<<4|d[i+2]>>4;hs.set(kk,(hs.get(kk)||0)+1)}
  if(a>=20){const cl=[];for(const[kk,m]of[...hs].filter(e=>e[1]>=a*.003).sort((p,r)=>r[1]-p[1])){const r=(kk>>8&15)*17,g=(kk>>4&15)*17,b=(kk&15)*17;let hit=null;for(const o of cl)if((o.r-r)**2+(o.g-g)**2+(o.b-b)**2<2304){hit=o;break}if(hit)hit.n+=m;else cl.push({r,g,b,n:m})}n=cl.filter(o=>o.n>=a*.015).length}
  c.width=c.height=0}catch(e){n=0}
 ORD.ink.set(sd,{k,v:n});return n}
/* what the design needs: print methods per side (without names and numbers) and how many texts are filled from the list */
function ordDesign(){const sides={},bound={name:0,number:0};
 for(const sd of['front','back']){const ms=[...new Set(S.layers.filter(L=>L.visible&&L.side===sd&&!ordBindOf(L)).map(L=>pmM(L)))];sides[sd]={ms,auto:ms.includes('scr')?ordInks(sd):0}}
 for(const L of S.layers)if(L.visible&&ordBindOf(L))bound[L.bind]++;return{sides,bound}}
/* the price. Profit goes into each price the customer sees; every line is rounded, so the paper adds up exactly */
function ordCalc(o,d){const p=o.price,dec=p.dec,R=v=>ordRound(v,dec),k=1+p.profit/100,br=ordRank(p.bigFrom),lines=[],setups=[];let qty=0,big=0,nm=0,nb=0;
 for(const r of o.rows){qty+=r.qty;const rk=ordRank(r.size);if(br>=0&&rk>=br)big+=r.qty;if(r.name)nm+=r.qty;if(r.number)nb+=r.qty}
 const line=(key,label,n,cost)=>{if(!n||!(cost>0))return;const each=R(cost*k);lines.push({key,label,n,each,a:R(n*each),cost})};
 line('garment','Clothes',qty,p.garment);if(p.big>0)line('big',`Extra for big sizes (${p.bigFrom} and up)`,big,p.big);
 for(const sd of['front','back']){const s=d.sides[sd];for(const m of s.ms){let c=p.side[m]||0,lab=`Print on the ${sd}: ${PMSHORT[m]||pmName(m)}`;
  if(m==='scr'){const n=p.cols[sd]!=null?p.cols[sd]:s.auto;c+=n*p.scrCol;lab+=` (${n} colour${n===1?'':'s'})`;if(n&&p.scrSet)setups.push({key:'screens-'+sd,label:`Screens for the ${sd} (${n} × ${ordFmt(R(p.scrSet*k),dec)})`,a:R(n*R(p.scrSet*k)),cost:n*p.scrSet})}
  line('print-'+sd+'-'+m,lab,qty,c)}}
 line('names','Names',nm*d.bound.name,p.name);line('numbers','Numbers',nb*d.bound.number,p.num);
 if(p.setup>0)setups.push({key:'setup',label:'Set-up fee',a:R(p.setup*k),cost:p.setup});
 let dp=0,df=0;for(const[mn,pc]of p.disc)if(qty>=mn&&(mn>df||mn===df&&pc>dp)){df=mn;dp=pc}
 const pieces=R(lines.reduce((s,l)=>s+l.a,0)),disc=R(pieces*dp/100),setup=R(setups.reduce((s,l)=>s+l.a,0)),sub=R(pieces-disc+setup),ship=R(p.ship),tax=R((sub+ship)*p.tax/100),total=R(sub+ship+tax),dep=R(total*p.dep/100);
 const cost=lines.reduce((s,l)=>s+l.n*l.cost,0)+setups.reduce((s,l)=>s+l.cost,0);
 return{qty,big,names:nm*d.bound.name,numbers:nb*d.bound.number,nameRows:nm,numRows:nb,lines,setups,pieces,discPct:dp,discFrom:df,disc,setup,sub,ship,tax,taxPct:p.tax,total,
  unit:qty?R(total/qty):0,dep,depPct:p.dep,rest:R(total-dep),profit:R(sub-cost),dec,cur:p.cur}}

/* ----- reading rows: CSV / pasted cells (tab, comma or semicolon), a title line in English, French or Arabic, or a guess ----- */
function ordCsv(text){text=String(text||'').replace(/^\ufeff/,'');const probe=text.split(/\r\n|\n|\r/).filter(l=>l.trim()).slice(0,30),cnt=ch=>probe.reduce((s,l)=>s+(l.split(ch).length-1),0);
 const tb=cnt('\t'),sc=cnt(';'),cm=cnt(','),dl=tb?'\t':sc>cm?';':cm?',':null,out=[];
 if(!dl){for(const l of text.split(/\r\n|\n|\r/)){if(l.trim())out.push([l]);if(out.length>5000)break}return out}
 let row=[],cell='',q=false;
 for(let i=0;i<text.length;i++){const ch=text[i];
  if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch;continue}
  if(ch==='"'&&!cell.trim()){q=true;cell='';continue}
  if(ch===dl){row.push(cell);cell='';continue}
  if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);cell='';if(row.some(c=>c.trim()))out.push(row);row=[];if(out.length>5000)return out;continue}
  cell+=ch}
 row.push(cell);if(row.some(c=>c.trim()))out.push(row);return out}
const ORD_HEAD={name:/^(names?|player|player name|full name|nom|nom et prénom|prénom|prenom|اسم|الاسم|الإسم|اللاعب|اسم اللاعب)$/i,
 number:/^(no\.?|nr\.?|n°|num\.?|number|numbers|#|shirt number|jersey number|numéro|numero|رقم|الرقم|رقم القميص)$/i,
 size:/^(sizes?|taille|talla|المقاس|مقاس|القياس|المقاسات)$/i,qty:/^(qty\.?|quantity|quantities|pcs|pieces|count|amount|quantité|quantite|qté|الكمية|كمية|العدد|عدد)$/i,
 note:/^(notes?|remarks?|comments?|remarque|ملاحظة|ملاحظات)$/i};
const ORD_INT=/^\d{1,4}$/;
function ordQtySize(t){const s=String(t||'').trim();if(ordSize(s))return null;let m=/^(.+?)\s*[x×*]\s*(\d{1,4})$/i.exec(s);if(m&&ordSize(m[1]))return{size:ordSize(m[1]),qty:+m[2]};
 m=/^(\d{1,4})\s*[x×*]\s*(.+)$/i.exec(s);if(m&&ordSize(m[2]))return{size:ordSize(m[2]),qty:+m[1]};return null}
/* one line without separators: "M x 10", "M 10", "Ahmed Ali 10 M", "Ahmed M 10", "Ahmed 10", "10", "M" or a name */
function ordGuess1(l){const s=String(l||'').trim();if(!s)return null;const qs=ordQtySize(s);if(qs)return qs;let m;
 if((m=/^(.*\S)\s+(\d{1,4})\s+(\S+)$/.exec(s))&&ordSize(m[3]))return{name:m[1],number:m[2],size:ordSize(m[3])};
 if((m=/^(.*\S)\s+(\S+)\s+(\d{1,4})$/.exec(s))&&ordSize(m[2]))return{name:m[1],size:ordSize(m[2]),number:m[3]};
 if((m=/^(\S+)\s+(\d{1,4})$/.exec(s))&&ordSize(m[1]))return{size:ordSize(m[1]),qty:+m[2]};
 if((m=/^(\d{1,4})\s+(\S+)$/.exec(s))&&ordSize(m[2]))return{size:ordSize(m[2]),qty:+m[1]};
 if((m=/^(.*\S)\s+(\d{1,4})$/.exec(s)))return{name:m[1],number:m[2]};
 if((m=/^(.*\S)\s+(\S+)$/.exec(s))&&ordSize(m[2]))return{name:m[1],size:ordSize(m[2])};
 return ORD_INT.test(s)?{number:s}:ordSize(s)?{size:ordSize(s)}:{name:s}}
/* columns without a title line: the size column, whole-number columns (a number when there are names and few repeats, else a quantity), text columns (name, then note) */
function ordGuessCols(grid,w){const st=[];for(let j=0;j<w;j++){const v=grid.map(r=>String(r[j]||'').trim()).filter(Boolean),n=v.length||1;
  st.push({j,n:v.length,size:v.filter(t=>ordSize(t)||ordQtySize(t)).length/n,int:v.filter(t=>ORD_INT.test(t)).length/n,uniq:new Set(v).size/n})}
 const map={},sz=st.filter(s=>s.n&&s.size>=.5).sort((a,b)=>b.size-a.size)[0];if(sz)map.size=sz.j;
 const ints=st.filter(s=>s.n&&s.j!==map.size&&s.int>=.6),txt=st.filter(s=>s.n&&s.j!==map.size&&s.int<.6);
 if(txt[0])map.name=txt[0].j;if(txt[1])map.note=txt[1].j;
 if(ints.length>=2){map.number=ints[0].j;map.qty=ints[1].j}else if(ints.length===1){if(map.name!=null&&(ints[0].uniq>=.7||ints[0].n<=2))map.number=ints[0].j;else map.qty=ints[0].j}
 return map}
function ordRowFix(o){if(!o)return null;const strip=v=>String(v==null?'':v).replace(/^'(?=[=+\-@])/,'');let num=strip(o.number).trim();if(/^\d+\.0+$/.test(num))num=num.replace(/\.0+$/,'');
 const q=String(o.qty==null?'':o.qty).trim(),qn=/^\d{1,7}(\.0+)?$/.test(q)?Math.round(+q):NaN;
 const r={name:ordStr(strip(o.name),40),number:ordStr(num,4),size:ordStr(o.size||'',12),qty:Number.isFinite(qn)?clamp(qn,0,9999):1,note:ordStr(strip(o.note),80)};
 return r.name||r.number||r.size||r.note?r:null}
function ordFromCells(r,m){const get=k=>m[k]!=null?String(r[m[k]]||'').trim():'';let size=get('size'),qty=get('qty');const qs=ordQtySize(size);if(qs){size=qs.size;if(!qty)qty=String(qs.qty)}
 return ordRowFix({name:get('name'),number:get('number'),note:get('note'),size:size?(ordSize(size)||size):'',qty})}
function ordParse(text){const grid=ordCsv(text).map(r=>r.map(c=>ordStr(c,200))).filter(r=>r.some(Boolean));if(!grid.length)return{rows:[],head:false};
 const w=Math.max(...grid.map(r=>r.length));if(w===1)return{rows:grid.map(r=>ordRowFix(ordGuess1(r[0]))).filter(Boolean),head:false};
 const hd=grid[0].map(c=>{const t=c.toLowerCase().replace(/[:：]$/,'').trim();for(const k in ORD_HEAD)if(ORD_HEAD[k].test(t))return k;return null}),hits=hd.filter(Boolean).length,filled=grid[0].filter(Boolean).length;
 let map={},body=grid;if(hits&&hits>=Math.ceil(filled/2)){hd.forEach((k,i)=>{if(k&&map[k]==null)map[k]=i});body=grid.slice(1)}else map=ordGuessCols(grid,w);
 return{rows:body.map(r=>r.length===1?ordRowFix(ordGuess1(r[0])):ordFromCells(r,map)).filter(Boolean),head:body!==grid}}
/* rows into the list: added at the end, or at row `at` (an empty row there is filled), or replacing the list; at most 500 */
function ordPut(rows,at,replace){const o=ordMake();if(replace)o.rows=[];const blank=at!=null&&o.rows[at]&&!o.rows[at].name&&!o.rows[at].number&&!o.rows[at].size&&!o.rows[at].note;
 const room=ORD_MAXR-o.rows.length+(blank?1:0),take=rows.slice(0,Math.max(0,room));
 if(at!=null&&at>=0&&at<=o.rows.length)o.rows.splice(at,blank?1:0,...take);else o.rows.push(...take);commit();ordRefresh();return{added:take.length,cut:rows.length-take.length}}
function ordPutMsg(r,from){return r.added?`Added ${r.added} row${r.added===1?'':'s'}${from?' from '+from:''}.`+(r.cut?` ${r.cut} more did not fit: a list holds at most ${ORD_MAXR} rows.`:''):r.cut?`The list is full (${ORD_MAXR} rows).`:'No rows found. Each line needs a name, a number, a size or a note.'}

/* ----- files ----- */
function ordCell(v){let s=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return/[",;\r\n\t]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function ordListCsv(o){return'\ufeff'+[['name','number','size','quantity','note'].join(','),...o.rows.map(r=>[r.name,r.number,r.size,r.qty,r.note].map(ordCell).join(','))].join('\r\n')+'\r\n'}
function ordRosterCsv(rows,files){return'\ufeff'+[['row','name','number','size','quantity','note','front_file','back_file'].join(','),...rows.map((r,i)=>{const f=files[i]||{};return[i+1,r.name,r.number,r.size,r.qty,r.note,f.front||'',f.back||''].map(ordCell).join(',')})].join('\r\n')+'\r\n'}
function ordSafe(s,n){return Array.from(String(s==null?'':s).normalize('NFC').replace(/[\u0000-\u001f\u007f<>:"/\\|?*\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/\s+/g,'_').replace(/^[._-]+|[._ ]+$/g,'')).slice(0,n||32).join('')}
function ordBase(){return ordSafe(ordView().no,24)||'order'}
function ordFile(i,r,sd){return[String(i+1).padStart(3,'0'),ordSafe(r.name,28),ordSafe(r.number,4),ordSafe(r.size,8),r.qty>1?'x'+r.qty:''].filter(Boolean).join('-')+'-'+sd+'.png'}
function ordZipLimit(){return(matchMedia('(pointer:coarse)').matches||navigator.deviceMemory&&navigator.deviceMemory<=4)?8e7:2.5e8}
/* one side's print file for the player in ORD.at: the best engine there is, else the app's own print file (300 DPI, real size) */
async function ordPrintSide(sd,job){
 if(typeof hqPrintPNG==='function'){try{const r=await hqPrintPNG(sd,{dpi:300,mirror:!!PMV.mirror,signal:job&&job.ac?job.ac.signal:undefined});if(r==null)return null;const b=await ordAsBlob(r);if(b)return{blob:b,dpi:+r.dpi||await ordPngDpi(b)}}
  catch(e){if(job&&job.cancel)throw e;console.warn('print engine',e)}}
 const pf=printFile(sd);if(!pf)return null;let c=pf.c;if(PMV.mirror){c=pmMirror(pf.c);pf.c.width=pf.c.height=0}const b=await blobOf(c);c.width=c.height=0;if(!b)throw new Error('png');return{blob:await pngWithDpi(b,pf.dpi),dpi:pf.dpi}}
/* the DPI a PNG file says it has (its pHYs part, which comes before the picture data); 300 when it says nothing */
async function ordPngDpi(b){try{const u=new Uint8Array(await b.slice(0,4096).arrayBuffer());for(let i=8;i+16<u.length;i++)if(u[i]===112&&u[i+1]===72&&u[i+2]===89&&u[i+3]===115){
  const v=((u[i+4]<<24)|(u[i+5]<<16)|(u[i+6]<<8)|u[i+7])>>>0,d=Math.round(v*.0254);if(u[i+12]===1&&d>=36&&d<=2400)return d;break}}catch(e){}return 300}
async function ordAsBlob(r){if(r instanceof Blob)return r;if(r&&r.blob instanceof Blob)return r.blob;const c=r&&r.getContext?r:r&&(r.c||r.canvas);if(c&&c.getContext){const b=await blobOf(c);return b&&r.dpi?pngWithDpi(b,+r.dpi):b}return null}
/* long jobs (the ZIP, a PDF): one job at a time, with a bar, a line of text and Stop at the bottom of the window, on every tab */
function ordBusyUI(on){for(const id of['ordZip','ordZip2','ordQuote','ordJob','ordRoster','ordNew','ordAddNN']){const b=$(id);if(b)b.disabled=!!on}$('ordProgBox').hidden=!on;updUndo()}
function ordProg(v,t){$('ordProg').value=clamp(+v||0,0,1);if(t!=null)$('ordProgT').textContent=t}
function ordJobStart(t){const job={cancel:false,ac:typeof AbortController==='function'?new AbortController():null};ORD.busy=job;ordBusyUI(true);ordProg(0,t);return job}
function ordJobEnd(job){if(ORD.busy!==job)return;ORD.busy=null;ordBusyUI(false)}
function ordJobStop(){const j=ORD.busy;if(!j)return;j.cancel=true;if(j.ac)try{j.ac.abort()}catch(e){}$('ordProgT').textContent='Stopping…'}
const ordTick=()=>new Promise(r=>setTimeout(r,0));
function ordSay(t){for(const id of['ordTMsg','ordSMsg']){const e=$(id);if(e)e.textContent=t}}
/* does this row get a print file of its own for that side: something is always printed there, or the row fills one of its texts */
function ordHasPrint(sd,r){let any=false;for(const L of S.layers){if(!L.visible||(L.side!==sd&&!L.wrap))continue;if(!ordBindOf(L))return true;if(L.side===sd){any=true;if(r&&ordFor(L,r))return true}}return!r&&any}
/* one frame per side for the whole team: the box around every player's version. All the files of a side then have the same size
   and sit in the same place on the clothes, whatever the length of the name */
async function ordFrames(pl,sides,job){const u={};ORD.frame=null;
 try{for(let k=0;k<pl.length;k++){ordSetAt(pl[k].r,true);
   for(const sd of sides){const b=designBox(sd);if(!b)continue;const a=u[sd];if(!a)u[sd]=[b.x,b.y,b.x+b.w,b.y+b.h];else{a[0]=Math.min(a[0],b.x);a[1]=Math.min(a[1],b.y);a[2]=Math.max(a[2],b.x+b.w);a[3]=Math.max(a[3],b.y+b.h)}}
   if(k%6===5){await ordTick();if(job&&job.cancel)throw new Error('stop')}}}
 finally{ordSetAt(null,true)}
 const out={};for(const sd in u)out[sd]={x:u[sd][0],y:u[sd][1],w:u[sd][2]-u[sd][0],h:u[sd][3]-u[sd][1]};return out}
/* the team print files: one file per player for each side with a name or number (and per side when "one file for all" is off),
   one file for a side that is the same on every piece, one plain file for rows without a name or number, and roster.csv */
async function ordZip(btn){if(ORD.busy)return;commit();const o=S.order,bound=S.layers.filter(L=>L.visible&&ordBindOf(L));
 if(!bound.length){ordSay('No text on the clothes is filled from the order list yet. Choose a text and pick "Fill from the order list", or use "Add a name and a big number to the back" in the Team tab.');return}
 const rows=o?o.rows.map(r=>({...r})):[],pl=rows.map((r,i)=>({i,r})).filter(p=>p.r.name||p.r.number);
 if(!pl.length){ordSay('The order list has no names or numbers yet. Add them in the List tab.');return}
 const virt=[];for(const p of pl)for(const L of bound)virt.push({...clean(L),text:ordCaps(L,ordFor(L,p.r))||' ',_ordIn:true});
 if(!(await fontsGate([...S.layers.filter(L=>L.visible&&!ordBindOf(L)),...virt],btn)))return;
 let JZ;try{JZ=await lib('jszip')}catch(e){console.error(e);ordSay('Could not load the ZIP maker. Check the internet connection and try again.');return}
 if(ORD.busy)return;const job=ordJobStart('Measuring the names…');ordSay('');
 const onSide=sd=>bound.some(L=>L.side===sd),shared=$('ordShared').checked,per=['front','back'].filter(sd=>!shared||onSide(sd)),once=['front','back'].filter(sd=>shared&&!onSide(sd));
 const plain=rows.map((r,i)=>({i,r})).filter(p=>!p.r.name&&!p.r.number&&p.r.qty>0),plainN=plain.reduce((s,p)=>s+p.r.qty,0),files=rows.map(()=>({front:'',back:''}));
 const total=once.length+(plain.length?per.length:0)+pl.length*per.length,base=ordBase(),lim=ordZipLimit(),saved=[];let zip=new JZ(),bytes=0,count=0,part=1,done=0,lo=300;
 const tick=async t=>{done++;ordProg(total?done/total:1,t);await ordTick();if(job.cancel)throw new Error('stop')};
 const put=async(name,f)=>{zip.file(name,f.blob);bytes+=f.blob.size;count++;if(f.dpi>0&&f.dpi<lo)lo=Math.round(f.dpi);if(bytes>lim){ordProg(done/total,`Saving part ${part}…`);const b=await zip.generateAsync({type:'blob',compression:'STORE'}),nm=`team-print-files-${base}-part${part}.zip`;await saveBlob(nm,b);saved.push(nm);part++;zip=new JZ();bytes=0}};
 try{
  const fr=await ordFrames(pl,per.filter(onSide),job);
  for(const sd of once){ordSetAt(null,true);const f=await ordPrintSide(sd,job);if(f){const n=`all-pieces-${sd}.png`;await put(n,f);for(const x of files)x[sd]=n}await tick(`Made the ${sd}, the same for all pieces.`)}
  ORD.frame=fr;
  if(plain.length)for(const sd of per){ordSetAt({name:'',number:''},true);const f=await ordPrintSide(sd,job);if(f){const n=`no-name-${sd}-${plainN}-pieces.png`;await put(n,f);for(const p of plain)files[p.i][sd]=n}await tick(`Made the ${sd} without a name or number.`)}
  for(const[k,p]of pl.entries()){ordSetAt(p.r,true);for(const sd of per){const f=await ordPrintSide(sd,job);if(f){const n=ordFile(p.i,p.r,sd);await put(n,f);files[p.i][sd]=n}
   await tick(`Player ${k+1} of ${pl.length}: ${p.r.name?ordIso(p.r.name):'number '+p.r.number}`)}}
  ORD.frame=null;ordSetAt(null,true);if(!count){ordSay('Nothing to print yet. Add a picture or text to the clothes first.');return}
  zip.file('roster.csv',ordRosterCsv(rows,files));ordProg(1,'Packing the ZIP file…');await new Promise(r=>setTimeout(r,30));
  const nm=part>1?`team-print-files-${base}-part${part}.zip`:`team-print-files-${base}.zip`,blob=await zip.generateAsync({type:'blob',compression:'STORE'});
  await saveBlob(nm,blob);saved.push(nm);
  ordSay(`Made ${count} print file${count===1?'':'s'} for ${pl.length} player${pl.length===1?'':'s'}`+(part>1?` in ${part} ZIP files (too big for one).`:'.')+` Files are at real size, ${lo<300?lo+' to 300':'300'} DPI; all the files of a side have the same size. roster.csv lists them.`)}
 catch(e){if(job.cancel||e&&e.message==='stop')ordSay('Stopped. '+(saved.length?'Already saved: '+saved.join(', ')+'.':'No file was saved.'));else{console.error(e);ordSay('Could not make the print files. The design may be too big for this device: try smaller pictures, or fewer players at a time.')}}
 finally{ORD.frame=null;ordSetAt(null,true);ordJobEnd(job);dirty('front');dirty('back')}}
/* the file names the ZIP will have, for the roster and the job sheet (worked out without drawing) */
function ordPlan(){const o=ordView(),bound=S.layers.filter(L=>L.visible&&ordBindOf(L)),onSide=sd=>bound.some(L=>L.side===sd),shared=$('ordShared').checked,plainN=o.rows.filter(x=>!x.name&&!x.number&&x.qty>0).reduce((s,x)=>s+x.qty,0);
 return o.rows.map((r,i)=>{const f={front:'',back:''},pl=!!(r.name||r.number);if(!bound.length)return f;
  for(const sd of['front','back']){if(shared&&!onSide(sd)){if(ordHasPrint(sd,null))f[sd]=`all-pieces-${sd}.png`}
   else if(pl){if(ordHasPrint(sd,r))f[sd]=ordFile(i,r,sd)}else if(r.qty>0&&ordHasPrint(sd,{name:'',number:''}))f[sd]=`no-name-${sd}-${plainN}-pieces.png`}return f})}

/* ----- the Order window ----- */
function ordEl(tag,cls,txt,attrs){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(attrs)for(const k in attrs)e.setAttribute(k,attrs[k]);return e}
function ordOpen(tab,from){const d=$('ordDlg');if(!d)return;if(ORD_TABS.includes(tab))ORD.tab=tab;ORD.opener=from&&from.focus?from:document.activeElement;
 try{$('expMenu').open=false}catch(e){}d.hidden=false;ordUI();requestAnimationFrame(()=>{const t=$('ordT-'+ORD.tab);if(t)t.focus()})}
function ordClose(){const d=$('ordDlg');if(!d||d.hidden)return;if(ORD.busy){ordJobStop();toast('Stopped: the files were not finished.')}
 d.hidden=true;ordSureOff();const o=ORD.opener;ORD.opener=null;try{(o&&o.isConnected&&o.offsetParent!==null?o:$('ordBtn')).focus()}catch(e){}}
function ordTab(t,focus){if(!ORD_TABS.includes(t))return;ORD.tab=t;ordSureOff();ordUI();$('ordBody').scrollTop=0;if(focus){const b=$('ordT-'+t);if(b)b.focus()}}
const ordIso=s=>'\u2068'+s+'\u2069';
/* force: also boxes that have the focus (after Undo, Redo or an opened project) */
function ordUI(force){const o=ordView();ORD.force=!!force;$('ordNoTop').textContent=o.no?'No. '+o.no:'';
 for(const t of ORD_TABS){const b=$('ordT-'+t),p=$('ordP-'+t),on=t===ORD.tab;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;p.hidden=!on}
 try{({cust:ordUICust,list:ordUIList,team:ordUITeam,price:ordUIPrice,save:ordUISave})[ORD.tab]()}finally{ORD.force=false}updUndo()}
/* two taps for things that remove work: the first one asks */
function ordSureOff(){const b=ORD.sure;if(!b)return;ORD.sure=null;b.classList.remove('ordsure');if(b.dataset.lab)b.textContent=b.dataset.lab}
function ordSure(btn,msgEl,fn){if(ORD.sure===btn){ordSureOff();fn();return}ordSureOff();ORD.sure=btn;btn.dataset.lab=btn.textContent;btn.classList.add('ordsure');btn.textContent='Sure? Tap again';
 if(msgEl)msgEl.textContent='Tap the button again to confirm.';setTimeout(()=>{if(ORD.sure===btn){ordSureOff();if(msgEl&&msgEl.textContent==='Tap the button again to confirm.')msgEl.textContent=''}},4000)}

/* customer */
function ordUICust(){const o=ordView(),c=o.customer,set=(id,v)=>{const e=$(id);if(ORD.force||document.activeElement!==e)e.value=v};
 set('ordCName',c.name);set('ordCPhone',c.phone);set('ordCEmail',c.email);set('ordCDue',c.due);set('ordNo',o.no);set('ordCNotes',c.notes)}
for(const[id,k,n,m]of[['ordCName','name',80],['ordCPhone','phone',40],['ordCEmail','email',120],['ordCNotes','notes',1000,1]])
 $(id).addEventListener('input',e=>{const v=ordStr(e.target.value,n,!!m);ordEdit(o=>{o.customer[k]=v},true)});
$('ordCDue').addEventListener('change',e=>{const v=ordDate(e.target.value);ordEdit(o=>{o.customer.due=v});if(e.target.value&&!v)$('ordCMsg').textContent='That date was not understood. Use the date picker.'});
$('ordNo').addEventListener('input',e=>{const v=ordStr(e.target.value,24);ordEdit(o=>{o.no=v},true);$('ordNoTop').textContent=v?'No. '+v:''});
$('ordNo').addEventListener('change',e=>{if(ordStr(e.target.value,24))return;const v=ordPeek(true);ordEdit(o=>{o.no=v});e.target.value=v;$('ordNoTop').textContent='No. '+v});
$('ordNew').onclick=()=>ordSure($('ordNew'),$('ordCMsg'),()=>{S.order=ordBlank(ordPeek(true));ORD.draft=null;commit();ordRefresh();ordUI();$('ordCMsg').textContent='New order started. The last one is still in Undo and in History.';$('ordCName').focus()});

/* list */
function ordSizeTpl(){const s=document.createElement('select'),run=ordRun(),add=(p,v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;p.append(o)};add(s,'','—');for(const z of run)add(s,z,z);
 const g=document.createElement('optgroup');g.label='Other sizes';for(const z of[...SIZES.filter(z=>!run.includes(z)),'4XL','5XL'])add(g,z,z);s.append(g);return s}
function ordRowEl(r,i,tpl){const d=ordEl('div','ordrow',null,{role:'listitem'});d.dataset.i=i;const lab=t=>`Row ${i+1}: ${t}`;
 const inp=(cls,v,ph,t,max)=>{const e=document.createElement('input');e.type='text';e.className=cls;e.value=v;e.placeholder=ph;e.maxLength=max;e.autocomplete='off';e.spellcheck=false;e.setAttribute('aria-label',lab(t));return e};
 const nm=inp('ordn',r.name,'Name','name',40);nm.dir='auto';const nb=inp('ordnb',r.number,'No.','number',4);nb.inputMode='numeric';
 const s=tpl.cloneNode(true);s.className='ordsz';s.setAttribute('aria-label',lab('size'));if(r.size&&![...s.options].some(o=>o.value===r.size)){const o=document.createElement('option');o.value=r.size;o.textContent=r.size;s.append(o)}s.value=r.size;
 const q=document.createElement('input');q.type='number';q.className='ordq';q.min='0';q.max='9999';q.step='1';q.inputMode='numeric';q.value=String(r.qty);q.setAttribute('aria-label',lab('quantity'));
 const nt=inp('ordnt',r.note,'Note','note',80);nt.dir='auto';const x=ordEl('button','ordx','✕',{type:'button','aria-label':`Remove row ${i+1}`,title:'Remove this row'});
 const qw=ordEl('label','ordqw');qw.append(ordEl('span',null,'×',{'aria-hidden':'true'}),q);
 d.append(ordEl('span','ordi',String(i+1)),nm,nb,s,qw,nt,x);return d}
function ordUIList(){const o=ordView(),box=$('ordRows'),tpl=ordSizeTpl(),fr=document.createDocumentFragment();o.rows.forEach((r,i)=>fr.append(ordRowEl(r,i,tpl)));box.replaceChildren(fr);
 $('ordEmpty').hidden=o.rows.length>0;$('ordAdd').disabled=$('ordAdd10').disabled=o.rows.length>=ORD_MAXR;$('ordClear').hidden=!o.rows.length;ordSum()}
function ordSum(){const o=ordView(),box=$('ordSum'),{list,none}=ordSizesOf(o),qty=o.rows.reduce((s,r)=>s+r.qty,0),run=ordRun(),pl=o.rows.filter(r=>r.name||r.number).length;box.replaceChildren();
 box.append(ordEl('b',null,`${qty} piece${qty===1?'':'s'}`));for(const[z,n]of list){const sp=ordEl('span',null,`${z} × ${n}`);if(!run.includes(z)){sp.className='bad';sp.title='Not one of the sizes of the clothes on screen'}box.append(sp)}
 if(none)box.append(ordEl('span','bad',`no size × ${none}`));if(pl)box.append(ordEl('span',null,`${pl} with a name or number`));if(o.rows.length)box.append(ordEl('span',null,`${o.rows.length} row${o.rows.length===1?'':'s'}`))}
function ordRowOf(e){const d=e.target.closest&&e.target.closest('.ordrow');return d?+d.dataset.i:-1}
$('ordRows').addEventListener('input',e=>{const i=ordRowOf(e),el=e.target;if(i<0)return;const o=ordMake(),r=o.rows[i];if(!r)return;
 if(el.classList.contains('ordn'))r.name=ordStr(el.value,40);else if(el.classList.contains('ordnb'))r.number=ordStr(el.value,4);else if(el.classList.contains('ordnt'))r.note=ordStr(el.value,80);
 else if(el.classList.contains('ordq'))r.qty=Math.round(ordNum(el.value,0,9999,0));else return;commitSoon();ordSum();if(el.classList.contains('ordn')||el.classList.contains('ordnb'))ordRefresh()});
$('ordRows').addEventListener('change',e=>{const i=ordRowOf(e),el=e.target;if(i<0)return;const o=ordMake(),r=o.rows[i];if(!r)return;
 if(el.classList.contains('ordsz')){r.size=ordStr(el.value,12);commit();ordSum()}else if(el.classList.contains('ordq'))el.value=String(r.qty)});
$('ordRows').addEventListener('click',e=>{const b=e.target.closest('.ordx');if(!b)return;const i=ordRowOf(e);if(i<0)return;ordEdit(o=>{o.rows.splice(i,1)});ordRefresh();ordUIList();
 const rs=$('ordRows').querySelectorAll('.ordx');(rs[Math.min(i,rs.length-1)]||$('ordAdd')).focus();$('ordLMsg').textContent=`Removed row ${i+1}.`});
/* Enter goes to the same box of the next row (a new row after the last one) */
$('ordRows').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||e.target.tagName!=='INPUT')return;const i=ordRowOf(e);if(i<0)return;e.preventDefault();const cls=e.target.className;
 if(i>=ordView().rows.length-1){if(ordView().rows.length>=ORD_MAXR)return;ordEdit(o=>{o.rows.push({name:'',number:'',size:'',qty:1,note:''})});ordUIList()}
 const n=$('ordRows').querySelectorAll('.ordrow')[i+1];const t=n&&n.querySelector('.'+cls.split(' ')[0]);if(t){t.focus();if(t.select)t.select()}});
/* cells pasted into a box of the list become rows from there */
$('ordRows').addEventListener('paste',e=>{const t=e.clipboardData&&e.clipboardData.getData('text/plain');if(!t||!/[\t\n\r]/.test(t.trim()))return;const i=ordRowOf(e);if(i<0)return;e.preventDefault();
 const p=ordParse(t),r=ordPut(p.rows,i,false);ordUIList();$('ordLMsg').textContent=ordPutMsg(r)});
function ordAddRows(n){const o=ordView(),k=Math.min(n,ORD_MAXR-o.rows.length);if(k<=0){$('ordLMsg').textContent=`The list is full (${ORD_MAXR} rows).`;return}
 ordEdit(o=>{for(let j=0;j<k;j++)o.rows.push({name:'',number:'',size:'',qty:1,note:''})});ordUIList();const rs=$('ordRows').querySelectorAll('.ordrow');const r=rs[rs.length-k];if(r)r.querySelector('.ordn').focus()}
$('ordAdd').onclick=()=>ordAddRows(1);$('ordAdd10').onclick=()=>ordAddRows(10);
$('ordClear').onclick=()=>ordSure($('ordClear'),$('ordLMsg'),()=>{ordEdit(o=>{o.rows=[]});ordRefresh();ordUIList();$('ordLMsg').textContent='All rows removed. Undo brings them back.';$('ordAdd').focus()});
$('ordPasteAdd').onclick=()=>{const p=ordParse($('ordPaste').value),r=ordPut(p.rows,null,false);ordUIList();$('ordLMsg').textContent=ordPutMsg(r);if(r.added)$('ordPaste').value=''};
$('ordPasteRep').onclick=()=>{const p=ordParse($('ordPaste').value);if(!p.rows.length){$('ordLMsg').textContent=ordPutMsg({added:0,cut:0});return}
 const go=()=>{const r=ordPut(p.rows,null,true);ordUIList();$('ordLMsg').textContent=ordPutMsg(r)+' The old list is still in Undo.';$('ordPaste').value=''};if(ordView().rows.length)ordSure($('ordPasteRep'),$('ordLMsg'),go);else go()};
$('ordCsvOpen').onclick=()=>$('ordCsvFile').click();
$('ordCsvFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const msg=$('ordLMsg');if(f.size>5e6){msg.textContent='That file is too big for an order list (over 5 MB).';return}
 let t='';try{t=await f.text()}catch(err){msg.textContent='That file could not be read.';return}if(/\u0000/.test(t.slice(0,4000))){msg.textContent='That is not a text (CSV) file.';return}
 const p=ordParse(t),r=ordPut(p.rows,null,false);ordUIList();msg.textContent=ordPutMsg(r,ordStr(f.name,60))});
$('ordCsvSave').onclick=()=>{const o=ordView();if(!o.rows.length){$('ordLMsg').textContent='The list is empty.';return}saveBlob(`order-list-${ordBase()}.csv`,new Blob([ordListCsv(o)],{type:'text/csv'}))};

/* team */
function ordPlayers(){return ordView().rows.map((r,i)=>({i,r})).filter(p=>p.r.name||p.r.number)}
function ordUITeam(){const bound=S.layers.filter(L=>ordBindOf(L)),pl=ordPlayers();$('ordTeamNone').hidden=bound.length>0;$('ordTeamBox').hidden=!bound.length;$('ordZip').disabled=!!ORD.busy;
 if(!bound.length)return;const nm=bound.filter(L=>L.bind==='name').length,nb=bound.length-nm;
 $('ordTeamWhat').textContent=`On the clothes: ${[nm?nm+' name'+(nm>1?'s':''):'',nb?nb+' number'+(nb>1?'s':''):''].filter(Boolean).join(' and ')} from the list. `+(pl.length?`${pl.length} player${pl.length===1?'':'s'} in the list.`:'No names or numbers in the list yet, so the clothes show NAME and 10.');
 const s=$('ordPl');s.replaceChildren();pl.forEach((p,k)=>s.append(ordEl('option',null,`${p.i+1}. ${[p.r.name?ordIso(p.r.name):'',p.r.number?'No. '+p.r.number:'',p.r.size].filter(Boolean).join(' · ')}`,{value:String(k)})));
 ORD.pv=clamp(ORD.pv,0,Math.max(0,pl.length-1));s.value=String(ORD.pv);s.disabled=!pl.length;ordNav();ordPreview()}
function ordNav(){const n=ordPlayers().length;$('ordPrev').disabled=ORD.pv<=0||!n;$('ordNext').disabled=ORD.pv>=n-1||!n;$('ordPl').value=String(ORD.pv)}
function ordDown(x,src,w,h,X=0,Y=0){let s=src;while(s.width>w*2.2&&s.width>4){const t=cv(s.width/2,s.height/2);t.getContext('2d').drawImage(s,0,0,t.width,t.height);s=t}x.save();x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(s,X,Y,w,h);x.restore()}
/* each player on the clothes: the real compose() with that row in ORD.at, copied into the two small pictures, then put back */
function ordPreview(){if(ORD.busy)return;const pl=ordPlayers(),p=pl[ORD.pv]||null,cs={front:$('ordPvF'),back:$('ordPvB')},job=++ORD.pvJob;if(p)ordSetAt(p.r,true);
 try{for(const sd of['front','back']){const c=cs[sd],x=c.getContext('2d');x.fillStyle='#e4e3df';x.fillRect(0,0,c.width,c.height);if(!G[sd])continue;compose(sd);ordDown(x,comp[sd],c.width,c.height)}}
 catch(e){console.warn('order preview',e)}finally{if(p)ordSetAt(null,true);dirty('front');dirty('back')}
 const t=p?`Player ${ORD.pv+1} of ${pl.length}: ${p.r.name?ordIso(p.r.name):'no name'}, ${p.r.number?'number '+p.r.number:'no number'}${p.r.size?', size '+p.r.size:''}${p.r.qty>1?', '+p.r.qty+' pieces':''}.`:'Sample: NAME and 10.';
 $('ordPvNote').textContent=t;cs.front.setAttribute('aria-label','Front. '+t);cs.back.setAttribute('aria-label','Back. '+t);
 if(p){const V=S.layers.filter(L=>L.visible&&ordBindOf(L)).map(L=>({...clean(L),text:ordCaps(L,ordFor(L,p.r))||' ',_ordIn:true}));
  if(KF&&!kfGF&&kfMissing(V).length){$('ordPvNote').textContent=t+' Getting the fonts ready…';kfWait(V,false).then(()=>{if(job===ORD.pvJob&&!$('ordDlg').hidden&&ORD.tab==='team')ordPreview()})}}}
$('ordPrev').onclick=()=>{ORD.pv=Math.max(0,ORD.pv-1);ordNav();ordPreview()};
$('ordNext').onclick=()=>{ORD.pv=Math.min(ordPlayers().length-1,ORD.pv+1);ordNav();ordPreview()};
$('ordPl').addEventListener('change',e=>{ORD.pv=clamp(+e.target.value||0,0,Math.max(0,ordPlayers().length-1));ordNav();ordPreview()});
/* a ready-made name (capitals, at most 90 % of the print area wide) and a big number on the back: the name 8 cm below the collar, 6 cm tall,
   the number 20 cm tall under it; all of it smaller on short clothes (kids' sizes, crop tops) so it stays inside the print area */
function ordAddNN(){const g=G.back,s=g&&+g.s||SPX,cy=colY('back'),pa=paNow('back'),col=contrast(),mw=Math.round(clamp(pa&&pa.w?pa.w/s*.9:28,10,36));
 const room=pa&&pa.h?(pa.y+pa.h-cy)/s:40,k=clamp(room/38,.45,1),nH=6*k,numH=20*k,top=8*k,gap=2.5*k;
 const base={...TEXT0,side:'back',x:512,scale:1,rot:0,opacity:1,visible:true,flip:false,font:'Anton',color:col};
 const a={...base,id:'L'+uid(),text:'NAME',size:clamp(Math.round(nH*s/.86),14,400),spacing:6,y:Math.round(cy+(top+nH/2)*s),bind:'name',bindCaps:true,bindMaxW:mw};
 const b={...base,id:'L'+uid(),text:'10',size:clamp(Math.round(numH*s/.86),20,400),y:Math.round(cy+(top+nH+gap+numH/2)*s),bind:'number'};
 const busy=S.layers.some(L=>L.visible&&L.side==='back');S.layers.push(a,b);selId=a.id;ordRefresh(true);dirty('back');commit();setSide('back');syncAll();ordUI();
 toast(busy?'A name and a number are on the back, on top of what was there. Move them or the other parts so they do not cover each other.':'A name and a number are on the back. Change their font, colour and place like any text.')}
$('ordAddNN').onclick=ordAddNN;
$('ordZip').onclick=()=>ordZip($('ordZip'));
$('ordStop').onclick=ordJobStop;
$('ordRoster').onclick=()=>{const o=ordView();if(!o.rows.length){ordSay('The list is empty.');return}saveBlob(`roster-${ordBase()}.csv`,new Blob([ordRosterCsv(o.rows,ordPlan())],{type:'text/csv'}))};

/* price */
function ordNumIn(path,v,o={}){const i=document.createElement('input');i.type='number';i.min='0';i.step='any';i.inputMode='decimal';i.dataset.ordp=path;i.value=v==null?'':String(v);if(o.ph)i.placeholder=o.ph;if(o.max)i.max=String(o.max);return i}
function ordUIPrice(){const p=ordView().price,set=(el,v)=>{if(ORD.force||document.activeElement!==el)el.value=v};set($('ordCur'),p.cur);$('ordDec').value=String(p.dec);
 const bf=$('ordBigFrom');if(!bf.options.length)for(const z of ORD_BIG)bf.append(ordEl('option',null,z,{value:z}));bf.value=p.bigFrom;
 for(const el of $('ordP-price').querySelectorAll('[data-ordp]'))if(!el.dataset.ordp.includes('.'))set(el,String(p[el.dataset.ordp]));
 ordUIPm();ordUIDisc();ordUIShop();ordRes()}
function ordUIPm(){const p=ordView().price,d=ordDesign(),box=$('ordPmBox'),used=new Set([...d.sides.front.ms,...d.sides.back.ms]);box.replaceChildren();
 if(!used.size)box.append(ordEl('p','note','Nothing is printed yet, apart from names and numbers.'));
 for(const[m,nm]of PM){if(!used.has(m))continue;const where=['front','back'].filter(sd=>d.sides[sd].ms.includes(m)).join(' and '),l=ordEl('label','ordpm');
  l.append(ordEl('span',null,`${nm}: price per side (${where})`),ordNumIn('side.'+m,p.side[m]));box.append(l)}
 if(used.has('scr')){const l1=ordEl('label','ordpm'),l2=ordEl('label','ordpm');l1.append(ordEl('span',null,'Screen print: extra per colour, per side'),ordNumIn('scrCol',p.scrCol));
  l2.append(ordEl('span',null,'Screen set-up, per colour (once)'),ordNumIn('scrSet',p.scrSet));box.append(l1,l2);
  for(const sd of['front','back'])if(d.sides[sd].ms.includes('scr')){const l=ordEl('label','ordpm');l.append(ordEl('span',null,`Colours on the ${sd} (found: ${d.sides[sd].auto})`),ordNumIn('cols.'+sd,p.cols[sd],{ph:'Found: '+d.sides[sd].auto,max:24}));box.append(l)}
  box.append(ordEl('p','note','Each colour needs its own screen. Leave the colours empty to use the number the app found.'))}
 if(d.bound.name||d.bound.number)box.append(ordEl('p','note','Names and numbers from the list are priced on their own, below.'))}
function ordUIDisc(){const p=ordView().price,box=$('ordDisc');box.replaceChildren();
 p.disc.forEach((v,i)=>{const r=ordEl('div','orddisc'),a=ordEl('label','f'),b=ordEl('label','f');a.append(ordEl('span',null,`Step ${i+1}: from (pieces)`),ordNumIn(`disc.${i}.0`,v[0]));
  b.append(ordEl('span',null,'Take off (%)'),ordNumIn(`disc.${i}.1`,v[1],{max:100}));r.append(a,b,ordEl('button','ordx','✕',{type:'button','aria-label':`Remove discount step ${i+1}`,title:'Remove this step','data-ordd':String(i)}));box.append(r)});
 if(!p.disc.length)box.append(ordEl('p','note','No discount steps.'));$('ordDiscAdd').disabled=p.disc.length>=8}
function ordPSet(p,path,v){const[a,b,c]=String(path).split('.');
 if(a==='side'){if(PM.some(m=>m[0]===b))p.side[b]=ordMoney(v)}
 else if(a==='cols'){if(b==='front'||b==='back')p.cols[b]=String(v).trim()===''?null:Math.round(ordNum(v,0,24,0))}
 else if(a==='disc'){const d=p.disc[+b];if(d&&(c==='0'||c==='1'))d[+c]=c==='1'?ordPct(v,100,0):Math.round(ordNum(v,1,1e5,1))}
 else if(a==='profit')p.profit=ordPct(v,1000,0);else if(a==='tax')p.tax=ordPct(v,100,0);else if(a==='dep')p.dep=ordPct(v,100,0);
 else if(ORD_MONEY.includes(a))p[a]=ordMoney(v)}
function ordRes(){const o=ordView(),d=ordDesign(),r=ordCalc(o,d),t=document.createElement('table'),F=v=>ordFmt(v,r.dec,r.cur);
 const tr=(cls,a,b,c)=>{const e=document.createElement('tr');if(cls)e.className=cls;[[a,''],[b,'m'],[c,'']].forEach(([v,k])=>e.append(ordEl('td',k||null,v==null?'':String(v))));t.append(e)};
 if(!r.qty)tr('','No pieces yet','Add rows in the List tab','');
 for(const l of r.lines)tr('',l.label,`${l.n} × ${ordFmt(l.each,r.dec)}`,F(l.a));
 if(r.disc)tr('',`Quantity discount (${r.discFrom} pieces or more)`,`−${r.discPct}%`,'−'+F(r.disc));
 for(const s of r.setups)tr('',s.label,'once',F(s.a));if(r.ship)tr('','Shipping','',F(r.ship));if(r.tax)tr('',`Tax (${r.taxPct}%)`,'',F(r.tax));
 tr('t','Total',`${r.qty} piece${r.qty===1?'':'s'}`,F(r.total));tr('k','One piece, all included','',F(r.unit));tr('k',`Deposit (${r.depPct}%)`,'',F(r.dep));tr('','Left to pay','',F(r.rest));
 if(r.profit)tr('p','Your profit in this price (not on the quote)','',F(r.profit));$('ordRes').replaceChildren(t);
 const nt=[];if(r.nameRows&&!d.bound.name)nt.push(`The list has ${r.nameRows} name${r.nameRows===1?'':'s'}, but no text on the clothes is filled from Name, so names are not priced.`);
 if(r.numRows&&!d.bound.number)nt.push(`The list has ${r.numRows} number${r.numRows===1?'':'s'}, but no text on the clothes is filled from Number, so numbers are not priced.`);
 if(d.bound.name>1||d.bound.number>1)nt.push('Several texts are filled from the list, so each piece gets that many names or numbers.');$('ordNNNote').textContent=nt.join(' ')}
function ordUIShop(){const s=ordShop(),set=(id,v)=>{const e=$(id);if(ORD.force||document.activeElement!==e)e.value=v};set('ordSName',s.name);set('ordSPhone',s.phone);set('ordSAddr',s.addr);
 const im=$('ordLogoImg');im.hidden=!s.logo;if(s.logo){if(im.getAttribute('src')!==s.logo)im.src=s.logo}else im.removeAttribute('src');$('ordLogoDel').hidden=!s.logo}
$('ordP-price').addEventListener('input',e=>{const el=e.target;
 if(el.dataset&&el.dataset.ordp){const path=el.dataset.ordp;ordEdit(o=>ordPSet(o.price,path,el.value),true);ordRes();return}
 if(el.id==='ordCur'){const v=ordStr(el.value,8);ordEdit(o=>{o.price.cur=v},true);ordRes();return}
 const sk={ordSName:['name',60],ordSPhone:['phone',40],ordSAddr:['addr',120]}[el.id];if(sk){const s=ordShop();s[sk[0]]=ordStr(el.value,sk[1]);$('ordShopMsg').textContent=ordShopPut(s)?'':'This browser could not keep the shop settings (storage full or blocked).'}});
$('ordP-price').addEventListener('change',e=>{const el=e.target;if(el.id==='ordDec'){ordEdit(o=>{o.price.dec=Math.round(ordNum(el.value,0,3,2))});ordRes()}
 else if(el.id==='ordBigFrom'){if(ORD_BIG.includes(el.value)){ordEdit(o=>{o.price.bigFrom=el.value});ordRes()}}
 else if(el.dataset&&el.dataset.ordp){const p=ordView().price,[a,b,c]=el.dataset.ordp.split('.');const v=a==='side'?p.side[b]:a==='cols'?p.cols[b]:a==='disc'?(p.disc[+b]||[])[+c]:p[a];el.value=v==null?'':String(v);commit()}});
$('ordP-price').addEventListener('click',e=>{const b=e.target.closest('[data-ordd]');if(!b)return;const i=+b.dataset.ordd;ordEdit(o=>{o.price.disc.splice(i,1)});ordUIDisc();ordRes();$('ordDiscAdd').focus()});
$('ordDiscAdd').onclick=()=>{ordEdit(o=>{const p=o.price;if(p.disc.length>=8)return;const l=p.disc[p.disc.length-1];p.disc.push(l?[Math.min(1e5,l[0]*2),Math.min(100,l[1]+5)]:[50,5])});ordUIDisc();ordRes();
 const ins=$('ordDisc').querySelectorAll('input');if(ins.length)ins[ins.length-2].focus()};
$('ordUseShop').onclick=()=>{ordEdit(o=>{const sp=ordShop().price;sp.cols=o.price.cols;o.price=sp});ordUIPrice();$('ordPMsg').textContent='This order now uses your shop prices.'};
$('ordSaveShop').onclick=()=>{const s=ordShop();s.price={...ordPriceClean(ordView().price),cols:{front:null,back:null}};ORD.draft=null;$('ordPMsg').textContent=ordShopPut(s)?'Saved as your shop prices. New orders start with them.':'This browser could not keep the prices (storage full or blocked).'};
$('ordLogoPick').onclick=()=>$('ordLogoFile').click();
$('ordLogoFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const msg=$('ordShopMsg');if(f.size>15e6){msg.textContent='That picture is too big (over 15 MB).';return}
 let u=null;try{u=await fileToURL(f,1200)}catch(err){u=null}const img=u&&await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
 if(!img||!img.naturalWidth){msg.textContent='That file is not a picture this browser can open.';return}
 /* a small copy is kept (400 px at most; a plain picture when the see-through one is too heavy; smaller again if still too heavy) */
 let d='';for(const m of[400,280,200]){const k=Math.min(1,m/Math.max(img.naturalWidth,img.naturalHeight)),c=cv(Math.max(1,Math.round(img.naturalWidth*k)),Math.max(1,Math.round(img.naturalHeight*k))),x=c.getContext('2d');
  x.imageSmoothingQuality='high';x.drawImage(img,0,0,c.width,c.height);d=c.toDataURL('image/png');
  if(d.length>3e5){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);d=c.toDataURL('image/jpeg',.86)}c.width=c.height=0;if(d.length<=3.9e5)break}
 if(d.length>3.9e5){msg.textContent='That picture is too heavy for a logo. Try a simpler one.';return}
 const s=ordShop();s.logo=d;if(ordShopPut(s)){msg.textContent='Logo kept on this device.';ordUIShop()}else msg.textContent='This browser could not keep the logo (storage full). Try a smaller picture.'});
$('ordLogoDel').onclick=()=>{const s=ordShop();s.logo='';ordShopPut(s);ordUIShop();$('ordShopMsg').textContent='Logo removed.';$('ordLogoPick').focus()};
$('ordShopReset').onclick=()=>ordSure($('ordShopReset'),$('ordShopMsg'),()=>{try{localStorage.removeItem(ORD_SHOP)}catch(e){}ORD.draft=null;ordUIShop();$('ordShopMsg').textContent='Your shop settings are cleared on this device. This order keeps its prices.'});

/* save */
function ordUISave(){const s=ordShop(),tip=$('ordSaveTip');tip.textContent=s.name?'':'Tip: add your shop name, phone and logo under Price › My shop, so they show on the papers.';tip.hidden=!!s.name;$('ordZip2').disabled=!!ORD.busy}
$('ordQuote').onclick=()=>ordDocGo('quote',$('ordQuote'));$('ordJob').onclick=()=>ordDocGo('job',$('ordJob'));
$('ordZip2').onclick=()=>ordZip($('ordZip2'));
$('ordCsv2').onclick=()=>{const o=ordView();if(!o.rows.length){ordSay('The list is empty.');return}saveBlob(`order-list-${ordBase()}.csv`,new Blob([ordListCsv(o)],{type:'text/csv'}))};

/* window: tabs, keyboard, closing */
$('ordBtn').addEventListener('click',()=>ordOpen(null,$('ordBtn')));
$('ordClose').onclick=ordClose;
$('ordUndo').onclick=()=>{$('undo').click();ordUI(true)};$('ordRedo').onclick=()=>{$('redo').click();ordUI(true)};
$('ordTabs').addEventListener('click',e=>{const b=e.target.closest('[data-ordt]');if(b)ordTab(b.dataset.ordt)});
$('ordTabs').addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1,Home:-99,End:99}[e.key];if(!k)return;e.preventDefault();const i=ORD_TABS.indexOf(ORD.tab);ordTab(ORD_TABS[clamp(Math.abs(k)>1?(k<0?0:ORD_TABS.length-1):(i+k+ORD_TABS.length)%ORD_TABS.length,0,ORD_TABS.length-1)],true)});
$('ordDlg').addEventListener('click',e=>{if(e.target===$('ordDlg'))ordClose()});
$('ordDlg').addEventListener('paste',e=>e.stopPropagation());
$('ordDlg').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){if(e.target.closest&&e.target.closest('select')&&e.defaultPrevented)return;e.preventDefault();ordClose();return}
 if(e.key!=='Tab')return;const d=$('ordDlg'),fs=[...d.querySelectorAll('button,input,select,textarea,summary,[tabindex="0"]')].filter(el=>!el.disabled&&el.tabIndex>=0&&el.offsetParent!==null&&el.type!=='file'&&!(el.tagName!=='SUMMARY'&&el.closest('details:not([open])'))&&(!el.checkVisibility||el.checkVisibility()));if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1],ae=document.activeElement;if(!d.contains(ae)){e.preventDefault();a.focus()}else if(e.shiftKey&&ae===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&ae===z){e.preventDefault();a.focus()}});
document.addEventListener('keydown',e=>{const d=$('ordDlg');if(!d||d.hidden||d.contains(e.target)||e.target.closest&&e.target.closest('.dlgwrap'))return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();ordClose()}else if(e.key==='Tab'){e.preventDefault();$('ordClose').focus()}},true);

/* ----- Selected text: "Fill from the order list" ----- */
function ordSyncBind(){const L=cur();if(!$('ordBindBox')||!L||L.kind!=='text')return;const b=ordBindOf(L),tb=$('txtBox');$('ordBind').value=b;$('ordBindOpts').hidden=!b;$('ordCapsI').checked=!!L.bindCaps;
 const mw=$('ordMaxW');if(document.activeElement!==mw)mw.value=L.bindMaxW>0?String(L.bindMaxW):'';if(tb){tb.disabled=!!b;tb.classList.toggle('ordtb',!!b);if(b)tb.value=ordShown(L)}if(!b)return;
 const o=S.order,has=!!(o&&o.rows.some(r=>ordFor(L,r))),w=b==='name'?'name':'number';
 $('ordBindNote').textContent=(has?`Shows "${ordIso(ordShown(L))}", the first ${w} in the list.`:`Shows the sample "${ordShown(L)}" until the list has ${w}s.`)+` Each player gets their own ${w} in the Order window preview and in the team print files.`+(L.bindMaxW>0?` Long ${w}s get narrower, then smaller, to stay inside ${L.bindMaxW} cm.`:'')}
$('ordBind').addEventListener('change',e=>{const L=cur();if(!L||L.kind!=='text')return;const v=e.target.value;
 if(v==='name'||v==='number'){const was=ordBindOf(L);L.bind=v;if(!was&&v==='name'){L.bindCaps=true;const pa=paNow(L.side),s=G[L.side]&&+G[L.side].s;if(!(L.bindMaxW>0))L.bindMaxW=Math.round(clamp(pa&&pa.w&&s?pa.w/s*.9:28,8,40))}}
 else{delete L.bind;delete L.bindCaps;delete L.bindMaxW}ordRefresh();dirty(L.side);commit();syncProps();syncLayers();syncTools()});
$('ordCapsI').addEventListener('change',e=>{const L=cur();if(!ordBindOf(L))return;if(e.target.checked)L.bindCaps=true;else delete L.bindCaps;ordRefresh();commit();syncProps();syncLayers();syncTools()});
$('ordMaxW').addEventListener('input',e=>{const L=cur();if(!ordBindOf(L))return;const v=ordNum(e.target.value,0,100,0);if(v>0)L.bindMaxW=Math.round(v*10)/10;else delete L.bindMaxW;ordRefresh();commitSoon();syncTools()});
$('ordMaxW').addEventListener('change',()=>{commit();syncProps()});
$('ordBindOpen').onclick=()=>ordOpen('list',$('ordBindOpen'));
function ordSyncLayers(){const rows=[...$('layerList').querySelectorAll('.lay')],ls=S.layers.filter(l=>l.side===side).reverse();if(rows.length!==ls.length)return;
 ls.forEach((L,i)=>{const b=ordBindOf(L);if(!b)return;const nm=rows[i].querySelector('.nm');if(nm){nm.textContent=`${ordIso(ordShown(L)||'—')} · ${b} from the list`}})}

/* ----- other modules: ordSummary() for labels, showcase pictures and the like ----- */
function ordSummary(){const o=S.order;if(!o)return null;let r=null;try{r=ordCalc(o,ordDesign())}catch(e){console.warn(e)}const sh=ordShop(),sizes={};for(const[z,n]of ordSizesOf(o).list)Object.defineProperty(sizes,z,{value:n,enumerable:true,writable:true,configurable:true});
 return{no:o.no,customer:{name:o.customer.name,phone:o.customer.phone},rows:o.rows.map(x=>({name:x.name,number:x.number,size:x.size,qty:x.qty})),sizes,qty:o.rows.reduce((s,x)=>s+x.qty,0),
  unit:r?r.unit:0,total:r?r.total:0,deposit:r?r.dep:0,currency:o.price.cur,shop:{name:sh.name,phone:sh.phone}}}

/* ----- hooks into the app (wrapped, so the code they wrap is not changed) ----- */
{const r0=renderText;renderText=function(L,q){if(!L||L._ordIn||!ordBindOf(L))return r0(L,q);try{return ordDraw(L,q,r0)}catch(e){console.warn('order text',e);return r0(L,q)}}}
/* while one player is shown, a filled text with nothing to show for that player is left out (not drawn, not in the print file's box);
   while the team files are made, every player's file of a side gets the same box (ORD.frame) */
{const d0=designBox;designBox=function(sd){if(!ORD.at)return d0(sd);const hide=S.layers.filter(L=>L.visible&&ordBindOf(L)&&!ordShown(L));let b=null;
 for(const L of hide)L.visible=false;try{b=d0(sd)}finally{for(const L of hide)L.visible=true}
 const f=ORD.frame&&ORD.frame[sd];return b&&f?{x:f.x,y:f.y,w:f.w,h:f.h}:b}}
{const o0=drawOne;drawOne=function(x,L,q,mult,b0){if(ORD.at&&ordBindOf(L)&&!ordShown(L))return;return o0(x,L,q,mult,b0)}}
{const u0=updateGeo;updateGeo=function(...a){const r=u0(...a);try{ordRefresh()}catch(e){}return r}}
{const s0=syncProps;syncProps=function(){s0();try{ordSyncBind()}catch(e){console.warn(e)}}}
{const s0=syncLayers;syncLayers=function(){s0();try{ordSyncLayers()}catch(e){console.warn(e)}}}
{const u0=updUndo;updUndo=function(){u0();const a=$('ordUndo'),b=$('ordRedo');if(a)a.disabled=$('undo').disabled||!!ORD.busy;if(b)b.disabled=$('redo').disabled||!!ORD.busy}}
/* fonts: a filled text needs the fonts of what it shows, not of the text typed in the box */
{const m0=kfMissing,f0=kfFiles,mp=ls=>(ls||[]).map(L=>L&&!L._ordIn&&ordBindOf(L)?{...L,text:ordShown(L)||' ',_ordIn:true}:L);kfMissing=function(ls){return m0(mp(ls))};kfFiles=function(ls){return f0(mp(ls))}}
/* ----- the papers: A4 pages drawn on canvas (so Arabic and every other script show right), then one PDF -----
   A paper is laid out once without painting to count its pages ("page 2 of 3"). Then each page is made on its own:
   the same layout runs again and only that page is painted, handed to the PDF and freed. Only one page picture is
   in memory at a time, and the browser gets a turn (and Stop works) between two pages. */
const ORD_STRONG=/[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/,ORD_PG={};
function ordRtl(s){const m=ORD_STRONG.exec(String(s||''));return!!m&&/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(m[0])}
/* the document font: Inter plus the app's own font files for any other script in the text (loaded first) */
async function ordDocFont(strs){if(!KF||kfGF)return'Inter, Arial, system-ui, sans-serif';
 const t=[...new Set(Array.from(strs.join(' ')))].join('').slice(0,3000),V=[{kind:'text',font:'Inter',bold:false,italic:false,text:t},{kind:'text',font:'Inter',bold:true,italic:false,text:t}];
 try{await kfWait(V,true)}catch(e){}let fams=[];try{fams=fontPlan(V[0]).fams}catch(e){}return[qf('Inter'),...fams.map(qf),'Arial','system-ui','sans-serif'].join(', ')}
/* o: {fam, head, footL, total, only (the page to paint; none = only count), K (pixels per layout unit)} */
function ordPager(o){const PW=1240,PH=1754,M=72,BOT=PH-112,K=o.K||1,only=o.only||0;let x=null,live=null;
 const P={PW,PH,M,CW:PW-2*M,y:0,n:0,x:null,on:false,
  F:(sz,wt)=>`${wt||400} ${sz}px ${o.fam}`,
  FM:sz=>`400 ${sz}px Consolas, Menlo, "DejaVu Sans Mono", monospace, ${o.fam}`,
  page(){if(only&&P.n>=only)throw ORD_PG;P.n++;P.on=only>0&&P.n===only;let c;if(P.on)c=live=cv(Math.round(PW*K),Math.round(PH*K));else c=ORD.nul||(ORD.nul=cv(8,8));
   x=P.x=c.getContext('2d');const k=P.on?K:1;x.setTransform(k,0,0,k,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.direction='ltr';x.textAlign='left';x.textBaseline='alphabetic';
   x.fillStyle='#fff';x.fillRect(0,0,PW,PH);o.head(P,P.n===1);P.foot()},
  foot(){x.fillStyle='#d9d9d9';x.fillRect(M,PH-92,PW-2*M,2);P.t(o.footL||'',M,PH-58,700,{sz:17,col:'#666'});P.t(`Page ${P.n} of ${o.total||'…'}`,PW-M-300,PH-58,300,{sz:17,col:'#666',al:'right'})},
  done(){return{n:P.n,c:live}},
  need(h){if(P.y+h>BOT){P.page();return true}return false},
  /* one line of text in a box [X, X+w]: cut with … when too long; text in Arabic or Hebrew starts on the right */
  t(s,X,Y,w,{sz=20,wt=400,col='#111',al='left'}={}){s=String(s==null?'':s).replace(/\s+/g,' ').trim();if(!s)return 0;x.font=P.F(sz,wt);x.fillStyle=col;const r=ordRtl(s);x.direction=r?'rtl':'ltr';
   let t=s;if(w>0&&x.measureText(t).width>w){const a=Array.from(t);let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi+1)>>1;if(x.measureText(a.slice(0,m).join('')+'…').width<=w)lo=m;else hi=m-1}t=a.slice(0,lo).join('').trimEnd()+'…'}
   const al2=al==='left'&&r?'right':al;x.textAlign=al2;x.fillText(t,al2==='right'?X+(w||0):al2==='center'?X+(w||0)/2:X,Y);const tw=x.measureText(t).width;x.textAlign='left';x.direction='ltr';return tw},
  /* a file name: read from the left, each Arabic or Hebrew part drawn as its own piece so the parts stay in the order of the real name;
     a long name gets smaller letters first, then is cut */
  tf(s,X,Y,w,{sz=16,col='#111'}={}){s=String(s==null?'':s).replace(/\s+/g,' ').trim();if(!s)return 0;
   const ps=s.split(/([\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc](?:[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc_ ]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc])?)/).filter(Boolean),wd=()=>ps.reduce((a,p)=>a+x.measureText(p).width,0);
   let z=sz;x.font=P.FM(z);while(z>11&&wd()>w){z--;x.font=P.FM(z)}x.fillStyle=col;x.direction='ltr';x.textAlign='left';let cx=X;
   for(const p of ps){const pw=x.measureText(p).width;if(cx+pw<=X+w+.5){x.fillText(p,cx,Y);cx+=pw;continue}
    const a=Array.from(p);let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi+1)>>1;if(cx+x.measureText(a.slice(0,m).join('')+'…').width<=X+w)lo=m;else hi=m-1}const t=a.slice(0,lo).join('')+'…';x.fillText(t,cx,Y);cx+=x.measureText(t).width;break}
   return cx-X},
  lines(s,w,sz,wt){x.font=P.F(sz,wt||400);const out=[];for(const para of String(s==null?'':s).split('\n')){const ws=para.split(/\s+/).filter(Boolean);let l='';if(!ws.length){out.push('');continue}
   for(const wd of ws){const q=l?l+' '+wd:wd;if(x.measureText(q).width>w&&l){out.push(l);l=wd}else l=q}if(l)out.push(l)}return out},
  /* a paragraph that may run onto the next page */
  para(s,X,w,{sz=19,lh=28,col='#222',wt=400,max=999}={}){const ls=P.lines(s,w,sz,wt).slice(0,max);for(const l of ls){P.need(lh);P.y+=lh;P.t(l,X,P.y-8,w,{sz,col,wt})}return ls.length},
  h(s){P.need(70);P.y+=44;P.t(s,M,P.y,P.CW,{sz:24,wt:700});P.y+=12;x.fillStyle='#111';x.fillRect(M,P.y,P.CW,2);P.y+=4},
  box(X,Y,w,h,fill,line){if(fill){x.fillStyle=fill;x.fillRect(X,Y,w,h)}if(line){x.strokeStyle=line;x.lineWidth=2;x.strokeRect(X+1,Y+1,w-2,h-2)}},
  /* a table: cols [{t, w, al, wrap (most lines of a long cell), mono (file names, one per line)}]; the title row comes back on every new page;
     a cell {chk:1} is an empty box to tick, {sw:'#hex', t} a colour */
  table(cols,rows,{sz=18,rh=36,foot=null}={}){const X=M,lh=sz+7,hd=()=>{P.y+=rh;P.box(X,P.y-rh+6,P.CW,rh,'#f1f1f1');let cx=X;for(const c of cols){P.t(c.t,cx+8,P.y-6,c.w-16,{sz:sz-2,wt:700,col:'#333',al:c.al||'left'});cx+=c.w}};
   P.need(rh*2+8);hd();
   const cell=(v,cx,c,bold,yb)=>{if(v&&typeof v==='object'){if(v.chk){P.box(cx+(c.w-24)/2,yb-rh+12,24,24,null,'#555')}else if(v.sw){P.box(cx+8,yb-rh+10,22,22,v.sw,'#888');P.t(v.t||'',cx+38,yb-10,c.w-46,{sz})}return}
    P.t(v,cx+8,yb-10,c.w-16,{sz,wt:bold?700:400,al:c.al||'left'})};
   for(const r of rows){const ls=cols.map((c,i)=>{const v=r[i];if(typeof v!=='string')return null;if(c.mono)return v.split('\n').slice(0,3);if(!c.wrap)return null;const a=P.lines(v,c.w-16,sz);if(a.length>c.wrap){a.length=c.wrap;a[c.wrap-1]+=' …'}return a});
    const n=Math.max(1,...ls.map(l=>l?l.length:1)),h=rh+(n-1)*lh;if(P.need(h))hd();const yb=P.y+rh;P.y+=h;x.fillStyle='#e2e2e2';x.fillRect(X,P.y,P.CW,1);let cx=X;
    cols.forEach((c,i)=>{const l=ls[i];if(l)l.forEach((t,k)=>{if(c.mono)P.tf(t,cx+8,yb-10+k*lh,c.w-16,{sz});else P.t(t,cx+8,yb-10+k*lh,c.w-16,{sz,al:c.al||'left'})});else cell(r[i],cx,c,false,yb);cx+=c.w})}
   if(foot){P.need(rh);P.y+=rh;x.fillStyle='#111';x.fillRect(X,P.y-rh+4,P.CW,2);let cx=X;cols.forEach((c,i)=>{cell(foot[i],cx,c,true,P.y);cx+=c.w})}P.y+=6}};
 return P}
/* one run of a paper's layout: counts the pages, and paints page o.only when asked */
function ordPass(draw,d,o){const P=ordPager(o);try{P.page();draw(P,d)}catch(e){if(e!==ORD_PG)throw e}return P.done()}
/* the head of every page: the shop (logo, name, phone) on the left, the paper's title and number on the right */
function ordHead(d){return(P,first)=>{const x=P.x,M=P.M,R=P.PW-M;
 if(!first){P.t(d.shop.name||'',M,64,560,{sz:18,wt:700,col:'#333'});P.t(`${d.title} · No. ${d.no}`,R-520,64,520,{sz:18,col:'#333',al:'right'});x.fillStyle='#111';x.fillRect(M,84,P.CW,2);P.y=96;return}
 let lx=M;if(d.logo){const k=Math.min(200/d.logo.naturalWidth,104/d.logo.naturalHeight,1.5);const w=d.logo.naturalWidth*k,h=d.logo.naturalHeight*k;try{x.drawImage(d.logo,M,58+(104-h)/2,w,h)}catch(e){}lx=M+w+24}
 const sw=R-lx-460;P.t(d.shop.name||'',lx,100,sw,{sz:34,wt:800});P.t([d.shop.phone,d.shop.addr].filter(Boolean).join(' · '),lx,136,sw,{sz:19,col:'#444'});
 P.t(d.title.toUpperCase(),R-440,96,440,{sz:40,wt:800,al:'right'});P.t(`No. ${d.no}`,R-440,132,440,{sz:22,wt:700,col:'#333',al:'right'});P.t(d.date,R-440,162,440,{sz:18,col:'#555',al:'right'});
 x.fillStyle='#111';x.fillRect(M,184,P.CW,3);P.y=196}}
/* the clothes as they look now, one side, fitted in a box, with a caption */
function ordPic(P,sd,X,Y,w,h,cap,marks){const x=P.x,g=G[sd];P.t(cap,X,Y+22,w,{sz:19,wt:700,col:'#333'});const top=Y+32,bh=h-32;P.box(X,top,w,bh,'#f4f3f0');
 if(!g||!P.on)return;const f=Math.min(w/W,bh/H),ox=X+(w-W*f)/2;ordDown(x,comp[sd],W*f,H*f,ox,top);
 if(!marks)return;x.save();x.translate(ox,top);x.scale(f,f);const cy=colY(sd);x.strokeStyle='rgba(29,79,191,.75)';x.lineWidth=2/f;x.setLineDash([7/f,6/f]);x.beginPath();x.moveTo(512-220,cy);x.lineTo(512+220,cy);x.moveTo(512,cy);x.lineTo(512,H-30);x.stroke();x.setLineDash([]);
 for(const m of marks){x.strokeStyle='#1d4fbf';x.lineWidth=2.5/f;x.strokeRect(m.L.x-m.bw/2,m.L.y-m.bh/2,m.bw,m.bh);x.fillStyle='#1d4fbf';x.beginPath();x.arc(m.L.x-m.bw/2,m.L.y-m.bh/2,17/f,0,7);x.fill();
  x.fillStyle='#fff';x.font=`700 ${19/f}px Arial, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(String(m.n),m.L.x-m.bw/2,m.L.y-m.bh/2+1/f)}
 x.restore();x.textAlign='left';x.textBaseline='alphabetic'}
/* what each side is printed with (names and numbers counted on their own) */
function ordPrintLines(o){const d=ordDesign(),out=[];
 for(const sd of['front','back']){const s=d.sides[sd],bd=S.layers.filter(L=>L.visible&&L.side===sd&&ordBindOf(L)),ms=s.ms.map(m=>{let t=pmName(m);if(m==='scr'){const n=o.price.cols[sd]!=null?o.price.cols[sd]:s.auto;t+=` (${n} colour${n===1?'':'s'})`}return t});
  const nm=bd.some(L=>L.bind==='name'),nb=bd.some(L=>L.bind==='number'),how=[...new Set(bd.map(L=>PMSHORT[pmM(L)]||pmName(pmM(L))))].join(', ');
  if(nm||nb)ms.push(`${nm&&nb?'names and numbers':nm?'names':'numbers'} from the team list (${how})`);if(ms.length)out.push([sd==='front'?'Front':'Back',ms.join('; ')])}
 return out}
function ordColours(){const b=S.blk,cs=b?[S.color,b.c2,b.c3].slice(0,b.n):[S.color];return cs.map((c,i)=>({c:String(c||'#000000').toUpperCase(),t:(b?`Panel ${i+1}: `:'')+String(c||'').toUpperCase()+(i===0&&S.colorCode?` (code ${ordStr(S.colorCode,40)})`:'')}))}
/* where each part sits, as on the tech sheet: cm from the collar line and from the centre */
function ordParts(){const out=[];let n=0;
 for(const sd of['front','back']){const g=G[sd],s=g&&+g.s,cy=colY(sd);for(const L of S.layers){if(L.side!==sd||!L.visible)continue;n++;const{bw,bh}=rotBox(L),b=ordBindOf(L);
  let what=L.kind==='image'?'Picture':b?(b==='name'?'Name from the list':'Number from the list')+(L.bindCaps?', capitals':''):`Text “${String(L.text||'').replace(/\s+/g,' ').slice(0,30)}”`;
  if(L.kind==='text')what+=` · ${L.font||''} · ${String(L.color||'').toUpperCase()}`;
  const dx=s?(L.x-512)/s:0,size=s?`${(bw/s).toFixed(1)} × ${(bh/s).toFixed(1)}`+(b&&L.bindMaxW?`, max ${L.bindMaxW}`:''):'—';
  out.push({n,sd,L,bw,bh,what,how:pmTechQ(L,'',s||0),size,top:s?((L.y-bh/2-cy)/s).toFixed(1):'—',ctr:!s?'—':Math.abs(dx)<.3?'centre':`${Math.abs(dx).toFixed(1)} ${(dx>0)===(sd==='front')?'wearer’s left':'wearer’s right'}`})}}
 return out}
/* where a print file goes: its real size, how far its top edge is from the collar line, and its middle from the centre line */
function ordPlace(sd,bx){const g=G[sd],s=g&&+g.s;if(!bx||!s)return'';const top=(bx.y-colY(sd))/s,dx=(bx.x+bx.w/2-512)/s;
 return`${(bx.w/s).toFixed(1)} × ${(bx.h/s).toFixed(1)} cm. Top edge ${Math.abs(top).toFixed(1)} cm ${top<0?'above':'below'} the collar line, `+(Math.abs(dx)<.3?'middle on the centre line.':`middle ${Math.abs(dx).toFixed(1)} cm to the ${(dx>0)===(sd==='front')?'wearer’s left':'wearer’s right'} of the centre line.`)}
/* the file name the app gives a side's print file (Save picture > Front print file) */
function ordPfName(sd){try{const bx=designBox(sd);if(!bx)return'';const s=G[sd]&&G[sd].s;if(!s)return`print-${sd}.png`;let dpi=300,q=dpi/2.54/s;if(bx.w*q*bx.h*q>16e6){q=Math.sqrt(16e6/(bx.w*bx.h));dpi=Math.floor(q*s*2.54)}
 return`print-${sd}-${Math.round(bx.w/s)}x${Math.round(bx.h/s)}cm-${dpi}dpi${PMV.mirror?'-mirrored':''}.png`}catch(e){return''}}
/* everything a paper shows, worked out once (the layout runs once per page) */
function ordDocData(kind){const o=ordClean(JSON.parse(JSON.stringify(ordView()))),sh=ordShop(),r=ordCalc(o,ordDesign()),tq=$('ordDocT').value==='order'?'Order confirmation':'Quote';let blk=[];try{blk=blkNotes()}catch(e){}
 const bound=S.layers.filter(L=>L.visible&&ordBindOf(L)),shared=$('ordShared').checked,files=[];
 if(kind==='job')for(const sd of['front','back']){let bx=null;try{bx=designBox(sd)}catch(e){}if(!bx)continue;const team=bound.some(L=>L.side===sd);files.push({sd,bx,team,per:bound.length>0&&(team||!shared),name:bound.length?`all-pieces-${sd}.png`:ordPfName(sd)})}
 return{kind,o,r,sp:patSpec(),f:fabOf(S.fabric),title:kind==='job'?'Job sheet':tq,no:o.no||'—',date:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),shop:sh,
  pl:o.rows.map((x,i)=>({i,x})).filter(p=>p.x.name||p.x.number),sizes:ordSizesOf(o),parts:ordParts(),prints:ordPrintLines(o),cols:ordColours(),blk,bound:bound.length>0,files,plan:kind==='job'?ordPlan():[],zip:`team-print-files-${ordBase()}.zip`}}
function ordQuoteDraw(P,d){const{o,r,f}=d,c=o.customer,M=P.M,CW=P.CW,F=v=>ordFmt(v,r.dec,r.cur);
 /* customer and dates */
 const y0=P.y+16,cw=CW/2-20;P.t('For',M,y0+24,cw,{sz:17,col:'#666'});P.t(c.name||'—',M,y0+60,cw,{sz:30,wt:700});let yy=y0+92;
 for(const v of[c.phone,c.email])if(v){P.t(v,M,yy,cw,{sz:20,col:'#333'});yy+=30}
 const rx=M+CW/2+20;let ry=y0+24;for(const[k,v]of[['Order date',new Date(o.created||Date.now()).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})],['Ready by',ordDay(c.due)||'to agree'],['Pieces',String(r.qty)]]){P.t(k,rx,ry,200,{sz:17,col:'#666'});P.t(v,rx+200,ry,cw-200,{sz:20,wt:700});ry+=34}
 P.y=Math.max(yy,ry)+10;
 /* the two sides */
 const ph=470;P.need(ph+20);const pw=(CW-24)/2;ordPic(P,'front',M,P.y,pw,ph,'Front');ordPic(P,'back',M+pw+24,P.y,pw,ph,'Back');P.y+=ph+6;
 if(d.pl.length&&d.bound)P.para('The pictures show the first player. Each piece gets its own name and number from the list below.',M,CW,{sz:16,lh:24,col:'#666'});
 /* the clothes */
 P.h('The clothes');const kv=(k,v,sw)=>{const ls=P.lines(v,CW-260,19);P.need(30*ls.length+4);P.y+=30;P.t(k,M,P.y,240,{sz:19,col:'#555'});
  if(sw){let cx=M+260;for(const s of sw){P.box(cx,P.y-20,22,22,s.c,'#888');cx+=30+P.t(s.t,cx+30,P.y,CW-(cx-M)-30,{sz:19})+18}return}
  ls.forEach((l,i)=>{if(i)P.y+=30;P.t(l,M+260,P.y,CW-260,{sz:19})})};
 kv('Clothes',kindLabel(S.type)+(d.sp&&d.sp.size?` · base size ${d.sp.size}`:''));kv('Fabric',f?`${f.name}, ${f.comp}, about ${f.gsm} g/m²`:'—');kv('Colour',null,d.cols);
 if(S.blk&&BLK_LN[S.blk.lay])kv('Panels',`${S.blk.n} colours, ${BLK_LN[S.blk.lay]}`);
 if(d.prints.length)for(const[k,v]of d.prints)kv('Print, '+k.toLowerCase(),v);else kv('Print','—');
 /* sizes */
 P.h('Sizes and quantities');const sz=d.sizes.list.map(([z,n])=>[z,String(n)]);if(d.sizes.none)sz.push(['No size yet',String(d.sizes.none)]);
 if(sz.length){const per=Math.min(sz.length,8),w=Math.floor(CW/per);for(let i=0;i<sz.length;i+=per){P.need(80);const y=P.y+10;sz.slice(i,i+per).forEach(([z,n],k)=>{P.box(M+k*w,y,w-10,64,'#f4f4f4');P.t(z,M+k*w,y+26,w-10,{sz:17,col:'#555',al:'center'});P.t(n,M+k*w,y+56,w-10,{sz:24,wt:700,al:'center'})});P.y=y+70}}
 P.need(40);P.y+=34;P.t(`Total: ${r.qty} piece${r.qty===1?'':'s'}`,M,P.y,CW,{sz:21,wt:700});
 /* team */
 if(d.pl.length){P.h(`Team list (${d.pl.length})`);P.table([{t:'#',w:70},{t:'Name',w:500},{t:'Number',w:160,al:'center'},{t:'Size',w:200,al:'center'},{t:'Pieces',w:166,al:'right'}],
  d.pl.map(p=>[String(p.i+1),p.x.name||'—',p.x.number||'—',p.x.size||'—',String(p.x.qty)]),{sz:18,rh:34})}
 /* prices */
 {const n=r.lines.length+r.setups.length+(r.disc?1:0)+(r.ship?1:0)+(r.tax?1:0)+3;P.need(Math.min(1300,n*36+250))}
 P.h('Price'+(r.cur?` (${r.cur})`:''));const rows=r.lines.map(l=>[l.label,String(l.n),ordFmt(l.each,r.dec),ordFmt(l.a,r.dec)]);
 if(r.disc)rows.push([`Quantity discount, ${r.discFrom} pieces or more (−${r.discPct}%)`,'','','−'+ordFmt(r.disc,r.dec)]);for(const s of r.setups)rows.push([s.label,'','',ordFmt(s.a,r.dec)]);
 if(r.ship)rows.push(['Shipping','','',ordFmt(r.ship,r.dec)]);if(r.tax)rows.push([`Tax (${r.taxPct}%)`,'','',ordFmt(r.tax,r.dec)]);
 if(!rows.length)rows.push(['No prices yet','','','']);
 P.table([{t:'What',w:596,wrap:2},{t:'Pieces',w:140,al:'right'},{t:'Each',w:170,al:'right'},{t:'Amount',w:190,al:'right'}],rows,{sz:18,rh:36,foot:['Total','','',F(r.total)]});
 P.need(120);for(const[k,v,b]of[['One piece, all included',F(r.unit)],[`Deposit to pay now (${r.depPct}%)`,F(r.dep),1],['Left to pay at delivery',F(r.rest)]]){P.y+=34;P.t(k,M+CW-700,P.y,480,{sz:20,wt:b?700:400,col:'#333'});P.t(v,M+CW-220,P.y,220,{sz:20,wt:700,al:'right'})}
 /* notes and signatures */
 if(c.notes){P.h('Notes');P.para(c.notes,M,CW,{sz:19,lh:28})}
 P.need(220);P.y+=60;const sw=(CW-60)/2;for(const[i,t]of[['0','Customer: name, signature and date'],['1',`For ${d.shop.name||'the shop'}: signature and date`]]){const X=M+(+i)*(sw+60);P.x.fillStyle='#111';P.x.fillRect(X,P.y+90,sw,2);P.t(t,X,P.y+120,sw,{sz:17,col:'#555'})}
 P.y+=130;}
function ordJobDraw(P,d){const{o,f}=d,c=o.customer,M=P.M,CW=P.CW,q=d.r.qty;
 /* the most important facts first, big */
 const y0=P.y+14;P.box(M,y0,CW,118,'#f4f4f4');const cw=CW/3;
 [['Ready by',ordDay(c.due)||'not set'],['Pieces',String(q)],['Customer',c.name||'—']].forEach(([k,v],i)=>{P.t(k,M+i*cw+20,y0+38,cw-40,{sz:18,col:'#555'});P.t(v,M+i*cw+20,y0+90,cw-40,{sz:34,wt:800})});P.y=y0+130;
 /* placement pictures with numbers */
 const ph=560,pw=(CW-24)/2,mk=sd=>d.parts.filter(p=>p.sd===sd);P.need(ph+10);ordPic(P,'front',M,P.y,pw,ph,'Front',mk('front'));ordPic(P,'back',M+pw+24,P.y,pw,ph,'Back',mk('back'));P.y+=ph+4;
 P.para('Blue dashed lines: the collar line and the centre. "Top" is from the collar line down to the top of the print. Sizes are real sizes in cm.',M,CW,{sz:16,lh:24,col:'#666'});
 /* the clothes */
 P.h('Clothes');const kv=(k,v)=>{const ls=P.lines(v,CW-240,18);for(let i=0;i<ls.length;i++){P.need(28);P.y+=28;if(!i)P.t(k,M,P.y,220,{sz:18,col:'#555'});P.t(ls[i],M+240,P.y,CW-240,{sz:18})}};
 kv('Clothes',kindLabel(S.type));if(d.sp)kv('Shape',describe(d.sp));kv('Fabric',f?`${f.name}, ${f.comp}, about ${f.gsm} g/m²`:'—');
 kv('Colour',d.cols.map(x=>x.t).join(' · '));for(const l of d.blk)kv('Panels',l);
 /* pieces per size */
 P.h('Pieces per size and colour');const col={sw:d.cols[0].c,t:d.cols.length>1?d.cols.map(x=>x.c).join(' / '):d.cols[0].c};
 const sr=d.sizes.list.map(([z,n])=>[z,col,String(n),{chk:1},{chk:1},{chk:1}]);if(d.sizes.none)sr.push(['No size yet',col,String(d.sizes.none),{chk:1},{chk:1},{chk:1}]);
 if(!sr.length)P.para('No pieces in the order list yet.',M,CW,{sz:18});else P.table([{t:'Size',w:200},{t:'Colour',w:330},{t:'Pieces',w:150,al:'right'},{t:'Printed',w:138,al:'center'},{t:'Checked',w:138,al:'center'},{t:'Packed',w:140,al:'center'}],sr,{sz:19,rh:40,foot:['Total','',String(q),'','','']});
 /* where each print goes and how it is made */
 P.h('Print parts');if(!d.parts.length)P.para('No pictures or text on the clothes yet.',M,CW,{sz:18});
 else P.table([{t:'#',w:44},{t:'Side',w:76},{t:'What',w:330,wrap:3},{t:'How it is made',w:224,wrap:3},{t:'W × H (cm)',w:190},{t:'Top (cm)',w:90,al:'right'},{t:'From centre',w:142,wrap:2}],
  d.parts.map(p=>[String(p.n),p.sd==='front'?'Front':'Back',p.what,String(p.how||''),p.size,p.top,p.ctr]),{sz:16,rh:34});
 /* the files, and where each one goes on the clothes */
 P.h('Print files');if(!d.files.length)P.para('No print files: nothing is printed yet.',M,CW,{sz:18});
 for(const fl of d.files){const bx=d.frames&&d.frames[fl.sd]||fl.bx,where=ordPlace(fl.sd,bx);P.need(where?60:32);P.y+=32;P.t(fl.sd==='front'?'Front':'Back',M,P.y-8,120,{sz:18,col:'#555'});
  if(fl.per)P.t('One PNG file per player, all the same size (file names in the team list)',M+130,P.y-8,CW-130,{sz:18});else P.tf(fl.name,M+130,P.y-8,CW-130,{sz:17});
  if(where){P.y+=26;P.t(where,M+130,P.y-8,CW-130,{sz:16,col:'#555'})}}
 if(d.bound){P.need(32);P.y+=32;P.t('Team',M,P.y-8,120,{sz:18,col:'#555'});P.tf(d.zip,M+130,P.y-8,CW-130,{sz:17});P.need(26);P.y+=26;P.t('All the PNG files and roster.csv (the list of players and their files).',M+130,P.y-8,CW-130,{sz:16,col:'#555'})}
 /* team, with a box to tick when packed */
 if(d.pl.length){P.h(`Team list (${d.pl.length})`);
  P.table([{t:'#',w:50},{t:'Name',w:270},{t:'No.',w:70,al:'center'},{t:'Size',w:90,al:'center'},{t:'Pcs',w:60,al:'right'},{t:'Print file',w:446,mono:1},{t:'Packed',w:110,al:'center'}],
   d.pl.map(p=>{const fl=d.plan[p.i]||{};return[String(p.i+1),p.x.name||'—',p.x.number||'—',p.x.size||'—',String(p.x.qty),[fl.front,fl.back].filter(f=>f&&!/^all-pieces-/.test(f)).join('\n')||'—',{chk:1}]}),{sz:16,rh:34})}
 /* packing */
 P.h('Packing');const pn=[`Label each bag with order ${d.no}${c.name?' and '+c.name:''}.`];if(d.pl.length)pn.push('Pack the team in the order of the list; check each name and number against it before packing.');
 for(const t of pn)P.para('• '+t,M,CW,{sz:18,lh:28});if(c.notes){P.need(40);P.y+=10;P.para('Notes from the order: '+c.notes,M,CW,{sz:18,lh:28})}
 P.need(160);P.y+=24;P.t('Notes from the workshop',M,P.y,CW,{sz:17,col:'#666'});for(let i=0;i<4;i++){P.y+=34;P.x.fillStyle='#ccc';P.x.fillRect(M,P.y,CW,1)}P.y+=10}
/* makes the quote ('quote') or the job sheet ('job') as a PDF */
async function ordDocGo(kind){if(ORD.busy)return;commit();const msg=$('ordSMsg'),job=ordJobStart('Getting the PDF ready…');msg.textContent='';
 try{const d=ordDocData(kind),strs=[d.shop.name,d.shop.phone,d.shop.addr,d.o.customer.name,d.o.customer.notes,d.o.no,d.r.cur,...d.o.rows.map(r=>r.name+' '+r.note),...d.parts.map(p=>p.what)];
  const[J,fam,logo]=await Promise.all([lib('pdf'),ordDocFont(strs),ordLogoImg(d.shop.logo)]);
  if(!(await fontsReady(S.layers,true)))console.warn('order: some fonts not ready');
  if(job.cancel)throw new Error('stop');
  /* the job sheet says how big the team's files are and where they go: the same frame the ZIP uses */
  if(kind==='job'&&d.bound){const sides=d.files.filter(f=>f.team).map(f=>f.sd),pl=ordPlayers();if(sides.length&&pl.length){ordProg(0,'Measuring the names…');d.frames=await ordFrames(pl,sides,job)}}
  for(const sd of['front','back'])if(G[sd])compose(sd);
  const draw=kind==='job'?ordJobDraw:ordQuoteDraw,opt={fam,head:ordHead({...d,logo}),footL:[d.shop.name,d.shop.phone].filter(Boolean).join(' · ')||`${d.title} ${d.no}`};
  const total=ordPass(draw,d,opt).n,K=(matchMedia('(pointer:coarse)').matches||navigator.deviceMemory&&navigator.deviceMemory<=4)?1:1.5;
  const doc=new J.jsPDF({unit:'mm',format:'a4',orientation:'portrait',compress:true});let made=0;
  for(let i=1;i<=total;i++){ordProg((i-1)/total,`Page ${i} of ${total}…`);await ordTick();if(job.cancel)throw new Error('stop');
   const c=ordPass(draw,d,{...opt,total,only:i,K}).c;if(!c)continue;if(made++)doc.addPage('a4','portrait');doc.addImage(c,'PNG',0,0,210,297,undefined,'FAST');c.width=c.height=0}
  if(!made)throw new Error('no pages');ordProg(1,'Saving the PDF…');await ordTick();
  const nm=`${kind==='job'?'job-sheet':d.title==='Quote'?'quote':'order-confirmation'}-${ordBase()}.pdf`;await saveBlob(nm,doc.output('blob'));
  msg.textContent=`Made ${nm} (${made} page${made===1?'':'s'}).`+(d.r.qty?'':' The order list is empty, so there are no pieces on it yet.')}
 catch(e){if(job.cancel||e&&e.message==='stop')msg.textContent='Stopped. No PDF was saved.';else{console.error(e);msg.textContent='Could not make the PDF. '+(e&&/load|script|network/i.test(String(e.message))?'The PDF maker did not load.':'Please try again.')}}
 finally{ordJobEnd(job);dirty('front');dirty('back')}}
