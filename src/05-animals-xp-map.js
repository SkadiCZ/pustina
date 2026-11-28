/* ================= zvěř ================= */
const animals=[];let furTex=null;
class Animal{
 constructor(kind,x,y,z){
  if(!furTex){furTex=mkTex(TEXC.cloth,1);furTex.repeat.set(3,3)}
  const deer=kind==='deer';this.kind=kind;this.pos=new THREE.Vector3(x,y,z);this.vel=new THREE.Vector3();this.w=deer?.32:.14;this.h=deer?1.3:.38;this.onGround=false;this.landV=0;
  this.hp=this.maxHp=deer?50:10;this.dead=false;this.deadT=0;this.flee=0;this.wander=Math.random()*6.28;this.wT=0;this.ph=0;this.graze=0;this.flash=0;
  const fur=new THREE.MeshLambertMaterial({map:furTex,color:lin(deer?0x8a6440:0x7d6e5c)}),light=new THREE.MeshLambertMaterial({color:lin(0xe6dccb)}),dark=new THREE.MeshLambertMaterial({color:0x1a1410});this.mat=fur;
  const g=new THREE.Group(),M=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;return o};
  if(deer){
   g.add(M(new THREE.SphereGeometry(.3,14,10).scale(1,.9,2),fur,0,.98,0));const neck=new THREE.Group();neck.position.set(0,1.1,.45);neck.rotation.x=-.55;g.add(neck);
   neck.add(M(new THREE.CylinderGeometry(.08,.12,.55,8).translate(0,.27,0),fur,0,0,0));const head=new THREE.Group();head.position.set(0,.55,0);neck.add(head);
   head.add(M(new THREE.SphereGeometry(.12,10,8).scale(1,1,1.7),fur,0,0,.08),M(new THREE.SphereGeometry(.035,6,5),dark,0,-.02,.28));
   for(const s of[-1,1]){head.add(M(new THREE.BoxGeometry(.03,.14,.07),fur,s*.09,.12,-.04));if(Math.random()<.6){const a=M(new THREE.CylinderGeometry(.012,.018,.35,5),light,s*.08,.28,-.05);a.rotation.z=-s*.35;head.add(a);const b=M(new THREE.CylinderGeometry(.01,.012,.16,5),light,s*.14,.36,.02);b.rotation.x=.6;head.add(b)}}
   g.add(M(new THREE.SphereGeometry(.07,6,5),light,0,1.05,-.58));
   this.legs=[];for(const[lx,lz]of[[.12,.38],[-.12,.38],[.12,-.38],[-.12,-.38]]){const p=new THREE.Group();p.position.set(lx,.86,lz);p.add(M(new THREE.CylinderGeometry(.045,.03,.86,6).translate(0,-.43,0),fur,0,0,0));g.add(p);this.legs.push(p)}
   this.neck=neck;
  }else{
   g.add(M(new THREE.SphereGeometry(.15,12,9).scale(1,.85,1.3),fur,0,.16,0),M(new THREE.SphereGeometry(.09,10,8),fur,0,.28,.16),M(new THREE.SphereGeometry(.04,6,5),light,0,.2,-.19));
   for(const s of[-1,1]){const e=M(new THREE.BoxGeometry(.03,.15,.05),fur,s*.04,.42,.13);e.rotation.z=-s*.15;g.add(e)}this.legs=[];
  }
  g.traverse(o=>{if(o.isMesh&&o.material===fur)o.material=fur});this.g=g;scene.add(g);
 }
 remove(){scene.remove(this.g);this.mat.dispose()}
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
const explored=new Uint8Array(40*40);let mapBase=null;
function buildMapBase(){const S=WX,c=mkCanvas(S),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data;
 for(let z=0;z<S;z++)for(let x=0;x<S;x++){const h=HT[z*GX+x],o=(z*S+x)*4;let col;
  if(h<SEA)col=[40,70,86];else if(ROADM[z*GX+x])col=[64,64,66];else{const sl=Math.abs(HT[z*GX+x+1]-h)+Math.abs(HT[(z+1)*GX+x]-h);col=sl>1.2?[110,104,96]:h<SEA+1.1?[170,156,116]:[78,98,52];const k=clamp((h-20)*1.3,-20,26)-clamp((HT[(z+1)*GX+x+1]-h)*18,-30,30);col=col.map(v=>v+k)}
  let top=0;for(let y=WH-1;y>0;y--){const b=blk[(y*WZ+z)*WX+x];if(b&&BLK[b].kind==='cube'||b===ROOF){top=b;break}}if(top)col=top===ROOF?[46,42,40]:[150,140,128];
  d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=255}
 g.putImageData(img,0,0);for(const o of objs)if((o.t==='pine'||o.t==='oak')&&o.alive){g.fillStyle=o.t==='pine'?'rgba(24,52,30,.9)':'rgba(44,74,30,.9)';g.beginPath();g.arc(o.x,o.z,1.4,0,6.3);g.fill()}mapBase=c}
function explore(){const cx=Math.floor(P.pos.x/4),cz=Math.floor(P.pos.z/4);for(let z=cz-9;z<=cz+9;z++)for(let x=cx-9;x<=cx+9;x++){if(x<0||z<0||x>=40||z>=40)continue;if((x-cx)**2+(z-cz)**2<=81)explored[z*40+x]=1}}
let mapOpen=false;
function drawMap(){const cv=$('#mapc'),S=cv.width,g=cv.getContext('2d'),k=S/WX;g.imageSmoothingEnabled=true;g.drawImage(mapBase,0,0,S,S);
 g.fillStyle='rgba(10,11,12,.9)';for(let z=0;z<40;z++)for(let x=0;x<40;x++)if(!explored[z*40+x])g.fillRect(Math.round(x*4*k),Math.round(z*4*k),Math.round((x+1)*4*k)-Math.round(x*4*k),Math.round((z+1)*4*k)-Math.round(z*4*k));
 if(explored[Math.floor(town.z/4)*40+Math.floor(town.x/4)]){g.font='600 15px "Barlow Condensed",sans-serif';g.fillStyle='#ebe5d6';g.textAlign='center';g.fillText('Městečko',town.x*k,(town.z-town.R-4)*k)}
 if(bed){g.fillStyle='#8fbf5a';g.fillRect(bed.x*k-5,bed.z*k-3,10,6)}
 g.save();g.translate(P.pos.x*k,P.pos.z*k);g.rotate(-P.yaw);g.fillStyle='#c8242b';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(0,3);g.lineTo(-6,7);g.closePath();g.fill();g.stroke();g.restore()}
function toggleMap(){mapOpen=!mapOpen;$('#map').hidden=!mapOpen;if(mapOpen){if(!mapBase)buildMapBase();drawMap()}}

/* ================= atmosféra ================= */
let amb=null,stepPh=0;
function initAmbience(){if(!AC||amb)return;const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=380;f.Q.value=.6;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(AC.destination);s.start();amb={g,f,t:3}}
function updAmbience(dt){if(!AC)return;initAmbience();if(!amb)return;const night=isNight(),bm=bloodNow(),play=state==='play';
 amb.g.gain.setTargetAtTime(play?(bm?.05:night?.03:.022):.012,AC.currentTime,.5);amb.f.frequency.setTargetAtTime(bm?220:380+Math.sin(performance.now()/3000)*120,AC.currentTime,.5);
 amb.t-=dt;if(amb.t<=0&&play){amb.t=night?.6+Math.random()*1.5:2+Math.random()*6;if(night&&!bm)sfx('cricket',.5);else if(!night)sfx('bird',.4)}}
function footstep(){const m=gmat[gi(Math.round(P.pos.x),Math.round(P.pos.y-.4),Math.round(P.pos.z))];const onBlock=B(Math.floor(P.pos.x),Math.floor(P.pos.y-.05),Math.floor(P.pos.z));sfx(onBlock?'stepW':m===M_ROAD||m===M_ROCK?'stepS':'step',.5)}
