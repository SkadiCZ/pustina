/* ================= zvěř ================= */
// Jelen: souvislé tělo s kostrou (SDF → SkinnedMesh). Kosti: 0 tělo, 1 krk, 2 hlava, 3–6 horní část nohou (LP, PP, LZ, PZ), 7–10 spodní část nohou.
// Oblasti: 0 srst, 1 světlá srst (břicho, hrdlo, ocas), 2 kopyta a nos, 3 oči, 4 paroží
// Klidová póza modelu odpovídá ostražitému postoji (neck.rotation.x = -0.55, jak ho nastavuje updAnimals).
const DEER_NECK0=1.15;// pevné natočení kořene krku: výsledný úhel krku = DEER_NECK0 + neck.rotation.x
function deerModel(stag){
 const it=[],A=(s,k,tag,bone)=>it.push({s,k,tag,bone});
 A(SDF.ell(0,1.0,-.02,.19,.22,.5),0,0,0);A(SDF.ell(0,.97,.27,.18,.27,.24),.08,0,0);A(SDF.ell(0,1.02,-.33,.185,.23,.24),.08,0,0);// trup, hruď, záď
 A(SDF.ell(0,.86,.0,.15,.12,.36),.08,1,0);// břicho
 A(SDF.ell(0,1.07,-.57,.045,.075,.05,-.5,0,0),.03,1,0);// ocásek
 // krk (ostražitý postoj)
 const a=DEER_NECK0-.55,dN=[0,Math.cos(a),Math.sin(a)],N0=[0,1.1,.4],N1=N0.map((v,i)=>v+dN[i]*.5);
 A(SDF.cap(...N0,...N1,.105,.062),.07,0,1);A(SDF.ell(0,1.25,.55,.06,.12,.07,-a,0,0),.05,1,1);// hrdlo
 // hlava: lebka, čenich, nos, uši, oči
 const H=[0,N1[1]+.03,N1[2]+.04];
 A(SDF.ell(H[0],H[1],H[2],.068,.072,.09),.04,0,2);A(SDF.cap(0,H[1]-.01,H[2]+.04,0,H[1]-.09,H[2]+.21,.052,.03),.04,0,2);
 A(SDF.sph(0,H[1]-.092,H[2]+.225,.022),.01,2,2);A(SDF.ell(0,H[1]-.1,H[2]+.19,.03,.02,.04),.02,1,2);
 for(const sx of[-1,1]){A(SDF.ell(sx*.075,H[1]+.08,H[2]-.04,.022,.075,.038,0,0,sx*.7),.02,0,2);A(SDF.sph(sx*.056,H[1]+.012,H[2]+.06,.014),.004,3,2)}
 if(stag)for(const sx of[-1,1]){const b=[sx*.035,H[1]+.07,H[2]-.02],m1=[sx*.11,H[1]+.26,H[2]-.06],t1=[sx*.16,H[1]+.42,H[2]+.02];
  A(SDF.cap(...b,...m1,.014,.01),.01,4,2);A(SDF.cap(...m1,...t1,.01,.006),.006,4,2);A(SDF.cap(...m1,sx*.08,H[1]+.36,H[2]+.1,.008,.005),.005,4,2);A(SDF.cap(sx*.08,H[1]+.17,H[2]-.04,sx*.04,H[1]+.27,H[2]+.08,.008,.005),.005,4,2)}
 // nohy: přední rovně, zadní se zalomeným hlezenem
 for(const[i,sx,fr]of[[0,-1,1],[1,1,1],[2,-1,0],[3,1,0]]){const up=3+i,lo=7+i;
  if(fr){const S=[sx*.105,.95,.34],K=[sx*.1,.52,.37],F=[sx*.1,.07,.35];A(SDF.ell(sx*.11,.88,.33,.06,.16,.085),.06,0,up);A(SDF.cap(...S,...K,.055,.032),.03,0,up);
   A(SDF.cap(...K,...F,.024,.017),.012,0,lo);A(SDF.sph(...K,.03),.01,0,lo);A(SDF.box(F[0],.035,F[2]+.01,.019,.035,.026,.008),.006,2,lo)}
  else{const S=[sx*.115,.92,-.36],K=[sx*.11,.47,-.47],F=[sx*.11,.07,-.4];A(SDF.ell(sx*.12,.84,-.37,.075,.19,.13),.07,0,up);A(SDF.cap(...S,...K,.06,.03),.03,0,up);
   A(SDF.cap(...K,...F,.022,.017),.012,0,lo);A(SDF.sph(...K,.028),.01,0,lo);A(SDF.box(F[0],.035,F[2]+.01,.019,.035,.026,.008),.006,2,lo)}}
 return SDF.model(it,{disp:(x,y,z)=>vnoise3(x*40,y*40,z*40)*.003+vnoise3(x*120,y*160,z*120)*.001,dispMax:.008})}
function rabbitModel(){const it=[],A=(s,k,tag)=>it.push({s,k,tag});
 A(SDF.ell(0,.15,-.02,.1,.1,.15),0,0);A(SDF.ell(0,.13,-.1,.11,.1,.1),.05,0);// tělo a stehna
 for(const sx of[-1,1]){A(SDF.ell(sx*.07,.09,-.09,.04,.07,.09),.04,0);A(SDF.ell(sx*.06,.02,-.04,.025,.018,.08),.02,0)}// zadní běhy
 for(const sx of[-1,1])A(SDF.cap(sx*.04,.12,.09,sx*.04,.02,.11,.016,.012),.02,0);// přední běhy
 A(SDF.ell(0,.25,.12,.06,.06,.075),.05,0);A(SDF.ell(0,.23,.18,.04,.035,.04),.03,0);A(SDF.sph(0,.225,.215,.009),.004,2);// hlava, čenich, nos
 for(const sx of[-1,1]){A(SDF.ell(sx*.03,.37,.08,.017,.1,.03,-.35,0,sx*.25),.02,0);A(SDF.sph(sx*.037,.26,.165,.011),.003,3)}// uši, oči
 A(SDF.sph(0,.17,-.16,.035),.02,1);A(SDF.ell(0,.1,.06,.06,.05,.06),.04,1);// ocásek, světlé bříško
 return SDF.model(it,{disp:(x,y,z)=>vnoise3(x*90,y*90,z*90)*.002,dispMax:.004})}
SDFQ.consts.DEER_NECK0=DEER_NECK0;SDFQ.fn(deerModel,rabbitModel);
SDFQ.add('deer-doe',{fn:'deerModel',args:[false],cell:.016,opt:{bones:11,blend:.035,wide:.09,ao:.03},cost:5});
SDFQ.add('deer-stag',{fn:'deerModel',args:[true],cell:.016,opt:{bones:11,blend:.035,wide:.09,ao:.03},cost:5});
SDFQ.add('rabbit',{fn:'rabbitModel',args:[],cell:.0085,opt:{ao:.012},cost:1});
// srst: jemné tahy v jednom směru
function furTexture(){if(TEX.fur)return TEX.fur;const N=256,c=mkCanvas(N),g=c.getContext('2d'),r=rng(77),n=nfbm(N,6,6,3,78);const I=g.createImageData(N,N);
 for(let i=0;i<N*N;i++){const v=150+n[i]*50;I.data.set([v,v,v,255],i*4)}g.putImageData(I,0,0);
 for(let k=0;k<2600;k++){const x=r()*N,y=r()*N,l=3+r()*6,v=r()<.5?90:220;g.strokeStyle=`rgba(${v},${v},${v},.35)`;g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*1.5,y+l);g.stroke()}
 return TEX.fur=mkTex(c,1)}
function animalMat(kind,skinning){const f=furTexture(),deer=kind==='deer';
 return triplanarMat(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,skinning}),[
  {map:f,color:deer?0x9a7048:0x8a7a68,scale:7,rough:1},{map:f,color:0xe8e0d4,scale:7,rough:1},{map:f,color:0x2a2420,scale:10,rough:.5},{map:f,color:0x0a0806,scale:20,rough:.08},{map:f,color:0xd8cdb4,scale:14,rough:.6}],{key:'anim'+(skinning?'S':'R')})}
const animals=[];
// jelen z .glb: kosti podle MSLOTS.deer.rig, váhy z kapslí (tělo, krk, hlava + paroží, nohy)
let DEERG={};
function deerGlb(slot='deer'){if(DEERG[slot])return DEERG[slot];const R=MSLOTS.deer.rig,V=a=>new THREE.Vector3(...a),S=[];
 S.push([0,V(R.body[0]),V(R.body[1]),R.body[2]],[1,V(R.neck),V(R.head),.08],[2,V(R.head),V(R.nose),.07],[2,V(R.head),V(R.antler),.14]);
 [[-1,1],[1,1],[-1,0],[1,0]].forEach(([sx,fr],i)=>{const L=fr?R.fl:R.bl,p=q=>V([sx*q[0],q[1],q[2]]),top=p(L[0]);top.y-=.16;S.push([3+i,top,p(L[1]),fr?.06:.075],[7+i,p(L[1]),p(L[2]),.03])});
 return DEERG[slot]=glbSkinGeo(slot,S,11)}
class Animal{
 constructor(kind,x,y,z){
  const deer=kind==='deer';this.kind=kind;this.pos=new THREE.Vector3(x,y,z);this.vel=new THREE.Vector3();this.w=deer?.32:.14;this.h=deer?1.3:.38;this.onGround=false;this.landV=0;
  this.hp=this.maxHp=deer?50:10;this.dead=false;this.deadT=0;this.flee=0;this.wander=Math.random()*6.28;this.wT=0;this.ph=0;this.graze=0;this.flash=0;
  const g=new THREE.Group();this.legs=[];
  if(deer){const R=GLB.deer&&MSLOTS.deer.rig,Bn=()=>new THREE.Bone(),V3=a=>new THREE.Vector3(...a);let mat;
   if(R){mat=deerGlb().mat.clone();mat.skinning=true;mat.color.setHSL(0,0,.9+Math.random()*.15)}else mat=animalMat(kind,true);this.mat=mat;
   const body=Bn();g.add(body);const nb=Bn(),neck=Bn(),head=Bn();body.add(nb);nb.add(neck);neck.add(head);neck.rotation.x=-.55;
   if(R){const N=V3(R.neck),d=V3(R.head).sub(N);nb.position.copy(N);nb.rotation.x=Math.atan2(d.z,d.y)+.55;head.position.y=d.length()}
   else{nb.position.set(0,1.1,.4);nb.rotation.x=DEER_NECK0;head.position.y=.5}
   const bones=[body,neck,head],knees=[];
   [[-1,1],[1,1],[-1,0],[1,0]].forEach(([sx,fr],i)=>{const l=Bn(),k=Bn();if(R){const L=fr?R.fl:R.bl;l.position.set(sx*L[0][0],L[0][1],L[0][2]);k.position.set(sx*(L[1][0]-L[0][0]),L[1][1]-L[0][1],L[1][2]-L[0][2])}
    else{l.position.set(sx*(fr?.105:.115),fr?.95:.92,fr?.34:-.36);k.position.set(0,fr?-.43:-.45,fr?.03:-.11)}body.add(l);l.add(k);this.legs.push(l);knees.push(k)});
   bones.push(...this.legs,...knees);
   // pořadí kostí musí odpovídat indexům v deerModel / deerGlb: tělo, krk, hlava, 4× horní noha, 4× spodní noha
   const mk=geo=>{const m=new THREE.SkinnedMesh(geo,mat);m.castShadow=true;m.frustumCulled=false;g.add(m);return m};
   const m=mk(R?deerGlb().geo:SDFQ.get(Math.random()<.45?'deer-stag':'deer-doe'));g.updateMatrixWorld(true);const sk=new THREE.Skeleton(bones);m.bind(sk);
   if(R&&GLB.deer_lod){const l=mk(deerGlb('deer_lod').geo);l.bind(sk);l.visible=false;this.lod=[m,l]}
   this.neck=neck;this.knees=knees;
  }else{const mat=this.mat=animalMat(kind,false),m=new THREE.Mesh(SDFQ.get('rabbit'),mat);m.castShadow=true;g.add(m)}
  this.g=g;scene.add(g);
 }
 remove(){scene.remove(this.g);this.mat.dispose();this.g.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose()})}
}
function spawnAnimal(){
 for(let k=0;k<10;k++){const a=Math.random()*6.283,d=35+Math.random()*25,x=P.pos.x+Math.cos(a)*d,z=P.pos.z+Math.sin(a)*d;
  if(x<8||z<8||x>WX-8||z>WZ-8)continue;if(Math.abs(x-town.x)<town.R+8&&Math.abs(z-town.z)<town.R+8)continue;const y=topSurface(x,z);if(y<SEA+.8)continue;
  animals.push(new Animal(Math.random()<.45?'deer':'rabbit',x,y+.02,z));return}}
function updAnimals(dt){
 for(let i=animals.length-1;i>=0;i--){const a=animals[i];
  if(a.dead){a.deadT+=dt;a.g.rotation.z=Math.min(1.5,a.deadT*4);if(a.deadT>12){a.remove();animals.splice(i,1)}continue}
  const dx=a.pos.x-P.pos.x,dz=a.pos.z-P.pos.z,dist=Math.hypot(dx,dz)||.01;
  if(dist>95){a.remove();animals.splice(i,1);continue}
  if(a.lod){const far=dist>28;a.lod[0].visible=!far;a.lod[1].visible=far}
  const deer=a.kind==='deer',scare=deer?15:7;
  if(dist<scare&&!(keys.KeyC||keys.ControlLeft)&&state==='play')a.flee=Math.max(a.flee,3);if(dist<scare*.5)a.flee=Math.max(a.flee,3);
  a.flee-=dt;let dirx,dirz,spd;
  if(a.flee>0){dirx=dx/dist;dirz=dz/dist;spd=deer?7.4:6;a.graze=0}
  else{a.wT-=dt;if(a.wT<=0){a.wander+=Math.random()*2.4-1.2;a.wT=2+Math.random()*4;a.graze=Math.random()<.45?2+Math.random()*3:0}dirx=Math.cos(a.wander);dirz=Math.sin(a.wander);spd=a.graze>0?0:deer?1.2:1.4;a.graze-=dt}
  const k=1-Math.exp(-6*dt);a.vel.x+=(dirx*spd-a.vel.x)*k;a.vel.z+=(dirz*spd-a.vel.z)*k;a.vel.y-=26*dt;
  const r=move(a,dt);if((r.bx||r.bz)&&a.onGround){a.vel.y=deer?7:5.5;a.wander+=1.5}
  if(a.pos.y<SEA-.2){a.wander+=Math.PI;a.vel.y=Math.max(a.vel.y,1)}
  const hs=Math.hypot(a.vel.x,a.vel.z);a.ph+=dt*hs*(deer?2.2:4);
  a.g.position.copy(a.pos);if(!deer)a.g.position.y+=Math.abs(Math.sin(a.ph))*.12*Math.min(1,hs);
  if(hs>.2){const ang=Math.atan2(a.vel.x,a.vel.z);let d=ang-a.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));a.g.rotation.y+=d*Math.min(1,dt*7)}
  a.legs.forEach((l,j)=>l.rotation.x=Math.sin(a.ph+(j%2?Math.PI:0)+(j>1?Math.PI/2:0))*Math.min(1,hs/2)*.8);
  if(a.knees)a.knees.forEach((k,j)=>{const r=a.legs[j].rotation.x;k.rotation.x=j<2?Math.max(0,-r)*1.3+.05:-Math.max(0,r)*1.1-.05});
  if(a.neck)a.neck.rotation.x+=((a.graze>0?.9:-.55)-a.neck.rotation.x)*Math.min(1,dt*3);
  a.flash=Math.max(0,a.flash-dt);a.mat.emissive.setRGB(a.flash>0?.5:0,0,0);
 }
}
function hitAnimal(a,dmg,dir){a.hp-=dmg;a.flash=.15;a.flee=10;a.vel.x+=dir.x*3;a.vel.z+=dir.z*3;burstAt(a.pos.x,a.pos.y+a.h*.7,a.pos.z,[120,14,14],6);sfx('flesh');hitMarker(false);
 if(a.hp<=0){a.dead=true;a.deadT=0;if(a.kind==='deer'){give(106,4+(Math.random()*3|0));addXP(30)}else{give(106,1+(Math.random()*2|0));addXP(10)}}}

/* ================= zkušenosti a dovednosti ================= */
let xp=0,lvl=1,pts=0;const perks={sila:0,tezar:0,atlet:0,lekar:0,lupic:0};
const PERKS=[['sila','Síla','+10 % poškození zbraní na blízko'],['tezar','Těžař','+12 % rychlost těžby, kácení a vylepšování'],['atlet','Atlet','méně výdrže při sprintu, rychlejší regenerace'],['lekar','Lékař','+12 % léčení a rychlejší hojení'],['lupic','Lupič','šance na předmět navíc v každé bedně']];
const xpNeed=l=>Math.round(110*Math.pow(l,1.3));
function addXP(n){xp+=n;let up=false;while(xp>=xpNeed(lvl)){xp-=xpNeed(lvl);lvl++;pts++;up=true}if(up){msg(`Úroveň ${lvl}! Získal jsi bod dovednosti (batoh → Dovednosti).`,'g');sfx('level')}}
function renderPerks(){$('#perks').innerHTML=`<div class="invhead"><h2>Dovednosti</h2><span>úroveň ${lvl} · ${pts} ${pts===1?'bod':pts>=2&&pts<=4?'body':'bodů'}</span></div>`+PERKS.map(([k,n,d])=>`<div class="perk"><div><b>${n}</b><small>${d}</small></div><span class="dots">${'●'.repeat(perks[k])}${'○'.repeat(5-perks[k])}</span><button data-p="${k}" ${pts>0&&perks[k]<5?'':'disabled'} aria-label="Zvýšit ${n}">+</button></div>`).join('')}
$('#perks').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(!b||pts<=0)return;const k=b.dataset.p;if(perks[k]>=5)return;perks[k]++;pts--;sfx('craft');renderPerks()});

/* ================= hluk láká zombíky ================= */
let noiseT=0;const noisePos=new THREE.Vector3();
function makeNoise2(r=26){noiseT=4;noisePos.copy(P.pos);noiseR=r}let noiseR=26;

/* ================= mapa ================= */
const EXN=Math.ceil(WX/4),explored=new Uint8Array(EXN*EXN);let mapBase=null;// odhalená mapa po 4×4 m
function buildMapBase(){const S=WX,c=mkCanvas(S),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data;
 for(let z=0;z<S;z++)for(let x=0;x<S;x++){const h=HT[z*GX+x],o=(z*S+x)*4;let col;
  if(h<SEA)col=[40,70,86];else if(ROADM[z*GX+x])col=[64,64,66];else{const sl=Math.abs(HT[z*GX+x+1]-h)+Math.abs(HT[(z+1)*GX+x]-h);col=sl>1.2?[110,104,96]:h<SEA+1.1?[170,156,116]:[78,98,52];const k=clamp((h-20)*1.3,-20,26)-clamp((HT[(z+1)*GX+x+1]-h)*18,-30,30);col=col.map(v=>v+k)}
  let top=0;for(let y=WH-1;y>0;y--){const b=blk[(y*WZ+z)*WX+x];if(b&&BLK[b].kind==='cube'||b===ROOF){top=b;break}}if(top)col=top===ROOF?[46,42,40]:[150,140,128];
  d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=255}
 g.putImageData(img,0,0);for(const o of objs)if((o.t==='pine'||o.t==='oak')&&o.alive){g.fillStyle=o.t==='pine'?'rgba(24,52,30,.9)':'rgba(44,74,30,.9)';g.beginPath();g.arc(o.x,o.z,1.4,0,6.3);g.fill()}mapBase=c}
function explore(){const cx=Math.floor(P.pos.x/4),cz=Math.floor(P.pos.z/4);for(let z=cz-9;z<=cz+9;z++)for(let x=cx-9;x<=cx+9;x++){if(x<0||z<0||x>=EXN||z>=EXN)continue;if((x-cx)**2+(z-cz)**2<=81)explored[z*EXN+x]=1}}
let mapOpen=false;
function drawMap(){const cv=$('#mapc'),S=cv.width,g=cv.getContext('2d'),k=S/WX;g.imageSmoothingEnabled=true;g.drawImage(mapBase,0,0,S,S);
 g.fillStyle='rgba(10,11,12,.9)';for(let z=0;z<EXN;z++)for(let x=0;x<EXN;x++)if(!explored[z*EXN+x])g.fillRect(Math.round(x*4*k),Math.round(z*4*k),Math.round((x+1)*4*k)-Math.round(x*4*k),Math.round((z+1)*4*k)-Math.round(z*4*k));
 g.font='600 15px "Barlow Condensed",sans-serif';g.fillStyle='#ebe5d6';g.textAlign='center';for(const q of pois){const ex=clamp(Math.floor(q.x/4),0,EXN-1),ez=clamp(Math.floor((q.z+6)/4),0,EXN-1);if(explored[ez*EXN+ex])g.fillText(q.n,q.x*k,q.z*k)}
 if(bed){g.fillStyle='#8fbf5a';g.fillRect(bed.x*k-5,bed.z*k-3,10,6)}
 if(camp){g.strokeStyle='rgba(216,176,42,.9)';g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.arc(camp.x*k,camp.z*k,CAMP_R*k,0,6.3);g.stroke();g.setLineDash([]);g.fillStyle='#d8b02a';g.fillRect(camp.x*k-5,camp.z*k-5,10,10)}
 g.save();g.translate(P.pos.x*k,P.pos.z*k);g.rotate(-P.yaw);g.fillStyle='#c8242b';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(0,3);g.lineTo(-6,7);g.closePath();g.fill();g.stroke();g.restore()}
function toggleMap(){mapOpen=!mapOpen;$('#map').hidden=!mapOpen;if(mapOpen){if(!mapBase)buildMapBase();drawMap()}}

/* ================= atmosféra ================= */
let amb=null,stepPh=0;
function initAmbience(){if(!AC||amb)return;const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=380;f.Q.value=.6;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(AC.destination);s.start();amb={g,f,t:3}}
function updAmbience(dt){if(!AC)return;initAmbience();if(!amb)return;const night=isNight(),bm=bloodNow(),play=state==='play';
 amb.g.gain.setTargetAtTime(play?(bm?.05:night?.03:.022):.012,AC.currentTime,.5);amb.f.frequency.setTargetAtTime(bm?220:380+Math.sin(performance.now()/3000)*120,AC.currentTime,.5);
 amb.t-=dt;if(amb.t<=0&&play){amb.t=night?.6+Math.random()*1.5:2+Math.random()*6;if(night&&!bm)sfx('cricket',.5);else if(!night)sfx('bird',.4)}}
function footstep(){const m=gmat[gi(Math.round(P.pos.x),Math.round(P.pos.y-.4),Math.round(P.pos.z))];const onBlock=B(Math.floor(P.pos.x),Math.floor(P.pos.y-.05),Math.floor(P.pos.z));sfx(onBlock?'stepW':m===M_ROAD||m===M_ROCK?'stepS':'step',.5)}
