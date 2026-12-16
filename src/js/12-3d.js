/* ---------- 3D ---------- */
const GW=150,GH=188,PH=3.2,PW=PH*W/H;
let renderer=null,scene,camera,group,meshes={},tex={},need=true;
let rotY=0,tgtY=0,rotX=.06,tgtX=.06,dist=7.6,tgtD=7.6,auto=false;
/* mask coverage sampled so that pixel ix sits exactly on grid vertex ix (u = ix/(GW-1)) */
function alphaOf(mask){const c=cv(GW,GH),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(mask,.5,.5,GW-1,GH-1);const d=x.getImageData(0,0,GW,GH).data,a=new Float32Array(GW*GH);for(let i=0;i<a.length;i++)a[i]=d[i*4+3]/255;return a}
/* One closed shell: front and back share the same outline (front ∪ mirrored back), so they meet with no gap.
   Grid vertices just outside the outline that touch it straight across (not only diagonally) are moved onto it,
   which gives a smooth edge instead of steps. Each side's 3D picture is filled with the garment colour over the whole
   shared outline (see paint3), so neither side is cut short where the two outlines differ. */
const lastMasks={};let shellA=null,topo=null;
const ORTH=[[1,0],[-1,0],[0,1],[0,-1]];
/* Body depth: solve Δh = −2 inside the outline. For a part of half-width r this gives h ≈ r² − x², so √h is a round
   cross-section as deep as that part is wide: the body gets real depth, sleeves stay slim.
   Edges that face down (hem, cuffs) are open ends of a tube, not its sides, so there h is mirrored instead of 0:
   the depth then stays full down to the hem instead of pinching to a point. */
function inflate(inn,op){const N=GW*GH,h=new Float32Array(N),w=1.9;
 for(let y=0;y<GH;y++){let x=0;while(x<GW){if(!inn[y*GW+x]){x++;continue}let e=x;while(e<GW&&inn[y*GW+e])e++;
  for(let k=x;k<e;k++)h[y*GW+k]=.5*(k-x+.5)*(e-k-.5);x=e}}
 for(let it=0;it<320;it++)for(let y=1;y<GH-1;y++)for(let x=1;x<GW-1;x++){const i=y*GW+x;if(!inn[i])continue;
  const dn=inn[i+GW]?h[i+GW]:h[i];h[i]+=w*(((op[i-1]?h[i]:h[i-1])+(op[i+1]?h[i]:h[i+1])+(op[i-GW]?h[i]:h[i-GW])+dn+2)/4-h[i])}
 for(let i=0;i<N;i++)if(h[i]<0)h[i]=0;return h}
/* Openings: grid points just outside the hem and the sleeve ends of a ready-made shape. There the front and the back
   do not meet: the edge keeps its depth, so the clothes are an open tube you can look into (the inside is darker). */
function openMask(g,inn){const N=GW*GH,op=new Uint8Array(N);if(!g||!g.pts||g.pts.length<3)return op;
 const P=g.pts,cx=W/(GW-1),cy=H/(GH-1),hm=P[P.length-1],segs=[[hm[0],hm[1],W-hm[0],hm[1]]];
 if(g.hasS&&P.length>=6){const O=P[2],I=P[3];segs.push([O[0],O[1],I[0],I[1]],[W-O[0],O[1],W-I[0],I[1]])}
 const lim=1.3*cx;
 for(let iy=0;iy<GH;iy++)for(let ix=0;ix<GW;ix++){const i=iy*GW+ix;if(inn[i])continue;const px=ix*cx,py=iy*cy;
  for(const[x0,y0,x1,y1]of segs){const dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy||1,s=clamp(((px-x0)*dx+(py-y0)*dy)/l2,0,1);
   if(Math.hypot(px-x0-s*dx,py-y0-s*dy)<lim){op[i]=1;break}}}
 return op}
function g3(){try{return S.mode==='shape'?tplFor(S.spec).g:null}catch(e){return null}}
/* outline, positions, picture coordinates and triangles: only when the outline changes */
function buildTopo(a,inn,hh,op0,g){const N=GW*GH,act=new Uint8Array(N),op=new Uint8Array(N),bj=new Int32Array(N).fill(-1),P=new Float32Array(N*3),U=new Float32Array(N*2),R=new Float32Array(N*2),sq=new Float32Array(N);
 for(let iy=0;iy<GH;iy++)for(let ix=0;ix<GW;ix++){const i=iy*GW+ix;let fx=ix,fy=iy,tx=ix,ty=iy;
  if(inn[i]){act[i]=1;
   /* first row inside: the true outline may be closer than one cell, so scale the depth by that fraction */
   let f=1;for(const[ox,oy]of ORTH){const jx=ix+ox,jy=iy+oy;if(jx<0||jy<0||jx>=GW||jy>=GH)continue;const j=jy*GW+jx;if(!inn[j])f=Math.min(f,clamp((a[i]-.5)/Math.max(1e-3,a[i]-a[j]),.12,1))}
   sq[i]=Math.sqrt(hh[i]*f)}
  else{let best=null;
   for(const[ox,oy]of ORTH){const jx=ix+ox,jy=iy+oy;if(jx<0||jy<0||jx>=GW||jy>=GH)continue;const j=jy*GW+jx;if(!inn[j])continue;
    const t=clamp((.5-a[i])/Math.max(1e-3,a[j]-a[i]),0,1);if(!best||t<best[0])best=[t,ox,oy]}
   if(best){act[i]=1;let sx=0,sy=0,n=0,nx=0,ny=0,tm=0;
    for(const[ox,oy]of ORTH){if(ox===-best[1]&&oy===-best[2])continue;/* never average across a gap */
     const jx=ix+ox,jy=iy+oy;if(jx<0||jy<0||jx>=GW||jy>=GH)continue;const j=jy*GW+jx;if(!inn[j])continue;
     const t=clamp((.5-a[i])/Math.max(1e-3,a[j]-a[i]),0,1);sx+=ix+ox*t;sy+=iy+oy*t;n++;nx+=ox;ny+=oy;tm=Math.max(tm,t)}
    fx=sx/n;fy=sy/n;const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
    /* read the picture a little inside the outline, but never past the inside neighbour */
    const ins=Math.min(.6,.9*(1-tm));tx=fx+nx*ins;ty=fy+ny*ins;R[i*2]=nx;R[i*2+1]=ny;if(op0[i]){op[i]=1;bj[i]=(iy+best[2])*GW+ix+best[1]}}}
  const u=fx/(GW-1),v=fy/(GH-1);P[i*3]=(u-.5)*PW;P[i*3+1]=(.5-v)*PH;U[i*2]=tx/(GW-1);U[i*2+1]=1-ty/(GH-1)}
 for(let i=0;i<N;i++)if(op[i]&&bj[i]>=0)sq[i]=sq[bj[i]]*.97;
 /* the front neck opening: the front has no fabric there, so you see the inside of the back */
 const hole=g&&!g.hood?neckHole(g):g&&g.hood?(typeof hoodOpening==='function'?hoodOpening(g):null):null,hx=hole?cv(1,1).getContext('2d'):null;
 const inHole=(p,q,r)=>{if(!hole)return false;const u=(P[p*3]+P[q*3]+P[r*3])/3/PW+.5,v=.5-(P[p*3+1]+P[q*3+1]+P[r*3+1])/3/PH;return hx.isPointInPath(hole,u*W,v*H)};
 const idx=new Uint32Array((GW-1)*(GH-1)*6),idF=new Uint32Array((GW-1)*(GH-1)*6);let n=0,nF=0;
 /* triangles made only of outline vertices would lie flat at z=0 in both meshes and flicker: leave them out */
 const tri=(p,q,r)=>{if(!inn[p]&&!inn[q]&&!inn[r]&&!op[p]&&!op[q]&&!op[r])return;idx[n++]=p;idx[n++]=q;idx[n++]=r;if(!inHole(p,q,r)){idF[nF++]=p;idF[nF++]=q;idF[nF++]=r}};
 for(let iy=0;iy<GH-1;iy++)for(let ix=0;ix<GW-1;ix++){const A=iy*GW+ix,B=A+1,C=A+GW,E=C+1,k=act[A]+act[B]+act[C]+act[E];
  if(k===4){tri(A,C,B);tri(C,E,B)}else if(k===3){if(!act[A])tri(C,E,B);else if(!act[B])tri(A,C,E);else if(!act[C])tri(A,E,B);else tri(A,C,B)}}
 const I2=idx.slice(0,n);for(let t=0;t<n;t+=3){const s=I2[t+1];I2[t+1]=I2[t+2];I2[t+2]=s}
 const U2=U.slice();for(let i=0;i<N;i++)U2[i*2]=1-U[i*2];
 for(const[mesh,ii,uu,nn]of[[meshes.front,idF,U,nF],[meshes.back,I2,U2,n]]){const g=mesh.geometry;g.attributes.uv.array.set(uu);g.attributes.uv.needsUpdate=true;
  const ia=g.index.array;ia.set(ii.subarray(0,nn));ia.fill(0,nn);g.index.needsUpdate=true;g.setDrawRange(0,nn)}
 return{act,inn,op,P,R,sq,n}}
/* depth only: the thickness slider changes just the z values and the light */
function applyDepth(){const t=topo,N=GW*GH,k=Math.max(.02,.42*S.puff/100)*PW/(GW-1);
 for(const[mesh,sx]of[[meshes.front,1],[meshes.back,-1]]){const g=mesh.geometry,pa=g.attributes.position.array;
  for(let i=0;i<N;i++){pa[i*3]=sx*t.P[i*3];pa[i*3+1]=t.P[i*3+1];pa[i*3+2]=t.inn[i]||t.op[i]?k*t.sq[i]:0}
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();
  /* on the outline both sides get the same sideways normal, so there is no light seam where they meet */
  const na=g.attributes.normal.array;for(let i=0;i<N;i++)if(t.act[i]&&!t.inn[i]&&!t.op[i]){const ox=-t.R[i*2],oy=t.R[i*2+1],l=Math.hypot(ox,oy)||1;na[i*3]=sx*ox/l;na[i*3+1]=oy/l;na[i*3+2]=0}
  g.attributes.normal.needsUpdate=true}}
/* the 3D picture of a side: the garment colour over the whole shared outline, then the side itself on top */
const inner3={},unionC={front:null,back:null},tex3={front:cv(W,H),back:cv(W,H)};let uFill={key:null,front:null,back:null};
function paint3(sd){const x=tex3[sd].getContext('2d');x.clearRect(0,0,W,H);if(inner3[sd])inner3[sd].color.set(S.color).multiplyScalar(.55);
 if(unionC[sd]){const key=S.color+'|'+lastMasks.f?.width+'|'+topoId;if(uFill.key!==key){uFill={key};for(const s of['front','back']){const c=cv(W,H),cx=c.getContext('2d');for(const[dx,dy]of[[0,0],[2,0],[-2,0],[0,2],[0,-2]])cx.drawImage(unionC[s],dx,dy);cx.globalCompositeOperation='source-in';cx.fillStyle=S.color;cx.fillRect(0,0,W,H);cx.fillStyle='rgba(0,0,0,.22)';cx.globalCompositeOperation='source-atop';cx.fillRect(0,0,W,H);uFill[s]=c}}x.drawImage(uFill[sd],0,0)}
 x.drawImage(comp[sd],0,0)}
let topoId=0;
function updateGeo(force){if(!renderer)return;const f=G.front||G.back,b=G.back||G.front;if(!f)return;
 if(force||!topo||lastMasks.f!==f.mask||lastMasks.b!==b.mask){lastMasks.f=f.mask;lastMasks.b=b.mask;const af=alphaOf(f.mask),ab=alphaOf(b.mask),a=new Float32Array(GW*GH);
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const i=y*GW+x;a[i]=Math.max(af[i],ab[y*GW+GW-1-x])}
  const inn=new Uint8Array(GW*GH);for(let i=0;i<inn.length;i++)inn[i]=a[i]>=.5?1:0;shellA=a;const g=g3(),op=openMask(g,inn);topo=buildTopo(a,inn,inflate(inn,op),op,g);topoId++;
  for(const[sd,own,oth]of[['front',f,b],['back',b,f]]){const c=cv(W,H),x=c.getContext('2d');x.drawImage(own.mask,0,0);x.save();x.translate(W,0);x.scale(-1,1);x.drawImage(oth.mask,0,0);x.restore();unionC[sd]=c}
  for(const sd of['front','back'])if(tex[sd]){paint3(sd);tex[sd].needsUpdate=true}}
 applyDepth();apply3DFabric();need=true}
function init3D(){
 if(!window.THREE)throw new Error('3D library did not load');
 const gl=$('gl');renderer=new THREE.WebGLRenderer({canvas:gl,antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputEncoding=THREE.sRGBEncoding;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,.1,100);camera.position.set(0,0,dist);
 scene.add(new THREE.HemisphereLight(0xffffff,0x8d9199,.78));
 const k=new THREE.DirectionalLight(0xffffff,.72);k.position.set(2.5,3,6);scene.add(k);
 const b=new THREE.DirectionalLight(0xffffff,.55);b.position.set(-2.5,2.4,-6);scene.add(b);
 const r=new THREE.DirectionalLight(0xffffff,.28);r.position.set(-6,1,1);scene.add(r);
 const r2=new THREE.DirectionalLight(0xffffff,.22);r2.position.set(6,1,-1);scene.add(r2);
 group=new THREE.Group();scene.add(group);
 for(const sd of['front','back']){const t=new THREE.CanvasTexture(tex3[sd]);t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();tex[sd]=t;
  const mat=new THREE.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.9,metalness:0,side:THREE.FrontSide});
  const im=new THREE.MeshStandardMaterial({map:t,alphaTest:.5,roughness:1,metalness:0,side:THREE.BackSide});im.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=diffuse;')};inner3[sd]=im;
  const geo=new THREE.PlaneGeometry(PW,PH,GW-1,GH-1);geo.setIndex(new THREE.BufferAttribute(new Uint32Array((GW-1)*(GH-1)*6),1));
  const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;if(sd==='back')mesh.rotation.y=Math.PI;meshes[sd]=mesh;group.add(mesh);
  const ins=new THREE.Mesh(geo,im);ins.frustumCulled=false;ins.rotation.y=mesh.rotation.y;group.add(ins)}
 const sc=cv(256,256),sx=sc.getContext('2d'),gr=sx.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(0,0,0,.34)');gr.addColorStop(1,'rgba(0,0,0,0)');sx.fillStyle=gr;sx.fillRect(0,0,256,256);
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(2.9,.9),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=-PH/2-.12;scene.add(sh);
 const ro3=new ResizeObserver(size3D);ro3.observe($('v3'));size3D();
 const ptr=new Map();let pd=0;
 gl.addEventListener('pointerdown',e=>{gl.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptr.size===2){const[a,c]=[...ptr.values()];pd=Math.hypot(a.x-c.x,a.y-c.y)}});
 gl.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;
  if(ptr.size===1){tgtY+=(e.clientX-p.x)*.011;tgtX=clamp(tgtX+(e.clientY-p.y)*.006,-.6,.6)}
  p.x=e.clientX;p.y=e.clientY;if(ptr.size===2){const[a,c]=[...ptr.values()],nd=Math.hypot(a.x-c.x,a.y-c.y);if(pd&&nd)tgtD=clamp(tgtD*pd/nd,3.6,14);pd=nd}});
 const up=e=>{ptr.delete(e.pointerId);pd=0};gl.addEventListener('pointerup',up);gl.addEventListener('pointercancel',up);
 gl.addEventListener('wheel',e=>{e.preventDefault();tgtD=clamp(tgtD*(1+e.deltaY*.0012),3.6,14)},{passive:false});
 updateGeo(true);compose('front');compose('back');loop()}
function size3D(){const v=$('v3'),w=v.clientWidth,h=v.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<.75?40:30;camera.updateProjectionMatrix();need=true}
function loop(){requestAnimationFrame(loop);if(auto)tgtY+=.009;
 const moving=Math.abs(tgtY-rotY)+Math.abs(tgtX-rotX)+Math.abs(tgtD-dist)>1e-4;
 if(moving){rotY+=(tgtY-rotY)*.14;rotX+=(tgtX-rotX)*.14;dist+=(tgtD-dist)*.14;need=true}
 if(!need)return;need=false;group.rotation.set(rotX,rotY,0);camera.position.z=dist;renderer.render(scene,camera)}
function viewTo(sd){const T=2*Math.PI;if(sd==='front')tgtY=Math.round(tgtY/T)*T;else if(sd==='back')tgtY=Math.round((tgtY-Math.PI)/T)*T+Math.PI;else tgtY=Math.round(tgtY/T)*T-Math.PI/2}
function shot(){if(!renderer)return null;const v=$('v3'),w=v.clientWidth,h=v.clientHeight,old=renderer.getPixelRatio();renderer.setPixelRatio(Math.max(old,2000/Math.max(w,h)));renderer.setSize(w,h,false);group.rotation.set(rotX,rotY,0);renderer.render(scene,camera);
 const g=renderer.domElement,c=cv(g.width,g.height),x=c.getContext('2d'),gr=x.createRadialGradient(c.width/2,c.height*.3,0,c.width/2,c.height*.3,Math.max(c.width,c.height)*.8);const sb=shotBg();gr.addColorStop(0,sb[0]);gr.addColorStop(1,sb[1]);x.fillStyle=gr;x.fillRect(0,0,c.width,c.height);x.drawImage(g,0,0);
 renderer.setPixelRatio(old);renderer.setSize(w,h,false);need=true;return c}
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const v=b.dataset.v;
 if(v==='left')tgtY-=Math.PI/4;else if(v==='right')tgtY+=Math.PI/4;else if(v==='front'||v==='back'||v==='side')viewTo(v);
 else if(v==='in')tgtD=clamp(tgtD*.85,3.6,14);else if(v==='out')tgtD=clamp(tgtD/.85,3.6,14);
 else if(v==='auto'){auto=!auto;b.setAttribute('aria-pressed',auto)}});
let puffRaf=0;$('puff').addEventListener('input',e=>{S.puff=+e.target.value;if(!puffRaf)puffRaf=requestAnimationFrame(()=>{puffRaf=0;updateGeo()});commitSoon()});

