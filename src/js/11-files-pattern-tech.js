/* ---------- saving ---------- */
let dlP=null;
function getDl(){if(!dlP&&window.claude&&claude.use)dlP=claude.use('downloads').catch(()=>null);return dlP}
async function saveBlob(name,blob){
 const p=getDl();
 if(p){const d=await p;if(!d){toast('Saving files is not available here. Open this page on claude.ai in a computer browser.');return}
  try{await d.save({filename:name,data:blob});toast('Saved '+name)}catch(e){toast(e&&e.code==='declined'?'Save cancelled':'Could not save the file ('+(e&&e.code||'error')+')')}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Saved '+name)}
const blobOf=c=>new Promise(r=>c.toBlob(r,'image/png'));
/* box around everything visible on one side (canvas px), or null */
function designBox(sd){let a=1e9,b=1e9,e=-1e9,f=-1e9;for(const L of S.layers){if(L.side!==sd||!L.visible)continue;const{w,h}=dims(L),r=L.rot*DEG,bw=Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r)),bh=Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r));
 a=Math.min(a,L.x-bw/2);b=Math.min(b,L.y-bh/2);e=Math.max(e,L.x+bw/2);f=Math.max(f,L.y+bh/2)}
 for(const L of S.layers){if(L.side===sd||!L.wrap||!L.visible)continue;const{bw}=rotBox(L);for(const u of wrapRuns(L,sd)){b=Math.min(b,u.y0);f=Math.max(f,u.y1);if(u.side==='R'){a=Math.min(a,u.lo);e=Math.max(e,L.x+bw/2+u.sh)}else{a=Math.min(a,L.x-bw/2+u.sh);e=Math.max(e,u.ro)}}}
 if(e<a)return null;const m=G[sd]&&bbox(G[sd].mask);if(m){a=Math.max(a,m.x);b=Math.max(b,m.y);e=Math.min(e,m.x+m.w);f=Math.min(f,m.y+m.h)}return e>a&&f>b?{x:a,y:b,w:e-a,h:f-b}:null}
/* the print file: only the design, cut to the clothes, at real size and 300 DPI when the size in cm is known */
function printFile(sd){const bx=designBox(sd);if(!bx)return null;const s=G[sd]&&G[sd].s;
 let dpi=s?300:0,q=s?dpi/2.54/s:Math.min(8,4000/Math.max(bx.w,bx.h));const MAXPX=16e6;if(bx.w*q*bx.h*q>MAXPX){q=Math.sqrt(MAXPX/(bx.w*bx.h));if(s)dpi=Math.floor(q*s*2.54)}
 const c=cv(Math.ceil(bx.w*q),Math.ceil(bx.h*q)),x=c.getContext('2d');x.translate(-bx.x*q,-bx.y*q);pmFlat(()=>drawLayers(x,sd,q));
 x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-in';x.drawImage(G[sd].mask,-bx.x*q,-bx.y*q,W*q,H*q);x.globalCompositeOperation='source-over';
 return{c,dpi,cw:s?bx.w/s:0,ch:s?bx.h/s:0}}
/* write the DPI into a PNG (pHYs chunk right after IHDR), so print software opens it at the right size */
let crcT=null;function crc32(u){if(!crcT){crcT=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crcT[n]=c>>>0}}let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=crcT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function pngWithDpi(blob,dpi){if(!dpi)return blob;const b=new Uint8Array(await blob.arrayBuffer()),ppm=Math.round(dpi/.0254),ch=new Uint8Array(21),dv=new DataView(ch.buffer);
 dv.setUint32(0,9);ch.set([112,72,89,115],4);dv.setUint32(8,ppm);dv.setUint32(12,ppm);ch[16]=1;dv.setUint32(17,crc32(ch.subarray(4,17)));
 return new Blob([b.subarray(0,33),ch,b.subarray(33)],{type:'image/png'})}
function flatMock(){const c=cv(W*2+120,H+120),x=c.getContext('2d'),fb=UI.shot&&bgPair(),fl=fb?fb[0]:'#efeeeb';x.fillStyle=fl;x.fillRect(0,0,c.width,c.height);compose('front');compose('back');x.drawImage(comp.front,40,60);x.drawImage(comp.back,W+80,60);x.fillStyle=relLum(...[1,3,5].map(i=>parseInt(fl.slice(i,i+2),16)))<.3?'#ddd':'#555';x.font='600 30px Inter,sans-serif';x.fillText('Front',60,48);x.fillText('Back',W+100,48);return c}
document.querySelectorAll('[data-exp]').forEach(b=>b.onclick=async()=>{
 $('expMenu').open=false;const k=b.dataset.exp;let c,n;if(/^pat/.test(k))await fontsReady([],true);else if(!(await fontsGate(k==='front'||k==='back'?S.layers.filter(l=>l.side===k):S.layers)))return;
 if(k==='patSVG'){patternSVG();return}
 if(k==='tech'){toast('Making the tech sheet…');try{await techPDF();toast('Tech sheet saved')}catch(e){toast('Could not make the PDF. Check the internet connection and try again.')}return}
 if(k==='patA4'||k==='patLetter'){toast('Drawing the pattern pages…');try{const np=await patternPDF(k==='patA4'?'a4':'letter');toast(`Pattern saved: ${np} pages`)}catch(e){toast('Could not make the PDF. Check the internet connection and try again.')}return}
 if(k==='front'||k==='back'){if(designBox(k)&&!(await pckGate(k)))return;const pf=printFile(k);if(!pf){toast('Nothing to print on the '+k+' yet.');return}
  n=pf.dpi?`print-${k}-${Math.round(pf.cw)}x${Math.round(pf.ch)}cm-${pf.dpi}dpi.png`:`print-${k}.png`;if(PMV.mirror){pf.c=pmMirror(pf.c);n=n.replace(/\.png$/,'-mirrored.png')}saveBlob(n,await pngWithDpi(await blobOf(pf.c),pf.dpi));return}
 else if(k==='shot'){c=shot();if(!c){toast('The 3D view is not running.');return}n='3d-preview.png'}
 else{c=flatMock();n='mockup-front-back.png'}
 saveBlob(n,await blobOf(c))});
document.addEventListener('click',e=>{if(!e.target.closest('#expMenu'))$('expMenu').open=false});
$('saveProj').onclick=()=>{commit();const used=new Set([S.photos.front,S.photos.back,...S.layers.map(l=>l.asset)].filter(Boolean));const as={};lsoUsed(used);lblUsed(used);shpUsed(used);used.forEach(id=>as[id]=assets[id]);
 const data={app:'tee-studio-3d',v:1,state:JSON.parse(snap()),assets:as,fonts:customFonts.filter(f=>S.layers.some(l=>l.font===f.name)),kinds:kinds.filter(k=>'k:'+k.id===S.type)};
 saveBlob('my-design.json',new Blob([JSON.stringify(data)],{type:'application/json'}))};
$('openFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const before=snap();
 try{const d=JSON.parse(await f.text());if(d.app!=='tee-studio-3d'||!d.state||!Array.isArray(d.state.layers))throw 0;
  for(const id in d.assets||{}){if(typeof d.assets[id]!=='string'||!d.assets[id].startsWith('data:image/'))continue;assets[id]=d.assets[id];delete imgs[id];loadAsset(id)}
  for(const fo of d.fonts||[])await registerFont(String(fo.name),String(fo.data)).catch(()=>{});
  let nk=0;for(const k of Array.isArray(d.kinds)?d.kinds:[])if(okKind(k)&&!kinds.some(o=>o.id===k.id)){kinds.push(cleanKind(k));nk++}
  if(nk){storeKinds();buildClothesUI()}
  selId=null;restore(JSON.stringify(d.state));commit();toast('Project opened')}catch(err){try{restore(before)}catch(_){}toast('That file is not a Khalass project.')}});

/* ---------- 1:1 sewing pattern, drafted from the clothes' flat measurements ----------
   Body blocks follow the open FreeSewing Brian/Teagan approach (MIT licence): neck width and drop, a 16° shoulder
   slope, an armhole through a pitch point, and a sleeve cap whose height is solved so the cap curve is exactly as
   long as the front + back armhole. Units are cm; y runs down from the top of the shoulder (HPS). */
const bzp=(a,b,c,d,n=22)=>{const r=[];for(let i=1;i<=n;i++){const t=i/n,u=1-t,A=u*u*u,B=3*u*u*t,C2=3*u*t*t,D=t*t*t;r.push([A*a[0]+B*b[0]+C2*c[0]+D*d[0],A*a[1]+B*b[1]+C2*c[1]+D*d[1]])}return r};
const plen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s};
function patSpec(){const sp=S.spec;if(!(S.mode==='photo'&&(S.photos.front||S.photos.back)))return sp;
 const i=S.info,o={...sp,m:{...sp.m}};for(const k of INFO_KEYS)if(i[k]!==''&&i[k]!=null&&OPT[k]&&optOk(k,i[k]))o[k]=i[k];
 for(const k of['chest','shoulder','sleeve'])if(+i.m[k]>0)o.m[k]=+i.m[k];if(+i.m.height>0&&!o.hood)o.m.length=+i.m.height;return normSpec(o,'custom')}
function armStraight(g){return +g.sp.m.armhole>0?+g.sp.m.armhole:g.C*(g.drop?.5:g.sp.fit==='slim'?.45:.47)}
function draftBody(g,front){
 const nw=g.Nw/2,C2=g.C/2,Lb=g.L-g.bandH,th=(g.drop?9:16)*DEG,zip=front&&g.sp.zip==='full';
 let sh=g.hasS?g.Sh/2:nw+Math.max(4,g.drop?(g.Sh-g.Nw)/2:5*g.k);sh=Math.max(sh,nw+3);
 const sd=(sh-nw)*Math.tan(th),ay=g.hasS?Math.max(g.AD,sd+Math.sqrt(Math.max(16,armStraight(g)**2-(C2-sh)**2))):g.AD,HPS=[nw,0],SP=[sh,sd],n=[-Math.sin(th),Math.cos(th)],nd=front?g.fnd:Math.min(2.5,g.fnd),CN=[0,nd];
 const neck=front&&g.nk==='v'?[HPS,CN]:[HPS,...bzp(HPS,[HPS[0]+n[0]*.5*nd,HPS[1]+n[1]*.5*nd],[.6*nw,nd],CN)];
 let arm;
 if(g.hasS&&sh<C2-.5){const P=[Math.min(sh*.98,C2-1)-(front?.01*g.C:0),sd+(ay-sd)/2],l=Math.hypot(P[0]-SP[0],P[1]-SP[1]);
  arm=[SP,...bzp(SP,[SP[0]+n[0]*.35*l,SP[1]+n[1]*.35*l],[P[0],P[1]-.35*(P[1]-sd)],P),...bzp(P,[P[0],P[1]+.45*(ay-P[1])],[C2-.6*(C2-P[0]),ay],[C2,ay])]}
 else if(g.hasS)arm=[SP,...bzp(SP,[SP[0],sd+(ay-sd)*.4],[C2,ay-(ay-sd)*.25],[C2,ay])];
 else{const a2=ay+1;arm=[SP,...bzp(SP,[SP[0]+n[0]*3,SP[1]+n[1]*(a2-sd)*.45],[C2-(C2-SP[0])*.75,a2],[C2,a2])]}
 const U=arm[arm.length-1],hw=g.hemW/2,ribNeck=!g.hood&&g.nk!=='polo';
 return{name:front?'Front':'Back',cut:zip?'Cut 2 (a pair, left and right)':'Cut 1 on the fold',
  runs:[{pts:[CN,[0,Lb]],sa:zip?1:0,fold:!zip},{pts:[[0,Lb],[hw,Lb]],sa:g.band?1:2.5},{pts:[[hw,Lb],U],sa:1},{pts:arm.slice().reverse(),sa:1},{pts:[SP,HPS],sa:1},{pts:neck,sa:ribNeck?.7:1}],
  armLen:plen(arm),neckLen:plen(neck),grain:[[C2*.72,ay+3],[C2*.72,Lb-4]],lab:[C2*.42,Math.max(ay+6,Lb*.5)],notch:[],
  note:(zip?'Add the zip on the centre front edge. ':'')+(g.sp.zip==='quarter'&&front?'Cut a 20 cm slit down the centre front for the zip. ':'')+(g.sp.pocket==='chest'&&front?'Chest pocket: 12 × 14 cm, 7 cm below the shoulder, on the left chest. ':'')}}
function draftSleeve(g,af,ab,woven){
 const target=(af+ab)*(woven?1.04:1),cuff=g.sl==='cuff';let B=2*clamp(.41*g.C,8,60),Hc=0;
 const cap=(B,H)=>{const h=B/2;return[[-h,H],...bzp([-h,H],[-.55*h,H],[-.5*h,0],[0,0]),...bzp([0,0],[.5*h,0],[.55*h,H],[h,H])]};
 for(let r=0;r<12;r++){let lo=.3,hi=.6*B;if(plen(cap(B,lo))>target){B*=.95;continue}if(plen(cap(B,hi))<target){B*=1.06;continue}
  for(let i=0;i<40;i++){const m=(lo+hi)/2;if(plen(cap(B,m))<target)lo=m;else hi=m}Hc=(lo+hi)/2;
  if(!g.drop&&Hc>.36*B)B*=1.05;else if(Hc<(g.drop?.02:.1)*B)B*=.95;else break}
 if(!Hc)Hc=.2*B;const so=Math.max(3,g.So),Ls=Math.max(Hc+2,g.Sl-(cuff?7:0)),cp=cap(B,Hc);
 return{name:'Sleeve',cut:'Cut 2 (a pair)',runs:[{pts:cp,sa:1},{pts:[[B/2,Hc],[so,Ls]],sa:1},{pts:[[so,Ls],[-so,Ls]],sa:cuff?1:2.5},{pts:[[-so,Ls],[-B/2,Hc]],sa:1}],
  grain:[[0,Hc+2],[0,Ls-3]],lab:[0,Math.max(Hc+4,(Hc+Ls)/2)],notch:[[0,0]],capH:Hc,bicep:B,
  note:`Notch at the top meets the shoulder seam. Cap ${Hc.toFixed(1)} cm high, matched to the armhole (${target.toFixed(1)} cm).`}}
function rectPiece(name,L,H,cut,note){return{name,cut,runs:[{pts:[[0,0],[L,0]],sa:.7},{pts:[[L,0],[L,H]],sa:.7},{pts:[[L,H],[0,H]],sa:.7},{pts:[[0,H],[0,0]],sa:.7}],grain:null,lab:[L/2,H/2],notch:[],fold2:H/2,note}}
function draftHood(g,half){const head=g.sp.size.startsWith('Kids')?52:57,Hh=.65*head,Hw=.47*head,nb=Math.sqrt(Math.max(1,half*half-4));
 return{name:'Hood side',cut:'Cut 2 (a pair) + 2 for the lining if lined',runs:[{pts:[[0,0],[0,Hh]],sa:2.5},{pts:[[0,Hh],...bzp([0,Hh],[nb*.35,Hh+.6],[nb*.7,Hh-1],[nb,Hh-2])],sa:1},{pts:[[nb,Hh-2],...bzp([nb,Hh-2],[Hw*1.12,Hh*.55],[Hw*.75,-1.5],[0,0])],sa:1}],
  grain:[[Hw*.3,6],[Hw*.3,Hh-6]],lab:[Hw*.5,Hh*.5],notch:[],note:'Front edge: fold 2.5 cm inside as the facing. Neck edge is as long as half the neckline.'}}
function draftPocket(g){const Wp=Math.min(.7*g.C,38),ph=Math.max(8,g.phC),a=Wp/2-8;
 return{name:'Front pocket',cut:'Cut 1',runs:[{pts:[[-a,0],[a,0]],sa:1},{pts:[[a,0],[Wp/2,ph*.7]],sa:2},{pts:[[Wp/2,ph*.7],[Wp/2,ph]],sa:1},{pts:[[Wp/2,ph],[-Wp/2,ph]],sa:1},{pts:[[-Wp/2,ph],[-Wp/2,ph*.7]],sa:1},{pts:[[-Wp/2,ph*.7],[-a,0]],sa:2}],
  grain:[[0,2],[0,ph-2]],lab:[0,ph*.55],notch:[],note:'Hem the two slanted hand openings first (2 cm), then sew the pocket on with its bottom in the bottom band seam.'}}
/* seam allowance: every edge moves out by its own amount; corners are where the moved edges meet */
function outlineOf(runs){const V=[],D=[];for(const r of runs)for(let i=0;i<r.pts.length-1;i++){const q=r.pts[i],l=V[V.length-1];if(l&&Math.hypot(q[0]-l[0],q[1]-l[1])<.02)continue;V.push(q);D.push(r.sa)}
 const n=V.length;let A=0;for(let i=0;i<n;i++){const a=V[i],b=V[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const sg=A>0?1:-1,E=[];
 for(let i=0;i<n;i++){const a=V[i],b=V[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=[(b[0]-a[0])/l,(b[1]-a[1])/l],no=[sg*u[1],-sg*u[0]];E.push({p:[a[0]+no[0]*D[i],a[1]+no[1]*D[i]],u,no,d:D[i]})}
 const out=[];for(let i=0;i<n;i++){const A1=E[(i-1+n)%n],B1=E[i],cr=A1.u[0]*B1.u[1]-A1.u[1]*B1.u[0],v=V[i];let q=null;
  if(Math.abs(cr)>1e-6){const dx=B1.p[0]-A1.p[0],dy=B1.p[1]-A1.p[1],t=(dx*B1.u[1]-dy*B1.u[0])/cr;q=[A1.p[0]+A1.u[0]*t,A1.p[1]+A1.u[1]*t]}
  if(q&&Math.hypot(q[0]-v[0],q[1]-v[1])<=3*Math.max(A1.d,B1.d,.3))out.push(q);
  else{out.push([v[0]+A1.no[0]*A1.d,v[1]+A1.no[1]*A1.d]);out.push([v[0]+B1.no[0]*B1.d,v[1]+B1.no[1]*B1.d])}}
 return{seam:V,cutL:out}}
function patLayout(){const sp=patSpec(),g=garOf(sp),f=fabOf(S.fabric),P=[],bk=draftBody(g,false),fr=draftBody(g,true);P.push(bk,fr);if(S.blk)try{blkPat(g,bk,fr,P)}catch(e){console.error(e)}
 if(g.hasS)P.push(draftSleeve(g,fr.armLen,bk.armLen,f&&f.stretch===0));
 const nl=2*(fr.neckLen+bk.neckLen),nk=g.nk;
 if(g.hood)P.push(draftHood(g,fr.neckLen+bk.neckLen));
 else if(nk==='polo')P.push(rectPiece('Collar',.95*nl,14,'Cut 1 (rib collar or self fabric)','Fold in half along the dotted line.'));
 else if(nk==='mock')P.push(rectPiece('Neck band',.9*nl,10,'Cut 1 (rib)','Fold in half along the dotted line; join the ends into a loop.'));
 else P.push(rectPiece('Neckband',.85*nl,4,'Cut 1 (1×1 rib)',`Neckline is ${nl.toFixed(1)} cm; the band is 85% of it so it lies flat. Fold in half along the dotted line.`));
 if(g.band)P.push(rectPiece('Bottom band',.85*2*g.hemW,2*g.bandH,'Cut 1 (rib)','Fold in half along the dotted line; stretch it slightly while sewing.'));
 if(g.sl==='cuff')P.push(rectPiece('Cuff',Math.max(14,.85*2*g.So),14,'Cut 2 (rib)','Fold in half along the dotted line.'));
 if(g.pocket==='kangaroo')P.push(draftPocket(g));
 for(const p of P){Object.assign(p,outlineOf(p.runs));const xs=p.cutL.map(q=>q[0]),ys=p.cutL.map(q=>q[1]);p.bb={x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)}}
 const GAP=2.5;let best=null;
 for(const MW of[57,76,95,114,133]){let x=0,y=0,rh=0,mw=0;const pos=[];
  for(const p of P){if(x>0&&x+p.bb.w>MW){x=0;y+=rh+GAP;rh=0}pos.push([x-p.bb.x+1,y-p.bb.y+1]);x+=p.bb.w+GAP;rh=Math.max(rh,p.bb.h);mw=Math.max(mw,x-GAP)}
  const LW=mw+2,LH=y+rh+2,pg=Math.ceil(LW/19)*Math.ceil(LH/27.7);if(!best||pg<best.pg)best={pg,pos,LW,LH}}
 const sh=sp.shoulder,warn=sh==='raglan'?'Raglan sleeves are drawn here as normal set-in sleeves: redraw the sleeve line before cutting.':g.dol?'Batwing sleeves are drawn here as normal set-in sleeves: join sleeve and body before cutting.':nk==='henley'||nk==='polo'?'The button placket is not drawn: add it at the centre front.':'';
 return blkPatEnd({P,sp,g,nl,warn,...best})}
function drawPat(x,lay,k,ox=0,oy=0){x.save();x.lineJoin=x.lineCap='round';const F='Inter,Arial,sans-serif';
 lay.P.forEach((p,i)=>{const[tx,ty]=lay.pos[i],T=q=>[(q[0]+tx-ox)*k,(q[1]+ty-oy)*k];
  const poly=(pts,close)=>{x.beginPath();pts.forEach((q,j)=>{const[a,b]=T(q);j?x.lineTo(a,b):x.moveTo(a,b)});if(close)x.closePath()};
  poly(p.cutL,true);x.fillStyle='#f6f5f1';x.fill();x.setLineDash([]);x.lineWidth=Math.max(1,.05*k);x.strokeStyle='#111';x.stroke();
  poly(p.seam,true);x.lineWidth=Math.max(.6,.022*k);x.strokeStyle='#8a8a8a';x.setLineDash([.35*k,.22*k]);x.stroke();x.setLineDash([]);if(p.blk||p.blkL)blkPatDraw(x,p,T,k);
  if(p.fold2!=null){const L=p.runs[0].pts[1][0];poly([[0,p.fold2],[L,p.fold2]]);x.setLineDash([.12*k,.18*k]);x.strokeStyle='#555';x.stroke();x.setLineDash([])}
  const ar=(a,b)=>{const an=Math.atan2(b[1]-a[1],b[0]-a[0]),h=.45*k;x.beginPath();x.moveTo(b[0],b[1]);x.lineTo(b[0]-h*Math.cos(an-.45),b[1]-h*Math.sin(an-.45));x.lineTo(b[0]-h*Math.cos(an+.45),b[1]-h*Math.sin(an+.45));x.closePath();x.fill()};
  x.strokeStyle=x.fillStyle='#1d4fbf';x.lineWidth=Math.max(1,.04*k);
  for(const r of p.runs)if(r.fold){const y0=r.pts[0][1]+3,y1=r.pts[1][1]-3,a=T([1.6,y0]),b=T([1.6,y1]),a2=T([0,y0]),b2=T([0,y1]);x.beginPath();x.moveTo(a2[0],a2[1]);x.lineTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(b2[0],b2[1]);x.stroke();ar(a,a2);ar(b,b2);
   x.save();x.translate(a[0]+.55*k,(a[1]+b[1])/2);x.rotate(-Math.PI/2);x.font=`700 ${.5*k}px ${F}`;x.textAlign='center';x.fillText('PLACE ON THE FOLD',0,0);x.restore()}
  if(p.grain){const a=T(p.grain[0]),b=T(p.grain[1]);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();ar(b,a);ar(a,b);x.save();x.translate(a[0]-.25*k,(a[1]+b[1])/2);x.rotate(-Math.PI/2);x.font=`${.42*k}px ${F}`;x.textAlign='center';x.fillText('grain (lengthwise)',0,0);x.restore()}
  x.strokeStyle='#111';x.lineWidth=Math.max(1,.05*k);for(const q of p.notch){const a=T([q[0],q[1]+.5]),b=T([q[0],q[1]-1.2]);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}
  const c=T(p.lab),sm=p.bb.h<8;x.fillStyle='#111';x.textAlign='center';x.textBaseline='middle';x.font=`700 ${(sm?.6:.95)*k}px ${F}`;x.fillText(p.name+(sm?' · '+p.cut:''),c[0],c[1]-(sm?.35:.9)*k);
  x.font=`${(sm?.42:.55)*k}px ${F}`;const sa=[...new Set(p.runs.filter(r=>!r.fold).map(r=>r.sa))].sort((a,b)=>a-b).join(' / ');
  const lines=sm?[`${lay.sp.size} · seam allowance ${sa} cm included`]:[`Size ${lay.sp.size} · ${p.cut}`,`Seam allowance included: ${sa} cm`];lines.forEach((t,j)=>x.fillText(t,c[0],c[1]+(sm?.25:.15+j*.75)*k))});
 x.restore()}
function patPreview(){const c=$('patC');if(!c||c.offsetParent===null)return;let lay;try{lay=patLayout()}catch(e){return}
 const k=Math.min(c.width/lay.LW,c.height/lay.LH),x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 x.translate((c.width-lay.LW*k)/2,(c.height-lay.LH*k)/2);drawPat(x,lay,k);
 $('patNote').textContent=`${lay.P.length} pieces · ${Math.round(lay.LW)} × ${Math.round(lay.LH)} cm laid out · about ${lay.pg} A4 pages`+(lay.warn?' · Note: '+lay.warn:'')}
const ROWS='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function patName(lay){return(kindLabel(S.type)+' '+lay.sp.size).replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').toLowerCase()||'pattern'}
async function patternPDF(fmt){const lay=patLayout(),J=await lib('pdf'),doc=new J.jsPDF({unit:'mm',format:fmt,orientation:'portrait',compress:true}),pw=doc.internal.pageSize.getWidth(),ph=doc.internal.pageSize.getHeight();
 const M=10,tw=(pw-2*M)/10,th=(ph-2*M)/10,cols=Math.ceil(lay.LW/tw),rows=Math.ceil(lay.LH/th),DPI=150,k=DPI/2.54;
 /* cover page: drawn as a picture so any language shows; the 10 cm square is also drawn as a vector box */
 const cw=Math.round(pw/25.4*DPI),chh=Math.round(ph/25.4*DPI),cc=cv(cw,chh),x=cc.getContext('2d'),mm=v=>v/25.4*DPI,F='Inter,Arial,sans-serif';
 x.fillStyle='#fff';x.fillRect(0,0,cw,chh);x.fillStyle='#111';x.textBaseline='top';x.font=`700 ${mm(7)}px ${F}`;x.fillText('Sewing pattern · '+kindLabel(S.type)+' · size '+lay.sp.size,mm(M),mm(12));
 x.font=`${mm(3.6)}px ${F}`;const say=(t,y)=>x.fillText(t,mm(M),mm(y));
 say('Print at 100% ("Actual size"). Do not choose "Fit to page".',23);say('Then measure the square below. It must be exactly 10 cm on each side.',28);
 x.lineWidth=mm(.4);x.strokeStyle='#111';x.strokeRect(mm(M),mm(36),mm(100),mm(100));x.font=`700 ${mm(6)}px ${F}`;x.textAlign='center';x.fillText('10 cm',mm(M+50),mm(80));x.textAlign='left';
 x.font=`${mm(3.3)}px ${F}`;let y=36;const tx0=M+106;
 const wr=(t,maxW)=>{const ws=String(t).split(' '),out=[];let l='';for(const w of ws){const s=l?l+' '+w:w;if(x.measureText(s).width>mm(maxW)&&l){out.push(l);l=w}else l=s}if(l)out.push(l);return out};
 for(const p of lay.P){x.font=`700 ${mm(3.4)}px ${F}`;x.fillText(p.name+' — '+p.cut,mm(tx0),mm(y));y+=4.6;x.font=`${mm(3)}px ${F}`;for(const l of wr(p.note||'',pw-tx0-M).slice(0,3)){x.fillText(l,mm(tx0),mm(y));y+=4}y+=1.5}
 y=Math.max(y,141);x.font=`${mm(3.3)}px ${F}`;const g=lay.g;
 for(const l of[...(lay.warn?['Note: '+lay.warn]:[]),`Measurements used (lying flat): chest ${g.C} cm · length ${g.L} cm · shoulder ${Math.round(g.Sh*10)/10} cm`+(g.hasS?` · sleeve ${g.Sl} cm`:''),
  'Seam allowance is included: 1 cm on seams, 2.5 cm on hems, 0.7 cm on rib bands, none on the fold.','Dashed grey line = sewing line. Solid black line = cutting line. Blue arrow = straight grain (along the ribs of the fabric).',
  `Join the ${cols*rows} pages: trim the white edge on the right and bottom of each page, then match the page letters and the half diamonds.`]){for(const s of wr(l,pw-2*M)){x.fillText(s,mm(M),mm(y));y+=4.4}y+=1}
 y+=3;const mapH=ph-M-y-8,mk=Math.min(mm(pw-2*M)/(cols*tw),mm(mapH)/(rows*th));x.save();x.translate(mm(M),mm(y));drawPat(x,lay,mk);x.strokeStyle='#c0392b';x.lineWidth=1.2;x.font=`700 ${Math.min(mk*tw*.25,mm(5))}px ${F}`;x.fillStyle='rgba(192,57,43,.8)';x.textAlign='center';x.textBaseline='middle';
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){x.strokeRect(c*tw*mk,r*th*mk,tw*mk,th*mk);x.fillText(ROWS[r]+(c+1),(c+.5)*tw*mk,(r+.5)*th*mk)}x.restore();
 x.textAlign='left';x.fillStyle='#777';x.textBaseline='bottom';x.font=`${mm(2.6)}px ${F}`;x.fillText('Made with Khalass. Drafting method adapted from FreeSewing (MIT licence). Sew a test piece before cutting good fabric.',mm(M),chh-mm(4));
 doc.addImage(cc,'PNG',0,0,pw,ph,undefined,'FAST');doc.setLineWidth(.3);doc.rect(M,36,100,100);
 const tc=cv(Math.round(tw*k),Math.round(th*k)),t2=tc.getContext('2d');
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){t2.setTransform(1,0,0,1,0,0);t2.fillStyle='#fff';t2.fillRect(0,0,tc.width,tc.height);drawPat(t2,lay,k,c*tw,r*th);
  t2.fillStyle='rgba(192,57,43,.16)';t2.font=`700 ${3*k}px ${F}`;t2.textAlign='left';t2.textBaseline='top';t2.fillText(ROWS[r]+(c+1),.6*k,.5*k);
  t2.fillStyle='rgba(192,57,43,.55)';const dia=(cx,cy)=>{t2.beginPath();t2.moveTo(cx,cy-.9*k);t2.lineTo(cx+.9*k,cy);t2.lineTo(cx,cy+.9*k);t2.lineTo(cx-.9*k,cy);t2.closePath();t2.fill()};
  if(c<cols-1)dia(tc.width,tc.height/2);if(c>0)dia(0,tc.height/2);if(r<rows-1)dia(tc.width/2,tc.height);if(r>0)dia(tc.width/2,0);
  t2.strokeStyle='rgba(0,0,0,.35)';t2.lineWidth=1;t2.setLineDash([6,6]);t2.strokeRect(.5,.5,tc.width-1,tc.height-1);t2.setLineDash([]);
  doc.addPage(fmt,'portrait');doc.addImage(tc,'PNG',M,M,tw*10,th*10,undefined,'FAST');
  doc.setFontSize(9);doc.setTextColor(90);doc.text(`Page ${ROWS[r]}${c+1}  (row ${ROWS[r]} of ${ROWS[rows-1]}, column ${c+1} of ${cols})  -  print at 100%`,M,6.5);
  doc.setDrawColor(0);doc.setLineWidth(.3);doc.line(M,ph-5,M+50,ph-5);for(let i=0;i<=5;i++)doc.line(M+i*10,ph-6.2,M+i*10,ph-3.8);doc.text('5 cm check: must match a ruler',M+53,ph-4)}
 saveBlob(`sewing-pattern-${patName(lay)}-${fmt}.pdf`,doc.output('blob'));return cols*rows+1}
function patternSVG(){const lay=patLayout(),TOP=14,mm=v=>(v*10).toFixed(2),Wd=lay.LW,Hd=lay.LH+TOP,esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${mm(Wd)}mm" height="${mm(Hd)}mm" viewBox="0 0 ${mm(Wd)} ${mm(Hd)}" font-family="Arial, sans-serif">\n<rect width="100%" height="100%" fill="#fff"/>\n`;
 s+=`<text x="10" y="12" font-size="7" font-weight="700">${esc('Sewing pattern · '+kindLabel(S.type)+' · size '+lay.sp.size+' · 1 unit = 1 mm')}</text>\n<rect x="10" y="20" width="100" height="100" fill="none" stroke="#000" stroke-width=".4"/><text x="60" y="72" font-size="8" text-anchor="middle">10 cm test square</text>\n`;
 lay.P.forEach((p,i)=>{const[tx,ty]=lay.pos[i],pt=q=>mm(q[0]+tx)+','+mm(q[1]+ty+TOP),d=a=>'M'+a.map(pt).join(' L')+' Z';
  s+=`<g id="${esc(p.name.toLowerCase().replace(/\s+/g,'-'))}">\n<path d="${d(p.cutL)}" fill="none" stroke="#000" stroke-width=".5"/>\n<path d="${d(p.seam)}" fill="none" stroke="#888" stroke-width=".3" stroke-dasharray="3.5 2.2"/>\n`;
  if(p.blk||p.blkL)s+=blkPatSVG(p,pt);if(p.grain)s+=`<path d="M${pt(p.grain[0])} L${pt(p.grain[1])}" stroke="#1d4fbf" stroke-width=".4"/>\n`;
  const c=pt(p.lab).split(',');s+=`<text x="${c[0]}" y="${c[1]}" font-size="8" font-weight="700" text-anchor="middle">${esc(p.name)}</text><text x="${c[0]}" y="${+c[1]+7}" font-size="4.5" text-anchor="middle">${esc('Size '+lay.sp.size+' · '+p.cut)}</text>\n</g>\n`});
 s+='</svg>';saveBlob(`sewing-pattern-${patName(lay)}.svg`,new Blob([s],{type:'image/svg+xml'}))}

/* ---------- tech sheet: flats with lettered measurements, a graded size table, artwork placement ---------- */
const POM=[['A','Chest width (flat, 2.5 cm below armhole)',1,g=>g.C],['B','Body length (shoulder top to hem)',1.5,g=>g.L],['C','Shoulder width (seam to seam)',1,g=>g.Sh],
 ['D','Sleeve length (from shoulder seam)',1,g=>g.hasS?g.Sl:null],['E','Armhole (straight)',.5,g=>g.hasS?armStraight(g):null],['F','Sleeve opening (flat)',.5,g=>g.hasS?g.So:null],
 ['G','Bottom width (flat)',1,g=>g.hemW],['H','Neck width (seam to seam)',.5,g=>g.Nw],['I','Front neck drop',.3,g=>g.hood?null:g.fnd],['J','Bottom band height',.2,g=>g.band?g.bandH:null]];
function gradeSpec(sp,Z){const a=defM(sp),b=defM({...sp,size:Z}),m={...sp.m};
 for(const k in a){const d=(+b[k]||0)-(+a[k]||0);if(+sp.m[k]>0&&isFinite(d))m[k]=Math.round((+sp.m[k]+d)*10)/10}
 const r=(+m.chest||1)/(+sp.m.chest||1);for(const k of['neckw','hem','opening','armhole'])if(+sp.m[k]>0)m[k]=Math.round(sp.m[k]*r*10)/10;
 return normSpec({...sp,size:Z,m},'custom')}
function sizeRun(sp){const kid=sp.size.startsWith('Kids');return SIZES.filter(z=>z.startsWith('Kids')===kid)}
const r1=v=>v==null?'—':(Math.round(v*10)/10).toFixed(1);
function dimLine(x,a,b,lab,f,col='#c8201a'){const an=Math.atan2(b[1]-a[1],b[0]-a[0]),h=10/f;x.save();x.strokeStyle=x.fillStyle=col;x.lineWidth=1.6/f;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();
 for(const[p,s]of[[a,1],[b,-1]]){x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0]+s*h*Math.cos(an-.4),p[1]+s*h*Math.sin(an-.4));x.lineTo(p[0]+s*h*Math.cos(an+.4),p[1]+s*h*Math.sin(an+.4));x.closePath();x.fill()}
 const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],r=11/f;x.beginPath();x.arc(m[0],m[1],r,0,7);x.fillStyle='#fff';x.fill();x.stroke();x.fillStyle=col;x.font=`700 ${13/f}px Inter,Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(lab,m[0],m[1]+.5/f);x.restore()}
function drawFlat(x,g,box,back){const mk=maskOf(g),b=bbox(mk),f=Math.min(box.w/b.w,box.h/b.h)*.86,ox=box.x+(box.w-b.w*f)/2-b.x*f,oy=box.y+(box.h-b.h*f)/2-b.y*f+6;
 x.save();x.translate(ox,oy);x.scale(f,f);x.lineJoin='round';const X=g.X,Y=g.Y,k=g.k,mir=p=>[W-p[0],p[1]];
 for(const p of silPaths(g)){x.fillStyle='#fff';x.fill(p)}if(S.blk)try{blkFlatDraw(x,g,mk,back,f)}catch(e){console.error(e)}x.lineWidth=2.2/f;x.strokeStyle='#111';for(const p of silPaths(g))x.stroke(p);
 x.lineWidth=1.2/f;x.strokeStyle='#333';
 if(back){x.beginPath();x.moveTo(X(-g.Nw/2),Y(0));x.quadraticCurveTo(512,Y(4*k),X(g.Nw/2),Y(0));x.stroke()}else if(!g.hood)x.stroke(frontNeckLine(g));
 const st=(a,b)=>{x.save();x.setLineDash([5/f,4/f]);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();x.restore()};
 const hy=Y(g.L-(g.band?g.bandH:2.5));st([X(-g.hemW/2)+4/f,hy],[X(g.hemW/2)-4/f,hy]);
 if(!back&&g.phC){const pw=Math.min(.7*g.C,38)/2,top=Y(g.L-g.bandH-g.phC),bot=Y(g.L-g.bandH);x.beginPath();x.moveTo(X(-pw),bot);x.lineTo(X(-pw),top+(bot-top)*.3);x.lineTo(X(-pw+8),top);x.lineTo(X(pw-8),top);x.lineTo(X(pw),top+(bot-top)*.3);x.lineTo(X(pw),bot);x.stroke()}
 if(!back){const P=g.pts;
  if(g.ms.chest)dimLine(x,g.ms.chest[0],mir(g.ms.chest[0]),'A',f);dimLine(x,[X(g.Nw/2+3),Y(0)],[X(g.Nw/2+3),Y(g.L)],'B',f);
  if(g.ms.shoulder)dimLine(x,[g.ms.shoulder[0][0],g.ms.shoulder[0][1]-16/f],[W-g.ms.shoulder[0][0],g.ms.shoulder[0][1]-16/f],'C',f);
  if(g.hasS&&P.length>4){dimLine(x,[P[1][0],P[1][1]-14/f],[(P[2][0]+P[3][0])/2-10/f,(P[2][1]+P[3][1])/2-14/f],'D',f);dimLine(x,mir(P[1]),mir(P[4]),'E',f);dimLine(x,mir(P[2]),mir(P[3]),'F',f)}
  dimLine(x,[X(-g.hemW/2),Y(g.L)+18/f],[X(g.hemW/2),Y(g.L)+18/f],'G',f);dimLine(x,[X(-g.Nw/2),Y(0)-34/f],[X(g.Nw/2),Y(0)-34/f],'H',f);
  if(!g.hood)dimLine(x,[512,Y(0)],[512,Y(g.fnd)],'I',f);if(g.band)dimLine(x,[X(g.hemW/2-6),Y(g.L-g.bandH)],[X(g.hemW/2-6),Y(g.L)],'J',f)}
 x.restore()}
function techPages(){const sp=patSpec(),g=garOf(sp),PW=1754,PH=1240,F='Inter,Arial,sans-serif',f=fabOf(S.fabric),pm=(PM.find(p=>p[0]===S.pm)||PM[0])[1],title=kindLabel(S.type);
 const page=()=>{const c=cv(PW,PH),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,PW,PH);x.fillStyle='#111';x.textBaseline='alphabetic';return[c,x]};
 const head=(x,t,n)=>{x.fillStyle='#111';x.font=`700 34px ${F}`;x.textAlign='left';x.fillText(t,60,72);x.font=`18px ${F}`;x.fillStyle='#555';
  x.fillText(`${title} · base size ${sp.size} · fabric ${f?f.name+' ('+f.gsm+' g/m²)':'—'} · ${blkHd()}${S.colorCode?' (code '+String(S.colorCode).slice(0,40)+')':''} · ${new Date().toLocaleDateString()}`,60,102);x.textAlign='right';x.fillText(`page ${n} of 2`,PW-60,72);x.textAlign='left';
  x.strokeStyle='#ddd';x.lineWidth=2;x.beginPath();x.moveTo(60,120);x.lineTo(PW-60,120);x.stroke()};
 const[c1,x1]=page();head(x1,'Tech sheet · measurements',1);
 x1.font=`600 20px ${F}`;x1.fillStyle='#333';x1.fillText('Front',80,160);x1.fillText('Back',600,160);
 drawFlat(x1,g,{x:60,y:170,w:500,h:560},false);drawFlat(x1,g,{x:580,y:170,w:500,h:560},true);
 const notes=[`Shape: ${describe(sp)}.`,`Fabric: ${f?f.name+', '+f.comp+', about '+f.gsm+' g/m²':'—'}.`,`Print: ${pm}. ${printAdvice()}`,
  'All widths are measured with the clothes lying flat (half the way round).','Tolerance (±) is the allowed difference in production.',...blkNotes()];
 let ny=170;x1.font=`17px ${F}`;x1.fillStyle='#222';const wrap=(x,t,w)=>{const ws=String(t).split(' '),o=[];let l='';for(const s of ws){const q=l?l+' '+s:s;if(x.measureText(q).width>w&&l){o.push(l);l=s}else l=q}if(l)o.push(l);return o};
 for(const n of notes){for(const l of wrap(x1,n,560)){x1.fillText(l,1130,ny);ny+=25}ny+=8}
 const run=sizeRun(sp),gs=run.map(z=>z===sp.size?g:garOf(gradeSpec(sp,z))),rows=POM.filter(r=>r[3](g)!=null),tx=60,ty=Math.max(760,ny+20),cw0=56,cw1=420,cw2=60,cw=Math.min(110,(PW-120-cw0-cw1-cw2)/run.length),rh=36;
 x1.font=`700 17px ${F}`;x1.fillStyle='#111';const bi=run.indexOf(sp.size);
 x1.fillStyle='#f3e3e1';x1.fillRect(tx+cw0+cw1+cw2+bi*cw,ty,cw,rh*(rows.length+1));x1.fillStyle='#111';
 x1.fillText('Code',tx+8,ty+24);x1.fillText('Measurement (cm)',tx+cw0+8,ty+24);x1.fillText('±',tx+cw0+cw1+18,ty+24);run.forEach((z,i)=>{x1.textAlign='center';x1.fillText(z+(z===sp.size?' ★':''),tx+cw0+cw1+cw2+(i+.5)*cw,ty+24);x1.textAlign='left'});
 rows.forEach((r,j)=>{const y=ty+rh*(j+1);x1.strokeStyle='#e5e5e5';x1.lineWidth=1;x1.beginPath();x1.moveTo(tx,y);x1.lineTo(PW-60,y);x1.stroke();
  x1.font=`700 17px ${F}`;x1.fillStyle='#c8201a';x1.fillText(r[0],tx+14,y+24);x1.fillStyle='#222';x1.font=`17px ${F}`;x1.fillText(r[1],tx+cw0+8,y+24);x1.fillText(r[2].toFixed(1),tx+cw0+cw1+8,y+24);
  gs.forEach((gg,i)=>{x1.textAlign='center';x1.font=`${i===bi?'700 ':''}17px ${F}`;x1.fillText(r1(r[3](gg)),tx+cw0+cw1+cw2+(i+.5)*cw,y+24);x1.textAlign='left'})});
 x1.font=`14px ${F}`;x1.fillStyle='#777';x1.fillText('★ = the base size you designed. Other sizes are graded from it with standard size steps; check a sample of each size before production.',tx,ty+rh*(rows.length+1)+28);
 /* page 2: where each picture and text sits */
 const[c2,x2]=page();head(x2,'Tech sheet · artwork placement',2);const rowsL=[];
 ['front','back'].forEach((sd,si)=>{const box={x:60+si*560,y:150,w:520,h:650},G0=G[sd];if(!G0)return;const f2=Math.min(box.w/W,box.h/H);
  x2.save();x2.translate(box.x+(box.w-W*f2)/2,box.y);x2.scale(f2,f2);x2.drawImage(comp[sd],0,0);const pa=paNow(sd);
  if(pa){x2.setLineDash([10,8]);x2.lineWidth=2/f2;x2.strokeStyle='rgba(200,32,26,.8)';x2.strokeRect(pa.x,pa.y,pa.w,pa.h);x2.setLineDash([])}
  const cy=colY(sd);x2.strokeStyle='rgba(29,79,191,.7)';x2.lineWidth=1.5/f2;x2.setLineDash([6/f2,5/f2]);x2.beginPath();x2.moveTo(512-200,cy);x2.lineTo(512+200,cy);x2.moveTo(512,cy);x2.lineTo(512,H-40);x2.stroke();x2.setLineDash([]);
  for(const L of S.layers.filter(l=>l.side===sd&&l.visible)){const{bw,bh}=rotBox(L),n=rowsL.length+1,s=G0.s||8;x2.strokeStyle='#1d4fbf';x2.lineWidth=2/f2;x2.strokeRect(L.x-bw/2,L.y-bh/2,bw,bh);
   x2.fillStyle='#1d4fbf';x2.beginPath();x2.arc(L.x-bw/2,L.y-bh/2,16/f2,0,7);x2.fill();x2.fillStyle='#fff';x2.font=`700 ${18/f2}px ${F}`;x2.textAlign='center';x2.textBaseline='middle';x2.fillText(n,L.x-bw/2,L.y-bh/2+1/f2);
   const dx=(L.x-512)/s,im=L.kind==='image'?imgOf(L.asset):null;let dpi='';if(im){const nw=im.naturalWidth||im.width,nh=im.naturalHeight||im.height,src=nw*Math.min(1,3200/Math.max(nw,nh)),inch=dims(L).w/s/2.54;dpi=Math.round(src/inch)+' DPI'}
   rowsL.push([n,sd==='front'?'Front':'Back',L.kind==='text'?`Text “${(L.text||'').replace(/\s+/g,' ').slice(0,28)}” · ${L.font||''} · ${(L.color||'').toUpperCase()}${tx2Tech(L)}`:'Picture',`${(bw/s).toFixed(1)} × ${(bh/s).toFixed(1)}`,((L.y-bh/2-cy)/s).toFixed(1),Math.abs(dx)<.3?'centre':`${Math.abs(dx).toFixed(1)} ${(dx>0)===(sd==='front')?'wearer’s left':'wearer’s right'}`,pmTechQ(L,dpi,s)])}
  x2.restore();x2.textBaseline='alphabetic';x2.font=`600 20px ${F}`;x2.fillStyle='#333';x2.textAlign='left';x2.fillText(sd==='front'?'Front':'Back',box.x+10,box.y+24)});
 let y=150;const X0=1200;x2.font=`700 19px ${F}`;x2.fillStyle='#111';x2.fillText('How to read this page',X0,y+20);y+=50;x2.font=`16px ${F}`;x2.fillStyle='#333';
 for(const l of['Blue dashed lines: the collar line (top) and the centre line.','Red dashed box: the print area.','Numbers match the table below.','“Top” = from the collar line down to the top edge of the artwork.','Picture quality: 300 DPI is best, 150 DPI is the lowest for sharp prints.']){for(const s of wrap(x2,l,490)){x2.fillText(s,X0,y);y+=24}y+=6}
 const cols=[[60,'#'],[110,'Side'],[200,'What'],[760,'Size W × H (cm)'],[960,'Top (cm)'],[1100,'From centre (cm)'],[1340,'Quality · how it is made']];let ty2=840;
 x2.font=`700 16px ${F}`;x2.fillStyle='#111';for(const[cx,t]of cols)x2.fillText(t,cx,ty2);ty2+=10;
 if(!rowsL.length){x2.font=`16px ${F}`;x2.fillText('No pictures or text yet.',60,ty2+30)}
 for(const r of rowsL.slice(0,10)){ty2+=32;x2.strokeStyle='#e5e5e5';x2.beginPath();x2.moveTo(60,ty2-22);x2.lineTo(PW-60,ty2-22);x2.stroke();x2.font=`16px ${F}`;x2.fillStyle='#222';r.forEach((v,i)=>{let t=String(v);while(i===2&&x2.measureText(t).width>540)t=t.slice(0,-2);x2.fillText(t,cols[i][0],ty2)})}
 if(rowsL.length>10){x2.fillStyle='#777';x2.fillText(`+ ${rowsL.length-10} more`,60,ty2+30)}
 return[c1,c2]}
async function techPDF(){const J=await lib('pdf'),doc=new J.jsPDF({unit:'mm',format:'a4',orientation:'landscape',compress:true}),[a,b]=techPages();
 doc.addImage(a,'PNG',0,0,297,210,undefined,'FAST');doc.addPage('a4','landscape');doc.addImage(b,'PNG',0,0,297,210,undefined,'FAST');
 try{await lblTechAdd(doc)}catch(e){console.error(e)}
 saveBlob(`tech-sheet-${patName({sp:patSpec()})}.pdf`,doc.output('blob'))}

