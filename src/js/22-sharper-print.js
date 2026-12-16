/* ---------- sharper print (shp): enlarge a picture, or turn a drawing into sharp shapes ----------
   shpOpen(L,mode) opens the "Sharper print" window for picture layer L: mode 'up' = Enlarge, 'vec' = Sharp shapes.
   Enlarge works on the picture as it was uploaded (the layer's background removal and colour settings stay on and still work):
   an optional clean-up (a weak deblocking filter on the 8 px JPEG grid, then a small bilateral blur whose strength comes from a
   noise estimate), Lanczos-3 on premultiplied colour with an anti-ringing clamp, and a halo-free sharpening (unsharp mask on luma
   and on alpha, clamped to the min/max of the neighbourhood). It is made in bands of rows (the browser gets a turn every 20 ms, with
   progress and Cancel) and becomes a new PNG for the layer at the same printed size.
   Sharp shapes works on the picture as it looks now (background removal and colour settings are built into the shapes): k-means in
   Lab picks the colours from the flat parts, edge pixels join the closest flat colour next to them, specks are merged, the borders
   between colours are walked once (both colours share them, so there are no gaps or overlaps), smoothed, simplified with
   Ramer-Douglas-Peucker (long straight runs become lines), corners are found, and the rest is fitted with cubic Beziers
   (Schneider's method). The SVG (one evenodd path per colour, only paths, no scripts) becomes the layer's picture.
   L.shp keeps the picture from before: {m:'up',o,f} or {m:'vec',o,ps,n,a,d,s,rm,cs}; o is an asset id. shpRestore() checks it in
   restore() (undo, redo, history, opened projects); Save project also saves picture o, so "Back to the original picture" still works. */
/* var, not const: restore() may call shpRestore() before this line has run (when another module restores early) */
var SHP={open:false,id:null,a0:null,mode:'up',ret:null,job:null,pj:null,vj:null,t:0,U:null,V:null,f:2,clean:false,aft:null,v:{cx:0,cy:0,z:1,split:.5},bgv:'g',ptr:new Map(),drag:null,tm:0};
const SHP_STOP={shp:'stop'},SHP_SVG_MAX=5e6;
const shpMC=typeof MessageChannel==='function'?new MessageChannel():null,shpMQ=[];
if(shpMC)shpMC.port1.onmessage=()=>{const f=shpMQ.shift();if(f)f()};
function shpYield(){return new Promise(r=>{if(shpMC){shpMQ.push(r);shpMC.port2.postMessage(0)}else setTimeout(r,0)})}
/* long loops call this often: every 20 ms the browser gets a turn (drawing, taps), and a cancelled job stops here */
async function shpTick(job,p){if(performance.now()-SHP.t>20){if(job&&job.pr&&p!=null)job.pr(p);await shpYield();SHP.t=performance.now()}if(job&&job.stop)throw SHP_STOP}
function shpHex(c){return typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c.toLowerCase():null}
const shpH2=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0');
function shpNat(img){return img?[img.naturalWidth||img.width||0,img.naturalHeight||img.height||0]:[0,0]}
/* width of the copy the app draws (procImage keeps at most 1600 px): keeping width x scale the same keeps the printed size */
function shpSW(img){const[w,h]=shpNat(img);return Math.max(1,Math.round(w*Math.min(1,1600/Math.max(w,h,1))))}
function shpIsSvg(id){const u=assets[id];return typeof u==='string'&&/^data:image\/svg\+xml/i.test(u)}
function shpSticker(L){try{return typeof stkNorm==='function'&&!!stkNorm(L)}catch(e){return false}}
/* the biggest picture this device can make: phones and tablets keep one canvas to about 16 megapixels */
function shpCap(){const n=navigator,ios=/iP(hone|ad|od)/.test(n.userAgent||'')||n.platform==='MacIntel'&&n.maxTouchPoints>1,dm=+n.deviceMemory||8,co=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);return ios||co&&dm<=4||dm<=2?16e6:4e7}
function shpPix(src,x,y,w,h){const c=cv(w,h),t=c.getContext('2d',{willReadFrequently:true});t.drawImage(src,-x,-y);const d=t.getImageData(0,0,c.width,c.height).data;c.width=c.height=0;return d}
function shpFree(c){if(c&&c.width)c.width=c.height=0}

/* ----- picture checks: noise (Immerkaer's mask; the median, so edges do not count) and JPEG blocks (bigger steps on the 8 px grid
   than between other pixels). ox,oy: where this piece sits in the whole picture (the grid is counted from the picture's corner) ----- */
function shpAnalyze(px,w,h,ox,oy){const n=w*h,Y=new Float32Array(n),op=new Uint8Array(n);
 for(let i=0,j=0;i<n;i++,j+=4){Y[i]=.299*px[j]+.587*px[j+1]+.114*px[j+2];op[i]=px[j+3]>250?1:0}
 const hist=new Uint32Array(1024);let nn=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(!(op[i]&op[i-1]&op[i+1]&op[i-w]&op[i+w]&op[i-w-1]&op[i-w+1]&op[i+w-1]&op[i+w+1]))continue;
  const v=Math.abs(Y[i-w-1]-2*Y[i-w]+Y[i-w+1]-2*Y[i-1]+4*Y[i]-2*Y[i+1]+Y[i+w-1]-2*Y[i+w]+Y[i+w+1]);hist[v>1023?1023:v|0]++;nn++}
 let med=0;if(nn){let c=0;for(let k=0;k<1024;k++){c+=hist[k];if(c>=nn/2){med=k+.5;break}}}
 /* steps between two pixels in smooth parts only (small steps on both sides): on the grid lines vs elsewhere */
 let gb=0,nb=0,go=0,no=0;const st=(i,s,x)=>{const a=Math.abs(Y[i-s]-Y[i-2*s]),b=Math.abs(Y[i+s]-Y[i]),d=Math.abs(Y[i]-Y[i-s]);if(a>6||b>6||d>24)return;if((x&7)===0){gb+=d;nb++}else{go+=d;no++}};
 for(let y=0;y<h;y++)for(let x=2;x<w-1;x++){const i=y*w+x;if(op[i]&op[i-1]&op[i-2]&op[i+1])st(i,1,ox+x)}
 for(let y=2;y<h-1;y++)for(let x=0;x<w;x++){const i=y*w+x;if(op[i]&op[i-w]&op[i-2*w]&op[i+w])st(i,w,oy+y)}
 const bd=nb?gb/nb:0,od=no?go/no:0,ratio=od>.02?bd/od:bd>.4?9:1;
 return{sigma:nn>2000?med/(6*.6745):0,bd,od,ratio,blocky:nb>400&&ratio>1.8&&bd-od>.4}}
/* clean-up before enlarging (straight RGBA, returns a new array): soften the JPEG block edges, then a small edge-keeping blur against noise */
async function shpClean(px,w,h,ox,oy,an,job){const o=new Uint8ClampedArray(px);
 if(an.blocky){const T=clamp(4*an.bd+6,6,24),T2=T/2,
   f1=(i,s)=>{if(o[i+3]<200||o[i-s+3]<200)return;
    for(let c=0;c<3;c++){const p1=o[i-2*s+c],p0=o[i-s+c],q0=o[i+c],q1=o[i+s+c],d=q0-p0;
     if(d>=T||d<=-T||Math.abs(p1-p0)>=T2||Math.abs(q1-q0)>=T2)continue;
     let D=(4*d+p1-q1)/8;D=D<-T2?-T2:D>T2?T2:D;o[i-s+c]=p0+D;o[i+c]=q0-D;o[i-2*s+c]=p1+D/2;o[i+s+c]=q1-D/2}};
  for(let y=0;y<h;y++){for(let x=2;x<w-1;x++)if(((ox+x)&7)===0)f1((y*w+x)*4,4);if((y&31)===0)await shpTick(job,y/h*.15)}
  for(let y=2;y<h-1;y++){if(((oy+y)&7)===0)for(let x=0;x<w;x++)f1((y*w+x)*4,w*4);if((y&31)===0)await shpTick(job,.15+y/h*.15)}}
 if(an.sigma>1.2){const sr=2.4*an.sigma+2,inv=1/(6*sr*sr),LUT=new Float32Array(24400),ws=new Float32Array(25);
  for(let k=0;k<24400;k++)LUT[k]=Math.exp(-k*8*inv);
  for(let j=-2,k=0;j<=2;j++)for(let i=-2;i<=2;i++,k++)ws[k]=Math.exp(-(i*i+j*j)/2.42);
  const s=new Uint8ClampedArray(o);
  for(let y=0;y<h;y++){for(let x=0;x<w;x++){const i=(y*w+x)*4;if(s[i+3]<8)continue;const r=s[i],g=s[i+1],b=s[i+2];let W=0,R=0,G2=0,B=0,k=0;
    for(let j=-2;j<=2;j++){const yy=y+j<0?0:y+j>=h?h-1:y+j,rb=yy*w;for(let q=-2;q<=2;q++,k++){const xx=x+q<0?0:x+q>=w?w-1:x+q,m=(rb+xx)*4;if(s[m+3]<8)continue;
     const dr=s[m]-r,dg=s[m+1]-g,db=s[m+2]-b,wt=ws[k]*LUT[(dr*dr+dg*dg+db*db)>>3];W+=wt;R+=wt*s[m];G2+=wt*s[m+1];B+=wt*s[m+2]}}
    o[i]=R/W;o[i+1]=G2/W;o[i+2]=B/W}
   if((y&15)===0)await shpTick(job,.3+y/h*.7)}}
 return o}

/* ----- Lanczos-3 ----- */
function shpL3(t){t=t<0?-t:t;if(t<1e-7)return 1;if(t>=3)return 0;const p=Math.PI*t;return 3*Math.sin(p)*Math.sin(p/3)/(p*p)}
/* taps for output positions o0..o0+n-1 when enlarging f times: first source pixel, 6 weights, and the nearest source pixel on the left */
function shpTaps(f,o0,n){const ix=new Int32Array(n),nr=new Int32Array(n),wt=new Float32Array(n*6);
 for(let k=0;k<n;k++){const c=(o0+k+.5)/f-.5,j=Math.floor(c);ix[k]=j-2;nr[k]=j;let s=0;for(let t=0;t<6;t++){const v=shpL3(c-(j-2+t));wt[k*6+t]=v;s+=v}for(let t=0;t<6;t++)wt[k*6+t]/=s}
 return{ix,nr,wt}}
function shpCl(v,a,b){if(a>b){const t=a;a=b;b=t}return v<a?a:v>b?b:v}
function shpBuf(pool,k,n){let a=pool[k];if(!a||a.length<n)a=pool[k]=new Float32Array(n);return a}
/* sharpening for an f times enlargement: blur size, how far the clamp looks, strength, and the margin it needs */
function shpUpP(f){const sig=.5*f,R=Math.ceil(2.5*sig),k=new Float32Array(2*R+1);let s=0;for(let i=-R;i<=R;i++){const v=Math.exp(-i*i/(2*sig*sig));k[i+R]=v;s+=v}for(let i=0;i<k.length;i++)k[i]/=s;
 const r=Math.ceil(.75*f);return{f,R,k,r,amt:f<=2?.8:f===3?1:1.15,thr:2,m:R+r+2}}
/* the enlarged picture for the output rectangle (ox,oy,ow,oh) of a FW x FH picture enlarged f times, from source pixels px (straight
   RGBA) that cover the source rectangle (sx,sy,sw,sh). Returns straight RGBA bytes ow x oh. pool: buffers reused between bands */
function shpUpRect(px,sx,sy,sw,sh,FW,FH,f,ox,oy,ow,oh,P,pool){
 const OW=FW*f,OH=FH*f,m=P.m,ax=Math.max(0,ox-m),ay=Math.max(0,oy-m),bx=Math.min(OW,ox+ow+m),by=Math.min(OH,oy+oh+m),W2=bx-ax,H2=by-ay;
 const TX=shpTaps(f,ax,W2),TY=shpTaps(f,ay,H2),cx=(v,b)=>v<0?0:v>b?b:v;
 const r0=cx(TY.ix[0],FH-1),r1=cx(TY.ix[H2-1]+5,FH-1),nR=r1-r0+1,Hb=shpBuf(pool,'h',nR*W2*4),row=shpBuf(pool,'r',sw*4),cX=new Int32Array(W2*8),wt=TX.wt;
 for(let k=0;k<W2;k++){for(let t=0;t<6;t++)cX[k*8+t]=cx(cx(TX.ix[k]+t,FW-1)-sx,sw-1)*4;cX[k*8+6]=cx(cx(TX.nr[k],FW-1)-sx,sw-1)*4;cX[k*8+7]=cx(cx(TX.nr[k]+1,FW-1)-sx,sw-1)*4}
 for(let r=r0;r<=r1;r++){const b=cx(r-sy,sh-1)*sw*4;
  for(let x=0,i=b,q=0;x<sw;x++,i+=4,q+=4){const a=px[i+3]/255;row[q]=px[i]*a;row[q+1]=px[i+1]*a;row[q+2]=px[i+2]*a;row[q+3]=px[i+3]}
  let o=(r-r0)*W2*4;
  for(let k=0;k<W2;k++,o+=4){const q=k*6,c8=k*8;let s0=0,s1=0,s2=0,s3=0;
   for(let t=0;t<6;t++){const w=wt[q+t],j=cX[c8+t];s0+=w*row[j];s1+=w*row[j+1];s2+=w*row[j+2];s3+=w*row[j+3]}
   const n0=cX[c8+6],n1=cX[c8+7];Hb[o]=shpCl(s0,row[n0],row[n1]);Hb[o+1]=shpCl(s1,row[n0+1],row[n1+1]);Hb[o+2]=shpCl(s2,row[n0+2],row[n1+2]);Hb[o+3]=shpCl(s3,row[n0+3],row[n1+3])}}
 const V=shpBuf(pool,'v',W2*H2*4),rw=W2*4,tw=TY.wt;
 for(let k=0;k<H2;k++){const q=k*6,j0=TY.ix[k],a0=(cx(j0,FH-1)-r0)*rw,a1=(cx(j0+1,FH-1)-r0)*rw,a2=(cx(j0+2,FH-1)-r0)*rw,a3=(cx(j0+3,FH-1)-r0)*rw,a4=(cx(j0+4,FH-1)-r0)*rw,a5=(cx(j0+5,FH-1)-r0)*rw,
   n0=(cx(TY.nr[k],FH-1)-r0)*rw,n1=(cx(TY.nr[k]+1,FH-1)-r0)*rw,w0=tw[q],w1=tw[q+1],w2=tw[q+2],w3=tw[q+3],w4=tw[q+4],w5=tw[q+5];
  for(let c=0,o=k*rw;c<rw;c++,o++)V[o]=shpCl(w0*Hb[a0+c]+w1*Hb[a1+c]+w2*Hb[a2+c]+w3*Hb[a3+c]+w4*Hb[a4+c]+w5*Hb[a5+c],Hb[n0+c],Hb[n1+c])}
 return shpSharp(V,W2,H2,ox-ax,oy-ay,ow,oh,P,pool)}
/* separable blur S -> D (T: scratch) */
function shpBlur(S,D,T,W2,H2,K,R){
 for(let y=0;y<H2;y++){const b=y*W2;for(let x=0;x<W2;x++){let s=0;for(let t=-R;t<=R;t++){const xx=x+t;s+=K[t+R]*S[b+(xx<0?0:xx>=W2?W2-1:xx)]}T[b+x]=s}}
 for(let y=0;y<H2;y++){const b=y*W2;D.fill(0,b,b+W2);for(let t=-R;t<=R;t++){const yy=y+t,c=(yy<0?0:yy>=H2?H2-1:yy)*W2,w=K[t+R];for(let x=0;x<W2;x++)D[b+x]+=w*T[c+x]}}}
/* min and max over a (2r+1) square; values below 0 do not count (see-through pixels) */
function shpMinMax(S,MN,MX,T1,T2,W2,H2,r){
 for(let y=0;y<H2;y++){const b=y*W2;for(let x=0;x<W2;x++){let mn=1e9,mx=-1e9;for(let t=-r;t<=r;t++){const xx=x+t;if(xx<0||xx>=W2)continue;const v=S[b+xx];if(v<0)continue;if(v<mn)mn=v;if(v>mx)mx=v}T1[b+x]=mn;T2[b+x]=mx}}
 for(let y=0;y<H2;y++){const b=y*W2;for(let x=0;x<W2;x++){MN[b+x]=1e9;MX[b+x]=-1e9}for(let t=-r;t<=r;t++){const yy=y+t;if(yy<0||yy>=H2)continue;const c=yy*W2;for(let x=0;x<W2;x++){const a=T1[c+x],z=T2[c+x];if(a<MN[b+x])MN[b+x]=a;if(z>MX[b+x])MX[b+x]=z}}}}
/* halo-free sharpening of the premultiplied picture V (W2 x H2), then back to straight colour for the part (dx,dy,ow,oh):
   an unsharp mask on luma and on alpha, each kept between the darkest and brightest value nearby, with a small threshold so flat noise stays down */
function shpSharp(V,W2,H2,dx,dy,ow,oh,P,pool){const n=W2*H2,K=P.k,R=P.R;
 const Yp=shpBuf(pool,'yp',n),A=shpBuf(pool,'a',n),Ys=shpBuf(pool,'ys',n),T=shpBuf(pool,'t',n),T2=shpBuf(pool,'t2',n),gY=shpBuf(pool,'gy',n),gA=shpBuf(pool,'ga',n),mn=shpBuf(pool,'mn',n),mx=shpBuf(pool,'mx',n),an=shpBuf(pool,'an',n),ax=shpBuf(pool,'ax',n);
 let opq=true;
 for(let i=0,j=0;i<n;i++,j+=4){const a=V[j+3],y=.299*V[j]+.587*V[j+1]+.114*V[j+2];A[i]=a;Yp[i]=y;Ys[i]=a>2?y*255/a:-1;if(a<254.5)opq=false}
 shpBlur(Yp,gY,T,W2,H2,K,R);shpMinMax(Ys,mn,mx,T,T2,W2,H2,P.r);
 if(!opq){shpBlur(A,gA,T,W2,H2,K,R);shpMinMax(A,an,ax,T,T2,W2,H2,P.r)}
 const out=new Uint8ClampedArray(ow*oh*4),amt=P.amt,thr=P.thr;
 for(let y=0;y<oh;y++){let i=(y+dy)*W2+dx,o=y*ow*4;for(let x=0;x<ow;x++,i++,o+=4){const j=i*4,a=A[i];
   if(a<=2){out[o]=V[j];out[o+1]=V[j+1];out[o+2]=V[j+2];out[o+3]=a;continue}
   let a2=a;if(!opq){a2=a+amt*(a-gA[i]);a2=a2<an[i]?an[i]:a2>ax[i]?ax[i]:a2}
   const ga=opq?255:gA[i],ys=Ys[i],by=ga>2?gY[i]*255/ga:ys;let d=ys-by;d=d>thr?d-thr:d<-thr?d+thr:0;let y2=ys+amt*d;y2=y2<mn[i]?mn[i]:y2>mx[i]?mx[i]:y2;
   const dY=y2-ys,k=255/a;out[o]=V[j]*k+dY;out[o+1]=V[j+1]*k+dY;out[o+2]=V[j+2]*k+dY;out[o+3]=a2}}
 return out}

/* ----- sharp shapes ----- */
const SHP_LIN=(()=>{const a=new Float32Array(256);for(let i=0;i<256;i++){const c=i/255;a[i]=c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)}return a})();
function shpLabF(t){return t>.008856?Math.cbrt(t):7.787*t+16/116}
function shpLab(r,g,b,o,k){const R=SHP_LIN[r],G2=SHP_LIN[g],B=SHP_LIN[b],x=shpLabF((R*.4124+G2*.3576+B*.1805)/.95047),y=shpLabF(R*.2126+G2*.7152+B*.0722),z=shpLabF((R*.0193+G2*.1192+B*.9505)/1.08883);o[k]=116*y-16;o[k+1]=500*(x-y);o[k+2]=200*(y-z)}
/* the picture at the size it is traced at (long side 520-1200 px): small pictures are enlarged first (smoother outlines), big ones made smaller (faster) */
async function shpTraceSrc(src,job){const w=src.width,h=src.height,L=Math.max(w,h);
 if(L<520){const f=Math.min(8,Math.ceil(620/L)),OW=w*f,OH=h*f,px=shpPix(src,0,0,w,h),P=shpUpP(f),out=new Uint8ClampedArray(OW*OH*4),pool={};
  for(let y=0;y<OH;y+=64){const n=Math.min(64,OH-y);out.set(shpUpRect(px,0,0,w,h,w,h,f,0,y,OW,n,P,pool),y*OW*4);await shpTick(job,y/OH)}
  return{px:out,w:OW,h:OH,f}}
 if(L>1200){const k=1200/L,c=cv(w*k,h*k),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(src,0,0,c.width,c.height);
  const r={px:x.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};shpFree(c);return r}
 return{px:shpPix(src,0,0,w,h),w,h}}
/* step A (once per picture). Every solid pixel gets a kind (T.kd): 1 flat (inside a colour), 3-6 on the way from one colour to another
   (a soft edge; the number says in which direction), 7-10 the middle of a thin line (lighter or darker than both sides), 2 anything else.
   Only pixels that are not on a soft edge vote for the colours, so the in-between colours of soft edges never become colours of their own.
   The votes go into a small colour table, k-means in Lab (16 colours, spread-out start, weighted by pixels) groups them, the pale copies of a
   thin line's colour (line pixels only half covered) are dropped, and then the two closest groups are joined again and again: that gives
   the colours for 8, 7 ... 1 (T.km[k]) and the number to start with (T.auto: where the next two groups are clearly different colours). */
async function shpTA(T,job){const{px,w,h}=T,n=w*h,lab=new Float32Array(n*3),op=new Uint8Array(n),kd=new Uint8Array(n);let nop=0;
 for(let i=0;i<n;i++){const j=i*4;if(px[j+3]>=128){op[i]=1;nop++;shpLab(px[j],px[j+1],px[j+2],lab,i*3)}if((i&32767)===0)await shpTick(job,i/n*.4)}
 T.lab=lab;T.op=op;T.kd=kd;T.nop=nop;T.trans=nop<n*.995;T.km=[null];T.auto=1;if(!nop)return;
 const DX=[1,0,1,1],DY=[0,1,1,-1],d2=(i,j)=>{const a=lab[i*3]-lab[j*3],b=lab[i*3+1]-lab[j*3+1],c=lab[i*3+2]-lab[j*3+2];return a*a+b*b+c*c};
 for(let y=0;y<h;y++){for(let x=0;x<w;x++){const i=y*w+x;if(!op[i])continue;
   if(x>0&&x<w-1&&y>0&&y<h-1&&op[i-1]&op[i+1]&op[i-w]&op[i+w]&&d2(i,i-1)<=16&&d2(i,i+1)<=16&&d2(i,i-w)<=16&&d2(i,i+w)<=16){
    /* flat: level over 4 px in every direction too (the fading end of a blurry edge is not) */
    let lv=1;for(let d=0;d<4&&lv;d++){const dx=DX[d],dy=DY[d];if(x<2*dx||x+2*dx>=w||y-2*dy<0||y+2*dy<0||y-2*dy>=h||y+2*dy>=h)continue;const o=dy*w+dx;if(op[i-2*o]&&op[i+2*o]&&d2(i-2*o,i+2*o)>36)lv=0}
    if(lv){kd[i]=1;continue}}
   let tb=0,td=-1,rb=0,rd=-1;const p0=lab[i*3],p1=lab[i*3+1],p2=lab[i*3+2];
   for(let d=0;d<4;d++){const dx=DX[d],dy=DY[d];if(x<2*dx||x+2*dx>=w||y-2*dy<0||y+2*dy<0||y-2*dy>=h||y+2*dy>=h)continue;
    const o=dy*w+dx,a=i-2*o,b=i+2*o;if(!op[a]||!op[b])continue;
    const u0=lab[a*3]-p0,u1=lab[a*3+1]-p1,u2=lab[a*3+2]-p2,v0=lab[b*3]-p0,v1=lab[b*3+1]-p1,v2=lab[b*3+2]-p2,uu=u0*u0+u1*u1+u2*u2,vv=v0*v0+v1*v1+v2*v2;
    if(uu<25||vv<25)continue;const cs=(u0*v0+u1*v1+u2*v2)/Math.sqrt(uu*vv);
    if(cs<-.5){/* between its two sides; a pixel on a level stretch (2 px or more of one colour) is not */
     const m=Math.max(2.25,.04*Math.min(uu,vv));if(op[i-o]&&d2(i,i-o)<m||op[i+o]&&d2(i,i+o)<m)continue;
     const s=d2(a,b);if(s>tb){tb=s;td=d}}
    else if(cs>.5){const s=Math.min(uu,vv);if(s>=36&&s>rb){rb=s;rd=d}}}
   kd[i]=td>=0?3+td:rd>=0?7+rd:2}
  if((y&31)===0)await shpTick(job,.4+y/h*.4)}
 /* votes: 32 x 32 x 32 table over red, green, blue; each used cell keeps its pixel count, Lab and RGB sums and how many were thin-line pixels */
 const cell=new Int32Array(32768).fill(-1),bs=[];let nb=0,votes=0;
 const vote=all=>{for(let i=0;i<n;i++){const k=kd[i];if(!op[i]||!all&&k>=2&&k<=6)continue;const j=i*4,q=(px[j]>>3)<<10|(px[j+1]>>3)<<5|px[j+2]>>3;let c=cell[q];if(c<0){c=cell[q]=nb++;bs.push(0,0,0,0,0,0,0,0)}
   const o=c*8;bs[o]++;bs[o+1]+=lab[i*3];bs[o+2]+=lab[i*3+1];bs[o+3]+=lab[i*3+2];bs[o+4]+=px[j];bs[o+5]+=px[j+1];bs[o+6]+=px[j+2];if(k>=7)bs[o+7]++;votes++}};
 vote(false);if(votes<Math.min(60,nop)){cell.fill(-1);bs.length=0;nb=0;votes=0;vote(true)}
 await shpTick(job,.85);
 const bl=new Float32Array(nb*3);for(let c=0;c<nb;c++){const o=c*8,q=bs[o];bl[c*3]=bs[o+1]/q;bl[c*3+1]=bs[o+2]/q;bl[c*3+2]=bs[o+3]/q}
 /* k-means on the cells: start with the fullest cell, then always the cell that is far from every start and not tiny */
 const K0=Math.min(16,nb),cen=new Float32Array(K0*3),dm=new Float32Array(nb).fill(1e12),as=new Int16Array(nb);
 const dc=(c,j)=>{const a=bl[c*3]-cen[j*3],b=bl[c*3+1]-cen[j*3+1],e=bl[c*3+2]-cen[j*3+2];return a*a+b*b+e*e};
 let pick=0;for(let c=1;c<nb;c++)if(bs[c*8]>bs[pick*8])pick=c;
 for(let j=0;j<K0;j++){cen[j*3]=bl[pick*3];cen[j*3+1]=bl[pick*3+1];cen[j*3+2]=bl[pick*3+2];let best=-1;pick=0;
  for(let c=0;c<nb;c++){const v=dc(c,j);if(v<dm[c])dm[c]=v;const s=dm[c]*Math.sqrt(bs[c*8])*(bs[c*8]<3?.05:1);if(s>best){best=s;pick=c}}}
 const sum=new Float64Array(K0*8);
 for(let it=0;it<12;it++){let ch=0;sum.fill(0);
  for(let c=0;c<nb;c++){let b=0,bd=dc(c,0);for(let j=1;j<K0;j++){const v=dc(c,j);if(v<bd){bd=v;b=j}}if(as[c]!==b||!it){as[c]=b;ch++}for(let t=0;t<8;t++)sum[b*8+t]+=bs[c*8+t]}
  for(let j=0;j<K0;j++){const q=sum[j*8];if(q){cen[j*3]=sum[j*8+1]/q;cen[j*3+1]=sum[j*8+2]/q;cen[j*3+2]=sum[j*8+3]/q}}
  if(!ch)break;await shpTick(job,.85+it/12*.1)}
 /* groups: {n pixels, Lab, RGB sums, r thin-line pixels} */
 let gs=[];for(let j=0;j<K0;j++){const q=sum[j*8];if(q)gs.push({n:q,L:sum[j*8+1]/q,a:sum[j*8+2]/q,b:sum[j*8+3]/q,R:sum[j*8+4],G:sum[j*8+5],B:sum[j*8+6],r:sum[j*8+7]})}
 const dg=(p,q)=>Math.hypot(p.L-q.L,p.a-q.a,p.b-q.b);
 /* a thin-line group that lies between two other groups in colour is the pale copy of a line (pixels only partly covered by it), not a colour */
 gs=gs.filter(c=>{if(c.r<.6*c.n)return true;for(const A of gs)for(const B of gs){if(A===B||A===c||B===c)continue;const ab=dg(A,B);if(ab<20)continue;
   const t=((c.L-A.L)*(B.L-A.L)+(c.a-A.a)*(B.a-A.a)+(c.b-A.b)*(B.b-A.b))/(ab*ab);if(t<.12||t>.88)continue;
   if(Math.hypot(c.L-A.L-t*(B.L-A.L),c.a-A.a-t*(B.a-A.a),c.b-A.b-t*(B.b-A.b))<=Math.max(6,.12*ab))return false}return true});
 const join=(p,q)=>{const m=p.n+q.n;return{n:m,L:(p.L*p.n+q.L*q.n)/m,a:(p.a*p.n+q.a*q.n)/m,b:(p.b*p.n+q.b*q.n)/m,R:p.R+q.R,G:p.G+q.G,B:p.B+q.B,r:p.r+q.r}};
 const level=()=>{const k=gs.length,o=gs.slice().sort((p,q)=>q.n-p.n),c=new Float32Array(k*3),hex=[];o.forEach((g,i)=>{c[i*3]=g.L;c[i*3+1]=g.a;c[i*3+2]=g.b;hex.push('#'+shpH2(g.R/g.n)+shpH2(g.G/g.n)+shpH2(g.B/g.n))});return{c,hex,n:k}};
 /* a group with next to no pixels is a stray (a few odd pixels), not a colour: it joins the group closest in colour */
 for(const minN=Math.max(6,1.5e-4*votes);gs.length>1;){let s=-1;for(let i=0;i<gs.length;i++)if(gs[i].n<minN&&(s<0||gs[i].n<gs[s].n))s=i;if(s<0)break;
  let b=-1,bd=1e9;for(let j=0;j<gs.length;j++)if(j!==s){const v=dg(gs[s],gs[j]);if(v<bd){bd=v;b=j}}gs[b]=join(gs[b],gs[s]);gs.splice(s,1)}
 let auto=0;const km=T.km;
 while(gs.length>=1){const k=gs.length;if(k<=8)km[k]=level();if(k===1)break;
  /* the cheapest pair to join: close in colour; a group with very few pixels joins more easily */
  let bi=0,bj=1,bc=1e9;for(let i=0;i<k;i++)for(let j=i+1;j<k;j++){const f=Math.min(gs[i].n,gs[j].n)/votes,c=dg(gs[i],gs[j])*clamp(Math.pow(f/.003,.3),.45,1);if(c<bc){bc=c;bi=i;bj=j}}
  if(!auto&&bc>=12)auto=k;gs[bi]=join(gs[bi],gs[bj]);gs.splice(bj,1)}
 let top=0;for(let k=1;k<=8;k++){if(km[k])top=k;else km[k]=km[top]}
 T.auto=clamp(auto||1,Math.min(top,T.trans?1:2),8)}
/* how many colours to start with */
function shpAutoN(T){return T.auto}
/* step B: each solid pixel gets a colour (0..k-1; 255 = see-through). Flat pixels take the closest colour. A thin-line pixel that is only
   partly covered takes the line's colour (the colour it is a mix of, with the colour on both sides). A soft-edge pixel looks both ways across
   the edge for the first pixels that are not edge, and takes the closer of those two colours, so an edge between two colours never gets a
   rim of a third one. Then low Detail smooths ragged borders, and specks smaller than minA are merged into their neighbour */
async function shpTB(T,k,d,job){const{w,h,lab,op,kd,px}=T,n=w*h,C=T.km[k].c,K=T.km[k].n,lb=new Uint8Array(n).fill(255),nr=new Uint8Array(n);
 const D=(i,j)=>{const a=lab[i*3]-C[j*3],b=lab[i*3+1]-C[j*3+1],c=lab[i*3+2]-C[j*3+2];return a*a+b*b+c*c},DX=[1,0,1,1],DY=[0,1,1,-1];
 for(let i=0;i<n;i++){if(!op[i])continue;let b=0,bd=D(i,0);for(let j=1;j<K;j++){const v=D(i,j);if(v<bd){bd=v;b=j}}nr[i]=b;if(kd[i]<3||kd[i]>6)lb[i]=b;if((i&32767)===0)await shpTick(job,i/n*.3)}
 for(let i=0;i<n;i++){const q=kd[i];if(q<7)continue;const o=DY[q-7]*w+DX[q-7],s=nr[i-2*o];if(nr[i+2*o]!==s||nr[i]!==s)continue;
  const p0=lab[i*3]-C[s*3],p1=lab[i*3+1]-C[s*3+1],p2=lab[i*3+2]-C[s*3+2],ps=p0*p0+p1*p1+p2*p2;let bx=-1,bd=.81*ps;
  for(let j=0;j<K;j++){if(j===s)continue;const e0=C[j*3]-C[s*3],e1=C[j*3+1]-C[s*3+1],e2=C[j*3+2]-C[s*3+2],t=clamp((p0*e0+p1*e1+p2*e2)/(e0*e0+e1*e1+e2*e2||1),.45,1),f0=p0-t*e0,f1=p1-t*e1,f2=p2-t*e2,v=f0*f0+f1*f1+f2*f2;if(v<bd){bd=v;bx=j}}
  if(bx>=0)lb[i]=bx}
 await shpTick(job,.4);
 for(let y=0;y<h;y++){for(let x=0;x<w;x++){const i=y*w+x,q=kd[i];if(q<3||q>6)continue;const dx=DX[q-3],dy=DY[q-3];
   /* 255 see-through, 254 nothing found */
   const look=s=>{let X=x,Y=y;for(let t=0;t<12;t++){X+=s*dx;Y+=s*dy;if(X<0||Y<0||X>=w||Y>=h)return 254;const j=Y*w+X;if(!op[j])return 255;if(kd[j]<3||kd[j]>6)return lb[j]}return 254};
   const a=look(-1),b=look(1);lb[i]=a<K&&b<K?(D(i,a)<=D(i,b)?a:b):a<K&&b===255?a:b<K&&a===255?b:nr[i]}
  if((y&63)===0)await shpTick(job,.4+y/h*.3)}
 /* four pixels that meet like a chessboard (a b / b a): a thin slanted line broken into bits that only touch at their corners.
    The colour that the four pixels are closer to is joined up (one of the other two pixels takes it), so the line stays in one piece */
 for(let ps=0;ps<2;ps++){for(let y=0;y<h-1;y++){for(let x=0;x<w-1;x++){const i=y*w+x,a=lb[i],b=lb[i+1];if(a===b||lb[i+w+1]!==a||lb[i+w]!==b)continue;
    if(a<K&&b<K){const ja=D(i+1,a)<=D(i+w,a)?i+1:i+w,jb=D(i,b)<=D(i+w+1,b)?i:i+w+1;
     if(D(i,a)+D(i+w+1,a)+D(i+1,a)+D(i+w,a)<=D(i,b)+D(i+w+1,b)+D(i+1,b)+D(i+w,b))lb[ja]=a;else lb[jb]=b}
    else if(a<K){const j=px[(i+1)*4+3]>=px[(i+w)*4+3]?i+1:i+w;if(px[j*4+3]>=64)lb[j]=a}
    else if(b<K){const j=px[i*4+3]>=px[(i+w+1)*4+3]?i:i+w+1;if(px[j*4+3]>=64)lb[j]=b}}
   if((y&127)===0)await shpTick(job)}}
 /* low detail: a majority filter also smooths ragged borders */
 const passes=d<=2?2:d<=4?1:0;if(passes){const cn=new Uint16Array(256),tmp=new Uint8Array(n);
  for(let ps=0;ps<passes;ps++){tmp.set(lb);for(let y=1;y<h-1;y++){for(let x=1;x<w-1;x++){const i=y*w+x;let best=tmp[i],bc=0;
     for(let j=-1;j<=1;j++)for(let q=-1;q<=1;q++)cn[tmp[i+j*w+q]]++;
     for(let j=-1;j<=1;j++)for(let q=-1;q<=1;q++){const l=tmp[i+j*w+q];if(cn[l]>bc){bc=cn[l];best=l}}
     for(let j=-1;j<=1;j++)for(let q=-1;q<=1;q++)cn[tmp[i+j*w+q]]=0;
     if(bc>=6)lb[i]=best}if((y&63)===0)await shpTick(job)}}}
 const minA=Math.max(2,Math.round(n*Math.pow(10,-6.3+.36*(10-d))));
 await shpSpecks(lb,w,h,minA,job);await shpSpecks(lb,w,h,minA,job);return lb}
/* merge every patch (of one colour, or see-through) smaller than minA pixels into the colour it shares the longest border with */
async function shpSpecks(lb,w,h,minA,job){const n=w*h,cid=new Int32Array(n).fill(-1),q=new Int32Array(n),st=[],ar=[];let nc=0,qe=0;
 for(let s=0;s<n;s++){if(cid[s]>=0)continue;const l=lb[s],s0=qe;cid[s]=nc;q[qe++]=s;let qh=s0;
  while(qh<qe){const i=q[qh++],x=i%w;
   if(x>0&&cid[i-1]<0&&lb[i-1]===l){cid[i-1]=nc;q[qe++]=i-1}if(x<w-1&&cid[i+1]<0&&lb[i+1]===l){cid[i+1]=nc;q[qe++]=i+1}
   if(i>=w&&cid[i-w]<0&&lb[i-w]===l){cid[i-w]=nc;q[qe++]=i-w}if(i<n-w&&cid[i+w]<0&&lb[i+w]===l){cid[i+w]=nc;q[qe++]=i+w}}
  st.push(s0);ar.push(qe-s0);nc++;if((nc&255)===0)await shpTick(job)}
 const small=[];for(let c=0;c<nc;c++)if(ar[c]<minA)small.push(c);small.sort((a,b)=>ar[a]-ar[b]);
 const tally=new Float64Array(256);
 for(const c of small){const s0=st[c],s1=s0+ar[c],own=lb[q[s0]],seen=[];
  for(let t=s0;t<s1;t++){const i=q[t],x=i%w,v=j=>{const l=lb[j];if(l!==own){if(!tally[l])seen.push(l);tally[l]++}};if(x>0)v(i-1);if(x<w-1)v(i+1);if(i>=w)v(i-w);if(i<n-w)v(i+w)}
  let best=-1,bv=0;for(const l of seen){if(tally[l]>bv){bv=tally[l];best=l}tally[l]=0}
  if(best>=0)for(let t=s0;t<s1;t++)lb[q[t]]=best}}
/* the colour of each label (the mean colour of the pixels that voted for it), how much of the picture it covers, biggest first */
function shpColsOf(T,lb,k){const n=T.w*T.h,K=T.km[k].n,cnt=new Array(k).fill(0);let tot=0;
 for(let i=0;i<n;i++){const l=lb[i];if(l<K){cnt[l]++;tot++}}
 return{hex:Array.from({length:k},(_,l)=>T.km[k].hex[l]||'#000000'),cnt,tot:tot||1,ord:[...Array(k).keys()].filter(l=>cnt[l]>0).sort((a,b)=>cnt[b]-cnt[a])}}
/* a picture with no see-through parts: the colour that fills most of its border is probably the background */
function shpBgGuess(T,lb,k){if(T.trans||k<2)return[];const{w,h}=T,c=new Float64Array(k);let t=0;const add=i=>{const l=lb[i];if(l<k){c[l]++;t++}};
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=1;y<h-1;y++){add(y*w);add(y*w+w-1)}
 let b=0;for(let l=1;l<k;l++)if(c[l]>c[b])b=l;return t&&c[b]>=.6*t?[b]:[]}
/* the layer's own background removal, done on the colour map instead of on the pixels, so no rim of half-removed pixels is left:
   'white' takes away every colour close to white; 'edges' takes away the colours found on the picture's border, from the border
   inwards (the same colour shut inside a shape, like the middle of a ring, stays) */
function shpBgCut(T,lb,k,mode,tol){const{w,h}=T,n=w*h,km=T.km[k],K=km.n,bgl=new Uint8Array(256);let any=false;
 if(mode==='white'){const lim=clamp(+tol||30,2,100)*2.2*1.15;
  for(let l=0;l<K;l++){const c=km.hex[l];if(Math.hypot(255-parseInt(c.slice(1,3),16),255-parseInt(c.slice(3,5),16),255-parseInt(c.slice(5,7),16))<lim){bgl[l]=1;any=true}}
  if(any)for(let i=0;i<n;i++)if(lb[i]<K&&bgl[lb[i]])lb[i]=255;return}
 if(mode!=='edges'||w<8||h<8)return;
 /* border colours: those under the four corners and the middle of the top and bottom edge, when they fill a good part of the border */
 const cnt=new Float64Array(256);let tot=0;const add=i=>{cnt[lb[i]]++;tot++};
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=1;y<h-1;y++){add(y*w);add(y*w+w-1)}
 for(const[x,y]of[[3,3],[w-4,3],[3,h-4],[w-4,h-4],[w>>1,3],[w>>1,h-4]]){const l=lb[y*w+x];if(l<K&&cnt[l]>=.12*tot){bgl[l]=1;any=true}}
 if(!any)return;
 const vis=new Uint8Array(n),st=[],push=i=>{if(vis[i])return;const l=lb[i];if(l===255||l<K&&bgl[l]){vis[i]=1;st.push(i)}};
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(st.length){const i=st.pop(),x=i%w;lb[i]=255;if(x>0)push(i-1);if(x<w-1)push(i+1);if(i>=w)push(i-w);if(i<n-w)push(i+w)}}
/* step C: the borders between colours. Pixel corners are the points; a border edge lies between two pixels of different labels
   (outside the picture counts as see-through). Corners where 3 or 4 edges meet are junctions; a chain runs from junction to junction
   (or round a closed loop) and always has the same two colours on its sides. Each chain is smoothed and fitted once, and both colours
   use that same curve, so neighbouring shapes meet exactly. Soft (anti-aliased) edges say where the border really runs inside a pixel:
   every border edge is moved to that place (at most half a pixel), so slanted lines come out straight and thin lines keep their width. */
async function shpTC(T,lb,k,d,s,job){const{w,h,lab,op,px}=T,C=T.km[k].c,W1=w+1,L=(x,y)=>x<0||y<0||x>=w||y>=h?255:lb[y*w+x];
 /* how much of pixel (x,y) is colour b (0 = all colour a, 1 = all b) for a border between a and b; 255 = see-through, told by the alpha */
 const part=(x,y,a,b)=>{if(x<0||y<0||x>=w||y>=h)return b===255?1:0;const i=y*w+x;if(b===255)return 1-px[i*4+3]/255;if(a===255)return px[i*4+3]/255;if(!op[i])return lb[i]===b?1:0;
  const e0=C[b*3]-C[a*3],e1=C[b*3+1]-C[a*3+1],e2=C[b*3+2]-C[a*3+2];return clamp(((lab[i*3]-C[a*3])*e0+(lab[i*3+1]-C[a*3+1])*e1+(lab[i*3+2]-C[a*3+2])*e2)/(e0*e0+e1*e1+e2*e2||1),0,1)};
 /* the edge that starts at corner (x,y) in direction r: how far the real border lies from it, towards its right-hand pixel (-0.5 to 0.5) */
 const LX=[0,0,-1,-1],LY=[-1,0,0,-1],RX=[0,-1,-1,0],RY=[0,0,-1,-1];
 const sub=(x,y,r,a,b)=>{const fl=part(x+LX[r],y+LY[r],a,b),fr=part(x+RX[r],y+RY[r],a,b),g=fr-fl;if(fl>.55||fr<.45||g<.01)return 0;return clamp(g>=.5?1-fl-fr:(.5-fl)/g-.5,-.5,.5)};
 const He=new Uint8Array(w*(h+1)),Ve=new Uint8Array(W1*h),deg=new Uint8Array(W1*(h+1));
 for(let y=0;y<=h;y++){for(let x=0;x<w;x++)if(L(x,y-1)!==L(x,y)){He[y*w+x]=1;deg[y*W1+x]++;deg[y*W1+x+1]++}if((y&127)===0)await shpTick(job)}
 for(let y=0;y<h;y++){for(let x=0;x<=w;x++)if(L(x-1,y)!==L(x,y)){Ve[y*W1+x]=1;deg[y*W1+x]++;deg[(y+1)*W1+x]++}if((y&127)===0)await shpTick(job)}
 const DX=[1,0,-1,0],DY=[0,1,0,-1];
 /* 1 = an edge not walked yet */
 const has=(x,y,r)=>r===0?x<w&&He[y*w+x]===1:r===2?x>0&&He[y*w+x-1]===1:r===1?y<h&&Ve[y*W1+x]===1:y>0&&Ve[(y-1)*W1+x]===1;
 const mark=(x,y,r)=>{if(r===0)He[y*w+x]=3;else if(r===2)He[y*w+x-1]=3;else if(r===1)Ve[y*W1+x]=3;else Ve[(y-1)*W1+x]=3};
 const sides=(x,y,r)=>r===0?[L(x,y-1),L(x,y)]:r===1?[L(x,y),L(x-1,y)]:r===2?[L(x-1,y),L(x-1,y-1)]:[L(x-1,y-1),L(x,y-1)];
 const walk=(x0,y0,r0,cl)=>{const p=[x0,y0],e=[],[a,b]=sides(x0,y0,r0);let x=x0,y=y0,r=r0;
  for(let g=0;g<4e6;g++){mark(x,y,r);e.push(sub(x,y,r,a,b));x+=DX[r];y+=DY[r];
   if(cl?x===x0&&y===y0:deg[y*W1+x]!==2){if(!cl)p.push(x,y);break}
   p.push(x,y);let nd=-1;for(const t of[r,(r+1)&3,(r+3)&3])if(has(x,y,t)){nd=t;break}if(nd<0)break;r=nd}
  return{p,e,a,b,cl}};
 const ch=[];
 for(let y=0;y<=h;y++){for(let x=0;x<=w;x++){const g=deg[y*W1+x];if(!g||g===2)continue;for(let r=0;r<4;r++)if(has(x,y,r))ch.push(walk(x,y,r,false))}if((y&63)===0)await shpTick(job)}
 for(let y=0;y<=h;y++){for(let x=0;x<w;x++)if(He[y*w+x]===1)ch.push(walk(x,y,0,true));if((y&63)===0)await shpTick(job)}
 /* fitting settings: Smoothness s (1-10) and Detail d (1-10) */
 /* a picture that was enlarged f times before tracing holds f times less detail per pixel: the distances grow with it */
 const u=clamp((T.f||1)/2,1,3),P={k:Math.round(4*u),cos:Math.cos((30+4*s)*Math.PI/180),sig:(.2+.16*s)*u,lin:(.2+.03*(10-d)+.01*s)*u,sl:24*u,cm:.75*u+.25,eps:(.2+.045*(10-d)+.03*s)*u};
 const F=[];for(let i=0;i<ch.length;i++){F.push(shpFit(ch[i],P));if((i&63)===0)await shpTick(job,i/ch.length)}
 /* each colour: its chains joined into closed loops (with evenodd any way of joining them at a junction fills the same area) */
 const dec=Math.max(w,h)>900?10:100,fm=v=>String(Math.round(v*dec)/dec),key=(x,y)=>y*W1+x,by=new Map();
 ch.forEach((c,i)=>{for(const l of[c.a,c.b])if(l<k){let a=by.get(l);if(!a)by.set(l,a=[]);a.push(i)}});
 const segStr=(i,fwd)=>{const f=F[i],g=f.g;let s2='';
  if(fwd){for(let t=0;t<g.length;){if(g[t]===0){s2+='L'+fm(g[t+1])+' '+fm(g[t+2]);t+=3}else{s2+='C'+fm(g[t+1])+' '+fm(g[t+2])+' '+fm(g[t+3])+' '+fm(g[t+4])+' '+fm(g[t+5])+' '+fm(g[t+6]);t+=7}}return s2}
  const st=[];for(let t=0;t<g.length;){st.push(t);t+=g[t]===0?3:7}
  for(let j=st.length-1;j>=0;j--){const t=st[j],pv=j?st[j-1]:-1,px=pv<0?f.sx:g[pv]===0?g[pv+1]:g[pv+5],py=pv<0?f.sy:g[pv]===0?g[pv+2]:g[pv+6];
   s2+=g[t]===0?'L'+fm(px)+' '+fm(py):'C'+fm(g[t+3])+' '+fm(g[t+4])+' '+fm(g[t+1])+' '+fm(g[t+2])+' '+fm(px)+' '+fm(py)}
  return s2};
 const paths=[];let loops=0;
 for(const[l,ids]of by){const at=new Map(),used=new Uint8Array(ch.length);let dd='';
  for(const i of ids){const c=ch[i];if(c.cl)continue;const p=c.p;for(const kk of[key(p[0],p[1]),key(p[p.length-2],p[p.length-1])]){let a=at.get(kk);if(!a)at.set(kk,a=[]);a.push(i)}}
  for(const i of ids){if(used[i])continue;used[i]=1;const c=ch[i],f=F[i];dd+='M'+fm(f.sx)+' '+fm(f.sy);loops++;
   if(c.cl){dd+=segStr(i,true)+'Z';continue}
   const s0=key(c.p[0],c.p[1]);let cur=i,fwd=true;
   for(let g=0;g<1e6;g++){dd+=segStr(cur,fwd);const p=ch[cur].p,e=fwd?key(p[p.length-2],p[p.length-1]):key(p[0],p[1]);if(e===s0)break;
    const lst=at.get(e)||[];let nx=-1;for(const j of lst)if(!used[j]){nx=j;break}if(nx<0)break;used[nx]=1;const q=ch[nx].p;fwd=key(q[0],q[1])===e;cur=nx}
   dd+='Z'}
  paths.push({lab:l,d:dd});await shpTick(job)}
 const ord=new Map(T.cl?T.cl.ord.map((l,i)=>[l,i]):[]);paths.sort((a,b)=>(ord.get(a.lab)??99)-(ord.get(b.lab)??99));
 return{w,h,paths,loops}}
/* one chain: midpoints of its unit steps (ends stay), corners, light smoothing between fixed points, long straight runs as lines
   (Ramer-Douglas-Peucker), the rest as cubic Beziers. Returns {sx,sy,g}: g = [0,x,y] lines and [1,x1,y1,x2,y2,x,y] curves */
function shpFit(c,P){const v=c.p,nv=v.length>>1,cl=c.cl,e=c.e;let Q;
 /* an edge runs (dx,dy); its right-hand side is (-dy,dx) */
 if(cl){Q=new Float64Array(nv*2);for(let i=0;i<nv;i++){const j=(i+1)%nv,dx=v[2*j]-v[2*i],dy=v[2*j+1]-v[2*i+1];Q[2*i]=(v[2*i]+v[2*j])/2-dy*e[i];Q[2*i+1]=(v[2*i+1]+v[2*j+1])/2+dx*e[i]}}
 else{Q=new Float64Array((nv+1)*2);Q[0]=v[0];Q[1]=v[1];for(let i=0;i<nv-1;i++){const dx=v[2*i+2]-v[2*i],dy=v[2*i+3]-v[2*i+1];Q[2*i+2]=(v[2*i]+v[2*i+2])/2-dy*e[i];Q[2*i+3]=(v[2*i+1]+v[2*i+3])/2+dx*e[i]}Q[2*nv]=v[2*nv-2];Q[2*nv+1]=v[2*nv-1]}
 const n=Q.length>>1,g=[];
 if(!cl&&n<=3){g.push(0,Q[2*n-2],Q[2*n-1]);return{sx:Q[0],sy:Q[1],g}}
 if(cl&&n<6){for(let i=1;i<n;i++)g.push(0,Q[2*i],Q[2*i+1]);g.push(0,Q[0],Q[1]);return{sx:Q[0],sy:Q[1],g}}
 /* corners: the turn between the points K before and K after is sharper than the limit, and the sharpest nearby */
 const K=Math.min(P.k,Math.floor((n-1)/3)),at=i=>cl?((i%n)+n)%n:i,cs=new Float64Array(n).fill(1),fx=[];
 if(K>=2){const lo=cl?0:K,hi=cl?n-1:n-1-K;
  const turn=(i,k)=>{const a=at(i-k),b=at(i+k),ux=Q[2*i]-Q[2*a],uy=Q[2*i+1]-Q[2*a+1],wx=Q[2*b]-Q[2*i],wy=Q[2*b+1]-Q[2*i+1],l=Math.hypot(ux,uy)*Math.hypot(wx,wy);return l>0?(ux*wx+uy*wy)/l:1};
  for(let i=lo;i<=hi;i++)cs[i]=turn(i,K);
  /* a corner turns within a few points; a small circle turns as much over K points but only half as much over K/2 */
  for(let i=lo;i<=hi;i++){if(cs[i]>=P.cos||Math.acos(clamp(turn(i,K>>1),-1,1))<.58*Math.acos(clamp(cs[i],-1,1)))continue;let ok=true;for(let t=-K;t<=K&&ok;t++){if(!t)continue;const j=at(i+t);if(!cl&&(j<lo||j>hi))continue;if(cs[j]<cs[i]||cs[j]===cs[i]&&t<0)ok=false}if(ok)fx.push(i)}}
 if(!cl){if(fx[0]!==0)fx.unshift(0);if(fx[fx.length-1]!==n-1)fx.push(n-1)}
 /* a corner lies where the two edges that lead to it meet: the corner point (it sits a little inside, more so in a blurry picture) moves there, when that is close by */
 const cm=K>2?2:1,nf=fx.length;
 if(K>=2)fx.forEach((c,q)=>{if(!cl&&(q===0||q===nf-1))return;const pv=fx[(q+nf-1)%nf],nx=fx[(q+1)%nf],kb=Math.min(K,(cl?(c-pv+n)%n||n:c-pv)-1),ka=Math.min(K,(cl?(nx-c+n)%n||n:nx-c)-1);if(kb<=cm||ka<=cm)return;
  const i1=at(c-kb),i2=at(c-cm),j1=at(c+cm),j2=at(c+ka),ax=Q[2*i2]-Q[2*i1],ay=Q[2*i2+1]-Q[2*i1+1],bx=Q[2*j2]-Q[2*j1],by=Q[2*j2+1]-Q[2*j1+1],cr=ax*by-ay*bx;
  if(Math.abs(cr)<.25*Math.hypot(ax,ay)*Math.hypot(bx,by))return;const t=((Q[2*j1]-Q[2*i2])*by-(Q[2*j1+1]-Q[2*i2+1])*bx)/cr,X=Q[2*i2]+t*ax,Y=Q[2*i2+1]+t*ay;
  if(Math.hypot(X-Q[2*c],Y-Q[2*c+1])<=P.cm){Q[2*c]=X;Q[2*c+1]=Y}});
 const pts=(a,b)=>{const m=b-a+1,p=new Float64Array(m*2);for(let t=0;t<m;t++){const j=at(a+t);p[2*t]=Q[2*j];p[2*t+1]=Q[2*j+1]}return p};
 if(cl&&!fx.length){/* a closed loop without corners: smooth all round, then fit two halves with matching tangents */
  const p=pts(0,n);shpSmooth(p,n+1,P.sig,true);let far=0,fd=-1;for(let i=1;i<n;i++){const dd=Math.hypot(p[2*i]-p[0],p[2*i+1]-p[1]);if(dd>fd){fd=dd;far=i}}
  const tg=(i,j)=>{let x=p[2*j]-p[2*i],y=p[2*j+1]-p[2*i+1];const q=Math.hypot(x,y)||1;return[x/q,y/q]},t0=tg(n-3,3),tf=tg((far-3+n)%n,(far+3)%n);
  shpRun(p,0,far,t0,[-tf[0],-tf[1]],P,g);shpRun(p,far,n,tf,[-t0[0],-t0[1]],P,g);return{sx:p[0],sy:p[1],g}}
 const segs=cl?fx.map((a,i)=>[a,i<fx.length-1?fx[i+1]:fx[0]+n]):fx.slice(0,-1).map((a,i)=>[a,fx[i+1]]);
 let sx=0,sy=0;
 segs.forEach(([a,b],i)=>{const p=pts(a,b),m=b-a+1;shpSmooth(p,m,P.sig,false);if(!i){sx=p[0];sy=p[1]}shpRun(p,0,m-1,null,null,P,g)});
 return{sx,sy,g}}
/* Gaussian smoothing of the points; the two ends stay (cyc: a closed loop whose last point is the first again) */
function shpSmooth(p,m,sig,cyc){if(m<4||sig<.3)return;const R=Math.ceil(2.5*sig),K=[];let s=0;for(let i=-R;i<=R;i++){const v=Math.exp(-i*i/(2*sig*sig));K.push(v);s+=v}for(let i=0;i<K.length;i++)K[i]/=s;
 const o=p.slice(),N=cyc?m-1:m;
 for(let i=cyc?0:1;i<(cyc?N:m-1);i++){let x=0,y=0;for(let t=-R;t<=R;t++){let j=i+t;j=cyc?((j%N)+N)%N:j<0?0:j>=m?m-1:j;x+=K[t+R]*o[2*j];y+=K[t+R]*o[2*j+1]}p[2*i]=x;p[2*i+1]=y}
 if(cyc){p[2*N]=p[0];p[2*N+1]=p[1]}}
/* points a..b between two fixed points: Ramer-Douglas-Peucker. A run that is one piece, or a long piece whose points all stay very close
   to it, is a straight line (a short flat piece can just as well be part of a wide curve, and two flat pieces that meet at a small angle
   are one); the other pieces are fitted with Beziers whose ends follow the lines next to them (t1/t2: given end tangents) */
function shpRun(p,a,b,t1,t2,P,g){const keep=[a,b],st=[[a,b]];
 while(st.length){const[i,j]=st.pop();if(j-i<2)continue;const x0=p[2*i],y0=p[2*i+1],dx=p[2*j]-x0,dy=p[2*j+1]-y0,l=Math.hypot(dx,dy);let mx=-1,mi=-1;
  for(let t=i+1;t<j;t++){const ex=p[2*t]-x0,ey=p[2*t+1]-y0,dd=l>1e-9?Math.abs(ex*dy-ey*dx)/l:Math.hypot(ex,ey);if(dd>mx){mx=dd;mi=t}}
  if(mx>P.lin){keep.push(mi);st.push([i,mi],[mi,j])}}
 keep.sort((x,y)=>x-y);const kp=[...new Set(keep)],np=kp.length-1,len=[],dev=[];
 for(let i=0;i<np;i++){const a2=kp[i],b2=kp[i+1],x0=p[2*a2],y0=p[2*a2+1],dx=p[2*b2]-x0,dy=p[2*b2+1]-y0,l=Math.hypot(dx,dy);let m=0;
  for(let t=a2+1;t<b2;t++){const dd=l>1e-9?Math.abs((p[2*t]-x0)*dy-(p[2*t+1]-y0)*dx)/l:0;if(dd>m)m=dd}len.push(l);dev.push(m)}
 /* straight: its points stay very close to the line (a piece of a wide curve also fits the tolerance, but bulges by about the tolerance) */
 const flat=Math.max(.3,.4*P.lin),str=len.map((l,i)=>np===1?!t1&&(l<8||dev[i]<=.6*P.lin):l>=P.sl&&dev[i]<=flat&&!(i===0&&t1)&&!(i===np-1&&t2));
 const dir=(i,j)=>{let x=p[2*j]-p[2*i],y=p[2*j+1]-p[2*i+1];const q=Math.hypot(x,y)||1;return[x/q,y/q]};
 for(let i=0,was=false;i+1<np;i++){const a2=dir(kp[i],kp[i+1]),b2=dir(kp[i+1],kp[i+2]),soft=a2[0]*b2[0]+a2[1]*b2[1]>.966,cut=soft&&str[i+1]&&(str[i]||was);was=cut;if(cut)str[i]=str[i+1]=false}
 for(let i=0;i<np;){if(str[i]){g.push(0,p[2*kp[i+1]],p[2*kp[i+1]+1]);i++;continue}
  let j=i;while(j<np&&!str[j])j++;const A=kp[i],B=kp[j];
  const ta=i>0?dir(kp[i-1],kp[i]):t1||dir(A,Math.min(B,A+3)),tb=j<np?(q=>[-q[0],-q[1]])(dir(kp[j],kp[j+1])):t2||dir(B,Math.max(A,B-3));
  shpBez(p,A,B,ta[0],ta[1],tb[0],tb[1],P.eps*P.eps,g,0);i=j}}
/* Schneider's curve fitting (Graphics Gems, 1990): least-squares cubic with fixed end tangents, Newton re-parametrisation, split at the worst point */
function shpBez(p,a,b,t1x,t1y,t2x,t2y,e2,g,dep){const n=b-a+1,x0=p[2*a],y0=p[2*a+1],x3=p[2*b],y3=p[2*b+1],L=Math.hypot(x3-x0,y3-y0);
 if(n<=2){const d=L/3;g.push(1,x0+t1x*d,y0+t1y*d,x3+t2x*d,y3+t2y*d,x3,y3);return}
 const u=new Float64Array(n);for(let i=1;i<n;i++)u[i]=u[i-1]+Math.hypot(p[2*(a+i)]-p[2*(a+i-1)],p[2*(a+i)+1]-p[2*(a+i-1)+1]);const tot=u[n-1];
 if(!(tot>1e-9)){g.push(0,x3,y3);return}for(let i=1;i<n;i++)u[i]/=tot;
 const gen=()=>{let c00=0,c01=0,c11=0,X0=0,X1=0;for(let i=0;i<n;i++){const t=u[i],s=1-t,b0=s*s*s,b1=3*t*s*s,b2=3*t*t*s,b3=t*t*t,A1x=t1x*b1,A1y=t1y*b1,A2x=t2x*b2,A2y=t2y*b2;
   c00+=A1x*A1x+A1y*A1y;c01+=A1x*A2x+A1y*A2y;c11+=A2x*A2x+A2y*A2y;const tx=p[2*(a+i)]-(x0*(b0+b1)+x3*(b2+b3)),ty=p[2*(a+i)+1]-(y0*(b0+b1)+y3*(b2+b3));X0+=A1x*tx+A1y*ty;X1+=A2x*tx+A2y*ty}
  const det=c00*c11-c01*c01;let al=0,ar=0;if(Math.abs(det)>1e-12){al=(X0*c11-X1*c01)/det;ar=(c00*X1-c01*X0)/det}
  const lim=Math.max(L,tot*.5);if(!(al>1e-6*lim)||!(ar>1e-6*lim)||al>2*lim||ar>2*lim){al=ar=L>1e-9?L/3:tot/3}
  return[x0,y0,x0+t1x*al,y0+t1y*al,x3+t2x*ar,y3+t2y*ar,x3,y3]};
 const err=bz=>{let mx=-1,sp=n>>1;for(let i=1;i<n-1;i++){const t=u[i],s=1-t,b0=s*s*s,b1=3*t*s*s,b2=3*t*t*s,b3=t*t*t,dx=b0*bz[0]+b1*bz[2]+b2*bz[4]+b3*bz[6]-p[2*(a+i)],dy=b0*bz[1]+b1*bz[3]+b2*bz[5]+b3*bz[7]-p[2*(a+i)+1],dd=dx*dx+dy*dy;if(dd>mx){mx=dd;sp=i}}return[mx,sp]};
 const rep=bz=>{for(let i=0;i<n;i++){const t=u[i],s=1-t,qx=s*s*s*bz[0]+3*t*s*s*bz[2]+3*t*t*s*bz[4]+t*t*t*bz[6],qy=s*s*s*bz[1]+3*t*s*s*bz[3]+3*t*t*s*bz[5]+t*t*t*bz[7],
   q1x=3*(s*s*(bz[2]-bz[0])+2*s*t*(bz[4]-bz[2])+t*t*(bz[6]-bz[4])),q1y=3*(s*s*(bz[3]-bz[1])+2*s*t*(bz[5]-bz[3])+t*t*(bz[7]-bz[5])),
   q2x=6*(s*(bz[4]-2*bz[2]+bz[0])+t*(bz[6]-2*bz[4]+bz[2])),q2y=6*(s*(bz[5]-2*bz[3]+bz[1])+t*(bz[7]-2*bz[5]+bz[3])),
   dx=qx-p[2*(a+i)],dy=qy-p[2*(a+i)+1],num=dx*q1x+dy*q1y,den=q1x*q1x+q1y*q1y+dx*q2x+dy*q2y;if(Math.abs(den)>1e-12){const v=t-num/den;u[i]=v<0?0:v>1?1:v}}};
 let bz=gen(),[er,sp]=err(bz);
 if(er>=e2&&er<e2*16)for(let it=0;it<5&&er>=e2;it++){rep(bz);bz=gen();[er,sp]=err(bz)}
 if(er<e2||dep>28||n<5){g.push(1,bz[2],bz[3],bz[4],bz[5],x3,y3);return}
 const ia=a+sp;let cx=p[2*(ia-1)]-p[2*(ia+1)],cy=p[2*(ia-1)+1]-p[2*(ia+1)+1];const cl=Math.hypot(cx,cy);if(cl>1e-9){cx/=cl;cy/=cl}else{cx=-t1x;cy=-t1y}
 shpBez(p,a,ia,t1x,t1y,cx,cy,e2,g,dep+1);shpBez(p,ia,b,-cx,-cy,t2x,t2y,e2,g,dep+1)}
/* the SVG: one path per colour (biggest first), fill-rule evenodd. o.seam: a hairline of the same colour so two colours that meet
   show no thin gap on screen; o.line: outlines only; o.W/o.H: the size it says it has (px or mm) */
function shpSVG(R,hex,rm,o){let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${o.W}" height="${o.H}" viewBox="0 0 ${R.w} ${R.h}">`;
 for(const p of R.paths){if(rm.includes(p.lab)||!p.d)continue;const c=shpHex(hex[p.lab])||'#000000';
  s+=o.line?`<path fill="none" stroke="#111111" stroke-width="${o.line}" stroke-linejoin="round" d="${p.d}"/>`:`<path fill="${c}" fill-rule="evenodd"${o.seam?` stroke="${c}" stroke-width="${o.seam}" stroke-linejoin="round"`:''} d="${p.d}"/>`}
 return s+'</svg>'}
/* ----- L.shp: what the layer was before (checked by every restore(): undo, redo, history, opened projects) ----- */
const SHP_PRINT=3200;/* the most pixels across that the app's own print file takes from one picture (procImage(L,true)) */
/* with the big print file module (hq) the print uses every pixel of the picture, so there is no such limit */
function shpPCap(){return typeof hqOrig==='function'?1e9:SHP_PRINT}
function shpNum(v,a,b,d){v=typeof v==='number'?v:typeof v==='string'&&v.length<12?parseFloat(v):NaN;return Number.isFinite(v)?Math.round(clamp(v,a,b)):d}
function shpAssetOk(id){return typeof id==='string'&&/^[\w.:-]{1,64}$/.test(id)&&Object.prototype.hasOwnProperty.call(assets,id)&&typeof assets[id]==='string'&&assets[id].startsWith('data:image/')}
/* the picture settings that Sharp shapes builds in (and "Back to the original picture" puts back) */
function shpPs(p){if(!p||typeof p!=='object'||Array.isArray(p))return null;
 return{bg:['none','edges','white'].includes(p.bg)?p.bg:'none',tol:shpNum(p.tol,2,100,30),colorMode:['orig','tint','bw'].includes(p.colorMode)?p.colorMode:'orig',tint:shpHex(p.tint)||'#ffffff',
  hue:shpNum(p.hue,-180,180,0),sat:shpNum(p.sat,0,300,100),bri:shpNum(p.bri,0,200,100),con:shpNum(p.con,0,200,100)}}
function shpNorm(L){if(!L||typeof L!=='object'||!Object.prototype.hasOwnProperty.call(L,'shp'))return null;const s=L.shp;let v=null;
 if(L.kind==='image'&&s&&typeof s==='object'&&!Array.isArray(s)&&shpAssetOk(s.o)&&s.o!==L.asset&&!shpSticker(L)){
  if(s.m==='up')v={m:'up',o:s.o,f:[2,3,4].includes(s.f)?s.f:2};
  else if(s.m==='vec'){const ps=shpPs(s.ps),n=shpNum(s.n,1,8,3);if(ps)v={m:'vec',o:s.o,ps,n,k:shpNum(s.k,1,n,n),a:s.a!==false,d:shpNum(s.d,1,10,5),s:shpNum(s.s,1,10,5),
   rm:Array.isArray(s.rm)?[...new Set(s.rm.slice(0,8).filter(i=>Number.isInteger(i)&&i>=0&&i<8))]:[],cs:Array.isArray(s.cs)?s.cs.slice(0,8).map(c=>shpHex(c)):[]}}}
 if(v)L.shp=v;else delete L.shp;return v}
/* called by restore(), right before it re-selects and redraws */
function shpRestore(o){for(const L of S.layers)shpNorm(L);
 if(SHP&&SHP.open){const L=S.layers.find(l=>l&&l.id===SHP.id);if(!L||L.kind!=='image'||L.asset!==SHP.a0)shpClose()}}
/* called by Save project: the original pictures are saved too, so "Back to the original picture" works after opening the file */
function shpUsed(used){for(const L of S.layers){const s=L&&typeof L==='object'?L.shp:null;if(s&&typeof s==='object'&&shpAssetOk(s.o))used.add(s.o)}}
function shpPsOf(L){return shpPs(L)}
function shpKept(s){return s.k}
/* colours in use: labels with pixels that are not removed */
function shpVecKept(V){return V&&V.T&&V.T.cl?V.T.cl.ord.filter(l=>!V.rm.includes(l)).length:0}
function shpSettingsOn(p){return p.bg!=='none'||p.colorMode!=='orig'||p.hue!==0||p.sat!==100||p.bri!==100||p.con!==100}

/* ----- the box in the Selected picture pane ----- */
function shpSync(){const L=cur(),box=$('shpBox');if(!box||!L||L.kind!=='image')return;
 const st=shpSticker(L),s=L.shp&&typeof L.shp==='object'?L.shp:null,im=imgOf(L.asset),[w,h]=shpNat(im);
 box.querySelector('.shpbtns').hidden=st;$('shpBack').hidden=st||!s;
 $('shpUpT').textContent=s&&s.m==='up'?'Enlarge again':'Enlarge';
 $('shpVecT').textContent=s&&s.m==='vec'?'Change the shapes':'Sharp shapes';
 $('shpNow').textContent=st?'Stickers are already sharp shapes: they print sharp at any size.'
  :s&&s.m==='vec'?`Now sharp shapes in ${shpKept(s)} colour${shpKept(s)===1?'':'s'}: sharp at any size. Your original picture is kept.`
  :s&&s.m==='up'?`Enlarged ${s.f} times: now ${w} × ${h} px. Your original picture is kept.`
  :im?`This picture is ${w} × ${h} px. If it may look blurry or jagged when printed big, these can help.`:''}
{const sp0=syncProps;syncProps=function(){sp0();shpSync()}}
/* History keeps the pictures that hvRefs() lists: add the original pictures, so "Back to the original picture" also works in a version brought back later */
if(typeof hvRefs==='function'){const hr0=hvRefs;hvRefs=function(st){const r=hr0(st);try{for(const L of Array.isArray(st&&st.layers)?st.layers:[]){const o=L&&typeof L==='object'&&L.shp&&typeof L.shp==='object'?L.shp.o:null;if(typeof o==='string'&&/^[\w.:-]{1,64}$/.test(o)&&!r.includes(o))r.push(o)}}catch(e){}return r}}
$('shpUp').addEventListener('click',()=>{const L=cur();if(L)shpOpen(L,'up',$('shpUp'))});
$('shpVec').addEventListener('click',()=>{const L=cur();if(L)shpOpen(L,'vec',$('shpVec'))});
$('shpBack').addEventListener('click',()=>{const L=cur();if(!L||!shpNorm(L)){syncProps();return}
 const s=L.shp,im=imgOf(s.o),now=imgOf(L.asset);if(!im||!now){toast('The original picture is still loading. Try again in a moment.');return}
 const w0=shpSW(now);if(s.m==='vec')Object.assign(L,s.ps);L.asset=s.o;L.scale=clamp(L.scale*w0/shpSW(im),.03,12);delete L.shp;
 dirty(L.side);commit();syncAll();toast('Back to your original picture. Undo brings the change back.')});

/* ----- the window ----- */
function shpL(){return SHP.id?S.layers.find(l=>l&&l.id===SHP.id)||null:null}
function shpSay(m){$('shpMsg').textContent=m||''}
function shpProg(p,t){$('shpBar').value=Math.round(clamp(p,0,1)*100);$('shpPT').textContent=(t||'')+' '+Math.round(clamp(p,0,1)*100)+'%'}
function shpProgShow(on,later){clearTimeout(SHP.pt);if(!on){$('shpProg').hidden=true;return}if(later)SHP.pt=setTimeout(()=>{if(SHP.vj||SHP.job)$('shpProg').hidden=false},300);else $('shpProg').hidden=false}
function shpInch(L){const s=G[L.side]&&G[L.side].s,b=s&&procImage(L);if(!b)return 0;const w=b.width*L.scale/s/2.54;return w>0?w:0}
function shpPrintPx(w,h){return w*Math.min(1,shpPCap()/Math.max(w,h))}
function shpV(){const o=SHP.mode==='up'?SHP.U:SHP.V;return o&&o.v}
/* open the window for picture layer L: mode 'up' (Enlarge) or 'vec' (Sharp shapes). from: what gets the focus back. Returns false when it cannot open */
function shpOpen(L,mode,from){
 if(typeof L==='string'){const id=L;L=S.layers.find(o=>o&&o.id===id)||null}else if(L&&typeof L==='object'){const o=L;L=S.layers.find(l=>l===o)||S.layers.find(l=>l&&l.id===o.id)||null}else L=null;
 if(!L||L.kind!=='image'){toast('Select a picture first.');return false}
 if(shpSticker(L)){toast('Stickers are already sharp shapes: they print sharp at any size.');return false}
 shpNorm(L);if(!imgOf(L.asset)||L.shp&&!imgOf(L.shp.o)){toast('The picture is still loading. Try again in a moment.');return false}
 if(SHP.open)shpClose();
 Object.assign(SHP,{open:true,id:L.id,a0:L.asset,ret:from&&from.focus?from:document.activeElement,U:null,V:null,aft:null,bgv:'g',drag:null,mode:''});SHP.ptr.clear();SHP.split=.5;$('shpCmp').value=50;
 shpSay('');shpProgShow(false);$('shpWait').hidden=true;$('shpVInfo').textContent='';$('shpDlg').hidden=false;
 shpMode(mode==='vec'?'vec':'up');const b=$('shpMode').querySelector(`[data-m="${SHP.mode}"]`);if(b)b.focus();return true}
function shpClose(){if(!SHP.open)return;for(const j of[SHP.job,SHP.pj,SHP.vj])if(j)j.stop=true;SHP.job=SHP.pj=SHP.vj=null;clearTimeout(SHP.tm);clearTimeout(SHP.ptm);clearTimeout(SHP.pt);
 if(SHP.aft)shpFree(SHP.aft.c);if(SHP.V&&SHP.V.srcC)shpFree(SHP.V.srcC);SHP.aft=SHP.U=SHP.V=null;SHP.open=false;SHP.id=null;SHP.ptr.clear();SHP.drag=null;
 $('shpDlg').hidden=true;$('shpProg').hidden=true;$('shpCols').textContent='';const c=$('shpCv');c.width=c.height=1;
 const r=SHP.ret;SHP.ret=null;try{(r&&r.isConnected&&r.offsetParent!==null?r:$('shpUp')).focus()}catch(e){}}
/* Esc: stop a running job first; otherwise close */
function shpEsc(){if(SHP.job){SHP.job.stop=true;return}shpClose()}
function shpMode(m){if(SHP.job||!SHP.open)return;const L=shpL();if(!L){shpClose();return}if(m===SHP.mode)return;SHP.mode=m;shpSay('');
 if(SHP.pj){SHP.pj.stop=true;SHP.pj=null}$('shpWait').hidden=true;
 if(m==='up'&&!SHP.U)shpUpInit(L);
 if(m==='vec'&&!SHP.V){shpVecInit(L);shpVecRun('A')}
 shpUI();shpDraw()}
function shpUI(){if(!SHP.open)return;const m=SHP.mode,busy=!!SHP.job,L=shpL();if(!L)return;
 $('shpMode').querySelectorAll('button').forEach(b=>{const on=b.dataset.m===m;b.setAttribute('aria-pressed',on);b.classList.toggle('on',on);b.disabled=busy});
 $('shpUpBox').hidden=m!=='up';$('shpVecBox').hidden=m!=='vec';$('shpZoom').querySelectorAll('button').forEach(b=>b.hidden=m!=='vec');
 $('shpTitle').textContent=m==='up'?'Sharper print: enlarge':'Sharper print: sharp shapes';
 $('shpGo').textContent=m==='up'?'Use the bigger picture':'Use the sharp shapes';
 const s=L.shp,vecNow=s&&s.m==='vec';
 if(m==='up'){const U=SHP.U;
  $('shpHint').textContent=!U?'':`Enlarge works on your picture as it was uploaded (${U.w} × ${U.h} px), and makes it 2 to 4 times bigger with smooth, clean edges. Best for photos. `+(vecNow?'The sharp shapes will be replaced by the enlarged picture, with your background and colour settings back on.':'Your background removal and colour changes stay on and still work.');
  $('shpViewN').textContent='At 100%: one pixel of the new picture is one pixel on your screen. Drag to look around; drag the line (or the slider) to compare.';
  $('shpView').setAttribute('aria-label','Your picture before (left) and after enlarging (right), at 100%. Use the arrow keys to look around.');
  $('shpClean').disabled=busy||!U||!U.found;$('shpClean').checked=!!SHP.clean;
  $('shpGo').disabled=busy||!U||U.svg||!U.ok.length||!U.ok.includes(SHP.f);shpFSync()}
 else{const V=SHP.V,src=L.shp&&L.shp.m==='vec'?L.shp.ps:shpPsOf(L),im=imgOf(vecNow?s.o:L.asset),[w,h]=shpNat(im);
  $('shpHint').textContent=`Sharp shapes redraws your picture as clean shapes in a few flat colours, so the edges stay sharp at any size. Best for logos, drawings and words; photos lose their detail. `+
   (vecNow?`It starts again from your original picture (${w} × ${h} px)`:`It uses the picture as you see it now (${w} × ${h} px)`)+(src&&shpSettingsOn(src)?', with your background removal and colour changes built into the shapes.':'.');
  $('shpViewN').textContent='Drag to move; pinch, scroll or use − and + to zoom. Drag the line (or the slider) to compare.';
  $('shpView').setAttribute('aria-label','Your picture before (left) and as sharp shapes (right). Use the arrow keys to look around, + and − to zoom.');
  const kept=shpVecKept(V);
  ['shpN','shpAuto','shpD','shpS'].forEach(id=>$(id).disabled=busy||!V||!V.T||!V.T.nop);
  $('shpSave').disabled=busy||!V||!V.R||!!SHP.vj||!kept;
  $('shpGo').disabled=busy||!V||!V.R||!!SHP.vj||!kept||!!V.big;
  $('shpBgV').querySelectorAll('button').forEach(b=>{const on=b.dataset.b===SHP.bgv;b.setAttribute('aria-pressed',on);b.classList.toggle('on',on)})}
 $('shpNo').textContent=busy?'Stop and close':'Cancel'}

/* ----- Enlarge ----- */
function shpUpInit(L){const id=L.shp?L.shp.o:L.asset,img=imgOf(id),[w,h]=shpNat(img),cap=shpCap();
 const ok=[2,3,4].filter(f=>w*f*h*f<=cap&&w*f<=16384&&h*f<=16384);
 /* the checks look at a middle piece (at most 768 x 768, on the 8 px grid), so big pictures stay quick */
 const cw=Math.min(w,768),ch=Math.min(h,768),sx=Math.floor((w-cw)/16)*8,sy=Math.floor((h-ch)/16)*8,an=shpAnalyze(shpPix(img,sx,sy,cw,ch),cw,ch,sx,sy);
 const found=an.blocky||an.sigma>1.2,U=SHP.U={id,img,w,h,cap,ok,an,found,svg:shpIsSvg(id),v:{cx:0,cy:0,z:1}};
 SHP.f=shpUpDef(L,U);SHP.clean=found;
 $('shpCleanN').textContent=found?`Found ${[an.blocky&&'JPEG blocks',an.sigma>1.2&&'grain (noise)'].filter(Boolean).join(' and ')} in this picture: cleaning them first gives smoother results.`:'This picture looks clean (no JPEG blocks or grain found), so there is nothing to clean.';
 const vw=$('shpView'),[cx,cy]=shpSpot(U,Math.max(1,vw.clientWidth)/SHP.f,Math.max(1,vw.clientHeight)/SHP.f);U.v.cx=cx*SHP.f;U.v.cy=cy*SHP.f}
/* the smallest choice that prints at 300 DPI at the layer's printed size (or, without a size, gives 3000 px across) */
function shpUpDef(L,U){if(!U.ok.length)return 2;if(L.shp&&L.shp.m==='up'&&U.ok.includes(L.shp.f))return L.shp.f;const inch=shpInch(L),M=Math.max(U.w,U.h);
 for(const f of U.ok)if(inch?shpPrintPx(U.w*f,U.h*f)/inch>=300:M*f>=3000)return f;
 for(const f of U.ok)if(M*f>=shpPCap())return f;return U.ok[U.ok.length-1]}
function shpFSync(){const L=shpL(),U=SHP.U;if(!L||!U)return;const inch=shpInch(L),M=Math.max(U.w,U.h);
 $('shpF').querySelectorAll('button').forEach(b=>{const f=+b.dataset.f,ok=U.ok.includes(f)&&!U.svg,on=f===SHP.f;b.disabled=!ok||!!SHP.job;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;
  b.querySelector('small').textContent=!U.ok.includes(f)?'Too big for this device':`${U.w*f} × ${U.h*f} px`+(inch?` · ${Math.round(shpPrintPx(U.w*f,U.h*f)/inch)} DPI`:'')});
 let t;
 if(U.svg)t='This picture is already made of shapes: it prints sharp at any size, so there is nothing to enlarge.';
 else if(!U.ok.length)t=`This picture is already big (${U.w} × ${U.h} px): even 2 times bigger would be more than ${Math.round(U.cap/1e6)} megapixels, the most this device can make safely.`;
 else{t=inch?`Printed about ${(inch*2.54).toFixed(1)} cm wide, it is about ${Math.round(shpPrintPx(U.w,U.h)/inch)} DPI now. 300 DPI is very sharp; 150 is fine for most prints.`:'Type the clothes\' measurements (Clothes tab) to see how sharp it will print.';
  const cap=shpPCap();
  if(M>=cap)t+=` This picture already has the ${cap} pixels across that the print file uses, so enlarging will not make the print sharper.`;
  else if(M*SHP.f>cap&&U.ok.some(f=>f<SHP.f&&M*f>=cap))t+=` The print file uses at most ${cap} pixels across, so a bigger choice than ${U.ok.find(f=>M*f>=cap)}x adds nothing to the print.`}
 $('shpFN').textContent=t}
function shpSetF(f){const U=SHP.U;if(!U||!U.ok.includes(f)||SHP.job||f===SHP.f)return;const o=SHP.f;SHP.f=f;U.v.cx=U.v.cx/o*f;U.v.cy=U.v.cy/o*f;shpUI();shpDraw()}
/* the most detailed place of the picture (centre, in picture px) for a view of vw x vh picture px: the compare view starts there */
function shpSpot(U,vw,vh){const k=Math.min(1,200/Math.max(U.w,U.h)),W2=Math.max(1,Math.round(U.w*k)),H2=Math.max(1,Math.round(U.h*k)),c=cv(W2,H2),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(U.img,0,0,W2,H2);const d=x.getImageData(0,0,W2,H2).data;shpFree(c);const Y=new Float32Array(W2*H2),I=new Float64Array((W2+1)*(H2+1)),R=W2+1;
 for(let i=0;i<W2*H2;i++){const j=i*4;Y[i]=(.299*d[j]+.587*d[j+1]+.114*d[j+2])*d[j+3]/255}
 for(let y=0;y<H2;y++){let r=0;for(let q=0;q<W2;q++){const i=y*W2+q;let g=0;if(q<W2-1)g+=Math.abs(Y[i+1]-Y[i]);if(y<H2-1)g+=Math.abs(Y[i+W2]-Y[i]);r+=g;I[(y+1)*R+q+1]=I[y*R+q+1]+r}}
 const bw=Math.max(1,Math.min(W2,Math.round(vw*k))),bh=Math.max(1,Math.min(H2,Math.round(vh*k)));let best=-1,bx=0,by=0;
 for(let y=0;y+bh<=H2;y++)for(let q=0;q+bw<=W2;q++){const s=I[(y+bh)*R+q+bw]-I[y*R+q+bw]-I[(y+bh)*R+q]+I[y*R+q];if(s>best){best=s;bx=q;by=y}}
 return[(bx+bw/2)/k,(by+bh/2)/k]}
function shpUpView(cw,ch){const U=SHP.U,f=SHP.f,OW=U.w*f,OH=U.h*f,v=U.v;
 v.cx=OW<=cw?OW/2:clamp(v.cx,cw/2,OW-cw/2);v.cy=OH<=ch?OH/2:clamp(v.cy,ch/2,OH-ch/2);return{l:Math.round(v.cx-cw/2),t:Math.round(v.cy-ch/2),OW,OH}}
function shpDrawUp(x,cw,ch,sp){const U=SHP.U;if(!U)return;const f=SHP.f,{l,t,OW,OH}=shpUpView(cw,ch),A=SHP.aft,cl=SHP.clean&&U.found;
 /* before: the picture simply stretched, as a print would stretch it */
 x.save();x.beginPath();x.rect(0,0,sp,ch);x.clip();x.imageSmoothingEnabled=true;x.imageSmoothingQuality='low';
 const sx0=Math.max(0,l/f),sy0=Math.max(0,t/f),sx1=Math.min(U.w,(l+cw)/f),sy1=Math.min(U.h,(t+ch)/f);
 if(sx1>sx0&&sy1>sy0)x.drawImage(U.img,sx0,sy0,sx1-sx0,sy1-sy0,sx0*f-l,sy0*f-t,(sx1-sx0)*f,(sy1-sy0)*f);x.restore();
 const ok=A&&A.f===f&&A.cl===cl;
 if(ok){x.save();x.beginPath();x.rect(sp,0,cw-sp,ch);x.clip();x.imageSmoothingEnabled=false;x.drawImage(A.c,A.x-l,A.y-t);x.restore()}
 const vx0=Math.max(0,l),vy0=Math.max(0,t),vx1=Math.min(OW,l+cw),vy1=Math.min(OH,t+ch);
 if(!(ok&&A.x<=vx0&&A.y<=vy0&&A.x+A.w>=vx1&&A.y+A.h>=vy1)){clearTimeout(SHP.ptm);SHP.ptm=setTimeout(()=>shpAft([vx0,vy0,vx1,vy1]),ok?120:30)}}
/* the "after" side of the compare view: the enlarged picture for the part on screen and 96 px around it */
async function shpAft(r){const U=SHP.U;if(!U||!SHP.open||SHP.mode!=='up')return;const f=SHP.f,cl=SHP.clean&&U.found,P=shpUpP(f);
 if(SHP.pj)SHP.pj.stop=true;const job=SHP.pj={stop:false};$('shpWait').hidden=false;
 const OW=U.w*f,OH=U.h*f,rx0=Math.max(0,r[0]-96),ry0=Math.max(0,r[1]-96),rx1=Math.min(OW,r[2]+96),ry1=Math.min(OH,r[3]+96),aw=rx1-rx0,ah=ry1-ry0;let c=null;
 try{if(aw<1||ah<1)return;
  const mg=Math.ceil(P.m/f)+(cl?8:4),sx=Math.max(0,Math.floor(rx0/f)-mg),sy=Math.max(0,Math.floor(ry0/f)-mg),sw=Math.min(U.w,Math.ceil(rx1/f)+mg)-sx,sh=Math.min(U.h,Math.ceil(ry1/f)+mg)-sy;
  let px=shpPix(U.img,sx,sy,sw,sh);await shpTick(job);if(cl)px=await shpClean(px,sw,sh,sx,sy,U.an,job);
  c=cv(aw,ah);const x=c.getContext('2d'),pool={};
  for(let y=0;y<ah;y+=64){const n=Math.min(64,ah-y);x.putImageData(new ImageData(shpUpRect(px,sx,sy,sw,sh,U.w,U.h,f,rx0,ry0+y,aw,n,P,pool),aw,n),0,y);await shpTick(job)}
  if(SHP.aft)shpFree(SHP.aft.c);SHP.aft={c,x:rx0,y:ry0,w:aw,h:ah,f,cl};c=null;shpDraw()}
 catch(e){if(e!==SHP_STOP)shpSay('The preview could not be made on this device.')}
 finally{shpFree(c);if(SHP.pj===job){SHP.pj=null;$('shpWait').hidden=true}}}
/* the whole picture, in bands of rows, then a PNG for the layer at the same printed size */
async function shpUpRun(){const U=SHP.U,L=shpL();if(!U||!L||SHP.job||!U.ok.includes(SHP.f)||U.svg)return;if(L.asset!==SHP.a0){shpClose();return}
 const f=SHP.f,cl=SHP.clean&&U.found,OW=U.w*f,OH=U.h*f,job=SHP.job={stop:false};let out=null;
 if(SHP.pj){SHP.pj.stop=true;SHP.pj=null}$('shpWait').hidden=true;shpSay('');shpUI();shpProg(0,'Getting ready…');shpProgShow(true);
 try{await shpYield();let px=shpPix(U.img,0,0,U.w,U.h);
  if(cl){job.pr=p=>shpProg(p*.25,'Cleaning up…');px=await shpClean(px,U.w,U.h,0,0,U.an,job)}
  const b0=cl?.25:0;out=cv(OW,OH);const x=out.getContext('2d');if(!x||out.width!==OW||out.height!==OH)throw new Error('canvas');
  const P=shpUpP(f),pool={},band=Math.max(24,Math.min(128,Math.floor(7e5/OW)));
  for(let y=0;y<OH;y+=band){const n=Math.min(band,OH-y);x.putImageData(new ImageData(shpUpRect(px,0,0,U.w,U.h,U.w,U.h,f,0,y,OW,n,P,pool),OW,n),0,y);
   if(performance.now()-SHP.t>20)shpProg(b0+(y+n)/OH*(.9-b0),'Enlarging…');await shpTick(job)}
  px=null;for(const k in pool)pool[k]=null;shpProg(.92,'Saving the picture…');await shpYield();
  const blob=await new Promise(r=>out.toBlob(r,'image/png'));shpFree(out);out=null;if(!blob)throw new Error('png');if(job.stop)throw SHP_STOP;
  const url=await new Promise((r,j)=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.onerror=()=>j(fr.error);fr.readAsDataURL(blob)});if(job.stop)throw SHP_STOP;
  shpProg(.97,'Putting it on the clothes…');const id=addAsset(url),im=await loadAsset(id);if(!im)throw new Error('load');if(job.stop||!SHP.open||shpL()!==L||L.asset!==SHP.a0)throw SHP_STOP;
  const was=L.shp,o=was?was.o:L.asset,w0=shpSW(imgOf(L.asset));if(was&&was.m==='vec')Object.assign(L,was.ps);
  L.asset=id;L.scale=clamp(L.scale*w0/shpSW(im),.03,12);L.shp={m:'up',o,f};
  SHP.job=null;dirty(L.side);commit();syncAll();shpClose();toast(`Done: your picture is now ${f} times bigger (${im.naturalWidth} × ${im.naturalHeight} px), at the same printed size. Undo brings the old one back.`)}
 catch(e){if(SHP.open)shpSay(e===SHP_STOP?'Stopped. Nothing was changed.':'This device could not make a picture this big. Try a smaller choice.')}
 finally{shpFree(out);if(SHP.job===job)SHP.job=null;shpProgShow(false);shpUI()}}

/* ----- Sharp shapes ----- */
function shpVecInit(L){const s=L.shp&&L.shp.m==='vec'?L.shp:null;
 SHP.V={n:s?s.n:3,a:s?s.a:true,d:s?s.d:5,s:s?s.s:5,rm:s?s.rm.slice():null,cs:s?s.cs.slice():[],n0:s?s.n:-1,T:null,lb:null,R:null,p2:null,srcC:null,bgm:'none',bgt:30,big:false,v:null};
 shpVecFields()}
function shpVecFields(){const V=SHP.V;if(!V)return;$('shpN').value=V.n;$('shpNO').textContent=V.a?`${V.n} (chosen by itself)`:String(V.n);$('shpAuto').checked=V.a;$('shpD').value=V.d;$('shpDO').textContent=V.d;$('shpS').value=V.s;$('shpSO').textContent=V.s}
/* the picture as the layer shows it (or, for a layer that is already shapes, its original with the settings it had): b = as it looks,
   c = the same without the background removal. The shapes are made from c, and the background is then taken away on the colour map
   (shpBgCut), which leaves no rim of half-removed pixels around the shapes */
function shpVecSrc(L){const s=L.shp,p=s&&s.m==='vec'?s.ps:shpPsOf(L),t={kind:'image',asset:s&&s.m==='vec'?s.o:L.asset,...p},t0=p.bg==='none'?t:{...t,bg:'none'},b=procImage(t),c=t0===t?b:procImage(t0);
 return{b,c,bg:p.bg,tol:p.tol,free(){for(const o of[t,t0]){shpFree(o._c1);shpFree(o._bmp)}}}}
/* from: 'A' read the picture, 'B' choose colours and fill, 'C' draw the borders */
async function shpVecRun(from){const V=SHP.V,L=shpL();if(!V||!L)return;if(SHP.vj)SHP.vj.stop=true;const job=SHP.vj={stop:false};clearTimeout(SHP.tm);
 $('shpWait').hidden=false;shpProg(0,'');shpProgShow(true,true);shpUI();
 try{
  if(!V.T){shpProg(.02,'Reading the picture…');await shpYield();const src=shpVecSrc(L);if(!src.c||!src.b){src.free();throw new Error('none')}let T,bc;
   job.pr=p=>shpProg(.02+p*.08,'Reading the picture…');try{bc=cv(src.b.width,src.b.height);bc.getContext('2d').drawImage(src.b,0,0);T=await shpTraceSrc(src.c,job)}catch(e){shpFree(bc);throw e}finally{src.free()}
   V.bgm=src.bg;V.bgt=src.tol;shpFree(V.srcC);V.srcC=bc;
   job.pr=p=>shpProg(.1+p*.25,'Looking at the colours…');await shpTA(T,job);V.T=T;shpVecFit();from='B'}
  if(!V.T.nop){V.R=null;shpSay('This picture is completely see-through, so there is nothing to draw.');return}
  if(from==='C'&&!V.lbOk)from='B';
  if(from==='B'){V.lbOk=false;if(V.a)V.n=shpAutoN(V.T);shpVecFields();job.pr=null;shpProg(.4,'Choosing the colours…');await shpTick(job,0);
   V.lb=await shpTB(V.T,V.n,V.d,job);if(V.bgm!=='none')shpBgCut(V.T,V.lb,V.n,V.bgm,V.bgt);V.T.cl=shpColsOf(V.T,V.lb,V.n);if(V.n!==V.n0||!V.rm){V.rm=shpBgGuess(V.T,V.lb,V.n);V.cs=[]}V.n0=V.n;V.lbOk=true;shpVecChips()}
  job.pr=p=>shpProg(.65+p*.33,'Drawing the shapes…');shpProg(.65,'Drawing the shapes…');V.R=await shpTC(V.T,V.lb,V.n,V.d,V.s,job);V.p2=null;
  shpVecOut()}
 catch(e){if(e===SHP_STOP){if(SHP.vj===job&&SHP.open)shpSay(V.R?'Stopped: the view shows the last shapes.':'Stopped. Change a setting to start again.')}else if(SHP.open)shpSay('The shapes could not be made from this picture.')}
 finally{if(SHP.vj===job){SHP.vj=null;$('shpWait').hidden=true;shpProgShow(false);shpUI();shpDraw()}}}
function shpVecSoon(from){const V=SHP.V;if(!V)return;V.from=V.from==='B'||from==='B'?'B':'C';clearTimeout(SHP.tm);SHP.tm=setTimeout(()=>{const f=V.from;V.from=null;shpVecRun(f)},220)}
function shpVecFit(){const V=SHP.V,vw=$('shpView'),cw=Math.max(1,vw.clientWidth),ch=Math.max(1,vw.clientHeight);if(!V||!V.T)return;const z=Math.min(cw/V.T.w,ch/V.T.h)*.94;V.v={cx:V.T.w/2,cy:V.T.h/2,z,zf:z}}
function shpVecHex(){const V=SHP.V;return V.T.cl.hex.map((h,l)=>V.cs[l]||h)}
/* the SVG for the layer (3200 px across, a hairline of the same colour hides seams) or for a file (no hairline, real size in mm when known) */
function shpVecSvg(file){const V=SHP.V,R=V.R,M=Math.max(R.w,R.h),hex=shpVecHex();
 if(!file){const k=SHP_PRINT/M;return shpSVG(R,hex,V.rm,{W:Math.round(R.w*k),H:Math.round(R.h*k),seam:.5})}
 const L=shpL(),s=L&&G[L.side]&&G[L.side].s,b=s&&procImage(L);
 if(b&&b.width){const wm=b.width*L.scale/s*10;return shpSVG(R,hex,V.rm,{W:wm.toFixed(1)+'mm',H:(wm*R.h/R.w).toFixed(1)+'mm'})}
 return shpSVG(R,hex,V.rm,{W:R.w,H:R.h})}
function shpVecOut(){const V=SHP.V;if(!V||!V.R)return;const svg=shpVecSvg(false);let shapes=0;
 for(const p of V.R.paths)if(!V.rm.includes(p.lab))for(let i=0;i<p.d.length;i++)if(p.d.charCodeAt(i)===77)shapes++;
 const kept=shpVecKept(V),kb=Math.max(1,Math.round(svg.length/1024));V.big=svg.length>SHP_SVG_MAX;
 $('shpVInfo').textContent=kept?`${kept} colour${kept===1?'':'s'} · ${shapes} shape${shapes===1?'':'s'} · file about ${kb>=1024?(kb/1024).toFixed(1)+' MB':kb+' KB'}`+(V.big?'. That is too detailed to use: lower the Detail or the number of colours.':''):'Every colour is removed: bring back at least one.';
 shpUI();shpDraw()}
function shpVecChips(){const V=SHP.V,box=$('shpCols');box.textContent='';if(!V||!V.T||!V.T.cl)return;const cl=V.T.cl;
 cl.ord.forEach((l,i)=>{const on=!V.rm.includes(l),d=document.createElement('div');d.className='shpchip'+(on?'':' off');
  const c=document.createElement('input');c.type='color';c.value=V.cs[l]||cl.hex[l];c.setAttribute('aria-label',`Colour ${i+1}: change it`);
  c.addEventListener('input',()=>{V.cs[l]=shpHex(c.value);shpVecOut()});
  const sm=document.createElement('small'),pc=cl.cnt[l]/cl.tot*100;sm.textContent=pc<1?'under 1%':Math.round(pc)+'% of it';
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(!on));b.textContent=on?'Remove':'Removed';b.setAttribute('aria-label',(on?'Remove colour ':'Bring back colour ')+(i+1));
  b.addEventListener('click',()=>{const k=V.rm.indexOf(l);if(k>=0)V.rm.splice(k,1);else V.rm.push(l);shpVecChips();shpVecOut();const nb=$('shpCols').querySelectorAll('button')[i];if(nb)nb.focus()});
  d.append(c,sm,b);box.append(d)})}
function shpDrawVec(x,cw,ch,sp){const V=SHP.V;if(!V||!V.T||!V.v)return;const v=V.v,z=v.z,ox=cw/2-v.cx*z,oy=ch/2-v.cy*z,bg=SHP.bgv;
 const back=(a,b)=>{if(bg==='g'){x.fillStyle=S.color;x.fillRect(a,0,b-a,ch)}else if(bg==='o'){x.fillStyle='#ffffff';x.fillRect(a,0,b-a,ch)}};
 x.save();x.beginPath();x.rect(0,0,sp,ch);x.clip();back(0,sp);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='low';if(bg==='o')x.globalAlpha=.35;if(V.srcC&&V.srcC.width)x.drawImage(V.srcC,ox,oy,V.T.w*z,V.T.h*z);x.restore();
 x.save();x.beginPath();x.rect(sp,0,cw-sp,ch);x.clip();back(sp,cw);
 if(V.R){if(!V.p2)V.p2=V.R.paths.map(p=>({lab:p.lab,P:new Path2D(p.d)}));const hex=shpVecHex();x.translate(ox,oy);x.scale(z,z);x.lineJoin='round';
  for(const p of V.p2){if(V.rm.includes(p.lab))continue;if(bg==='o'){x.strokeStyle='#111111';x.lineWidth=1.2/z;x.stroke(p.P)}else{x.fillStyle=hex[p.lab];x.fill(p.P,'evenodd');x.strokeStyle=hex[p.lab];x.lineWidth=.5;x.stroke(p.P)}}}
 x.restore()}
async function shpVecApply(){const V=SHP.V,L=shpL();if(!V||!V.R||!L||SHP.job||SHP.vj||V.big)return;if(L.asset!==SHP.a0){shpClose();return}
 const svg=shpVecSvg(false),job=SHP.job={stop:false};shpUI();
 try{const id=addAsset('data:image/svg+xml;base64,'+btoa(svg)),im=await loadAsset(id);if(!im)throw new Error('svg');if(job.stop||!SHP.open||shpL()!==L||L.asset!==SHP.a0)return;
  const was=L.shp,o=was?was.o:L.asset,ps=was&&was.m==='vec'?was.ps:shpPsOf(L),w0=shpSW(imgOf(L.asset));
  Object.assign(L,{asset:id,bg:'none',colorMode:'orig',hue:0,sat:100,bri:100,con:100});L.scale=clamp(L.scale*w0/shpSW(im),.03,12);
  L.shp={m:'vec',o,ps,n:V.n,k:shpVecKept(V),a:V.a,d:V.d,s:V.s,rm:V.rm.filter(i=>i<V.n).sort((a,b)=>a-b),cs:Array.from({length:V.n},(_,l)=>V.cs[l]||null)};
  SHP.job=null;dirty(L.side);commit();syncAll();shpClose();toast('Done: your picture is now sharp shapes. Undo brings the picture back.')}
 catch(e){if(SHP.open)shpSay('The shapes could not be made into a picture. Lower the Detail and try again.')}
 finally{if(SHP.job===job)SHP.job=null;shpUI()}}

/* ----- the view: before on the left, after on the right of the line ----- */
function shpDraw(){if(!SHP.open)return;const c=$('shpCv'),vw=$('shpView'),cw=vw.clientWidth,ch=vw.clientHeight;if(!cw||!ch)return;const dpr=Math.min(3,window.devicePixelRatio||1);
 if(c.width!==Math.round(cw*dpr)||c.height!==Math.round(ch*dpr)){c.width=Math.round(cw*dpr);c.height=Math.round(ch*dpr)}
 const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.setTransform(dpr,0,0,dpr,0,0);const sp=Math.round(SHP.split*cw);
 if(SHP.mode==='up')shpDrawUp(x,cw,ch,sp);else shpDrawVec(x,cw,ch,sp);
 x.fillStyle='rgba(0,0,0,.45)';x.fillRect(sp-2,0,4,ch);x.fillStyle='#ffffff';x.fillRect(sp-1,0,2,ch);
 x.beginPath();x.arc(sp,ch/2,15,0,7);x.fillStyle='#ffffff';x.fill();x.lineWidth=1.5;x.strokeStyle='rgba(0,0,0,.45)';x.stroke();
 x.fillStyle='#222222';x.beginPath();x.moveTo(sp-10,ch/2);x.lineTo(sp-4,ch/2-5);x.lineTo(sp-4,ch/2+5);x.fill();x.beginPath();x.moveTo(sp+10,ch/2);x.lineTo(sp+4,ch/2-5);x.lineTo(sp+4,ch/2+5);x.fill()}
function shpPan(dx,dy){const v=shpV();if(!v)return;const z=SHP.mode==='up'?1:v.z;v.cx-=dx/z;v.cy-=dy/z;if(SHP.mode==='vec'){const T=SHP.V.T;v.cx=clamp(v.cx,0,T.w);v.cy=clamp(v.cy,0,T.h)}shpDraw()}
function shpZoom(k,px,py){if(SHP.mode!=='vec')return;const V=SHP.V,v=V&&V.v;if(!v)return;const vw=$('shpView'),cw=vw.clientWidth,ch=vw.clientHeight;if(px==null){px=cw/2;py=ch/2}
 const z2=clamp(v.z*k,v.zf*.5,Math.max(24,v.zf*2)),wx=(px-cw/2)/v.z+v.cx,wy=(py-ch/2)/v.z+v.cy;v.z=z2;v.cx=clamp(wx-(px-cw/2)/z2,0,V.T.w);v.cy=clamp(wy-(py-ch/2)/z2,0,V.T.h);shpDraw()}
function shpSplit(p){SHP.split=clamp(p,0,1);$('shpCmp').value=Math.round(SHP.split*100);shpDraw()}

/* ----- controls ----- */
{const vw=$('shpView'),pos=e=>{const r=vw.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,w:r.width}};
 vw.addEventListener('pointerdown',e=>{if(!SHP.open||e.button>0)return;const p=pos(e);SHP.ptr.set(e.pointerId,p);try{vw.setPointerCapture(e.pointerId)}catch(_){}
  if(SHP.ptr.size===1)SHP.drag=Math.abs(p.x-SHP.split*p.w)<24?{k:'split'}:{k:'pan',x:p.x,y:p.y};
  else if(SHP.ptr.size===2&&SHP.mode==='vec'&&SHP.V&&SHP.V.v){const[a,b]=[...SHP.ptr.values()];SHP.drag={k:'pinch',d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:SHP.V.v.z}}
  vw.classList.add('drag');e.preventDefault()});
 vw.addEventListener('pointermove',e=>{if(!SHP.ptr.has(e.pointerId))return;const p=pos(e),D=SHP.drag;SHP.ptr.set(e.pointerId,p);if(!D)return;
  if(D.k==='split')shpSplit(p.x/p.w);
  else if(D.k==='pan'){shpPan(p.x-D.x,p.y-D.y);D.x=p.x;D.y=p.y}
  else if(D.k==='pinch'&&SHP.ptr.size>=2){const[a,b]=[...SHP.ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);shpZoom(D.z*d/D.d/SHP.V.v.z,(a.x+b.x)/2,(a.y+b.y)/2)}});
 const up=e=>{if(!SHP.ptr.delete(e.pointerId))return;if(SHP.ptr.size===1&&SHP.drag&&SHP.drag.k==='pinch'){const p=[...SHP.ptr.values()][0];SHP.drag={k:'pan',x:p.x,y:p.y}}else if(!SHP.ptr.size){SHP.drag=null;vw.classList.remove('drag')}};
 vw.addEventListener('pointerup',up);vw.addEventListener('pointercancel',up);
 vw.addEventListener('wheel',e=>{if(SHP.mode!=='vec')return;e.preventDefault();const p=pos(e);shpZoom(Math.exp(-clamp(e.deltaY,-300,300)*.002),p.x,p.y)},{passive:false});
 vw.addEventListener('keydown',e=>{const st=e.shiftKey?160:40,k=e.key;
  if(k==='ArrowLeft')shpPan(st,0);else if(k==='ArrowRight')shpPan(-st,0);else if(k==='ArrowUp')shpPan(0,st);else if(k==='ArrowDown')shpPan(0,-st);
  else if(k==='+'||k==='=')shpZoom(1.25);else if(k==='-'||k==='_')shpZoom(.8);else if(k==='0'&&SHP.mode==='vec'){shpVecFit();shpDraw()}else return;e.preventDefault()});
 if(window.ResizeObserver)new ResizeObserver(()=>{if(SHP.open)shpDraw()}).observe(vw)}
$('shpCmp').addEventListener('input',e=>shpSplit(+e.target.value/100));
$('shpZin').addEventListener('click',()=>shpZoom(1.4));$('shpZout').addEventListener('click',()=>shpZoom(1/1.4));$('shpZfit').addEventListener('click',()=>{shpVecFit();shpDraw()});
$('shpMode').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b&&!b.disabled)shpMode(b.dataset.m)});
$('shpF').addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(b&&!b.disabled)shpSetF(+b.dataset.f)});
$('shpF').addEventListener('keydown',e=>{const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(k))return;e.preventDefault();
 const bs=[...$('shpF').querySelectorAll('button:not(:disabled)')];if(!bs.length)return;let i=bs.indexOf(document.activeElement);
 i=k==='Home'?0:k==='End'?bs.length-1:(i+(k==='ArrowLeft'||k==='ArrowUp'?-1:1)+bs.length)%bs.length;bs[i].click();bs[i].focus()});
$('shpClean').addEventListener('change',e=>{if(SHP.job)return;SHP.clean=e.target.checked;shpDraw()});
$('shpN').addEventListener('input',e=>{const V=SHP.V;if(!V)return;V.n=shpNum(e.target.value,1,8,3);V.a=false;shpVecFields();shpVecSoon('B')});
$('shpAuto').addEventListener('change',e=>{const V=SHP.V;if(!V)return;V.a=e.target.checked;shpVecFields();shpVecSoon('B')});
$('shpD').addEventListener('input',e=>{const V=SHP.V;if(!V)return;V.d=shpNum(e.target.value,1,10,5);shpVecFields();shpVecSoon('B')});
$('shpS').addEventListener('input',e=>{const V=SHP.V;if(!V)return;V.s=shpNum(e.target.value,1,10,5);shpVecFields();shpVecSoon('C')});
$('shpBgV').addEventListener('click',e=>{const b=e.target.closest('button[data-b]');if(!b)return;SHP.bgv=b.dataset.b;shpUI();shpDraw()});
$('shpSave').addEventListener('click',()=>{const V=SHP.V;if(!V||!V.R)return;saveBlob('sharp-shapes.svg',new Blob([shpVecSvg(true)],{type:'image/svg+xml'}))});
$('shpGo').addEventListener('click',()=>{if(SHP.mode==='up')shpUpRun();else shpVecApply()});
$('shpStop').addEventListener('click',()=>{if(SHP.job)SHP.job.stop=true;else if(SHP.vj)SHP.vj.stop=true});
$('shpNo').addEventListener('click',shpClose);$('shpClose').addEventListener('click',shpClose);
$('shpDlg').addEventListener('click',e=>{if(e.target===$('shpDlg')&&!SHP.job)shpClose()});
$('shpDlg').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();shpEsc();return}
 if(e.key!=='Tab')return;const fs=[...$('shpDlg').querySelectorAll('button,input,[tabindex="0"]')].filter(el=>!el.disabled&&!el.hidden&&el.tabIndex>=0&&el.offsetParent!==null);if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1],ae=document.activeElement;if(!fs.includes(ae)&&!$('shpDlg').contains(ae)){e.preventDefault();a.focus()}else if(e.shiftKey&&ae===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&ae===z){e.preventDefault();a.focus()}});
document.addEventListener('keydown',e=>{const d=$('shpDlg');if(!d||d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();shpEsc()}else if(e.key==='Tab'){e.preventDefault();$('shpClose').focus()}},true);
