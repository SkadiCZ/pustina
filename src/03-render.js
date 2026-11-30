/* ================= renderer a scéna ================= */
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x9fb4c4,.012);
const camera=new THREE.PerspectiveCamera(72,1,.05,900);camera.rotation.order='YXZ';scene.add(camera);
const hemi=new THREE.HemisphereLight(0xbfd4e6,0x4a4234,.6);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d8,1.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:220});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;
scene.add(sun,sun.target);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

const TEX={};
function mkTex(c,rep=1,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}

/* obloha */
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color()},night:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`uniform vec3 top,hor,sunDir,sunCol;uniform float night;varying vec3 vD;
 float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
 void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(hor,top,pow(y,.5));if(d.y<0.)c=hor*mix(1.,.55,clamp(-d.y*4.,0.,1.));
 float s=max(dot(d,sunDir),0.);c+=sunCol*(pow(s,1400.)*30.+pow(s,10.)*.5+pow(s,3.)*.15*(1.-y));
 vec3 q=floor(d*260.);float st=step(.9972,h(q))*night*smoothstep(0.,.25,d.y)*(.5+.5*h(q+1.));c+=vec3(st*1.6);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 }`}));
sky.renderOrder=-10;scene.add(sky);
const moon=new THREE.Mesh(new THREE.CircleGeometry(14,32),new THREE.MeshBasicMaterial({color:0xe8eef6,fog:false,depthWrite:false}));moon.renderOrder=-9;scene.add(moon);

/* ================= terén: surface nets ================= */
const CORN=[];for(let i=0;i<8;i++)CORN.push([i&1,(i>>1)&1,(i>>2)&1]);
const EDGES=[];for(let i=0;i<8;i++)for(const b of[1,2,4])if(!(i&b))EDGES.push([i,i|b]);
let terrainMat;
function makeTerrainMat(){
 const u={tG:{value:mkTex(TEXC.grass,1,false)},tD:{value:mkTex(TEXC.dirt,1,false)},tR:{value:mkTex(TEXC.rock,1,false)},tS:{value:mkTex(TEXC.sand,1,false)},tA:{value:mkTex(TEXC.asphalt,1,false)}};
 const m=new THREE.MeshLambertMaterial({color:0xffffff});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMat;attribute float aRoad;varying vec4 vMat;varying float vRoad;varying vec3 vWP;varying vec3 vWN;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=aMat;vRoad=aRoad;vWP=position;vWN=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D tG,tD,tR,tS,tA;varying vec4 vMat;varying float vRoad;varying vec3 vWP;varying vec3 vWN;
vec3 tri(sampler2D t,vec3 p,vec3 w,float s){return texture2D(t,p.zy*s).rgb*w.x+texture2D(t,p.xz*s).rgb*w.y+texture2D(t,p.xy*s).rgb*w.z;}`)
   .replace('#include <map_fragment>',`vec3 nn=normalize(vWN);vec3 w=pow(abs(nn),vec3(4.));w/=(w.x+w.y+w.z);
float fl=smoothstep(.6,.86,nn.y);vec4 m=vMat;float gg=m.x*fl,dd=m.y+m.x*(1.-fl)*.55,rr=m.z+m.x*(1.-fl)*.45,ss=m.w;float tot=gg+dd+rr+ss+1e-4;
vec3 col=((tri(tG,vWP,w,.22)*.62+tri(tG,vWP*.41+vec3(3.7,0.,9.1),w,.22)*.38)*gg+(tri(tD,vWP,w,.25)*.62+tri(tD,vWP*.37+vec3(5.3,0.,1.7),w,.25)*.38)*dd+(tri(tR,vWP,w,.14)*.55+tri(tR,vWP*vec3(.43,.21,.43)+7.3,w,.14)*.45)*rr+tri(tS,vWP,w,.25)*ss)/tot;
col=mix(col,tri(tA,vWP,w,.2),clamp(vRoad,0.,1.));
float macro=texture2D(tD,vWP.xz*.013).r;col*=.82+macro*.36;
diffuseColor.rgb*=pow(col,vec3(2.2));`)};
 terrainMat=m;
}
const tChunks=[];
const tDirty=new Set();
function buildTerrain(cx,cz){
 const x0=cx*CS,z0=cz*CS,NX=CS+1,NZ=CS+1,vIdx=new Int32Array(NX*NZ*WH).fill(-1);
 const P=[],N=[],M=[],R=[],I=[],cd=new Float32Array(8);
 for(let y=0;y<WH-1;y++)for(let z=z0-1;z<z0+CS;z++)for(let x=x0-1;x<x0+CS;x++){
  if(x<0||z<0||x>=WX||z>=WZ)continue;
  let mask=0;for(let i=0;i<8;i++){const v=D(x+(i&1),y+((i>>1)&1),z+((i>>2)&1));cd[i]=v;if(v>0)mask|=1<<i}
  if(mask===0||mask===255)continue;
  let px=0,py=0,pz=0,c=0;
  for(const[a,b]of EDGES){if(((mask>>a)&1)!==((mask>>b)&1)){const t=cd[a]/(cd[a]-cd[b]),A=CORN[a],Bc=CORN[b];px+=A[0]+(Bc[0]-A[0])*t;py+=A[1]+(Bc[1]-A[1])*t;pz+=A[2]+(Bc[2]-A[2])*t;c++}}
  const gx=(cd[1]-cd[0])+(cd[3]-cd[2])+(cd[5]-cd[4])+(cd[7]-cd[6]),gy=(cd[2]-cd[0])+(cd[3]-cd[1])+(cd[6]-cd[4])+(cd[7]-cd[5]),gz=(cd[4]-cd[0])+(cd[5]-cd[1])+(cd[6]-cd[2])+(cd[7]-cd[3]);
  const gl=Math.hypot(gx,gy,gz)||1;
  let wG=0,wD=0,wR=0,wS=0,rd=0,nn=0;
  for(let i=0;i<8;i++)if(mask>>i&1){const xx=clamp(x+(i&1),0,WX),zz=clamp(z+((i>>2)&1),0,WZ),mt=gmat[gi(xx,y+((i>>1)&1),zz)];nn++;
   if(mt===M_GRASS)wG++;else if(mt===M_DIRT)wD++;else if(mt===M_ROCK)wR++;else if(mt===M_SAND)wS++;else{rd++;wD+=.3}}
  vIdx[(y*NZ+(z-z0+1))*NX+(x-x0+1)]=P.length/3;
  P.push(x+px/c,y+py/c,z+pz/c);N.push(-gx/gl,-gy/gl,-gz/gl);const s=wG+wD+wR+wS||1;M.push(wG/s,wD/s,wR/s,wS/s);R.push(rd/nn);
 }
 const V=(x,y,z)=>{if(x<x0-1||z<z0-1||x>=x0+CS||z>=z0+CS||y<0||y>=WH-1||x<0||z<0)return -1;return vIdx[(y*NZ+(z-z0+1))*NX+(x-x0+1)]};
 const q=[0,0,0,0];
 for(let y=0;y<WH-1;y++)for(let z=z0;z<z0+CS;z++)for(let x=x0;x<x0+CS;x++){
  const s0=D(x,y,z)>0;
  for(let ax=0;ax<3;ax++){
   const s1=ax===0?D(x+1,y,z)>0:ax===1?D(x,y+1,z)>0:D(x,y,z+1)>0;if(s0===s1)continue;
   if(ax===0){q[0]=V(x,y-1,z-1);q[1]=V(x,y,z-1);q[2]=V(x,y,z);q[3]=V(x,y-1,z)}
   else if(ax===1){q[0]=V(x-1,y,z-1);q[1]=V(x,y,z-1);q[2]=V(x,y,z);q[3]=V(x-1,y,z)}
   else{q[0]=V(x-1,y-1,z);q[1]=V(x,y-1,z);q[2]=V(x,y,z);q[3]=V(x-1,y,z)}
   if(q[0]<0||q[1]<0||q[2]<0||q[3]<0)continue;
   const a=q[0]*3,b=q[1]*3,c2=q[2]*3;const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c2]-P[a],vy=P[c2+1]-P[a+1],vz=P[c2+2]-P[a+2];
   const cr=ax===0?uy*vz-uz*vy:ax===1?uz*vx-ux*vz:ux*vy-uy*vx;
   if((cr>0)===s0)I.push(q[0],q[1],q[2],q[0],q[2],q[3]);else I.push(q[0],q[2],q[1],q[0],q[3],q[2]);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 g.setAttribute('aMat',new THREE.Float32BufferAttribute(M,4));g.setAttribute('aRoad',new THREE.Float32BufferAttribute(R,1));g.setIndex(I);g.computeBoundingSphere();
 let m=tChunks[cx*WC+cz];if(!m){m=new THREE.Mesh(g,terrainMat);m.castShadow=m.receiveShadow=true;scene.add(m);tChunks[cx*WC+cz]=m}else{m.geometry.dispose();m.geometry=g}
}
function markTerrain(x,z){navInvalidate(x,z);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const cx=Math.floor((x+dx)/CS),cz=Math.floor((z+dz)/CS);if(cx>=0&&cz>=0&&cx<WC&&cz<WC)tDirty.add(cx*WC+cz)}}
function buildAllTerrain(){for(let cx=0;cx<WC;cx++)for(let cz=0;cz<WC;cz++)buildTerrain(cx,cz);tDirty.clear()}

/* voda */
let water;
function makeWater(){const t=mkTex(TEXC.waterBump,24,false);
 water=new THREE.Mesh(new THREE.PlaneGeometry(WX+400,WZ+400),new THREE.MeshPhongMaterial({color:lin(0x2b4a52),specular:0x9fb3bf,shininess:80,transparent:true,opacity:.82,bumpMap:t,bumpScale:.6,depthWrite:false}));
 water.rotation.x=-Math.PI/2;water.position.set(WX/2,SEA,WZ/2);water.receiveShadow=true;water.renderOrder=1;scene.add(water)}

/* ================= bloky (instancované) ================= */
const BMESH={},BSET={},bDirty=new Set();
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpS=new THREE.Vector3(),tmpP=new THREE.Vector3(),tmpE=new THREE.Euler();
let spikeGeo;
// ostnatý drát: spirála (concertina) podél osy x na dvou kolících
function wireGeo(){class Hx extends THREE.Curve{getPoint(t,o=new THREE.Vector3()){const a=t*Math.PI*2*9;return o.set(t*1.02-.51,.33+Math.sin(a)*.29,Math.cos(a)*.3+Math.sin(t*40)*.015)}}
 const list=[new THREE.TubeGeometry(new Hx(),220,.011,4,false)];for(const x of[-.42,.42]){const p=new THREE.BoxGeometry(.035,.75,.035);p.translate(x,.33,0);list.push(p)}
 for(let k=0;k<26;k++){const a=k/26*Math.PI*2*9,t=k/26,b=new THREE.BoxGeometry(.05,.008,.008);b.rotateY(k*1.3);b.translate(t*1.02-.51,.33+Math.sin(a)*.29,Math.cos(a)*.3);list.push(b)}
 return mergeGeos(list)}
function blockMesh(t){
 if(BMESH[t])return BMESH[t];const b=BLK[t];let g,mat;
 if(b.kind==='door'||b.kind==='doortop'){g=new THREE.BoxGeometry(.01,.01,.01);mat=new THREE.MeshBasicMaterial({visible:false})}
 else if(b.kind==='bedroll'){g=new THREE.BoxGeometry(.8,.1,.98);g.translate(0,.05,0);mat=new THREE.MeshLambertMaterial({map:mkTex(TEXC.bedroll,1)})}
 else if(b.kind==='torch'){g=new THREE.CylinderGeometry(.03,.04,.7,6);g.translate(0,.35,0);mat=new THREE.MeshLambertMaterial({map:mkTex(TEXC.bark,1),emissive:0x2a1004})}
 else if(b.kind==='bag'){g=new THREE.SphereGeometry(.32,12,9);g.scale(1,.72,.9);g.translate(0,.22,0);mat=new THREE.MeshPhongMaterial({color:0x121314,shininess:60,specular:0x445566})}
 else if(b.h){g=new THREE.BoxGeometry(1.04,b.h,1.04);g.translate(0,(b.h-1)/2,0);mat=std(b.tex)}
 else if(b.cutout){g=new THREE.BoxGeometry(1,1,1);mat=std(b.tex,{mat:{alphaTest:.5,side:THREE.DoubleSide}})}
 else if(b.kind==='spikes'){g=spikeGeo;mat=new THREE.MeshLambertMaterial({map:mkTex(TEXC.bark,1)})}
 else if(b.kind==='wire'){g=wireGeo();mat=new THREE.MeshStandardMaterial({color:0x8a857c,metalness:.6,roughness:.5})}
 else if(b.kind==='fire'){g=fireGeo;mat=new THREE.MeshLambertMaterial({map:mkTex(TEXC.rock,1)})}
 else{const s=b.size||1;g=new THREE.BoxGeometry(s,s,s);if(s<1)g.translate(0,(s-1)/2,0);const tx=mkTex(TEXC[b.tex],1);
  mat=b.glass?new THREE.MeshStandardMaterial({map:tx,transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.1,metalness:.1}):std(b.tex)}
 const m=new THREE.InstancedMesh(g,mat,64);m.count=0;m.frustumCulled=false;m.castShadow=!b.glass;m.receiveShadow=true;if(b.glass)m.renderOrder=3;scene.add(m);BMESH[t]=m;BSET[t]=new Set();return m}
function rebuildBlocks(t){
 let m=blockMesh(t);const set=BSET[t];
 if(set.size>m.instanceMatrix.count){scene.remove(m);m.dispose();const cap=Math.ceil(set.size*1.5)+32;const nm=new THREE.InstancedMesh(m.geometry,m.material,cap);nm.frustumCulled=false;nm.castShadow=m.castShadow;nm.receiveShadow=true;nm.renderOrder=m.renderOrder;scene.add(nm);BMESH[t]=m=nm}
 const kd=BLK[t].kind,flat=kd!=='cube';let i=0;for(const k of set){const x=k%WX,z=((k/WX)|0)%WZ,y=(k/(WX*WZ))|0;tmpM.makeTranslation(x+.5,y+.5,z+.5);if(flat){tmpM.makeRotationY(kd==='bedroll'?0:kd==='wire'?(B(x+1,y,z)===WIRE||B(x-1,y,z)===WIRE?0:Math.PI/2):(k*1.7)%6.28);tmpM.setPosition(x+.5,cellFloor(x,y,z),z+.5)}m.setMatrixAt(i++,tmpM)}
 m.count=i;m.instanceMatrix.needsUpdate=true;
}
function cellFloor(x,y,z){const b=B(x,y-1,z);if(b&&BLK[b].solid)return y-1+(BLK[b].h||1);if(densAt(x+.5,y+.02,z+.5)<=0)return y;let lo=y,hi=y+1;for(let k=0;k<7;k++){const m=(lo+hi)/2;if(densAt(x+.5,m,z+.5)>0)lo=m;else hi=m}return hi}
function indexBlocks(){fires.clear();torches.clear();for(const t in BSET)BSET[t].clear();for(let i=0;i<blk.length;i++){const t=blk[i];if(t){blockMesh(t);BSET[t].add(i);if(t===FIRE)fires.add(i);if(t===TORCH)torches.add(i)}}for(const t in BLK){blockMesh(+t);rebuildBlocks(+t)}doorDirty=true;crackDirty=true}
/* praskliny na poškozených blocích */
const CRK=[];
function updCracks(){if(!crackDirty)return;crackDirty=false;
 if(!CRK.length)for(let lv=1;lv<=3;lv++){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1.012,1.012,1.012),new THREE.MeshLambertMaterial({map:mkTex(TEXC['crack'+lv],1),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),512);m.frustumCulled=false;m.count=0;m.renderOrder=4;scene.add(m);CRK.push(m)}
 const n=[0,0,0];for(const[k,dm]of blockDmg){const b=blk[k];if(!b)continue;const f=dm/BLK[b].hp;if(f<.15||BLK[b].kind!=='cube')continue;const lv=f<.45?0:f<.75?1:2;if(n[lv]>=512)continue;const x=k%WX,z=((k/WX)|0)%WZ,y=(k/(WX*WZ))|0;tmpM.makeTranslation(x+.5,y+.5,z+.5);CRK[lv].setMatrixAt(n[lv]++,tmpM)}
 for(let lv=0;lv<3;lv++){CRK[lv].count=n[lv];CRK[lv].instanceMatrix.needsUpdate=true}}
/* dveře */
const doorMeshes=new Map();let doorDirty=true,doorMat=null;
function updDoors(dt){
 if(doorDirty){doorDirty=false;if(!doorMat)doorMat=std('door');
  for(const[k,g]of doorMeshes)if(!doors.has(k)){scene.remove(g);doorMeshes.delete(k)}
  for(const[k,d]of doors)if(!doorMeshes.has(k)){const x=k%WX,z=((k/WX)|0)%WZ,y=(k/(WX*WZ))|0;const g=new THREE.Group(),piv=new THREE.Group();g.position.set(x+.5,y,z+.5);g.rotation.y=d.rot;piv.position.x=-.47;
   const geo=new THREE.BoxGeometry(.94,1.96,.07);geo.translate(.47,.98,0);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i));const m=new THREE.Mesh(geo,doorMat);m.castShadow=m.receiveShadow=true;piv.add(m);g.add(piv);g.userData.piv=piv;scene.add(g);doorMeshes.set(k,g)}}
 for(const[k,g]of doorMeshes){const d=doors.get(k);if(!d)continue;const tgt=d.open?-1.45:0,p=g.userData.piv;p.rotation.y+=(tgt-p.rotation.y)*Math.min(1,dt*10)}}
const fires=new Set();
const torches=new Set();let crackDirty=true;
function setBlock(x,y,z,t,meta){
 if(x<0||z<0||x>=WX||z>=WZ||y<1||y>=WH)return;const i=bi(x,y,z),old=blk[i];if(old===t)return;navInvalidate(x,z);
 if(old){BSET[old].delete(i);bDirty.add(old);fires.delete(i);torches.delete(i);if(old===DOOR){doors.delete(i);doorDirty=true;if(B(x,y+1,z)===DOORT)setBlock(x,y+1,z,0)}if(old===DOORT&&B(x,y-1,z)===DOOR)setBlock(x,y-1,z,0)}
 blk[i]=t;blkMods.set(i,t);if(blockDmg.delete(i))crackDirty=true;
 if(t){blockMesh(t);BSET[t].add(i);bDirty.add(t);if(t===FIRE)fires.add(i);if(t===TORCH)torches.add(i);if(t===DOOR){doors.set(i,meta||{rot:0,open:false});doorDirty=true}}
 if(!t||!BLK[t].solid||BLK[t].h){const a=B(x,y+1,z);if(a===SPIKES||a===FIRE||a===TORCH||a===BEDROLL||a===TRASH||a===WIRE)setBlock(x,y+1,z,0)}
 if(old===CAMP)campRemoved(i);if(t===WIRE||old===WIRE){bDirty.add(WIRE)}
 if(t)killTuft(x,z,y);
}

/* ================= objekty: stromy, keře, balvany, auta, tráva ================= */
function mergeGeos(list){let P=[],N=[],U=[],I=[],off=0;for(const g0 of list){const g=g0.index?g0:g0;const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));U.push(u?u.getX(i):0,u?u.getY(i):0)}
 if(g.index)for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+off);else for(let i=0;i<p.count;i++)I.push(i+off);off+=p.count}
 const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(P,3));m.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));m.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));m.setIndex(I);m.computeBoundingSphere();return m}
function cards(n,center,place,size,seed){const r=rng(seed),list=[];
 for(let k=0;k<n;k++){const g=new THREE.PlaneGeometry(size,size);const p=place(r,k);g.rotateX(p.rx||0);g.rotateY(p.ry||0);g.rotateZ(p.rz||0);g.translate(p.x,p.y,p.z);
  const pa=g.attributes.position,na=g.attributes.normal;for(let i=0;i<pa.count;i++){const v=new THREE.Vector3(pa.getX(i)-center[0],(pa.getY(i)-center[1])*1.4,pa.getZ(i)-center[2]).normalize();na.setXYZ(i,v.x,Math.max(v.y,-.2)+.35,v.z)}list.push(g)}
 return mergeGeos(list)}
let OBJM={},REG=[],REG_FAR=140;const RS=64;// REG_FAR: vzdálenost (m) k okraji oblasti, dál už je vše v mlze
// viditelnost oblastí přírody: blízké vždy (kvůli stínům za zády), vzdálené jen ve výhledu; tráva jen do ~75 m
const regFr=new THREE.Frustum(),regM=new THREE.Matrix4(),regS=new THREE.Sphere();
function updRegions(){camera.updateMatrixWorld();regM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);regFr.setFromProjectionMatrix(regM);
 const cx=camera.position.x,cz=camera.position.z;for(const R of REG){const d=Math.hypot(Math.max(0,Math.abs(cx-R.x)-RS/2),Math.max(0,Math.abs(cz-R.z)-RS/2));
  const inV=d<36||(regS.set(regS.center.set(R.x,camera.position.y-8,R.z),RS*.72+14),regFr.intersectsSphere(regS));
  const sh=d<44;for(const m of R.far){m.visible=d<REG_FAR&&inV;m.castShadow=sh;const L=m.userData.lod;if(L)m.geometry=d<28?L[0]:L[1]}for(const m of R.near)m.visible=d<70&&inV}
 // kusy terénu za mlhou se nekreslí
 for(let i=0;i<tChunks.length;i++){const m=tChunks[i];if(!m)continue;const x=((i/WC)|0)*CS+CS/2,z=(i%WC)*CS+CS/2;m.visible=Math.hypot(Math.max(0,Math.abs(cx-x)-CS/2),Math.max(0,Math.abs(cz-z)-CS/2))<REG_FAR+110}}
// skryje trs trávy (posekaný, prokopaný, z uložené hry)
function hideTuft(i){const t=tufts[i];t.alive=false;removedTufts.add(i);tmpM.makeScale(0,0,0);const m=OBJM[t.keys[0]];m.setMatrixAt(t.inst,tmpM);m.instanceMatrix.needsUpdate=true}
const foliageMat=(c)=>{const t=mkTex(c,1);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;const m=new THREE.MeshLambertMaterial({map:t,alphaTest:.45,side:THREE.DoubleSide});m.userData.depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.45});return m};
let windU={value:0};
function addWind(m,amt){m.customProgramCacheKey=()=>'wind'+amt;m.onBeforeCompile=sh=>{sh.uniforms.uTime=windU;sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21;transformed.x+=sin(uTime*1.7+ph)*${amt}*max(position.y,0.);transformed.z+=cos(uTime*1.3+ph)*${amt}*.6*max(position.y,0.);
#endif`)};return m}
// balvan: tři splynulé elipsoidy, seříznuté lomovými plochami a zvrásněné šumem (SDF)
function rockModel(){const it=[{s:SDF.ell(0,.05,0,1,.72,.9),k:0},{s:SDF.ell(.35,.25,.2,.62,.55,.6),k:.25},{s:SDF.ell(-.4,-.05,-.25,.7,.5,.62),k:.3}];
 const cut=(nx,ny,nz,d)=>{const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;it.push({s:{b:[-9,-9,-9,9,9,9],f:(x,y,z)=>x*nx+y*ny+z*nz-d},int:1,k:.05})};
 cut(.3,1,.2,.62);cut(-.9,.35,.3,.78);cut(.6,.2,-.9,.72);cut(.2,-1,0,.28);cut(1,-.1,.4,.9);
 return SDF.model(it,{disp:(x,y,z)=>vnoise3(x*2.2,y*2.2,z*2.2)*.09+vnoise3(x*6,y*6,z*6)*.03+vnoise3(x*17,y*17,z*17)*.01,dispMax:.16})}
SDFQ.fn(rockModel);SDFQ.add('rock',{fn:'rockModel',args:[],cell:.045,opt:{lip:1.6,ao:.12},cost:2});SDFQ.add('rock-lo',{fn:'rockModel',args:[],cell:.13,opt:{lip:1.6,ao:.12},cost:1});// hrubší balvan pro vzdálené oblasti
const rockMats={};
function rockMat(name){if(rockMats[name])return rockMats[name];const t=mkTex(TEXC[name],1);
 return rockMats[name]=triplanarMat(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92}),[{map:t,scale:.45,rough:1}],{key:'rock'})}
function buildObjGeos(){
 // smrk/borovice: přesleny větví po celé výšce, každá větev = dvě zkřížené karty (vodorovná převislá + svislá), nahoru se zkracují
 const pineCrown=(()=>{const L=[];const r=rng(301);const y0=1.5,y1=9.5;let t=0;
  for(let y=y0;y<y1;y+=.36+r()*.1,t++){const f=(y-y0)/(y1-y0),len=Math.pow(1-f,.85)*2.5+.32,n=f>.85?4:5+(r()<.5?1:0);
   for(let k=0;k<n;k++){const a=k/n*6.283+t*1.3+r()*.4,droop=-1.62-f*.2-r()*.25+(1-f)*.18,w=Math.min(1.25,.55+len*.32);
    for(const twist of[0,Math.PI/2]){const g=new THREE.PlaneGeometry(w*(twist?.62:1),len);g.translate(0,len*.47,0);g.rotateY(twist);g.rotateX(droop);g.rotateY(a);g.translate(0,y,0);L.push(g)}}}
  for(const a of[0,Math.PI/2]){const g=new THREE.PlaneGeometry(.55,1.3);g.translate(0,y1+.45,0);g.rotateY(a);L.push(g)}// špička
  const m=mergeGeos(L),na=m.attributes.normal,pa=m.attributes.position;for(let i=0;i<pa.count;i++){const v=new THREE.Vector3(pa.getX(i),(pa.getY(i)-5.2)*.45,pa.getZ(i)).normalize();na.setXYZ(i,v.x,v.y+.45,v.z)}return m})();
 const oakCrown=cards(64,[0,5.2,0],(r)=>{const a=r()*6.28,u=Math.acos(2*r()-1),d=Math.cbrt(r())*2.4;return{x:Math.sin(u)*Math.cos(a)*d*1.1,y:5.2+Math.cos(u)*d*.8,z:Math.sin(u)*Math.sin(a)*d*1.1,rx:r()*3,ry:r()*3,rz:r()*3}},1.9,302);
 const bushG=cards(18,[0,.55,0],(r)=>{const a=r()*6.28,d=r()*.55;return{x:Math.cos(a)*d,y:.45+r()*.4,z:Math.sin(a)*d,rx:r()*3,ry:r()*3,rz:r()*.6}},1,303);
 const trunkP=(()=>{const g=new THREE.CylinderGeometry(.08,.3,10,10,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)+5,k=1+Math.max(0,.6-y)*.9;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.translate(0,5,0);g.computeVertexNormals();return g})();
 const trunkO=mergeGeos([(()=>{const g=new THREE.CylinderGeometry(.22,.34,5,8);g.translate(0,2.5,0);return g})(),(()=>{const g=new THREE.CylinderGeometry(.06,.14,2.2,6);g.rotateZ(.8);g.translate(.8,4.3,0);return g})(),(()=>{const g=new THREE.CylinderGeometry(.06,.13,2,6);g.rotateZ(-.7);g.rotateY(2);g.translate(-.5,4.6,.5);return g})()]);
 const rockG=SDFQ.get('rock')||(()=>{const g=new THREE.IcosahedronGeometry(1,2);return g})();
 const tuftG=mergeGeos([0,1.05,2.1].map(a=>{const g=new THREE.PlaneGeometry(.9,.75);g.translate(0,.36,0);g.rotateY(a);const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return g}));
 const barkM=std('bark',{repeat:[2,3],bump:3.5});
 const mk=(geo,mat,n,cast=true)=>{const m=new THREE.InstancedMesh(geo,mat,Math.max(1,n));m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=true;if(mat.userData.depth)m.customDepthMaterial=mat.userData.depth;scene.add(m);return m};
 const pines=objs.filter(o=>o.t==='pine'),oaks=objs.filter(o=>o.t==='oak'),bushes=objs.filter(o=>o.t==='bush'),rocks=objs.filter(o=>o.t==='rock'),irons=objs.filter(o=>o.t==='iron');
 for(const k in OBJM){const m=OBJM[k];if(m.isGroup){scene.remove(m);if(m.userData.paint)m.userData.paint.dispose()}else{scene.remove(m);m.dispose()}}
 // příroda je rozdělená do oblastí RS×RS m (každá oblast a druh = jeden InstancedMesh); updRegions() kreslí jen oblasti u hráče a ve výhledu
 OBJM={};const RN=Math.ceil(WX/RS);REG=[];for(let i=0;i<RN*RN;i++)REG.push({x:(i%RN+.5)*RS,z:((i/RN)|0)*RS+RS/2,far:[],near:[]});
 const ri=o=>clamp(Math.floor(o.z/RS),0,RN-1)*RN+clamp(Math.floor(o.x/RS),0,RN-1);
 const build=(list,keys,geos,mats,cast,near)=>{const Bk=new Map();for(const o of list){const r=ri(o);if(!Bk.has(r))Bk.set(r,[]);Bk.get(r).push(o)}
  for(const[r,L]of Bk){const ks=keys.map(k=>k+'_'+r);ks.forEach((k,j)=>{const m=mk(geos[j],mats[j],L.length,cast);OBJM[k]=m;REG[r][near?'near':'far'].push(m)});L.forEach((o,i)=>{o.inst=i;o.keys=ks})}};
 const pineM=addWind(foliageMat(TEXC.pine),.012),oakM=addWind(foliageMat(TEXC.leaf),.015),bushM=addWind(foliageMat(TEXC.bush),.04),tuftM=addWind(foliageMat(TEXC.tuft),.18);
 build(pines,['pT','pC'],[trunkP,pineCrown],[barkM,pineM],true);build(oaks,['oT','oC'],[trunkO,oakCrown],[barkM,oakM],true);build(bushes,['bu'],[bushG],[bushM],true);
 build(rocks,['ro'],[rockG],[rockMat('rock')],true);build(irons,['ir'],[rockG],[rockMat('ore')],true);build(tufts,['tu'],[tuftG],[tuftM],false,true);
 if(SDFQ.get('rock-lo'))for(const k in OBJM)if(/^(ro|ir)_/.test(k))OBJM[k].userData.lod=[rockG,SDFQ.get('rock-lo')];
 const col=new THREE.Color(),M=(o,j=0)=>OBJM[o.keys[j]];
 const setM=(m,i,o,sx,sy,sz,ry)=>{tmpQ.setFromEuler(tmpE.set(0,ry,0));tmpM.compose(tmpP.set(o.x,o.y,o.z),tmpQ,tmpS.set(sx,sy,sz));m.setMatrixAt(i,tmpM)};
 for(const o of pines){const ry=(o.x*7.1)%6.28;setM(M(o),o.inst,o,o.s,o.s,o.s,ry);setM(M(o,1),o.inst,o,o.s,o.s,o.s,ry);M(o,1).setColorAt(o.inst,col.setHSL(.3+((o.z*3.3)%1)*.05,.35,.42+((o.x*1.7)%1)*.12))}
 for(const o of oaks){const ry=(o.x*7.1)%6.28;setM(M(o),o.inst,o,o.s,o.s,o.s,ry);setM(M(o,1),o.inst,o,o.s,o.s,o.s,ry);M(o,1).setColorAt(o.inst,col.setHSL(.2+((o.z*3.3)%1)*.08,.45,.45+((o.x*1.7)%1)*.12))}
 for(const o of bushes)setM(M(o),o.inst,o,o.s,o.s,o.s,o.x);
 for(const o of[...rocks,...irons]){tmpQ.setFromEuler(tmpE.set(o.x%1,o.z,o.x%2));tmpM.compose(tmpP.set(o.x,o.y,o.z),tmpQ,tmpS.set(o.r,o.r*.75,o.r*1.1));M(o).setMatrixAt(o.inst,tmpM)}
 for(const t of tufts){tmpQ.setFromEuler(tmpE.set(0,t.rot,0));tmpM.compose(tmpP.set(t.x,t.y,t.z),tmpQ,tmpS.set(t.s,t.s*(.8+((t.x*3.1)%1)*.5),t.s));M(t).setMatrixAt(t.inst,tmpM);M(t).setColorAt(t.inst,col.setHSL(.2+((t.z*2.3)%1)*.07,.4,.5+((t.x*1.3)%1)*.2))}
 for(const k in OBJM){if(OBJM[k].instanceColor)OBJM[k].instanceColor.needsUpdate=true}
 // auta – vraky sedanů (vlastní .glb model, jinak procedurální): profil karoserie s podběhy, okna (část rozbitých), nárazníky, světla; některým chybí kolo
 if(GLB.car)for(const o of objs.filter(o=>o.t==='car')){const r=rng(o.id*7919+13);
  // vlastní model (assets/models/car.glb): jemně obarvený podle o.col, mírně natočený a nakloněný, aby vraky nevypadaly jako kopie
  const tint=new THREE.Color(o.col).lerp(new THREE.Color(1,1,1),.72);tint.multiplyScalar((.88+r()*.2)/Math.max(tint.r,tint.g,tint.b));
  const g=new THREE.Group(),m=glbClone(GLB.car,tint);m.rotation.set((r()-.5)*.03,0,(r()-.5)*.04);g.add(m);g.userData.paint={dispose:()=>m.userData.mats.forEach(x=>x.dispose())};
  g.rotation.y=o.rot;g.position.set(o.x,o.y-.04,o.z);scene.add(g);o.mesh=g;OBJM['car'+o.id]=g}
 const CG=GLB.car?null:carGeos(),rustT=GLB.car?null:mkTex(TEXC.rust,.5),rustN=GLB.car?null:std('rust').normalMap;
 if(!GLB.car)for(const o of objs.filter(o=>o.t==='car')){const r=rng(o.id*7919+13),g=new THREE.Group();
  const paint=carPaint(lin(o.col).multiplyScalar(.75+r()*.35),rustT,rustN,.1+r()*.22);g.userData.paint=paint;
  const add=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
  add(CG.body,paint);for(const sd of[-1,1])for(const x of[-.3,.96])add(CG.seam,CG.dark,x,.68,sd*.902);
  for(const w of CG.windows)add(w,r()<.45?CG.hole:CG.glass);
  add(CG.bumper,CG.plastic,2.13,.42,0);add(CG.bumper,CG.plastic,-2.13,.42,0);add(CG.grille,CG.dark,2.14,.66,0);
  for(const sd of[-1,1]){add(CG.lamp,r()<.3?CG.dark:CG.lampM,2.13,.7,sd*.6);add(CG.lamp,CG.tail,-2.14,.76,sd*.62);add(CG.mirror,paint,.88,1.02,sd*.98);
   for(const x of[.12,-.98])add(CG.handle,CG.metal,x,.86,sd*.915);add(CG.trim,CG.plastic,.05,.6,sd*.912)}
  add(CG.plate,CG.plateM,2.2,.44,0);add(CG.plate,CG.plateM,-2.2,.5,0);add(CG.frame,CG.plastic,0,0,0);
  const miss=r()<.35?r()*4|0:-1;let tx=0,tz=0;
  [[1.32,.8],[1.32,-.8],[-1.36,.8],[-1.36,-.8]].forEach(([wx,wz],k)=>{if(k===miss){tx=wx;tz=wz;return}
   const t=add(CG.tire,CG.rubber,wx,.32,wz),rim=add(CG.rim,CG.metal,wx,.32,wz+Math.sign(wz)*.006);if(r()<.25){t.scale.set(1,1,.82);t.position.y=.27;rim.position.y=.27}});
  g.rotation.set(0,o.rot,0);const tilt=new THREE.Group();tilt.add(...g.children);g.add(tilt);
  tilt.rotation.set(tz?-Math.sign(tz)*.07:0,0,tx?-Math.sign(tx)*.035:(o.x%1-.5)*.04);tilt.position.y=miss>=0?-.12:0;
  g.position.set(o.x,o.y-.05,o.z);g.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});scene.add(g);o.mesh=g;OBJM['car'+o.id]=g}
}
let CARG=null;
// lak vraku: barva laku a ostrůvky rzi podle masky (šum), rez je hrubá a tmavá, lak pololesklý a vybledlý
let carMask=null;
function carPaint(col,rustT,rustN,amt){if(!carMask){const N=256,c=mkCanvas(N),g=c.getContext('2d'),n=nfbm(N,5,5,5,931),I=g.createImageData(N,N);for(let i=0;i<N*N;i++){const v=n[i]*255;I.data.set([v,v,v,255],i*4)}g.putImageData(I,0,0);carMask=mkTex(c,1,false)}
 const m=new THREE.MeshStandardMaterial({map:rustT,normalMap:rustN,color:0xffffff,roughness:1,metalness:.25});m.normalScale.set(.6,.6);
 m.onBeforeCompile=sh=>{sh.uniforms.uMask={value:carMask};sh.uniforms.uPaint={value:col};sh.uniforms.uAmt={value:amt};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uMask;uniform vec3 uPaint;uniform float uAmt;float rustK;')
   .replace('#include <map_fragment>',`vec4 rt=texture2D(map,vUv);rt=mapTexelToLinear(rt);float mk=texture2D(uMask,vUv*.35).r+texture2D(uMask,vUv*1.7).r*.25;rustK=smoothstep(1.02-uAmt,1.1-uAmt,mk);
     vec3 pc=uPaint*(.82+.25*rt.g/max(.05,dot(rt.rgb,vec3(.33))))*(.92+.08*texture2D(uMask,vUv*6.).r);vec3 rc=mix(vec3(.30,.13,.05),vec3(.12,.05,.025),texture2D(uMask,vUv*3.).r)*(.6+rt.r*.8);diffuseColor.rgb*=mix(pc,rc,rustK);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.42,.95,rustK);')};
 m.customProgramCacheKey=()=>'carpaint';return m}
function carGeos(){if(CARG)return CARG;
 const sh=new THREE.Shape();
 sh.moveTo(-2.08,.34);sh.lineTo(-2.13,.66);sh.quadraticCurveTo(-2.12,.92,-1.88,.94);sh.lineTo(-1.34,.97);sh.lineTo(-.96,1.37);
 sh.quadraticCurveTo(-.32,1.47,.34,1.42);sh.lineTo(1.02,.99);sh.quadraticCurveTo(1.62,.93,1.98,.86);sh.quadraticCurveTo(2.15,.82,2.13,.6);sh.lineTo(2.08,.34);
 sh.lineTo(1.78,.34);sh.absarc(1.32,.32,.46,0,Math.PI,false);sh.lineTo(-.9,.34);sh.absarc(-1.36,.32,.46,0,Math.PI,false);sh.lineTo(-2.08,.34);
 const body=new THREE.ExtrudeGeometry(sh,{depth:1.72,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:3,curveSegments:12});body.translate(0,0,-.86);
 // šikmé sklo (čelní, zadní) leží na přímce profilu, odsazené o kousek ven
 const pane=(x1,y1,x2,y2,hw)=>{const k=.07,ax=x1+(x2-x1)*k,ay=y1+(y2-y1)*k,bx=x2-(x2-x1)*k,by=y2-(y2-y1)*k,L=Math.hypot(bx-ax,by-ay),a=Math.atan2(by-ay,bx-ax);
  const g=new THREE.PlaneGeometry(L,hw*2);g.rotateX(-Math.PI/2);g.rotateZ(a);g.translate((ax+bx)/2-Math.sin(a)*.014,(ay+by)/2+Math.cos(a)*.014,0);return g};
 const side=(pts,z)=>{const s=new THREE.Shape();s.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)s.lineTo(pts[i],pts[i+1]);const g=new THREE.ShapeGeometry(s);g.translate(0,0,z);return g};
 const RW=[-1.22,1.01,-.98,1.3,-.34,1.36,-.34,1.01],FW=[-.24,1.01,-.24,1.37,.32,1.37,.88,1.02];
 const windows=[pane(.34,1.42,1.02,.99,.74),pane(-1.34,.97,-.96,1.37,.72),side(RW,.906),side(RW,-.906),side(FW,.906),side(FW,-.906)];
 const tire=new THREE.CylinderGeometry(.36,.36,.24,18);tire.rotateX(Math.PI/2);const rim=new THREE.CylinderGeometry(.2,.21,.24,10);rim.rotateX(Math.PI/2);
 const L=(c,o={})=>new THREE.MeshLambertMaterial({color:lin(c),...o});
 // rámy oken: obrys bočních oken jako tenký tubus
 const frame=(()=>{const L=[];for(const pts of[RW,FW])for(const z of[.91,-.91]){const v=[];for(let i=0;i<pts.length;i+=2)v.push(new THREE.Vector3(pts[i],pts[i+1],z));v.push(v[0].clone());
  const c=new THREE.CatmullRomCurve3(v,false,'catmullrom',0);L.push(new THREE.TubeGeometry(c,24,.018,4))}return mergeGeos(L)})();
 CARG={body,windows,tire,rim,frame,handle:new THREE.BoxGeometry(.16,.03,.03),trim:new THREE.BoxGeometry(3.2,.04,.02),plate:new THREE.BoxGeometry(.02,.11,.42),seam:new THREE.BoxGeometry(.022,.56,.012),bumper:new THREE.BoxGeometry(.14,.2,1.78),grille:new THREE.BoxGeometry(.04,.16,1.0),
  lamp:new THREE.BoxGeometry(.05,.11,.28),mirror:new THREE.BoxGeometry(.1,.1,.12),
  dark:L(0x0d0e10),hole:L(0x060708,{side:THREE.DoubleSide}),glass:new THREE.MeshStandardMaterial({color:lin(0x1c2428),roughness:.08,metalness:0,side:THREE.DoubleSide}),
  plastic:L(0x1d1e20),rubber:L(0x141414),plateM:L(0x8a8a80),metal:new THREE.MeshStandardMaterial({color:lin(0x6a6c6e),roughness:.55,metalness:.7}),lampM:L(0xb8b8a8),tail:L(0x5a1410)};
 return CARG}
function hideObj(o){o.alive=false;removedObjs.add(o.id);if(o.mesh){scene.remove(o.mesh);return}tmpM.makeScale(0,0,0);for(const k of o.keys){OBJM[k].setMatrixAt(o.inst,tmpM);OBJM[k].instanceMatrix.needsUpdate=true}}
function killTuft(x,z,y){const i=tuftCell.get(z*WX+x);if(i===undefined)return;const t=tufts[i];if(!t.alive||(y!==undefined&&Math.abs(y-t.y)>2.5))return;hideTuft(i)}

/* geometrie bodců a ohniště */
let fireGeo;
function buildMiscGeos(){
 const L=[];for(let i=0;i<9;i++){const g=new THREE.ConeGeometry(.06,.9,5);g.translate(0,.45,0);g.rotateZ(.25*Math.cos(i*2.4));g.rotateX(.25*Math.sin(i*2.4));g.translate((i%3-1)*.3,0,(Math.floor(i/3)-1)*.3);L.push(g)}
 const bar=new THREE.BoxGeometry(.9,.08,.08);bar.translate(0,.25,0);L.push(bar);const bar2=new THREE.BoxGeometry(.08,.08,.9);bar2.translate(0,.25,0);L.push(bar2);spikeGeo=mergeGeos(L);
 const F=[];for(let i=0;i<9;i++){const g=new THREE.IcosahedronGeometry(.13,0);g.scale(1,.7,1);g.translate(Math.cos(i/9*6.28)*.38,.07,Math.sin(i/9*6.28)*.38);F.push(g)}fireGeo=mergeGeos(F);
}
const flames=new THREE.Group();scene.add(flames);
let flameMat;
const LP=[];
function updFlames(t){
 if(!LP.length){for(let k=0;k<4;k++){const l=new THREE.PointLight(0xff8a3a,0,16,2);scene.add(l);LP.push(l)}}
 const total=fires.size+torches.size;
 while(flames.children.length<total){const g=new THREE.Group();for(let k=0;k<2;k++){const p=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.1),flameMat);p.position.y=.5;p.rotation.y=k*1.57;g.add(p)}
  const logs=new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,.8,6),new THREE.MeshLambertMaterial({color:0x3a2a1c}));logs.rotation.z=Math.PI/2;logs.position.y=.1;const l2=logs.clone();l2.rotation.y=1.2;g.add(logs,l2);flames.add(g)}
 let i=0;const cand=[];
 const put=(k,torch)=>{const x=k%WX,z=((k/WX)|0)%WZ,y=(k/(WX*WZ))|0,fy=cellFloor(x,y,z);const g=flames.children[i++];g.visible=true;const sc=torch?.32:1;g.scale.setScalar(sc);g.position.set(x+.5,fy+(torch?.62:0),z+.5);g.children[2].visible=g.children[3].visible=!torch;
  const s=.9+Math.sin(t*13+i)*.08+Math.sin(t*7.3+i*2)*.06;g.children[0].scale.set(1,s,1);g.children[1].scale.set(1,s*1.05,1);cand.push([(x-P.pos.x)**2+(z-P.pos.z)**2+(y-P.pos.y)**2,x+.5,fy+(torch?.9:.8),z+.5,torch])};
 for(const k of fires)put(k,false);for(const k of torches)put(k,true);
 for(;i<flames.children.length;i++)flames.children[i].visible=false;
 cand.sort((a,b)=>a[0]-b[0]);
 for(let k=0;k<LP.length;k++){const c=cand[k],l=LP[k];if(c&&c[0]<1600){l.position.set(c[1],c[2],c[3]);l.intensity=(c[4]?1.5:2.4)+Math.sin(t*11+k)*.25+Math.sin(t*5.7+k*2)*.15;l.distance=c[4]?11:16}else l.intensity=0}
}
/* mraky a baterka */
let clouds=null;const flash=new THREE.SpotLight(0xfff4e0,0,38,.42,.45,1.6);flash.position.set(.15,-.1,0);camera.add(flash);flash.target.position.set(0,0,-10);camera.add(flash.target);
function makeClouds(){const t=mkTex(TEXC.cloud,3,false);clouds=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:.75}));clouds.rotation.x=Math.PI/2;clouds.position.y=150;clouds.renderOrder=-5;scene.add(clouds)}
function initGfx(){applyCustomTex();genTextures();genIcons();makeTerrainMat();makeWater();buildMiscGeos();makeClouds();
 flameMat=new THREE.MeshBasicMaterial({map:mkTex(TEXC.fire,1),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});flameMat.map.wrapS=flameMat.map.wrapT=THREE.ClampToEdgeWrapping}
