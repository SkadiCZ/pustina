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
// ---- zombík: souvislé tělo s kostrou (SDF → SkinnedMesh), hlava a ruce zvlášť s jemnějším rozlišením ----
// Oblasti materiálu: 0 kůže, 1 tričko, 2 kalhoty, 3 boty, 4 rána/maso, 5 zuby a nehty, 6 vlasy
// Kosti: 0 boky, 1 páteř, 2 krk, 3 hlava, 4 rameno L, 5 loket L, 6 rameno P, 7 loket P, 8 kyčel L, 9 koleno L, 10 kyčel P, 11 koleno P
const ZA=.65;// rozpažení v klidové póze (A-póza), aby se váhy paží nemíchaly s trupem
function zBodyModel(kind){
 const fat=kind==='fat',fer=kind==='feral',it=[],A=(s,k,tag,bone)=>it.push({s,k,tag,bone});
 const sw=fat?.27:.21,ca=Math.sin(ZA),cb=Math.cos(ZA);
 // trup
 A(SDF.ell(0,.95,0,fat?.2:.16,.12,fat?.15:.115),.04,2,0);// pánev
 A(SDF.ell(0,.9,-.055,fat?.17:.13,.1,.08),.05,2,0);// hýždě
 if(fat){A(SDF.ell(0,1.12,.05,.26,.26,.24),.08,1,1);A(SDF.ell(0,1.32,0,.23,.16,.15),.06,1,1)}
 else{A(SDF.ell(0,1.1,0,fer?.12:.14,.13,fer?.085:.1),.05,1,1);A(SDF.ell(0,1.3,.005,fer?.155:.17,.15,fer?.1:.115),.05,1,1)}
 A(SDF.cap(-sw+.03,1.43,-.01,sw-.03,1.43,-.01,.055,.055),.05,1,1);// ramena a trapézy
 A(SDF.ell(0,1.32,-.07,fat?.19:.14,.12,.05),.04,1,1);// lopatky
 // krk
 A(SDF.cap(0,1.42,-.005,0,1.54,.012,fat?.062:.05,.044),.03,0,2);A(SDF.cap(0,1.52,.01,0,1.58,.02,.042,.04),.02,0,3);
 // límec a lem trička
 A(SDF.tor(0,1.45,0,fat?.075:.062,.012),.01,1,1);
 // paže (A-póza)
 for(const sx of[-1,1]){const S=[sx*sw,1.44,0],d=[sx*ca,-cb,0],E=S.map((v,i)=>v+d[i]*.3),W=E.map((v,i)=>v+d[i]*.27);const bs=sx<0?4:6;
  const ru=fat?.07:fer?.045:.052;A(SDF.sph(S[0]+sx*.01,S[1]-.01,S[2],fat?.08:.062),.04,1,bs);// deltový sval
  A(SDF.cap(...S,...E,ru,ru*.82),.03,fer?0:1,bs);A(SDF.ell(...S.map((v,i)=>v+d[i]*.15+(i===2?.012:0)),ru*.9,.1,ru*.95,0,0,sx*ZA),.03,fer?0:1,bs);
  A(SDF.cap(...E,...W,ru*.8,ru*.58),.025,fat||fer?0:1,bs+1);A(SDF.sph(...E,ru*.78),.02,0,bs+1)}
 // nohy
 for(const sx of[-1,1]){const H=[sx*.095,.92,0],K=[sx*.1,.47,.01],An=[sx*.1,.075,-.01],bh=sx<0?8:10;const t=fat?.11:fer?.075:.088;
  A(SDF.cap(...H,...K,t,t*.7),.04,2,bh);A(SDF.ell(sx*.1,.72,.015,t*.92,.18,t*.95),.04,2,bh);
  A(SDF.sph(...K,t*.72),.02,2,bh+1);A(SDF.cap(...K,...An,t*.68,t*.5),.025,2,bh+1);A(SDF.ell(sx*.1,.32,-.03,t*.6,.1,t*.62),.03,2,bh+1);
  // bota
  A(SDF.box(sx*.1,.045,.05,.045,.038,.115,.03),.02,3,bh+1);A(SDF.ell(sx*.1,.06,.13,.046,.04,.055),.015,3,bh+1);A(SDF.cap(sx*.1,.1,-.01,sx*.1,.16,-.01,.048,.046),.02,3,bh+1);
  A(SDF.tor(sx*.1,.17,-.008,.05,.009),.006,2,bh+1)}// lem nohavice
 return SDF.model(it,{disp:(x,y,z)=>{let d=vnoise3(x*22,y*30,z*22)*.0032+vnoise3(x*60,y*60,z*60)*.0012;
  if(fer&&y>1.14&&y<1.38&&z>0&&Math.abs(x)<.13)d+=Math.max(0,Math.sin(y*92))*.005;// žebra
  return d},dispMax:.012})}
function zPaint(kind){const fer=kind==='feral',fat=kind==='fat';
 return(x,y,z,m,L)=>{const o=m.near(x,y,z,L);let t=o?o.tag:0;const n=vnoise3(x*9+11,y*9,z*9+5),w=vnoise3(x*14,y*14+7,z*14);
  if(t===1||t===2){const thr=fer?.05:fat?.32:.38;if(n>thr+.22)return 4;if(n>thr)return 0}
  if(t===0&&w>.55)return 4;
  if(t===1&&!fat&&y<1.2&&Math.abs(x)>.17&&!fer)return 0;// rukávy končí nad loktem
  return t}}
function zHeadModel(v){
 const it=[],A=(s,k,tag)=>it.push({s,k,tag}),S=(s,k)=>it.push({s,k,sub:1});
 A(SDF.ell(0,.15,-.008,.094,.108,.104),0,0);// lebka
 A(SDF.ell(0,.1,.04,.074,.078,.07),.03,0);// obličejová část
 for(const sx of[-1,1]){A(SDF.sph(sx*.056,.112,.068,.026),.02,0);A(SDF.ell(sx*.096,.118,-.008,.012,.03,.02),.01,0)}// lícní kosti, uši
 A(SDF.cap(-.052,.163,.083,.052,.163,.083,.017,.017),.02,0);// nadočnicové oblouky
 A(SDF.cap(0,.152,.1,0,.104,.122,.0085,.014),.008,0);A(SDF.sph(0,.104,.118,.016),.008,0);// nos
 for(const sx of[-1,1])A(SDF.sph(sx*.014,.1,.11,.011),.006,0);// nosní křídla
 // čelist: spodní čelist pootevřená, brada
 A(SDF.ell(0,.035,.035,.064,.032,.062,-.25,0,0),.025,0);A(SDF.sph(0,.018,.085,.024),.02,0);
 // oční důlky a ústa (vyřezat)
 for(const sx of[-1,1])S(SDF.sph(sx*.036,.136,.104,.022),.012);
 S(SDF.ell(0,.064,.092,.036,v==='feral'?.026:.018,.036),.008);
 A(SDF.ell(0,.064,.07,.032,.022,.025),0,4);// vnitřek úst (tmavé maso)
 // zuby (horní a dolní řada)
 for(let i=-3;i<=3;i++){const a=i*.21,x=Math.sin(a)*.03,z=.084+Math.cos(a)*.012;A(SDF.box(x,.077,z,.0045,.0065,.003,.0015,0,a,0),.002,5);A(SDF.box(x,.051,z-.003,.0042,.006,.003,.0015,0,a,0),.002,5)}
 // rány na lebce
 if(v==='feral'){S(SDF.sph(.06,.2,.04,.025),.01);A(SDF.sph(.06,.2,.04,.018),0,4);S(SDF.sph(-.07,.09,.07,.016),.006)}
 else{S(SDF.sph(-.055,.19,.06,.016),.008);A(SDF.sph(-.055,.19,.06,.011),0,4)}
 // vlasy: řídké chuchvalce na temeni
 if(v!=='feral'){const base=SDF.ell(0,.158,-.012,.1,.114,.11);it.push({s:{b:base.b,f:(x,y,z)=>Math.max(base.f(x,y,z)+vnoise3(x*70,y*40,z*70)*.006+Math.max(0,vnoise3(x*14,y*14,z*14))*.01,.14+z*.5-y,-(z+.075-(y-.1)*.2)-.0)},k:.004,tag:6})}
 return SDF.model(it,{disp:(x,y,z)=>vnoise3(x*55,y*55,z*55)*.0014,dispMax:.004})}
function zHandModel(){// levá ruka v souřadnicích lokte (předloktí míří -y), dlaň dovnitř (+x), prsty zahnuté do drápu
 const it=[],A=(s,k,tag=0)=>it.push({s,k,tag});
 A(SDF.cap(0,-.25,0,0,-.29,0,.026,.024),.01);A(SDF.ell(-.002,-.335,0,.016,.046,.038),.02);
 const zs=[.026,.009,-.009,-.025],L=[[.04,.026,.02],[.044,.028,.021],[.042,.026,.02],[.034,.02,.017]],R=[.0085,.0088,.0082,.0072];
 for(let f=0;f<4;f++){let p=[-.002,-.372+(f===3?.006:0),zs[f]];const dirs=[[.3,-1,0],[.85,-.55,0],[1,-.05,0]];let r=R[f];
  for(let s=0;s<3;s++){const d=dirs[s],l=Math.hypot(...d),q=p.map((v,i)=>v+d[i]/l*L[f][s]);A(SDF.cap(...p,...q,r,r*.88),.004);A(SDF.sph(...q,r*.95),.003);
   if(s===2)A(SDF.cap(q[0]-.004,q[1]-.006,q[2],q[0]+.004,q[1]-.011,q[2],.003,.0025),.001,5);p=q;r*=.88}}
 A(SDF.cap(.01,-.29,.03,.028,-.325,.046,.011,.009),.012);A(SDF.cap(.028,-.325,.046,.045,-.35,.04,.009,.0075),.004);
 return SDF.model(it)}
const mirrorGeo=g=>{const m=g.clone();m.scale(-1,1,1);const ix=m.index.array;for(let i=0;i<ix.length;i+=3){const a=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=a}return m};// scale() překlopí i normály
function zgeo(){ZG={body:{},lod:{},head:{},headL:{}};
 for(const k of['walker','fat','feral']){ZG.body[k]=SDFQ.get('zb-'+k);ZG.lod[k]=SDFQ.get('zl-'+k)}
 for(const v of['walker','feral']){ZG.head[v]=SDFQ.get('zh-'+v);ZG.headL[v]=SDFQ.get('zhl-'+v)}
 ZG.handL=SDFQ.get('zhand');ZG.handR=mirrorGeo(ZG.handL);ZG.eye=new THREE.SphereGeometry(.011,12,10);
 ZT={skin:mkTex(TEXC.skin,1),cloth:mkTex(TEXC.cloth,1),dirt:mkTex(TEXC.dirt,1)}}
// modely pro frontu SDFQ (počítají se ve workerech při načtení stránky)
SDFQ.consts.ZA=ZA;SDFQ.fn(handModel,sleeveModel,zBodyModel,zPaint,zHeadModel,zHandModel);
for(const k of['gun','grip','fist'])SDFQ.add('hand-'+k,{fn:'handModel',args:[k],cell:.0026,opt:{ao:.006},cost:3});
SDFQ.add('sleeve',{fn:'sleeveModel',args:[],cell:.0052,opt:{lip:1.6},cost:2});
for(const k of['walker','fat','feral']){SDFQ.add('zb-'+k,{fn:'zBodyModel',args:[k],cell:.0135,opt:{bones:12,blend:.028,lip:1.15,wide:.075},paint:{fn:'zPaint',args:[k]},cost:8});
 SDFQ.add('zl-'+k,{fn:'zBodyModel',args:[k],cell:.034,opt:{bones:12,blend:.04,lip:1.15,wide:.09},paint:{fn:'zPaint',args:[k]},cost:2})}
for(const v of['walker','feral']){SDFQ.add('zh-'+v,{fn:'zHeadModel',args:[v],cell:.006,opt:{lip:1.15,wide:.04},cost:4});SDFQ.add('zhl-'+v,{fn:'zHeadModel',args:[v],cell:.012,opt:{lip:1.15,wide:.04},cost:1})}
SDFQ.add('zhand',{fn:'zHandModel',args:[],cell:.0045,cost:1});
function zMat(skinC,shirtC,pantsC,hairC,skinning){
 return triplanarMat(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,skinning}),[
  {map:ZT.skin,color:skinC,scale:3.2,rough:.7},{map:ZT.cloth,color:shirtC,scale:2.6,rough:.95},{map:ZT.cloth,color:pantsC,scale:2.4,rough:.95},{map:ZT.dirt,color:0x5a524a,scale:4,rough:.8},
  {map:ZT.skin,color:0x6a1810,scale:6,rough:.4},{map:ZT.skin,color:0xc8b890,scale:12,rough:.35},{map:ZT.cloth,color:hairC,scale:9,rough:.9}],{key:skinning?'zombS':'zombR'})}
const zDark=new THREE.MeshLambertMaterial({color:0x0c0606}),zHair=[0x1a1612,0x3a2c20,0x5a5048,0x24201c,0x6a6258];
// oči: zakalené a vlhké; zuřiví mají slabě žhnoucí
const eyeMatN=new THREE.MeshStandardMaterial({color:lin(0xb8ae94),roughness:.15,emissive:lin(0x2a0604)}),eyeMatF=new THREE.MeshStandardMaterial({color:lin(0xd0a040),roughness:.15,emissive:lin(0x8a3a08)});
const SHIRTS=[0x5a6a7e,0x7e4a3e,0x6a6a58,0x3e3e46,0x7b7f5a,0x8a3434,0xb0a890,0x4a5a4a],PANTS=[0x2c2d36,0x3a3a34,0x40362c,0x243040];
// ---- zombík z .glb (Meshy, bez kostry): síť se napojí na stejnou kostru jako SDF zombík (váhy viz glbSkinGeo v 06) ----
function zGlbGeo(slot,rig){if(ZG.glb&&ZG.glb[slot])return ZG.glb[slot];ZG.glb=ZG.glb||{};const V=(x,y,z)=>new THREE.Vector3(x,y,z),ca=Math.sin(ZA),cb=Math.cos(ZA),S=[];
 S.push([0,V(-.1,.93,0),V(.1,.93,0),rig.tr[0]],[1,V(0,1.0,0),V(0,1.36,0),rig.tr[1]],[2,V(0,1.43,0),V(0,1.52,.01),.05],[3,V(0,1.58,.02),V(0,1.68,0),.1]);
 for(const sx of[-1,1]){const Sh=V(sx*rig.sh[0],rig.sh[1],0),d=V(sx*ca,-cb,0),E=Sh.clone().addScaledVector(d,.3),W=E.clone().addScaledVector(d,.42),bs=sx<0?4:6,bh=sx<0?8:10;
  S.push([bs,Sh,E,.05],[bs+1,E,W,.04]);
  const H=V(sx*rig.hip[0],rig.hip[1],0),K=V(sx*rig.knee[0],rig.knee[1],.01),A=V(sx*rig.ankle[0],rig.ankle[1],0);S.push([bh,H,K,.08],[bh+1,K,A,.055],[bh+1,V(sx*rig.ankle[0],.05,-.06),V(sx*rig.ankle[0],.05,.13),.05])}
 return ZG.glb[slot]=glbSkinGeo(slot,S,12)}
class Zombie{
 constructor(x,y,z,kind){
  if(!ZG)zgeo();
  this.pos=new THREE.Vector3(x,y,z);this.vel=new THREE.Vector3();this.w=.3;this.h=1.8;this.onGround=false;this.landV=0;this.kind=kind;
  const fat=kind==='fat',feral=kind==='feral';this.maxHp=(30+day*5)*(fat?2:feral?1.3:1);this.hp=this.maxHp;this.spd=(fat?.75:1)*(.9+Math.random()*.25)*(feral?1.12:1)*(1+Math.min(.3,(day-1)*.025));
  this.atk=0;this.chew=0;this.groan=14+Math.random()*12;this.ph=Math.random()*6;this.dead=false;this.deadT=0;this.flash=0;this.wander=Math.random()*6.28;this.wT=0;this.stuck=0;this.side=0;this.swing=0;this.tilt=(Math.random()-.5)*.5;
  const r=Math.random,skinC=new THREE.Color().setHSL(.13+r()*.1,.1+r()*.12,.5+r()*.16);
  const cols=[skinC,feral?0x4a4038:SHIRTS[r()*SHIRTS.length|0],PANTS[r()*PANTS.length|0],zHair[r()*zHair.length|0]];
  // tělo (skinning) a pevné části (hlava, ruce) potřebují v r128 oddělené materiály
  // model: u chodce náhodná varianta z načtených (walker, walker2…), jinak podle druhu
  const vars=(kind==='walker'?['walker','walker2','walker3','walker4']:[kind]).filter(k=>GLB[k]&&MSLOTS[k]&&MSLOTS[k].rig),slot=vars[r()*vars.length|0];
  const glb=!!slot,rig=glb&&MSLOTS[slot].rig;this.glb=glb;
  let mat,matR;if(glb){const G=zGlbGeo(slot,rig);mat=G.mat.clone();mat.skinning=true;mat.color.setHSL(0,0,.86+r()*.18);matR=mat}else{mat=zMat(...cols,true);matR=zMat(...cols,false)}this.skin=mat;this.shirt=matR;
  // kosti ve stejné hierarchii jako dřív (animace v updZombies se nemění)
  const Bn=()=>new THREE.Bone(),root=new THREE.Group(),hips=Bn();hips.position.y=.93;
  const spine=Bn();spine.position.y=.06;hips.add(spine);const neck=Bn();neck.position.y=.52;spine.add(neck);const head=Bn();head.position.y=-.02;neck.add(head);
  const sw=fat?.27:.21,arms=[],legs=[],bones=[hips,spine,neck,head];
  // .glb model má vlastní proporce: ramena a kyčle podle orientačních bodů (hips .93 a spine .99 zůstávají kvůli animaci)
  for(const sx of[-1,1]){const sh=Bn();if(glb)sh.position.set(sx*rig.sh[0],rig.sh[1]-.99,0);else sh.position.set(sx*sw,.45,0);spine.add(sh);const el=Bn();el.position.y=-.3;sh.add(el);bones.push(sh,el);arms.push({sh,el,sx})}
  for(const sx of[-1,1]){const hp=Bn();if(glb)hp.position.set(sx*rig.hip[0],rig.hip[1]-.93,0);else hp.position.set(sx*.095,-.01,0);hips.add(hp);const kn=Bn();kn.position.y=glb?rig.knee[1]-rig.hip[1]:-.45;hp.add(kn);bones.push(hp,kn);legs.push({hp,kn})}
  for(const a of arms)a.sh.rotation.z=a.sx*ZA;// klidová póza modelu
  const mk=g=>{const m=new THREE.SkinnedMesh(g,mat);m.castShadow=true;m.frustumCulled=false;return m};
  const body=mk(glb?zGlbGeo(slot).geo:ZG.body[kind]),lod=mk(glb?(GLB[slot+'_lod']?zGlbGeo(slot+'_lod',rig).geo:zGlbGeo(slot).geo):ZG.lod[kind]);root.add(hips,body,lod);root.updateMatrixWorld(true);
  const skel=new THREE.Skeleton(bones);body.bind(skel);lod.bind(skel);lod.visible=false;
  for(const a of arms)a.sh.rotation.z=0;
  const hv=feral?'feral':'walker',hands=[];let hm=null;head.rotation.z=this.tilt;
  if(!glb){hm=new THREE.Mesh(ZG.head[hv],matR);hm.castShadow=true;head.add(hm);
   const em=feral?eyeMatF:eyeMatN;for(const sx of[-.036,.036]){const e=new THREE.Mesh(ZG.eye,em);e.position.set(sx,.135,.093);head.add(e)}
   for(const a of arms){const h=new THREE.Mesh(a.sx<0?ZG.handL:ZG.handR,matR);h.castShadow=true;a.el.add(h);hands.push(h)}}
  const sc=fat?1.04:.93+r()*.12;root.scale.setScalar(sc);this.h=1.8*sc;
  Object.assign(this,{g:root,hips,spine,head,neck,arms,legs,body,lod,hm,hv,hands});scene.add(root);
 }
 // vzdálení zombíci se kreslí hrubší sítí
 lodUpdate(d){const far=d>22;if(this.lod.visible!==far){this.lod.visible=far;this.body.visible=!far;if(this.hm)this.hm.geometry=(far?ZG.headL:ZG.head)[this.hv];for(const h of this.hands)h.visible=!far}}
 remove(){scene.remove(this.g);this.skin.dispose();this.shirt.dispose();this.body.skeleton.dispose()}
}
function isNight(){const h=time*24;return h>=22||h<6}
function bloodNow(){const h=time*24,per=testMode?1:7;return(day%per===0&&h>=22)||(day>1&&(day-1)%per===0&&h<4)}
function topSurface(x,z){for(let y=WH-2;y>0;y-=.5){if(solidAt(x,y,z)){let lo=y,hi=y+.5;for(let k=0;k<5;k++){const m=(lo+hi)/2;if(solidAt(x,m,z))lo=m;else hi=m}return hi}}return -1}
// vidí hráč na bod? (ve výhledu ±70° od směru pohledu a nic pevného mezi očima a bodem)
function seenByPlayer(x,y,z){const ex=P.pos.x,ey=P.pos.y+1.62,ez=P.pos.z,dx=x-ex,dy=y-ey,dz=z-ez,d=Math.hypot(dx,dy,dz);
 if((-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz)/Math.max(.01,Math.hypot(dx,dz))<.34)return false;
 for(let t=.6;t<d-.3;t+=.45){const k=t/d;if(solidAt(ex+dx*k,ey+dy*k,ez+dz*k))return false}return true}
// zombík se objeví potichu a vždy mimo dohled hráče: za zády, nebo schovaný za terénem/budovou (hlava i trup)
function spawnZombie(kind,minD=24,maxD=38){
 for(let k=0;k<24;k++){const a=Math.random()*6.283,d=minD+Math.random()*(maxD-minD);const x=P.pos.x+Math.cos(a)*d,z=P.pos.z+Math.sin(a)*d;
  if(x<6||z<6||x>WX-6||z>WZ-6)continue;const y=topSurface(x,z);if(y<SEA+.3)continue;if(objSolid(x,y-.2,z))continue;if(B(Math.floor(x),Math.floor(y-.5),Math.floor(z)))continue;
  if(seenByPlayer(x,y+1.6,z)||seenByPlayer(x,y+.9,z))continue;
  zombies.push(new Zombie(x,y+.02,z,kind));return true}return false}
const blockDmg=new Map();
function damageBlock(x,y,z,amt){let b=B(x,y,z);if(!b)return;if(b===DOORT){y--;b=B(x,y,z);if(b!==DOOR)return}crackDirty=true;const i=bi(x,y,z);const d=(blockDmg.get(i)||0)+amt;if(state==='play')buildDamaged(x,y,z,b,i,d);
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
// dvě pole: nav = cesta k hráči, navC = cesta ke stavebnímu táboru (pro zombíky, kteří v noci jdou po táboře)
const mkNav=()=>({ox:0,oz:0,gen:0,ready:false,t:0,ms:0,stamp:new Int32Array(NAV_C),closed:new Int32Array(NAV_C),g:new Float32Array(NAV_C),ex:new Float32Array(NAV_C),dist:new Float32Array(NAV_C),
 hi:new Int32Array(NAV_C*8+8),hk:new Float32Array(NAV_C*8+8),hn:0});
const nav=mkNav(),navC=mkNav();
const NAV_D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function navPush(N_,i,k){let n=N_.hn++;const H=N_.hi,K=N_.hk;while(n>0){const p=(n-1)>>1;if(K[p]<=k)break;H[n]=H[p];K[n]=K[p];n=p}H[n]=i;K[n]=k}
function navPop(N_){const H=N_.hi,K=N_.hk,top=H[0];const n=--N_.hn;if(n>0){const i=H[n],k=K[n];let j=0;for(;;){let c=2*j+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;H[j]=H[c];K[j]=K[c];j=c}H[j]=i;K[j]=k}return top}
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
function navReset(){navGC.fill(NaN);nav.ready=false;navC.ready=false}
function navTouch(N_,i){if(N_.stamp[i]===N_.gen)return;N_.stamp[i]=N_.gen;N_.dist[i]=Infinity;
 const x=N_.ox+i%NAV_N,z=N_.oz+((i/NAV_N)|0);if(x<1||z<1||x>=WX-1||z>=WZ-1){N_.g[i]=0;N_.ex[i]=Infinity;return}
 const ci=z*WX+x;let g=navGC[ci];if(g!==g||Math.abs(navGY[ci]-N_.refY)>4){g=navGround(x,z,N_.refY+4);navGC[ci]=g;navGY[ci]=N_.refY}N_.g[i]=g;N_.ex[i]=navExtra(x,z,g)}
const navClimb=dh=>dh>NAV_JUMP?(dh-.8)*4:0;
function navEdge(N_,v,u,diag){return(diag?NAV_WALK*1.414:NAV_WALK)+N_.ex[u]+navClimb(N_.g[u]-N_.g[v])}
// N_ = pole (nav/navC), zdroj (sx,sy,sz) – hráč nebo tábor
function navBuild(N_=nav,sx=P.pos.x,sy=P.pos.y,sz=P.pos.z){const t0=performance.now(),N=NAV_N;
 N_.ox=Math.floor(sx)-NAV_R;N_.oz=Math.floor(sz)-NAV_R;N_.refY=sy;N_.gen++;N_.hn=0;
 const s=NAV_R*N+NAV_R;navTouch(N_,s);N_.ex[s]=0;N_.dist[s]=0;navPush(N_,s,0);
 while(N_.hn){const u=navPop(N_);if(N_.closed[u]===N_.gen)continue;N_.closed[u]=N_.gen;const ux=u%N,uz=(u/N)|0,du=N_.dist[u];
  for(let k=0;k<8;k++){const vx=ux+NAV_D[k][0],vz=uz+NAV_D[k][1];if(vx<0||vz<0||vx>=N||vz>=N)continue;const v=vz*N+vx;navTouch(N_,v);if(N_.closed[v]===N_.gen)continue;
   const diag=k>=4;if(diag){const a=uz*N+vx,b=vz*N+ux;navTouch(N_,a);navTouch(N_,b);if(!(N_.ex[a]<.01&&N_.ex[b]<.01))continue}
   const c=du+navEdge(N_,v,u,diag);if(c<N_.dist[v]){N_.dist[v]=c;navPush(N_,v,c)}}}
 N_.ready=true;N_.ms=performance.now()-t0}
// směr pro zombíka: k sousedovi s nejnižší cenou; v otevřeném terénu (cena ≈ přímá vzdálenost) rovnou na hráče
const navOut=[0,0];
function navDir(z,N_=nav){if(!N_.ready)return null;const N=NAV_N,lx=Math.floor(z.pos.x)-N_.ox,lz=Math.floor(z.pos.z)-N_.oz;
 if(lx<0||lz<0||lx>=N||lz>=N)return null;const v=lz*N+lx;if(N_.stamp[v]!==N_.gen)return null;const dv=N_.dist[v];if(!(dv<1e9)||dv===0)return null;
 if(dv<=Math.hypot(lx-NAV_R,lz-NAV_R)*NAV_WALK*1.09+.3)return null;
 let best=-1,bc=Infinity;
 for(let k=0;k<8;k++){const ux=lx+NAV_D[k][0],uz=lz+NAV_D[k][1];if(ux<0||uz<0||ux>=N||uz>=N)continue;const u=uz*N+ux;if(N_.stamp[u]!==N_.gen||!(N_.dist[u]<1e9))continue;
  const diag=k>=4;if(diag){const a=lz*N+ux,b=uz*N+lx;if(N_.stamp[a]!==N_.gen||N_.stamp[b]!==N_.gen||!(N_.ex[a]<.01&&N_.ex[b]<.01))continue}
  const c=N_.dist[u]+navEdge(N_,v,u,diag);if(c<bc){bc=c;best=u}}
 if(best<0)return null;const tx=N_.ox+best%N+.5-z.pos.x,tz=N_.oz+((best/N)|0)+.5-z.pos.z,l=Math.hypot(tx,tz)||1;navOut[0]=tx/l;navOut[1]=tz/l;return navOut}
function updZombies(dt){
 const night=isNight(),bm=bloodNow(),tnow=performance.now()/1000;
 nav.t-=dt;if(nav.t<=0&&state==='play'&&zombies.some(z=>!z.dead)){nav.t=.5;navBuild()}
 // nájezd na tábor: v noci u tábora jde část zombíků po táboře; jejich pole navC se staví mezi stavbami pole k hráči
 const raid=campRaid(),pRaid=bm?.5:.35;if(raid){navC.t-=dt;if(!navC.ready||navC.t<=0&&nav.t>.12&&nav.t<.38){navC.t=.5;navBuild(navC,camp.x+.5,camp.y+.5,camp.z+.5)}}
 for(let i=zombies.length-1;i>=0;i--){
  const z=zombies[i];
  if(z.dead){z.deadT+=dt;const f=Math.min(1,z.deadT*2.2);z.g.rotation.x=-f*1.45;z.g.position.y=z.pos.y+Math.sin(f*Math.PI)*.15-Math.max(0,z.deadT-7)*.3;if(z.deadT>9){z.remove();zombies.splice(i,1)}continue}
  if(!raid)z.goal=0;else if(!z.goal)z.goal=Math.random()<pRaid?2:1;
  let dx=P.pos.x-z.pos.x,dz=P.pos.z-z.pos.z,dy=P.pos.y-z.pos.y;const dist=Math.hypot(dx,dz)||.001;
  z.lodUpdate(dist);
  const toCamp=z.goal===2&&raid&&!!camp&&dist>4;// jde po táboře, dokud mu hráč nevleze do cesty
  if(toCamp){dx=camp.x+.5-z.pos.x;dz=camp.z+.5-z.pos.z;dy=camp.y-z.pos.y}const tdist=toCamp?Math.hypot(dx,dz)||.001:dist;
  if(dist>80&&!bm){z.remove();zombies.splice(i,1);continue}
  const chase=state==='play'&&(toCamp||bm||(night?dist<55:dist<18)||z.hp<z.maxHp||(noiseT>0&&z.pos.distanceTo(noisePos)<noiseR));
  const run=chase&&(bm||night||z.kind==='feral')&&z.kind!=='fat';
  let spd=(run?(bm?4.4:4.0):1.25)*z.spd;
  const fx=Math.floor(z.pos.x),fz=Math.floor(z.pos.z),fy=Math.floor(z.pos.y+.1);
  if(B(fx,fy,fz)===SPIKES){spd*=.4;z.hp-=22*dt;damageBlock(fx,fy,fz,dt*1.3);z.flash=.05;if(z.hp<=0){killZombie(z);continue}}
  else if(B(fx,fy,fz)===WIRE){spd*=.25;z.tangle=.7;z.hp-=12*dt;damageBlock(fx,fy,fz,dt*.6);z.flash=.04;if(z.hp<=0){killZombie(z);continue}}
  else if(z.tangle>0){z.tangle-=dt;spd*=.55}// zamotaný v drátu ještě chvíli kulhá
  let dirx,dirz;
  if(chase){const nd=tdist>2.5?navDir(z,toCamp?navC:nav):null;if(nd){dirx=nd[0];dirz=nd[1]}else{dirx=dx/tdist;dirz=dz/tdist}if(z.side){const s=z.side>0?1:-1;const nx=dirx*.3-dirz*s,nz=dirz*.3+dirx*s,l=Math.hypot(nx,nz);dirx=nx/l;dirz=nz/l;z.side-=Math.sign(z.side)*dt;if(Math.abs(z.side)<.05)z.side=0}}
  else{z.wT-=dt;if(z.wT<=0){z.wander+=Math.random()*2-1;z.wT=2+Math.random()*4}dirx=Math.cos(z.wander);dirz=Math.sin(z.wander);spd*=.4}
  const near=chase&&!toCamp&&dist<1.05&&Math.abs(dy)<1.6;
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
function killZombie(z,head){z.dead=true;z.deadT=0;sfx('flesh');kills++;if(head)run.heads++;addXP((z.kind==='fat'?55:z.kind==='feral'?45:28)+day*2+(head?8:0));if(head){if(z.glb)z.head.scale.setScalar(.001);else z.head.visible=false;burstAt(z.pos.x,z.pos.y+1.65,z.pos.z,[110,10,10],16)}
 if(Math.random()<.55)give(106,1);if(Math.random()<.2)give(102,2);if(z.kind==='feral'&&Math.random()<.35)give(104,1);if(z.kind==='fat'&&Math.random()<.5)give(113,1)}
function hitZombie(z,dmg,part,dir,kb=4){
 const head=part==='head';const d=dmg*(head?2.4:1);z.hp-=d;z.flash=.15;z.vel.x+=dir.x*kb;z.vel.z+=dir.z*kb;if(kb>2)z.vel.y=2.2;z.swing=0;
 burstAt(z.pos.x,z.pos.y+(head?1.6:1.1),z.pos.z,[120,14,14],head?9:5);if(Math.random()<.7)bloodDecal(z.pos.x,z.pos.y,z.pos.z);sfx('flesh');if(head)hitMarker(true);else hitMarker(false);
 if(z.hp<=0)killZombie(z,head);
}
function hitMarker(head){const c=$('#cross');c.classList.remove('hit','head');void c.offsetWidth;c.classList.add(head?'head':'hit')}
let spawnT=0,hordeLeft=0,wasBlood=false,spawnOff=false;
function updSpawns(dt){
 const night=isNight(),bm=bloodNow();
 if(bm&&!wasBlood){hordeLeft=12+day*3;msg('Krvavý měsíc vychází. Horda tě cítí!','r');sfx('horde')}
 if(!bm&&wasBlood){hordeLeft=0;run.moons++;msg('Přežil jsi krvavý měsíc! +3 000 bodů','g')}
 wasBlood=bm;$('#bloodv').style.opacity=bm?1:0;
 if(spawnOff)return;spawnT-=dt;if(spawnT>0)return;spawnT=bm?Math.max(.7,1.2-day*.02):Math.max(1.1,2.6-day*.08);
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
// Ruka ve výhledu se kreslí ve druhém průchodu (vrstva 1) s vlastním hloubkovým bufferem – nemůže se zanořit do zdí
// a složité modely se správně překrývají samy se sebou.
const VMAT=o=>{o.fog=false;if(o.blending===THREE.AdditiveBlending||o.opacity<1){o.transparent=true;o.depthWrite=false}if(o.isMeshStandardMaterial&&VM_ENV){o.envMap=VM_ENV;VM_STD.push(o)}return o};
let VM_ENV=null;const VM_STD=[];
// prostředí pro odlesky kovu: obloha nahoře, světlý horizont, hnědá zem (equirect → PMREM)
function vmEnv(){const c=mkCanvas(256,128),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);
 gr.addColorStop(0,'#8ea6c0');gr.addColorStop(.45,'#d8dde0');gr.addColorStop(.52,'#7a7062');gr.addColorStop(1,'#2e2a24');g.fillStyle=gr;g.fillRect(0,0,256,128);
 g.fillStyle='rgba(255,255,255,.5)';g.fillRect(40,18,60,14);g.fillRect(150,30,40,10);
 const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;
 const pm=new THREE.PMREMGenerator(renderer);VM_ENV=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose()}
const vmLayer=o=>o.traverse(c=>c.layers.set(1));
// ---- sochaná ruka (SDF) ----
// Úchop je popsaný osou rukojeti: G0 = bod na ose, U = osa nahoru, F = dopředu (od zápěstí), S = doprava.
// Prsty se ovíjí kolem elipsy (půlosy a × b) – prstní články se kladou postupně po obvodu podle své délky.
function handModel(pose){
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const fr=pose==='gun'?{G:V(0,0,.012),U:V(0,.97,-.24),a:.0145,b:.024}:pose==='fist'?{G:V(0,-.005,.012),U:V(0,.86,-.5),a:.012,b:.012}:{G:V(0,-.03,.02),U:V(0,.66,-.75),a:.019,b:.019};
 fr.U.normalize();const S=V(1,0,0),F=new THREE.Vector3().crossVectors(fr.U,S).normalize().negate();// F kolmé na U, míří dopředu (-z)
 if(F.z>0)F.negate();
 const p=(s,f,h)=>fr.G.clone().addScaledVector(S,s).addScaledVector(F,f).addScaledVector(fr.U,h);
 const it=[],add=(s,k,tag=0)=>{it.push({s,k,tag});return s},capV=(A,B,ra,rb)=>SDF.cap(A.x,A.y,A.z,B.x,B.y,B.z,ra,rb),sphV=(A,r)=>SDF.sph(A.x,A.y,A.z,r);
 // bod na obvodu elipsy úchopu v úhlu t (0 = vpravo, π/2 = vpředu) ve výšce h, odsazený o r
 const ring=(t,h,r)=>p(Math.cos(t)*(fr.a+r),Math.sin(t)*(fr.b+r),h);
 function finger(h,L,r0,t0,nail=true,dh=0){
  const R=[r0,r0*.93,r0*.85,r0*.78];const J=[ring(t0,h,r0+.011)];let t=t0;
  for(let i=0;i<3;i++){const prev=J[i];let tt=t,best=null,bd=0;for(let q=0;q<350;q++){tt+=.01;const c=ring(tt,h+dh*(i+1),R[i+1]),d=c.distanceTo(prev);if(d>bd){bd=d;best=c}if(d>=L[i]){best=c;break}}t=tt;J.push(best)}
  for(let i=0;i<3;i++){add(capV(J[i],J[i+1],R[i],R[i+1]),.0045);add(sphV(J[i+1],R[i+1]*1.06),.004)}
  add(sphV(J[0],r0*1.12),.006);// kotník
  if(nail){const A=J[2],B=J[3],d=B.clone().sub(A),mid=A.clone().lerp(B,.62),out=mid.clone().sub(fr.G);out.addScaledVector(fr.U,-out.dot(fr.U)).normalize();
   const nc=mid.clone().addScaledVector(out,R[3]*.7),nd=d.normalize().multiplyScalar(.0034);add(capV(nc.clone().sub(nd),nc.clone().add(nd),R[3]*.42,R[3]*.4),.0016,1)}
  return J}
 const g=pose==='gun',fi=pose==='fist';
 // prsty: výška na ose úchopu, délky článků, poloměr
 const t0=fi?.4:.18;
 const fing=[];
 if(g){// ukazováček na spoušti: vedený po pravé straně rámu do lučíku
  const J=[p(.033,-.008,.046),p(.026,.03,.051),p(.016,.05,.05),p(-.002,.047,.045)],R=[.0092,.0084,.0076,.0068];
  for(let i=0;i<3;i++){add(capV(J[i],J[i+1],R[i],R[i+1]),.0045);add(sphV(J[i+1],R[i+1]*1.06),.004)}add(sphV(J[0],.0102),.006);
  const A=J[2],B=J[3],mid=A.clone().lerp(B,.6),nd=B.clone().sub(A).normalize().multiplyScalar(.004),nc=mid.clone().add(V(.0,.0052,0));add(capV(nc.clone().sub(nd),nc.clone().add(nd),.0036,.0034),.0012,1);fing.push(J)}
 else fing.push(finger(fi?.032:.029,[.043,.025,.021],.0092,t0));
 fing.push(finger(g?.017:fi?.014:.011,[.047,.028,.023],.0095,t0));
 fing.push(finger(g?-.002:fi?-.004:-.007,[.044,.027,.022],.0091,t0));
 fing.push(finger(g?-.02:fi?-.021:-.024,[.035,.021,.019],.0079,t0,true,fi?0:-.002));
 // dlaň: záprstní kůstky od zápěstí ke kotníkům, splynou do jednoho tvaru
 const W=p(.01,-.062,-.004);
 for(let i=0;i<4;i++){const M=fing[i][0],Bs=p(.02,-.05,[.02,.007,-.007,-.02][i]);add(capV(Bs,M,.0125,[.0115,.012,.0112,.0102][i]),.016)}
 // hřbet ruky: šlachy natahovačů a vystouplé klouby (na vnější straně od osy úchopu)
 for(let i=0;i<4;i++){const M=fing[i][0],o=M.clone().sub(fr.G);o.addScaledVector(fr.U,-o.dot(fr.U)).normalize();const top=M.clone().addScaledVector(o,.0085);
  add(sphV(top.clone().addScaledVector(o,-.0015),.0055),.007);const Bs=p(.034,-.05,[.012,.004,-.005,-.014][i]);add(capV(Bs,top.clone().addScaledVector(o,-.002),.0016,.0019),.008)}
 add(SDF.ell(...p(.019,-.04,-.022).toArray(),.016,.02,.016),.016);// hrana dlaně (malíková strana)
 // palec
 let T;
 if(g)T=[p(-.006,-.046,-.008),p(-.022,-.027,.032),p(-.024,-.003,.044),p(-.022,.016,.049)];
 else if(fi)T=[p(-.004,-.04,-.012),p(-.02,-.012,.03),p(-.012,.018,.04),p(.006,.026,.034)];
 else T=[p(-.006,-.044,-.01),p(-.027,-.016,.03),p(-.029,.016,.04),p(-.024,.038,.044)];
 const TR=g?[.0125,.0098,.0088,.0079]:[.013,.0104,.0093,.0083];for(let i=0;i<3;i++){add(capV(T[i],T[i+1],TR[i],TR[i+1]),i?.005:.016);add(sphV(T[i+1],TR[i+1]*1.05),.004)}
 {const A=T[2],B=T[3],mid=A.clone().lerp(B,.62),out=mid.clone().sub(fr.G);out.addScaledVector(fr.U,-out.dot(fr.U)).normalize();const nc=mid.clone().addScaledVector(out,.0062),nd=B.clone().sub(A).normalize().multiplyScalar(.0038);add(capV(nc.clone().sub(nd),nc.clone().add(nd),.0036,.0034),.0016,1)}
 add(capV(T[0],p(-.012,-.032,.026),.014,.0105),.012);// thenar (bříško palce)
 add(capV(T[1],fing[0][0],.0068,.0068),.012);// kožní řasa mezi palcem a ukazováčkem
 // zápěstí a předloktí (zploštělé, zužuje se k zápěstí)
 add(SDF.ell(W.x+.002,W.y+.004,W.z+.014,.025,.018,.028),.02);
 add(SDF.cap(W.x,W.y,W.z+.01,.02,-.012,.2,.021,.029),.025);
 add(SDF.ell(.018,-.006,.155,.032,.028,.05),.03);
 add(SDF.sph(W.x+.022,W.y+.004,W.z+.02,.0075),.008);// kůstka na zápěstí
 // žíly na hřbetu ruky
 const D=(s,f,h)=>p(s,f,h);
 add(capV(D(.038,-.05,.0),D(.041,-.012,.012),.0017,.0014),.003);add(capV(D(.036,-.052,-.016),D(.04,-.014,-.01),.0016,.0013),.003);
 return SDF.model(it)}
function sleeveModel(){
 const it=[];const z0=.135;
 it.push({s:SDF.cap(.018,-.02,z0,.03,-.04,.48,.05,.062),k:0,tag:0});
 it.push({s:SDF.tor(.018,-.02,z0+.012,.048,.0085,Math.PI/2,0,0),k:.008,tag:1});// zahnutý lem
 it.push({s:SDF.cap(.018,-.02,z0-.04,.02,-.024,z0+.09,.041,.044),sub:1,k:.004});// otvor rukávu
 return SDF.model(it,{disp:(x,y,z)=>{if(z<z0+.02)return 0;const w=vnoise3(x*28,y*28,z*62)*.0038+vnoise3(x*70+3,y*70,z*30)*.0012;return w*Math.min(1,(z-z0-.02)*30)},dispMax:.008})}
const VM_GEO={};
function vmGeos(){if(VM_GEO.gun)return;
 for(const k of['gun','grip','fist'])VM_GEO[k]=SDFQ.get('hand-'+k);VM_GEO.sleeve=SDFQ.get('sleeve');
 VM_GEO.gripL=mirrorGeo(VM_GEO.grip);VM_GEO.sleeveL=mirrorGeo(VM_GEO.sleeve)}
function vmInit(){
 vmEnv();vmGeos();
 const skin=VMAT(triplanarMat(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62}),[{map:mkTex(TEXC.skinP,1),color:0xeadbd2,scale:11,rough:1},{map:mkTex(TEXC.skinP,1),color:0xf6e6e0,scale:24,rough:.35}],{key:'skin'}));
 const cloth=VMAT(triplanarMat(new THREE.MeshStandardMaterial({color:lin(0x5a6450),roughness:1}),[{map:mkTex(TEXC.cloth,1),scale:5},{map:mkTex(TEXC.cloth,1),color:0xc8c8c0,scale:5}],{key:'cloth'}));
 const mk=(g,m)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;return o};
 const mkArm=left=>{const arm=new THREE.Group(),hands={};
  for(const k of left?['gripL']:['gun','grip','fist']){hands[k]=mk(VM_GEO[k],skin);hands[k].visible=false;arm.add(hands[k])}
  const sl=mk(VM_GEO[left?'sleeveL':'sleeve'],cloth);arm.add(sl);arm.userData.sleeve=sl;
  // vlastní pěst s rukávem (assets/models/hand.glb) místo SDF pěsti: otočená předloktím k hráči (+Z), palcem nahoru, střed pěsti na místě SDF pěsti
  if(!left&&GLB.hand){const T=GLB.hand,w=T.clone(true),v=new THREE.Vector3();T.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(T),lim=bx.min.x+(bx.max.x-bx.min.x)*.3;let c=new THREE.Vector3(),n=0;
   T.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=2){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);if(v.x<lim){c.add(v);n++}}});c.divideScalar(n);
   T.traverse(m=>{if(m.isMesh)VMAT(m.material)});
   // pěst i pro nástroje: násada prochází středem pěsti (úhel nástroje v MSLOTS.hand.vm.tool, nastavuje updateHeld)
   for(const[k,at]of[['fist','fist'],['grip','grip']]){const g=new THREE.Group(),w=T.clone(true);g.add(w);w.position.copy(c).negate();g.rotation.y=-Math.PI/2;g.position.set(...MSLOTS.hand.vm[at]);
    g.traverse(m=>{if(m.isMesh)m.frustumCulled=false});g.visible=false;arm.remove(hands[k]);hands[k]=g;arm.add(g)}}
  arm.userData.hands=hands;return arm};
 const arm=mkArm(false);arm.position.set(.3,-.3,-.45);arm.rotation.set(.1,-.12,0);vm.add(arm);
 const item=new THREE.Group();arm.add(item);
 const left=mkArm(true);left.position.set(-.28,-.32,-.5);left.rotation.set(.1,.25,0);left.userData.hands.gripL.visible=true;left.visible=false;vm.add(left);
 const mlight=new THREE.PointLight(0xffb060,0,9,2);mlight.position.set(.05,-.05,-.7);camera.add(mlight);
 vmLayer(vm);vmParts={arm,item,left,skin,mlight};setHandPose('fist');
}
// s vlastními modely: pěst (hand.glb) pro prázdnou ruku i nástroje, ruka s pistolí (handgun.glb) je celá v modelu předmětu
function setHandPose(k){const A=vmParts.arm.userData,hg=k==='gun'&&GLB.handgun;for(const n in A.hands)A.hands[n].visible=n===k&&!hg;A.sleeve.visible=!((k==='fist'||k==='grip')&&GLB.hand)&&!hg}
// materiály nástrojů (PBR, odlesky z VM_ENV); dřevo násad je ohlazené s letokruhy, ne kůra
function woodTex(){if(TEX.woodG)return TEX.woodG;const N=256,c=mkCanvas(N),g=c.getContext('2d'),n=nfbm(N,3,24,3,611),f=nfbm(N,64,4,2,612),I=g.createImageData(N,N);
 for(let i=0;i<N*N;i++){const x=i%N,gr=Math.sin(x*.21+n[i]*9)*.5+.5,v=.78+gr*.16+f[i]*.12;I.data.set([138*v,108*v,78*v,255],i*4)}g.putImageData(I,0,0);return TEX.woodG=mkTex(c,1)}
const fiber=()=>VMAT(new THREE.MeshStandardMaterial({map:TEX.cl||(TEX.cl=mkTex(TEXC.cloth,1)),color:lin(0xc8b488),roughness:1}));
const wood=()=>VMAT(new THREE.MeshStandardMaterial({map:woodTex(),color:0xe0d8d0,roughness:.82}));
const stone=()=>VMAT(triplanarMat(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),[{map:TEX.rock||(TEX.rock=mkTex(TEXC.rock,1)),color:0xd8d4cc,scale:7}],{key:'stoneT'}));
const metal=()=>{const w=gunWearTex();return VMAT(new THREE.MeshStandardMaterial({roughnessMap:w.r,color:lin(0xb4b9be),metalness:.95,roughness:.8}))};
// omotávka: šroubovice provázku kolem násady
function lashing(r,y0,y1,turns,tr=.0034){const c=new THREE.Curve();c.getPoint=(t,o=new THREE.Vector3())=>{const a=t*turns*Math.PI*2;return o.set(Math.cos(a)*r,y0+(y1-y0)*t,Math.sin(a)*r)};return new THREE.TubeGeometry(c,turns*14,tr,5)}
// kamenné hlavy (SDF): štípaný kámen s plochými lomy
function axeHeadModel(){const it=[{s:SDF.ell(0,0,.05,.028,.058,.095),k:0}],cut=(nx,ny,nz,d)=>{const l=Math.hypot(nx,ny,nz);it.push({s:{b:[-1,-1,-1,1,1,1],f:(x,y,z)=>(x*nx+y*ny+z*nz)/l-d},int:1,k:.004})};
 cut(1,0,.24,.034);cut(-1,0,.24,.034);cut(0,1,.15,.05);cut(0,-1,.1,.05);cut(.4,.6,.3,.06);cut(-.5,-.4,.35,.055);
 return SDF.model(it,{disp:(x,y,z)=>vnoise3(x*60,y*60,z*60)*.003+vnoise3(x*160,y*160,z*160)*.001,dispMax:.006})}
function hammerHeadModel(){const it=[{s:SDF.ell(0,0,0,.042,.044,.09),k:0}],cut=(nx,ny,nz,d)=>{const l=Math.hypot(nx,ny,nz);it.push({s:{b:[-1,-1,-1,1,1,1],f:(x,y,z)=>(x*nx+y*ny+z*nz)/l-d},int:1,k:.008})};
 cut(0,0,1,.078);cut(0,0,-1,.07);cut(1,.2,0,.036);cut(-.3,1,.1,.038);
 return SDF.model(it,{disp:(x,y,z)=>vnoise3(x*45,y*45,z*45)*.004+vnoise3(x*130,y*130,z*130)*.0012,dispMax:.008})}
SDFQ.fn(axeHeadModel,hammerHeadModel);SDFQ.add('axeHead',{fn:'axeHeadModel',args:[],cell:.0022,opt:{ao:.006},cost:1});SDFQ.add('hammerHead',{fn:'hammerHeadModel',args:[],cell:.0026,opt:{ao:.008},cost:1});
function extr(sh,d,bev){const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:1,curveSegments:8});g.translate(0,0,-d/2);g.rotateY(-Math.PI/2);return g}
function blade(pts,d,bev){const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))sh.lineTo(p[0],p[1]);sh.lineTo(pts[0][0],pts[0][1]);return extr(sh,d,bev)}
function gunWearTex(){if(TEX.gunW)return TEX.gunW;const N=512,r=rng(901),n=nfbm(N,8,8,4,902),f=nfbm(N,40,40,2,903);
 const c=mkCanvas(N),g=c.getContext('2d'),cr=mkCanvas(N),gr=cr.getContext('2d'),cm=mkCanvas(N),gm=cm.getContext('2d'),cp=mkCanvas(N),gp=cp.getContext('2d'),cb=mkCanvas(N),gb=cb.getContext('2d');
 const I=g.createImageData(N,N),R=gr.createImageData(N,N),M=gm.createImageData(N,N),Pp=gp.createImageData(N,N),Pb=gb.createImageData(N,N);
 for(let i=0;i<N*N;i++){const wear=Math.max(0,n[i]-.66)*2.2,v=62+f[i]*6+wear*36;I.data.set([v,v*1.02,v*1.06,255],i*4);const ro=105-wear*40+f[i]*24;R.data.set([ro,ro,ro,255],i*4);const me=235;M.data.set([me,me,me,255],i*4);
  const x=i%N,y=(i/N)|0,st=((x*7+y*13)%11<3?1:0)*(r()<.7?1:0),pv=36+f[i]*5+st*5+n[i]*4;Pp.data.set([pv,pv*.99,pv*.97,255],i*4);const b=st*255*(.6+r()*.4);Pb.data.set([b,b,b,255],i*4)}
 // škrábance
 g.putImageData(I,0,0);gr.putImageData(R,0,0);gm.putImageData(M,0,0);gp.putImageData(Pp,0,0);gb.putImageData(Pb,0,0);
 for(let k=0;k<70;k++){const x=r()*N,y=r()*N,a=r()*6.28,l=8+r()*50;g.strokeStyle=`rgba(150,155,162,${.1+r()*.25})`;g.lineWidth=.6+r()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();gr.strokeStyle='rgba(60,60,60,.6)';gr.beginPath();gr.moveTo(x,y);gr.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);gr.stroke()}
 const T=(cv,srgb)=>{const t=mkTex(cv,1,srgb);t.repeat.set(14,14);return t};return TEX.gunW={c:T(c,true),r:T(cr,false),m:T(cm,false),p:T(cp,true),pb:T(cb,false)}}
function vmModel(id){
 const g=new THREE.Group(),it=IT[id],add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.renderOrder=20;g.add(m);return m};
 const handle=(l)=>{const pr=[[.001,-l*.2],[.02,-l*.2],[.023,-l*.17],[.0185,-l*.1],[.0175,l*.4],[.016,l*.82],[.001,l*.83]].map(([r,y])=>new THREE.Vector2(r,y));return add(new THREE.LatheGeometry(pr,14),wood(),0,0,0)};
 // vlastní model nástroje (assets/models/<model>.glb)
 if(it.model&&GLB[it.model]&&MSLOTS[it.model].tool){const T=glbTool(it.model);if(!T.userData.vm){T.traverse(m=>{if(m.isMesh){VMAT(m.material);m.castShadow=m.receiveShadow=false}});T.userData.vm=1}
  const m=T.clone(true);m.traverse(o=>{if(o.isMesh)o.renderOrder=20});g.add(m);return g}
 switch(it.model){
  // tvary čepelí: obrys v rovině (z,y), vytažení do tloušťky v ose x
  case'axe':{handle(.55);add(SDFQ.get('axeHead'),stone(),0,.42,.004);add(lashing(.021,.37,.47,7),fiber(),0,0,0);add(lashing(.024,.4,.44,3,.0038),fiber(),0,0,0,0,1,0);break}
  case'shovel':{handle(.6);const sh=new THREE.Shape();sh.moveTo(-.07,0);sh.lineTo(-.074,.13);sh.quadraticCurveTo(-.05,.21,0,.23);sh.quadraticCurveTo(.05,.21,.074,.13);sh.lineTo(.07,0);sh.lineTo(-.07,0);
   add(extr(sh,.012,.004),stone(),0,.46,0);add(lashing(.02,.43,.5,6),fiber(),0,0,0);break}
  case'club':{const pr=[[.02,-.12],[.024,0],[.03,.15],[.045,.3],[.056,.42],[.05,.48],[.03,.505],[.001,.512]].map(([r,y])=>new THREE.Vector2(r,y));add(new THREE.LatheGeometry(pr,10),wood(),0,0,0);
   const nl=metal();for(let k=0;k<7;k++){const a=k*2.4,y=.33+(k%3)*.05,rr=.048+(k%3)*.004;add(new THREE.CylinderGeometry(.004,.002,.04,4),nl,Math.cos(a)*rr,y,Math.sin(a)*rr,0,-a,Math.PI/2)}break}
  case'machete':{const dk=VMAT(new THREE.MeshStandardMaterial({color:lin(0x1e1c1a),roughness:.6}));add(new THREE.BoxGeometry(.026,.14,.034),dk,0,0,0);for(const y of[-.035,.025])add(new THREE.CylinderGeometry(.006,.006,.028,8),metal(),0,y,0,0,0,Math.PI/2);
   add(new THREE.BoxGeometry(.03,.012,.05),metal(),0,.074,0);add(blade([[-.022,.08],[.026,.08],[.034,.36],[.03,.46],[.008,.53],[-.016,.52],[-.026,.44]],.005,.0015),metal(),0,0,0);break}
  case'pick':{handle(.55);const cv=new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,.37,-.2),new THREE.Vector3(0,.47,0),new THREE.Vector3(0,.37,.2));add(new THREE.TubeGeometry(cv,12,.015,7),metal(),0,0,0);
   for(const sd of[-1,1]){const c=new THREE.ConeGeometry(.015,.06,7);add(c,metal(),0,.355,sd*.225,sd*-2.2,0,0)}add(new THREE.BoxGeometry(.04,.05,.05),metal(),0,.42,0);break}
  case'hammer':{handle(.45);add(SDFQ.get('hammerHead'),stone(),0,.35,.0);add(lashing(.021,.3,.4,7),fiber(),0,0,0);add(lashing(.046,.33,.37,2,.004),fiber(),0,0,0,Math.PI/2,0,0);break}
  case'pistol':{
   // vlastní model (assets/models/pistol.glb): hlaveň v -Z, závěr nahoře na y≈.1, zadní hrana na z≈.044 (stejně jako procedurální pistole, aby seděl úchop ruky)
   if(GLB.handgun){const T=GLB.handgun,C=MSLOTS.handgun.vm;if(!T.userData.vm){T.traverse(m=>{if(m.isMesh)VMAT(m.material)});T.userData.vm=1}
    const w=new THREE.Group(),m=T.clone(true);m.traverse(o=>{if(o.isMesh){o.renderOrder=20;o.frustumCulled=false}});w.add(m);w.rotation.y=-Math.PI/2;w.position.set(...C.pos);g.add(w);
    const fl=add(new THREE.PlaneGeometry(.14,.14),VMAT(new THREE.MeshBasicMaterial({map:TEX.muzzle||(TEX.muzzle=mkTex(TEXC.muzzle,1)),blending:THREE.AdditiveBlending,side:THREE.DoubleSide})),0,C.bore,C.muzzle-.044);
    const fl2=add(new THREE.PlaneGeometry(.16,.06),fl.material,0,C.bore,C.muzzle-.054,0,Math.PI/2,0);fl.visible=fl2.visible=false;g.userData.flash=[fl,fl2];break}
   if(GLB.pistol){const tpl=GLB.pistol;if(!tpl.userData.vm){tpl.traverse(m=>{if(m.isMesh)VMAT(m.material)});tpl.userData.vm=1}
    const m=tpl.clone(true),w=new THREE.Group(),P=MSLOTS.pistol.vm;m.traverse(o=>{if(o.isMesh){o.renderOrder=20;o.castShadow=o.receiveShadow=false}});
    w.add(m);w.rotation.y=-Math.PI/2;w.position.set(0,P.top-tpl.userData.size.y,P.z);w.rotation.x=P.rx;g.add(w);
    const fl=add(new THREE.PlaneGeometry(.14,.14),VMAT(new THREE.MeshBasicMaterial({map:TEX.muzzle||(TEX.muzzle=mkTex(TEXC.muzzle,1)),blending:THREE.AdditiveBlending,side:THREE.DoubleSide})),0,P.bore,P.z-.105-.044);
    const fl2=add(new THREE.PlaneGeometry(.16,.06),fl.material,0,P.bore,P.z-.105-.054,0,Math.PI/2,0);fl.visible=fl2.visible=false;g.userData.flash=[fl,fl2];break}
   // Obecná polymerová pistole (bez značky). Profily jsou v rovině (z,y), z<0 je vpřed; osa hlavně y≈.083.
   const wt=gunWearTex(),steel=VMAT(new THREE.MeshStandardMaterial({map:wt.c,roughnessMap:wt.r,metalnessMap:wt.m,color:0xffffff,metalness:1,roughness:1})),
    poly=VMAT(new THREE.MeshStandardMaterial({map:wt.p,color:0xffffff,metalness:0,roughness:.6,bumpMap:wt.pb,bumpScale:.00025})),
    polyS=VMAT(new THREE.MeshStandardMaterial({color:lin(0x2c2d2e),metalness:0,roughness:.5})),
    blk=VMAT(new THREE.MeshStandardMaterial({color:0x060606,roughness:.9})),
    brass=VMAT(new THREE.MeshStandardMaterial({color:lin(0x8a7a5a),metalness:.9,roughness:.35})),
    wear=VMAT(new THREE.MeshStandardMaterial({color:lin(0x7a7e84),metalness:.95,roughness:.3})),
    dot=VMAT(new THREE.MeshBasicMaterial({color:0xe8efe0}));
   const S=(pts)=>{const s=new THREE.Shape();s.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){const q=pts[i];if(q.length===4)s.quadraticCurveTo(q[0],q[1],q[2],q[3]);else s.lineTo(q[0],q[1])}s.closePath();return s};
   const ex=(sh,w,bev,mat,x=0)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:w-bev*2,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:10});g.translate(0,0,-(w-bev*2)/2);g.rotateY(-Math.PI/2);return add(g,mat,x,0,0)};
   // závěr: zkosená přední hrana, zaoblená záď
   ex(S([[-.156,.068],[-.156,.091],[-.148,.1005],[.024,.1005],[.031,.097],[.0335,.09],[.0335,.068]]),.0255,.0013,steel);
   // drážky vzadu a vpředu na obou stranách
   for(const [z0,n] of[[.007,7],[-.138,4]])for(let k=0;k<n;k++){const gr=new THREE.BoxGeometry(.0275,.023,.0011);gr.rotateX(-.12);add(gr,blk,0,.081,z0+k*.0036)}
   // výhozní okénko (vpravo nahoře) a nábojová komora
   add(new THREE.BoxGeometry(.012,.0084,.03),blk,.0075,.097,-.026);add(new THREE.BoxGeometry(.0105,.005,.028),brass,.0062,.0997,-.026);
   add(new THREE.BoxGeometry(.0015,.004,.012),steel,.0138,.093,-.004);// vytahovač
   // hlaveň a vývrt
   add(new THREE.CylinderGeometry(.0068,.0068,.006,20),wear,0,.0825,-.1565,Math.PI/2);add(new THREE.CylinderGeometry(.0045,.0045,.007,16),blk,0,.0825,-.1572,Math.PI/2);
   add(new THREE.CylinderGeometry(.0028,.0028,.006,8),blk,0,.0735,-.1565,Math.PI/2);// vodítko pružiny
   // rám: lučík, rukojeť se sklonem, ostruha, prohlubně pro prsty
   const fr=S([[-.142,.0675],[.03,.0675],[.04,.068],[.046,.064],[.041,.058,.03,.056],[.05,-.052],[.049,-.058,.044,-.06],[.006,-.066],[.002,-.062,.003,-.052],[-.004,-.04],[-.004,-.034,-.007,-.028],[-.011,-.014],[-.011,-.008,-.014,-.002],[-.02,.016],[-.021,.022,-.026,.024],
    [-.08,.022],[-.091,.024,-.091,.036],[-.089,.048],[-.087,.053,-.082,.054],[-.142,.054]]);
   fr.holes.push((()=>{const h=new THREE.Path();h.moveTo(-.079,.031);h.lineTo(-.03,.031);h.quadraticCurveTo(-.024,.031,-.025,.038);h.lineTo(-.027,.0505);h.lineTo(-.078,.0505);h.quadraticCurveTo(-.084,.05,-.084,.042);h.quadraticCurveTo(-.084,.031,-.079,.031);return h})());
   ex(fr,.0275,.0016,poly);
   // lišta pod hlavní (drážky)
   for(const x of[-.0142,.0142])add(new THREE.BoxGeometry(.0012,.0028,.05),blk,x,.059,-.114);
   // zásobník: pata a spodní hrana
   {const mb=S([[.0045,-.066],[.051,-.059],[.052,-.067],[.006,-.0735]]);ex(mb,.03,.0012,polyS)}
   // spoušť s pojistkou
   {const tg=S([[-.049,.051],[-.044,.051],[-.046,.043,-.05,.034],[-.054,.03],[-.056,.031],[-.052,.04,-.053,.051]]);ex(tg,.0055,.0006,polyS)}
   add(new THREE.BoxGeometry(.0018,.011,.0024),blk,0,.04,-.0505,0,0,0);
   // záchyt závěru, rozebírací páčka, tlačítko zásobníku
   add(new THREE.BoxGeometry(.0022,.0042,.026),steel,-.0152,.0625,-.03);add(new THREE.BoxGeometry(.0024,.0035,.006),steel,-.0155,.0628,-.019);
   for(const x of[-.0148,.0148])add(new THREE.BoxGeometry(.0016,.0055,.0042),steel,x,.0605,-.072);
   add(new THREE.CylinderGeometry(.0042,.0042,.0034,12),polyS,-.0148,.041,-.019,0,0,Math.PI/2);
   // mířidla: muška a hledí s bílými body
   add(new THREE.BoxGeometry(.0034,.0058,.0058),steel,0,.1033,-.143);add(new THREE.CircleGeometry(.0012,10),dot,0,.1043,-.1399);
   add(new THREE.BoxGeometry(.018,.003,.009),steel,0,.1018,.023);for(const x of[-.0062,.0062]){add(new THREE.BoxGeometry(.0052,.0062,.009),steel,x,.1055,.023);add(new THREE.CircleGeometry(.0011,10),dot,x,.1062,.0277)}
   const fl=add(new THREE.PlaneGeometry(.14,.14),VMAT(new THREE.MeshBasicMaterial({map:TEX.muzzle||(TEX.muzzle=mkTex(TEXC.muzzle,1)),blending:THREE.AdditiveBlending,side:THREE.DoubleSide})),0,.083,-.2);
   const fl2=add(new THREE.PlaneGeometry(.16,.06),fl.material,0,.083,-.21,0,Math.PI/2,0);fl.visible=fl2.visible=false;g.userData.flash=[fl,fl2];break}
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
   else if(id===17){add(new THREE.CylinderGeometry(.02,.025,.4,6),wood(),0,.18,0);add(new THREE.CylinderGeometry(.032,.026,.07,8),fiber(),0,.37,0);const fm=VMAT(new THREE.MeshBasicMaterial({map:TEX.fireV||(TEX.fireV=mkTex(TEXC.fire,1)),blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));for(const a of[0,1.05,2.1])add(new THREE.PlaneGeometry(.12,.22),fm,0,.5,0,0,a,0)}
   else{const t=new THREE.CanvasTexture(ICANV[id]);t.encoding=THREE.sRGBEncoding;add(new THREE.PlaneGeometry(.22,.22),VMAT(new THREE.MeshBasicMaterial({map:t,alphaTest:.4,side:THREE.DoubleSide})),0,.1,-.02,-.3,-.4,0)}}
 }
 return g;
}
function updateHeld(){const s=inv[sel],id=s?s.id:0;if(id===heldId)return;heldId=id;const it=vmParts.item;while(it.children.length)it.remove(it.children[0]);vmParts.left.visible=false;bowDraw=0;
 setHandPose(!id?'fist':IT[id].gun?'gun':IT[id].model?'grip':'fist');if(!id)return;const m=vmModel(id);if(IT[id].bow)m.rotation.set(0,0,.12);else if(IT[id].gun)m.rotation.set(0,0,0);else if(IT[id].model){if(GLB.hand){m.rotation.set(...MSLOTS.hand.vm.tool);m.position.set(...MSLOTS.hand.vm.grip)}else{m.rotation.set(-.85,0,-.18);m.position.set(0,-.03,.02)}}vmLayer(m);it.add(m)}
function updViewmodel(dt,moving){
 const it=inv[sel]?IT[inv[sel].id]:null,isBow=it&&it.bow,isGun=it&&it.gun;
 for(const m of VM_STD)m.envMapIntensity=hemi.intensity*1.2;
 const gm=vmParts.item.children[0];vmParts.mlight.intensity=muzzleT>0?2.6:0;if(gm&&gm.userData.flash)for(const f of gm.userData.flash){f.visible=muzzleT>0;f.rotation.z=Math.random()*6.28}
 swingT=Math.max(0,swingT-dt*3.4);const sw=Math.sin(swingT*Math.PI);const bob=Math.sin(P.bob)*.012,bob2=Math.abs(Math.cos(P.bob))*.012;
 const A=vmParts.arm;
 if(isBow){A.position.set((aiming?-.02:-.16)+bob,-.2+bob2,-.5);A.rotation.set(0,0,0);const m=vmParts.item.children[0];if(m){m.rotation.set(0,0,aiming?.05:.3);m.position.set(-.06,.06,0);const st=m.userData.string;if(st){const p=st.attributes.position;p.setZ(1,bowDraw*.22);p.needsUpdate=true}if(m.userData.arrow){m.userData.arrow.visible=count(118)>0;m.userData.arrow.position.z=-.12+bowDraw*.22}}}
 else if(isGun){const rl=reloadT>0?Math.sin((1-reloadT/it.gun.reload)*Math.PI):0,k=aiming?.25:1;
  A.position.set((aiming?0:.17)+bob*k,(aiming?-.106:-.23)+bob2*k-rl*.1,(aiming?-.4:-.38)+recoil*.045);A.rotation.set(recoil*.2+rl*.8,aiming?0:-.05,rl*.45)}
 else{A.position.set(.3+bob,-.3+bob2-sw*.05,-.45+sw*.05);A.rotation.set(.1-sw*1.1,-.12+sw*.3,sw*.2)}
}
