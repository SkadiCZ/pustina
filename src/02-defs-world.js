/* ================= bloky, předměty, recepty ================= */
const PLANKS=1,STONEW=2,REINF=3,SPIKES=4,FIRE=5,BRICK=6,PLASTER=7,FLOOR=8,ROOF=9,GLASS=10,CRATE=11,CONCRETE=12,FRAME=13,DOOR=14,DOORT=15,BEDROLL=16,TORCH=17,CABINET=18,FRIDGE=19,TRASH=20,SCAF=21,SANDB=22,PALIS=23,GABION=24,WIRE=25,CAMP=26;
const BLK={
 1:{n:'Dřevěný blok',tex:'planks',hard:2,hp:10,tool:'axe',drop:[[100,2]],d:'Základní stavební blok. Zombík ho prokouše zhruba za 10 s.'},
 2:{n:'Kamenná zeď',tex:'stonewall',hard:4,hp:22,tool:'pick',drop:[[101,3]],d:'Pevná zeď na první krvavý měsíc.'},
 3:{n:'Železobeton',tex:'steel',hard:9,hp:60,tool:'pick',drop:[[104,1],[101,2]],d:'Nejodolnější blok. Horda se jím prokouše jen stěží.'},
 4:{n:'Dřevěné bodce',kind:'spikes',solid:false,hard:1,hp:14,tool:'axe',drop:[[100,1]],d:'Polož před zeď. Zraňují a zpomalují zombíky, časem se rozlámou.'},
 5:{n:'Táborák',kind:'fire',solid:false,hard:1,hp:6,drop:[[101,3]],d:'Polož a stůj u něj – odemkne vaření a převaření vody.'},
 6:{n:'Cihlová zeď',tex:'brick',hard:4,hp:20,tool:'pick',drop:[[101,2]]},
 7:{n:'Omítnutá zeď',tex:'plaster',hard:3,hp:15,tool:'pick',drop:[[101,1]]},
 8:{n:'Podlaha',tex:'floor',hard:2,hp:9,tool:'axe',drop:[[100,1]]},
 9:{n:'Střecha',tex:'roof',hard:2,hp:9,tool:'axe',drop:[[100,1]],h:.3},
 10:{n:'Okno',tex:'glass',hard:.3,hp:1,drop:[],glass:true},
 11:{n:'Bedna se zásobami',tex:'crate',hard:1.2,hp:4,tool:'axe',loot:'crate',size:.86},
 12:{n:'Beton',tex:'concrete',hard:6,hp:32,tool:'pick',drop:[[101,2]],d:'Pevný blok. Vylepšíš ho kladivem na železobeton.'},
 13:{n:'Dřevěná kostra',tex:'frame',hard:1,hp:4,tool:'axe',drop:[[100,1]],cutout:true,d:'Levný základ stavby. Kladivem (pravé tlačítko) ho vylepšíš na dřevo → kámen → beton → ocel.'},
 14:{n:'Dřevěné dveře',kind:'door',hard:2,hp:14,tool:'axe',drop:[[100,3]],d:'Postav do zdi. Klávesou E otevřeš a zavřeš. Zombíci je umí prokousat.'},
 15:{n:'Dřevěné dveře',kind:'doortop',hard:2,hp:14,tool:'axe',drop:[]},
 16:{n:'Spací pytel',kind:'bedroll',solid:false,hard:.6,hp:3,drop:[[102,4]],d:'Polož ho a po smrti se oživíš tady.'},
 17:{n:'Pochodeň',kind:'torch',solid:false,hard:.3,hp:2,drop:[[17,1]],d:'Svítí v noci. Polož ji na zem nebo na blok.'},
 18:{n:'Kuchyňská skříňka',tex:'cabinet',hard:2,hp:8,tool:'axe',drop:[[100,2]],loot:'kitchen',size:.92,search:1},
 19:{n:'Lednice',tex:'fridge',hard:4,hp:14,tool:'pick',drop:[[104,2]],loot:'fridge',size:.92,search:1},
 20:{n:'Pytel s odpadky',kind:'bag',solid:false,hard:.4,hp:1,drop:[],loot:'trash',search:1},
 // stavby z kola staveb (08-build.js)
 21:{n:'Lešení',tex:'scaff',cutout:true,hard:1,hp:6,tool:'axe',drop:[],d:'Staveniště. Dostav ho kladivem (levé tlačítko).'},
 22:{n:'Pytle s pískem',tex:'sandbag',hard:2,hp:18,tool:'shovel',drop:[[103,1]]},
 23:{n:'Palisáda',tex:'palis',hard:2.5,hp:16,tool:'axe',drop:[[100,2]]},
 24:{n:'Gabion',tex:'gabion',hard:4,hp:30,tool:'pick',drop:[[101,2]]},
 25:{n:'Ostnatý drát',kind:'wire',solid:false,hard:.8,hp:12,drop:[[104,1]],d:'Zpomalí a poraní zombíky, kteří jím projdou.'},
 26:{n:'Stavební tábor',tex:'camp',size:.92,hard:2,hp:60,tool:'axe',drop:[[26,1]],d:'Polož ho a kolem vznikne stavební zóna (14 m). E otevře zásoby. Velké stavby z kola staveb jdou jen v zóně. V noci po něm jdou zombíci – když ho zničí, zásoby zmizí.'},
};
const UPG={13:[PLANKS,[[100,4]]],1:[STONEW,[[101,4],[103,2]]],2:[CONCRETE,[[101,4],[103,3]]],12:[REINF,[[104,3]]]};
const REPMAT={13:100,1:100,2:101,12:101,3:104,14:100,15:100,6:101,7:101,8:100,9:100,22:103,23:100,24:101,25:104,26:100};
const LOOT={crate:[[113,1,24],[112,1,20],[110,2,14],[109,1,16],[104,2,16],[118,4,10],[105,3,8],[114,1,3],[119,1,2],[107,1,6],[17,3,8],[121,1,2],[124,1,1],[123,8,12]],
 kitchen:[[113,1,30],[110,2,24],[112,1,18],[105,2,10],[107,1,6],[17,2,6]],fridge:[[112,2,30],[113,1,20],[106,2,14],[108,1,6],[111,1,10]],
 trash:[[102,3,26],[123,3,5],[110,1,20],[104,1,18],[100,2,14],[113,1,6],[109,1,6]]};
for(const k in BLK){const b=BLK[k];b.kind=b.kind||'cube';if(b.solid===undefined)b.solid=true}
const IT={
 1:{n:BLK[1].n,place:1,stack:99,d:BLK[1].d},2:{n:BLK[2].n,place:2,stack:99,d:BLK[2].d},3:{n:BLK[3].n,place:3,stack:99,d:BLK[3].d},
 4:{n:BLK[4].n,place:4,stack:99,d:BLK[4].d},5:{n:BLK[5].n,place:5,stack:10,d:BLK[5].d},12:{n:BLK[12].n,place:12,stack:99,d:BLK[12].d},
 13:{n:BLK[13].n,place:13,stack:99,d:BLK[13].d},26:{n:BLK[26].n,place:26,stack:1,d:BLK[26].d},14:{n:BLK[14].n,place:14,stack:10,d:BLK[14].d},16:{n:BLK[16].n,place:16,stack:5,d:BLK[16].d},17:{n:BLK[17].n,place:17,stack:50,d:BLK[17].d},
 100:{n:'Dřevo',stack:200,d:'Z kácení stromů. Na nástroje, bloky a oheň.'},
 101:{n:'Kámen',stack:200,d:'Z balvanů a skal. Krumpáč ho těží rychleji.'},
 102:{n:'Rostlinné vlákno',stack:200,d:'Sbírej trávu levým tlačítkem. Na obvazy, luk a nástroje.'},
 103:{n:'Hlína',stack:200,terrain:1,d:'Pravým tlačítkem ji nasypeš zpět do terénu.'},
 104:{n:'Železo',stack:200,d:'Z rudy, vraků aut a beden.'},
 105:{n:'Bobule',stack:50,food:6,water:3,d:'Trochu zasytí.'},
 106:{n:'Syrové maso',stack:50,food:10,hp:-6,d:'Syrové škodí. Opeč ho u táboráku.'},
 107:{n:'Opečené maso',stack:50,food:30,d:'Pořádné jídlo.'},
 108:{n:'Guláš',stack:20,food:50,water:8,d:'Maso s bobulemi. Nejlepší jídlo v pustině.'},
 109:{n:'Obvaz',stack:20,hp:30,d:'Vyléčí 30 zdraví.'},
 110:{n:'Prázdná sklenice',stack:50,d:'U vody stiskni F a nabereš kalnou vodu.'},
 111:{n:'Kalná voda',stack:50,water:16,hp:-8,d:'Pitím riskuješ nemoc. Převař ji u táboráku.'},
 112:{n:'Převařená voda',stack:50,water:40,d:'Bezpečná voda.'},
 113:{n:'Konzerva',stack:50,food:30,water:8,d:'Fazole z doby před koncem.'},
 114:{n:'Kamenná sekyra',stack:1,tool:{axe:2.5,pick:1.8},dmg:6,d:'Káceč stromů i těžba kamene. Poškození 6.',model:'axe'},
 115:{n:'Kamenná lopata',stack:1,tool:{shovel:3.5},dmg:5,d:'Rychlé kopání hlíny a písku.',model:'shovel'},
 116:{n:'Dřevěný kyj',stack:1,dmg:11,d:'Silné údery do hlavy. Poškození 11.',model:'club'},
 117:{n:'Luk',stack:1,bow:1,d:'Drž levé tlačítko pro natažení. Pravé tlačítko míří. Střely do hlavy zabíjí.',model:'bow'},
 118:{n:'Kamenný šíp',stack:99,d:'Střelivo do luku.'},
 119:{n:'Železná mačeta',stack:1,dmg:18,tool:{axe:1.5},d:'Rychlá a ostrá. Poškození 18.',model:'machete'},
 120:{n:'Železný krumpáč',stack:1,tool:{pick:5,shovel:1.5},dmg:8,d:'5× rychlejší na kámen, rudu a beton.',model:'pick'},
 122:{n:'Pistole',stack:1,gun:{mag:12,dmg:26,cd:.18,reload:1.5,spread:.028,range:90},model:'pistol',d:'Levé tlačítko střílí, pravé míří, R přebíjí. Zásobník na 12 nábojů. Výstřel přiláká zombíky z daleka.'},
 123:{n:'Náboj 9 mm',stack:200,d:'Střelivo do pistole. Najdeš ho v bednách a odpadcích, nebo vyrobíš u ohně.'},
 121:{n:'Kamenné kladivo',stack:1,hammer:1,dmg:7,d:'Levé tlačítko opravuje a dostavuje, držení pravého vylepšuje bloky. Q = kolo staveb (pytle, drát, bodce). Poškození 7.',model:'hammer'},
 124:{n:'Železné kladivo',stack:1,hammer:2,dmg:9,d:'Staví a vylepšuje rychleji. V zóně tábora odemkne palisády, bránu a gabiony. Poškození 9.',model:'hammer'},
 125:{n:'Stavební kladivo',stack:1,hammer:3,dmg:11,d:'Nejrychlejší stavění. V zóně tábora odemkne betonové zdi. Poškození 11.',model:'hammer'},
};
const RECIPES=[
 {o:114,n:1,i:[[101,3],[100,2],[102,2]]},{o:115,n:1,i:[[101,3],[100,3],[102,2]]},{o:116,n:1,i:[[100,4]]},
 {o:117,n:1,i:[[100,4],[102,6]]},{o:118,n:6,i:[[100,1],[101,2],[102,1]]},{o:109,n:1,i:[[102,4]]},
 {o:121,n:1,i:[[100,3],[101,3],[102,2]]},{o:26,n:1,i:[[100,12],[101,8],[102,6]]},{o:124,n:1,i:[[104,4],[100,2]]},{o:125,n:1,i:[[104,10],[100,3],[102,4]],fire:1},{o:13,n:1,i:[[100,2]]},{o:14,n:1,i:[[100,6]]},{o:4,n:2,i:[[100,4]]},{o:5,n:1,i:[[101,6],[100,3]]},
 {o:17,n:2,i:[[100,1],[102,1]]},{o:123,n:4,i:[[104,1],[101,2]],fire:1},{o:119,n:1,i:[[104,4],[100,1]]},{o:120,n:1,i:[[104,5],[100,2]]},
 {o:107,n:1,i:[[106,1]],fire:1},{o:108,n:1,i:[[106,1],[105,3]],fire:1},{o:112,n:1,i:[[111,1]],fire:1},
];
const ICON={},ICANV={};
function drawIcon(id){
 const c=mkCanvas(64),g=c.getContext('2d');const b=BLK[id];
 if(b&&b.kind==='cube'){const t=TEXC[b.tex],F=(tr,dk)=>{g.save();g.setTransform(...tr);g.drawImage(t,0,0,t.width,t.height,0,0,16,16);if(dk){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(0,0,0,${dk})`;g.fillRect(0,0,16,16)}g.restore()};
  F([2,1,-2,1,32,0],0);F([2,1,0,2,0,16],.2);F([2,-1,0,2,32,32],.42);return c}
 g.scale(2,2);
 const L=(w,col,pts)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.stroke()};
 const O=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()};
 const poly=(col,pts)=>{g.fillStyle=col;g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fill()};
 const jar=(fill)=>{g.fillStyle='rgba(200,225,235,.35)';g.fillRect(9,8,14,21);g.fillStyle='#8a8f96';g.fillRect(10,5,12,4);if(fill){g.fillStyle=fill;g.fillRect(10,14,12,14)}g.fillStyle='rgba(255,255,255,.55)';g.fillRect(11,11,2,15)};
 switch(id){
  case 4:for(const x of[7,13,19,25]){poly('#8a6440',[[x-2.5,28],[x+2.5,28],[x+1,8],[x,4],[x-1,8]])}g.fillStyle='#5a3e24';g.fillRect(4,20,25,3);break;
  case 5:O(16,24,12,4,'#555');for(const a of[0,1.2,2.4,3.6,4.8])O(16+Math.cos(a)*10,24+Math.sin(a)*3.5,3.5,2.5,'#8a8a88');L(3,'#5e3e22',[[8,25],[24,19]]);L(3,'#6e4b2b',[[9,19],[24,25]]);poly('#ffb43c',[[16,4],[22,18],[19,22],[13,22],[10,18]]);poly('#fff1a8',[[16,11],[19,19],[13,19]]);break;
  case 100:for(const [y,c] of[[22,'#7a5532'],[15,'#86603a'],[8,'#6e4b2b']]){g.fillStyle=c;g.fillRect(5,y,20,6);O(25,y+3,3,3,'#c9a46c');O(25,y+3,1.5,1.5,'#8a6a40')}break;
  case 101:O(12,20,8,6,'#7d7b78');O(21,22,7,5,'#94918c');O(17,13,6,5,'#6c6a66');O(11,18,3,1.5,'#aaa');break;
  case 102:['#6f9a3a','#8ab24a','#5a7f2e','#a2a85a'].forEach((c,i)=>L(2,c,[[9+i*4,29],[11+i*3,16],[7+i*5,5]]));L(2,'#c9b98a',[[8,22],[24,20]]);break;
  case 103:poly('#6b4a30',[[3,27],[29,27],[22,12],[11,10]]);O(14,14,5,3,'#82603e');O(20,20,2,1.5,'#4a3220');break;
  case 104:poly('#6d737a',[[4,24],[16,26],[18,18],[7,16]]);poly('#8d4a24',[[14,14],[27,16],[25,24],[17,22]]);L(2,'#aab0b8',[[6,9],[20,6]]);break;
  case 105:O(19,7,5,2.5,'#5c8f34');O(11,19,5,5,'#b0202c');O(21,19,5,5,'#c42a36');O(16,25,5,5,'#a01c28');O(10,17,1.5,1.5,'#f08a90');break;
  case 106:case 107:{const m=id===106?'#c0485a':'#86461f',f=id===106?'#f0b0b4':'#c9894a';L(4,'#eee3cc',[[20,12],[27,5]]);O(27,4,2.6,2.6,'#eee3cc');O(13,19,11,9,m);O(11,16,5,3,f);break}
  case 108:O(16,20,13,7,'#c8c2b4');O(16,18,11,4.5,'#7a3a18');O(12,17,2,1.5,'#b0202c');O(19,18,2,1.5,'#a0582a');break;
  case 109:g.save();g.translate(16,16);g.rotate(-.6);g.fillStyle='#ece8e0';g.fillRect(-12,-6,24,12);g.fillStyle='#c8242b';g.fillRect(-2,-5,4,10);g.fillRect(-5,-2,10,4);g.restore();break;
  case 110:jar(null);break;case 111:jar('#7b6a3a');break;case 112:jar('#5a9ad8');break;
  case 113:g.fillStyle='#8d949c';g.fillRect(8,7,16,20);O(16,27,8,3,'#6d737a');O(16,7,8,3,'#b8bec6');g.fillStyle='#b8323a';g.fillRect(8,12,16,10);g.fillStyle='#f0e6d0';g.fillRect(12,15,8,4);break;
  case 114:L(3,'#6e4b2b',[[9,28],[20,6]]);poly('#8c8c90',[[15,5],[28,3],[27,16],[19,12]]);L(2,'#c9b98a',[[16,9],[21,10]]);break;
  case 115:L(3,'#6e4b2b',[[22,4],[12,20]]);poly('#8c8c90',[[8,17],[16,23],[10,31],[3,26]]);break;
  case 116:L(4,'#5e3e22',[[7,28],[15,17]]);L(8,'#8a5e36',[[15,17],[24,7]]);O(24,7,4.5,4.5,'#8a5e36');g.fillStyle='#c8c8c8';g.fillRect(19,9,2,2);g.fillRect(22,12,2,2);break;
  case 117:g.strokeStyle='#7a5532';g.lineWidth=3;g.beginPath();g.arc(4,16,20,-1.1,1.1);g.stroke();L(1,'#ddd',[[13,-1],[13,33]]);break;
  case 118:L(2,'#9a7a4a',[[6,26],[24,8]]);poly('#777',[[24,8],[29,3],[26,10]]);L(2,'#d8d0c0',[[6,26],[4,22]]);L(2,'#d8d0c0',[[6,26],[10,28]]);break;
  case 119:L(4,'#2b2b2f',[[6,28],[11,22]]);poly('#c9d0d8',[[11,21],[26,4],[28,7],[14,24]]);L(1,'#fff',[[13,20],[26,5]]);break;
  case 120:L(3,'#6e4b2b',[[8,28],[21,9]]);L(4,'#c9d0d8',[[5,11],[13,6],[21,6],[28,12]]);break;
  case 121:case 124:case 125:{const hd=id===121?['#8c8c90','#6c6c70']:id===124?['#5d636b','#3e434a']:['#c9a227','#3a3d42'];L(3,id===125?'#2b2b2f':'#6e4b2b',[[9,29],[19,9]]);g.save();g.translate(19,8);g.rotate(.45);g.fillStyle=hd[0];g.fillRect(-8,-4,16,8);g.fillStyle=hd[1];g.fillRect(4,-4,4,8);g.restore();break}
  case 25:g.strokeStyle='#8d918f';g.lineWidth=1.3;for(let k=0;k<7;k++){g.beginPath();g.ellipse(6+k*3.3,18,3.2,8,.25,0,6.3);g.stroke()}L(2,'#5e3e22',[[4,29],[4,9]]);L(2,'#5e3e22',[[28,29],[28,9]]);break;
  case 122:g.save();g.translate(16,16);g.rotate(-.12);poly('#2b2d30',[[-13,-9],[12,-9],[12,-2],[-13,-2]]);g.fillStyle='#4a4d52';g.fillRect(-12,-8,23,1.5);g.fillStyle='#111';g.fillRect(10,-7,2,3);
   poly('#1e1f21',[[-12,-2],[6,-2],[6,1],[-1,1],[-3,11],[-11,11],[-9,1],[-12,1]]);g.strokeStyle='#1e1f21';g.lineWidth=1.6;g.beginPath();g.arc(1,2,3.2,0,Math.PI);g.stroke();
   g.fillStyle='#3a3c40';for(let k=0;k<4;k++)g.fillRect(-10+k*1.3,1+k*2.2,4.5,.8);g.restore();break;
  case 123:for(const [x,y] of[[9,10],[16,13],[23,10],[12,20],[20,21]]){g.fillStyle='#b8903a';g.fillRect(x-2.5,y,5,8);g.fillStyle='#8a6a2a';g.fillRect(x-2.5,y+7,5,1.5);g.fillStyle='#9a6a3a';g.beginPath();g.moveTo(x-2.5,y);g.quadraticCurveTo(x,y-6,x+2.5,y);g.fill();g.fillStyle='rgba(255,240,200,.45)';g.fillRect(x-1.6,y+1,1,6)}break;
  case 14:g.fillStyle='#6a4a2c';g.fillRect(9,2,14,28);g.strokeStyle='#3a2614';g.lineWidth=1.5;g.strokeRect(11,4,10,10);g.strokeRect(11,16,10,12);O(20,16,1.3,1.3,'#d8c890');break;
  case 16:poly('#556b3a',[[3,22],[29,14],[29,20],[3,28]]);O(25,15,4,2.5,'#7a8a5a');L(1,'#3a4a2a',[[8,22],[26,17]]);break;
  case 17:L(3,'#6e4b2b',[[16,30],[16,12]]);O(16,9,4.5,6,'#ff9a30');O(16,10,2.2,3.5,'#ffe9a0');break;
  case 20:O(16,19,11,9,'#1a1b1d');O(12,15,3,2,'#3a3d42');L(2,'#1a1b1d',[[16,10],[14,5]]);L(2,'#1a1b1d',[[16,10],[19,5]]);break;
 }
 return c;
}
function genIcons(){for(const k in IT){ICANV[k]=drawIcon(+k);ICON[k]=ICANV[k].toDataURL()}}

/* ================= svět: hustota terénu + bloky + objekty ================= */
const CS=16,WC=24,WX=CS*WC,WZ=WX,WH=64,SEA=18.6;
const GX=WX+1,GZ=WZ+1;
const dens=new Float32Array(GX*GZ*WH),gmat=new Uint8Array(GX*GZ*WH);
const HT=new Float32Array(GX*GZ),ROADM=new Uint8Array(GX*GZ),RESV=new Uint8Array(GX*GZ),ROADD=new Float32Array(GX*GZ),FIELD=new Uint8Array(GX*GZ);
const M_GRASS=1,M_DIRT=2,M_ROCK=3,M_SAND=4,M_ROAD=5;
const gi=(x,y,z)=>(y*GZ+z)*GX+x;
function D(x,y,z){if(y<0)return 1;if(y>=WH)return -1;if(x<0)x=0;else if(x>WX)x=WX;if(z<0)z=0;else if(z>WZ)z=WZ;return dens[(y*GZ+z)*GX+x]}
const blk=new Uint8Array(WX*WZ*WH);const bi=(x,y,z)=>(y*WZ+z)*WX+x;
function B(x,y,z){if(x<0||z<0||x>=WX||z>=WZ||y<0||y>=WH)return 0;return blk[(y*WZ+z)*WX+x]}
function densAt(x,y,z){const x0=Math.floor(x),y0=Math.floor(y),z0=Math.floor(z),fx=x-x0,fy=y-y0,fz=z-z0;
 const c00=D(x0,y0,z0)*(1-fx)+D(x0+1,y0,z0)*fx,c10=D(x0,y0+1,z0)*(1-fx)+D(x0+1,y0+1,z0)*fx,c01=D(x0,y0,z0+1)*(1-fx)+D(x0+1,y0,z0+1)*fx,c11=D(x0,y0+1,z0+1)*(1-fx)+D(x0+1,y0+1,z0+1)*fx;
 return(c00*(1-fy)+c10*fy)*(1-fz)+(c01*(1-fy)+c11*fy)*fz}
function hAt(x,z){x=clamp(x,0,WX-.001);z=clamp(z,0,WZ-.001);const x0=Math.floor(x),z0=Math.floor(z),fx=x-x0,fz=z-z0,i=z0*GX+x0;return(HT[i]*(1-fx)+HT[i+1]*fx)*(1-fz)+(HT[i+GX]*(1-fx)+HT[i+GX+1]*fx)*fz}
let objs=[],ogrid=new Map();
const okey=(cx,cz)=>cx*1000+cz;
function objSolid(x,y,z){const a=ogrid.get(okey(Math.floor(x/4),Math.floor(z/4)));if(!a)return false;
 for(const o of a){if(!o.alive||!o.solid)continue;
  if(o.t==='pine'||o.t==='oak'){if(y>o.y&&y<o.y+o.h&&(x-o.x)**2+(z-o.z)**2<o.r*o.r)return true}
  else if(o.t==='rock'||o.t==='iron'){const dy=(y-o.y)/.75;if((x-o.x)**2+dy*dy+(z-o.z)**2<o.r*o.r)return true}
  else if(o.t==='car'){if(Math.abs(x-o.x)<o.hx&&Math.abs(z-o.z)<o.hz&&y>o.y&&y<o.y+1.45)return true}}
 return false}
function doorKey(x,y,z){return B(x,y,z)===DOORT?bi(x,y-1,z):bi(x,y,z)}
function doorOpenAt(x,y,z){const d=doors.get(doorKey(x,y,z));return!!(d&&d.open)}
function blockSolidAt(b,x,y,z,fy){const d=BLK[b];if(d.kind==='door'||d.kind==='doortop')return!doorOpenAt(x,y,z);return d.solid&&(!d.h||fy<d.h)}
function solidAt(x,y,z){if(x<.3||z<.3||x>WX-.3||z>WZ-.3)return true;const fx=Math.floor(x),fy=Math.floor(y),fz=Math.floor(z),b=B(fx,fy,fz);if(b&&blockSolidAt(b,fx,fy,fz,y-fy))return true;if(densAt(x,y,z)>0)return true;return objSolid(x,y,z)}
function addObj(o){o.id=objs.length;o.alive=true;objs.push(o);const R=o.br||o.r||1;
 for(let cx=Math.floor((o.x-R)/4);cx<=Math.floor((o.x+R)/4);cx++)for(let cz=Math.floor((o.z-R)/4);cz<=Math.floor((o.z+R)/4);cz++){const k=okey(cx,cz);let a=ogrid.get(k);if(!a)ogrid.set(k,a=[]);a.push(o)}return o}
let seed=0,spawn={x:20,y:30,z:80,yaw:-1.57},town={x:192,z:192,h:24.5,R:30},pois=[];// pois = pojmenovaná místa pro mapu
let tufts=[],tuftCell=new Map();const doors=new Map();
const placedBlocks=[];

function genWorld(s){
 seed=s;dens.fill(0);gmat.fill(0);blk.fill(0);ROADM.fill(0);RESV.fill(0);ROADD.fill(99);FIELD.fill(0);pois=[];objs=[];ogrid=new Map();tufts=[];tuftCell=new Map();doors.clear();
 const n1=makeNoise(s),n2=makeNoise(s+11),n3=makeNoise(s+23),n4=makeNoise(s+37),r=rng(s+5);
 for(let z=0;z<=WZ;z++)for(let x=0;x<=WX;x++){
  const e=fbm(n1,x/62,z/62,5),m=fbm(n2,x/150,z/150,2),ri=1-Math.abs(fbm(n3,x/85,z/85,3));
  let h=23+e*10+Math.max(0,m)*17+ri*ri*5-2;const d=Math.min(x,z,WX-x,WZ-z);if(d<20)h+=(20-d)*(20-d)*.09;HT[z*GX+x]=h}
 // město uprostřed mapy
 const C=WX/2,tx=Math.round(C+(r()-.5)*24),tz=Math.round(C+(r()-.5)*24),TR=30;
 const avgH=(cx,cz,R)=>{let a=0,n=0;for(let z=cz-R;z<=cz+R;z+=4)for(let x=cx-R;x<=cx+R;x+=4){a+=HT[clamp(z,0,WZ)*GX+clamp(x,0,WX)];n++}return a/n};
 const th=Math.max(Math.round(avgH(tx,tz,TR)),Math.ceil(SEA+3))+.5;town={x:tx,z:tz,h:th,R:TR};
 const flat=(cx,cz,hx,hz,h,blend)=>{for(let z=Math.max(0,cz-hz-blend);z<=Math.min(WZ,cz+hz+blend);z++)for(let x=Math.max(0,cx-hx-blend);x<=Math.min(WX,cx+hx+blend);x++){
  const dx=Math.max(0,Math.abs(x-cx)-hx),dz=Math.max(0,Math.abs(z-cz)-hz),dd=Math.hypot(dx,dz),w=1-smooth(0,blend,dd);const i=z*GX+x;HT[i]=lerp(HT[i],h,w);if(dd<1)RESV[i]=1}};
 flat(tx,tz,TR+4,TR+4,th,14);
 const zones=[{x:tx,z:tz,R:TR+5}];// místa bez stromů (města, vesnice, benzínka, farma)
 const street=(cx,cz,len,ax)=>{for(let z=Math.max(0,cz-len);z<=Math.min(WZ,cz+len);z++)for(let x=Math.max(0,cx-len);x<=Math.min(WX,cx+len);x++){
  const a=ax!=='z'&&Math.abs(z-cz)<=3&&Math.abs(x-cx)<=len,b=ax!=='x'&&Math.abs(x-cx)<=3&&Math.abs(z-cz)<=len;if(a||b)ROADM[z*GX+x]=1}};
 street(tx,tz,TR+6);pois.push({x:tx,z:tz-TR-4,n:'Městečko'});
 const far=(x,z,d)=>zones.every(q=>Math.hypot(q.x-x,q.z-z)>d+q.R);
 // vesnice (2–3): pár domů podél jedné ulice
 const villages=[];
 for(let t=0;t<600&&villages.length<3;t++){const x=48+(r()*(WX-96))|0,z=48+(r()*(WZ-96))|0;if(!far(x,z,70))continue;
  const h=avgH(x,z,16);if(h<SEA+2.5||h>WH-18)continue;const v={x,z,h:Math.max(Math.round(h),Math.ceil(SEA+3))+.5,R:16,ax:r()<.5?'x':'z'};flat(x,z,v.R+3,v.R+3,v.h,12);
  villages.push(v);zones.push({x,z,R:v.R+4});street(x,z,v.R+5,v.ax);pois.push({x,z:z-v.R-4,n:'Vesnice'})}
 // silnice: plynulý oblouk mezi dvěma místy, výška se vyhladí podél trasy a terén se k ní dorovná (zářez/násep)
 const roads=[];
 function road(ax,az,ah,bx,bz,bh){const L=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/L,nz=(bx-ax)/L,o=(r()-.5)*.35*L,mx=(ax+bx)/2+nx*o,mz=(az+bz)/2+nz*o,n=Math.ceil(L),pts=[];
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,x=u*u*ax+2*u*t*mx+t*t*bx,z=u*u*az+2*u*t*mz+t*t*bz;pts.push({x,z,h:hAt(x,z)})}
  for(let pass=0;pass<3;pass++){const hs=pts.map(p=>p.h);for(let i=0;i<pts.length;i++){let a=0,c=0;for(let j=Math.max(0,i-12);j<=Math.min(pts.length-1,i+12);j++){a+=hs[j];c++}pts[i].h=a/c}}
  pts.forEach((p,i)=>{const e=Math.min(1,i/18),f=Math.min(1,(pts.length-1-i)/18);p.h=Math.max(SEA+1.6,lerp(ah,lerp(bh,p.h,f),e))});
  const BH=new Float32Array(GX*GZ).fill(NaN),BD=new Float32Array(GX*GZ).fill(99);
  for(const p of pts)for(let z=Math.max(0,Math.floor(p.z-9));z<=Math.min(WZ,Math.ceil(p.z+9));z++)for(let x=Math.max(0,Math.floor(p.x-9));x<=Math.min(WX,Math.ceil(p.x+9));x++){
   const i=z*GX+x,d=Math.hypot(x-p.x,z-p.z);if(d<BD[i]){BD[i]=d;BH[i]=p.h}}
  for(let i=0;i<BD.length;i++){const d=BD[i];if(d>9)continue;if(d<ROADD[i])ROADD[i]=d;if(d<=2.6)ROADM[i]=1;if(!RESV[i])HT[i]=lerp(HT[i],BH[i],1-smooth(3,9,d))}
  roads.push(pts);return pts}
 for(const v of villages)road(v.x,v.z,v.h,tx,tz,th);
 const nearRoad=(x,z,d)=>ROADD[clamp(Math.round(z),0,WZ)*GX+clamp(Math.round(x),0,WX)]<d;
 // benzínka u silnice (v půlce cesty do jedné z vesnic): obchod a stříška na sloupech
 let gas=null;
 if(roads.length){const pts=roads[r()*roads.length|0],i=Math.floor(pts.length*(.35+r()*.3)),p=pts[i],q=pts[Math.min(pts.length-1,i+3)],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,sd=r()<.5?-1:1;
  const ax=Math.abs(dx)>Math.abs(dz)?'x':'z',gx=Math.round(p.x+(ax==='x'?0:sd*12)),gz=Math.round(p.z+(ax==='x'?sd*12:0));
  if(far(gx,gz,6)){const gh=Math.round(p.h)+.5;gas={x:gx,z:gz,h:gh,ax,sd};flat(gx,gz,9,9,gh,8);zones.push({x:gx,z:gz,R:11});pois.push({x:gx,z:gz-12,n:'Benzínka'})}}
 // farma: statek a stodola u pole, v rovinatém místě, spojená cestou s nejbližší osadou
 let farm=null;
 for(let t=0;t<600&&!farm;t++){const x=50+(r()*(WX-100))|0,z=50+(r()*(WZ-100))|0;if(!far(x,z,45)||nearRoad(x,z,25))continue;const h=avgH(x,z,18);if(h<SEA+2.5||h>WH-18)continue;
  let mn=99,mx=-99;for(let zz=z-18;zz<=z+18;zz+=6)for(let xx=x-18;xx<=x+18;xx+=6){const v=HT[zz*GX+xx];mn=Math.min(mn,v);mx=Math.max(mx,v)}if(mx-mn>7)continue;
  farm={x,z,h:Math.max(Math.round(h),Math.ceil(SEA+3))+.5};flat(x,z,18,14,farm.h,12);zones.push({x,z,R:22});pois.push({x,z:z-20,n:'Farma'})}
 if(farm){const S=[{x:tx,z:tz,h:th},...villages].sort((a,b)=>Math.hypot(a.x-farm.x,a.z-farm.z)-Math.hypot(b.x-farm.x,b.z-farm.z))[0];road(farm.x-9,farm.z+8,farm.h,S.x,S.z,S.h);
  for(let z=farm.z-3;z<=farm.z+11;z++)for(let x=farm.x+2;x<=farm.x+16;x++)if(x%2===0)FIELD[z*GX+x]=1}// řádky pole
 // chatky v lese
 const cabins=[];
 for(let t=0;t<800&&cabins.length<10;t++){const x=20+(r()*(WX-40))|0,z=20+(r()*(WZ-40))|0;if(!far(x,z,22)||nearRoad(x,z,14))continue;if(cabins.some(c=>Math.hypot(c[0]-x,c[1]-z)<40))continue;
  const h=HT[z*GX+x];if(h<SEA+2.5||h>WH-14)continue;const ch=Math.round(h)+.5;flat(x,z,4,4,ch,7);cabins.push([x,z,ch]);zones.push({x,z,R:5})}
 // hustota a materiály
 for(let z=0;z<=WZ;z++)for(let x=0;x<=WX;x++){const i=z*GX+x,h=HT[i],rd=ROADM[i],rk=3+fbm(n4,x/20,z/20,2)*3;
  for(let y=0;y<WH;y++){const g=(y*GZ+z)*GX+x,dep=h-y;dens[g]=clamp(dep,-1,1);
   gmat[g]=y<=1?M_ROCK:dep>rk?M_ROCK:h<SEA+1.1?M_SAND:rd&&dep<1.6?M_ROAD:FIELD[i]&&dep<1.3?M_DIRT:dep<1.3?M_GRASS:M_DIRT}}
 // domy
 const h0=th-.5;
 const setB=(x,y,z,t)=>{if(x<0||z<0||x>=WX||z>=WZ||y<1||y>=WH)return;blk[bi(x,y,z)]=t};
 function house(x0,z0,w,d,door,kind,base=h0){let dc=null;const barn=kind==='barn';
  const wall=kind==='brick'?BRICK:kind==='store'?CONCRETE:kind==='cabin'||barn?PLANKS:PLASTER;
  for(let z=z0;z<z0+d;z++)for(let x=x0;x<x0+w;x++){setB(x,base,z,FLOOR);for(let y=base-2;y<base;y++)if(D(x,y+1,z)<=0||D(x+1,y+1,z+1)<=0)setB(x,y,z,CONCRETE)}
  const H=kind==='store'||barn?4:3;
  for(let z=z0;z<z0+d;z++)for(let x=x0;x<x0+w;x++){
   const edge=x===x0||z===z0||x===x0+w-1||z===z0+d-1;if(!edge)continue;
   const corner=(x===x0||x===x0+w-1)&&(z===z0||z===z0+d-1);
   const along=(z===z0||z===z0+d-1)?x-x0:z-z0,len=(z===z0||z===z0+d-1)?w:d;
   const side=z===z0?0:z===z0+d-1?1:x===x0?2:3;
   const isDoor=side===door&&!corner&&(along===(len>>1)||(kind==='store'&&along===(len>>1)-1));
   if(isDoor&&kind!=='store')dc=[x,z,side];
   for(let y=1;y<=H;y++){const yy=base+y;if(isDoor&&y<=2)continue;
    let t=wall;if(!corner&&y===2&&along%3===1&&!isDoor&&!barn)t=GLASS;if(kind==='store'&&side===door&&!corner&&y<=3&&!isDoor)t=GLASS;
    if(t===GLASS&&r()<.45)continue;if(t!==GLASS&&!corner&&r()<.05)continue;setB(x,yy,z,t)}}
  for(let z=z0;z<z0+d;z++)for(let x=x0;x<x0+w;x++)if(r()>.07)setB(x,base+H+1,z,ROOF);
  if(w>=8&&kind!=='cabin'){const ix=x0+(w>>1);for(let z=z0+1;z<z0+d-1;z++)for(let y=1;y<=H;y++){if(z===z0+(d>>1)&&y<=2)continue;setB(ix,base+y,z,wall)}}
  const nc=kind==='store'?(base===GASB?6:4):barn?4:1+(r()*1.6|0);for(let k=0;k<nc;k++){const x=x0+1+(r()*(w-2)|0),z=z0+1+(r()*(d-2)|0);if(B(x,base+1,z)===0)setB(x,base+1,z,CRATE)}
  if(dc&&r()<.7){setB(dc[0],base+1,dc[1],DOOR);setB(dc[0],base+2,dc[1],DOORT);doors.set(bi(dc[0],base+1,dc[1]),{rot:dc[2]<2?0:Math.PI/2,open:r()<.3})}
  const wallCells=[];for(let z=z0+1;z<z0+d-1;z++)for(let x=x0+1;x<x0+w-1;x++){if(!(x===x0+1||x===x0+w-2||z===z0+1||z===z0+d-2))continue;if(dc&&Math.abs(x-dc[0])+Math.abs(z-dc[1])<3)continue;if(B(x,base+1,z)||B(x,base+1,z)===undefined)continue;wallCells.push([x,z])}
  const furn=kind==='cabin'||barn?[CABINET]:kind==='store'?[CABINET,CABINET,FRIDGE,FRIDGE]:[CABINET,CABINET,r()<.7?FRIDGE:CABINET];
  for(const f of furn){if(!wallCells.length)break;const j=r()*wallCells.length|0,[x,z]=wallCells.splice(j,1)[0];if(B(x,base+2,z)!==0||B(x,base+1,z)!==0)continue;setB(x,base+1,z,f)}
  if(kind!=='cabin')for(let k=0;k<1+(r()*2|0);k++){const sd=r()*4|0,t=r();const x=sd<2?Math.round(x0+t*(w-1)):sd===2?x0-1:x0+w,z=sd>=2?Math.round(z0+t*(d-1)):sd===0?z0-1:z0+d;if(!B(x,base,z)&&!B(x,base+1,z))setB(x,base,z,TRASH)}
 }
 let GASB=-1;
 // městečko: domy po obou stranách dvou ulic
 const lots=[];for(const a of[-22,-10,10,22])for(const sd of[-1,1])lots.push({x:tx+a,z:tz+sd*9,door:sd<0?1:0,ax:'x'});
 for(const a of[-22,22])for(const sd of[-1,1])lots.push({x:tx+sd*9,z:tz+a,door:sd<0?3:2,ax:'z'});
 let storeDone=false;
 const build=(L,kind,base)=>{let w=kind==='store'?11:7+(r()*2|0)*2,d=kind==='store'?9:6+(r()*2|0);if(L.ax==='z')[w,d]=[d,w];house(Math.round(L.x-w/2),Math.round(L.z-d/2),w,d,L.door,kind,base)};
 for(const L of lots){if(r()<.12)continue;const kind=!storeDone&&r()<.3?'store':r()<.5?'brick':'plaster';if(kind==='store')storeDone=true;build(L,kind)}
 // vesnice: 3–4 domy podél ulice
 for(const v of villages)for(const a of[-9,9])for(const sd of[-1,1]){if(r()<.15)continue;const L=v.ax==='x'?{x:v.x+a,z:v.z+sd*9,door:sd<0?1:0,ax:'x'}:{x:v.x+sd*9,z:v.z+a,door:sd<0?3:2,ax:'z'};build(L,r()<.5?'brick':'plaster',v.h-.5)}
 // benzínka: obchod dál od silnice, před ním stříška na čtyřech sloupech
 if(gas){const b=gas.h-.5,ox=gas.ax==='x'?0:gas.sd,oz=gas.ax==='x'?gas.sd:0;GASB=b;
  const door=gas.ax==='x'?(gas.sd>0?0:1):(gas.sd>0?2:3);house(gas.x-5+ox*3,gas.z-4+oz*3,11,9,door,'store',b);
  const cx=gas.x-ox*6,cz=gas.z-oz*6,hw=gas.ax==='x'?5:3,hd=gas.ax==='x'?3:5;
  for(const sx of[-1,1])for(const sz of[-1,1])for(let y=1;y<=3;y++)setB(cx+sx*hw,b+y,cz+sz*hd,CONCRETE);
  for(let z=cz-hd;z<=cz+hd;z++)for(let x=cx-hw;x<=cx+hw;x++){setB(x,b+4,z,ROOF);setB(x,b,z,CONCRETE)}
  for(const k of[-1,1])setB(cx+(gas.ax==='x'?k*2:0),b+1,cz+(gas.ax==='x'?0:k*2),CABINET);// výdejní stojany (dají se prohledat)
  addObj({t:'car',x:cx+(gas.ax==='x'?3.5:0),z:cz+(gas.ax==='x'?0:3.5),y:b+.5,hx:gas.ax==='x'?.95:2.1,hz:gas.ax==='x'?2.1:.95,br:2.4,rot:(gas.ax==='x'?Math.PI/2:0)+(r()-.5)*.2,solid:true,col:0x8a3a2a})}
 // farma: statek, stodola (prkna, bez oken, víc beden) a ohrada kolem pole
 if(farm){const b=farm.h-.5;house(farm.x-14,farm.z-11,9,7,0,'plaster',b);house(farm.x-3,farm.z-12,11,9,0,'barn',b);
  for(let x=farm.x+1;x<=farm.x+17;x++)for(const z of[farm.z-4,farm.z+12])if(r()>.12&&x!==farm.x+9)setB(x,b+1,z,PLANKS);
  for(let z=farm.z-4;z<=farm.z+12;z++)for(const x of[farm.x+1,farm.x+17])if(r()>.12)setB(x,b+1,z,PLANKS)}
 for(const c of cabins)house(c[0]-2,c[1]-2,5,5,r()*4|0,'cabin',c[2]-.5);
 // auta: v ulicích městečka a vraky podél silnic
 for(let k=0;k<9;k++){const onX=r()<.6,al=(r()-.5)*2*(TR+4);if(Math.abs(al)<6)continue;const off=(r()<.5?-1:1)*1.6;
  const x=onX?tx+al:tx+off,z=onX?tz+off:tz+al;addObj({t:'car',x,z,y:th,hx:onX?2.1:.95,hz:onX?.95:2.1,br:2.4,rot:(onX?0:Math.PI/2)+(r()-.5)*.25+(r()<.5?Math.PI:0),solid:true,col:[0x6a7a8a,0x8a3a2a,0x3a5a3a,0xb0a890,0x2a2a32][r()*5|0]})}
 for(const pts of roads)for(let k=0;k<3;k++){const i=20+(r()*(pts.length-40))|0;if(i<20)continue;const p=pts[i],q=pts[i+2],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,sd=r()<.5?-1:1;
  const x=p.x-dz/l*sd*1.5,z=p.z+dx/l*sd*1.5;if(!far(x,z,3))continue;const onX=Math.abs(dx)>Math.abs(dz);
  addObj({t:'car',x,z,y:hAt(x,z)+.02,hx:onX?2.1:.95,hz:onX?.95:2.1,br:2.4,rot:Math.atan2(-dz,dx)+(r()-.5)*.5+(r()<.5?Math.PI:0),solid:true,col:[0x6a7a8a,0x8a3a2a,0x3a5a3a,0xb0a890,0x2a2a32][r()*5|0]})}
 // příroda
 const steep=(x,z)=>Math.abs(hAt(x+1,z)-hAt(x-1,z))+Math.abs(hAt(x,z+1)-hAt(x,z-1));
 const inTown=(x,z)=>Math.abs(x-tx)<TR+5&&Math.abs(z-tz)<TR+5;
 const inZone=(x,z)=>zones.some(q=>Math.hypot(q.x-x,q.z-z)<q.R);
 for(let t=0,N=Math.round(5200*WX*WZ/25600);t<N;t++){const x=4+r()*(WX-8),z=4+r()*(WZ-8),h=hAt(x,z);if(h<SEA+.8||steep(x,z)>1.6||nearRoad(x,z,4.5)||(!inTown(x,z)&&inZone(x,z)))continue;
  const forest=fbm(n2,x/40+9,z/40+3,3);const q=r();
  if(inTown(x,z)){if(q<.006&&!ROADM[Math.round(z)*GX+Math.round(x)]&&!B(Math.floor(x),Math.floor(th)+1,Math.floor(z)))addObj({t:'oak',x,z,y:h-.15,r:.34,h:6,s:.8+r()*.4,solid:true});continue}
  if(q<.08+Math.max(0,forest)*.5){const pine=h>27||fbm(n3,x/30,z/30,2)>.05;const sc=.75+r()*.55;
   addObj(pine?{t:'pine',x,z,y:h-.2,r:.3*sc,h:9*sc,s:sc,solid:true}:{t:'oak',x,z,y:h-.15,r:.34*sc,h:6*sc,s:sc,solid:true})}
  else if(q<.14)addObj({t:'bush',x,z,y:h-.1,r:.7,s:.7+r()*.5,solid:false})
  else if(q<.175)addObj({t:'rock',x,z,y:h-.3,r:.6+r()*.7,solid:true})
  else if(q<.186)addObj({t:'iron',x,z,y:h-.3,r:.6+r()*.5,solid:true})}
 // tráva (dekorace, dá vlákno)
 for(let z=1;z<WZ-1;z++)for(let x=1;x<WX-1;x++){if(r()>.42)continue;const px=x+r(),pz=z+r(),h=hAt(px,pz);if(h<SEA+1.2||steep(px,pz)>1.1)continue;
  const i=Math.round(pz)*GX+Math.round(px);if(ROADM[i]||FIELD[i])continue;if(inZone(px,pz)&&r()<.6)continue;if(B(x,Math.floor(h),z)||B(x,Math.floor(h)+1,z))continue;
  const key=z*WX+x;if(tuftCell.has(key))continue;tuftCell.set(key,tufts.length);tufts.push({x:px,y:h-.05,z:pz,s:.6+r()*.7,rot:r()*3.14,alive:true})}
 // start
 spawn={x:tx-TR-2,y:th+.1,z:tz+.5,yaw:-Math.PI/2};
 placedBlocks.length=0;
 for(let i=0;i<blk.length;i++)if(blk[i])placedBlocks.push(i);
}
