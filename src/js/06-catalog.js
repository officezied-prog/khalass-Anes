/* ---------- catalog: my product codes (list, CSV import / export), EAN / UPC check digits, GS1 Digital Link ----------
   Codes live in codeMap() (localStorage CODEKEY) as {code: {n: name, t: garment tag text (TS1)}}.
   Shop barcodes are stored in one form: EAN-13 (UPC-A gets a leading 0), EAN-8, or GTIN-14, so 0-padded and short forms match.
   Text read from codes or CSV files is untrusted: it is shown with textContent only and web links are never opened. */
const CAT_MAX=2000,CAT_MR=[['chest',15,150,'Chest'],['length',20,200,'Length'],['shoulder',10,150,'Shoulder width'],['sleeve',0,150,'Sleeve length']];
const CAT_COLS={code:'code',barcode:'code',gtin:'code',ean:'code',upc:'code',sku:'code',productcode:'code',name:'name',title:'name',kind:'kind',type:'kind',garment:'kind',size:'size',chest:'chest',length:'length',shoulder:'shoulder',sleeve:'sleeve',fabric:'fabric',colour:'colour',color:'colour',tag:'tag',ts:'tag',teestudiotag:'tag'};
const CAT_FMT={qrcode:'QR',datamatrix:'Data Matrix',code128:'Code 128',code39:'Code 39',code93:'Code 93',codabar:'Codabar',itf:'ITF',aztec:'Aztec',pdf417:'PDF417',ean13:'EAN-13',ean8:'EAN-8',upca:'UPC-A',upce:'UPC-E'};
const catHas=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
/* GS1 check digit of the digits before it (weights 3,1,3… from the right) */
function catChk(b){let t=0;for(let i=b.length-1,w=3;i>=0;i--,w=4-w)t+=(+b[i])*w;return(10-t%10)%10}
const catGtinOk=s=>/^\d{7,14}$/.test(s)&&catChk(s.slice(0,-1))===+s.slice(-1);
/* one stored form per product: EAN-8 (8 digits), EAN-13 (13; UPC-A gets a leading 0) or GTIN-14 */
function catGtinKey(g){const z=String(g).padStart(14,'0');return z.startsWith('000000')?z.slice(6):z[0]==='0'?z.slice(1):z}
/* UPC-E (6, 7 or 8 digits) → UPC-A with its check digit, or null */
function catUpcE(s){let n='0',d,c=null;
 if(/^\d{6}$/.test(s))d=s;else if(/^[01]\d{6}$/.test(s)){n=s[0];d=s.slice(1)}else if(/^[01]\d{7}$/.test(s)){n=s[0];d=s.slice(1,7);c=s[7]}else return null;
 const e=d[5],m=e<'3'?d.slice(0,2)+e+'0000'+d.slice(2,5):e==='3'?d.slice(0,3)+'00000'+d.slice(3,5):e==='4'?d.slice(0,4)+'00000'+d[4]:d.slice(0,5)+'0000'+e;
 const b=n+m,k=catChk(b);return c!=null&&+c!==k?null:b+k}
function catClean(v,n){return String(v==null?'':v).replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g,'').trim().slice(0,n)}
/* a garment name for a tag: no control or direction-override characters, at most 24 UTF-16 units, no broken surrogate pairs */
function catName(v){let a=Array.from(String(v==null?'':v).replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g,' ').replace(/\s+/g,' ').trim()).filter(c=>!/^[\ud800-\udfff]$/.test(c));
 while(a.join('').length>24)a.pop();return a.join('').trim()}
/* GTIN, batch and serial from a GS1 link or element string */
function catAi(o,g,lot,ser){const z=String(g).padStart(14,'0'),dec=v=>{try{return decodeURIComponent(v)}catch(e){return v}};o.gtin=z;o.key=catGtinOk(z)?catGtinKey(z):'';
 if(lot)o.lot=catClean(dec(lot),20);if(ser)o.serial=catClean(dec(ser),20)}
/* what a scanned or typed text is: tag (garment tag, TS1), link (GS1 Digital Link), gs1 (GS1 element string), gtin (EAN/UPC/GTIN), bad (wrong check digit), text, empty.
   key = the form used to store and look up the code; alt = other possible forms (an 8-digit number typed without its format) */
function catParse(raw,fmt){const f=String(fmt||'').toLowerCase().replace(/[^a-z0-9]/g,''),t=String(raw==null?'':raw).slice(0,4000).replace(/^[\s﻿]+|\s+$/g,'');
 const o={type:'text',raw:t,key:t.slice(0,120),alt:[],fmt:f};
 if(!t||t==='__proto__'){o.type='empty';o.key='';return o}
 const tg=readTag(t);if(tg){o.type='tag';o.tag=tg;o.key='';return o}
 /* digits written in groups ("5 901234 123457", "400-6381-333931") are read without the spaces and dashes, on every side (scan, typed, CSV, stored) */
 if(/^\d[\d \u00a0-]*\d$/.test(t)&&/[ \u00a0-]/.test(t)){const d=t.replace(/[ \u00a0-]/g,'');if(d.length>=7&&d.length<=14)return catParse(d,fmt)}
 if(/^https?:\/\//i.test(t)){let u=null;try{u=new URL(t)}catch(e){}
  if(u){o.host=catClean(u.hostname,80);const mm=u.pathname.match(/\/01\/(\d{12,14}|\d{8})(?=\/|$)(?:\/22\/[^/]+)?(?:\/10\/([^/]+))?(?:\/21\/([^/]+))?/);
   if(mm){o.type='link';catAi(o,mm[1],mm[2],mm[3]);let ts=null;try{ts=u.searchParams.get('ts')}catch(e){}const tt=ts&&readTag(ts.trim());if(tt)o.tag=tt;if(!o.key&&!o.tag)o.type='bad'}}
  return o}
 const e=t.replace(/^\](?:d2|C1|Q3|e0|J1)/,''),mb=e.match(/^\(01\)\s?(\d{14})/);
 if(mb){o.type='gs1';const lot=e.match(/\(10\)\s?([^(\x1d]{1,20})/),ser=e.match(/\(21\)\s?([^(\x1d]{1,20})/);catAi(o,mb[1],lot&&lot[1],ser&&ser[1]);if(!o.key)o.type='bad';return o}
 const mr=e.match(/^01(\d{14})/);
 if(mr&&catGtinOk(mr[1])){o.type='gs1';let r=e.slice(16),lot=null,ser=null;
  while(r){r=r.replace(/^\x1d+/,'');const ai=r.slice(0,2);if(/^1[1-7]$/.test(ai)){r=r.slice(8);continue}
   if(ai==='10'||ai==='21'){const j=r.indexOf('\x1d'),v=j<0?r.slice(2):r.slice(2,j);if(ai==='10')lot=v;else ser=v;r=j<0?'':r.slice(j);continue}break}
  catAi(o,mr[1],lot,ser);return o}
 if(/^\d+$/.test(t)&&t.length<=14){const L=t.length,c=[];
  if(f==='upce'){const a=catUpcE(t)||(L>=12&&catGtinOk(t)?t:null);if(a)c.push(a)}
  else{if(L>=7&&catGtinOk(t))c.push(t);if(L===8&&f!=='ean8'){const a=catUpcE(t);if(a)c.push(a)}}
  if(c.length){o.type='gtin';o.gtin=c[0].padStart(14,'0');o.key=catGtinKey(c[0]);o.alt=c.slice(1).map(catGtinKey).filter(k=>k!==o.key);
   o.sym=f==='upce'?'UPC-E':o.key.length===8?'EAN-8':o.key.length===14?'GTIN-14':o.key[0]==='0'&&f!=='ean13'?'UPC-A':'EAN-13';
   o.show=o.sym==='UPC-E'?t:o.sym==='UPC-A'?o.key.slice(1):o.key;return o}
  if(/^(ean|upc|gtin)/.test(f)||(f==='itf'&&L===14)||(!f&&L>=12)){o.type='bad';o.key='';return o}}
 return o}
function catGet(m,k){const e=m&&catHas(m,k)?m[k]:null;return e&&typeof e==='object'&&typeof e.t==='string'?e:null}
function catSave(m){try{localStorage.setItem(CODEKEY,JSON.stringify(m));return true}catch(e){return false}}
/* the linked entry for a parsed code, in any of its forms (also codes saved before this version, stored as read).
   A number that fails the barcode check ('bad') is looked up as written: it may be a plain code linked from a Code 128 or QR scan. */
function catFind(p,m){if(!p)return null;m=m||codeMap();const rk=String(p.raw||'').slice(0,120),ks=p.key?[p.key,...p.alt]:p.type==='bad'&&rk?[rk]:null;if(!ks)return null;
 for(const k of ks){const e=catGet(m,k);if(e)return{k,e}}
 const er=catGet(m,rk);if(er)return{k:rk,e:er};
 for(const k of Object.keys(m)){const e=catGet(m,k);if(!e)continue;const q=catParse(k,''),qk=q.key?[q.key,...q.alt]:q.type==='bad'?[q.raw.slice(0,120)]:[];if(qk.some(x=>ks.includes(x)))return{k,e}}
 return null}
/* link a code (its stored form) to a garment; returns true or a message */
function catLink(key,name,t){const m=codeMap();if(t==null){try{t=tagText(name)}catch(e){return'Could not make the tag for this garment.'}}
 const old=catFind(catParse(key,''),m);if(old&&old.k!==key)delete m[old.k];
 if(!catGet(m,key)&&Object.keys(m).length>=CAT_MAX)return`The list is full (${CAT_MAX} codes). Delete some codes in "My product codes" first.`;
 m[key]={n:name,t};return catSave(m)?true:'Could not save: the browser storage is full.'}
function catExtra(p){return(p.lot?', batch '+p.lot:'')+(p.serial?', serial '+p.serial:'')}
/* plain words for what was read (always shown with textContent) */
function catWhat(p){const fm=CAT_FMT[p.fmt]||'';
 if(p.type==='gtin')return`a shop barcode (${p.sym} ${p.show})`;
 if(p.type==='link')return`a GS1 web link for product ${p.key||p.gtin}${catExtra(p)}${p.host?' on '+p.host:''} (the link was not opened)`;
 if(p.type==='gs1')return`a GS1 code for product ${p.key||p.gtin}${catExtra(p)}`;
 if(p.type==='bad')return`a barcode ("${p.raw.slice(0,40)}")`;
 if(p.host)return`a web address on ${p.host} (it was not opened)`;
 return`a ${fm?fm+' ':''}code ("${p.raw.slice(0,60)}")`}
/* scanned codes → a garment tag (QR, or a GS1 link that carries one), a linked code, an unknown code, or a misread barcode */
function catResolve(codes){const ps=(codes||[]).map(c=>catParse(c&&c.text,c&&c.format));
 const p=ps.find(q=>q.type==='tag')||ps.find(q=>q.type==='link'&&q.tag);
 if(p)return{tag:p.tag,p,via:p.type==='tag'?'its QR tag':'the garment tag in its GS1 web link (the link was not opened)'};
 const m=codeMap();
 for(const q of ps){const hit=catFind(q,m),tag=hit&&readTag(hit.e.t);if(tag)return{tag,p:q,via:q.type==='text'?'the code you linked':'the barcode you linked'}}
 const q=ps.find(q=>q.key&&/^(gtin|link|gs1)$/.test(q.type))||ps.find(q=>q.key&&q.type==='text');if(q)return{p:q};
 const b=ps.find(q=>q.type==='bad');if(b)return{p:b,bad:true};
 return{}}
function catApply(r){const tag=r.tag;applyTag(tag,tag.name&&!kinds.some(k=>k.name===tag.name)?tag.name:null);
 const p=r.p&&(r.p.type==='gtin'||r.p.type==='link'||r.p.type==='gs1')&&r.p.key?r.p:null;
 return`Opened ${tag.name?'"'+tag.name+'"':'the garment'} from ${r.via}: ${describe(tag.spec)}.`+(p?` Product number ${p.show||p.key}${catExtra(p)}.`:'')}
/* used by the scan handler: returns {done, msg}; shows the "Link this code" button for an unknown code */
function catRoute(codes){const r=catResolve(codes);
 if(r.tag)return{done:true,msg:catApply(r)};
 if(r.bad)return{done:false,msg:`Found ${catWhat(r.p)}, but its numbers do not add up, so it was probably misread. Try a closer, sharper photo. `};
 if(r.p){lastCode=r.p.key;$('linkCode').hidden=false;
  return{done:false,msg:`Found ${catWhat(r.p)}. ${r.p.type==='text'?'It has no garment data.':'It is only a product number.'} You can link it to the clothes on screen, or photograph the size or care label. `}}
 return{done:false,msg:''}}
/* the tag text of any garment, made by the app's own tagText() */
function catTagFor(name,sp,fab,col){const k=[S.spec,S.fabric,S.color];try{S.spec=sp;S.fabric=fab||'';S.color=col||'#';return tagText(name)}finally{S.spec=k[0];S.fabric=k[1];S.color=k[2]}}
let catPO=null;
function catKindOf(sp){if(!sp)return'custom';const ok=Object.keys(OPT);
 if(!catPO){catPO=new Map();for(const t in PRE){const ps=presetSpec(t),k=ok.map(o=>ps[o]).join('|');if(!catPO.has(k))catPO.set(k,t)}}
 return catPO.get(ok.map(o=>sp[o]).join('|'))||'custom'}
const catLow=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
function catKindIn(v){const x=catLow(v);if(!x)return null;if(x==='custom'||x==='myshape')return'custom';return Object.keys(PRE).find(k=>catLow(k)===x||catLow(PRE[k].name)===x)||null}
function catSizeIn(v){let x=catLow(v);x={'2xl':'xxl','xxxl':'3xl'}[x]||x;return SIZES.find(z=>catLow(z)===x)||null}
function catNum(v){let s=String(v).replace(/\s*cm$/i,'').trim();if(/^\d+,\d+$/.test(s))s=s.replace(',','.');return/^\d+(?:\.\d+)?$/.test(s)?+s:NaN}
function catFabIn(v){const x=String(v).trim().toLowerCase(),f=fabOf(x)||FABRICS.find(f=>String(f.name).toLowerCase()===x);return f&&/^[a-z0-9]{2,16}$/.test(f.id)?f.id:null}
function catColIn(v){const s=String(v).trim();if(/^#?[0-9a-f]{6}$/i.test(s))return'#'+s.replace('#','').toLowerCase();const w=SW.find(c=>c[1].toLowerCase()===s.toLowerCase());return w?w[0]:null}
/* CSV: quotes, "" inside quotes, commas inside quotes, CRLF / LF / CR; the separator (, ; or tab) is taken from the first row */
function catCSV(s){s=String(s).replace(/^﻿/,'');const nl=s.search(/[\r\n]/),first=nl<0?s:s.slice(0,nl),cnt=c=>first.split(c).length-1;
 let d=',';for(const c of[';','\t'])if(cnt(c)>cnt(d))d=c;
 const rows=[];let row=[],f='',q=false;
 for(let i=0;i<s.length;i++){const c=s[i];
  if(q){if(c==='"'){if(s[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"'&&f==='')q=true;
  else if(c===d){row.push(f);f=''}
  else if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}
  else f+=c}
 if(f!==''||row.length)rows.push([...row,f]);return rows}
/* UTF-8, UTF-16 (with BOM), or the Windows encoding Excel uses for "CSV (comma delimited)" */
function catDecode(buf){const u=new Uint8Array(buf);
 if(u[0]===0xFF&&u[1]===0xFE)return new TextDecoder('utf-16le').decode(u);
 if(u[0]===0xFE&&u[1]===0xFF)return new TextDecoder('utf-16be').decode(u);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){return new TextDecoder('windows-1252').decode(u)}}
function catCol(h){const k=String(h).replace(/^﻿/,'').replace(/\(.*?\)/g,'').toLowerCase().replace(/[^a-z]/g,'');return catHas(CAT_COLS,k)?CAT_COLS[k]:null}
/* one CSV cell; a leading = + - @ gets a ' so spreadsheets do not run it as a formula */
function catCell(v){let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return/[",;\r\n\t]|^\s|\s$/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
/* one CSV row → {key, n, t, warn} or a message saying what is wrong.
   known(key): the code is already in the list. A 12-14 digit number that fails the barcode check is kept as a plain code
   (numeric Code 128 / QR codes, lists saved on another device), with a warning when it is new and the row has no garment tag. */
function catRow(o,known){const g=k=>String(o[k]==null?'':o[k]).trim().replace(/^'(?=[=+\-@])/,'');
 const code=g('code');if(!code)return'there is no code';
 if(/^\d+(?:[.,]\d+)?e\+?\d+$/i.test(code))return`the code "${catClean(code,20)}" was shortened by a spreadsheet. Format the code column as Text, type the full numbers again and save`;
 const p=catParse(code,'');let warn='';
 if(p.type==='bad'){const rk=p.raw.slice(0,120);
  if(!(known&&known(rk))){if(!/^\d{12,14}$/.test(rk))return`the last digit of barcode ${catClean(code,20)} does not match (typing mistake?)`;
   if(!g('tag'))warn=`the last digit of ${rk} does not match a shop barcode (EAN or UPC), so it was saved as a plain code. If it is printed under a shop barcode, check it for a typing mistake`}
  p.type='text';p.key=rk}
 if(p.type==='tag'||!p.key)return`the code "${catClean(code,20)}" cannot be used`;
 let base=null;const tg=g('tag');
 if(tg){base=readTag(tg);if(!base)return'the tag column must hold the text of a garment QR tag made by this app (it starts with TS1|)'}else if(p.tag)base=p.tag;
 let kind=null;const kd=g('kind');if(kd){kind=catKindIn(kd);if(!kind)return`the kind "${catClean(kd,24)}" is unknown (see "How the CSV list works")`}
 let size=null;const sz=g('size');if(sz){size=catSizeIn(sz);if(!size)return`the size "${catClean(sz,12)}" is unknown (use ${SIZES.join(', ')})`}
 const mv={};for(const[k,a,b,lab]of CAT_MR){const v=g(k);if(v==='')continue;const x=catNum(v);if(!(x>=a&&x<=b))return`${lab} "${catClean(v,12)}" must be a number of cm from ${a} to ${b}`;mv[k]=x}
 let fab='';const fv=g('fabric');if(fv){fab=catFabIn(fv);if(!fab)return`the fabric "${catClean(fv,24)}" is unknown (see "How the CSV list works")`}else if(base&&base.fabric&&fabOf(base.fabric))fab=base.fabric;
 let col='';const cl=g('colour');if(cl){col=catColIn(cl);if(!col)return`the colour "${catClean(cl,16)}" must look like #19191b`}else if(base&&base.color)col=base.color;
 let sp;
 if(base){let s={...base.spec,m:{...base.spec.m}};
  if(size&&size!==s.size)s=gradeSpec(s,size);
  if(kind&&kind!=='custom'){const ps=presetSpec(kind,s.size);if(Object.keys(OPT).some(k=>s[k]!==ps[k])){for(const k in OPT)s[k]=ps[k];s.m={...ps.m}}}
  for(const k in mv)if(mv[k]!==+base.spec.m[k])s.m[k]=mv[k];
  sp=normSpec(s)}
 else sp=normSpec({size:size||'M',m:mv},kind&&kind!=='custom'?kind:undefined);
 const name=catName(g('name'))||catName(base&&base.name)||(kind&&PRE[kind]?PRE[kind].name:'My shape');
 let t;try{t=catTagFor(name,sp,fab,col)}catch(e){return'this row could not be turned into a tag'}
 return{key:p.key,n:name,t,warn}}
/* merge a CSV list into the saved codes; returns {msg, errs} or {err, errs} */
function catImport(text){const all=catCSV(text),rows=[];for(let i=0;i<all.length;i++)if(all[i].some(c=>c.trim()!==''))rows.push([all[i],i+1]);
 if(!rows.length)return{err:'The file is empty.'};
 const H=rows[0][0].map(catCol);
 if(!H.includes('code'))return{err:'The first row must name the columns, for example: code,name,kind,size,chest,length,shoulder,sleeve,fabric,colour. A column named "code" is needed.'};
 const m=codeMap(),idx=new Map(),seen=new Set(),errs=[];let add=0,upd=0,full=0;
 for(const k of Object.keys(m)){if(!catGet(m,k)){delete m[k];continue}const q=catParse(k,''),ck=q.key||(q.type==='bad'?q.raw.slice(0,120):'')||k;if(!idx.has(ck))idx.set(ck,k)}
 let n=Object.keys(m).length;const last=Math.min(rows.length,5001);
 for(let i=1;i<last;i++){const[cells,ln]=rows[i],o={};H.forEach((h,j)=>{if(h&&o[h]===undefined)o[h]=cells[j]==null?'':cells[j]});
  const r=catRow(o,k=>idx.has(k));if(typeof r==='string'){errs.push(`Row ${ln}: ${r}.`);continue}
  if(seen.has(r.key)){if(catGet(m,r.key)){m[r.key]={n:r.n,t:r.t};errs.push(`Row ${ln}: code ${r.key} is in the file twice; this later row is used.`)}continue}
  seen.add(r.key);const old=idx.get(r.key);
  if(old!==undefined){if(old!==r.key)delete m[old];m[r.key]={n:r.n,t:r.t};idx.set(r.key,r.key);upd++}
  else if(n>=CAT_MAX)full++;
  else{m[r.key]={n:r.n,t:r.t};idx.set(r.key,r.key);n++;add++;if(r.warn)errs.push(`Row ${ln}: ${r.warn}.`)}}
 if(rows.length>5001)errs.push('Only the first 5000 rows were read.');
 if(!add&&!upd)return{err:full?`Nothing was added: the list is full (${CAT_MAX} codes).`:errs.length?'No codes were imported. What to fix:':'No codes were found in the file.',errs};
 if(!catSave(m))return{err:'The browser storage is full, so nothing was imported. Delete some codes or saved kinds of clothes and try again.'};
 return{msg:`Imported ${add} new code${add===1?'':'s'}, updated ${upd}.`+(full?` ${full} could not be added: the list is full (${CAT_MAX} codes).`:'')+(errs.length?` ${errs.length} row${errs.length===1?'':'s'} to check:`:''),errs}}
function catSay(t,errs){$('catMsg').textContent=t||'';const u=$('catErrs');u.replaceChildren();if(!errs)return;
 for(const s of errs.slice(0,15)){const li=document.createElement('li');li.textContent=s;u.append(li)}
 if(errs.length>15){const li=document.createElement('li');li.textContent=`…and ${errs.length-15} more.`;u.append(li)}}
function catRender(){const m=codeMap(),keys=Object.keys(m).filter(k=>catGet(m,k)),q=$('catFind').value.trim().toLowerCase(),list=$('catList');list.replaceChildren();
 keys.sort((a,b)=>String(m[a].n||'').localeCompare(String(m[b].n||''))||(a<b?-1:a>b?1:0));
 const sel=q?keys.filter(k=>k.toLowerCase().includes(q)||String(m[k].n||'').toLowerCase().includes(q)):keys;
 $('catCount').textContent=keys.length?`${keys.length} of ${CAT_MAX} codes linked`+(q?` · ${sel.length} found`:''):'No codes linked yet.';
 $('catFindBox').hidden=keys.length<6&&!q;$('catExp').disabled=!keys.length;
 for(const k of sel.slice(0,300)){const e=m[k],r=readTag(e.t),li=document.createElement('li'),kd=r?catKindOf(r.spec):'';
  const dot=document.createElement('span');dot.className='dot';dot.setAttribute('aria-hidden','true');if(r&&r.color)dot.style.background=r.color;else dot.classList.add('none');
  const cc=document.createElement('span');cc.className='cc';cc.textContent=k;
  const cn=document.createElement('span');cn.className='cn';
  cn.textContent=[catClean(e.n,40)||(r&&r.name)||'',r?(PRE[kd]?PRE[kd].name:'My shape'):'Cannot be read',r?'size '+r.spec.size:'',r&&r.fabric&&fabOf(r.fabric)?fabOf(r.fabric).name:''].filter(Boolean).join(' · ');
  const op=document.createElement('button');op.type='button';op.textContent='Open';op.setAttribute('aria-label','Open the garment of code '+k);op.disabled=!r;
  op.onclick=()=>{const tag=readTag(e.t);if(!tag)return;const msg=catApply({tag,p:null,via:'your product codes'});catClose();$('scanMsg').textContent=msg;toast('Opened '+(tag.name?'"'+tag.name+'"':'the garment'))};
  const del=document.createElement('button');del.type='button';del.textContent='Delete';del.setAttribute('aria-label','Delete code '+k);
  del.onclick=()=>{if(!del.classList.contains('sure')){del.classList.add('sure');del.textContent='Delete?';del.setAttribute('aria-label','Press again to delete code '+k);
    setTimeout(()=>{if(del.isConnected){del.classList.remove('sure');del.textContent='Delete';del.setAttribute('aria-label','Delete code '+k)}},3000);return}
   const mm=codeMap();if(catHas(mm,k))delete mm[k];if(!catSave(mm)){catSay('Could not save the change: the browser storage is full.');return}
   catRender();catSay('Deleted code '+k+'.');($('catFindBox').hidden?$('catCode'):$('catFind')).focus()};
  li.append(dot,cc,cn,op,del);list.append(li)}
 if(sel.length>300){const li=document.createElement('li');li.className='note';li.textContent=`Showing 300 of ${sel.length}. Type in "Find" to narrow the list.`;list.append(li)}}
function catHelp(){const b=$('catHelpBody');if(b.childElementCount)return;const P=t=>{const p=document.createElement('p');p.textContent=t;b.append(p)};
 P('The first row names the columns: code, name, kind, size, chest, length, shoulder, sleeve, fabric, colour. Only code is needed; empty cells get the usual values for that kind and size. Instead of the other columns you can give a tag column with the text of a garment QR tag made by this app (it starts with TS1|). Commas, semicolons or tabs between columns all work.');
 P('kind: custom, '+Object.keys(PRE).join(', ')+' (the names on the buttons work too, like Hoodie).');
 P('size: '+SIZES.join(', ')+'.');
 P('chest, length, shoulder, sleeve: flat measurements in cm. '+CAT_MR.map(r=>`${r[0]} ${r[1]}–${r[2]}`).join(', ')+'.');
 P('fabric: '+FABRICS.map(f=>f.id).join(', ')+'.');
 P('colour: a colour code like #19191b, or a swatch name: '+SW.map(s=>s[1]).join(', ')+'.');
 P('Barcodes: EAN-13, EAN-8, UPC-A and UPC-E numbers are checked with their last digit, and found with or without leading zeros. Spaces and dashes between the digits are ignored. A 12 to 14 digit number that fails the check is saved as a plain code, with a warning. A GS1 web link (…/01/ and 14 digits) is read for its product number and is never opened. Up to '+CAT_MAX+' codes.');
 P('Excel: format the code column as Text before typing barcodes. Otherwise long numbers turn into 5.9E+12 and the codes are lost.')}
function catOpenDlg(){catHelp();catSay('');$('catName').placeholder=catName(kindLabel(S.type))||'My shape';catRender();$('catDlg').hidden=false;$('catCode').focus()}
function catClose(){if($('catDlg').hidden)return;$('catDlg').hidden=true;$('catBtn').focus()}
$('catBtn').onclick=catOpenDlg;
$('catClose').onclick=catClose;
$('catDlg').addEventListener('click',e=>{if(e.target===$('catDlg'))catClose()});
/* keys stay inside the dialog (so Delete or Ctrl+Z do not reach the design behind it); Tab cycles inside; Escape closes */
$('catDlg').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();catClose();return}
 if(e.key==='Tab'){const f=[...$('catDlg').querySelectorAll('button,input,summary')].filter(el=>!el.disabled&&el.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];
  if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
document.addEventListener('keydown',e=>{const d=$('catDlg');if(d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();catClose()}else if(e.key==='Tab'){e.preventDefault();$('catCode').focus()}});
$('catFind').addEventListener('input',catRender);
$('catCode').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('catOpen').click()}});
$('catOpen').onclick=()=>{const r=catResolve([{format:'',text:$('catCode').value}]);
 if(r.tag){const msg=catApply(r);catClose();$('scanMsg').textContent=msg;toast('Opened '+(r.tag.name?'"'+r.tag.name+'"':'the garment'));return}
 if(!r.p){catSay('Type or paste a barcode number, or the text read from a code.');return}
 if(r.bad){catSay(`The numbers of ${catWhat(r.p)} do not add up. Check for a typing mistake.`);return}
 catSay(`Found ${catWhat(r.p)}. It is not linked yet: press "Link to the clothes on screen" to link it to the garment you see now.`)};
$('catAdd').onclick=()=>{const p=catParse($('catCode').value,'');
 if(p.type==='empty'){catSay('Type or paste a barcode number first.');$('catCode').focus();return}
 if(p.type==='tag'){catSay('This is a garment QR tag: it already holds the garment. Press "Open this code".');return}
 if(p.type==='bad'){if(!catFind(p)){catSay('The last digit of this barcode number does not match. Check for a typing mistake.');return}p.type='text';p.key=p.raw.slice(0,120)}
 if(!p.key){catSay('This code cannot be linked.');return}
 const name=catName($('catName').value)||catName(kindLabel(S.type))||'My shape',r=catLink(p.key,name);
 if(r!==true){catSay(r);return}
 $('catCode').value='';catRender();catSay(`Linked ${catWhat(p)} to "${name}". Scanning it opens this garment with its measurements, fabric and colour.`);$('catCode').focus()};
$('catImp').onclick=()=>$('catFile').click();
$('catFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 if(f.size>2e6){catSay('That file is too big (over 2 MB). Split the list into smaller files.');return}
 let text;try{text=catDecode(await f.arrayBuffer())}catch(err){catSay('Could not read that file.');return}
 const r=catImport(text);catRender();if(r.err){catSay(r.err,r.errs);return}catSay(r.msg,r.errs)});
$('catExp').onclick=async()=>{const m=codeMap(),keys=Object.keys(m).filter(k=>catGet(m,k));if(!keys.length){catSay('There are no codes to save yet.');return}
 const lines=['code,name,kind,size,chest,length,shoulder,sleeve,fabric,colour,tag'];
 for(const k of keys){const e=m[k],r=readTag(e.t),nm=catClean(e.n,40)||(r&&r.name)||'';
  lines.push((r?[k,nm,catKindOf(r.spec),r.spec.size,r.spec.m.chest,r.spec.m.length,r.spec.m.shoulder,r.spec.m.sleeve,r.fabric&&fabOf(r.fabric)?r.fabric:'',r.color||'',e.t]:[k,nm,'','','','','','','','',e.t]).map(catCell).join(','))}
 await saveBlob('product-codes.csv',new Blob(['﻿'+lines.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))};
/* the scan area's "Link this code" button: stores the code in its checked form, up to CAT_MAX codes */
$('linkCode').onclick=()=>{if(!lastCode)return;const name=catName(kindLabel(S.type))||'My shape',r=catLink(lastCode,name);
 if(r===true){$('linkCode').hidden=true;$('scanMsg').textContent=`Linked. Scanning this code again opens "${name}" with these measurements, fabric and colour.`}else toast(r)};
