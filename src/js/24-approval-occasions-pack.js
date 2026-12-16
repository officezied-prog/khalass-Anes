/* ---------- occasions, customer approval and the files for the print shop ---------- */
/* Occasion templates: a few editable texts and one sticker from the built-in library, placed in the print area of the side on screen. */
const OCC=[
 ['eid','Eid','moon','#e9c46a',[['عيد مبارك','Aref Ruqaa',150,.34,'acc'],['EID MUBARAK','Bebas Neue',62,.58,'ink',{spacing:14}],['2026','Bebas Neue',44,.7,'acc',{spacing:20}]]],
 ['ramadan','Ramadan','star8','#e9c46a',[['رمضان كريم','Lalezar',140,.36,'acc'],['RAMADAN KAREEM','Bebas Neue',56,.58,'ink',{spacing:12}]]],
 ['birthday','Birthday','hearts','#ff4d8d',[['Happy Birthday','Pacifico',96,.32,'acc'],['SARA','Anton',150,.55,'ink'],['10 YEARS','Bebas Neue',52,.72,'acc',{spacing:16}]]],
 ['wedding','Wedding','bow','#d4a373',[['Just Married','Great Vibes',130,.36,'ink'],['A & M','Bebas Neue',86,.56,'acc',{spacing:18}],['14 · 02 · 2026','Bebas Neue',44,.68,'ink',{spacing:10}]]],
 ['grad','Graduation','laurel','#e9c46a',[['CLASS OF','Bebas Neue',70,.34,'ink',{spacing:16}],['2026','Anton',190,.54,'acc'],['GRADUATE','Bebas Neue',52,.72,'ink',{spacing:18}]]],
 ['team','Team','trophy','#e63946',[['FC KHALASS','Anton',92,.3,'ink',{arc:40}],['10','Anton',260,.6,'acc']]],
 ['family','Family trip','sun','#fb8500',[['FAMILY TRIP','Bebas Neue',100,.5,'ink',{spacing:10}],['Summer 2026','Pacifico',72,.66,'acc']]],
 ['event','Company event','star8','#3a86ff',[['EVENT NAME','Anton',100,.46,'ink'],['TUNIS · 2026','Bebas Neue',50,.6,'acc',{spacing:16}]]]];
async function occApply(o){const[,name,stk,acc,texts]=o,pa=(typeof paNow==='function'&&paNow(side))||tplFor(S.spec).g.pa[side],cx=pa.x+pa.w/2,ink=contrast();
 if($('occRep').checked)S.layers=S.layers.filter(L=>L.side!==side);
 const lib=typeof stkLib==='function'&&stkLib(),d=lib&&lib.by.get(stk);
 if(d){try{const cols=d.d&&d.d.length===3?d.d:[acc,'#ffffff','#16161a'],id=stkAsset(stkURL(d,cols,3200)),img=await loadAsset(id);
  if(img){const pl=stkPlace(img.naturalWidth,img.naturalHeight,d.z);newLayer({...IMG0,asset:id,x:cx,y:pa.y+pa.h*.13,scale:pl.scale,stk:{id:d.id,cols}})}}catch(e){console.warn(e)}}
 const k=clamp(pa.w/440,.35,1.5);for(const[t,f,sz,dy,c,ex]of texts)newLayer({...TEXT0,text:t,font:f,size:Math.round(sz*k),color:c==='acc'?acc:ink,x:cx,y:pa.y+pa.h*dy,...(ex||{})});
 fontsReady();setTab('text');toast(`“${name}” is on the ${side}. Tap a text to change the words.`)}
function occBuild(){const g=$('occGrid');if(!g)return;for(const o of OCC){const b=document.createElement('button');b.type='button';b.textContent=o[1];b.onclick=()=>occApply(o);g.append(b)}}
occBuild();

/* Shared bits: what the clothes are, read from the controls on screen */
function pkFacts(){const sel=id=>{const e=$(id);return e&&e.selectedOptions&&e.selectedOptions[0]?e.selectedOptions[0].textContent.trim():''};
 const kind=(document.querySelector('#types button.on')||{}).textContent||'';
 const sides=['front','back'].map(sd=>{const bx=designBox(sd),s=G[sd]&&G[sd].s;return bx&&s?{sd,w:bx.w/s,h:bx.h/s}:null}).filter(Boolean);
 return{kind:kind.trim(),colour:(S.colorCode||S.color||'').toString().toUpperCase(),fabric:sel('fabSel'),method:sel('pmSel'),sides,o:typeof ordSummary==='function'?ordSummary():null}}
const pkCm=v=>(Math.round(v*10)/10).toString();

/* Files for the print shop: one ZIP with the big PDF and PNG of each side, a mockup and a message */
async function pkZip(){$('expMenu').open=false;const f=pkFacts();if(!f.sides.length){toast('There is nothing to print yet.');return}
 if(typeof hqPrintPDF!=='function'){toast('The big print files are not ready in this version.');return}
 try{await fontsReady();const Z=await lib('jszip'),z=new Z(),mir=!!(window.PMV&&PMV.mirror);
  for(const s of f.sides){toast(`Making the ${s.sd} print file…`);const base=`print-${s.sd}-${Math.round(s.w)}x${Math.round(s.h)}cm-300dpi${mir?'-mirrored':''}`;
   z.file(base+'.pdf',await hqPrintPDF(s.sd,{dpi:300,mirror:mir,crop:true,place:true}));z.file(base+'.png',await hqPrintPNG(s.sd,{dpi:300,mirror:mir}))}
  MOK.gar={front:mokGar('front'),back:mokGar('back')};const keep={...MOK};Object.assign(MOK,{f:'portrait',lay:'both',bg:'studio',t1:'',t2:''});
  z.file('mockup-front-back.png',await blobOf(mokRender('portrait')));Object.assign(MOK,keep);
  const L=['Message for the print shop','','Clothes: '+(f.kind||'-'),'Clothes colour: '+(f.colour||'-'),'Fabric: '+(f.fabric||'-'),'Print method: '+(f.method||'-'),''];
  for(const s of f.sides)L.push(`${s.sd==='front'?'Front':'Back'}: print at ${pkCm(s.w)} x ${pkCm(s.h)} cm, 300 DPI (files: print-${s.sd}-…pdf and .png). The PDF has crop marks and a page that shows where it goes on the clothes.`);
  if(mir)L.push('','The files are mirrored (for transfer paper).');
  if(f.o&&f.o.qty){L.push('','Order '+(f.o.no||'')+': '+f.o.qty+' pieces');for(const[k,v]of Object.entries(f.o.sizes||{}))L.push(`  ${k}: ${v}`);
   if(f.o.rows.some(r=>r.name||r.number))L.push('','Names and numbers: use Order > Team > "Save team print files" for one file per player.')}
  L.push('','Please check the size in cm before printing.');
  z.file('message-for-the-print-shop.txt',L.join('\r\n'));
  saveBlob('files-for-the-print-shop.zip',await z.generateAsync({type:'blob'}));
  setTimeout(()=>toast('On WhatsApp, send the ZIP as a Document (not as a photo), so it stays big and sharp.'),2500)}
 catch(e){console.warn(e);toast('Could not make the files. Try again, or save the big print file on its own.')}}

/* Customer approval: a picture for WhatsApp and a small page with "I approve" / "I want changes" buttons */
const apvEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function apvCard(){const f=pkFacts(),w=1080,h=1350,c=cv(w,h),x=c.getContext('2d');x.fillStyle='#f6f4f0';x.fillRect(0,0,w,h);
 const gar=['front','back'].map(s=>mokGar(s)).filter(Boolean),top=150,ah=760,gap=40,sumW=gar.reduce((a,g)=>a+g.width/g.height,0),s=Math.min((w*.9-gap*(gar.length-1))/(sumW||1),ah);let px=(w-(sumW*s+gap*(gar.length-1)))/2;
 for(const g of gar){x.save();x.shadowColor='rgba(0,0,0,.2)';x.shadowBlur=26;x.shadowOffsetY=10;x.drawImage(g,px,top+(ah-s)/2,g.width/g.height*s,s);x.restore();px+=g.width/g.height*s+gap}
 x.fillStyle='#1b1b1f';x.textAlign='center';x.font='800 54px Inter, sans-serif';x.fillText('Design for approval',w/2,90);
 const lines=[f.o&&f.o.customer&&f.o.customer.name?'For: '+f.o.customer.name:'',[f.kind,f.colour].filter(Boolean).join(' · '),f.method,...f.sides.map(s=>`${s.sd==='front'?'Front':'Back'} print: ${pkCm(s.w)} × ${pkCm(s.h)} cm`),
  f.o&&f.o.qty?`${f.o.qty} pieces: `+Object.entries(f.o.sizes||{}).map(([k,v])=>k+' '+v).join(', '):''].filter(Boolean);
 x.font='500 34px Inter, sans-serif';let y=top+ah+70;for(const t of lines.slice(0,6)){let fs=34;while(x.measureText(t).width>w*.9&&fs>18){fs-=2;x.font=`500 ${fs}px Inter, sans-serif`}x.fillText(t,w/2,y);x.font='500 34px Inter, sans-serif';y+=50}
 x.fillStyle='#555';x.font='600 30px Inter, sans-serif';x.fillText('Reply OK to approve, or write what to change.',w/2,h-50);return c}
function apvOpen(){$('expMenu').open=false;if(!$('apvDlg')){const d=document.createElement('div');d.innerHTML=`<div class="dlgwrap" id="apvDlg" hidden role="dialog" aria-modal="true" aria-labelledby="apvTitle"><div class="dlg" style="width:min(560px,94vw)">
 <div class="mokhead"><h3 id="apvTitle">Approval for the customer</h3><button type="button" id="apvClose">Close</button></div>
 <p class="note">Send the customer a picture of the design with its details before it goes to the print shop. The page version has two buttons, "I approve" and "I want changes", that open WhatsApp with a ready reply to your number.</p>
 <label class="f"><span>Your WhatsApp number, with the country code (for the reply buttons)</span><input type="tel" id="apvTel" maxlength="20" placeholder="216 20 123 456" autocomplete="off"></label>
 <label class="f"><span>A note for the customer (optional)</span><input type="text" id="apvNote" maxlength="140" dir="auto" autocomplete="off"></label>
 <button type="button" class="pri wide" id="apvPng">Save the picture for WhatsApp (PNG)</button>
 <button type="button" class="wide" id="apvHtml" style="margin-top:8px">Save the approval page (HTML)</button>
 <p class="note">Send the page as a document; the customer opens it in the phone's browser.</p></div></div>`;document.body.append(...d.children);
  $('apvClose').onclick=()=>{$('apvDlg').hidden=true};$('apvDlg').addEventListener('click',e=>{if(e.target===$('apvDlg'))$('apvClose').click()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('apvDlg')&&!$('apvDlg').hidden){e.preventDefault();$('apvClose').click()}});
  $('apvPng').onclick=async()=>{await fontsReady();saveBlob('design-for-approval.png',await blobOf(apvCard()))};
  $('apvHtml').onclick=apvHtml}
 const o=typeof ordSummary==='function'?ordSummary():null;if(!$('apvTel').value&&o&&o.shop&&o.shop.phone)$('apvTel').value=String(o.shop.phone).slice(0,20);
 $('apvDlg').hidden=false;$('apvTel').focus()}
async function apvHtml(){await fontsReady();const f=pkFacts(),img=apvCard().toDataURL('image/jpeg',.9),tel=String($('apvTel').value||'').replace(/\D/g,'').slice(0,15),note=String($('apvNote').value||'').slice(0,140);
 const ref=[f.o&&f.o.no,f.kind,f.colour].filter(Boolean).join(' · '),wa=t=>tel?`https://wa.me/${tel}?text=${encodeURIComponent(t)}`:'';
 const ok=wa(`I approve the design (${ref}).`),chg=wa(`I want changes to the design (${ref}): `);
 const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Design for approval</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#f6f4f0;color:#1b1b1f}main{max-width:640px;margin:auto;padding:16px}img{width:100%;border-radius:12px;display:block}
p{font-size:16px;line-height:1.5}.b{display:block;text-align:center;padding:16px;border-radius:12px;font-weight:700;font-size:18px;text-decoration:none;margin:12px 0}.y{background:#1f9d55;color:#fff}.n{background:#fff;color:#1b1b1f;border:2px solid #1b1b1f}</style></head>
<body><main><img src="${img}" alt="The design for approval">${note?`<p dir="auto">${apvEsc(note)}</p>`:''}
${ok?`<a class="b y" href="${apvEsc(ok)}" rel="noopener">I approve</a><a class="b n" href="${apvEsc(chg)}" rel="noopener">I want changes</a>`:'<p>Reply to the message with OK to approve, or write what to change.</p>'}
<p style="font-size:13px;color:#666">Colours on screens can look a little different from the printed clothes.</p></main></body></html>`;
 saveBlob('design-for-approval.html',new Blob([html],{type:'text/html'}))}
$('pkZip').onclick=pkZip;$('apvBtn').onclick=apvOpen;

