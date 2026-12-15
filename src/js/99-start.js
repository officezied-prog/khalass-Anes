/* ---------- sample design ---------- */
function sun(){const c=cv(600,600),x=c.getContext('2d');x.fillStyle='#e8251a';x.beginPath();x.arc(300,300,292,0,7);x.fill();x.globalCompositeOperation='destination-out';for(let i=0;i<7;i++)x.fillRect(0,360+i*32,600,8+i*2.4);return c.toDataURL('image/png')}
function seed(){
 const a=addAsset(sun()),base={scale:1,rot:0,opacity:1,visible:true,flip:false},pa=tplFor(S.spec).g.pa,f=pa.front,b=pa.back,cy=f.y+f.h*.44;
 S.layers=[
  {...IMG0,...base,id:'L1',side:'front',asset:a,x:512,y:cy,scale:.5},
  {...TEXT0,...base,id:'L2',side:'front',text:'東京',font:'Dela Gothic One',size:108,color:'#ffffff',stroke:'#19191b',strokeW:5,vertical:true,x:512,y:cy},
  {...TEXT0,...base,id:'L3',side:'front',text:'TOKYO NIGHTS',font:'Anton',size:56,color:'#ffffff',arc:56,spacing:8,x:512,y:f.y+44},
  {...TEXT0,...base,id:'L4',side:'front',text:'EST. 2026',font:'Bebas Neue',size:40,color:'#e8251a',spacing:30,x:512,y:cy+190},
  {...TEXT0,...base,id:'L5',side:'back',text:'الحرية',font:'Reem Kufi',bold:true,size:150,color:'#ffffff',x:512,y:b.y+b.h*.28},
  {...TEXT0,...base,id:'L6',side:'back',text:'FREEDOM · 自由',font:'Bebas Neue',size:58,color:'#e8251a',spacing:12,x:512,y:b.y+b.h*.28+140}]}

/* ---------- start ---------- */
loadKinds();fillFontSel();buildClothesUI();seed();rebuild();
kfStart();
$('puff').value=S.puff;
if(document.fonts)document.fonts.addEventListener('loadingdone',()=>{fv++;invalidateText()});
try{init3D()}catch(e){$('v3msg').hidden=false;console.error(e)}
const roEd=new ResizeObserver(fitEd);roEd.observe(ew);fitEd();
syncAll();commit();
initSample();
setTimeout(getDl,0);
}
