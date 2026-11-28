/* ================= fyzika postav ================= */
const STEP=.55;
const OFFS=[[0,0],[1,1],[1,-1],[-1,1],[-1,-1]];
function bodyHit(e,x,y,z){const w=e.w;for(const hy of[STEP+.03,(STEP+e.h)/2,e.h-.06])for(const o of OFFS)if(solidAt(x+o[0]*w,y+hy,z+o[1]*w))return true;return false}
function groundAt(e,x,z,yTop,yBot){let best=-1e9;const w=e.w*.85;
 for(const o of OFFS){const px=x+o[0]*w,pz=z+o[1]*w;if(solidAt(px,yTop,pz)){best=Math.max(best,yTop);continue}
  let y=yTop;while(y>yBot){const ny=y-.1;if(solidAt(px,ny,pz)){let lo=ny,hi=y;for(let k=0;k<5;k++){const m=(lo+hi)/2;if(solidAt(px,m,pz))lo=m;else hi=m}best=Math.max(best,hi);break}y=ny}}
 return best}
function move(e,dt){
 let bx=false,bz=false;
 if(e.vel.x){const nx=e.pos.x+e.vel.x*dt;if(!bodyHit(e,nx,e.pos.y,e.pos.z))e.pos.x=nx;else{bx=true}}
 if(e.vel.z){const nz=e.pos.z+e.vel.z*dt;if(!bodyHit(e,e.pos.x,e.pos.y,nz))e.pos.z=nz;else{bz=true}}
 const was=e.onGround;let ny=e.pos.y+e.vel.y*dt;
 const g=groundAt(e,e.pos.x,e.pos.z,e.pos.y+STEP,Math.min(ny,e.pos.y)-.6);
 if(e.vel.y<=0&&ny<=g){e.landV=Math.min(e.landV,e.vel.y);ny=Math.min(g,e.pos.y+STEP);e.vel.y=0;e.onGround=true}
 else if(e.vel.y<=0&&was&&g>ny-.5&&g>-1e8){ny=g;e.vel.y=0;e.onGround=true}
 else{e.onGround=false;if(e.vel.y>0&&(solidAt(e.pos.x,ny+e.h+.04,e.pos.z))){e.vel.y=0;ny=e.pos.y}}
 e.pos.y=ny;
 e.inWater=e.pos.y+.7<SEA&&densAt(e.pos.x,e.pos.y+.7,e.pos.z)<=0;
 return{bx,bz};
}
function overlapsCell(e,x,y,z){return e.pos.x+e.w>x&&e.pos.x-e.w<x+1&&e.pos.y+e.h>y&&e.pos.y<y+1&&e.pos.z+e.w>z&&e.pos.z-e.w<z+1}
const P={pos:new THREE.Vector3(),vel:new THREE.Vector3(),w:.3,h:1.75,yaw:0,pitch:0,onGround:false,inWater:false,landV:0,hp:100,st:100,food:100,water:100,atkCd:0,bob:0,sick:0};

/* ================= zombíci ================= */
const zombies=[];let ZG=null,ZT=null;
function zgeo(){
 const cyl=(rt,rb,h,s=8)=>{const g=new THREE.CylinderGeometry(rt,rb,h,s);g.translate(0,-h/2,0);return g};
 ZG={head:new THREE.SphereGeometry(.12,14,10).scale(1,1.18,1.08).translate(0,.13,.01),jaw:new THREE.BoxGeometry(.13,.05,.1).translate(0,.03,.07),neck:cyl(.05,.055,.1),
  torso:new THREE.CylinderGeometry(.19,.15,.52,12).scale(1,1,.62).translate(0,.26,0),fat:new THREE.SphereGeometry(.27,14,10).scale(1,1.05,.95).translate(0,.24,.05),pelvis:new THREE.CylinderGeometry(.16,.17,.2,12).scale(1,1,.66),
  upper:cyl(.06,.048,.3),fore:cyl(.048,.036,.28),hand:new THREE.SphereGeometry(.05,8,6).scale(.9,1.5,.6).translate(0,-.05,0),thigh:cyl(.085,.064,.45),shin:cyl(.062,.045,.45),foot:new THREE.BoxGeometry(.1,.08,.24).translate(0,-.04,.05),
  eye:new THREE.SphereGeometry(.018,6,4)};
 ZT={skin:mkTex(TEXC.skin,1),cloth:mkTex(TEXC.cloth,1)};ZT.cloth.repeat.set(2,2);
}
const eyeMatN=new THREE.MeshBasicMaterial({color:0x6a1410}),eyeMatF=new THREE.MeshBasicMaterial({color:0xffc040});
const SHIRTS=[0x5a6a7e,0x7e4a3e,0x6a6a58,0x3e3e46,0x7b7f5a,0x8a3434,0xb0a890,0x4a5a4a],PANTS=[0x2c2d36,0x3a3a34,0x40362c,0x243040];
class Zombie{
 constructor(x,y,z,kind){
  if(!ZG)zgeo();
  this.pos=new THREE.Vector3(x,y,z);this.vel=new THREE.Vector3();this.w=.3;this.h=1.8;this.onGround=false;this.landV=0;this.kind=kind;
  const fat=kind==='fat',feral=kind==='feral';this.maxHp=(30+day*5)*(fat?2:feral?1.3:1);this.hp=this.maxHp;this.spd=(fat?.75:1)*(.9+Math.random()*.25)*(feral?1.12:1)*(1+Math.min(.3,(day-1)*.025));
  this.atk=0;this.chew=0;this.groan=2+Math.random()*8;this.ph=Math.random()*6;this.dead=false;this.deadT=0;this.flash=0;this.wander=Math.random()*6.28;this.wT=0;this.stuck=0;this.side=0;this.swing=0;this.tilt=(Math.random()-.5)*.5;
  const r=Math.random;this.skin=new THREE.MeshLambertMaterial({map:ZT.skin,color:new THREE.Color().setHSL(.15+r()*.1,.12+r()*.1,.62+r()*.15)});
  this.shirt=new THREE.MeshLambertMaterial({map:ZT.cloth,color:lin(SHIRTS[r()*SHIRTS.length|0])});const pants=new THREE.MeshLambertMaterial({map:ZT.cloth,color:lin(PANTS[r()*PANTS.length|0])}),shoe=new THREE.MeshLambertMaterial({color:0x1a1614});
  const M=(g,m,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;return o},G=()=>new THREE.Group();
  const root=G(),hips=G();hips.position.y=.93;root.add(hips);hips.add(M(ZG.pelvis,pants));
  const spine=G();spine.position.y=.06;hips.add(spine);spine.add(M(fat?ZG.fat:ZG.torso,this.shirt));
  const neck=G();neck.position.y=.52;spine.add(neck);neck.add(M(ZG.neck,this.skin,false));
  const head=G();head.position.y=-.02;neck.add(head);head.add(M(ZG.head,this.skin),M(ZG.jaw,this.skin,false));head.rotation.z=this.tilt;
  const em=feral?eyeMatF:eyeMatN;for(const sx of[-.045,.045]){const e=M(ZG.eye,em,false);e.position.set(sx,.165,.128);head.add(e)}
  const arms=[];for(const sx of[-1,1]){const sh=G();sh.position.set(sx*(fat?.27:.21),.46,0);spine.add(sh);const up=M(ZG.upper,r()<.5?this.shirt:this.skin);sh.add(up);const el=G();el.position.y=-.3;sh.add(el);el.add(M(ZG.fore,this.skin,false));const hd=M(ZG.hand,this.skin,false);hd.position.y=-.28;el.add(hd);arms.push({sh,el})}
  const legs=[];for(const sx of[-1,1]){const hp=G();hp.position.set(sx*.09,-.02,0);hips.add(hp);hp.add(M(ZG.thigh,pants));const kn=G();kn.position.y=-.45;hp.add(kn);kn.add(M(ZG.shin,pants));const ft=M(ZG.foot,shoe,false);ft.position.y=-.45;kn.add(ft);legs.push({hp,kn})}
  const sc=fat?1.04:.93+r()*.12;root.scale.setScalar(sc);this.h=1.8*sc;
  Object.assign(this,{g:root,hips,spine,head,neck,arms,legs});scene.add(root);
 }
 remove(){scene.remove(this.g);this.skin.dispose();this.shirt.dispose()}
}
function isNight(){const h=time*24;return h>=22||h<6}
function bloodNow(){const h=time*24,per=testMode?1:7;return(day%per===0&&h>=22)||(day>1&&(day-1)%per===0&&h<4)}
function topSurface(x,z){for(let y=WH-2;y>0;y-=.5){if(solidAt(x,y,z)){let lo=y,hi=y+.5;for(let k=0;k<5;k++){const m=(lo+hi)/2;if(solidAt(x,m,z))lo=m;else hi=m}return hi}}return -1}
function spawnZombie(kind,minD=24,maxD=38){
 for(let k=0;k<14;k++){const a=Math.random()*6.283,d=minD+Math.random()*(maxD-minD);const x=P.pos.x+Math.cos(a)*d,z=P.pos.z+Math.sin(a)*d;
  if(x<6||z<6||x>WX-6||z>WZ-6)continue;const y=topSurface(x,z);if(y<SEA+.3)continue;if(objSolid(x,y-.2,z))continue;if(B(Math.floor(x),Math.floor(y-.5),Math.floor(z)))continue;
  zombies.push(new Zombie(x,y+.02,z,kind));return true}return false}
const blockDmg=new Map();
function damageBlock(x,y,z,amt){let b=B(x,y,z);if(!b)return;if(b===DOORT){y--;b=B(x,y,z);if(b!==DOOR)return}crackDirty=true;const i=bi(x,y,z);const d=(blockDmg.get(i)||0)+amt;
 if(d>=BLK[b].hp){setBlock(x,y,z,0);burstAt(x+.5,y+.5,z+.5,b===GLASS?[180,200,210]:[120,110,100],14);sfx(b===GLASS?'glass':'break',vol3(x+.5,y+.5,z+.5))}else blockDmg.set(i,d)}
const vol3=(x,y,z)=>1/(1+Math.hypot(P.pos.x-x,P.pos.y-y,P.pos.z-z)/6);
let shake=0;
function hurt(d,from){if(state!=='play')return;P.hp-=d;hurtFx=1;sfx('hurt');const h=$('#hurt');h.style.opacity=.9;setTimeout(()=>h.style.opacity=0,200);shake=.3;
 if(from){P.vel.x+=from.x*4;P.vel.z+=from.z*4}if(P.hp<=0)die()}
function digTerrain(gx,gy,gz){if(gy<=1)return 0;const i=gi(gx,gy,gz);if(dens[i]<=0)return 0;const m=gmat[i];dens[i]=-1;densMods.set(i,[-1,m]);markTerrain(gx,gz);
 if(gx<WX&&gz<WZ)killTuft(gx,gz);if(gx>0&&gz>0)killTuft(gx-1,gz-1);if(gx>0&&gz<WZ)killTuft(gx-1,gz);if(gz>0&&gx<WX)killTuft(gx,gz-1);return m}
/* ================= navigace zombíků (mapa směrů) ================= */
// Dijkstra od hráče přes sloupce XZ v okruhu NAV_R. Cena je čas v sekundách: chůze + prokousání bloků (podle zbývajících HP)
// + kopání terénu u strmých stěn. Zombíci jdou po klesající ceně, takže obcházejí zdi a útočí na nejslabší místo obrany (jako v 7DTD).
const NAV_R=40,NAV_N=NAV_R*2+1,NAV_C=NAV_N*NAV_N,NAV_WALK=.28,NAV_DPS=1.3,NAV_JUMP=1.05;
const nav={ox:0,oz:0,gen:0,ready:false,t:0,ms:0,stamp:new Int32Array(NAV_C),closed:new Int32Array(NAV_C),g:new Float32Array(NAV_C),ex:new Float32Array(NAV_C),dist:new Float32Array(NAV_C),
 hi:new Int32Array(NAV_C*8+8),hk:new Float32Array(NAV_C*8+8),hn:0};
const NAV_D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function navPush(i,k){let n=nav.hn++;const H=nav.hi,K=nav.hk;while(n>0){const p=(n-1)>>1;if(K[p]<=k)break;H[n]=H[p];K[n]=K[p];n=p}H[n]=i;K[n]=k}
function navPop(){const H=nav.hi,K=nav.hk,top=H[0];const n=--nav.hn;if(n>0){const i=H[n],k=K[n];let j=0;for(;;){let c=2*j+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;H[j]=H[c];K[j]=K[c];j=c}H[j]=i;K[j]=k}return top}
// výška, na které zombík v daném sloupci stojí: terén + podlahy/schody, na které stačí vykročit
function navGround(x,z,y0){const cx=x+.5,cz=z+.5;let y=clamp(Math.floor(y0),1,WH-2),lo,hi;
 if(densAt(cx,y,cz)>0){while(y<WH-1&&densAt(cx,y,cz)>0)y++;lo=y-1;hi=y}else{while(y>0&&densAt(cx,y,cz)<=0)y--;lo=y;hi=y+1}
 for(let k=0;k<5;k++){const m=(lo+hi)/2;if(densAt(cx,m,cz)>0)lo=m;else hi=m}
 let g=hi;for(let k=0;k<4;k++){const c=Math.floor(g+.05),b=B(x,c,z);if(!b)break;const d=BLK[b];if(!d.solid||d.kind==='door'||d.kind==='doortop')break;const top=c+(d.h||1);if(top-g>.6)break;g=top}
 return g}
function navChew(x,y,z){const b=B(x,y,z);if(!b)return 0;const d=BLK[b];if(!d.solid)return 0;
 if(d.kind==='door'||d.kind==='doortop'){if(doorOpenAt(x,y,z))return 0;if(b===DOORT&&B(x,y-1,z)===DOOR)return 0}
 return 1+Math.max(0,d.hp-(blockDmg.get(bi(x,y,z))||0))/NAV_DPS}
// cena za vstup do sloupce: prokousání bloků v prostoru těla, výskok na nízký blok, voda; auta a balvany jsou neprůchozí
function navExtra(x,z,g){if(objSolid(x+.5,g+.6,z+.5)||objSolid(x+.5,g+1.4,z+.5))return Infinity;
 const c0=Math.floor(g+.05),s0=navChew(x,c0,z),s1=navChew(x,c0+1,z),s2=g+1.75>c0+2?navChew(x,c0+2,z):0;let e=0;
 const sol=y=>{const b=B(x,y,z);return!!b&&BLK[b].solid&&!((BLK[b].kind==='door'||BLK[b].kind==='doortop')&&doorOpenAt(x,y,z))};
 if(s0&&!sol(c0+1)&&!sol(c0+2)){const b=BLK[B(x,c0,z)];e=c0+(b.h||1)-g<=NAV_JUMP?.4:s0}else e=s0+s1+s2;
 if(g<SEA-.6)e+=.6;return e}
// výška země se cachuje po sloupcích; maže ji markTerrain (kopání, stavění terénu) a setBlock
const navGC=new Float32Array(WX*WZ).fill(NaN),navGY=new Float32Array(WX*WZ);
function navInvalidate(x,z){for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const cx=x+dx,cz=z+dz;if(cx>=0&&cz>=0&&cx<WX&&cz<WZ)navGC[cz*WX+cx]=NaN}}
function navReset(){navGC.fill(NaN);nav.ready=false}
function navTouch(i){if(nav.stamp[i]===nav.gen)return;nav.stamp[i]=nav.gen;nav.dist[i]=Infinity;
 const x=nav.ox+i%NAV_N,z=nav.oz+((i/NAV_N)|0);if(x<1||z<1||x>=WX-1||z>=WZ-1){nav.g[i]=0;nav.ex[i]=Infinity;return}
 const ci=z*WX+x;let g=navGC[ci];if(g!==g||Math.abs(navGY[ci]-nav.refY)>4){g=navGround(x,z,nav.refY+4);navGC[ci]=g;navGY[ci]=nav.refY}nav.g[i]=g;nav.ex[i]=navExtra(x,z,g)}
const navClimb=dh=>dh>NAV_JUMP?(dh-.8)*4:0;
function navEdge(v,u,diag){return(diag?NAV_WALK*1.414:NAV_WALK)+nav.ex[u]+navClimb(nav.g[u]-nav.g[v])}
function navBuild(){const t0=performance.now(),N=NAV_N;
 nav.ox=Math.floor(P.pos.x)-NAV_R;nav.oz=Math.floor(P.pos.z)-NAV_R;nav.refY=P.pos.y;nav.gen++;nav.hn=0;
 const s=NAV_R*N+NAV_R;navTouch(s);nav.ex[s]=0;nav.dist[s]=0;navPush(s,0);
 while(nav.hn){const u=navPop();if(nav.closed[u]===nav.gen)continue;nav.closed[u]=nav.gen;const ux=u%N,uz=(u/N)|0,du=nav.dist[u];
  for(let k=0;k<8;k++){const vx=ux+NAV_D[k][0],vz=uz+NAV_D[k][1];if(vx<0||vz<0||vx>=N||vz>=N)continue;const v=vz*N+vx;navTouch(v);if(nav.closed[v]===nav.gen)continue;
   const diag=k>=4;if(diag){const a=uz*N+vx,b=vz*N+ux;navTouch(a);navTouch(b);if(!(nav.ex[a]<.01&&nav.ex[b]<.01))continue}
   const c=du+navEdge(v,u,diag);if(c<nav.dist[v]){nav.dist[v]=c;navPush(v,c)}}}
 nav.ready=true;nav.ms=performance.now()-t0}
// směr pro zombíka: k sousedovi s nejnižší cenou; v otevřeném terénu (cena ≈ přímá vzdálenost) rovnou na hráče
const navOut=[0,0];
function navDir(z){if(!nav.ready)return null;const N=NAV_N,lx=Math.floor(z.pos.x)-nav.ox,lz=Math.floor(z.pos.z)-nav.oz;
 if(lx<0||lz<0||lx>=N||lz>=N)return null;const v=lz*N+lx;if(nav.stamp[v]!==nav.gen)return null;const dv=nav.dist[v];if(!(dv<1e9)||dv===0)return null;
 if(dv<=Math.hypot(lx-NAV_R,lz-NAV_R)*NAV_WALK*1.09+.3)return null;
 let best=-1,bc=Infinity;
 for(let k=0;k<8;k++){const ux=lx+NAV_D[k][0],uz=lz+NAV_D[k][1];if(ux<0||uz<0||ux>=N||uz>=N)continue;const u=uz*N+ux;if(nav.stamp[u]!==nav.gen||!(nav.dist[u]<1e9))continue;
  const diag=k>=4;if(diag){const a=lz*N+ux,b=uz*N+lx;if(nav.stamp[a]!==nav.gen||nav.stamp[b]!==nav.gen||!(nav.ex[a]<.01&&nav.ex[b]<.01))continue}
  const c=nav.dist[u]+navEdge(v,u,diag);if(c<bc){bc=c;best=u}}
 if(best<0)return null;const tx=nav.ox+best%N+.5-z.pos.x,tz=nav.oz+((best/N)|0)+.5-z.pos.z,l=Math.hypot(tx,tz)||1;navOut[0]=tx/l;navOut[1]=tz/l;return navOut}
function updZombies(dt){
 const night=isNight(),bm=bloodNow(),tnow=performance.now()/1000;
 nav.t-=dt;if(nav.t<=0&&state==='play'&&zombies.some(z=>!z.dead)){nav.t=.5;navBuild()}
 for(let i=zombies.length-1;i>=0;i--){
  const z=zombies[i];
  if(z.dead){z.deadT+=dt;const f=Math.min(1,z.deadT*2.2);z.g.rotation.x=-f*1.45;z.g.position.y=z.pos.y+Math.sin(f*Math.PI)*.15-Math.max(0,z.deadT-7)*.3;if(z.deadT>9){z.remove();zombies.splice(i,1)}continue}
  const dx=P.pos.x-z.pos.x,dz=P.pos.z-z.pos.z,dy=P.pos.y-z.pos.y,dist=Math.hypot(dx,dz)||.001;
  if(dist>80&&!bm){z.remove();zombies.splice(i,1);continue}
  const chase=state==='play'&&(bm||(night?dist<55:dist<18)||z.hp<z.maxHp||(noiseT>0&&z.pos.distanceTo(noisePos)<noiseR));
  const run=chase&&(bm||night||z.kind==='feral')&&z.kind!=='fat';
  let spd=(run?(bm?4.4:4.0):1.25)*z.spd;
  const fx=Math.floor(z.pos.x),fz=Math.floor(z.pos.z),fy=Math.floor(z.pos.y+.1);
  if(B(fx,fy,fz)===SPIKES){spd*=.4;z.hp-=22*dt;damageBlock(fx,fy,fz,dt*1.3);z.flash=.05;if(z.hp<=0){killZombie(z);continue}}
  let dirx,dirz;
  if(chase){const nd=dist>2.5?navDir(z):null;if(nd){dirx=nd[0];dirz=nd[1]}else{dirx=dx/dist;dirz=dz/dist}if(z.side){const s=z.side>0?1:-1;const nx=dirx*.3-dirz*s,nz=dirz*.3+dirx*s,l=Math.hypot(nx,nz);dirx=nx/l;dirz=nz/l;z.side-=Math.sign(z.side)*dt;if(Math.abs(z.side)<.05)z.side=0}}
  else{z.wT-=dt;if(z.wT<=0){z.wander+=Math.random()*2-1;z.wT=2+Math.random()*4}dirx=Math.cos(z.wander);dirz=Math.sin(z.wander);spd*=.4}
  const near=chase&&dist<1.05&&Math.abs(dy)<1.6;
  const tv=near?0:spd,k=1-Math.exp(-7*dt);
  z.vel.x+=(dirx*tv-z.vel.x)*k;z.vel.z+=(dirz*tv-z.vel.z)*k;z.vel.y-=26*dt;if(z.vel.y<-40)z.vel.y=-40;
  if(z.inWater){z.vel.y=Math.max(z.vel.y,1.5);z.vel.x*=.97;z.vel.z*=.97}
  const r=move(z,dt);let chewing=false;
  if((r.bx||r.bz)&&chase){
   const ax=z.pos.x+dirx*.75,az=z.pos.z+dirz*.75,cx=Math.floor(ax),cz=Math.floor(az);
   // bloky v celé výšce těla (nad výškou kroku až po hlavu) – jinak zombík nedokončí díru, když stojí níž než zeď
   const HYS=[.6,1.2,Math.min(1.74,z.h-.06)];
   let tb=null;for(const hy of HYS){const cy=Math.floor(z.pos.y+hy);const b=B(cx,cy,cz);if(b&&BLK[b].solid){tb=[cx,cy,cz];break}}
   if(!tb){const cx2=Math.floor(z.pos.x+Math.sign(dirx)*.7),cz2=Math.floor(z.pos.z+Math.sign(dirz)*.7);for(const [qx,qz] of[[cx2,fz],[fx,cz2]])for(const hy of HYS){const cy=Math.floor(z.pos.y+hy);const b=B(qx,cy,qz);if(!tb&&b&&BLK[b].solid)tb=[qx,cy,qz]}}
   if(tb){chewing=true;z.chew+=dt;if(z.chew>=1){z.chew=0;z.swing=1;damageBlock(tb[0],tb[1],tb[2],bm?1.6:1);sfx('thud',vol3(tb[0],tb[1],tb[2])*.9)}}
   else if(z.onGround){if(!bodyHit(z,z.pos.x+dirx*.4,z.pos.y+1.1,z.pos.z+dirz*.4))z.vel.y=7.4;z.stuck+=dt;
    if(z.stuck>1.4){z.stuck=0;if(objSolid(ax,z.pos.y+1,az)||Math.random()<.5)z.side=(Math.random()<.5?-1:1)*1.2;else{const gx=Math.round(ax),gz=Math.round(az),gy=Math.round(z.pos.y+.8);if(D(gx,gy,gz)>0){digTerrain(gx,gy,gz);z.swing=1}else if(D(gx,gy+1,gz)>0){digTerrain(gx,gy+1,gz);z.swing=1}}}}
  }else z.stuck=Math.max(0,z.stuck-dt);
  if(near){z.atk+=dt;if(z.atk>=1.1){z.atk=0;z.swing=1;hurt((bm?12:8)+day*.9+(z.kind==='fat'?5:0),{x:dirx,z:dirz})}}else z.atk=Math.max(0,z.atk-dt*.5);
  z.groan-=dt;if(z.groan<=0){z.groan=4+Math.random()*9;if(dist<28)sfx('groan',1/(1+dist/5))}
  // animace
  const hs=Math.hypot(z.vel.x,z.vel.z);z.ph+=dt*hs*(run?2.6:3.4);const a=Math.min(1,hs/1.2)*(run?.95:.5),s=Math.sin(z.ph);
  z.legs[0].hp.rotation.x=-s*a;z.legs[1].hp.rotation.x=s*a;z.legs[0].kn.rotation.x=Math.max(0,Math.cos(z.ph))*a*1.4;z.legs[1].kn.rotation.x=Math.max(0,-Math.cos(z.ph))*a*1.4;
  z.swing=Math.max(0,z.swing-dt*3);const sw=Math.sin(z.swing*Math.PI);
  z.spine.rotation.x=(run?.38:.16)+Math.sin(z.ph*2)*.04+sw*.25;z.spine.rotation.z=Math.sin(z.ph)*(run?.05:.1);z.hips.position.y=.93-Math.abs(Math.cos(z.ph))*.04*a;
  for(let j=0;j<2;j++){const A=z.arms[j],ss=j?1:-1;if(run){A.sh.rotation.x=-.6+ss*s*.9-sw*1.2;A.el.rotation.x=-1.1}else{A.sh.rotation.x=-1.35+ss*s*.12+Math.sin(tnow*2+j)*.05-sw*.7+sw*1.4*(j?0:1)*0;A.el.rotation.x=-.25-sw*.4}A.sh.rotation.z=ss*.08}
  z.head.rotation.x=-.2+(chewing?Math.sin(tnow*14)*.1:0);
  z.g.position.copy(z.pos);const ang=Math.atan2(chase?dirx:z.vel.x,chase?dirz:z.vel.z);let da=ang-z.g.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));z.g.rotation.y+=da*Math.min(1,dt*8);
  z.flash=Math.max(0,z.flash-dt);const fl=z.flash>0?.5:0;z.skin.emissive.setRGB(fl,0,0);z.shirt.emissive.setRGB(fl,0,0);
 }
 for(let a=0;a<zombies.length;a++)for(let b=a+1;b<zombies.length;b++){const A=zombies[a],Bz=zombies[b];if(A.dead||Bz.dead)continue;const dx=Bz.pos.x-A.pos.x,dz=Bz.pos.z-A.pos.z,d=Math.hypot(dx,dz);
  if(d<.6&&d>1e-4&&Math.abs(A.pos.y-Bz.pos.y)<1.5){const p=(.6-d)/2/d;A.vel.x-=dx*p*6;A.vel.z-=dz*p*6;Bz.vel.x+=dx*p*6;Bz.vel.z+=dz*p*6}}
}
let kills=0;
function killZombie(z,head){z.dead=true;z.deadT=0;sfx('flesh');kills++;if(head)run.heads++;addXP((z.kind==='fat'?55:z.kind==='feral'?45:28)+day*2+(head?8:0));if(head){z.head.visible=false;burstAt(z.pos.x,z.pos.y+1.65,z.pos.z,[110,10,10],16)}
 if(Math.random()<.55)give(106,1);if(Math.random()<.2)give(102,2);if(z.kind==='feral'&&Math.random()<.35)give(104,1);if(z.kind==='fat'&&Math.random()<.5)give(113,1)}
function hitZombie(z,dmg,part,dir,kb=4){
 const head=part==='head';const d=dmg*(head?2.4:1);z.hp-=d;z.flash=.15;z.vel.x+=dir.x*kb;z.vel.z+=dir.z*kb;if(kb>2)z.vel.y=2.2;z.swing=0;
 burstAt(z.pos.x,z.pos.y+(head?1.6:1.1),z.pos.z,[120,14,14],head?9:5);if(Math.random()<.7)bloodDecal(z.pos.x,z.pos.y,z.pos.z);sfx('flesh');if(head)hitMarker(true);else hitMarker(false);
 if(z.hp<=0)killZombie(z,head);
}
function hitMarker(head){const c=$('#cross');c.classList.remove('hit','head');void c.offsetWidth;c.classList.add(head?'head':'hit')}
let spawnT=0,hordeLeft=0,wasBlood=false;
function updSpawns(dt){
 const night=isNight(),bm=bloodNow();
 if(bm&&!wasBlood){hordeLeft=12+day*3;msg('Krvavý měsíc vychází. Horda tě cítí!','r');sfx('horde')}
 if(!bm&&wasBlood){hordeLeft=0;run.moons++;msg('Přežil jsi krvavý měsíc! +3 000 bodů','g')}
 wasBlood=bm;$('#bloodv').style.opacity=bm?1:0;
 spawnT-=dt;if(spawnT>0)return;spawnT=bm?Math.max(.7,1.2-day*.02):Math.max(1.1,2.6-day*.08);
 const alive=zombies.filter(z=>!z.dead).length,fr=Math.min(.35,day*.025),kind=()=>{const q=Math.random();return q<.12+fr*.3?'fat':(night&&q<.35+fr)||(bm&&q<.5+fr)?'feral':'walker'};
 if(bm){if(hordeLeft>0&&alive<Math.min(34,22+day)&&spawnZombie(kind(),20,32))hordeLeft--;if(hordeLeft<=0&&alive<5)hordeLeft=4;return}
 const max=night?6+Math.min(20,Math.floor(day*1.5)):3+Math.min(6,day>>1);if(alive<max)spawnZombie(kind());
}

/* ================= šípy a částice ================= */
const arrows=[];let arrowGeo;
function shootArrow(power){
 if(!arrowGeo){const s=new THREE.CylinderGeometry(.012,.012,.75,5);s.rotateX(Math.PI/2);const t=new THREE.ConeGeometry(.03,.09,5);t.rotateX(Math.PI/2);t.translate(0,0,.41);arrowGeo=mergeGeos([s,t])}
 const m=new THREE.Mesh(arrowGeo,new THREE.MeshLambertMaterial({color:0x8a6a44}));const o=eye().clone(),d=rayD.clone();
 d.x+=(Math.random()-.5)*.01*(1.2-power);d.y+=(Math.random()-.5)*.01*(1.2-power);d.normalize();m.position.copy(o);scene.add(m);
 arrows.push({m,p:o,v:d.multiplyScalar(14+34*power),dmg:12+22*power,t:0,stuck:false})}
function updArrows(dt){
 for(let i=arrows.length-1;i>=0;i--){const a=arrows[i];a.t+=dt;if(a.stuck){if(a.t>12){scene.remove(a.m);arrows.splice(i,1)}continue}
  a.v.y-=9.8*dt;const steps=Math.ceil(a.v.length()*dt/.15);let done=false;
  for(let s=0;s<steps&&!done;s++){a.p.addScaledVector(a.v,dt/steps);
   for(const z of zombies){if(z.dead)continue;if(Math.abs(a.p.x-z.pos.x)<.32&&Math.abs(a.p.z-z.pos.z)<.32&&a.p.y>z.pos.y&&a.p.y<z.pos.y+z.h){const part=a.p.y>z.pos.y+z.h-.32?'head':'body';const dl=Math.hypot(a.v.x,a.v.z)||1;hitZombie(z,a.dmg,part,{x:a.v.x/dl,z:a.v.z/dl},1);scene.remove(a.m);arrows.splice(i,1);done=true;break}}
   if(!done)for(const an of animals){if(an.dead)continue;if(Math.abs(a.p.x-an.pos.x)<an.w+.15&&Math.abs(a.p.z-an.pos.z)<(an.kind==='deer'?.7:.25)&&a.p.y>an.pos.y&&a.p.y<an.pos.y+an.h+.2){const dl=Math.hypot(a.v.x,a.v.z)||1;hitAnimal(an,a.dmg,{x:a.v.x/dl,z:a.v.z/dl});scene.remove(a.m);arrows.splice(i,1);done=true;break}}
   if(done)break;if(solidAt(a.p.x,a.p.y,a.p.z)){a.stuck=true;a.t=0;sfx('thud',vol3(a.p.x,a.p.y,a.p.z)*.6);done=true}}
  if(!done||a.stuck){a.m.position.copy(a.p);if(!a.stuck)a.m.lookAt(tmpP.copy(a.p).add(a.v))}
  if(a.t>8&&!a.stuck){scene.remove(a.m);arrows.splice(i,1)}}
}
const parts=[];
function burstAt(x,y,z,rgb,n=10){if(!parts.length){const g=new THREE.BoxGeometry(.07,.07,.07);for(let i=0;i<60;i++){const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial());m.visible=false;m.userData={v:new THREE.Vector3(),t:0};scene.add(m);parts.push(m)}}
 for(let k=0;k<n;k++){const m=parts[burstAt.i=(burstAt.i||0)+1,burstAt.i%parts.length];m.visible=true;m.position.set(x+(Math.random()-.5)*.4,y+(Math.random()-.5)*.4,z+(Math.random()-.5)*.4);m.material.color.setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255).convertSRGBToLinear();m.userData.v.set(Math.random()*4-2,Math.random()*3.5+.5,Math.random()*4-2);m.userData.t=.5+Math.random()*.5}}
function updParts(dt){for(const m of parts){if(!m.visible)continue;const u=m.userData;u.t-=dt;if(u.t<=0){m.visible=false;continue}u.v.y-=14*dt;m.position.addScaledVector(u.v,dt)}}

/* ================= ruka a nástroje ve výhledu ================= */
const vm=new THREE.Group();camera.add(vm);
let vmParts=null,heldId=-1,swingT=0,bowDraw=0;
const VMAT=o=>{o.depthTest=false;o.depthWrite=false;o.transparent=true;o.fog=false;return o};
function vmInit(){
 const skin=VMAT(new THREE.MeshLambertMaterial({color:lin(0xc49a7c)})),sleeve=VMAT(new THREE.MeshLambertMaterial({map:mkTex(TEXC.cloth,1),color:lin(0x4b5440)}));
 const arm=new THREE.Group();const fore=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.42,10),skin);fore.rotation.x=Math.PI/2;fore.position.z=.16;
 const slv=new THREE.Mesh(new THREE.CylinderGeometry(.065,.07,.24,10),sleeve);slv.rotation.x=Math.PI/2;slv.position.z=.38;const fist=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8).scale(1,.9,1.2),skin);fist.position.z=-.07;
 arm.add(fore,slv,fist);arm.position.set(.3,-.3,-.45);arm.rotation.set(.1,-.12,0);vm.add(arm);
 const item=new THREE.Group();item.position.set(0,0,-.07);arm.add(item);
 const left=new THREE.Group();const lf=fore.clone(),ls=slv.clone(),lh=fist.clone();left.add(lf,ls,lh);left.position.set(-.28,-.32,-.5);left.rotation.set(.1,.25,0);left.visible=false;vm.add(left);
 vmParts={arm,item,left,skin};
}
const wood=()=>VMAT(new THREE.MeshLambertMaterial({map:TEX.bark||(TEX.bark=mkTex(TEXC.bark,1)),color:0xd8c0a0})),stone=()=>VMAT(new THREE.MeshLambertMaterial({map:TEX.rock||(TEX.rock=mkTex(TEXC.rock,1))})),metal=()=>VMAT(new THREE.MeshPhongMaterial({color:0xb8c0c8,shininess:90,specular:0xffffff}));
function vmModel(id){
 const g=new THREE.Group(),it=IT[id],add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.renderOrder=20;g.add(m);return m};
 const handle=(l)=>add(new THREE.CylinderGeometry(.018,.022,l,8),wood(),0,l*.32,0);
 switch(it.model){
  case'axe':handle(.55);add(new THREE.BoxGeometry(.04,.12,.17),stone(),0,.42,.06,0,0,0);break;
  case'shovel':handle(.6);add(new THREE.BoxGeometry(.015,.2,.15),stone(),0,.5,0);break;
  case'club':add(new THREE.CylinderGeometry(.05,.025,.6,8),wood(),0,.2,0);break;
  case'machete':add(new THREE.CylinderGeometry(.02,.02,.14,8),VMAT(new THREE.MeshLambertMaterial({color:0x222222})),0,0,0);add(new THREE.BoxGeometry(.008,.5,.06),metal(),0,.32,.01);break;
  case'pick':handle(.55);add(new THREE.BoxGeometry(.03,.04,.42),metal(),0,.4,0,.2,0,0);break;
  case'hammer':handle(.45);add(new THREE.BoxGeometry(.06,.07,.18),stone(),0,.34,.02);break;
  case'bow':{const c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,-.45,0),new THREE.Vector3(0,0,-.32),new THREE.Vector3(0,.45,0));add(new THREE.TubeGeometry(c,16,.014,6),wood(),0,0,0);
   const st=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-.45,0),new THREE.Vector3(0,0,0),new THREE.Vector3(0,.45,0)]);const line=new THREE.Line(st,VMAT(new THREE.LineBasicMaterial({color:0xdddddd})));line.renderOrder=21;g.add(line);g.userData.string=st;
   const ar=add(new THREE.CylinderGeometry(.008,.008,.7,5),VMAT(new THREE.MeshLambertMaterial({color:0x8a6a44})),0,0,-.1,Math.PI/2,0,0);g.userData.arrow=ar;break}
  default:{
   if(it.place&&BLK[it.place].kind==='cube'){add(new THREE.BoxGeometry(.18,.18,.18),VMAT(new THREE.MeshLambertMaterial({map:mkTex(TEXC[BLK[it.place].tex],1)})),0,.08,-.02,.3,.5,0)}
   else if([110,111,112].includes(id)){const gl=VMAT(new THREE.MeshPhongMaterial({color:0xcfe6ee,opacity:.35,shininess:90}));gl.opacity=.35;add(new THREE.CylinderGeometry(.045,.045,.13,12),gl,0,.06,0);if(id>110)add(new THREE.CylinderGeometry(.04,.04,.09,12),VMAT(new THREE.MeshLambertMaterial({color:id===111?0x6a5a2a:0x4a8ad0})),0,.04,0);add(new THREE.CylinderGeometry(.047,.047,.02,12),VMAT(new THREE.MeshLambertMaterial({color:0x888c90})),0,.13,0)}
   else if(id===113){add(new THREE.CylinderGeometry(.045,.045,.11,14),VMAT(new THREE.MeshPhongMaterial({color:0xaab0b8,shininess:60})),0,.06,0);add(new THREE.CylinderGeometry(.046,.046,.06,14),VMAT(new THREE.MeshLambertMaterial({color:0xa82a30})),0,.06,0)}
   else if(id===106||id===107){add(new THREE.SphereGeometry(.07,10,8).scale(1.3,.8,1),VMAT(new THREE.MeshLambertMaterial({color:id===106?0xb0404a:0x7a3e18})),0,.06,0)}
   else if(id===100){add(new THREE.CylinderGeometry(.05,.05,.3,8),wood(),0,.05,0,0,0,1.4)}
   else if(id===101||id===103){add(new THREE.IcosahedronGeometry(.07,0),VMAT(new THREE.MeshLambertMaterial({color:id===101?0x8a8884:0x6a4a30})),0,.07,0)}
   else if(id===104){add(new THREE.BoxGeometry(.12,.04,.08),metal(),0,.06,0,0,.4,0)}
   else if(id===109){add(new THREE.CylinderGeometry(.04,.04,.07,12),VMAT(new THREE.MeshLambertMaterial({color:0xeeeae0})),0,.06,0,0,0,1.57)}
   else if(id===17){add(new THREE.CylinderGeometry(.02,.025,.4,6),wood(),0,.18,0);add(new THREE.SphereGeometry(.04,8,6).scale(1,1.6,1),VMAT(new THREE.MeshBasicMaterial({color:0xffa040})),0,.4,0)}
   else{const t=new THREE.CanvasTexture(ICANV[id]);t.encoding=THREE.sRGBEncoding;add(new THREE.PlaneGeometry(.22,.22),VMAT(new THREE.MeshBasicMaterial({map:t,alphaTest:.4,side:THREE.DoubleSide})),0,.1,-.02,-.3,-.4,0)}}
 }
 return g;
}
function updateHeld(){const s=inv[sel],id=s?s.id:0;if(id===heldId)return;heldId=id;const it=vmParts.item;while(it.children.length)it.remove(it.children[0]);vmParts.left.visible=false;bowDraw=0;
 if(!id)return;const m=vmModel(id);if(IT[id].bow)m.rotation.set(0,0,.12);else if(IT[id].model)m.rotation.set(-.45,0,-.1);it.add(m)}
function updViewmodel(dt,moving){
 const it=inv[sel]?IT[inv[sel].id]:null,isBow=it&&it.bow;
 swingT=Math.max(0,swingT-dt*3.4);const sw=Math.sin(swingT*Math.PI);const bob=Math.sin(P.bob)*.012,bob2=Math.abs(Math.cos(P.bob))*.012;
 const A=vmParts.arm;
 if(isBow){A.position.set((aiming?-.02:-.16)+bob,-.2+bob2,-.5);A.rotation.set(0,0,0);const m=vmParts.item.children[0];if(m){m.rotation.set(0,0,aiming?.05:.3);m.position.set(-.06,.06,0);const st=m.userData.string;if(st){const p=st.attributes.position;p.setZ(1,bowDraw*.22);p.needsUpdate=true}if(m.userData.arrow){m.userData.arrow.visible=count(118)>0;m.userData.arrow.position.z=-.12+bowDraw*.22}}}
 else{A.position.set(.3+bob,-.3+bob2-sw*.05,-.45+sw*.05);A.rotation.set(.1-sw*1.1,-.12+sw*.3,sw*.2)}
}
