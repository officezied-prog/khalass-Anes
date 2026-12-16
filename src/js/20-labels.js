/* ---------- LBL: clothing labels and tags (brand label, care label, size label, hang tag, printed neck label) ----------
   State S.lbl (null = not set up yet; the window then shows values worked out from the design). Every text a person can type,
   and everything read back from a project or History, goes through lblClean(). Sizes are in mm; text sizes in pt (1 pt = 0.3528 mm).
   Care symbols are drawn by this code (ISO 3758 / GINETEX shapes), care words come from the fixed table below. */
const LBL_T=['brand','care','size','tag','neck'];
const LBL_TN={brand:'Brand label',care:'Care label',size:'Size label',tag:'Hang tag',neck:'Printed neck label'};
const LBL_TF={brand:'brand-label',care:'care-label',size:'size-label',tag:'hang-tag',neck:'printed-neck-label'};
const LBL_WHERE={brand:'Sewn inside at the centre of the back neck, 1.5 to 2 cm below the neck seam. Shows your brand name or logo.',
 care:'Sewn into the left side seam, about 10 cm above the hem. Shows the fibres, care symbols and words, where it was made and who made it.',
 size:'A small folded tab with the size, sewn into the back neck seam, right beside the brand label.',
 tag:'A card tag on a string or tag pin: product, size, price, fabric and a short story.',
 neck:'Printed straight inside the back neck (a heat transfer or a screen print), so there is no label to scratch. Top edge 1.5 to 2 cm below the neck seam.'};
/* languages: [id, English name, own name]; phrase arrays below are in the order en fr es de it tr ar */
const LBL_L=[['ar','Arabic','العربية'],['en','English','English'],['fr','French','Français'],['es','Spanish','Español'],['de','German','Deutsch'],['it','Italian','Italiano'],['tr','Turkish','Türkçe']];
const LBL_LK=LBL_L.map(l=>l[0]);
const LBL_LX={en:0,fr:1,es:2,de:3,it:4,tr:5,ar:6};
const LBL_PT=.35278;
const LBL_NB=' ';
/* care symbol groups (keys of S.lbl.care) and the symbols of each, in label order */
const LBL_SG=[['w','Washing'],['b','Bleaching'],['t','Tumble drying'],['d','Natural drying'],['i','Ironing'],['p','Dry cleaning'],['q','Wet cleaning']];
const LBL_SYMS={w:['w95','w70','w60','w60m','w50','w50m','w40','w40m','w40vm','w30','w30m','w30vm','wh','whm','wn'],b:['b','bo','bn'],t:['t2','t1','tn'],
 d:['dl','dd','df','ddf','dls','dds','dfs','ddfs'],i:['i3','i2','i1','i1ns','in'],p:['pP','pPm','pF','pFm','pn'],q:['qW','qWm','qWvm','qn']};
const LBL_OPT=new Set(['t','d','q']);/* groups that may be left out */
const LBL_SN={w95:'Machine wash, 95 °C at most',w70:'Machine wash, 70 °C at most',w60:'Machine wash, 60 °C at most',w60m:'Machine wash, 60 °C at most, gentle (1 bar)',
 w50:'Machine wash, 50 °C at most',w50m:'Machine wash, 50 °C at most, gentle (1 bar)',w40:'Machine wash, 40 °C at most',w40m:'Machine wash, 40 °C at most, gentle (1 bar)',
 w40vm:'Machine wash, 40 °C at most, very gentle (2 bars)',w30:'Machine wash, 30 °C at most',w30m:'Machine wash, 30 °C at most, gentle (1 bar)',
 w30vm:'Machine wash, 30 °C at most, very gentle (2 bars)',wh:'Hand wash only, 40 °C at most',whm:'Hand wash only, in cool water (20 to 30 °C)',wn:'Do not wash',
 b:'Any bleach',bo:'Only non-chlorine (oxygen) bleach',bn:'Do not bleach',
 t2:'Tumble dry, normal heat (2 dots, up to 80 °C)',t1:'Tumble dry, low heat (1 dot, up to 60 °C)',tn:'Do not tumble dry',
 dl:'Line dry (hang up after spinning)',dd:'Drip dry (hang up wet, do not spin or wring)',df:'Dry flat',ddf:'Drip dry flat (lay flat wet, do not spin or wring)',dls:'Line dry in the shade',dds:'Drip dry in the shade',dfs:'Dry flat in the shade',ddfs:'Drip dry flat in the shade',
 i3:'Iron hot (3 dots, up to 200–210 °C)',i2:'Iron medium (2 dots, up to 150–160 °C)',i1:'Iron low (1 dot, up to 110–120 °C; steam can harm)',i1ns:'Iron low (1 dot), without steam',in:'Do not iron',
 pP:'Professional dry cleaning (P: the usual solvents)',pPm:'Professional dry cleaning (P), gentle (1 bar)',pF:'Professional dry cleaning (F: hydrocarbon solvents only)',pFm:'Professional dry cleaning (F), gentle (1 bar)',pn:'Do not dry clean',
 qW:'Professional wet cleaning (W)',qWm:'Professional wet cleaning (W), gentle (1 bar)',qWvm:'Professional wet cleaning (W), very gentle (2 bars)',qn:'Do not wet clean'};
/* the care words: one careful standard phrase per symbol and language (en fr es de it tr ar) */
function lblWash(T,m){const t=T+LBL_NB+'°C',a=T+LBL_NB+'درجة'+LBL_NB+'مئوية';
 return[['Machine wash at '+t,'Machine wash at '+t+', gentle cycle','Machine wash at '+t+', very gentle cycle'][m],
  ['Lavage en machine à '+t,'Lavage en machine à '+t+', cycle délicat','Lavage en machine à '+t+', cycle très délicat'][m],
  ['Lavar a máquina a '+t,'Lavar a máquina a '+t+', programa delicado','Lavar a máquina a '+t+', programa muy delicado'][m],
  ['Maschinenwäsche bei '+t,'Schonwaschgang bei '+t,'Spezialschonwaschgang bei '+t][m],
  ['Lavaggio in lavatrice a '+t,'Lavaggio in lavatrice a '+t+', ciclo delicato','Lavaggio in lavatrice a '+t+', ciclo molto delicato'][m],
  [t+'\'de makinede yıkayın',t+'\'de hassas programda yıkayın',t+'\'de çok hassas programda yıkayın'][m],
  ['غسيل في الغسالة على '+a,'غسيل في الغسالة على '+a+'، دورة لطيفة','غسيل في الغسالة على '+a+'، دورة لطيفة جداً'][m]]}
const LBL_TX={
 w95:lblWash(95,0),w70:lblWash(70,0),w60:lblWash(60,0),w60m:lblWash(60,1),w50:lblWash(50,0),w50m:lblWash(50,1),w40:lblWash(40,0),w40m:lblWash(40,1),w40vm:lblWash(40,2),
 w30:lblWash(30,0),w30m:lblWash(30,1),w30vm:lblWash(30,2),
 wh:['Hand wash only, max. 40'+LBL_NB+'°C','Lavage à la main uniquement, 40'+LBL_NB+'°C max.','Lavar solo a mano, máx. 40'+LBL_NB+'°C','Nur Handwäsche, max. 40'+LBL_NB+'°C','Lavare solo a mano, max 40'+LBL_NB+'°C','Sadece elde yıkayın, en fazla 40'+LBL_NB+'°C','غسيل يدوي فقط، 40'+LBL_NB+'درجة'+LBL_NB+'مئوية كحد أقصى'],
 whm:['Hand wash only, cool water (max. 30'+LBL_NB+'°C)','Lavage à la main uniquement, eau froide (30'+LBL_NB+'°C max.)','Lavar solo a mano, agua fría (máx. 30'+LBL_NB+'°C)','Nur Handwäsche, kalt (max. 30'+LBL_NB+'°C)','Lavare solo a mano, acqua fredda (max 30'+LBL_NB+'°C)','Sadece elde, soğuk suda yıkayın (en fazla 30'+LBL_NB+'°C)','غسيل يدوي فقط بماء بارد، 30'+LBL_NB+'درجة'+LBL_NB+'مئوية كحد أقصى'],
 wn:['Do not wash','Ne pas laver','No lavar','Nicht waschen','Non lavare','Yıkamayın','لا يُغسل'],
 b:['Any bleach allowed','Tout agent de blanchiment autorisé','Admite cualquier blanqueador','Bleichen erlaubt','Candeggio consentito','Her tür ağartıcı kullanılabilir','يُسمح باستخدام أي مُبيِّض'],
 bo:['Non-chlorine bleach only','Blanchiment sans chlore uniquement','Solo blanqueador sin cloro','Nur Sauerstoffbleiche','Solo candeggianti senza cloro','Sadece klorsuz ağartıcı kullanın','مُبيِّض خالٍ من الكلور فقط'],
 bn:['Do not bleach','Ne pas blanchir','No blanquear','Nicht bleichen','Non candeggiare','Ağartıcı kullanmayın','لا تستخدم المُبيِّض'],
 t2:['Tumble dry, normal heat','Séchage en tambour, température normale','Secadora a temperatura normal','Trocknen im Trockner, normale Temperatur','Asciugatrice a temperatura normale','Kurutma makinesinde normal ısıda kurutun','تجفيف في المجفف بحرارة عادية'],
 t1:['Tumble dry, low heat','Séchage en tambour, basse température','Secadora a temperatura baja','Trocknen im Trockner, niedrige Temperatur','Asciugatrice a bassa temperatura','Kurutma makinesinde düşük ısıda kurutun','تجفيف في المجفف بحرارة منخفضة'],
 tn:['Do not tumble dry','Ne pas sécher en tambour','No usar secadora','Nicht im Trockner trocknen','Non asciugare in asciugatrice','Kurutma makinesinde kurutmayın','لا يُجفف في المجفف'],
 dl:['Line dry','Séchage sur fil','Secar colgado','Auf der Leine trocknen','Asciugare appeso','Asarak kurutun','يُجفف بالتعليق على حبل'],
 dd:['Drip dry','Séchage sur fil sans essorage','Secar colgado sin escurrir','Tropfnass aufhängen','Asciugare appeso senza strizzare','Sıkmadan asarak kurutun','يُعلّق مبللاً دون عصر'],
 df:['Dry flat','Séchage à plat','Secar en horizontal','Liegend trocknen','Asciugare in piano','Düz zeminde sererek kurutun','يُجفف مفروداً على سطح مستوٍ'],
 ddf:['Drip dry flat','Séchage à plat sans essorage','Secar en horizontal sin escurrir','Tropfnass liegend trocknen','Asciugare in piano senza strizzare','Sıkmadan düz zeminde kurutun','يُجفف مفروداً دون عصر'],
 dls:['Line dry in the shade','Séchage sur fil à l\'ombre','Secar colgado a la sombra','Im Schatten auf der Leine trocknen','Asciugare appeso all\'ombra','Gölgede asarak kurutun','يُجفف بالتعليق في الظل'],
 dds:['Drip dry in the shade','Séchage sur fil sans essorage, à l\'ombre','Secar colgado sin escurrir, a la sombra','Tropfnass im Schatten aufhängen','Asciugare appeso senza strizzare, all\'ombra','Sıkmadan gölgede asarak kurutun','يُعلّق مبللاً دون عصر في الظل'],
 dfs:['Dry flat in the shade','Séchage à plat à l\'ombre','Secar en horizontal a la sombra','Im Schatten liegend trocknen','Asciugare in piano all\'ombra','Gölgede düz zeminde kurutun','يُجفف مفروداً في الظل'],
 ddfs:['Drip dry flat in the shade','Séchage à plat sans essorage, à l\'ombre','Secar en horizontal sin escurrir, a la sombra','Tropfnass im Schatten liegend trocknen','Asciugare in piano senza strizzare, all\'ombra','Sıkmadan gölgede düz zeminde kurutun','يُجفف مفروداً دون عصر في الظل'],
 i3:['Iron at high heat','Repassage à haute température','Planchar a temperatura alta','Bügeln bei hoher Temperatur','Stirare ad alta temperatura','Yüksek ısıda ütüleyin','يُكوى بحرارة عالية'],
 i2:['Iron at medium heat','Repassage à température moyenne','Planchar a temperatura media','Bügeln bei mittlerer Temperatur','Stirare a media temperatura','Orta ısıda ütüleyin','يُكوى بحرارة متوسطة'],
 i1:['Iron at low heat','Repassage à basse température','Planchar a temperatura baja','Bügeln bei niedriger Temperatur','Stirare a bassa temperatura','Düşük ısıda ütüleyin','يُكوى بحرارة منخفضة'],
 i1ns:['Iron at low heat, no steam','Repassage à basse température, sans vapeur','Planchar a temperatura baja, sin vapor','Bügeln bei niedriger Temperatur, ohne Dampf','Stirare a bassa temperatura, senza vapore','Düşük ısıda buharsız ütüleyin','يُكوى بحرارة منخفضة دون بخار'],
 in:['Do not iron','Ne pas repasser','No planchar','Nicht bügeln','Non stirare','Ütülemeyin','لا يُكوى'],
 pP:['Professional dry cleaning (P)','Nettoyage à sec professionnel (P)','Limpieza en seco profesional (P)','Professionelle Trockenreinigung (P)','Lavaggio a secco professionale (P)','Profesyonel kuru temizleme (P)','تنظيف جاف احترافي (P)'],
 pPm:['Professional dry cleaning (P), gentle process','Nettoyage à sec professionnel (P), procédé doux','Limpieza en seco profesional (P), proceso suave','Schonende professionelle Trockenreinigung (P)','Lavaggio a secco professionale (P), ciclo delicato','Hassas profesyonel kuru temizleme (P)','تنظيف جاف احترافي لطيف (P)'],
 pF:['Professional dry cleaning (F)','Nettoyage à sec professionnel (F)','Limpieza en seco profesional (F)','Professionelle Trockenreinigung (F)','Lavaggio a secco professionale (F)','Profesyonel kuru temizleme (F)','تنظيف جاف احترافي (F)'],
 pFm:['Professional dry cleaning (F), gentle process','Nettoyage à sec professionnel (F), procédé doux','Limpieza en seco profesional (F), proceso suave','Schonende professionelle Trockenreinigung (F)','Lavaggio a secco professionale (F), ciclo delicato','Hassas profesyonel kuru temizleme (F)','تنظيف جاف احترافي لطيف (F)'],
 pn:['Do not dry clean','Ne pas nettoyer à sec','No limpiar en seco','Nicht chemisch reinigen','Non lavare a secco','Kuru temizleme yapmayın','لا يُنظف تنظيفاً جافاً'],
 qW:['Professional wet cleaning','Nettoyage à l\'eau professionnel','Limpieza en húmedo profesional','Professionelle Nassreinigung','Lavaggio ad acqua professionale','Profesyonel ıslak temizleme','تنظيف رطب احترافي'],
 qWm:['Professional wet cleaning, gentle process','Nettoyage à l\'eau professionnel, procédé doux','Limpieza en húmedo profesional, proceso suave','Schonende professionelle Nassreinigung','Lavaggio ad acqua professionale, ciclo delicato','Hassas profesyonel ıslak temizleme','تنظيف رطب احترافي لطيف'],
 qWvm:['Professional wet cleaning, very gentle process','Nettoyage à l\'eau professionnel, procédé très doux','Limpieza en húmedo profesional, proceso muy suave','Sehr schonende professionelle Nassreinigung','Lavaggio ad acqua professionale, ciclo molto delicato','Çok hassas profesyonel ıslak temizleme','تنظيف رطب احترافي لطيف جداً'],
 qn:['Do not wet clean','Pas de nettoyage à l\'eau professionnel','No limpiar en húmedo','Keine professionelle Nassreinigung','Non lavare ad acqua (professionale)','Profesyonel ıslak temizleme yapmayın','لا يُنظف تنظيفاً رطباً احترافياً']};
/* extra care words: [id, group it follows (w wash, d dry, i iron), what the designer sees, phrases] */
const LBL_EX=[
 ['inside','w','Wash inside out',['Wash inside out','Laver sur l\'envers','Lavar del revés','Auf links waschen','Lavare al rovescio','Ters çevirerek yıkayın','يُغسل مقلوباً']],
 ['similar','w','Wash with similar colours',['Wash with similar colours','Laver avec des couleurs similaires','Lavar con colores similares','Mit ähnlichen Farben waschen','Lavare con colori simili','Benzer renklerle yıkayın','يُغسل مع ألوان مشابهة']],
 ['sep','w','Wash separately',['Wash separately','Laver séparément','Lavar por separado','Separat waschen','Lavare separatamente','Ayrı yıkayın','يُغسل على حدة']],
 ['zip','w','Close zips before washing',['Close zips before washing','Fermer les fermetures éclair avant le lavage','Cerrar las cremalleras antes de lavar','Reißverschlüsse vor dem Waschen schließen','Chiudere le cerniere prima del lavaggio','Yıkamadan önce fermuarları kapatın','أغلق السحّابات قبل الغسيل']],
 ['mild','w','Use a mild detergent',['Use a mild detergent','Utiliser une lessive douce','Usar un detergente suave','Feinwaschmittel verwenden','Usare un detersivo delicato','Hassas deterjan kullanın','استخدم منظفاً لطيفاً']],
 ['nosoft','w','Do not use fabric softener',['Do not use fabric softener','Ne pas utiliser d\'adoucissant','No usar suavizante','Keinen Weichspüler verwenden','Non usare ammorbidente','Yumuşatıcı kullanmayın','لا تستخدم مُنعّم الأقمشة']],
 ['nowring','d','Do not wring',['Do not wring','Ne pas tordre','No retorcer','Nicht auswringen','Non strizzare','Sıkmayın','لا يُعصر']],
 ['reshape','d','Reshape while damp',['Reshape while damp','Remettre en forme à l\'état humide','Dar forma en húmedo','Feucht in Form ziehen','Rimettere in forma da umido','Nemliyken şekil verin','يُعاد تشكيله وهو رطب']],
 ['irev','i','Iron inside out',['Iron inside out','Repasser sur l\'envers','Planchar del revés','Auf links bügeln','Stirare al rovescio','Tersinden ütüleyin','يُكوى من الجهة الداخلية']],
 ['noides','i','Do not iron on the design',['Do not iron on the design','Ne pas repasser sur le motif','No planchar sobre el motivo','Nicht über das Motiv bügeln','Non stirare sulle decorazioni','Desenin üzerine ütü yapmayın','لا تكوِ فوق التصميم']]];
const LBL_EXI=new Map(LBL_EX.map(e=>[e[0],e]));
/* fibre names (EU Annex I / FTC generic names where they exist) */
const LBL_FIB={cotton:['Cotton','Coton','Algodón','Baumwolle','Cotone','Pamuk','قطن'],ocotton:['Organic cotton','Coton biologique','Algodón orgánico','Bio-Baumwolle','Cotone biologico','Organik pamuk','قطن عضوي'],
 polyester:['Polyester','Polyester','Poliéster','Polyester','Poliestere','Polyester','بوليستر'],rpoly:['Recycled polyester','Polyester recyclé','Poliéster reciclado','Recyceltes Polyester','Poliestere riciclato','Geri dönüştürülmüş polyester','بوليستر مُعاد تدويره'],
 elastane:['Elastane','Élasthanne','Elastano','Elastan','Elastan','Elastan','إيلاستان'],spandex:['Spandex','Élasthanne','Elastano','Elastan','Elastan','Elastan','سباندكس'],
 viscose:['Viscose','Viscose','Viscosa','Viskose','Viscosa','Viskon','فيسكوز'],bamboo:['Viscose (bamboo)','Viscose (bambou)','Viscosa (bambú)','Viskose (Bambus)','Viscosa (bambù)','Viskon (bambu)','فيسكوز (خيزران)'],
 modal:['Modal','Modal','Modal','Modal','Modal','Modal','مودال'],lyocell:['Lyocell','Lyocell','Lyocell','Lyocell','Lyocell','Liyosel','ليوسل'],
 linen:['Linen','Lin','Lino','Leinen','Lino','Keten','كتان'],hemp:['Hemp','Chanvre','Cáñamo','Hanf','Canapa','Kenevir','قنب'],
 wool:['Wool','Laine','Lana','Wolle','Lana','Yün','صوف'],silk:['Silk','Soie','Seda','Seide','Seta','İpek','حرير'],cashmere:['Cashmere','Cachemire','Cachemira','Kaschmir','Cashmere','Kaşmir','كشمير'],
 polyamide:['Polyamide','Polyamide','Poliamida','Polyamid','Poliammide','Poliamid','بولي أميد'],nylon:['Nylon','Nylon','Nailon','Nylon','Nylon','Naylon','نايلون'],
 acrylic:['Acrylic','Acrylique','Acrílico','Polyacryl','Acrilico','Akrilik','أكريليك'],other:['Other fibres','Autres fibres','Otras fibras','Sonstige Fasern','Altre fibre','Diğer lifler','ألياف أخرى']};
/* countries for "Made in": [name in the list, phrases en fr es de it tr ar] */
const LBL_CO={tn:['Tunisia',['Made in Tunisia','Fabriqué en Tunisie','Hecho en Túnez','Hergestellt in Tunesien','Prodotto in Tunisia','Tunus\'ta üretilmiştir','صُنع في تونس']],
 ma:['Morocco',['Made in Morocco','Fabriqué au Maroc','Hecho en Marruecos','Hergestellt in Marokko','Prodotto in Marocco','Fas\'ta üretilmiştir','صُنع في المغرب']],
 dz:['Algeria',['Made in Algeria','Fabriqué en Algérie','Hecho en Argelia','Hergestellt in Algerien','Prodotto in Algeria','Cezayir\'de üretilmiştir','صُنع في الجزائر']],
 eg:['Egypt',['Made in Egypt','Fabriqué en Égypte','Hecho en Egipto','Hergestellt in Ägypten','Prodotto in Egitto','Mısır\'da üretilmiştir','صُنع في مصر']],
 ly:['Libya',['Made in Libya','Fabriqué en Libye','Hecho en Libia','Hergestellt in Libyen','Prodotto in Libia','Libya\'da üretilmiştir','صُنع في ليبيا']],
 sa:['Saudi Arabia',['Made in Saudi Arabia','Fabriqué en Arabie saoudite','Hecho en Arabia Saudí','Hergestellt in Saudi-Arabien','Prodotto in Arabia Saudita','Suudi Arabistan\'da üretilmiştir','صُنع في المملكة العربية السعودية']],
 ae:['United Arab Emirates',['Made in the UAE','Fabriqué aux Émirats arabes unis','Hecho en los Emiratos Árabes Unidos','Hergestellt in den Vereinigten Arabischen Emiraten','Prodotto negli Emirati Arabi Uniti','BAE\'de üretilmiştir','صُنع في الإمارات العربية المتحدة']],
 qa:['Qatar',['Made in Qatar','Fabriqué au Qatar','Hecho en Catar','Hergestellt in Katar','Prodotto in Qatar','Katar\'da üretilmiştir','صُنع في قطر']],
 kw:['Kuwait',['Made in Kuwait','Fabriqué au Koweït','Hecho en Kuwait','Hergestellt in Kuwait','Prodotto in Kuwait','Kuveyt\'te üretilmiştir','صُنع في الكويت']],
 bh:['Bahrain',['Made in Bahrain','Fabriqué à Bahreïn','Hecho en Baréin','Hergestellt in Bahrain','Prodotto in Bahrein','Bahreyn\'de üretilmiştir','صُنع في البحرين']],
 om:['Oman',['Made in Oman','Fabriqué à Oman','Hecho en Omán','Hergestellt in Oman','Prodotto in Oman','Umman\'da üretilmiştir','صُنع في عُمان']],
 jo:['Jordan',['Made in Jordan','Fabriqué en Jordanie','Hecho en Jordania','Hergestellt in Jordanien','Prodotto in Giordania','Ürdün\'de üretilmiştir','صُنع في الأردن']],
 lb:['Lebanon',['Made in Lebanon','Fabriqué au Liban','Hecho en el Líbano','Hergestellt im Libanon','Prodotto in Libano','Lübnan\'da üretilmiştir','صُنع في لبنان']],
 tr:['Türkiye',['Made in Türkiye','Fabriqué en Turquie','Hecho en Turquía','Hergestellt in der Türkei','Prodotto in Turchia','Türkiye\'de üretilmiştir','صُنع في تركيا']],
 fr:['France',['Made in France','Fabriqué en France','Hecho en Francia','Hergestellt in Frankreich','Prodotto in Francia','Fransa\'da üretilmiştir','صُنع في فرنسا']],
 it:['Italy',['Made in Italy','Fabriqué en Italie','Hecho en Italia','Hergestellt in Italien','Prodotto in Italia','İtalya\'da üretilmiştir','صُنع في إيطاليا']],
 es:['Spain',['Made in Spain','Fabriqué en Espagne','Hecho en España','Hergestellt in Spanien','Prodotto in Spagna','İspanya\'da üretilmiştir','صُنع في إسبانيا']],
 pt:['Portugal',['Made in Portugal','Fabriqué au Portugal','Hecho en Portugal','Hergestellt in Portugal','Prodotto in Portogallo','Portekiz\'de üretilmiştir','صُنع في البرتغال']],
 de:['Germany',['Made in Germany','Fabriqué en Allemagne','Hecho en Alemania','Hergestellt in Deutschland','Prodotto in Germania','Almanya\'da üretilmiştir','صُنع في ألمانيا']],
 gb:['United Kingdom',['Made in the UK','Fabriqué au Royaume-Uni','Hecho en el Reino Unido','Hergestellt im Vereinigten Königreich','Prodotto nel Regno Unito','Birleşik Krallık\'ta üretilmiştir','صُنع في المملكة المتحدة']],
 us:['United States',['Made in USA','Fabriqué aux États-Unis','Hecho en EE.'+LBL_NB+'UU.','Hergestellt in den USA','Prodotto negli Stati Uniti','ABD\'de üretilmiştir','صُنع في الولايات المتحدة']],
 cn:['China',['Made in China','Fabriqué en Chine','Hecho en China','Hergestellt in China','Prodotto in Cina','Çin\'de üretilmiştir','صُنع في الصين']],
 bd:['Bangladesh',['Made in Bangladesh','Fabriqué au Bangladesh','Hecho en Bangladés','Hergestellt in Bangladesch','Prodotto in Bangladesh','Bangladeş\'te üretilmiştir','صُنع في بنغلاديش']],
 in:['India',['Made in India','Fabriqué en Inde','Hecho en la India','Hergestellt in Indien','Prodotto in India','Hindistan\'da üretilmiştir','صُنع في الهند']],
 pk:['Pakistan',['Made in Pakistan','Fabriqué au Pakistan','Hecho en Pakistán','Hergestellt in Pakistan','Prodotto in Pakistan','Pakistan\'da üretilmiştir','صُنع في باكستان']],
 vn:['Vietnam',['Made in Vietnam','Fabriqué au Viêt Nam','Hecho en Vietnam','Hergestellt in Vietnam','Prodotto in Vietnam','Vietnam\'da üretilmiştir','صُنع في فيتنام']]};
/* a country that is not in the list: the same name in every language, after a neutral "country of making" */
const LBL_COX=c=>['Made in '+c,'Pays de fabrication'+LBL_NB+': '+c,'País de fabricación: '+c,'Herstellungsland: '+c,'Paese di produzione: '+c,'Üretim yeri: '+c,'بلد الصنع: '+c];
/* small words on the hang tag and the number line */
const LBL_WD={size:['Size','Taille','Talla','Größe','Taglia','Beden','المقاس'],price:['Price','Prix','Precio','Preis','Prezzo','Fiyat','السعر'],
 fab:['Fabric','Matière','Tejido','Material','Tessuto','Kumaş','القماش'],care:['Care','Entretien','Cuidados','Pflege','Manutenzione','Bakım','العناية'],
 col:['Colour','Couleur','Color','Farbe','Colore','Renk','اللون'],ref:['Ref.','Réf.','Ref.','Art.-Nr.','Rif.','Ref.','المرجع'],batch:['Batch','Lot','Lote','Charge','Lotto','Parti','الدفعة']};
const LBL_CUR=['','TND','MAD','DZD','EGP','LYD','SAR','AED','QAR','KWD','BHD','OMR','JOD','TRY','EUR','USD','GBP'];
const LBL_CURS={EUR:'€',USD:'$',GBP:'£'};
/* sizes (width x height, mm), folds and materials of each kind of label */
const LBL_PRE={brand:[[40,15],[50,20],[60,20],[60,25],[70,25]],care:[[30,50],[30,70],[33,66],[35,80],[40,90]],size:[[12,12],[15,15],[20,15]],tag:[[50,80],[50,90],[55,85],[60,100]],neck:[[50,30],[60,40],[70,45],[80,50]]};
const LBL_FOLDS={brand:['end','none','loop'],care:['loop','none'],size:['loop','none'],tag:['none'],neck:['none']};
const LBL_FOLDN={none:'Straight cut (no fold)',end:'End fold (both ends folded under)',loop:'Loop fold (folded in half)'};
const LBL_FOLDT={brand:{none:'Straight cut: sewn down on all four sides.',end:'End fold: both short ends are folded under (6 mm each) and sewn down at the neck.',loop:'Loop fold: folded in half, the two ends sewn into the neck seam. The back half stays empty.'},
 care:{none:'Straight cut: one layer, the top end goes into the seam.',loop:'Loop fold: folded in half and both ends sewn into the seam, so the text fits on both sides. The back half is printed upside down, so it reads the right way after folding.'},
 size:{none:'Straight cut: one layer, the top end goes into the seam.',loop:'Loop fold: folded in half, the two ends sewn into the neck seam. The size shows on both sides.'},tag:{none:''},neck:{none:''}};
const LBL_MATS={brand:['woven','satin','cotton'],care:['satin','woven','cotton'],size:['woven','satin','cotton'],tag:['card'],neck:['print']};
const LBL_MATN={woven:'Woven',satin:'Printed satin',cotton:'Cotton tape',card:'Card',print:'Printed on the clothes'};
const LBL_MATT={woven:'Woven: made by a label maker on a jacquard loom, from coloured threads. The longest lasting and best looking. Letters at least about 2 mm tall, lines at least 0.3 mm, a few colours.',
 satin:'Printed satin or nylon ribbon: printed with a small label printer (thermal transfer, with a wash-proof resin ribbon). Fine text works (5 pt and up), usually one ink colour.',
 cotton:'Cotton tape: soft and natural; printed text looks a little softer. Good for organic or handmade clothes.',
 card:'Card: thick paper (about 300–400 g/m²) from a print shop or a good office printer, cut, then punched with a hole for the string or tag pin.',
 print:'Printed inside the clothes: a heat transfer put on with a heat press, or a screen print. One ink colour; nothing to scratch the neck.'};
const LBL_SHOW={brand:['brand','size'],care:['brand','size','comp','sym','words','origin','maker','ref','free'],size:[],tag:['brand','story','prod','size','col','fab','sym','price','code','ref'],neck:['brand','size','comp','origin','sym']};
const LBL_SHOWN={brand:'Brand name or logo',size:'Size',comp:'Fibres in %',sym:'Care symbols',words:'Care words',origin:'Made in…',maker:'Maker or importer',ref:'Style and batch numbers',free:'My own lines',col:'Colour',story:'Short story line',prod:'Product name',fab:'Fabric',price:'Price',code:'Barcode or QR code'};
const LBL_FONTS=['Inter','Cairo','IBM Plex Sans Arabic','Readex Pro','Tajawal','Almarai','Rubik'];
const LBL_PTS=[0,4.5,5,5.5,6,6.5,7,8,9,10];
/* LBL care symbols: drawn by this code as vector shapes in a 24 x 24 box (the shape sits in y 1.5-17.5, bars under it at y 20.2 and 23; the crossed steam lines of "no steam" sit there too).
   Each symbol is {s:[stroke paths], f:[filled paths]}. Paths use only absolute M L Q C Z with "x,y" pairs, so they can be moved and scaled by lblPT(). */
const LBL_GL={/* digits and letters, 4 wide (W 5.4) and 7 tall */
 0:'M2,0 C3.1,0 4,1.4 4,3.5 C4,5.6 3.1,7 2,7 C0.9,7 0,5.6 0,3.5 C0,1.4 0.9,0 2,0 Z',
 3:'M0.2,0.9 C0.6,0.3 1.2,0 2,0 C3.2,0 3.9,0.8 3.9,1.8 C3.9,2.8 3.1,3.4 1.8,3.4 C3.2,3.4 4,4.2 4,5.2 C4,6.3 3.1,7 1.9,7 C1.1,7 0.4,6.7 0,6.1',
 4:'M3,7 L3,0 L0,4.8 L4,4.8',
 5:'M3.8,0 L0.6,0 L0.3,3.3 C0.8,2.9 1.4,2.7 2,2.7 C3.2,2.7 4,3.6 4,4.8 C4,6.1 3.1,7 1.9,7 C1.1,7 0.4,6.7 0,6.1',
 6:'M3.6,0.6 C3.2,0.2 2.7,0 2.1,0 C0.8,0 0,1.6 0,3.8 C0,5.9 0.8,7 2,7 C3.2,7 4,6.1 4,4.9 C4,3.7 3.2,2.9 2.1,2.9 C1.1,2.9 0.3,3.5 0,4.3',
 7:'M0,0 L4,0 L1.4,7',
 9:'M0.4,6.4 C0.8,6.8 1.3,7 1.9,7 C3.2,7 4,5.4 4,3.2 C4,1.1 3.2,0 2,0 C0.8,0 0,0.9 0,2.1 C0,3.3 0.8,4.1 1.9,4.1 C2.9,4.1 3.7,3.5 4,2.7',
 P:'M0.3,7 L0.3,0 L2.2,0 C3.3,0 4,0.8 4,1.9 C4,3 3.3,3.8 2.2,3.8 L0.3,3.8',
 F:'M3.8,0 L0.3,0 L0.3,7 M0.3,3.4 L3.2,3.4',
 W:'M0,0 L1.3,7 L2.7,1.8 L4.1,7 L5.4,0'};
const LBL_GW={W:5.4};
/* move and scale a path: (x,y) -> (x*k+dx, y*k+dy) */
function lblPT(d,k,dx,dy){return d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g,(m,x,y)=>(+(+x*k+dx).toFixed(3))+','+(+(+y*k+dy).toFixed(3)))}
/* a word of digits or a letter, centred at (cx, top..top+7*k) */
function lblWord(t,cx,top,k=1){const ws=[...t].map(c=>(LBL_GW[c]||4)*k),gap=1.2*k,tw=ws.reduce((a,b)=>a+b,0)+gap*(ws.length-1);let x=cx-tw/2;const o=[];
 [...t].forEach((c,i)=>{o.push(lblPT(LBL_GL[c],k,x,top));x+=ws[i]+gap});return o}
const lblDot=(x,y,r=1.15)=>`M${x-r},${y} A${r},${r} 0 1,0 ${x+r},${y} A${r},${r} 0 1,0 ${x-r},${y} Z`;
const LBL_TUB='M2,2.5 L4.6,17.5 L19.4,17.5 L22,2.5',LBL_WAVE='M2.416,4.9 Q3.614,3.20 4.812,4.9 Q6.010,6.60 7.208,4.9 Q8.406,3.20 9.604,4.9 Q10.802,6.60 12.000,4.9 Q13.198,3.20 14.396,4.9 Q15.594,6.60 16.792,4.9 Q17.990,3.20 19.188,4.9 Q20.386,6.60 21.584,4.9',LBL_WAVEL='M2.416,4.9 Q3.614,3.20 4.812,4.9 Q6.010,6.60 7.208,4.9',LBL_WAVER='M19.188,4.9 Q20.386,6.60 21.584,4.9';
const LBL_X=['M3,1.8 L21,17.2','M21,1.8 L3,17.2'],LBL_XT=['M4.6,5 L19.4,19.6','M19.4,5 L4.6,19.6'],LBL_SQ='M4,1.5 L20,1.5 L20,17.5 L4,17.5 Z',LBL_TRI='M12,1.8 L22.2,17.5 L1.8,17.5 Z';
const LBL_CIR='M4,9.5 A8,8 0 1,0 20,9.5 A8,8 0 1,0 4,9.5 Z',LBL_TC='M5.7,9.5 A6.3,6.3 0 1,0 18.3,9.5 A6.3,6.3 0 1,0 5.7,9.5 Z';
const LBL_IRON='M2.5,16.5 L21.5,16.5 L21.5,10.3 Q21.5,7.5 18.7,7.5 L9.5,7.5 Q4.2,7.5 2.5,16.5 Z',LBL_HAND='M20,7.5 L20,3.6 L9.4,3.6 Q7.6,3.6 7.6,5.4 L7.6,7.5';
/* the washing hand: comes in from the top right, fingers together pointing down into the water, thumb apart */
const LBL_HANDW='M13.4,1.3 L9,8.9 Q7.9,11.1 9.6,11.9 Q11.1,12.5 12.2,10.8 L13.5,8.5 L15.3,10.2 Q16.5,11.1 17.4,10.1 Q18.2,9.1 17.2,8 L15.7,6.3 L18.3,2';
const lblBars=(n,x0=4.5,x1=19.5)=>[n>0?`M${x0},20.2 L${x1},20.2`:'',n>1?`M${x0},23 L${x1},23`:''].filter(Boolean);
function lblSymDef(id){
 const w=/^w(\d+)(m|vm)?$/.exec(id);
 if(w)return{s:[LBL_TUB,LBL_WAVE,...lblBars(w[2]==='vm'?2:w[2]?1:0)],t:lblWord(w[1],12,8.8,.96),f:[]};
 switch(id){
  case'wh':case'whm':return{s:[LBL_TUB,LBL_WAVEL,LBL_WAVER,LBL_HANDW,...lblBars(id==='whm'?1:0)],f:[]};
  case'wn':return{s:[LBL_TUB,LBL_WAVE,...LBL_X],f:[]};
  case'b':return{s:[LBL_TRI],f:[]};
  case'bo':return{s:[LBL_TRI,'M8.2,15.7 L13.1,8.2','M12.3,15.7 L15.6,10.6'],f:[]};
  case'bn':return{s:[LBL_TRI,...LBL_XT],f:[]};
  case't2':return{s:[LBL_SQ,LBL_TC],f:[lblDot(9.7,9.5),lblDot(14.3,9.5)]};
  case't1':return{s:[LBL_SQ,LBL_TC],f:[lblDot(12,9.5)]};
  case'tn':return{s:[LBL_SQ,LBL_TC,...LBL_X],f:[]};
  case'i3':return{s:[LBL_IRON,LBL_HAND],f:[lblDot(9.6,12.3),lblDot(13.6,12.3),lblDot(17.6,12.3)]};
  case'i2':return{s:[LBL_IRON,LBL_HAND],f:[lblDot(11.6,12.3),lblDot(15.6,12.3)]};
  case'i1':return{s:[LBL_IRON,LBL_HAND],f:[lblDot(13.6,12.3)]};
  case'i1ns':return{s:[LBL_IRON,LBL_HAND,'M6.6,18.4 L17.4,23.6','M17.4,18.4 L6.6,23.6'],t:['M9.9,18.6 L9,23','M14.1,18.6 L15,23'],f:[lblDot(13.6,12.3)]};
  case'in':return{s:[LBL_IRON,LBL_HAND,...LBL_X],f:[]};
  case'pP':case'pF':case'qW':return{s:[LBL_CIR],t:lblWord(id[1],12,6,1),f:[]};
  case'pPm':case'pFm':case'qWm':return{s:[LBL_CIR,...lblBars(1,5,19)],t:lblWord(id[1],12,6,1),f:[]};
  case'qWvm':return{s:[LBL_CIR,...lblBars(2,5,19)],t:lblWord('W',12,6,1),f:[]};
  case'pn':return{s:[LBL_CIR,...LBL_X],f:[]};
  case'qn':return{s:[LBL_CIR,...LBL_X],t:lblWord('W',12,6,1),f:[]};
 }
 const d=/^d(l|d|f|df)(s?)$/.exec(id);/* l line dry, d drip line dry, f flat, df drip flat; s = in the shade. ISO 3758: one line = after spinning, two lines = dripping wet; one oblique line in the top-left corner = in the shade */
 if(d){const s=[LBL_SQ],k=d[1];if(k==='df')s.push('M8,7.9 L16.5,7.9','M8,11.3 L16.5,11.3');else if(k==='f')s.push('M8,9.6 L16.5,9.6');
  else if(k==='d')s.push('M10.2,5.2 L10.2,14','M13.8,5.2 L13.8,14');else s.push('M12,5.2 L12,14');
  if(d[2])s.push('M4,7.2 L9.7,1.5');return{s,f:[]}}
 return null}
const LBL_SC=new Map();
function lblSym(id){if(!LBL_SC.has(id))LBL_SC.set(id,lblSymDef(id));return LBL_SC.get(id)}
const LBL_SW=1.5,LBL_SWT=1.2;/* line widths in box units: at a 5 mm symbol 1.5 is 0.31 mm, the thinnest line a woven label holds; digits and letters a little thinner */
/* draw on a canvas: top-left (x,y) in px, size px for the 24-unit box */
function lblSymPaint(x,id,px,py,size,col){const d=lblSym(id);if(!d)return;const k=size/24;x.save();x.translate(px,py);x.scale(k,k);x.strokeStyle=x.fillStyle=col;
 x.lineWidth=LBL_SW;x.lineCap='round';x.lineJoin='round';for(const p of d.s)x.stroke(new Path2D(p));x.lineWidth=LBL_SWT;for(const p of d.t||[])x.stroke(new Path2D(p));for(const p of d.f)x.fill(new Path2D(p));x.restore()}
/* the same as SVG elements (for the picker buttons and saved SVG files) */
function lblSymSVG(id,col,px=0,py=0,size=24){const NS='http://www.w3.org/2000/svg',g=document.createElementNS(NS,'g'),d=lblSym(id);if(!d)return g;
 g.setAttribute('transform',`translate(${+px.toFixed(3)} ${+py.toFixed(3)}) scale(${+(size/24).toFixed(5)})`);
 const a=document.createElementNS(NS,'path');a.setAttribute('d',d.s.join(' '));a.setAttribute('fill','none');a.setAttribute('stroke',col);a.setAttribute('stroke-width',LBL_SW);
 a.setAttribute('stroke-linecap','round');a.setAttribute('stroke-linejoin','round');g.append(a);
 if(d.t&&d.t.length){const b=a.cloneNode();b.setAttribute('d',d.t.join(' '));b.setAttribute('stroke-width',LBL_SWT);g.append(b)}
 if(d.f.length){const b=document.createElementNS(NS,'path');b.setAttribute('d',d.f.join(' '));b.setAttribute('fill',col);g.append(b)}return g}
function lblSymIcon(id){const NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24.8');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
 s.append(lblSymSVG(id,'currentColor'));return s}
/* ---- LBL state: defaults, checking (projects, History, undo), and the values worked out from the design ---- */
function lblTDef(t){const s=a=>Object.fromEntries(LBL_SHOW[t].map(k=>[k,!a.includes(k)]));
 return{brand:{w:50,h:20,fold:'end',mar:5,mat:'woven',bg:'#151515',fg:'#ffffff',show:s(['size']),pt:0,sym:5},
  care:{w:35,h:80,fold:'loop',mar:8,mat:'satin',bg:'#ffffff',fg:'#111111',show:s([]),pt:0,sym:5},
  size:{w:15,h:15,fold:'loop',mar:4,mat:'woven',bg:'#151515',fg:'#ffffff',show:{},pt:0,sym:5},
  tag:{w:50,h:90,fold:'none',mar:0,mat:'card',bg:'#ffffff',fg:'#111111',show:s([]),pt:0,sym:4},
  neck:{w:60,h:40,fold:'none',mar:0,mat:'print',bg:'none',fg:'auto',show:s([]),pt:0,sym:4}}[t]}
function lblDef(){return{v:1,brand:'',bMode:'auto',bFont:'Inter',bBold:true,logo:'',logoInk:true,font:'Inter',comp:null,care:null,ex:null,langs:['ar','en','fr'],codes:true,
 origin:'',originX:'',maker:'',rn:'',style:'',batch:'',free:['','',''],size:'',fabName:'',prod:'',colName:'',price:'',cur:'',story:'',code:{k:'none',v:''},
 use:{brand:true,care:true,size:true,tag:true,neck:false},T:Object.fromEntries(LBL_T.map(t=>[t,lblTDef(t)])),neckGap:1.5,
 sheet:{paper:'a4',cut:'lines',fold:true,bleed:0,dpi:600,n:{}},tech:true}}
const LBL_D0=lblDef();
const lblSt=()=>S.lbl||LBL_D0;
function lblEnsure(){if(!S.lbl)S.lbl=lblDef();return S.lbl}
/* text a person typed: no control characters, no hidden direction overrides, cut to length */
function lblStr(v,max,nl){if(typeof v!=='string')return'';let s=v.replace(nl?/[\u0000-\u0009\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g:/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g,nl?'':' ');
 if(nl)s=s.split('\n').slice(0,4).join('\n');return s.slice(0,max)}
const lblNum=(v,a,b,d)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,a,b):d;
const lblHex=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d;
const lblOne=(v,a,d)=>a.includes(v)?v:d;
const lblObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
/* the logo is one of the project's pictures (S.lbl.logo is its id in `assets`): it is saved once with the project and once in History, not in every undo step */
const LBL_LOGO=/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]/,LBL_LOGOMAX=6e5;
const lblLogoOk=id=>typeof id==='string'&&/^[\w.:-]{1,64}$/.test(id)&&Object.prototype.hasOwnProperty.call(assets,id)&&typeof assets[id]==='string'&&assets[id].length<=LBL_LOGOMAX&&LBL_LOGO.test(assets[id].slice(0,48));
function lblClean(o){if(!lblObj(o))return null;const d=lblDef(),r=d;
 r.brand=lblStr(o.brand,40);r.bMode=lblOne(o.bMode,['auto','name','logo','both'],'auto');r.bFont=FONT_NAMES.includes(o.bFont)?o.bFont:'Inter';r.bBold=o.bBold!==false;
 r.logo=lblLogoOk(o.logo)?o.logo:'';r.logoInk=o.logoInk!==false;r.font=LBL_FONTS.includes(o.font)?o.font:'Inter';
 if(Array.isArray(o.comp)){const c=[];for(const x of o.comp.slice(0,8))if(Array.isArray(x)&&Object.prototype.hasOwnProperty.call(LBL_FIB,x[0]))c.push([x[0],Math.round(lblNum(x[1],0,100,0))]);r.comp=c.length?c:null}
 if(lblObj(o.care)){const c={};let ok=true;for(const[g]of LBL_SG){const v=o.care[g];if(LBL_SYMS[g].includes(v))c[g]=v;else if(v===''&&LBL_OPT.has(g))c[g]='';else ok=false}r.care=ok?c:null}
 if(Array.isArray(o.ex))r.ex=[...new Set(o.ex.filter(e=>LBL_EXI.has(e)))];
 if(Array.isArray(o.langs)){const l=LBL_LK.filter(k=>o.langs.includes(k));if(l.length)r.langs=l}
 r.codes=o.codes!==false;r.origin=lblOne(o.origin,['','x',...Object.keys(LBL_CO)],'');r.originX=lblStr(o.originX,40);
 r.maker=lblStr(o.maker,160,true);r.rn=lblStr(o.rn,20);r.style=lblStr(o.style,24);r.batch=lblStr(o.batch,24);
 r.free=[0,1,2].map(i=>Array.isArray(o.free)?lblStr(o.free[i],60):'');r.size=lblStr(o.size,12);r.fabName=lblStr(o.fabName,40);
 r.prod=lblStr(o.prod,50);r.colName=lblStr(o.colName,30);r.price=lblStr(o.price,12);r.cur=lblOne(o.cur,LBL_CUR,'');r.story=lblStr(o.story,120);
 if(lblObj(o.code))r.code={k:lblOne(o.code.k,['none','qr','ean'],'none'),v:lblStr(o.code.v,300)};
 if(lblObj(o.use))for(const t of LBL_T)r.use[t]=typeof o.use[t]==='boolean'?o.use[t]:d.use[t];
 if(lblObj(o.T))for(const t of LBL_T){const a=o.T[t],b=r.T[t];if(!lblObj(a))continue;
  b.w=Math.round(lblNum(a.w,8,150,b.w)*10)/10;b.h=Math.round(lblNum(a.h,8,220,b.h)*10)/10;b.fold=lblOne(a.fold,LBL_FOLDS[t],b.fold);b.mar=lblNum(a.mar,0,20,b.mar);
  b.mat=lblOne(a.mat,LBL_MATS[t],b.mat);b.bg=t==='neck'?'none':lblHex(a.bg,b.bg);b.fg=t==='neck'&&a.fg==='auto'?'auto':lblHex(a.fg,b.fg);
  if(lblObj(a.show))for(const k of LBL_SHOW[t])b.show[k]=typeof a.show[k]==='boolean'?a.show[k]:b.show[k];
  b.pt=lblOne(a.pt,LBL_PTS,0);b.sym=lblNum(a.sym,3.5,9,b.sym)}
 r.neckGap=lblNum(o.neckGap,1,3,1.5);
 if(lblObj(o.sheet)){const s=o.sheet,q=r.sheet;q.paper=lblOne(s.paper,['a4','a3'],'a4');q.cut=lblOne(s.cut,['lines','marks','none'],'lines');q.fold=s.fold!==false;
  q.bleed=lblOne(s.bleed,[0,2,3],0);q.dpi=lblOne(s.dpi,[300,600],600);
  if(lblObj(s.n)){let i=0;for(const k of Object.keys(s.n)){if(i>=24)break;const z=lblStr(k,12).trim();if(!z||z==='__proto__'||z==='constructor'||z==='prototype')continue;
   q.n[z]=Math.round(lblNum(s.n[k],0,5000,0));i++}}}
 r.tech=o.tech!==false;return r}
/* called once from restore(): S.lbl comes from the loaded state (checked), or stays empty for old projects */
function lblRestore(o){try{S.lbl=lblClean(o&&o.lbl)}catch(e){console.error(e);S.lbl=null}
 /* the mark on the printed neck label's layer: only on one picture layer on the back */
 try{let n=0;for(const L of S.layers)if(L&&'lblNeck' in L){if(L.lblNeck&&L.kind==='image'&&L.side==='back'&&!n++)L.lblNeck=1;else delete L.lblNeck}}catch(e){console.error(e)}
 try{if(lblOn())lblSync()}catch(e){console.error(e)}}
if(!('lbl' in S))S.lbl=null;

/* ---- values worked out from the design ---- */
const LBL_FW=[['ocotton',/organic\s+cotton/],['rpoly',/recycled\s+poly/],['bamboo',/bamboo/],['modal',/modal/],['lyocell',/lyocell|tencel/],['viscose',/viscose|rayon/],
 ['elastane',/elastane|spandex|lycra/],['polyester',/polyester|\bpoly\b/],['polyamide',/polyamide/],['nylon',/nylon/],['cotton',/cotton/],['linen',/linen|flax/],['hemp',/hemp/],
 ['wool',/wool|merino/],['silk',/silk/],['cashmere',/cashmere/],['acrylic',/acrylic/]];
function lblFibOf(t){t=String(t).toLowerCase();let best=null,at=1e9;for(const[id,rx]of LBL_FW){const m=rx.exec(t);if(m&&m.index<at){at=m.index;best=id}}return best||'other'}
function lblCompFab(){const f=fabOf(S.fabric)||fabOf('cotton'),c=String(f.comp),o=[];
 for(const m of c.matchAll(/(\d+(?:\.\d+)?)\s*%\s*([^,;]*)/g)){const id=lblFibOf(m[2]),p=Math.round(+m[1]);const e=o.find(x=>x[0]===id);if(e)e[1]+=p;else o.push([id,p])}
 if(!o.length)o.push([lblFibOf(c),100]);return o}
const lblComp=()=>lblSt().comp||lblCompFab();
const lblCompSum=c=>c.reduce((a,x)=>a+x[1],0);
function lblSize(){const s=lblSt().size.trim();return s||(S.spec&&typeof S.spec.size==='string'?S.spec.size:'M')}
function lblFabName(){const s=lblSt().fabName.trim();if(s)return s;const f=fabOf(S.fabric);return f?f.name:''}
function lblGsm(){const f=fabOf(S.fabric);return f?String(f.gsm):''}
/* the colour name: the code or name typed for the clothes colour, or the name of the nearest ready-made colour when it is close */
function lblColAuto(){const k=String(S.colorCode||'').trim().slice(0,30);if(k)return k;const c=String(S.color);if(!/^#[0-9a-f]{6}$/i.test(c))return'';const n=parseInt(c.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;let best='',bd=30*30;
 try{for(const[h,nm]of SW){const m=parseInt(h.slice(1),16),d=(r-(m>>16&255))**2+(g-(m>>8&255))**2+(b-(m&255))**2;if(d<bd){bd=d;best=nm}}}catch(e){}return best}
function lblColName(){return lblSt().colName.trim()||lblColAuto()}
function lblProdAuto(){try{return String(kindLabel(S.type)||'').slice(0,50)}catch(e){return''}}
function lblProd(){return lblSt().prod.trim()||lblProdAuto()}
/* the ink of the printed neck label: what the person chose, or white on dark clothes and near-black on light ones */
function lblInk(t){const T=lblSt().T[t];if(T.fg!=='auto')return T.fg;const c=/^#[0-9a-f]{6}$/i.test(S.color)?S.color:'#ffffff',n=parseInt(c.slice(1),16),
 L=(.2126*((n>>16)&255)+.7152*((n>>8)&255)+.0722*(n&255))/255;return L<.5?'#ffffff':'#1a1a1a'}
/* care worked out from the fabric and every print method in the design (the most careful choice wins) */
const LBL_RK={b:['b','bo','bn'],t:['t2','t1','tn'],i:['i3','i2','i1','i1ns','in'],p:['pP','pPm','pF','pFm','pn'],q:['','qW','qWm','qWvm','qn'],d:['','dl','dls','dd','dds','df','dfs','ddf','ddfs']};
const LBL_PMC={dtg:{T:30,inside:1,i:'i2',noides:1,p:'pn',t:'t1',w:'DTG ink: 30 °C, inside out, no iron on the print, no dry cleaning'},
 scr:{T:40,inside:1,i:'i2',noides:1,p:'pn',w:'Screen print ink: 40 °C, inside out, no iron on the print, no dry cleaning'},
 dtf:{T:30,inside:1,i:'i1',noides:1,p:'pn',t:'t1',w:'Transfer film: 30 °C, inside out, low heat, no iron on the print'},
 sub:{T:40,i:'i1',t:'t1',w:'Sublimation ink moves with high heat: iron low, tumble dry low'},
 aop:{T:40,i:'i1',t:'t1',w:'All-over print (sublimation): iron low, tumble dry low'},
 emb:{T:40,b:'bo',irev:1,w:'Embroidery: 40 °C, no chlorine bleach, iron on the reverse'},
 htv:{T:40,inside:1,b:'bn',nosoft:1,i:'i1',noides:1,p:'pn',t:'t1',w:'Vinyl: inside out, no bleach or softener, low heat, no dry cleaning'},
 pnc:{T:40,inside:1,b:'bn',nosoft:1,i:'i1',noides:1,p:'pn',t:'t1',w:'Print and cut transfer: inside out, no bleach or softener, low heat'},
 htp:{T:30,inside:1,i:'i1',noides:1,p:'pn',t:'t1',w:'Transfer paper: 30 °C, inside out, low heat'},
 fol:{T:30,bars:1,inside:1,b:'bn',t:'tn',d:'dl',i:'i1',noides:1,p:'pn',w:'Foil: 30 °C gentle, inside out, no tumble drying, never iron on the foil'},
 gem:{T:30,bars:1,inside:1,b:'bn',t:'tn',d:'dl',i:'i1',noides:1,p:'pn',w:'Rhinestones: 30 °C gentle, inside out, no tumble drying, hang to dry'},
 pat:{T:40,i:'i2',irev:1,p:'pn',w:'Patch: iron on the reverse, no dry cleaning'},
 lsr:null};
function lblAuto(){const f=fabOf(S.fabric)||fabOf('cotton'),fa=fab2Facts(f.id)||[0,0,''],wd=String(fa[2]).toLowerCase(),fi=fab2Fibre(f),cp=String(f.comp).toLowerCase(),why=[],ex=new Set();
 let T=40,bars=0;const c={b:'bo',t:'t1',d:'',i:'i2',p:'pP',q:''},more=(g,v)=>{const r=LBL_RK[g];if(r.indexOf(v)>r.indexOf(c[g]))c[g]=v};
 /* the iron heat the fibre can take first; what the fabric's care note and the prints ask for can only make it more careful */
 if(fi==='cotton')c.i=/linen|hemp/.test(cp)||/^100%/.test(cp)&&!/elastane|poly/.test(cp)?'i3':'i2';else if(fi==='poly'||fi==='nylon'||fi==='tri')c.i='i1';else c.i='i2';
 if(/cold|cool|max 30/.test(wd))T=30;if(/gentle/.test(wd))bars=1;
 if(/dry flat/.test(wd)){c.d='df';c.t='tn'}if(/line dry|air dry/.test(wd)){c.d='dl';c.t='tn'}if(/no high heat|iron low/.test(wd))more('i','i1');
 if(/inside out/.test(wd))ex.add('inside');if(/no fabric softener/.test(wd))ex.add('nosoft');
 if(fi==='rayon'){bars=Math.max(bars,1);more('t','t1')}if(fi==='poly'||fi==='nylon')more('t','t1');
 if(/elastane|spandex/.test(cp)){more('b','bn');more('i','i1')}
 if(/wool|silk/.test(cp)){bars=2;T=Math.min(T,30);more('t','tn');more('b','bn');more('i','i1');if(!c.d)c.d='df'}
 why.push(`Fabric: ${f.name} (${f.comp}). ${fa[2]?fa[2]+'.':''}`.trim());
 const ms=[...new Set(S.layers.filter(L=>L&&L.visible!==false&&!L.lblNeck).map(L=>pmM(L)))];
 for(const m of ms){const r=LBL_PMC[m];if(!r)continue;T=Math.min(T,r.T);bars=Math.max(bars,r.bars||0);for(const g of['b','t','i','p'])if(r[g])more(g,r[g]);
  if(r.d&&!c.d)c.d=r.d;for(const e of['inside','noides','irev','nosoft'])if(r[e])ex.add(e);why.push(`Print: ${pmName(m)}. ${r.w}.`)}
 if(c.t==='tn'&&!c.d)c.d='dl';
 if(S.spec&&S.spec.zip&&S.spec.zip!=='none'){ex.add('zip');why.push('Zip: close it before washing.')}
 if(!/^#f[0-9a-f]f[0-9a-f]f[0-9a-f]$/i.test(String(S.color)))ex.add('similar');
 if(ex.has('irev')&&ex.has('noides'))ex.delete('irev');
 if(bars===2&&T>40)T=40;if(bars===1&&T>60)T=60;c.w='w'+T+(bars===2?'vm':bars===1?'m':'');if(!LBL_SYMS.w.includes(c.w))c.w='w30';
 return{care:c,ex:LBL_EX.map(e=>e[0]).filter(e=>ex.has(e)),why}}
function lblCare(){const s=lblSt();return s.care?{...s.care}:lblAuto().care}
function lblExs(){const s=lblSt();return s.ex?s.ex.slice():lblAuto().ex}
/* the care symbols in label order (groups left out are skipped) */
function lblCareIds(c=lblCare()){return LBL_SG.map(g=>c[g[0]]).filter(Boolean)}
/* hand-picked care that is less careful than the fabric and print need */
function lblCareWarn(){const s=lblSt();if(!s.care)return'';const a=lblAuto().care,c=s.care,o=[],tw=v=>{const m=/^w(\d+)/.exec(v);return m?+m[1]:v==='wh'?40:v==='whm'?30:0};
 if(c.w!=='wn'&&tw(c.w)>tw(a.w))o.push(`wash at ${tw(a.w)} °C at most`);
 for(const[g,n]of[['i','ironing'],['t','tumble drying'],['b','bleach'],['p','dry cleaning']]){const r=LBL_RK[g];if(r.indexOf(c[g])<r.indexOf(a[g]))o.push(`${n}: ${LBL_SN[a[g]].toLowerCase()}`)}
 return o.length?'Your fabric and print need more care: '+o.join('; ')+'.':''}
/* ---- words on the labels ---- */
const lblRTL=l=>l==='ar';
const lblDirOf=s=>{const m=/[A-Za-z\u00C0-\u024F\u0400-\u04FF]|[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.exec(String(s));return!!m&&/[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(m[0])};
function lblCompText(l,c=lblComp()){const i=LBL_LX[l],sep=l==='ar'?'، ':', ';return c.filter(x=>x[1]>0).map(x=>x[1]+'%'+LBL_NB+LBL_FIB[x[0]][i]).join(sep)}
function lblCareText(l,c=lblCare(),ex=lblExs()){const i=LBL_LX[l],o=[];
 for(const[g]of LBL_SG){const id=c[g];if(id)o.push(LBL_TX[id][i]);for(const e of ex){const E=LBL_EXI.get(e);if(E&&E[1]===g)o.push(E[3][i])}}
 return l==='ar'?o.join('، ')+'.':o.join('. ')+'.'}
function lblOrigin(l){const s=lblSt();if(!s.origin)return'';const i=LBL_LX[l];if(s.origin==='x'){const t=s.originX.trim();return t?LBL_COX(t)[i]:''}return LBL_CO[s.origin][1][i]}
function lblRefText(l){const s=lblSt(),i=LBL_LX[l],o=[];if(s.style.trim())o.push(LBL_WD.ref[i]+' '+s.style.trim());if(s.batch.trim())o.push(LBL_WD.batch[i]+' '+s.batch.trim());
 if(s.rn.trim())o.push('RN'+LBL_NB+s.rn.trim());return o.join(' · ')}
/* contracts */
function lblSummary(){const s=lblSt(),c=lblCare(),ex=lblExs(),careText={};for(const l of s.langs)careText[l]=lblCareText(l,c,ex);
 return{brand:s.brand.trim(),composition:lblCompText('en'),care:lblCareIds(c),careText,origin:lblOrigin('en'),size:lblSize(),langs:s.langs.slice(),set:!!S.lbl}}
/* what to check before printing */
function lblChecks(){const s=lblSt(),o=[],c=lblComp(),sum=lblCompSum(c);
 if(sum!==100)o.push(`The fibres add up to ${sum}%, not 100%.`);
 if(s.use.care&&!s.origin)o.push('Add where the clothes were made: most countries ask for it.');
 if((s.use.brand||s.use.tag||s.use.neck)&&!s.brand.trim()&&!s.logo)o.push('Type your brand name or add a logo.');
 if(s.use.care&&!s.maker.trim())o.push('Add the maker or importer (name and address): the EU and many other countries ask for it on the product or its label.');
 if(s.use.care&&!s.langs.includes('ar'))o.push('Gulf countries ask for Arabic on the care label.');
 const w=lblCareWarn();if(w)o.push(w);return o}
/* ---- LBL layout: every label is laid out in mm as a list of items, then painted on a canvas (preview, PNG, PDF) or written as SVG ---- */
const lblMx=cv(4,4).getContext('2d');
const lblFL=(font,bold,italic,text)=>({kind:'text',font,bold:!!bold,italic:!!italic,text:String(text)});
function lblTW(s,font,bold,italic,mm){lblMx.font=fontStr(lblFL(font,bold,italic,s),100);return lblMx.measureText(s).width/100*mm}
/* wrap one paragraph to a width in mm; a word longer than the line is cut by letters */
function lblWrap(text,f,mm,maxW){lblMx.font=f;const k=mm/100,ws=String(text).split(/ +/),o=[];let l='';
 for(const w of ws){const q=l?l+' '+w:w;if(lblMx.measureText(q).width*k>maxW&&l){o.push(l);l=w}else l=q}if(l)o.push(l);
 return o.flatMap(s=>{if(lblMx.measureText(s).width*k<=maxW)return[s];const r=[];let c='';for(const ch of s){if(lblMx.measureText(c+ch).width*k>maxW&&c){r.push(c);c=ch}else c+=ch}if(c)r.push(c);return r})}
/* the flat piece that is printed: its size, the faces that show once it is folded, fold lines, seam allowances and the hang-tag hole */
function lblGeo(t,T){const w=T.w,h=T.h,m=Math.min(T.mar,h*.45);
 if(T.fold==='loop')return{fw:w,fh:2*h,faces:[{x:0,y:0,w,h,rot:0,top:m},{x:0,y:h,w,h,rot:180,top:m}],folds:[[0,h,w,h]],seams:[[0,0,w,m],[0,2*h-m,w,m]],hole:null};
 if(T.fold==='end'){const e=6;return{fw:w+2*e,fh:h,faces:[{x:e,y:0,w,h,rot:0,top:0}],folds:[[e,0,e,h],[w+e,0,w+e,h]],seams:[[0,0,e,h],[w+e,0,e,h]],hole:null}}
 const top=t==='care'||t==='size'?m:0;
 return{fw:w,fh:h,faces:[{x:0,y:0,w,h,rot:0,top}],folds:[],seams:top?[[0,0,w,top]]:[],hole:t==='tag'?{cx:w/2,cy:Math.min(6,h*.12),r:2.5}:null}}
/* ---- rows: a paragraph becomes one row per line; rows are poured into the faces from the top ---- */
function lblPara(C,text,o={}){const mm=o.mm||C.mm,font=o.font||C.font,bold=!!o.bold,italic=!!o.italic,lh=o.lh||1.22,al=o.al||'start',col=o.col||C.col,rows=[];
 text=String(text||'');if(!text.trim())return rows;const rtl=o.rtl!=null?o.rtl:lblDirOf(text),code=al==='start'&&o.code?o.code:'';
 let ci=0;if(code){ci=lblTW(code,C.font,true,false,mm*.86)+mm*.55}const blk=C.blk=(C.blk||0)+1;
 const f=fontStr(lblFL(font,bold,italic,text),100),lines=text.split('\n').flatMap(p=>p.trim()?lblWrap(p.trim(),f,mm,C.cw-ci):[]);
 lines.forEach((s,j)=>rows.push({h:mm*lh,blk,draw:(x0,y,cw)=>{const b=y+mm*(lh-1)/2+mm*.8,it=[];
  if(al==='center')it.push({t:'text',x:x0+cw/2,y:b,s,mm,font,bold,italic,al:'center',rtl,col});
  else{if(rtl){it.push({t:'text',x:x0+cw-ci,y:b,s,mm,font,bold,italic,al:'right',rtl,col});if(j===0&&code)it.push({t:'text',x:x0+cw,y:b,s:code,mm:mm*.86,font:C.font,bold:true,italic:false,al:'right',rtl:false,col})}
   else{it.push({t:'text',x:x0+ci,y:b,s,mm,font,bold,italic,al:'left',rtl,col});if(j===0&&code)it.push({t:'text',x:x0,y:b,s:code,mm:mm*.86,font:C.font,bold:true,italic:false,al:'left',rtl:false,col})}}
  return it}}));return rows}
const lblGap=(C,f=.55)=>({h:C.mm*f,gap:true,draw:()=>[]});
function lblSymRows(C,ids,sz){const g=sz*.2,n=Math.max(1,Math.floor((C.cw+g)/(sz+g))),rows=[];
 for(let i=0;i<ids.length;i+=n){const a=ids.slice(i,i+n);rows.push({h:sz*1.06,keep:1,draw:(x0,y,cw)=>{const tw=a.length*sz+(a.length-1)*g;let x=x0+(cw-tw)/2;
  return a.map(id=>{const r={t:'sym',id,x,y,sz,col:C.col};x+=sz+g;return r})}})}return rows}
function lblImgRow(C,img,hh,o={}){const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw||!ih)return[];
 let h=hh,w=h*iw/ih;if(w>C.cw){w=C.cw;h=w*ih/iw}return[{h:h+C.mm*.3,keep:1,draw:(x0,y,cw)=>[{t:'img',img,x:x0+(cw-w)/2,y,w,h,tint:o.tint||''}]}]}
function lblCodeRows(C,k){const s=lblSt(),v=s.code.v.trim();if(s.code.k==='none'||!v)return[];
 if(s.code.k==='qr'){const m=lblQRMods(v),z=Math.min(C.cw,16*k);if(!m)return[{h:z,keep:1,draw:(x0,y,cw)=>[{t:'rect',x:x0+(cw-z)/2,y,w:z,h:z,stroke:C.col,lw:.2,dash:1}]}];
  return[{h:z+C.mm*.4,keep:1,draw:(x0,y,cw)=>[{t:'qr',x:x0+(cw-z)/2,y,sz:z,m,col:C.col}]}]}
 const e=lblEAN(v);if(e.err)return[];const w=Math.min(C.cw,31.35*k),mw=w/113,bh=13*k,dh=mw*9;
 return[{h:bh+dh+C.mm*.4,keep:1,draw:(x0,y,cw)=>[{t:'ean',x:x0+(cw-w)/2,y,mw,bh,dh,bits:e.bits,d:e.digits,col:C.col,font:C.font}]}]}
/* pour rows into faces; vc: centre the rows in a single face; keep: a paragraph that does not fit in what is left of a face starts on the next face (when it fits there) */
function lblFlow(rows,boxes,vc,keep){let fi=0,y=boxes[0].y,pb=0;const placed=[];let over=false;
 if(vc&&boxes.length===1){let tot=0,first=true;for(const r of rows){if(r.gap&&first)continue;first=false;tot+=r.h}if(tot<=boxes[0].h)y+=(boxes[0].h-tot)/2}
 for(let i=0;i<rows.length;i++){const r=rows[i];let B=boxes[fi];if(r.gap&&y<=B.y+1e-6)continue;
  if(keep&&r.blk&&r.blk!==pb&&fi+1<boxes.length){let hb=0;for(let j=i;j<rows.length&&rows[j].blk===r.blk;j++)hb+=rows[j].h;if(y+hb>B.y+B.h+1e-6&&hb<=boxes[fi+1].h+1e-6){fi++;B=boxes[fi];y=B.y}}
  pb=r.blk||0;
  if(y+r.h>B.y+B.h+1e-6){if(r.gap){fi++;if(fi>=boxes.length)break;y=boxes[fi].y;continue}fi++;if(fi>=boxes.length){over=true;break}B=boxes[fi];y=B.y;if(r.h>B.h+1e-6){over=true;break}}
  placed.push({fi,items:r.draw(B.x,y,B.w)});y+=r.h}
 return{placed,over}}
/* the brand: logo picture (once loaded) and name */
const lblLogoW=new Set(),lblLogoBad=new Set();
function lblLogo(){const id=lblSt().logo;if(!id||!lblLogoOk(id)||lblLogoBad.has(id))return null;const i=imgOf(id);if(i)return i;
 if(!lblLogoW.has(id)){lblLogoW.add(id);loadAsset(id).then(im=>{lblLogoW.delete(id);if(!im)lblLogoBad.add(id);lblDraw()})}return null}
function lblBrandWhat(){const s=lblSt(),lg=lblLogo(),nm=s.brand.trim(),m=s.bMode;
 return{logo:lg&&(m==='logo'||m==='both'||m==='auto')?lg:null,name:nm&&(m==='name'||m==='both'||m==='auto'&&!s.logo||m==='logo'&&!s.logo)?nm:''}}
function lblPrice(){const s=lblSt(),p=s.price.trim();if(!p)return'';return s.cur?(LBL_CURS[s.cur]?LBL_CURS[s.cur]+LBL_NB+p:p+LBL_NB+s.cur):p}
/* build one label: t = kind, size = the size printed on it */
function lblBuild(t,size){const s=lblSt(),T=s.T[t],G0=lblGeo(t,T),col=t==='neck'?lblInk('neck'):T.fg,L={t,fw:G0.fw,fh:G0.fh,bg:T.bg,col,geo:G0,items:[],over:false,pt:0,notes:[]};
 size=size||lblSize();const pad=t==='size'?1:t==='brand'?1.3:t==='tag'?3:2,ltint=t==='neck'?col:t!=='tag'&&s.logoInk?col:'';/* the logo in the ink colour (sewn labels are made with one colour), or in its own colours */
 const boxes=G0.faces.map(F=>({x:pad,y:F.top+pad,w:F.w-2*pad,h:F.h-F.top-2*pad}));
 if(G0.hole){const B=boxes[0],y1=G0.hole.cy+G0.hole.r+1.5;if(y1>B.y){B.h-=y1-B.y;B.y=y1}}
 const put=(fi,items)=>{const F=G0.faces[fi],m=F.rot===180?[-1,0,0,-1,F.x+F.w,F.y+F.h]:[1,0,0,1,F.x,F.y];L.items.push({t:'g',m,items})};
 const C={font:s.font,col,cw:boxes[0].w,mm:2};
 if(t==='brand'){const B=boxes[0],bw=lblBrandWhat(),it=[];let bx={...B};
  if(T.show.size){const zm=Math.min(B.h*.46,B.w*.2/Math.max(.1,lblTW(size,s.font,true,false,1))),sw=Math.max(B.h*.8,lblTW(size,s.font,true,false,zm)+2);
   it.push({t:'line',x1:B.x+B.w-sw-.6,y1:B.y+B.h*.15,x2:B.x+B.w-sw-.6,y2:B.y+B.h*.85,lw:.25,col});
   it.push({t:'text',x:B.x+B.w-sw/2,y:B.y+B.h/2+zm*.36,s:size,mm:zm,font:s.font,bold:true,italic:false,al:'center',rtl:lblDirOf(size),col});bx.w-=sw+1.2}
  const nameIn=(b,n)=>{const w1=lblTW(n,s.bFont,s.bBold,false,1),mm=Math.min(b.h*.62,b.w/Math.max(.01,w1));if(mm<1.6)L.notes.push('The brand name is very small on this label. Make the label wider or the name shorter.');
   it.push({t:'text',x:b.x+b.w/2,y:b.y+b.h/2+mm*.36,s:n,mm,font:s.bFont,bold:s.bBold,italic:false,al:'center',rtl:lblDirOf(n),col})};
  const imgIn=(b,img)=>{const iw=img.naturalWidth,ih=img.naturalHeight,f=Math.min(b.w/iw,b.h/ih),w=iw*f,h=ih*f;it.push({t:'img',img,x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h,tint:ltint})};
  if(bw.logo&&bw.name){if(bx.w/bx.h>=2.2){const lw=Math.min(bx.h*bw.logo.naturalWidth/bw.logo.naturalHeight,bx.w*.42);imgIn({x:bx.x,y:bx.y,w:lw,h:bx.h},bw.logo);nameIn({x:bx.x+lw+1,y:bx.y,w:bx.w-lw-1,h:bx.h},bw.name)}
   else{imgIn({x:bx.x,y:bx.y,w:bx.w,h:bx.h*.6},bw.logo);nameIn({x:bx.x,y:bx.y+bx.h*.64,w:bx.w,h:bx.h*.36},bw.name)}}
  else if(bw.logo)imgIn(bx,bw.logo);else if(bw.name)nameIn(bx,bw.name);
  put(0,it)}
 else if(t==='size'){for(let i=0;i<boxes.length;i++){const B=boxes[i],mm=Math.min(B.h*.72,B.w*.9/Math.max(.01,lblTW(size,s.font,true,false,1)));
  put(i,[{t:'text',x:B.x+B.w/2,y:B.y+B.h/2+mm*.36,s:size,mm,font:s.font,bold:true,italic:false,al:'center',rtl:lblDirOf(size),col}])}
  if(boxes[0].h<4)L.notes.push('This size label is too short once the seam allowance is taken off.')}
 else if(t==='care'){const sh=T.show,ls=s.langs,cd=s.codes&&ls.length>1,care=lblCare(),ex=lblExs(),comp=lblComp(),bw=lblBrandWhat(),ltr=ls.filter(l=>!lblRTL(l)),one=ltr[0]||ls[0];
  const rowsAt=mm=>{C.mm=mm;const R=[],P=(x,o)=>R.push(...lblPara(C,x,o)),gap=()=>R.push(lblGap(C));
   if(sh.brand){if(bw.logo)R.push(...lblImgRow(C,bw.logo,mm*3.4,{tint:ltint}));if(bw.name)P(bw.name,{font:s.bFont,bold:s.bBold,mm:mm*1.5,al:'center'});if(bw.logo||bw.name)gap()}
   if(sh.size){P(size,{bold:true,mm:mm*2,al:'center',lh:1.1});gap()}
   if(sh.comp){for(const l of ls)P(lblCompText(l,comp),{code:cd?l.toUpperCase():'',rtl:lblRTL(l)});gap()}
   if(sh.sym){const ids=lblCareIds(care);if(ids.length){R.push(...lblSymRows(C,ids,T.sym));gap()}}
   if(sh.words){for(const l of ls)P(lblCareText(l,care,ex),{code:cd?l.toUpperCase():'',rtl:lblRTL(l)});gap()}
   if(sh.origin&&s.origin){const a=ltr.map(lblOrigin).filter(Boolean);if(a.length)P(a.join(' / '),{rtl:false});if(ls.includes('ar'))P(lblOrigin('ar'),{rtl:true});gap()}
   if(sh.maker&&s.maker.trim()){P(s.maker,{mm:mm*.92});gap()}
   if(sh.ref){const r=lblRefText(one);if(r)P(r,{mm:mm*.92,rtl:lblRTL(one)})}
   if(sh.free)for(const f of s.free)if(f.trim())P(f,{mm:mm*.92});
   return R};
  /* the biggest words that fit; paragraphs are kept whole on one side of a fold unless that costs more than 0.75 pt */
  const pts=T.pt?[T.pt]:[7,6.75,6.5,6.25,6,5.75,5.5,5.25,5,4.75,4.5],fit=keep=>{for(const p of pts){const r=lblFlow(rowsAt(p*LBL_PT),boxes,false,keep);if(!r.over)return{r,p}}return null};
  const fk=boxes.length>1?fit(true):null,fn=fit(false),ch=fk&&(!fn||fk.p>=fn.p-.75)?fk:fn;let res,pt;
  if(ch){res=ch.r;pt=ch.p}else{pt=pts[pts.length-1];res=lblFlow(rowsAt(pt*LBL_PT),boxes,false,false)}
  for(const pl of res.placed)put(pl.fi,pl.items);L.over=res.over;L.pt=pt;if(!T.pt&&pt<5&&!res.over)L.notes.push(`The words are very small (${pt} pt). A longer label or fewer languages makes them easier to read.`)}
 else{/* hang tag and printed neck label: one face, everything centred, shrunk together until it fits */
  const sh=T.show,ls=s.langs.slice(0,2),bw=lblBrandWhat(),care=lblCare(),comp=lblComp(),tint=ltint;
  const rowsAt=k=>{C.mm=2.2*k*(T.pt?T.pt/6.2:1);const mm=C.mm,R=[],P=(x,o)=>R.push(...lblPara(C,x,{al:'center',...o})),gap=f=>R.push(lblGap(C,f));
   if(sh.brand){if(bw.logo)R.push(...lblImgRow(C,bw.logo,(t==='tag'?13:9)*k,{tint}));if(bw.name)P(bw.name,{font:s.bFont,bold:s.bBold,mm:(t==='tag'?5.2:4.2)*k,lh:1.15});if(bw.logo||bw.name)gap(.8)}
   if(t==='tag'){if(sh.story&&s.story.trim()){P(s.story,{italic:true});gap(.8)}if(sh.prod&&lblProd())P(lblProd(),{bold:true,mm:mm*1.45})
    if(sh.size){gap(.5);P(ls.map(l=>LBL_WD.size[LBL_LX[l]]).join(' / '),{mm:mm*.9,rtl:false});P(size,{bold:true,mm:mm*2.3,lh:1.1})}
    if(sh.fab){gap(.6);const fn=lblFabName(),g=lblGsm();if(fn)P(fn+(g?' · '+g+LBL_NB+'g/m²':''),{bold:true,mm:mm*.95});for(const l of ls)P(lblCompText(l,comp),{mm:mm*.95,rtl:lblRTL(l)})}
    if(sh.col&&lblColName()){const l=ls.find(q=>!lblRTL(q))||ls[0];P(LBL_WD.col[LBL_LX[l]]+(l==='fr'?LBL_NB+': ':': ')+lblColName(),{mm:mm*.95,rtl:lblRTL(l)})}
    if(sh.sym){gap(.6);R.push(...lblSymRows(C,lblCareIds(care),T.sym*Math.min(1,k*1.05)))}
    if(sh.price&&lblPrice()){gap(.8);P(lblPrice(),{bold:true,mm:mm*2.2,rtl:false,lh:1.1})}
    if(sh.code){const cr=lblCodeRows(C,k);if(cr.length){gap(.6);R.push(...cr)}}
    if(sh.ref){const r=lblRefText(ls.find(l=>!lblRTL(l))||ls[0]);if(r)P(r,{mm:mm*.85})}}
   else{if(sh.size)P(size,{bold:true,mm:mm*3,lh:1.1});
    if(sh.comp){gap(.4);for(const l of ls)P(lblCompText(l,comp),{mm:mm*.95,rtl:lblRTL(l)})}
    if(sh.origin&&s.origin){for(const l of ls){const o=lblOrigin(l);if(o)P(o,{mm:mm*.95,rtl:lblRTL(l)})}}
    if(sh.sym){gap(.5);R.push(...lblSymRows(C,lblCareIds(care),T.sym*Math.min(1,k*1.05)))}}
   return R};
  let res=null,k=1;for(k=1;k>=.5;k=Math.round((k-.05)*100)/100){res=lblFlow(rowsAt(k),boxes,true);if(!res.over)break}
  if(res.over)res=lblFlow(rowsAt(k=.5),boxes,true);
  for(const pl of res.placed)put(pl.fi,pl.items);L.over=res.over;L.pt=Math.round(C.mm/LBL_PT*4)/4;
  if(t==='tag'&&s.code.k==='ean'&&sh.code&&s.code.v.trim()){const e=lblEAN(s.code.v.trim());if(e.err)L.notes.push(e.err)}}
 if(L.over)L.notes.unshift('Not everything fits on this label. Make it bigger, choose fewer languages or turn some parts off.');
 return L}
/* ---- LBL codes: QR (the app's qrcode library) and the EAN-13 shop barcode (drawn by this code) ---- */
let lblQRLib=null,lblQRWait=false;const lblQRC=new Map();
function lblQRMods(text){if(!lblQRLib){if(!lblQRWait){lblQRWait=true;lib('qr').then(Q=>{lblQRLib=Q;lblDraw()}).catch(()=>{lblQRWait=false})}return null}
 if(lblQRC.has(text))return lblQRC.get(text);let m=null;
 try{const q=lblQRLib(0,'M');q.addData(unescape(encodeURIComponent(text)),'Byte');q.make();const n=q.getModuleCount();m=[];for(let r=0;r<n;r++){const a=[];for(let c=0;c<n;c++)a.push(q.isDark(r,c));m.push(a)}}catch(e){m=null}
 if(lblQRC.size>20)lblQRC.clear();lblQRC.set(text,m);return m}
const LBL_EL=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const LBL_EP=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function lblEAN(v){const d=String(v).replace(/[\s-]/g,'');if(!/^\d{12,13}$/.test(d))return{err:'A shop barcode (EAN-13) needs 12 or 13 digits.'};
 const a=[...d.slice(0,12)].map(Number),ck=(10-a.reduce((s,x,i)=>s+x*(i%2?3:1),0)%10)%10;
 if(d.length===13&&+d[12]!==ck)return{err:`This barcode number is not right: the last digit should be ${ck}.`};
 const all=[...a,ck],p=LBL_EP[all[0]],R=x=>[...LBL_EL[x]].map(c=>c==='1'?'0':'1').join('');let bits='101';
 for(let i=1;i<=6;i++)bits+=p[i-1]==='L'?LBL_EL[all[i]]:[...R(all[i])].reverse().join('');bits+='01010';for(let i=7;i<=12;i++)bits+=R(all[i]);bits+='101';
 return{bits,digits:all.join('')}}
const lblGuard=i=>i<3||(i>=45&&i<50)||i>=92;
/* ---- painting on a canvas: k = px per mm ---- */
function lblTintC(img,w,h,col){const c=cv(w,h),x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return c}
function lblItems(x,items,k){for(const it of items){switch(it.t){
 case'g':x.save();x.transform(it.m[0],it.m[1],it.m[2],it.m[3],it.m[4]*k,it.m[5]*k);lblItems(x,it.items,k);x.restore();break;
 case'text':x.font=fontStr(lblFL(it.font,it.bold,it.italic,it.s),Math.max(.5,it.mm*k));x.fillStyle=it.col;x.textAlign=it.al;x.textBaseline='alphabetic';x.direction=it.rtl?'rtl':'ltr';x.fillText(it.s,it.x*k,it.y*k);x.direction='ltr';break;
 case'sym':lblSymPaint(x,it.id,it.x*k,it.y*k,it.sz*k,it.col);break;
 case'img':{const w=Math.max(1,Math.round(it.w*k)),h=Math.max(1,Math.round(it.h*k));if(it.tint){const c=lblTintC(it.img,w,h,it.tint);x.drawImage(c,it.x*k,it.y*k,it.w*k,it.h*k);c.width=c.height=0}else x.drawImage(it.img,it.x*k,it.y*k,it.w*k,it.h*k);break}
 case'line':x.save();x.strokeStyle=it.col;x.lineWidth=it.lw*k;x.lineCap='round';x.beginPath();x.moveTo(it.x1*k,it.y1*k);x.lineTo(it.x2*k,it.y2*k);x.stroke();x.restore();break;
 case'rect':x.save();if(it.fill){x.fillStyle=it.fill;x.fillRect(it.x*k,it.y*k,it.w*k,it.h*k)}if(it.stroke){x.strokeStyle=it.stroke;x.lineWidth=it.lw*k;if(it.dash)x.setLineDash([it.lw*k*4,it.lw*k*4]);x.strokeRect(it.x*k,it.y*k,it.w*k,it.h*k)}x.restore();break;
 case'qr':{const n=it.m.length,u=it.sz/(n+2);x.fillStyle=it.col;for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(it.m[r][c])x.fillRect(Math.floor((it.x+(c+1)*u)*k),Math.floor((it.y+(r+1)*u)*k),Math.ceil(u*k),Math.ceil(u*k));break}
 case'ean':{x.fillStyle=it.col;const x0=it.x+11*it.mw;for(let i=0;i<95;i++)if(it.bits[i]==='1')x.fillRect((x0+i*it.mw)*k,it.y*k,it.mw*k+.25,(it.bh+(lblGuard(i)?it.dh*.55:0))*k);
  const mm=it.dh*.95;x.font=fontStr(lblFL(it.font,false,false,'0'),mm*k);x.textBaseline='alphabetic';x.direction='ltr';const yb=(it.y+it.bh+it.dh*.92)*k;
  x.textAlign='right';x.fillText(it.d[0],(x0-it.mw*1.5)*k,yb);x.textAlign='center';x.fillText(it.d.slice(1,7),(x0+24*it.mw)*k,yb);x.fillText(it.d.slice(7),(x0+71*it.mw)*k,yb);break}}}}
/* preview only: what the material looks like */
function lblMat(x,L,k,mat){const w=L.fw*k,h=L.fh*k;x.save();x.beginPath();x.rect(0,0,w,h);x.clip();
 if(mat==='woven'){for(let y=0,i=0;y<h;y+=Math.max(2,.3*k),i++){x.fillStyle=i%2?'rgba(255,255,255,.06)':'rgba(0,0,0,.10)';x.fillRect(0,y,w,Math.max(1,.15*k))}
  for(let X=0,i=0;X<w;X+=Math.max(3,.6*k),i++){x.fillStyle='rgba(0,0,0,.05)';x.fillRect(X,0,Math.max(1,.12*k),h)}}
 else if(mat==='satin'){const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.45,'rgba(255,255,255,.35)');g.addColorStop(.55,'rgba(0,0,0,.05)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}
 else if(mat==='cotton'){let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<w*h/60;i++){x.fillStyle=rnd()<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.08)';x.fillRect(rnd()*w,rnd()*h,1.5,1.5)}}
 x.restore()}
/* fold lines, seam allowances (hatched) and the hole, for the preview */
function lblGuides(x,L,k){const G=L.geo;x.save();x.lineWidth=Math.max(1,.25*k);
 for(const s of G.seams){x.save();x.beginPath();x.rect(s[0]*k,s[1]*k,s[2]*k,s[3]*k);x.clip();x.fillStyle='rgba(120,120,120,.18)';x.fillRect(s[0]*k,s[1]*k,s[2]*k,s[3]*k);x.strokeStyle='rgba(120,120,120,.55)';
  for(let d=-s[3];d<s[2]+s[3];d+=1.6){x.beginPath();x.moveTo((s[0]+d)*k,(s[1]+s[3])*k);x.lineTo((s[0]+d+s[3])*k,s[1]*k);x.stroke()}x.restore()}
 x.strokeStyle='#e8251a';x.setLineDash([1.2*k,.9*k]);for(const f of G.folds){x.beginPath();x.moveTo(f[0]*k,f[1]*k);x.lineTo(f[2]*k,f[3]*k);x.stroke()}x.setLineDash([]);
 if(G.hole){x.fillStyle='#fff';x.strokeStyle='#888';x.beginPath();x.arc(G.hole.cx*k,G.hole.cy*k,G.hole.r*k,0,7);x.fill();x.stroke()}
 x.restore()}
/* a finished label on a new canvas: dpi, bleed in mm (the background is carried past the edge), opaque or see-through */
function lblCanvas(L,dpi,bleed=0){const k=dpi/25.4,c=cv((L.fw+2*bleed)*k,(L.fh+2*bleed)*k),x=c.getContext('2d');x.translate(bleed*k,bleed*k);
 if(L.bg!=='none'){x.fillStyle=L.bg;x.fillRect(-bleed*k,-bleed*k,c.width,c.height)}lblItems(x,L.items,k);
 if(L.geo.hole&&L.bg!=='none'){const h=L.geo.hole;x.globalCompositeOperation='destination-out';x.beginPath();x.arc(h.cx*k,h.cy*k,h.r*k,0,7);x.fill();x.globalCompositeOperation='source-over'}
 return c}
/* the most dots per inch a label can have while staying under about 15 million pixels (phones refuse bigger canvases) */
const lblDpiFor=(L,dpi,b=0)=>Math.max(72,Math.min(dpi,Math.floor(Math.sqrt(15e6/((L.fw+2*b)*(L.fh+2*b)))*25.4)));
/* ---- SVG: real size in mm; fonts are put inside the file when the app has them ---- */
const lblFB=new Map();
{const k0=window.KFONT;if(typeof k0==='function')window.KFONT=function(file,b64){try{const c=FACE.get(file);if(c&&lblFCap(c.fam)&&typeof b64==='string'&&b64.length<3e6)lblFB.set(file,b64)}catch(e){}return k0.apply(this,arguments)}}
function lblFCap(fam){const s=lblSt();return LBL_FONTS.includes(fam)||fam===s.bFont||Object.values(KFB).includes(fam)}
async function lblFontB64(file){if(lblFB.has(file))return lblFB.get(file);
 try{const r=await fetch('fonts/f/'+encodeURIComponent(file)+'.js');if(!r.ok)return null;const t=await r.text(),m=/KFONT\(\s*["']([^"']+)["']\s*,\s*["']([A-Za-z0-9+/=]+)["']\s*\)/.exec(t);
  if(m&&m[1]===file&&m[2].length<3e6){lblFB.set(file,m[2]);return m[2]}}catch(e){}return null}
function lblTexts(items,o=[]){for(const it of items){if(it.t==='g')lblTexts(it.items,o);else if(it.t==='text')o.push(it);else if(it.t==='ean')o.push({font:it.font,bold:false,italic:false,s:it.d})}return o}
async function lblSVG(L,o={}){const NS='http://www.w3.org/2000/svg',b=o.bleed||0,E=(n,a={})=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e},r3=v=>+(+v).toFixed(3);
 const W2=L.fw+2*b,H2=L.fh+2*b,svg=E('svg',{xmlns:NS,width:r3(W2)+'mm',height:r3(H2)+'mm',viewBox:`${r3(-b)} ${r3(-b)} ${r3(W2)} ${r3(H2)}`});
 const tx=lblTexts(L.items),files=new Set();for(const t of tx)for(const f of fontPlan(lblFL(t.font,t.bold,t.italic,t.s)).files)files.add(f);
 let css='',miss=0;for(const f of files){const d=await lblFontB64(f),c=FACE.get(f);if(!d||!c){miss++;continue}css+=`@font-face{font-family:${qf(c.fam)};src:url(data:font/woff2;base64,${d}) format("woff2");font-weight:${+c.w||400};font-style:${c.i?'italic':'normal'}}\n`}
 if(css){const st=E('style');st.textContent=css;svg.append(st)}
 const ttl=E('title');ttl.textContent=LBL_TN[L.t]+' '+L.fw+' x '+L.fh+' mm';svg.append(ttl);
 if(L.bg!=='none'){let bgEl;if(L.geo.hole){const h=L.geo.hole;bgEl=E('path',{d:`M${r3(-b)},${r3(-b)} h${r3(W2)} v${r3(H2)} h${r3(-W2)} Z M${r3(h.cx-h.r)},${r3(h.cy)} a${h.r},${h.r} 0 1,0 ${2*h.r},0 a${h.r},${h.r} 0 1,0 ${-2*h.r},0 Z`,fill:L.bg,'fill-rule':'evenodd'})}
  else bgEl=E('rect',{x:r3(-b),y:r3(-b),width:r3(W2),height:r3(H2),fill:L.bg});svg.append(bgEl)}
 const fam=it=>[qf(it.font),...fontPlan(lblFL(it.font,it.bold,it.italic,it.s)).fams.map(qf),'sans-serif'].join(', ');
 const put=(par,items)=>{for(const it of items){switch(it.t){
  case'g':{const g=E('g',{transform:`matrix(${it.m.map(r3).join(' ')})`});put(g,it.items);par.append(g);break}
  case'text':{const anc=it.al==='center'?'middle':(it.al==='right')===!!it.rtl?'start':'end',e=E('text',{x:r3(it.x),y:r3(it.y),'font-size':r3(it.mm),'font-family':fam(it),'font-weight':it.bold?700:400,fill:it.col,'text-anchor':anc});
   if(it.italic)e.setAttribute('font-style','italic');if(it.rtl){e.setAttribute('direction','rtl');e.setAttribute('unicode-bidi','embed')}e.setAttribute('xml:space','preserve');e.textContent=it.s;par.append(e);break}
  case'sym':par.append(lblSymSVG(it.id,it.col,it.x,it.y,it.sz));break;
  case'img':{const iw=Math.max(1,Math.round(it.w*24)),ih=Math.max(1,Math.round(it.h*24)),c=it.tint?lblTintC(it.img,Math.min(iw,1600),Math.min(ih,1600),it.tint):null;
   const u=c?c.toDataURL('image/png'):it.img.src,e=E('image',{x:r3(it.x),y:r3(it.y),width:r3(it.w),height:r3(it.h),preserveAspectRatio:'none',href:u});e.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',u);
   par.append(e);if(c)c.width=c.height=0;break}
  case'line':par.append(E('line',{x1:r3(it.x1),y1:r3(it.y1),x2:r3(it.x2),y2:r3(it.y2),stroke:it.col,'stroke-width':r3(it.lw),'stroke-linecap':'round'}));break;
  case'rect':break;
  case'qr':{const n=it.m.length,u=it.sz/(n+2);let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(it.m[r][c])d+=`M${r3(it.x+(c+1)*u)},${r3(it.y+(r+1)*u)}h${r3(u)}v${r3(u)}h${r3(-u)}Z`;par.append(E('path',{d,fill:it.col,'shape-rendering':'crispEdges'}));break}
  case'ean':{const x0=it.x+11*it.mw;let d='';for(let i=0;i<95;i++)if(it.bits[i]==='1')d+=`M${r3(x0+i*it.mw)},${r3(it.y)}h${r3(it.mw)}v${r3(it.bh+(lblGuard(i)?it.dh*.55:0))}h${r3(-it.mw)}Z`;
   par.append(E('path',{d,fill:it.col}));const yb=r3(it.y+it.bh+it.dh*.92),mm=r3(it.dh*.95),T=(s,xx,a)=>{const e=E('text',{x:r3(xx),y:yb,'font-size':mm,'font-family':fam({font:it.font,s}),fill:it.col,'text-anchor':a});e.textContent=s;par.append(e)};
   T(it.d[0],x0-it.mw*1.5,'end');T(it.d.slice(1,7),x0+24*it.mw,'middle');T(it.d.slice(7),x0+71*it.mw,'middle');break}}}};
 const art=E('g',{id:'label'});put(art,L.items);svg.append(art);
 if(o.guides){const g=E('g',{id:'cut-and-fold-lines',fill:'none',stroke:'#ff00ff','stroke-width':.1});g.append(E('rect',{x:0,y:0,width:r3(L.fw),height:r3(L.fh)}));
  for(const f of L.geo.folds)g.append(E('line',{x1:r3(f[0]),y1:r3(f[1]),x2:r3(f[2]),y2:r3(f[3]),'stroke-dasharray':'1 0.8'}));
  if(L.geo.hole)g.append(E('circle',{cx:r3(L.geo.hole.cx),cy:r3(L.geo.hole.cy),r:L.geo.hole.r}));svg.append(g)}
 return{text:'<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(svg),miss}}
/* ---- LBL window ---- */
let lblCurT='care',lblRet=null,lblBuilt=false,lblRaf=0,lblJob=null,lblFontKey='';
const lblOn=()=>!$('lblDlg').hidden;
const lblE=(tag,a={},txt)=>{const e=document.createElement(tag);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};
/* a change from the window: make the state if needed, then undo step (now, or after typing stops) and a new preview */
function lblSet(fn,soon){fn(lblEnsure());if(soon)commitSoon();else commit();lblSync()}
function lblOpen(t,from){const d=$('lblDlg');if(LBL_T.includes(t))lblCurT=t;if(!d.hidden){lblSync();return}lblRet=from||document.activeElement;if(!lblBuilt)lblBuildUI();
 const big=!(window.matchMedia&&matchMedia('(max-width:760px)').matches);for(const id of['lblSecBrand','lblSecComp','lblSecCare','lblSecMore','lblSecTag','lblSecRules'])$(id).open=big&&id==='lblSecBrand';
 $('lblSecThis').open=true;d.hidden=false;lblSync();(window.matchMedia&&matchMedia('(pointer:fine)').matches?$('lblTypes').querySelector('[aria-selected=true]'):$('lblClose')).focus()}
function lblClose(){const d=$('lblDlg');if(d.hidden)return;if(lblJob)lblJob.cancel=true;d.hidden=true;const c=$('lblCv');c.width=c.height=10;
 const ok=x=>x&&x.isConnected&&!d.contains(x)&&x.offsetParent!==null,r=[lblRet,$('lblBtn')].find(ok);lblRet=null;if(r)try{r.focus()}catch(e){}}
function lblBuildUI(){lblBuilt=true;
 const tb=$('lblTypes');for(const t of LBL_T){const b=lblE('button',{type:'button',role:'tab','data-t':t,id:'lblTab-'+t,'aria-controls':'lblBody'});b.append(lblE('span',{class:'lbldot','aria-hidden':'true'}),lblE('span',{},LBL_TN[t]));tb.append(b)}
 const fill=(sel,a)=>{const s=$(sel);s.replaceChildren(...a.map(([v,n])=>{const o=lblE('option',{value:v},n);return o}))};
 fill('lblBFont',FONT_NAMES.map(n=>[n,n]));fill('lblFont',LBL_FONTS.filter(n=>KFN.has(n)||n==='Inter').map(n=>[n,n]));
 fill('lblPt',LBL_PTS.map(p=>[String(p),p?p+' pt':'Fit to the label']));
 fill('lblOrigin',[['','Not set'],...Object.entries(LBL_CO).map(([k,v])=>[k,v[0]]),['x','Another country (type it)']]);
 fill('lblCur',LBL_CUR.map(c=>[c,c||'None']));
 const sy=$('lblSyms');for(const[g,n]of LBL_SG){const w=lblE('div',{class:'lblgrp'}),h=lblE('div',{class:'mh',id:'lblG-'+g},n),r=lblE('div',{class:'lblsyms',role:'radiogroup','aria-labelledby':'lblG-'+g,'data-g':g});
  if(LBL_OPT.has(g))r.append(lblE('button',{type:'button',role:'radio',class:'lblnone','data-id':'','aria-checked':'false'},'Leave out'));
  for(const id of LBL_SYMS[g]){const b=lblE('button',{type:'button',role:'radio','data-id':id,'aria-checked':'false','aria-label':LBL_SN[id],title:LBL_SN[id]});b.append(lblSymIcon(id));r.append(b)}
  w.append(h,r,lblE('p',{class:'lblsymn',id:'lblGN-'+g}));sy.append(w)}
 const ex=$('lblEx');for(const e of LBL_EX){const l=lblE('label',{class:'chk'}),i=lblE('input',{type:'checkbox','data-e':e[0]});l.append(i,document.createTextNode(' '+e[2]));ex.append(l)}
 const lg=$('lblLangs');for(const[k,n,o]of LBL_L){const b=lblE('button',{type:'button','data-l':k,'aria-pressed':'false',lang:k},o===n?n:o+' · '+n);lg.append(b)}
 lblWire()}
/* state -> window (also after undo, redo, open project and History) */
let lblUIT='';
function lblSync(){if(!lblBuilt||!lblOn())return;const s=lblSt(),t=lblCurT,T=s.T[t],nt=lblUIT!==t;lblUIT=t;$('lblBody').setAttribute('aria-labelledby','lblTab-'+t);
 for(const b of $('lblTypes').children){const on=b.dataset.t===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;b.classList.toggle('lbloff',!s.use[b.dataset.t])}
 $('lblThisT').textContent=LBL_TN[t];$('lblUse').checked=!!s.use[t];$('lblUseT').textContent='Make the '+LBL_TN[t].toLowerCase();$('lblWhere').textContent=LBL_WHERE[t];
 const ps=$('lblPre'),pv=LBL_PRE[t].map(p=>[p.join('x'),p[0]+' × '+p[1]+' mm']);if(nt)ps.replaceChildren(...[...pv,['custom','My own size']].map(([v,n])=>lblE('option',{value:v},n)));
 ps.value=pv.some(p=>p[0]===T.w+'x'+T.h)?T.w+'x'+T.h:'custom';
 const sv=(id,v)=>{const e=$(id);if(document.activeElement!==e)e.value=v};
 sv('lblW',T.w);sv('lblH',T.h);sv('lblMar',T.mar);
 const fs=$('lblFold');if(nt)fs.replaceChildren(...LBL_FOLDS[t].map(f=>lblE('option',{value:f},LBL_FOLDN[f])));fs.value=T.fold;$('lblFoldF').hidden=LBL_FOLDS[t].length<2;$('lblFoldN').textContent=LBL_FOLDT[t][T.fold]||'';
 $('lblMarF').hidden=!(t==='care'||t==='size'||T.fold==='loop');
 const ms=$('lblMat');if(nt)ms.replaceChildren(...LBL_MATS[t].map(m=>lblE('option',{value:m},LBL_MATN[m])));ms.value=T.mat;ms.disabled=LBL_MATS[t].length<2;$('lblMatN').textContent=LBL_MATT[T.mat];
 $('lblBgF').hidden=t==='neck';if(t!=='neck')$('lblBg').value=T.bg;$('lblFg').value=t==='neck'?lblInk('neck'):T.fg;$('lblAutoInkF').hidden=t!=='neck';$('lblAutoInk').checked=T.fg==='auto';
 const sh=$('lblShow');if(nt)sh.replaceChildren(...LBL_SHOW[t].map(k=>{const l=lblE('label',{class:'chk'}),i=lblE('input',{type:'checkbox','data-k':k});l.append(i,document.createTextNode(' '+LBL_SHOWN[k]));return l}));
 for(const i of sh.querySelectorAll('input'))i.checked=!!T.show[i.dataset.k];
 $('lblShowF').hidden=!LBL_SHOW[t].length;$('lblPtF').hidden=t==='brand'||t==='size';$('lblPt').value=String(T.pt);$('lblSym').value=String(T.sym);
 if(![...$('lblSym').options].some(o=>o.value===String(T.sym)))$('lblSym').value='5';
 sv('lblBrand',s.brand);$('lblBFont').value=s.bFont;$('lblBBold').checked=s.bBold;$('lblBMode').value=s.bMode;
 const li=$('lblLogoImg'),lu=s.logo&&lblLogoOk(s.logo)?assets[s.logo]:'';if(lu){if(li.getAttribute('src')!==lu)li.src=lu;li.hidden=false;$('lblLogoNone').hidden=true}else{li.hidden=true;li.removeAttribute('src');$('lblLogoNone').hidden=false}
 $('lblLogoDel').disabled=!s.logo;$('lblLogoInk').checked=s.logoInk;
 const ll=$('lblLogoLay'),lv=ll.value,im=S.layers.filter(L=>L&&(L.kind==='image'&&L.asset||L.kind==='text'&&String(L.text||'').trim())&&!L.lblNeck);let pn=0;
 ll.replaceChildren(...(im.length?im.map(L=>lblE('option',{value:L.id},(L.kind==='text'?'Text “'+String(L.text).replace(/\s+/g,' ').trim().slice(0,18)+'”':'Picture '+(++pn))+(L.side==='back'?' (back)':' (front)'))):[lblE('option',{value:''},'Nothing in the design yet')]));
 if(im.some(L=>L.id===lv))ll.value=lv;ll.disabled=$('lblLogoUse').disabled=!im.length;
 const f=fabOf(S.fabric);$('lblFabN').textContent=f?`From the fabric: ${f.name}, ${f.comp}, ${f.gsm} g/m².`+(s.comp?' You changed the fibres.':''):'';
 lblCompUI();
 const a=lblAuto(),wy=$('lblWhy');wy.replaceChildren(...a.why.map(w=>lblE('li',{},w)));
 $('lblCareMode').textContent=s.care?'You picked these by hand. '+lblCareWarn():'Worked out from the fabric and the print methods. Change any of them below.';
 const care=lblCare();for(const r of $('lblSyms').querySelectorAll('.lblsyms')){const g=r.dataset.g,v=care[g]||'';let any=false;
  for(const b of r.children){const on=b.dataset.id===v;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;any=any||on}if(!any&&r.firstElementChild)r.firstElementChild.tabIndex=0;
  $('lblGN-'+g).textContent=v?LBL_SN[v]:'Left out'}
 const exs=new Set(lblExs());for(const i of $('lblEx').querySelectorAll('input'))i.checked=exs.has(i.dataset.e);
 for(const b of $('lblLangs').children)b.setAttribute('aria-pressed',s.langs.includes(b.dataset.l));
 $('lblCodes').checked=s.codes;$('lblFont').value=s.font;
 $('lblOrigin').value=s.origin;$('lblOriginXF').hidden=s.origin!=='x';sv('lblOriginX',s.originX);sv('lblMaker',s.maker);sv('lblStyle',s.style);sv('lblBatch',s.batch);
 sv('lblSize',s.size);$('lblSize').placeholder=S.spec&&S.spec.size?S.spec.size:'M';sv('lblRn',s.rn);[0,1,2].forEach(i=>sv('lblFree'+i,s.free[i]));
 sv('lblProd',s.prod);$('lblProd').placeholder=lblProdAuto();sv('lblColName',s.colName);$('lblColName').placeholder=lblColAuto();sv('lblPrice',s.price);$('lblCur').value=s.cur;sv('lblStory',s.story);sv('lblFab',s.fabName);$('lblFab').placeholder=f?f.name:'';
 $('lblCodeK').value=s.code.k;sv('lblCodeV',s.code.v);$('lblCodeVF').hidden=s.code.k==='none';
 $('lblCodeVT').textContent=s.code.k==='ean'?'The 12 or 13 digit number':'A web link or any text';$('lblCodeV').inputMode=s.code.k==='ean'?'numeric':'text';
 let cn='';if(s.code.k==='ean'){const v=s.code.v.trim(),e=v?lblEAN(v):null;cn=(e&&e.err?e.err+' ':e?'The full number is '+e.digits+'. ':'')+'Shop barcodes need a number from GS1, so it is not used by another product.'}
 else if(s.code.k==='qr')cn='A link to your shop or the product page works best. Test the printed code with a phone.';$('lblCodeN').textContent=cn;
 $('lblNeckBox').hidden=t!=='neck';$('lblGap').value=s.neckGap;$('lblGapO').textContent=s.neckGap+' cm';
 $('lblDpi').value=String(s.sheet.dpi);$('lblPaper').value=s.sheet.paper;$('lblCut').value=s.sheet.cut;$('lblBleed').value=String(s.sheet.bleed);$('lblFoldM').checked=s.sheet.fold;$('lblTech').checked=s.tech;
 $('lblOrd').hidden=typeof ordSummary!=='function';lblCountsUI();lblDraw()}
function lblCompUI(){const s=lblSt(),c=lblComp(),box=$('lblComp');if(box.contains(document.activeElement)&&box.children.length===c.length){lblCompSumUI(c);return}
 box.replaceChildren(...c.map(([fb,p],i)=>{const r=lblE('div',{class:'lblcrow','data-i':i}),sel=lblE('select',{'aria-label':'Fibre '+(i+1),'data-f':'f'});
  for(const k of Object.keys(LBL_FIB))sel.append(lblE('option',{value:k},LBL_FIB[k][0]));sel.value=fb;
  const n=lblE('input',{type:'number',min:'0',max:'100',step:'1',inputmode:'numeric','aria-label':'Percent of '+LBL_FIB[fb][0],'data-f':'p'});n.value=p;
  const x=lblE('button',{type:'button','aria-label':'Remove '+LBL_FIB[fb][0],title:'Remove','data-f':'x'},'✕');x.disabled=c.length<2;r.append(sel,n,x);return r}));
 $('lblCompAdd').disabled=c.length>=8;$('lblCompAuto').disabled=!s.comp;lblCompSumUI(c)}
function lblCompSumUI(c){const n=lblCompSum(c),e=$('lblCompSum');e.textContent=n===100?'Total: 100%.':`Total: ${n}%. The fibres must add up to 100%.`;e.classList.toggle('lblbad',n!==100)}
function lblCountsUI(){const s=lblSt(),n=s.sheet.n,g=$('lblCGrid');if(g.contains(document.activeElement))return;
 const run=S.spec&&S.spec.size?sizeRun(S.spec):SIZES,sz=[...new Set([...run,...Object.keys(n),lblSize()])],dflt=!Object.keys(n).length;
 g.replaceChildren(...sz.map(z=>{const l=lblE('label'),i=lblE('input',{type:'number',min:'0',max:'5000',step:'1',inputmode:'numeric','data-z':z});i.value=dflt?(z===lblSize()?10:0):n[z]||0;l.append(lblE('span',{},z),i);return l}))}
/* ---- preview ---- */
function lblDraw(){if(!lblOn()||lblRaf)return;lblRaf=requestAnimationFrame(()=>{lblRaf=0;try{lblRender()}catch(e){console.error(e)}})}
let lblZ=false;
function lblRender(){const t=lblCurT,s=lblSt(),T=s.T[t],L=lblBuild(t),c=$('lblCv'),box=c.parentElement,dpr=Math.min(2,window.devicePixelRatio||1);
 const bw=Math.max(80,box.clientWidth-16),bh=Math.max(80,box.clientHeight-16),m=4,kf=Math.min((bw)/(L.fw+2*m),(bh)/(L.fh+2*m),16),k=lblZ?Math.max(kf*2,12):kf,W2=Math.round((L.fw+2*m)*k),H2=Math.round((L.fh+2*m)*k);
 c.width=Math.round(W2*dpr);c.height=Math.round(H2*dpr);c.style.width=W2+'px';c.style.height=H2+'px';
 const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W2,H2);
 if(t==='neck'){x.fillStyle=/^#[0-9a-f]{6}$/i.test(S.color)?S.color:'#777';x.fillRect(0,0,W2,H2)}
 x.translate(m*k,m*k);x.save();x.shadowColor='rgba(0,0,0,.28)';x.shadowBlur=6;x.shadowOffsetY=2;
 if(L.bg!=='none'){x.fillStyle=L.bg;x.fillRect(0,0,L.fw*k,L.fh*k)}x.restore();
 if(L.bg!=='none')lblMat(x,L,k,T.mat);lblItems(x,L.items,k);lblGuides(x,L,k);
 if(L.bg==='none'){x.strokeStyle='rgba(128,128,128,.8)';x.setLineDash([4,4]);x.lineWidth=1;x.strokeRect(0,0,L.fw*k,L.fh*k);x.setLineDash([])}
 if(L.over){x.strokeStyle='#e8251a';x.lineWidth=2;x.strokeRect(-1,-1,L.fw*k+2,L.fh*k+2)}
 const fl=T.fold==='loop'?` folded (${L.fw} × ${L.fh} mm flat)`:T.fold==='end'?` once folded (${L.fw} × ${L.fh} mm flat)`:'';
 $('lblDims').textContent=`${LBL_TN[t]} · ${T.w} × ${T.h} mm${fl} · ${LBL_MATN[T.mat]}`+(L.pt&&t!=='brand'&&t!=='size'?` · words ${L.pt} pt`:'')+'.'+(L.geo.folds.length?' Red dashes: fold.':'')+(L.geo.seams.length?' Grey stripes: sewn into the seam.':'');
 c.setAttribute('aria-label',`Preview of the ${LBL_TN[t].toLowerCase()}, ${T.w} by ${T.h} mm`);
 const w=$('lblWarn');w.replaceChildren(...L.notes.map((n,i)=>lblE('li',{class:i===0&&L.over?'lblbad':''},n)),...lblChecks().map(n=>lblE('li',{},n)));
 /* fonts: when the words need a font that is not loaded yet, load it and draw again */
 const ls=lblTexts(L.items).map(i=>lblFL(i.font,i.bold,i.italic,i.s)),miss=kfMissing(ls);if(miss.length){const key=miss.join('|');if(key!==lblFontKey){lblFontKey=key;kfWait(ls,false).then(()=>{lblFontKey='';lblDraw()})}}}
/* ---- logo: a small copy of the picture (at most 720 px, about 300 KB) kept with the project's pictures ---- */
async function lblLogoFrom(src){const w0=src.naturalWidth||src.width,h0=src.naturalHeight||src.height;if(!w0||!h0){toast('That picture could not be read.');return}
 let out='',shape=false;for(const mx of[720,520,360]){const k=Math.min(1,mx/Math.max(w0,h0)),c=cv(w0*k,h0*k),x=c.getContext('2d');x.drawImage(src,0,0,c.width,c.height);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data;let clear=false;for(let i=3;i<p.length;i+=28)if(p[i]<250){clear=true;break}
  if($('lblLogoW').checked&&!clear){for(let i=0;i<p.length;i+=4){const m=Math.min(p[i],p[i+1],p[i+2]);if(m>=245)p[i+3]=0;else if(m>=215)p[i+3]=Math.round(p[i+3]*(245-m)/30)}x.putImageData(d,0,0)}
  /* a shape on a see-through background can be made in the ink colour; a full picture keeps its own colours */
  let see=0,n=0;for(let i=3;i<p.length;i+=28){n++;if(p[i]<128)see++}shape=n>0&&see/n>.08;
  const bb=bbox(c);let cc=c;if(bb&&bb.w>2&&bb.h>2&&(bb.w<c.width||bb.h<c.height)){cc=cv(bb.w,bb.h);cc.getContext('2d').drawImage(c,bb.x,bb.y,bb.w,bb.h,0,0,bb.w,bb.h)}
  out=cc.toDataURL('image/png');if(out.length>300000){const wp=cc.toDataURL('image/webp',.9);if(wp.startsWith('data:image/webp')&&wp.length<out.length)out=wp}
  if(cc!==c)cc.width=cc.height=0;c.width=c.height=0;if(out.length<=300000)break}
 if(!LBL_LOGO.test(out)||out.length>400000){toast('That picture is too big for a label logo.');return}
 const id=addAsset(out);lblSet(s=>{s.logo=id;s.logoInk=shape;if(s.bMode==='name')s.bMode='auto'});toast('Logo added.')}
async function lblLogoFile(f){if(!f)return;const svg=f.type==='image/svg+xml'||/\.svg$/i.test(f.name||'');if(!(svg||/^image\/(png|jpeg|webp)$/.test(f.type))||f.size>20e6){toast('Pick a PNG, JPG, WebP or SVG picture under 20 MB.');return}
 try{const u=svg?await rasterSVG(cleanSVG(await f.text()),1400):await fileToURL(f,1600);if(typeof u!=='string'||!u.startsWith('data:image/'))throw 0;
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=u});await lblLogoFrom(img)}catch(e){toast('That picture could not be read.')}}
function lblLogoLay(){const L=S.layers.find(l=>l.id===$('lblLogoLay').value&&!l.lblNeck);if(!L)return;let b=null;try{b=bitmap(L)}catch(e){}
 if(b&&b.width)return lblLogoFrom(b);const i=L.kind==='image'?imgOf(L.asset):null;if(i)return lblLogoFrom(i);toast('That is not ready yet. Try again in a moment.')}
/* ---- wiring ---- */
function lblWire(){const d=$('lblDlg');
 $('lblClose').onclick=lblClose;d.addEventListener('click',e=>{if(e.target===d)lblClose()});
 d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();lblClose();return}
  if(e.key==='Tab'){const f=[...d.querySelectorAll('button,select,input,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.offsetParent!==null&&!(x.tagName==='INPUT'&&x.type==='file'));
   if(!f.length)return;const i=f.indexOf(document.activeElement);if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}});
 const tb=$('lblTypes');tb.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b)return;lblCurT=b.dataset.t;lblSync()});
 tb.addEventListener('keydown',e=>{if(!/^Arrow(Left|Right)$|^Home$|^End$/.test(e.key))return;e.preventDefault();const i=LBL_T.indexOf(lblCurT),n=LBL_T.length;
  lblCurT=LBL_T[e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:-1)+n)%n];lblSync();$('lblTab-'+lblCurT).focus()});
 const T=()=>lblEnsure().T[lblCurT];
 $('lblUse').onchange=e=>lblSet(s=>{s.use[lblCurT]=e.target.checked});
 $('lblPre').onchange=e=>{const v=e.target.value;if(v==='custom'){$('lblW').focus();return}const[w,h]=v.split('x').map(Number);lblSet(()=>{const t=T();t.w=w;t.h=h})};
 for(const[id,k,a,b]of[['lblW','w',8,150],['lblH','h',8,220],['lblMar','mar',0,20]]){const el=$(id);
  el.addEventListener('input',()=>{const v=parseFloat(el.value);if(Number.isFinite(v)&&v>=a&&v<=b)lblSet(()=>{T()[k]=Math.round(v*10)/10},true)});
  el.addEventListener('change',()=>{const v=parseFloat(el.value);lblSet(()=>{T()[k]=Math.round(clamp(Number.isFinite(v)?v:T()[k],a,b)*10)/10});el.value=T()[k]})}
 $('lblFold').onchange=e=>lblSet(()=>{T().fold=lblOne(e.target.value,LBL_FOLDS[lblCurT],T().fold)});
 $('lblMat').onchange=e=>lblSet(()=>{const t=T(),m=lblOne(e.target.value,LBL_MATS[lblCurT],t.mat);t.mat=m});
 $('lblBg').addEventListener('input',e=>lblSet(()=>{T().bg=lblHex(e.target.value,T().bg)},true));
 $('lblFg').addEventListener('input',e=>lblSet(()=>{T().fg=lblHex(e.target.value,'#111111')},true));
 $('lblAutoInk').onchange=e=>lblSet(()=>{T().fg=e.target.checked?'auto':lblInk('neck')});
 $('lblShow').addEventListener('change',e=>{const k=e.target.dataset.k;if(k)lblSet(()=>{T().show[k]=e.target.checked})});
 $('lblPt').onchange=e=>lblSet(()=>{T().pt=lblOne(+e.target.value,LBL_PTS,0)});
 $('lblSym').onchange=e=>lblSet(()=>{T().sym=clamp(+e.target.value||5,3.5,9)});
 const txt=(id,k,max,nl)=>$(id).addEventListener('input',e=>lblSet(s=>{s[k]=lblStr(e.target.value,max,nl)},true));
 txt('lblBrand','brand',40);txt('lblOriginX','originX',40);txt('lblMaker','maker',160,true);txt('lblStyle','style',24);txt('lblBatch','batch',24);txt('lblSize','size',12);txt('lblRn','rn',20);
 txt('lblProd','prod',50);txt('lblColName','colName',30);txt('lblPrice','price',12);txt('lblStory','story',120,true);txt('lblFab','fabName',40);
 [0,1,2].forEach(i=>$('lblFree'+i).addEventListener('input',e=>lblSet(s=>{s.free[i]=lblStr(e.target.value,60)},true)));
 $('lblCodeV').addEventListener('input',e=>lblSet(s=>{s.code.v=lblStr(e.target.value,300)},true));
 $('lblCodeK').onchange=e=>lblSet(s=>{s.code.k=lblOne(e.target.value,['none','qr','ean'],'none')});
 $('lblBFont').onchange=e=>lblSet(s=>{s.bFont=FONT_NAMES.includes(e.target.value)?e.target.value:'Inter'});
 $('lblBBold').onchange=e=>lblSet(s=>{s.bBold=e.target.checked});$('lblBMode').onchange=e=>lblSet(s=>{s.bMode=lblOne(e.target.value,['auto','name','logo','both'],'auto')});
 $('lblFont').onchange=e=>lblSet(s=>{s.font=lblOne(e.target.value,LBL_FONTS,'Inter')});$('lblCodes').onchange=e=>lblSet(s=>{s.codes=e.target.checked});
 $('lblOrigin').onchange=e=>{lblSet(s=>{s.origin=lblOne(e.target.value,['','x',...Object.keys(LBL_CO)],'')});if(e.target.value==='x')$('lblOriginX').focus()};
 $('lblCur').onchange=e=>lblSet(s=>{s.cur=lblOne(e.target.value,LBL_CUR,'')});
 $('lblLogoOpen').onclick=()=>$('lblLogoFile').click();$('lblLogoFile').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';lblLogoFile(f)};
 $('lblLogoDel').onclick=()=>lblSet(s=>{s.logo=''});$('lblLogoUse').onclick=lblLogoLay;$('lblLogoInk').onchange=e=>lblSet(s=>{s.logoInk=e.target.checked});
 /* fibres */
 const cmp=$('lblComp'),rows=()=>[...cmp.querySelectorAll('.lblcrow')].map(r=>[lblOne(r.querySelector('select').value,Object.keys(LBL_FIB),'other'),Math.round(clamp(parseFloat(r.querySelector('input').value)||0,0,100))]);
 cmp.addEventListener('input',e=>{if(e.target.dataset.f==='p')lblSet(s=>{s.comp=rows()},true)});
 cmp.addEventListener('change',e=>{if(e.target.dataset.f==='f'||e.target.dataset.f==='p'){lblSet(s=>{s.comp=rows()});if(e.target.dataset.f==='p')e.target.value=Math.round(clamp(parseFloat(e.target.value)||0,0,100))}});
 cmp.addEventListener('click',e=>{const b=e.target.closest('button[data-f=x]');if(!b)return;const i=+b.parentElement.dataset.i,c=rows();if(c.length<2)return;c.splice(i,1);lblSet(s=>{s.comp=c});const r=cmp.querySelectorAll('.lblcrow');(r[Math.min(i,r.length-1)]||$('lblCompAdd')).querySelector('select,button').focus()});
 $('lblCompAdd').onclick=()=>{const c=lblComp().map(x=>x.slice());if(c.length>=8)return;const used=new Set(c.map(x=>x[0])),f=['elastane','polyester','cotton','viscose','polyamide','other'].find(k=>!used.has(k))||'other';
  c.push([f,Math.max(0,100-lblCompSum(c))]);lblSet(s=>{s.comp=c});const r=cmp.querySelectorAll('.lblcrow');if(r.length)r[r.length-1].querySelector('select').focus()};
 $('lblCompAuto').onclick=()=>lblSet(s=>{s.comp=null});
 /* care */
 $('lblCareAuto').onclick=()=>{lblSet(s=>{s.care=null;s.ex=null});toast('Care worked out again from the fabric and print.')};
 const sy=$('lblSyms'),pick=b=>{const r=b.parentElement,g=r.dataset.g,id=b.dataset.id;lblSet(s=>{s.care={...lblCare(),[g]:id}})};
 sy.addEventListener('click',e=>{const b=e.target.closest('button[role=radio]');if(b)pick(b)});
 sy.addEventListener('keydown',e=>{const b=e.target.closest('button[role=radio]');if(!b||!/^Arrow(Left|Right|Up|Down)$/.test(e.key))return;e.preventDefault();
  const a=[...b.parentElement.children],i=a.indexOf(b),n=a[(i+(/Right|Down/.test(e.key)?1:-1)+a.length)%a.length];pick(n);const g=b.parentElement.dataset.g;
  const nb=$('lblSyms').querySelector(`.lblsyms[data-g="${g}"] button[data-id="${n.dataset.id}"]`);if(nb)nb.focus()});
 $('lblEx').addEventListener('change',e=>{if(!e.target.dataset.e)return;lblSet(s=>{s.ex=[...$('lblEx').querySelectorAll('input:checked')].map(i=>i.dataset.e).filter(x=>LBL_EXI.has(x))})});
 $('lblLangs').addEventListener('click',e=>{const b=e.target.closest('button[data-l]');if(!b)return;const l=b.dataset.l,cur=lblSt().langs;
  if(cur.includes(l)&&cur.length===1){toast('Keep at least one language.');return}lblSet(s=>{const n=new Set(s.langs);if(n.has(l))n.delete(l);else n.add(l);s.langs=LBL_LK.filter(k=>n.has(k))})});
 /* saving */
 $('lblDpi').onchange=e=>lblSet(s=>{s.sheet.dpi=lblOne(+e.target.value,[300,600],600)});
 $('lblPaper').onchange=e=>lblSet(s=>{s.sheet.paper=lblOne(e.target.value,['a4','a3'],'a4')});$('lblCut').onchange=e=>lblSet(s=>{s.sheet.cut=lblOne(e.target.value,['lines','marks','none'],'lines')});
 $('lblBleed').onchange=e=>lblSet(s=>{s.sheet.bleed=lblOne(+e.target.value,[0,2,3],0)});$('lblFoldM').onchange=e=>lblSet(s=>{s.sheet.fold=e.target.checked});
 $('lblTech').onchange=e=>lblSet(s=>{s.tech=e.target.checked});
 const cg=$('lblCGrid'),cread=()=>{const o={};for(const i of cg.querySelectorAll('input')){const z=lblStr(i.dataset.z,12).trim();if(z&&!/^(__proto__|constructor|prototype)$/.test(z))o[z]=Math.round(clamp(parseFloat(i.value)||0,0,5000))}return o};
 cg.addEventListener('input',()=>lblSet(s=>{s.sheet.n=cread()},true));cg.addEventListener('change',e=>{e.target.value=Math.round(clamp(parseFloat(e.target.value)||0,0,5000));lblSet(s=>{s.sheet.n=cread()})});
 $('lblOrd').onclick=()=>{const o=lblOrdCounts();if(!o){toast('This order has no sizes and numbers yet.');return}lblSet(s=>{s.sheet.n=o});const g=$('lblCGrid');if(g.contains(document.activeElement))document.activeElement.blur();lblCountsUI();
  toast(`Filled in ${Object.values(o).reduce((a,b)=>a+b,0)} clothes from the order.`)};
 $('lblPng').onclick=()=>lblSaveOne('png');$('lblSvg').onclick=()=>lblSaveOne('svg');$('lblPdf').onclick=lblSheetPDF;$('lblCancel').onclick=()=>{if(lblJob)lblJob.cancel=true};
 $('lblGap').addEventListener('input',e=>{const v=clamp(+e.target.value||1.5,1,3);$('lblGapO').textContent=v+' cm';lblSet(s=>{s.neckGap=v},true)});
 $('lblNeckPut').onclick=lblNeckPut;
 $('lblZoom').onclick=e=>{lblZ=!lblZ;e.currentTarget.setAttribute('aria-pressed',lblZ);e.currentTarget.textContent=lblZ?'Fit':'Zoom in';$('lblView').classList.toggle('lblz',lblZ);lblDraw()};$('lblNeckFile').onclick=()=>lblSaveOne('neck');
 new ResizeObserver(()=>lblDraw()).observe($('lblCv').parentElement)}
/* keys pressed while focus is outside the open window go back into it */
document.addEventListener('keydown',e=>{const d=$('lblDlg');if(!d||d.hidden||d.contains(e.target))return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();lblClose()}else if(e.key==='Tab'){e.preventDefault();$('lblClose').focus()}},true);
$('lblBtn').onclick=e=>lblOpen(null,e.currentTarget);
/* ---- LBL files: one label (PNG / SVG), the printed neck label (layer or print file), the print sheet (PDF) and the tech-sheet page ---- */
const lblFile=(t,z,ext)=>(LBL_TF[t]+'-'+z).replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').toLowerCase()+'.'+ext;
const lblYield=()=>new Promise(r=>setTimeout(r,0));
function lblLogoP(){const id=lblSt().logo;if(!id||!lblLogoOk(id))return Promise.resolve();return Promise.race([loadAsset(id),new Promise(r=>setTimeout(r,4000))])}
/* the logo is a picture of the project: Save project keeps it (lblUsed, called from the save button) and History keeps it (hvRefs, wrapped here) */
function lblUsed(used){try{const id=S.lbl&&S.lbl.logo;if(id&&lblLogoOk(id))used.add(id)}catch(e){console.error(e)}}
{const h0=hvRefs;hvRefs=function(st){const r=h0(st);try{const id=st&&st.lbl&&st.lbl.logo;if(typeof id==='string'&&/^[\w.:-]{1,64}$/.test(id)&&!r.includes(id))r.push(id)}catch(e){}return r}}
/* before a file: the fonts every word needs, the logo, and the QR library */
async function lblReady(ts,sizes=[lblSize()]){await lblLogoP();const s=lblSt();
 if(s.code.k==='qr'&&s.code.v.trim()&&ts.includes('tag')&&!lblQRLib)try{lblQRLib=await lib('qr')}catch(e){}
 const ls=[];for(const t of ts)for(const z of sizes.slice(0,2))for(const it of lblTexts(lblBuild(t,z).items))ls.push(lblFL(it.font,it.bold,it.italic,it.s));
 ls.push(lblFL(s.font,true,false,sizes.join(' ')));const ok=await kfWait(ls,true);if(!ok)toast('Some fonts are not ready yet, so some letters use a stand-in font.');return ok}
function lblMirror(){return typeof PMV==='object'&&PMV&&PMV.mirror===true}
/* one label: PNG at real size (dots per inch written in the file), SVG at real size, or the printed neck label as a see-through print file */
async function lblSaveOne(kind){const t=kind==='neck'?'neck':lblCurT,s=lblSt(),z=lblSize();await lblReady([t]);const L=lblBuild(t,z);
 if(L.over)toast('Not everything fits on this label; the file shows what fits.');
 if(kind==='svg'){const r=await lblSVG(L,{guides:true});await saveBlob(lblFile(t,z,'svg'),new Blob([r.text],{type:'image/svg+xml'}));
  if(r.miss)setTimeout(()=>toast('The fonts are named in the SVG but could not be put inside it. The printer needs Inter and Cairo, or turn the words into shapes.'),3500);return}
 const dpi=lblDpiFor(L,s.sheet.dpi);let c=lblCanvas(L,dpi);if(kind==='neck'&&lblMirror()){const m=pmMirror(c);c.width=c.height=0;c=m}
 const b=await pngWithDpi(await blobOf(c),dpi);c.width=c.height=0;await saveBlob(lblFile(t,z,'png').replace(/\.png$/,kind==='neck'&&lblMirror()?'-mirrored.png':'.png'),b)}
/* the printed neck label as a picture layer on the back, centred, its top edge the chosen gap below the back neck seam */
async function lblNeckPut(){const s=lblEnsure(),z=lblSize();await lblReady(['neck']);const L=lblBuild('neck',z);if(L.over)toast('Not everything fits on the neck label.');
 const dpi=lblDpiFor(L,600),c=lblCanvas(L,dpi),url=c.toDataURL('image/png');c.width=c.height=0;
 const id=addAsset(url),img=await loadAsset(id);if(!img){toast('The neck label could not be made.');return}
 const g=G.back,px=g&&g.s>0?g.s:8,iw=img.naturalWidth,ih=img.naturalHeight,bw=Math.round(iw*Math.min(1,1600/Math.max(iw,ih)));
 const scale=L.fw/10*px/Math.max(1,bw),y=(g?colY('back'):200)+s.neckGap*px+L.fh/10*px/2;
 const old=S.layers.filter(l=>l.lblNeck);if(old.length){S.layers=S.layers.filter(l=>!l.lblNeck);dirty('back')}
 newLayer({...IMG0,asset:id,side:'back',x:512,y:Math.round(y*10)/10,scale,lblNeck:1});setSide('back');
 toast(g&&g.s>0?(old.length?'The neck label was put back at the back neck.':'The neck label is on the back, under the neck seam. It is printed inside.'):'The neck label is on the back. These clothes have no measured size, so check its size.')}
/* ---- print sheet ---- */
function lblSizeDep(t){const T=lblSt().T[t];return t==='size'||!!T.show.size}
function lblCounts(){const n=lblSt().sheet.n,k=Object.keys(n);if(!k.length)return[[lblSize(),10]];return k.filter(z=>n[z]>0).map(z=>[z,n[z]])}
/* the sizes and numbers of the order (the order module's summary; several shapes are understood) */
function lblOrdCounts(){if(typeof ordSummary!=='function')return null;let r;try{r=ordSummary()}catch(e){return null}const o={};let any=false;
 const add=(z,q)=>{z=lblStr(z==null?'':String(z),12).trim();q=Math.round(+q);if(!z||!Number.isFinite(q)||q<=0||/^(__proto__|constructor|prototype)$/.test(z))return;o[z]=Math.min(5000,(o[z]||0)+q);any=true};
 const fromMap=m=>{for(const k of Object.keys(m).slice(0,40)){const v=m[k];if(typeof v==='number'||typeof v==='string')add(k,v);else if(lblObj(v))add(k,v.qty??v.count??v.n??v.quantity??v.total)}};
 const fromArr=a=>{for(const x of a.slice(0,1000)){if(Array.isArray(x))add(x[0],x[1]);else if(lblObj(x)){if(lblObj(x.sizes))fromMap(x.sizes);else add(x.size??x.sz??x.name,x.qty??x.count??x.n??x.quantity??x.total)}}};
 try{if(Array.isArray(r))fromArr(r);else if(lblObj(r)){for(const k of['sizes','bySize','perSize','counts','qty','size']){const v=r[k];if(lblObj(v)){fromMap(v);if(any)break}else if(Array.isArray(v)){fromArr(v);if(any)break}}
  if(!any)for(const k of['rows','lines','items','list']){if(Array.isArray(r[k]))fromArr(r[k]);if(any)break}}}catch(e){return null}
 return any?o:null}
const lblLatin=s=>String(s).replace(/[^\x20-\x7E\xA0-\xFF]/g,'?');
/* the print sheet: every label at real size. Labels of one kind are put in rows; each row goes on the first page that still has room, so short
   labels fill the space left under long ones. Each kind and size is one picture in the file, used again for every copy. */
async function lblSheetPDF(){if(lblJob)return;const s=lblSt(),ts=LBL_T.filter(t=>s.use[t]),msg=$('lblPdfMsg');
 if(!ts.length){msg.textContent='Pick at least one label to make (the switch under the preview).';return}
 const cs=lblCounts(),tot=cs.reduce((a,c)=>a+c[1],0);if(!tot){msg.textContent='Type how many clothes of each size first.';return}
 const kinds=ts.map(t=>({t,parts:lblSizeDep(t)?cs.map(([z,n])=>({z,n})):[{z:cs[0][0],n:tot}]})),all=kinds.length*tot;
 if(all>5000){msg.textContent=`That is ${all} labels. Make at most 5000 at a time.`;return}
 const job=lblJob={cancel:false},pb=$('lblProgBox'),pr=$('lblProg'),btn=$('lblPdf');pb.hidden=false;pr.value=0;btn.disabled=true;msg.textContent='Getting ready…';
 try{await lblReady(ts,cs.map(c=>c[0]));const J=await lib('pdf'),P=s.sheet.paper==='a3'?[297,420]:[210,297],doc=new J.jsPDF({unit:'mm',format:s.sheet.paper,orientation:'portrait',compress:true});
  const M=10,b=s.sheet.bleed,cut=s.sheet.cut,fm=s.sheet.fold,o=b+1,cap=5,bot=P[1]-M,rows=[],big=[];let gi=0,np=0;
  /* 1. the pictures and the rows of each kind */
  for(const k of kinds){if(job.cancel)break;const pics=[];let L0=null;
   for(const p of k.parts){const L=lblBuild(k.t,p.z);L0=L0||L;const mk=cut==='marks'||fm&&L.geo.folds.length>0,mo=mk?4.5:0;
    if(L.fw+2*b+2*mo>P[0]-2*M||L.fh+2*b+2*mo+cap>P[1]-2*M){big.push(LBL_TN[k.t].toLowerCase());L0=null;break}
    const dpi=lblDpiFor(L,s.sheet.dpi,b),c=lblCanvas(L,dpi,b),data=c.toDataURL('image/png');c.width=c.height=0;pics.push({L,data,al:'lbl'+(gi++),n:p.n,z:p.z});
    pr.value=Math.round(++np/(kinds.length*cs.length)*30);await lblYield();if(job.cancel)break}
   if(!L0||job.cancel)continue;const mk=cut==='marks'||fm&&L0.geo.folds.length>0,mo=mk?4.5:0,gap=mk?8:3,cw=L0.fw+2*b,ch=L0.fh+2*b,per=Math.max(1,Math.floor((P[0]-2*M-2*mo+gap)/(cw+gap))),seq=[];
   for(const p of pics)for(let i=0;i<p.n;i++)seq.push(p);
   const T0=s.T[k.t],capt=`${LBL_TN[k.t]} · ${L0.fw} × ${L0.fh} mm${L0.fw!==T0.w||L0.fh!==T0.h?' flat ('+T0.w+' × '+T0.h+' mm once folded)':''} · ${seq.length} pcs`+(lblSizeDep(k.t)&&pics.length>1?': '+pics.map(p=>p.z+' × '+p.n).join(', '):lblSizeDep(k.t)?' · size '+pics[0].z:'');
   for(let i=0;i<seq.length;i+=per)rows.push({t:k.t,capt,cells:seq.slice(i,i+per),cw,ch,gap,mo,L:L0})}
  if(job.cancel){msg.textContent='Stopped. Nothing was saved.';return}
  if(!rows.length){msg.textContent=`The ${big.join(' and the ')} is bigger than the paper. Pick A3 or a smaller label.`;return}
  /* 2. each row on the first page with room for it */
  const pages=[];for(const r of rows){let pg=null,need=0;for(const q of pages){need=(q.last!==r.t?cap:0)+2*r.mo+r.ch;if(q.y+need<=bot+1e-6){pg=q;break}}
   if(!pg){pg={y:M,last:null,rows:[]};pages.push(pg);need=cap+2*r.mo+r.ch}
   const hasCap=pg.last!==r.t;pg.rows.push({r,y:pg.y+(hasCap?cap:0)+r.mo,capY:hasCap?pg.y:-1});pg.y+=need+3;pg.last=r.t}
  /* 3. draw */
  doc.setLineWidth(.1);doc.setDrawColor(0);doc.setTextColor(60);doc.setFont('helvetica','normal');let done=0;const total=rows.reduce((a,r)=>a+r.cells.length,0);
  for(let pi=0;pi<pages.length;pi++){if(pi)doc.addPage(s.sheet.paper,'portrait');
   for(const{r,y,capY}of pages[pi].rows){if(capY>=0){doc.setFontSize(7);doc.text(lblLatin(r.capt),M,capY+3.4)}let x=M+r.mo;const L=r.L;
    for(const c of r.cells){doc.addImage(c.data,'PNG',x,y,r.cw,r.ch,c.al,'FAST');const tx=x+b,ty=y+b;
     if(cut==='lines')doc.rect(tx,ty,L.fw,L.fh,'S');
     else if(cut==='marks')for(const[cx,cy,sx,sy]of[[tx,ty,-1,-1],[tx+L.fw,ty,1,-1],[tx,ty+L.fh,-1,1],[tx+L.fw,ty+L.fh,1,1]]){doc.line(cx+sx*o,cy,cx+sx*(o+3),cy);doc.line(cx,cy+sy*o,cx,cy+sy*(o+3))}
     if(cut!=='none'&&L.geo.hole)doc.circle(tx+L.geo.hole.cx,ty+L.geo.hole.cy,L.geo.hole.r,'S');
     if(fm&&L.geo.folds.length){doc.setLineDashPattern([.8,.6],0);for(const f of L.geo.folds){if(f[1]===f[3]){doc.line(tx-o-3,ty+f[1],tx-o,ty+f[1]);doc.line(tx+L.fw+o,ty+f[1],tx+L.fw+o+3,ty+f[1])}
       else{doc.line(tx+f[0],ty-o-3,tx+f[0],ty-o);doc.line(tx+f[0],ty+L.fh+o,tx+f[0],ty+L.fh+o+3)}}doc.setLineDashPattern([],0)}
     x+=r.cw+r.gap;done++;if(done%40===0){pr.value=30+Math.round(done/total*70);msg.textContent=`Making the PDF: ${done} of ${total} labels…`;await lblYield();if(job.cancel)break}}
    if(job.cancel)break}
   if(job.cancel)break;
   /* foot of the page: a bar to check the print size with a ruler */
   const fy=P[1]-5.2;doc.setFontSize(6.5);doc.line(M,fy,M+50,fy);for(let i=0;i<=5;i++)doc.line(M+i*10,fy-1.2,M+i*10,fy);
   doc.text(lblLatin(`This bar is 50 mm long when the page is printed at 100% (actual size). Dashed marks: fold.  Page ${pi+1} of ${pages.length}`),M+53,fy)}
  if(job.cancel){msg.textContent='Stopped. Nothing was saved.';return}
  pr.value=100;msg.textContent=`Saving ${done} labels on ${pages.length} page${pages.length>1?'s':''}…`;await lblYield();
  const kd=(kindLabel(S.type)||'clothes').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').toLowerCase()||'clothes';
  await saveBlob(`labels-${kd}-${s.sheet.paper}.pdf`,doc.output('blob'));
  msg.textContent=`${done} labels on ${pages.length} page${pages.length>1?'s':''}. Print at 100% (actual size), not “fit to page”.`+(big.length?` Left out: the ${big.join(' and the ')} (bigger than the paper).`:'')}
 catch(e){console.error(e);msg.textContent='The PDF could not be made. '+(String(e&&e.message||'').includes('lib')?'The PDF part of the app could not load. Check the connection and try again.':'Try fewer labels or 300 dots per inch.')}
 finally{if(lblJob===job)lblJob=null;pb.hidden=true;btn.disabled=false}}
/* ---- tech sheet: one more page with every label at real size and where it is sewn ---- */
function lblTechPage(ts,n,N){const PW=1754,PH=1240,K=PW/297,F='Inter,Arial,sans-serif',c=cv(PW*2,PH*2),x=c.getContext('2d'),s=lblSt();x.scale(2,2);
 x.fillStyle='#fff';x.fillRect(0,0,PW,PH);const sp=patSpec(),g=garOf(sp),f=fabOf(S.fabric),title=kindLabel(S.type);
 x.fillStyle='#111';x.font=`700 34px ${F}`;x.textAlign='left';x.textBaseline='alphabetic';x.fillText('Tech sheet · labels',60,72);x.font=`18px ${F}`;x.fillStyle='#555';
 x.fillText(`${title} · base size ${sp.size} · fabric ${f?f.name:'—'} · ${new Date().toLocaleDateString()}`,60,102);x.textAlign='right';x.fillText(`page ${n} of ${N}`,PW-60,72);x.textAlign='left';
 x.strokeStyle='#ddd';x.lineWidth=2;x.beginPath();x.moveTo(60,120);x.lineTo(PW-60,120);x.stroke();
 /* the back of the clothes with the labels marked (same fit as drawFlat) */
 const box={x:60,y:170,w:520,h:600};x.font=`600 20px ${F}`;x.fillStyle='#333';x.fillText('Back (labels inside)',80,160);drawFlat(x,g,box,true);
 const mk=maskOf(g),bb=bbox(mk);mk.width=mk.height=0;const fz=Math.min(box.w/bb.w,box.h/bb.h)*.86,ox=box.x+(box.w-bb.w*fz)/2-bb.x*fz,oy=box.y+(box.h-bb.h*fz)/2-bb.y*fz+6,P=(gx,gy)=>[ox+gx*fz,oy+gy*fz];
 const cm=g.s,neckY=g.Y(2*g.k),marks=[],RED='#c8201a';
 const rectAt=(cx,top,wc,hc,dash,lab)=>{const a=P(cx-wc*cm/2,top),b=P(cx+wc*cm/2,top+hc*cm);x.save();x.strokeStyle=RED;x.lineWidth=2;if(dash)x.setLineDash([5,4]);x.fillStyle='rgba(200,32,26,.12)';
  x.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);x.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);x.restore();marks.push([lab,(a[0]+b[0])/2,(a[1]+b[1])/2])};
 const T=s.T,gap=s.neckGap;
 if(s.use.brand)rectAt(512,neckY+gap*cm,T.brand.w/10,T.brand.h/10,false,'1');
 if(s.use.neck)rectAt(512,neckY+gap*cm,T.neck.w/10,T.neck.h/10,true,s.use.brand?'1b':'1');
 if(s.use.size){const bw=s.use.brand?T.brand.w/10:0;rectAt(512+(bw/2+.3+T.size.w/20)*cm,neckY,T.size.w/10,(T.size.h-(T.size.fold==='loop'?0:0))/10,false,'2')}
 if(s.use.care){const yy=g.L-10,AD=g.AD,xs=-g.C/2+(yy-AD)/Math.max(1,g.L-AD)*(g.C/2-g.hemW/2),a=P(512+xs*cm,g.Y(yy)-T.care.w/20*cm),b2=P(512+xs*cm+T.care.h/10*cm,g.Y(yy)+T.care.w/20*cm);
  x.save();x.strokeStyle=RED;x.lineWidth=2;x.setLineDash([5,4]);x.fillStyle='rgba(200,32,26,.12)';x.fillRect(a[0],a[1],b2[0]-a[0],b2[1]-a[1]);x.strokeRect(a[0],a[1],b2[0]-a[0],b2[1]-a[1]);x.restore();
  marks.push(['3',(a[0]+b2[0])/2,(a[1]+b2[1])/2]);const h1=P(512-g.hemW/2*cm,g.Y(g.L)),h0=P(512+xs*cm,g.Y(yy));x.save();x.strokeStyle=RED;x.fillStyle=RED;x.lineWidth=1.4;
  x.beginPath();x.moveTo(h0[0]-26,h0[1]);x.lineTo(h0[0]-26,h1[1]);x.stroke();x.font=`700 15px ${F}`;x.textAlign='right';x.fillText('10 cm',h0[0]-32,(h0[1]+h1[1])/2+5);x.restore()}
 for(const[l,mx,my]of marks){x.save();x.beginPath();x.arc(mx,my,13,0,7);x.fillStyle='#fff';x.fill();x.strokeStyle=RED;x.lineWidth=2;x.stroke();x.fillStyle=RED;x.font=`700 14px ${F}`;x.textAlign='center';x.textBaseline='middle';x.fillText(l,mx,my+.5);x.restore()}
 /* where each label goes */
 const notes=[];if(s.use.brand)notes.push(`1  Brand label: centred on the back, inside; top edge ${gap} cm below the back neck seam. ${LBL_FOLDN[T.brand.fold]}.`);
 if(s.use.neck)notes.push(`${s.use.brand?'1b':'1'}  Printed neck label: printed inside the back, centred; top edge ${gap} cm below the back neck seam. One ink colour.`);
 if(s.use.size)notes.push('2  Size label: sewn into the back neck seam, next to the brand label.');
 if(s.use.care)notes.push('3  Care label: sewn into the left side seam (left when worn), about 10 cm above the hem, words facing the inside.');
 if(s.use.tag)notes.push('Hang tag: on a tag pin or string through the brand label or the left underarm seam.');
 x.font=`16px ${F}`;x.fillStyle='#222';let ny=800;const wrap=(t,w)=>{const ws=t.split(' '),o=[];let l='';for(const q of ws){const z=l?l+' '+q:q;if(x.measureText(z).width>w&&l){o.push(l);l=q}else l=z}if(l)o.push(l);return o};
 for(const t of notes){for(const l of wrap(t,520)){x.fillText(l,60,ny);ny+=22}ny+=6}
 /* every label at real size */
 const L0=ts.map(t=>lblBuild(t,lblSize())),ax=640,ay=150,aw=PW-60-ax,ah=PH-90-ay,gp=8*K;
 const pack=k=>{let px=0,py=0,rh=0;const pos=[];for(const L of L0){const w=L.fw*K*k,h=L.fh*K*k+40;if(px>0&&px+w>aw){px=0;py+=rh+gp;rh=0}pos.push([px,py]);px+=Math.max(w,170)+gp;rh=Math.max(rh,h)}return{pos,hh:py+rh}};
 let kk=1,pk=pack(1);while(pk.hh>ah&&kk>.3){kk=Math.round((kk-.05)*100)/100;pk=pack(kk)}
 L0.forEach((L,i)=>{const[px,py]=pk.pos[i],X0=ax+px,Y0=ay+py,t=L.t,TT=T[t];x.fillStyle='#111';x.font=`700 15px ${F}`;x.textAlign='left';
  const no=t==='brand'?'1':t==='neck'?(s.use.brand?'1b':'1'):t==='size'?'2':t==='care'?'3':'';x.fillText((no?no+'  ':'')+LBL_TN[t],X0,Y0+14);
  x.font=`13px ${F}`;x.fillStyle='#555';x.fillText(`${TT.w} × ${TT.h} mm · ${LBL_MATN[TT.mat]}${TT.fold!=='none'?' · '+TT.fold+' fold':''}`,X0,Y0+32);
  x.save();x.translate(X0,Y0+40);const k2=K*kk;if(L.bg!=='none'){x.fillStyle=L.bg;x.fillRect(0,0,L.fw*k2,L.fh*k2)}else{x.fillStyle=/^#[0-9a-f]{6}$/i.test(S.color)?S.color:'#777';x.fillRect(0,0,L.fw*k2,L.fh*k2)}
  lblItems(x,L.items,k2);lblGuides(x,L,k2);x.strokeStyle='#888';x.lineWidth=.6;x.strokeRect(0,0,L.fw*k2,L.fh*k2);x.restore()});
 x.font=`14px ${F}`;x.fillStyle=kk<1?RED:'#555';x.textAlign='left';
 x.fillText(kk<1?`The labels are shown at ${Math.round(kk*100)}% to fit this page. Use the label files for real size.`:'Labels at real size (1:1). Red dashes: fold. Grey stripes: sewn into the seam.',ax,PH-62);
 const bx=PW-60-50*K,by=PH-48;x.strokeStyle='#111';x.lineWidth=1.5;x.beginPath();x.moveTo(bx,by);x.lineTo(bx+50*K,by);for(let i=0;i<=5;i++){x.moveTo(bx+i*10*K,by-6);x.lineTo(bx+i*10*K,by+(i%5?0:6))}x.stroke();
 x.font=`13px ${F}`;x.fillStyle='#555';x.textAlign='right';x.fillText('This bar is 50 mm when printed at 100%',bx-10,by+5);x.textAlign='left';
 return c}
async function lblTechAdd(doc){const s=S.lbl;if(!s||!s.tech)return;const ts=LBL_T.filter(t=>s.use[t]);if(!ts.length)return;await lblReady(ts);
 const N=doc.getNumberOfPages()+1,c=lblTechPage(ts,N,N);doc.addPage('a4','landscape');doc.addImage(c,'PNG',0,0,297,210,undefined,'FAST');c.width=c.height=0;
 /* the first two pages say "page n of 2": write the new count over it */
 for(let i=1;i<=Math.min(2,N-1);i++){doc.setPage(i);doc.setFillColor(255,255,255);doc.rect(258,8.4,30,5,'F');doc.setFont('helvetica','normal');doc.setFontSize(8.6);doc.setTextColor(85,85,85);doc.text(`page ${i} of ${N}`,286.84,12.19,{align:'right'})}
 doc.setPage(N)}
