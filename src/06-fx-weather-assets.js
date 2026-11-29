/* ================= PBR materiály s reliéfem ================= */
function normalFrom(c,str=2.2){const S=c.width,g=c.getContext('2d'),d=g.getImageData(0,0,S,S).data,h=new Float32Array(S*S);
 for(let i=0;i<S*S;i++)h[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255*(d[i*4+3]/255);
 const o=mkCanvas(S),og=o.getContext('2d'),img=og.createImageData(S,S),od=img.data;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const l=h[y*S+(x-1+S)%S],r=h[y*S+(x+1)%S],u=h[((y-1+S)%S)*S+x],dn=h[((y+1)%S)*S+x];
  let nx=(l-r)*str,ny=(dn-u)*str,nz=1;const L=Math.hypot(nx,ny,nz);const p=(y*S+x)*4;od[p]=(nx/L*.5+.5)*255;od[p+1]=(ny/L*.5+.5)*255;od[p+2]=(nz/L*.5+.5)*255;od[p+3]=255}
 og.putImageData(img,0,0);return o}
const STD={},NRM={};
const ROUGH={steel:.55,glass:.08,fridge:.4,concrete:.85};
function std(name,o={}){const key=name+JSON.stringify(o);if(STD[key])return STD[key];
 const map=mkTex(TEXC[name],1),nc=NRM[name]||(NRM[name]=normalFrom(TEXC[name],o.bump||2.2)),nm=mkTex(nc,1,false);
 if(o.repeat){map.repeat.set(...o.repeat);nm.repeat.set(...o.repeat)}
 const m=new THREE.MeshStandardMaterial({map,normalMap:nm,roughness:ROUGH[name]??.9,metalness:name==='steel'?.35:0,...(o.mat||{})});m.normalScale.set(1,-1);
 return STD[key]=m}

/* ================= post-processing ================= */
let postOn=true,rt=null,hurtFx=0;
const postU={tD:{value:null},uT:{value:0},uHurt:{value:0},uSat:{value:.86},uBlood:{value:0},uFlash:{value:0},uLow:{value:0}};
const postScene=new THREE.Scene(),postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:postU,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tD;uniform float uT,uHurt,uSat,uBlood,uFlash,uLow;varying vec2 vUv;
 float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);float ca=uHurt*.012+.0015;
  vec3 c=vec3(texture2D(tD,vUv+d*ca).r,texture2D(tD,vUv).g,texture2D(tD,vUv-d*ca).b);
  c=pow(max(c,0.),vec3(1./2.2));
  float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat);
  c=(c-.5)*1.1+.5;c*=vec3(1.03,1.,.95);
  c=mix(c,vec3(l*1.3,l*.45,l*.4),uBlood*.18);
  c+=uFlash*vec3(.55,.6,.7);
  float v=1.-r*(1.05+uLow*1.6);c*=v;c=mix(c,c*vec3(1.4,.3,.3),uHurt*.35*smoothstep(.1,.5,r));
  c+=(rnd(vUv*vec2(1733.,977.)+fract(uT))-.5)*.04;
  gl_FragColor=vec4(c,1.);}`})));
function makeRT(){if(rt)rt.dispose();const pr=renderer.getPixelRatio(),w=Math.floor(innerWidth*pr),h=Math.floor(innerHeight*pr);
 rt=renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget?new THREE.WebGLMultisampleRenderTarget(w,h,{samples:4}):new THREE.WebGLRenderTarget(w,h);postU.tD.value=rt.texture}
addEventListener('resize',()=>{if(rt)makeRT()});
// 1. průchod: svět (vrstva 0); 2. průchod: ruka a předmět (vrstva 1) přes vymazaný hloubkový buffer
let vmLightT=0;
function renderFrame(){if(postOn&&!rt)makeRT();renderer.setRenderTarget(postOn?rt:null);
 if(--vmLightT<=0){vmLightT=120;scene.traverse(o=>{if(o.isLight)o.layers.enable(1)})}
 camera.layers.set(0);renderer.render(scene,camera);
 if(vm.visible){const au=renderer.autoClear,su=renderer.shadowMap.autoUpdate;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.clearDepth();camera.layers.set(1);
  renderer.render(scene,camera);camera.layers.set(0);renderer.autoClear=au;renderer.shadowMap.autoUpdate=su}
 if(postOn){renderer.setRenderTarget(null);renderer.render(postScene,postCam)}}

/* ================= počasí ================= */
const weather={type:'clear',t:240,rain:0,fog:0,cloud:.3,flash:0,thunder:-1};
const RAINN=2600,rainPos=new Float32Array(RAINN*6),rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rainMesh=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xaab4c0,transparent:true,opacity:0,fog:true,depthWrite:false}));rainMesh.frustumCulled=false;scene.add(rainMesh);
for(let i=0;i<RAINN;i++){rainPos[i*6+1]=-1e4}
const WNAME={clear:'Jasno',cloudy:'Zataženo',rain:'Déšť',storm:'Bouřka',fog:'Mlha'};
function setWeather(t){weather.type=t;weather.t=200+Math.random()*260}
function updWeather(dt){
 weather.t-=dt;if(weather.t<=0){const q=Math.random();setWeather(q<.42?'clear':q<.62?'cloudy':q<.8?'rain':q<.9?'storm':'fog')}
 const T={clear:[0,0,.25],cloudy:[0,.15,.8],rain:[.65,.3,.95],storm:[1,.35,1],fog:[0,1,.6]}[weather.type];
 const k=Math.min(1,dt*.12);weather.rain+=(T[0]-weather.rain)*k;weather.fog+=(T[1]-weather.fog)*k;weather.cloud+=(T[2]-weather.cloud)*k;
 // déšť
 const under=[2.2,3.5,5,7].some(dy=>solidAt(P.pos.x,P.pos.y+dy,P.pos.z));
 rainMesh.material.opacity=weather.rain*.42*(under?.25:1);rainMesh.visible=weather.rain>.02;
 if(rainMesh.visible){const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,n=Math.floor(RAINN*Math.min(1,weather.rain*1.3));
  for(let i=0;i<RAINN;i++){const o=i*6;if(i>=n){rainPos[o+1]=rainPos[o+4]=-1e4;continue}
   let y=rainPos[o+1]-dt*22;if(y<cy-12||Math.abs(rainPos[o]-cx)>22||Math.abs(rainPos[o+2]-cz)>22){rainPos[o]=cx+(Math.random()-.5)*44;rainPos[o+2]=cz+(Math.random()-.5)*44;y=cy+4+Math.random()*16}
   rainPos[o+1]=y;rainPos[o+3]=rainPos[o]+.08;rainPos[o+4]=y-.65;rainPos[o+5]=rainPos[o+2]+.04}rainGeo.attributes.position.needsUpdate=true}
 // blesky
 weather.flash=Math.max(0,weather.flash-dt*5);
 if(weather.type==='storm'&&weather.rain>.6&&Math.random()<dt/12){weather.flash=1;weather.thunder=.6+Math.random()*2.4}
 if(weather.thunder>0){weather.thunder-=dt;if(weather.thunder<=0){sfx('thunder');weather.thunder=-1}}
 if(rainAmb)rainAmb.gain.setTargetAtTime(state==='play'?weather.rain*(under?.05:.16):0,AC.currentTime,.4);
 else if(AC&&weather.rain>.05){const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=1400;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(AC.destination);s.start();rainAmb=g}
}
let rainAmb=null;

/* ================= krev na zemi ================= */
const decals=[];let decalMat=null;
function bloodDecal(x,y,z){
 if(!decalMat){const c=mkCanvas(128),g=c.getContext('2d'),r=rng(77);for(let k=0;k<26;k++){const a=r()*6.28,d=r()*40,s=4+r()*16;g.fillStyle=`rgba(${70+r()*40|0},${4+r()*8|0},${4+r()*6|0},${.6+r()*.4})`;g.beginPath();g.ellipse(64+Math.cos(a)*d,64+Math.sin(a)*d,s,s*(.5+r()*.5),r()*3,0,6.3);g.fill()}
  decalMat=new THREE.MeshLambertMaterial({map:mkTex(c,1),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});decalMat.map.wrapS=decalMat.map.wrapT=THREE.ClampToEdgeWrapping}
 let d=decals.length<40?null:decals.shift();if(!d){d=new THREE.Mesh(new THREE.PlaneGeometry(1,1),decalMat);d.rotation.x=-Math.PI/2;d.receiveShadow=true;scene.add(d)}
 const gy=groundAt({w:.25},x,z,y+.6,y-2);d.position.set(x+(Math.random()-.5)*.6,(gy>-1e8?gy:y)+.025,z+(Math.random()-.5)*.6);d.rotation.z=Math.random()*6.28;d.scale.setScalar(.5+Math.random()*.9);d.visible=true;decals.push(d)}

/* ================= vlastní textury a zvuky (např. z Gemini) ================= */
const SUFFIX=', seamless tileable texture, flat even lighting, no shadows, no objects, no text, photorealistic, square 1024x1024';
const ASLOTS=[
 ['grass','Tráva (terén)','top-down photo of wild overgrown grass with dry yellow patches and a little dirt, post-apocalyptic'],
 ['dirt','Hlína','top-down photo of dark brown soil with small pebbles and roots'],
 ['rock','Skála','close-up of grey weathered rock cliff surface with cracks and lichen'],
 ['sand','Písek','top-down photo of coarse beige sand with tiny stones'],
 ['asphalt','Asfalt','top-down photo of old cracked dark asphalt road, weeds in cracks'],
 ['brick','Cihlová zeď','old dirty red brick wall with grey mortar, grime and water stains'],
 ['plaster','Omítka','dirty cracked off-white plaster wall with water stains, abandoned house'],
 ['planks','Dřevo (bloky)','weathered vertical wooden planks with nails and dark gaps'],
 ['concrete','Beton','stained grey concrete wall with small holes and cracks'],
 ['stonewall','Kamenná zeď','rough cobblestone wall with mortar'],
 ['steel','Železobeton','rusty riveted steel plate with orange rust patches'],
 ['roof','Střecha','dark asphalt roof shingles, worn and dirty'],
 ['floor','Podlaha','dark worn horizontal wooden floor boards'],
 ['skin','Kůže zombíků','pale grey-green rotting human skin with dark veins, bruises and blood wounds, texture only'],
 ['cloth','Oblečení zombíků','dirty torn light grey fabric with dark blood stains'],
 ['bark','Kůra stromů','close-up of pine tree bark'],
];
const SSLOTS=[['groan','Sténání zombíka'],['horde','Horda / krvavý měsíc'],['ambDay','Okolí ve dne (smyčka)'],['ambNight','Okolí v noci (smyčka)'],['rainS','Déšť (smyčka)'],['music','Hudba (smyčka, tiše)']];
const CUSTOM={tex:{},snd:{},buf:{}};
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('pustina-assets',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function idbAll(){const db=await idb();return new Promise((res,rej)=>{const out={},tx=db.transaction('f'),st=tx.objectStore('f'),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){out[c.key]=c.value;c.continue()}else res(out)};rq.onerror=()=>rej(rq.error)})}
async function idbPut(k,v){const db=await idb();return new Promise((res,rej)=>{const tx=db.transaction('f','readwrite');v===null?tx.objectStore('f').delete(k):tx.objectStore('f').put(v,k);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}
async function loadFolder(){if(location.protocol==='file:')return;const ft=(u)=>Promise.race([fetch(u).then(r=>r.ok?r.blob():null).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),1500))]);
 await Promise.all([...ASLOTS.map(async([k])=>{for(const ext of['png','jpg','webp']){const b=await ft(`assets/textures/${k}.${ext}`);if(b&&b.type.startsWith('image')){try{const bm=await createImageBitmap(b),c=mkCanvas(512);c.getContext('2d').drawImage(bm,0,0,512,512);CUSTOM.tex[k]=c}catch(e){}break}}}),
  ...SSLOTS.map(async([k])=>{for(const ext of['mp3','ogg','wav']){const b=await ft(`assets/sounds/${k}.${ext}`);if(b&&b.size>100&&!/html/.test(b.type)){CUSTOM.snd[k]=b;break}}})])}
async function loadCustom(){try{await loadFolder()}catch(e){}try{const all=await Promise.race([idbAll(),new Promise((_,rej)=>setTimeout(()=>rej('t'),2500))]);
 for(const k in all){const v=all[k];if(k.startsWith('t:')){try{const bm=await createImageBitmap(v);const c=mkCanvas(512),g=c.getContext('2d');g.drawImage(bm,0,0,512,512);CUSTOM.tex[k.slice(2)]=c}catch(e){}}else if(k.startsWith('s:'))CUSTOM.snd[k.slice(2)]=v}}catch(e){}}
/* vlastní 3D modely: assets/models/<slot>.glb (např. z Meshy, zmenšené přes tools/optimize_glb.sh). Chybí-li soubor, zůstane procedurální model.
   Model se při načtení vycentruje (střed v X/Z, spodek na y=0) a zmenší na výšku `h` nebo delší vodorovný rozměr `len` (metry).
   `axis:'x'` = delší strana modelu má po úpravě ležet v ose X (případně se otočí o 90°). Použití: GLB.car → šablona (Group), kopie přes glbClone(). */
// len = delší vodorovný rozměr, h = výška (m). rig = orientační body modelu po zmenšení (x od středu, y od země) pro automatické vážení kostí.
const MSLOTS={car:{n:'Vrak auta',len:4.3,axis:'x'},pistol:{n:'Pistole (v ruce)',len:.212,axis:'x',vm:{top:.101,z:-.05,bore:.081,rx:0}},
 walker:{n:'Zombík chodec',h:1.76,rig:{sh:[.17,1.41],hip:[.12,.87],knee:[.155,.47],ankle:[.17,.1],tr:[.12,.14]}},walker_lod:{n:'Zombík chodec (zdálky)',h:1.76},
 // další varianty chodce (náhodně se střídají): dělník v reflexní vestě, žena v šatech, mladík v bundě
 walker2:{n:'Chodec – dělník',h:1.76,rig:{sh:[.17,1.38],hip:[.12,.82],knee:[.16,.46],ankle:[.19,.1],tr:[.14,.16]}},walker2_lod:{n:'Chodec – dělník (zdálky)',h:1.76},
 walker3:{n:'Chodec – žena',h:1.72,rig:{sh:[.17,1.33],hip:[.11,.78],knee:[.16,.45],ankle:[.2,.1],tr:[.12,.13]}},walker3_lod:{n:'Chodec – žena (zdálky)',h:1.72},
 walker4:{n:'Chodec – mladík',h:1.76,rig:{sh:[.17,1.37],hip:[.11,.8],knee:[.16,.46],ankle:[.2,.1],tr:[.13,.16]}},walker4_lod:{n:'Chodec – mladík (zdálky)',h:1.76},
 fat:{n:'Tlustý zombík',h:1.76,rig:{sh:[.22,1.4],hip:[.13,.84],knee:[.17,.46],ankle:[.19,.1],tr:[.2,.24]}},fat_lod:{n:'Tlustý zombík (zdálky)',h:1.76},
 // ruka v prázdné dlani (pěst s rukávem): předloktí po prepGLB míří do +X, pěst v -X, palec +Y, prsty +Z; fist = střed pěsti v souřadnicích paže
 // ruka s pistolí v jednom modelu (nahrazuje pistol + SDF ruku): po prepGLB hlaveň v -X; pos = posun v souřadnicích paže, bore = výška osy hlavně
 handgun:{n:'Ruka s pistolí',len:.2776,axis:'x',vm:{pos:[-.004,-.046,-.017],bore:.08,muzzle:-.156}},
 hand:{n:'Ruka (pěst)',len:.3,axis:'x',vm:{fist:[0,-.005,.012],grip:[-.008,-.03,.02],tool:[-.4,0,-.12]}},
 // nástroje v ruce: násada míří po otočení do +Y, hlava/ostří dopředu (-Z); `bottom` = konec násady (y), délka `len`
 axe:{n:'Sekera',len:.6,tool:{bottom:-.11}},hammer:{n:'Kladivo',len:.5,tool:{bottom:-.09}},machete:{n:'Mačeta',len:.6,tool:{bottom:-.08}},
 // jelen: přední/zadní noha = [kyčel/rameno, koleno/hlezno, kopyto] (x je pro levou stranu se znaménkem +), krk = kořen krku, hlava = střed hlavy
 deer:{n:'Jelen',len:1.9,rig:{fl:[[.095,.89,.2],[.083,.475,.19],[.083,.036,.2]],bl:[[.13,.89,-.59],[.12,.45,-.83],[.13,.036,-.77]],neck:[0,1.01,.36],head:[0,1.31,.71],nose:[0,1.15,.92],body:[[0,.84,-.74],[0,.87,.26],.22],antler:[0,1.72,.6]}},deer_lod:{n:'Jelen (zdálky)',len:1.9},
 feral:{n:'Zuřivý zombík',h:1.76,rig:{sh:[.15,1.4],hip:[.11,.76],knee:[.16,.44],ankle:[.2,.1],tr:[.1,.12]}},feral_lod:{n:'Zuřivý zombík (zdálky)',h:1.76}};
const GLB={};
function prepGLB(root,o){root.updateMatrixWorld(true);let box=new THREE.Box3().setFromObject(root);const sz=box.getSize(new THREE.Vector3());
 const wrap=new THREE.Group();wrap.add(root);if(o.axis==='x'&&sz.z>sz.x){root.rotation.y=Math.PI/2;wrap.updateMatrixWorld(true);box=new THREE.Box3().setFromObject(wrap);box.getSize(sz)}
 const k=o.h?o.h/sz.y:o.len/Math.max(sz.x,sz.z),c=box.getCenter(new THREE.Vector3());root.scale.multiplyScalar(k);root.position.set(-c.x*k,-box.min.y*k,-c.z*k);
 const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 wrap.traverse(m=>{if(!m.isMesh)return;m.castShadow=m.receiveShadow=true;const mt=m.material;if(mt){for(const t of['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(mt[t])mt[t].anisotropy=aniso}});
 wrap.userData.size=new THREE.Vector3(sz.x*k,sz.y*k,sz.z*k);return wrap}
// kopie šablony: sdílí geometrii; `tint` = vlastní kopie materiálu se změněnou barvou (vrací se v userData.mats kvůli dispose)
function glbClone(tpl,tint){const g=tpl.clone(true);g.userData.mats=[];if(tint)g.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.color.copy(tint);g.userData.mats.push(m.material)}});return g}
// Napojení statické .glb sítě na kostru: segs = [[kost, bod A, bod B, poloměr], …] v souřadnicích šablony (po prepGLB).
// Vrchol dostane váhy podle vzdálenosti od povrchu kapslí (exp. pokles, nejbližší 4 kosti). Vrací {geo (se skinIndex/skinWeight), mat}.
function glbSkinGeo(slot,segs,nb){const tpl=GLB[slot];let mesh=null;tpl.updateMatrixWorld(true);tpl.traverse(m=>{if(m.isMesh&&!mesh)mesh=m});
 const g=mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);const P=g.attributes.position,n=P.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4),v=new THREE.Vector3(),ab=new THREE.Vector3(),av=new THREE.Vector3(),best=new Float32Array(nb);
 for(let i=0;i<n;i++){v.fromBufferAttribute(P,i);best.fill(1e9);
  for(const[b,a,c,r]of segs){ab.subVectors(c,a);av.subVectors(v,a);const t=clamp(av.dot(ab)/ab.lengthSq(),0,1);const d=av.addScaledVector(ab,-t).length()-r;if(d<best[b])best[b]=d}
  const ord=[...best.keys()].sort((a,b)=>best[a]-best[b]).slice(0,4),d0=best[ord[0]];let sum=0;const w=ord.map(b=>{const x=Math.exp(-(best[b]-d0)/.018);sum+=x;return x});
  for(let k=0;k<4;k++){si[i*4+k]=ord[k];sw[i*4+k]=w[k]/sum}}
 g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));g.computeBoundingSphere();return{geo:g,mat:mesh.material}}
// nástroj z .glb do ruky: model leží po prepGLB podél X hlavou v -X a ostřím v -Y → otočit (hlava nahoru, ostří dopředu),
// osa násady = střed spodní čtvrtiny modelu, konec násady na `bottom`. Šablona se vytvoří jednou, do ruky jde kopie.
const GLBTOOL={};
function glbTool(slot){const T=GLB[slot];if(GLBTOOL[slot])return GLBTOOL[slot];const c=MSLOTS[slot].tool;
 const inner=new THREE.Group(),outer=new THREE.Group();inner.add(T);inner.rotation.z=-Math.PI/2;outer.add(inner);outer.rotation.y=-Math.PI/2;outer.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(outer),h=box.max.y-box.min.y,lim=box.min.y+h*.25,v=new THREE.Vector3();let sx=0,sz=0,n=0;
 outer.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);if(v.y<lim){sx+=v.x;sz+=v.z;n++}}});
 const w=new THREE.Group();w.add(outer);outer.position.set(-sx/n,c.bottom-box.min.y,-sz/n);return GLBTOOL[slot]=w}
async function loadModels(){if(location.protocol==='file:'||!THREE.GLTFLoader)return;const ld=new THREE.GLTFLoader(),ks=Object.keys(MSLOTS),el=$('#loading');let done=0;
 const tick=()=>{done++;if(el)el.textContent=`Načítám modely… ${done}/${ks.length}`};
 await Promise.race([Promise.all(ks.map(k=>new Promise(res=>ld.load(`assets/models/${k}.glb`,g=>{try{GLB[k]=prepGLB(g.scene,MSLOTS[k])}catch(e){console.warn('model',k,e)}tick();res()},undefined,()=>{tick();res()})))),
  new Promise(r=>setTimeout(r,20000))]);console.log('modely (glb):',Object.keys(GLB).join(', ')||'žádné')}
// Volá se PŘED genTextures(): vlastní textura „zamkne" svůj slot, takže procedurální generátor ji nepřepíše
// a odvozené textury (dveře a kostra z prken, skříňka z podlahy) vzniknou už z vlastního obrázku.
function applyCustomTex(){for(const k in CUSTOM.tex){const c=CUSTOM.tex[k];Object.defineProperty(TEXC,k,{get:()=>c,set(){},enumerable:true,configurable:true})}}
async function decodeCustomSnd(){if(!AC)return;for(const k in CUSTOM.snd){if(CUSTOM.buf[k])continue;try{CUSTOM.buf[k]=await AC.decodeAudioData(await CUSTOM.snd[k].arrayBuffer())}catch(e){}}startLoops()}
function playBuf(k,vol=1,rate=1){const b=CUSTOM.buf[k];if(!b||!AC)return false;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);g.connect(AC.destination);s.start();return true}
const loops={};
function startLoops(){for(const k of['ambDay','ambNight','rainS','music']){if(loops[k]||!CUSTOM.buf[k])continue;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=CUSTOM.buf[k];s.loop=true;g.gain.value=0;s.connect(g);g.connect(AC.destination);s.start();loops[k]=g}}
function updLoops(){if(!AC)return;const n=isNight(),p=state==='play',t=AC.currentTime;
 if(loops.ambDay)loops.ambDay.gain.setTargetAtTime(p&&!n?.5:0,t,1);if(loops.ambNight)loops.ambNight.gain.setTargetAtTime(p&&n?.5:0,t,1);
 if(loops.rainS)loops.rainS.gain.setTargetAtTime(p?weather.rain*.8:0,t,.5);if(loops.music)loops.music.gain.setTargetAtTime(p?.18:.3,t,1)}
function renderAssets(){
 $('#alist').innerHTML='<h3>Textury</h3>'+ASLOTS.map(([k,n,pr])=>`<div class="arow"><div class="ath">${CUSTOM.tex[k]?'<span class="ok">vlastní</span>':''}<img src="${(CUSTOM.tex[k]||TEXC[k]).toDataURL('image/jpeg',.6)}" alt=""></div><div><b>${esc(n)}</b><small>${esc(pr)}</small></div><div class="abtn"><button data-copy="${k}">Kopírovat prompt</button><label class="btn">Nahrát<input type="file" accept="image/*" data-t="${k}" hidden></label>${CUSTOM.tex[k]?`<button data-del="t:${k}">Odebrat</button>`:''}</div></div>`).join('')
 +'<h3>Zvuky</h3>'+SSLOTS.map(([k,n])=>`<div class="arow"><div class="ath snd">${CUSTOM.snd[k]?'♪':'–'}</div><div><b>${esc(n)}</b><small>${CUSTOM.snd[k]?'vlastní soubor nahraný':'výchozí syntetický zvuk'}</small></div><div class="abtn"><label class="btn">Nahrát<input type="file" accept="audio/*" data-s="${k}" hidden></label>${CUSTOM.snd[k]?`<button data-del="s:${k}">Odebrat</button>`:''}</div></div>`).join('')}
$('#alist').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const k=e.target.dataset.t?'t:'+e.target.dataset.t:'s:'+e.target.dataset.s;
 try{await idbPut(k,f);if(k.startsWith('t:')){const bm=await createImageBitmap(f),c=mkCanvas(512);c.getContext('2d').drawImage(bm,0,0,512,512);CUSTOM.tex[k.slice(2)]=c}else{CUSTOM.snd[k.slice(2)]=f;delete CUSTOM.buf[k.slice(2)]}$('#anote').textContent='Uloženo. Klikni na „Použít a restartovat".';renderAssets()}catch(err){$('#anote').textContent='Uložení se nepovedlo – prohlížeč tu nejspíš nedovoluje ukládat soubory.'}});
$('#alist').addEventListener('click',async e=>{const c=e.target.closest('[data-copy]'),d=e.target.closest('[data-del]');
 if(c){const s=ASLOTS.find(a=>a[0]===c.dataset.copy);const txt=s[2]+SUFFIX;try{await navigator.clipboard.writeText(txt);c.textContent='Zkopírováno'}catch(err){$('#anote').textContent=txt}setTimeout(()=>c.textContent='Kopírovat prompt',1500)}
 if(d){try{await idbPut(d.dataset.del,null)}catch(err){}const k=d.dataset.del.slice(2);if(d.dataset.del[0]==='t')delete CUSTOM.tex[k];else delete CUSTOM.snd[k];$('#anote').textContent='Odebráno. Projeví se po restartu.';renderAssets()}});
$('#bAssets').onclick=()=>{$('#menu').hidden=true;$('#assets').hidden=false;renderAssets()};
$('#bAssetsBack').onclick=()=>{$('#assets').hidden=true;$('#menu').hidden=false};
$('#bAssetsApply').onclick=()=>{try{save()}catch(e){}location.reload()};
