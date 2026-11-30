/* ================= zvuk ================= */
let AC=null,noiseBuf=null;
function initAudio(){if(AC){AC.resume&&AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();setTimeout(decodeCustomSnd,50);noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null}}
function sfx(type,vol=1){
 if(!AC||vol<.03)return;if(type==='groan'&&playBuf('groan',vol*.9,.85+Math.random()*.3))return;if(type==='horde'&&playBuf('horde',vol))return;const t=AC.currentTime,g=AC.createGain();g.connect(AC.destination);
 const noise=(dur,f,q=1,tp='lowpass')=>{const s=AC.createBufferSource();s.buffer=noiseBuf;const fl=AC.createBiquadFilter();fl.type=tp;fl.frequency.value=f;fl.Q.value=q;s.connect(fl);fl.connect(g);s.start(t,Math.random()*.5,dur)};
 const osc=(tp,f1,f2,dur)=>{const o=AC.createOscillator();o.type=tp;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);o.connect(g);o.start(t);o.stop(t+dur)};
 const env=(a,dur)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+dur)};
 switch(type){
  case'hit':env(.22,.09);noise(.09,1500);break;case'chop':env(.35,.14);noise(.14,700,3);osc('triangle',220,120,.08);break;
  case'dig':env(.25,.16);noise(.16,500,1);break;case'break':env(.4,.3);noise(.3,900);break;case'thud':env(.35,.18);noise(.18,300,2);osc('sine',90,50,.15);break;
  case'glass':env(.3,.4);noise(.4,5000,4,'highpass');break;case'place':env(.3,.12);osc('sine',180,70,.12);break;
  case'swing':env(.07,.14);noise(.14,2600,1,'bandpass');break;case'flesh':env(.4,.16);noise(.16,600,5);osc('square',130,60,.1);break;
  case'hurt':env(.3,.3);osc('sawtooth',240,90,.3);break;case'eat':env(.25,.22);noise(.22,2200,6);break;case'drink':env(.2,.3);osc('sine',420,820,.3);break;
  case'craft':env(.2,.18);osc('triangle',520,980,.18);break;case'level':env(.25,.6);osc('triangle',440,880,.25);setTimeout(()=>sfx('craft',.8),180);break;
  case'door':env(.25,.3);osc('sawtooth',90,60,.25);noise(.2,600,2);break;case'search':env(.12,.12);noise(.12,1800,2);break;
  case'step':env(.07,.08);noise(.08,450,1);break;case'stepS':env(.08,.07);noise(.07,1400,1);break;case'stepW':env(.1,.09);noise(.09,320,3);osc('sine',110,70,.06);break;
  case'bird':{env(.06,.5);const o=AC.createOscillator();o.type='sine';const f0=2400+Math.random()*1800;o.frequency.setValueAtTime(f0,t);for(let k=1;k<6;k++)o.frequency.linearRampToValueAtTime(f0*(k%2?1.25:.9),t+k*.07);o.connect(g);o.start(t);o.stop(t+.45);break}
  case'cricket':{env(.04,.35);const o=AC.createOscillator(),m=AC.createOscillator(),mg=AC.createGain();o.type='sine';o.frequency.value=4300+Math.random()*400;m.frequency.value=34;mg.gain.value=1;m.connect(mg);mg.connect(g.gain);o.connect(g);o.start(t);m.start(t);o.stop(t+.35);m.stop(t+.35);break}case'bow':env(.3,.25);osc('triangle',160,90,.2);noise(.1,3000,1,'highpass');break;
  case'groan':{env(.22,1.2);const o=AC.createOscillator(),lf=AC.createOscillator(),lg=AC.createGain();o.type='sawtooth';o.frequency.value=65+Math.random()*45;lf.frequency.value=4+Math.random()*5;lg.gain.value=16;lf.connect(lg);lg.connect(o.frequency);const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=480;o.connect(fl);fl.connect(g);o.start(t);lf.start(t);o.stop(t+1.2);lf.stop(t+1.2);break}
  case'thunder':{env(.7,3.5);noise(3.5,140,1);const s2=AC.createBufferSource();s2.buffer=noiseBuf;const f2=AC.createBiquadFilter();f2.type='lowpass';f2.frequency.value=900;s2.connect(f2);f2.connect(g);s2.start(t,0,.4);break}
  case'gun':{env(.7,.34);noise(.34,2600,.7);osc('sine',160,36,.2);const g2=AC.createGain();g2.connect(AC.destination);g2.gain.setValueAtTime(.25*vol,t+.05);g2.gain.exponentialRampToValueAtTime(.001,t+1.1);const s2=AC.createBufferSource();s2.buffer=noiseBuf;const f2=AC.createBiquadFilter();f2.type='lowpass';f2.frequency.value=420;s2.connect(f2);f2.connect(g2);s2.start(t+.05,Math.random()*.4,1.05);break}
  case'click':env(.2,.05);noise(.05,3800,7,'bandpass');break;case'dry':env(.12,.04);noise(.04,5200,9,'bandpass');break;
  case'reload':env(.22,.1);noise(.1,1800,5,'bandpass');setTimeout(()=>sfx('click',vol),380);break;case'bow':env(.18,.22);noise(.22,800,4,'bandpass');break;
  case'ricochet':env(.1,.12);noise(.12,3000,3,'bandpass');break;
  case'horde':{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35*vol,t+1.5);g.gain.exponentialRampToValueAtTime(.001,t+7);for(const f of[55,58.3,82.4]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=300;o.connect(fl);fl.connect(g);o.start(t);o.stop(t+7)}break}
 }
}

/* ================= inventář ================= */
let inv=new Array(36).fill(null),sel=0,hand=null,invDirty=true;
const count=id=>inv.reduce((s,x)=>s+(x&&x.id===id?x.n:0),0);
function addItem(id,n){const st=IT[id].stack;
 for(let i=0;i<36&&n>0;i++){const s=inv[i];if(s&&s.id===id&&s.n<st){const k=Math.min(n,st-s.n);s.n+=k;n-=k}}
 for(let i=0;i<36&&n>0;i++){if(!inv[i]){const k=Math.min(n,st);inv[i]={id,n:k};n-=k}}invDirty=true;return n}
function removeItem(id,n){for(let i=35;i>=0&&n>0;i--){const s=inv[i];if(s&&s.id===id){const k=Math.min(n,s.n);s.n-=k;n-=k;if(!s.n)inv[i]=null}}invDirty=true}
function give(id,n){if(n<=0)return;const left=addItem(id,n);msg(`+${n-left} ${IT[id].n}`,'g');if(left)msg('Batoh je plný','r')}
function nearFire(){for(const k of fires){const x=k%WX+.5,z=((k/WX)|0)%WZ+.5,y=(k/(WX*WZ))|0;if(Math.hypot(x-P.pos.x,y-P.pos.y,z-P.pos.z)<4.5)return true}return false}
function canCraft(r,fire){return(!r.fire||fire)&&r.i.every(([id,n])=>count(id)>=n)}
function craft(ri,times){const r=RECIPES[ri],fire=nearFire();let made=0;for(let k=0;k<times&&canCraft(r,fire);k++){for(const[id,n]of r.i)removeItem(id,n);const left=addItem(r.o,r.n);if(left){msg('Batoh je plný','r');break}made++}
 if(made){sfx('craft');msg(`Vyrobeno: ${IT[r.o].n} ×${r.n*made}`,'g')}renderInv()}
const slotHTML=(s,i,extra='')=>`<div class="slot${extra}" data-i="${i}">${s?`<img src="${ICON[s.id]}" alt="">${s.n>1?`<span>${s.n}</span>`:''}`:''}${i<9?`<em>${i+1}</em>`:''}</div>`;
function renderHotbar(){$('#hotbar').innerHTML=inv.slice(0,9).map((s,i)=>slotHTML(s,i,i===sel?' sel':'')).join('');invDirty=false}
function renderInv(){
 const bag=[];for(let i=9;i<36;i++)bag.push(slotHTML(inv[i],i));bag.push('<div class="sep"></div>');for(let i=0;i<9;i++)bag.push(slotHTML(inv[i],i,i===sel?' sel':''));$('#bag').innerHTML=bag.join('');
 const fire=nearFire();
 $('#recipes').innerHTML=RECIPES.map((r,i)=>{const ok=canCraft(r,fire);return`<div class="rec${ok?' ok':''}"><img src="${ICON[r.o]}" alt=""><div><b>${esc(IT[r.o].n)}${r.n>1?' ×'+r.n:''}${r.fire?` <u class="${fire?'':'no'}">u táboráku</u>`:''}</b><small>${r.i.map(([id,n])=>{const h=count(id);return h>=n?`${n}× ${esc(IT[id].n)} (${h})`:`<i>${n}× ${esc(IT[id].n)} (${h})</i>`}).join(' · ')}</small></div><button data-r="${i}" ${ok?'':'disabled'}>Vyrobit</button></div>`}).join('');
 renderHand();renderHotbar();renderPerks()}
function renderHand(){const h=$('#hand');if(!hand){h.hidden=true;return}h.hidden=false;h.innerHTML=`<img src="${ICON[hand.id]}" alt="">${hand.n>1?`<span>${hand.n}</span>`:''}`}
$('#bag').addEventListener('click',e=>{
 const el=e.target.closest('.slot');if(!el)return;const i=+el.dataset.i,s=inv[i];
 if(e.shiftKey&&s&&!hand){const range=i<9?[9,36]:[0,9];inv[i]=null;let n=s.n;const st=IT[s.id].stack;
  for(let j=range[0];j<range[1]&&n>0;j++){const t=inv[j];if(t&&t.id===s.id&&t.n<st){const k=Math.min(n,st-t.n);t.n+=k;n-=k}}
  for(let j=range[0];j<range[1]&&n>0;j++)if(!inv[j]){inv[j]={id:s.id,n};n=0}if(n>0)inv[i]={id:s.id,n};renderInv();return}
 if(!hand){if(s){hand=s;inv[i]=null}}else if(!s){inv[i]=hand;hand=null}
 else if(s.id===hand.id&&s.n<IT[s.id].stack){const k=Math.min(hand.n,IT[s.id].stack-s.n);s.n+=k;hand.n-=k;if(!hand.n)hand=null}else{inv[i]=hand;hand=s}
 heldId=-1;renderInv()});
$('#bag').addEventListener('mouseover',e=>{const el=e.target.closest('.slot');const s=el&&inv[+el.dataset.i];$('#tip').innerHTML=s?`<b>${esc(IT[s.id].n)}</b>${IT[s.id].d?' – '+esc(IT[s.id].d):''}`:'Klikni na předmět a pak na jiné pole. Shift + klik přesune mezi batohem a opaskem.'});
$('#recipes').addEventListener('click',e=>{const b=e.target.closest('button[data-r]');if(b)craft(+b.dataset.r,e.shiftKey?5:1)});
addEventListener('mousemove',e=>{if(hand){const h=$('#hand');h.style.left=e.clientX-21+'px';h.style.top=e.clientY-21+'px'}});

/* ================= míření a interakce ================= */
const rayO=new THREE.Vector3(),rayD=new THREE.Vector3();
function eye(){rayO.set(P.pos.x,P.pos.y+1.62,P.pos.z);camera.getWorldDirection(rayD);return rayO}
function rayBox(o,d,mn,mx){let t0=0,t1=1e9;for(const a of['x','y','z']){if(Math.abs(d[a])<1e-9){if(o[a]<mn[a]||o[a]>mx[a])return-1}else{let u=(mn[a]-o[a])/d[a],v=(mx[a]-o[a])/d[a];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return-1}}return t0}
function raySphere(o,d,c,r){const ox=o.x-c.x,oy=o.y-c.y,oz=o.z-c.z,b=ox*d.x+oy*d.y+oz*d.z,cc=ox*ox+oy*oy+oz*oz-r*r,h=b*b-cc;if(h<0)return-1;const t=-b-Math.sqrt(h);return t>=0?t:-1}
function pick(maxD,zombiesToo=true,spread=0){
 const o=eye(),d=rayD;if(spread){d.x+=(Math.random()-.5)*2*spread;d.y+=(Math.random()-.5)*2*spread;d.z+=(Math.random()-.5)*2*spread;d.normalize()}let best=null,bt=maxD;
 if(zombiesToo)for(const z of zombies){if(z.dead)continue;const t=rayBox(o,d,{x:z.pos.x-.34,y:z.pos.y,z:z.pos.z-.34},{x:z.pos.x+.34,y:z.pos.y+z.h,z:z.pos.z+.34});if(t>=0&&t<bt){bt=t;const hy=o.y+d.y*t;best={k:'zombie',z,t,part:hy>z.pos.y+z.h-.33?'head':'body'}}}
 const cx0=Math.floor((o.x-6)/4),cx1=Math.floor((o.x+6)/4),cz0=Math.floor((o.z-6)/4),cz1=Math.floor((o.z+6)/4),seen=new Set();
 for(let cx=cx0;cx<=cx1;cx++)for(let cz=cz0;cz<=cz1;cz++){const a=ogrid.get(okey(cx,cz));if(!a)continue;for(const ob of a){if(!ob.alive||seen.has(ob))continue;seen.add(ob);let t=-1;
  if(ob.t==='pine'||ob.t==='oak'){const r=ob.r*1.3;t=rayBox(o,d,{x:ob.x-r,y:ob.y,z:ob.z-r},{x:ob.x+r,y:ob.y+3.2,z:ob.z+r})}
  else if(ob.t==='bush')t=raySphere(o,d,{x:ob.x,y:ob.y+.5*ob.s,z:ob.z},.6*ob.s);
  else if(ob.t==='rock'||ob.t==='iron')t=raySphere(o,d,{x:ob.x,y:ob.y,z:ob.z},ob.r*.95);
  else if(ob.t==='car')t=rayBox(o,d,{x:ob.x-ob.hx,y:ob.y,z:ob.z-ob.hz},{x:ob.x+ob.hx,y:ob.y+1.5,z:ob.z+ob.hz});
  if(t>=0&&t<bt){bt=t;best={k:'obj',o:ob,t}}}}
 if(zombiesToo)for(const an of animals){if(an.dead)continue;const r=an.kind==='deer'?.6:.22;const t=rayBox(o,d,{x:an.pos.x-r,y:an.pos.y,z:an.pos.z-r},{x:an.pos.x+r,y:an.pos.y+an.h+.25,z:an.pos.z+r});if(t>=0&&t<bt){bt=t;best={k:'animal',a:an,t}}}
 let px=o.x,py=o.y,pz=o.z;
 for(let t=0;t<bt;t+=.04){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;const cx=Math.floor(x),cy=Math.floor(y),cz=Math.floor(z),b=B(cx,cy,cz);
  if(b){let nx=0,ny=0,nz=0;if(px<cx)nx=-1;else if(px>=cx+1)nx=1;else if(py<cy)ny=-1;else if(py>=cy+1)ny=1;else if(pz<cz)nz=-1;else nz=1;return{k:'blk',x:cx,y:cy,z:cz,b,nx,ny,nz,t,p:new THREE.Vector3(x,y,z)}}
  if(densAt(x,y,z)>0)return{k:'ter',t,p:new THREE.Vector3(x,y,z),prev:new THREE.Vector3(px,py,pz)};
  const ti=tuftCell.get(cz*WX+cx);if(ti!==undefined){const tf=tufts[ti];if(tf.alive&&y<tf.y+.55*tf.s&&y>tf.y-.1&&Math.hypot(x-tf.x,z-tf.z)<.35*tf.s)return{k:'tuft',i:ti,t,p:new THREE.Vector3(x,y,z)}}
  px=x;py=y;pz=z}
 return best;
}
function terrainPoint(h){const p=h.p,x0=Math.floor(p.x),y0=Math.floor(p.y),z0=Math.floor(p.z);let best=null,bd=9;
 for(let i=0;i<8;i++){const x=x0+(i&1),y=y0+((i>>1)&1),z=z0+((i>>2)&1);if(D(x,y,z)<=0)continue;const d=Math.hypot(x-p.x,y-p.y,z-p.z);if(d<bd){bd=d;best=[x,y,z]}}return best}
const TMAT={[M_GRASS]:{n:'Tráva',hard:1,tool:'shovel',drop:[[103,1]]},[M_DIRT]:{n:'Hlína',hard:1,tool:'shovel',drop:[[103,1]]},[M_SAND]:{n:'Písek',hard:.8,tool:'shovel',drop:[[103,1]]},[M_ROCK]:{n:'Skála',hard:4.5,tool:'pick',drop:[[101,2]]},[M_ROAD]:{n:'Asfalt',hard:3.5,tool:'pick',drop:[[101,1]]}};
const OBJD={pine:{n:'Smrk',hard:6,tool:'axe'},oak:{n:'Listnatý strom',hard:5,tool:'axe'},bush:{n:'Keř s bobulemi',hard:.35},rock:{n:'Balvan',hard:5,tool:'pick'},iron:{n:'Železná ruda',hard:7,tool:'pick'},car:{n:'Vrak auta',hard:8,tool:'pick'}};
function targetInfo(h){if(!h)return null;if(h.k==='animal')return{n:h.a.kind==='deer'?'Jelen':'Králík'};if(h.k==='zombie')return{n:h.z.kind==='fat'?'Tlustý zombík':h.z.kind==='feral'?'Zuřivý zombík':'Zombík'};
 if(h.k==='blk'){const k=bi(h.x,h.y,h.z),dk=h.b===DOORT?bi(h.x,h.y-1,h.z):k,dm=blockDmg.get(dk)||0,bd=BLK[h.b];return{n:buildLabel(h,bd.n+(dm?` ${Math.max(1,Math.round(100-dm/bd.hp*100))} %`:'')+(bd.search?(looted.has(k)?' · prohledáno':' · E prohledat'):'')+(h.b===DOOR||h.b===DOORT?(doorOpenAt(h.x,h.y,h.z)?' · E zavřít':' · E otevřít'):'')),hard:bd.hard,tool:bd.tool,key:'b'+k}}
 if(h.k==='obj')return{...OBJD[h.o.t],key:'o'+h.o.id};if(h.k==='tuft')return{n:'Tráva',hard:.15,key:'t'+h.i};
 if(h.k==='ter'){const tp=terrainPoint(h);if(!tp)return null;if(tp[1]<=1)return{n:'Podloží',hard:1e9,key:'x'};const m=gmat[gi(...tp)]||M_DIRT;return{...TMAT[m],key:'g'+gi(...tp),tp}}return null}
const held=()=>inv[sel]?IT[inv[sel].id]:null;
let aiming=false,fovOverride=0;
function tryAttack(click){
 const it=held();if(it&&(it.bow||it.gun))return false;if(P.atkCd>0)return false;
 const h=pick(2.8);if(h&&h.k==='animal'){const a=h.a,kx=a.pos.x-P.pos.x,kz=a.pos.z-P.pos.z,kd=Math.hypot(kx,kz)||1;P.atkCd=.55;swingT=1;hitAnimal(a,((it&&it.dmg)||3)*(1+.1*perks.sila),{x:kx/kd,z:kz/kd});return true}
 if(h&&h.k==='zombie'){const dmg=((it&&it.dmg)||3)*(1+.1*perks.sila),tired=P.st<8;P.atkCd=tired?1:it&&it.dmg>=15?.45:.55;P.st=Math.max(0,P.st-8);swingT=1;
  const z=h.z,kx=z.pos.x-P.pos.x,kz=z.pos.z-P.pos.z,kd=Math.hypot(kx,kz)||1;hitZombie(z,dmg*(tired?.6:1),h.part,{x:kx/kd,z:kz/kd});return true}
 if(click&&(!h||h.t>2.6)){swingT=1;sfx('swing')}return false}
/* ================= pistole ================= */
let gunMag=12,gunCd=0,reloadT=0,recoil=0,muzzleT=0;
function gunFire(){const it=held();if(!it||!it.gun||state!=='play'||invOpen||reloadT>0||gunCd>0)return;const G=it.gun;
 if(gunMag<=0){sfx('dry');gunCd=.3;if(count(123)>0)startReload();else msg('Došly náboje','r');return}
 gunMag--;gunCd=G.cd;recoil=1;muzzleT=.055;shake=Math.max(shake,.06);sfx('gun');makeNoise2(48);
 const mv=Math.hypot(P.vel.x,P.vel.z),sp=(aiming?.0035:G.spread)*(P.onGround?1:2.2)+(mv>3?.012:0);
 const h=pick(G.range,true,sp);P.pitch=clamp(P.pitch+.012+(aiming?0:.008),-1.55,1.55);P.yaw+=(Math.random()-.5)*.006;
 if(!h)return;const fall=h.t>25?Math.max(.45,1-(h.t-25)/70):1,dmg=G.dmg*fall,dl=Math.hypot(rayD.x,rayD.z)||1,dir={x:rayD.x/dl,z:rayD.z/dl};
 if(h.k==='zombie'){hitZombie(h.z,dmg,h.part,dir,1.3);return}
 if(h.k==='animal'){hitAnimal(h.a,dmg,dir);return}
 const p=h.p||new THREE.Vector3().copy(rayO).addScaledVector(rayD,h.t);
 if(h.k==='blk'){if(h.b===GLASS)damageBlock(h.x,h.y,h.z,2);else{burstAt(p.x,p.y,p.z,[150,140,125],5);sfx('ricochet',vol3(p.x,p.y,p.z))}return}
 burstAt(p.x,p.y,p.z,h.k==='ter'?[110,90,64]:[120,110,96],5)}
function startReload(){const it=held();if(!it||!it.gun||reloadT>0||gunMag>=it.gun.mag)return;if(count(123)<=0){msg('Nemáš náboje','r');return}reloadT=it.gun.reload;sfx('reload')}
function updGun(dt){gunCd-=dt;recoil=Math.max(0,recoil-dt*9);muzzleT-=dt;const it=held();
 if(reloadT>0){if(!it||!it.gun){reloadT=0;return}reloadT-=dt;if(reloadT<=0){reloadT=0;const n=Math.min(it.gun.mag-gunMag,count(123));removeItem(123,n);gunMag+=n;sfx('click')}}}
const mine={key:'',t:0,snd:0};
function updMining(dt){
 const ring=$('#ring circle');const it=held();
 if(it&&it.bow){ring.style.strokeDashoffset=100.5*(1-bowDraw);return}
 if(it&&it.gun){ring.style.strokeDashoffset=reloadT>0?100.5*(reloadT/it.gun.reload):100.5;mine.t=0;return}
 if(!mouseL||invOpen){ring.style.strokeDashoffset=100.5;mine.t=0;return}
 if(tryAttack(false)){mine.t=0;return}
 if(it&&it.hammer){if(P.atkCd<=0){P.atkCd=.5;swingT=1;if(!buildHit()&&!repairBuild())repairBlock()}ring.style.strokeDashoffset=buildRing();return}
 const h=pick(3.2,false),ti=targetInfo(h);if(!ti){mine.t=0;ring.style.strokeDashoffset=100.5;return}
 if(ti.key!==mine.key){mine.key=ti.key;mine.t=0}
 let mult=1;if(it&&it.tool&&ti.tool&&it.tool[ti.tool])mult=it.tool[ti.tool];else if(ti.tool==='pick'&&!(it&&it.tool))mult=.55;
 const need=ti.hard/(mult*(1+.12*perks.tezar));mine.t+=dt;if(Math.random()<dt*2)makeNoise2(h.k==='obj'?30:20);swingT=Math.max(swingT,.55);mine.snd-=dt;
 if(mine.snd<=0){mine.snd=.32;sfx(h.k==='ter'?'dig':(h.k==='obj'&&(h.o.t==='pine'||h.o.t==='oak'))?'chop':'hit',.8);const p=h.p||new THREE.Vector3().copy(rayO).addScaledVector(rayD,h.t);burstAt(p.x,p.y,p.z,h.k==='ter'?[100,80,60]:[140,120,90],3)}
 ring.style.strokeDashoffset=100.5*(1-clamp(mine.t/need,0,1));
 if(mine.t>=need){finishMine(h,ti);mine.t=0;mine.key=''}
}
function finishMine(h,ti){
 const r=Math.random;
 if(h.k==='blk'){const b=h.b;if(b===CAMP)campRefund();setBlock(h.x,h.y,h.z,0);burstAt(h.x+.5,h.y+.5,h.z+.5,[130,110,90],12);sfx(b===GLASS?'glass':'break');
  const key=bi(h.x,h.y,h.z);if(BLK[b].loot&&!looted.has(key))lootRoll(BLK[b].loot);looted.delete(key);
  if(b===DOORT||b===DOOR)give(14,1);else if(b<=5||b===13||b===16||b===17)give(b,1);else for(const[id,n]of BLK[b].drop)give(id,n);addXP(2);return}
 if(h.k==='obj'){const o=h.o;hideObj(o);addXP(o.t==='bush'?2:6);sfx(o.t==='pine'||o.t==='oak'?'break':'thud');
  if(o.t==='pine')give(100,6+(r()*5|0));else if(o.t==='oak')give(100,5+(r()*4|0));else if(o.t==='bush'){give(105,2+(r()*3|0));give(102,1+(r()*2|0))}
  else if(o.t==='rock')give(101,6+(r()*5|0));else if(o.t==='iron'){give(104,3+(r()*3|0));give(101,2)}else if(o.t==='car'){give(104,4+(r()*4|0));if(r()<.4)give(113,1)}
  burstAt(o.x,o.y+1,o.z,[110,90,70],18);return}
 if(h.k==='tuft'){hideTuft(h.i);if(r()<.75)give(102,1);sfx('dig',.5);return}
 if(h.k==='ter'&&ti.tp){const m=digTerrain(...ti.tp);if(m){sfx('dig');burstAt(ti.tp[0],ti.tp[1],ti.tp[2],[100,80,60],10);for(const[id,n]of TMAT[m].drop)give(id,n)}}
}
function useItem(){
 const s=inv[sel];if(!s)return;const it=IT[s.id];
 if(it.food||it.water||it.hp){
  if(it.hp>0&&!it.food&&!it.water&&P.hp>=100){msg('Zdraví máš plné');return}
  const pk=1+.12*perks.lekar;P.food=clamp(P.food+(it.food||0)*pk,0,100);P.water=clamp(P.water+(it.water||0)*pk,0,100);P.hp=clamp(P.hp+(it.hp>0?it.hp*pk:it.hp||0),0,100);
  if(s.id===111&&Math.random()<.5){P.sick=25;msg('Z kalné vody je ti zle.','r')}else if(it.hp<0)msg('Fuj. Bolí tě břicho.','r');
  sfx(it.water&&!it.food?'drink':'eat');if(s.id===111||s.id===112)addItem(110,1);s.n--;if(!s.n)inv[sel]=null;invDirty=true;swingT=.5;heldId=-1;if(P.hp<=0)die();return}
 if(it.terrain){const h=pick(5,false);if(!h||h.k!=='ter')return;const q=h.prev,gx=Math.round(q.x),gy=Math.round(q.y),gz=Math.round(q.z);if(gx<1||gz<1||gx>=WX||gz>=WZ||gy<2||gy>=WH-2)return;
  if(Math.hypot(gx-P.pos.x,gz-P.pos.z)<.9&&gy>P.pos.y-.4&&gy<P.pos.y+1.9)return;const i=gi(gx,gy,gz);if(dens[i]>0)return;dens[i]=1;gmat[i]=M_DIRT;densMods.set(i,[1,M_DIRT]);markTerrain(gx,gz);sfx('dig');s.n--;if(!s.n)inv[sel]=null;invDirty=true;swingT=.5;return}
 if(it.place){const h=pick(5,false);if(!h)return;let x,y,z;
  if(h.k==='blk'){x=h.x+h.nx;y=h.y+h.ny;z=h.z+h.nz}else{const q=h.k==='ter'?h.prev:new THREE.Vector3().copy(rayO).addScaledVector(rayD,Math.max(0,h.t-.05));x=Math.floor(q.x);y=Math.floor(q.y);z=Math.floor(q.z)}
  if(y<1||y>=WH-1||B(x,y,z))return;if(densAt(x+.5,y+.5,z+.5)>.35)return;if(objSolid(x+.5,y+.5,z+.5))return;
  const bd=BLK[it.place];
  if(it.place===CAMP&&camp){msg('Tábor už máš – nejdřív ho rozeber sekerou.','r');return}
  if(it.place===DOOR){if(B(x,y+1,z)||densAt(x+.5,y+1.5,z+.5)>.2)return;if(overlapsCell(P,x,y,z)||overlapsCell(P,x,y+1,z))return;setBlock(x,y,z,DOOR,{rot:Math.abs(Math.sin(P.yaw))>Math.abs(Math.cos(P.yaw))?Math.PI/2:0,open:false});setBlock(x,y+1,z,DOORT);sfx('place');s.n--;if(!s.n)inv[sel]=null;invDirty=true;swingT=.6;return}
  if(bd.solid){if(overlapsCell(P,x,y,z))return;for(const zz of zombies)if(!zz.dead&&overlapsCell(zz,x,y,z))return}
  else if(!(B(x,y-1,z)&&BLK[B(x,y-1,z)].solid)&&densAt(x+.5,y-.05,z+.5)<=0)return;
  setBlock(x,y,z,it.place);sfx('place');if(it.place===CAMP)campPlaced(x,y,z);if(it.place===BEDROLL){bed={x:x+.5,y:cellFloor(x,y,z)+.05,z:z+.5,k:bi(x,y,z)};msg('Místo oživení nastaveno.','g')}s.n--;if(!s.n)inv[sel]=null;invDirty=true;swingT=.6}
}
function useF(){
 const h=pick(4,false);const lookWater=(()=>{const o=eye();for(let t=0;t<4;t+=.1){const y=o.y+rayD.y*t;if(y<SEA&&densAt(o.x+rayD.x*t,y,o.z+rayD.z*t)<=0)return true;if(solidAt(o.x+rayD.x*t,y,o.z+rayD.z*t))return false}return false})();
 if(lookWater||P.inWater){if(count(110)>0){removeItem(110,1);give(111,1);sfx('drink',.6)}else{P.water=clamp(P.water+12,0,100);sfx('drink');if(Math.random()<.3){P.sick=20;msg('Kalná voda ti nesedla.','r')}else msg('Napil ses kalné vody (+12)')}return}
 msg('Podívej se na vodu – F nabírá nebo pije')}

/* ================= kladivo, prohledávání, dveře ================= */
let flashOn=false;const upg={key:'',t:0,warn:0},search={key:'',t:0,type:null};
function lootRoll(type){const L=LOOT[type],tot=L.reduce((s,x)=>s+x[2],0),r=Math.random;let n=(type==='crate'?2:1)+(r()<.5?1:0)+(r()<.12*perks.lupic?1:0);
 for(let k=0;k<n;k++){let q=r()*tot;for(const[id,c,w]of L){q-=w;if(q<=0){give(id,c);break}}}addXP(8)}
function repairBlock(){const h=pick(3.2,false);if(!h||h.k!=='blk'){sfx('swing');return}let{x,y,z,b}=h;if(b===DOORT){y--;b=DOOR}const k=bi(x,y,z),dm=blockDmg.get(k);
 if(!dm){sfx('hit',.6);return}const mat=REPMAT[b];if(!mat){msg('Tenhle blok opravit nejde.');return}if(count(mat)<1){msg(`Na opravu potřebuješ: ${IT[mat].n}`,'r');return}
 removeItem(mat,1);blockDmg.delete(k);crackDirty=true;sfx('hit');burstAt(x+.5,y+.5,z+.5,[160,140,110],5);addXP(2);msg('Opraveno','g')}
function updUpgrade(dt){const ring=$('#ring circle');const h=pick(3.2,false);if(!h||h.k!=='blk'){upg.key='';ring.style.strokeDashoffset=100.5;return}
 const u=UPG[h.b];if(!u){upg.warn-=dt;if(upg.warn<=0){upg.warn=2;msg('Tenhle blok už vylepšit nejde.')}return}
 const k=bi(h.x,h.y,h.z);if(upg.key!==k){upg.key=k;upg.t=0}
 if(!u[1].every(([id,n])=>count(id)>=n)){upg.warn-=dt;if(upg.warn<=0){upg.warn=2.5;msg(`Na ${BLK[u[0]].n.toLowerCase()} potřebuješ: ${u[1].map(([id,n])=>n+'× '+IT[id].n).join(', ')}`,'r')}ring.style.strokeDashoffset=100.5;return}
 upg.t+=dt*(1+.12*perks.tezar)*(.6+.4*hTier());swingT=Math.max(swingT,.7);if(Math.random()<dt*4)sfx('hit',.6);const need=1.1;ring.style.strokeDashoffset=100.5*(1-clamp(upg.t/need,0,1));
 if(upg.t>=need){for(const[id,n]of u[1])removeItem(id,n);setBlock(h.x,h.y,h.z,u[0]);sfx('place');burstAt(h.x+.5,h.y+.5,h.z+.5,[150,140,130],8);addXP(4);upg.t=0;upg.key=''}}
function interact(){const h=pick(3.2,false);if(!h||h.k!=='blk')return false;let{x,y,z,b}=h;
 if(b===CAMP){openCamp();return true}
 if(b===DOOR||b===DOORT){if(b===DOORT)y--;const k=bi(x,y,z),d=doors.get(k);if(!d)return false;
  if(d.open){if(overlapsCell(P,x,y,z)||overlapsCell(P,x,y+1,z))return true;for(const zz of zombies)if(!zz.dead&&(overlapsCell(zz,x,y,z)||overlapsCell(zz,x,y+1,z)))return true}
  d.open=!d.open;sfx('door');return true}
 if(BLK[b].search||b===CRATE){const k=bi(x,y,z);if(looted.has(k)){msg('Už prohledáno – nic tu není.');return true}search.key=k;search.t=0;search.type=BLK[b].loot;sfx('search');return true}
 return false}
function updSearch(dt){if(!search.key)return;const ring=$('#ring circle');const h=pick(3.2,false);if(!h||h.k!=='blk'||bi(h.x,h.y,h.z)!==search.key||invOpen){search.key='';ring.style.strokeDashoffset=100.5;return}
 search.t+=dt;ring.style.strokeDashoffset=100.5*(1-clamp(search.t/1.4,0,1));if(Math.random()<dt*3)sfx('search',.5);
 if(search.t>=1.4){looted.add(search.key);lootRoll(search.type);search.key='';ring.style.strokeDashoffset=100.5}}

/* ================= čas a obloha ================= */
let time=.3,day=1,dayLen=600,testMode=false,state='load';
const C={nTop:lin(0x02040a),nHor:lin(0x0a1120),dTop:lin(0x2f64a8),dHor:lin(0xb4c8d6),bTop:lin(0x1a0202),bHor:lin(0x521008),set:lin(0xe0885a),sunW:lin(0xfff2dc),sunO:lin(0xff9a50)};
const tmpC=new THREE.Color(),tmpV=new THREE.Vector3();
function updSky(){
 const a=(time-.25)*Math.PI*2,el=Math.sin(a),dayF=smooth(-.1,.28,el),bm=state!=='menu'&&state!=='load'&&bloodNow();
 const sd=tmpV.set(Math.cos(a),Math.sin(a),.32).normalize();
 skyU.top.value.copy(bm?C.bTop:C.nTop).lerp(C.dTop,dayF);skyU.hor.value.copy(bm?C.bHor:C.nHor).lerp(C.dHor,dayF).lerp(C.set,Math.max(0,1-Math.abs(el)*3)*.55*(bm?.2:1));
 skyU.sunDir.value.copy(sd);skyU.sunCol.value.copy(C.sunO).lerp(C.sunW,smooth(0,.35,el)).multiplyScalar(smooth(-.08,.05,el));skyU.night.value=1-dayF;
 scene.fog.color.copy(skyU.hor.value);if(clouds){clouds.position.set(camera.position.x,150,camera.position.z);clouds.material.map.offset.set(camera.position.x/1400*3+time*6,camera.position.z/1400*3+time*2);clouds.material.color.copy(skyU.hor.value).lerp(tmpC.set(0xffffff),.35*dayF).multiplyScalar(.6+.6*dayF);clouds.material.opacity=Math.min(.95,(bm?.5:.3+.65*weather.cloud));clouds.material.color.multiplyScalar(1-.45*weather.rain)}scene.fog.density=(bm?.03:lerp(.026,.0095,dayF))+weather.fog*.034+weather.rain*.011;
 {const ov=Math.max(weather.cloud-.3,0)*.7+weather.rain*.3,gr=tmpC.copy(skyU.hor.value).lerp(new THREE.Color(.3,.32,.35).multiplyScalar(.2+.8*dayF),.6);skyU.top.value.lerp(gr,ov);skyU.hor.value.lerp(gr,ov*.8);skyU.sunCol.value.multiplyScalar(1-ov*.85);scene.fog.color.copy(skyU.hor.value)}
 sky.position.copy(camera.position);
 const md=tmpP.copy(sd).negate();moon.position.copy(camera.position).addScaledVector(md,500);moon.lookAt(camera.position);moon.visible=el<.1;moon.material.color.set(bm?0xff3020:0xe8eef6);moon.scale.setScalar(bm?1.7:1);
 const c=state==='play'||state==='pause'||state==='dead'?P.pos:camera.position;
 const ld=el>-.04?sd:md;const sx=Math.round(c.x),sz=Math.round(c.z);sun.position.set(sx+ld.x*90,c.y+ld.y*90,sz+ld.z*90);sun.target.position.set(sx,c.y,sz);
 if(el>-.04){sun.color.copy(C.sunO).lerp(C.sunW,smooth(0,.3,el));sun.intensity=1.9*dayF}else{sun.color.set(bm?0xff4030:0x8ea8e0);sun.intensity=bm?.45:.3}
 sun.intensity*=1-.55*weather.rain-.3*Math.max(0,weather.cloud-.3)-.4*weather.fog;
 hemi.intensity=(bm?.5:.35)+.45*dayF+weather.flash*2.2;hemi.color.copy(skyU.hor.value).lerp(tmpC.set(0xffffff),.4);postU.uFlash.value=weather.flash*.35;
}

/* ================= HUD ================= */
function msg(t,c=''){const d=document.createElement('div');d.textContent=t;if(c)d.className=c;const L=$('#log');L.appendChild(d);while(L.children.length>5)L.firstChild.remove();setTimeout(()=>{d.style.opacity=0;setTimeout(()=>d.remove(),700)},4200)}
let hudT=0,nameT=0;
function setBar(id,v){const el=$(id);el.querySelector('b').style.width=clamp(v,0,100)+'%';el.querySelector('em').textContent=Math.ceil(clamp(v,0,100));el.classList.toggle('low',v<20)}
{const strip=$('#compass .strip');let h='';for(let rep=0;rep<3;rep++)for(let d=0;d<360;d+=15){const lab={0:'S',90:'V',180:'J',270:'Z'}[d];h+=`<span class="${lab?'c':d%45===0?'m':''}" style="left:${(rep*360+d)*4}px">${lab||(d%45===0?d:'|')}</span>`}strip.innerHTML=h}
function updHUD(dt){
 hudT-=dt;nameT-=dt;$('#itemName').style.opacity=nameT>0?1:0;if(invDirty)renderHotbar();
 const hd=((-P.yaw*180/Math.PI)%360+360)%360;$('#compass .strip').style.transform=`translateX(${-(360+hd)*4}px)`;
 {const it=held(),am=$('#ammo');if(it&&it.gun){am.hidden=false;const b=am.querySelector('b');b.textContent=reloadT>0?'…':gunMag;b.classList.toggle('lo',gunMag<=3);am.querySelector('span').textContent='/ '+count(123)}else am.hidden=true}
 if(hudT>0)return;hudT=.12;
 setBar('#sHp',P.hp);setBar('#sSt',P.st);setBar('#sFood',P.food);setBar('#sWater',P.water);$('#xpb').style.width=(xp/xpNeed(lvl)*100)+'%';$('#xpl').textContent=`Úroveň ${lvl}`+(pts?` · ${pts} ${pts===1?'bod':'body'} k rozdělení`:'');
 const h=time*24,hh=Math.floor(h),mm=Math.floor((h-hh)*60);$('#dayN').textContent='Den '+day;$('#timeN').textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
 const w=$('#warn'),per=testMode?1:7,rem=(per-day%per)%per;
 $('#weatherN').textContent=WNAME[weather.type];$('#runN').textContent=`Přežito: ${run.nights} ${nocí(run.nights)} · ${fmt(runScore())} b.`+(run.ranked?'':' · trénink');
 if(bloodNow()){w.textContent='Krvavý měsíc! Přežij do 4:00';w.className='w now'}else if(rem===0&&h<22){w.textContent='Dnes ve 22:00 krvavý měsíc';w.className='w now'}else{w.textContent=rem===1?'Krvavý měsíc zítra v noci':`Krvavý měsíc za ${rem} ${rem<5?'dny':'dní'}`;w.className='w'}
 $('#hint').hidden=!(state==='play'&&!invOpen&&lockOK&&document.pointerLockElement!==canvas);
 const ti=invOpen?null:targetInfo(pick(3.2));if(search.key)$('#target').textContent='Prohledávám…';else $('#target').textContent=ti?ti.n:'';
 $('#sick').hidden=!(P.sick>0);
}
function showName(){const s=inv[sel];$('#itemName').textContent=s?IT[s.id].n:'';nameT=1.6}

/* ================= ovládání ================= */
const keys={};let mouseL=false,mouseR=false,lockOK=true,lockEver=false,invOpen=false,placeT=0;
function lock(){if(!lockOK)return;try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>lockFail())}catch(e){lockFail()}}
function lockFail(){if(!lockOK||lockEver)return;lockOK=false;msg('Zámek myši tu není dostupný – rozhlížej se pohybem myši nebo šipkami. Nejlépe se hraje ve vlastní kartě.','r')}
document.addEventListener('pointerlockerror',lockFail);
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===canvas)lockEver=true;if(document.pointerLockElement!==canvas&&state==='play'&&!invOpen&&lockOK)pause()});
canvas.addEventListener('click',()=>{if(state==='play'&&!invOpen&&document.pointerLockElement!==canvas)lock()});
addEventListener('mousemove',e=>{if(state!=='play'||invOpen)return;if(wheelOpen){wheelMove(e.movementX,e.movementY);return}if(document.pointerLockElement===canvas||!lockOK){const s=aiming?.0013:.0023;P.yaw-=e.movementX*s;P.pitch=clamp(P.pitch-e.movementY*s,-1.55,1.55)}});
canvas.addEventListener('mousedown',e=>{if(state!=='play'||invOpen)return;if(lockOK&&document.pointerLockElement!==canvas)return;initAudio();
 if(wheelOpen){wheelClose(true);return}
 if(e.button===0){mouseL=true;const ig=held();if(ig&&ig.gun)gunFire();else tryAttack(true)}if(e.button===2){mouseR=true;const it=held();if(it&&(it.bow||it.gun))aiming=true;else if(it&&it.hammer){if(!buildRMB()){upg.t=0;upg.key=''}}else{useItem();placeT=.3}}});
addEventListener('mouseup',e=>{if(e.button===0){mouseL=false;mine.t=0;const it=held();if(it&&it.bow&&bowDraw>.25&&count(118)>0&&state==='play'){removeItem(118,1);shootArrow(bowDraw);sfx('bow');swingT=0}bowDraw=0}if(e.button===2){mouseR=false;aiming=false}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(state!=='play'||invOpen||wheelOpen)return;sel=(sel+(e.deltaY>0?1:8))%9;invDirty=true;showName()},{passive:true});
addEventListener('keydown',e=>{
 keys[e.code]=true;
 if(state==='play'){
  if(campOpen){if(e.code==='Tab'||e.code==='KeyE'||e.code==='Escape'){e.preventDefault();closeCamp()}return}
  if(wheelOpen&&e.code==='Escape'){wheelClose(false);return}
  if(e.code==='KeyQ'&&!invOpen&&!e.repeat&&!mapOpen){wheelOpenF();return}
  if(e.code==='Tab'){e.preventDefault();if(mapOpen)toggleMap();toggleInv()}
  else if(e.code==='KeyE'){e.preventDefault();if(invOpen||mapOpen||!interact()){if(mapOpen)toggleMap();toggleInv()}}
  else if(e.code==='KeyM'&&!invOpen){toggleMap()}
  else if(e.code==='KeyL'&&!invOpen){flashOn=!flashOn;sfx('search',.6)}
  else if(e.code==='KeyR'&&!invOpen){if(!buildRotate())startReload()}
  else if(e.code==='Escape'){if(mapOpen)toggleMap();else if(invOpen)toggleInv();else if(!lockOK)pause()}
  else if(!invOpen){if(/^Digit[1-9]$/.test(e.code)){sel=+e.code[5]-1;invDirty=true;showName()}if(e.code==='KeyF')useF();if(e.code==='Space')e.preventDefault()}
 }else if(state==='pause'&&e.code==='Escape'&&!lockOK)resume();
});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyQ')wheelClose(true)});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouseL=mouseR=false;aiming=false;wheelClose(false)});
function toggleInv(){invOpen=!invOpen;$('#inv').hidden=!invOpen;$('#cross').hidden=invOpen;
 if(invOpen){mouseL=mouseR=false;aiming=false;renderInv();if(document.pointerLockElement)document.exitPointerLock()}
 else{if(hand){const left=addItem(hand.id,hand.n);hand=null;renderHand();if(left)msg('Batoh je plný','r')}heldId=-1;lock()}}

/* ================= stavy, ukládání ================= */
const densMods=new Map(),blkMods=new Map(),removedObjs=new Set(),removedTufts=new Set();
/* ================= běh (jeden život) a žebříček ================= */
const RANKED_DAY=480,API='api/';
let run={id:null,ranked:false,nights:0,heads:0,moons:0,over:false,play:0},beatT=30;
// průběžné hlášení na server (odehraný čas a stav) – server podle něj ověřuje výsledek, viz server/server.js advance()
const runState=()=>({id:run.id,play:Math.round((run.play||0)*10)/10,nights:run.nights,kills,heads:run.heads,moons:run.moons});
function updRun(dt){if(!run.ranked||run.over)return;run.play=(run.play||0)+dt;beatT-=dt;if(beatT<=0&&run.id){beatT=30;api('beat',runState()).catch(()=>{})}}
const runScore=()=>run.nights*1000+run.moons*3000+kills*10+run.heads*5;
const fmt=n=>Math.round(n).toLocaleString('cs-CZ');
const nocí=n=>n===1?'noc':n>=2&&n<=4?'noci':'nocí';
function getName(){try{return localStorage.getItem('pustina-name')||''}catch(e){return''}}
function cleanName(n){return String(n||'').replace(/[\u0000-\u001f<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,16)}
async function api(path,body){const r=await fetch(API+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j}
function renderTop(list,meRank){const ol=$('#top');if(!list||!list.length){ol.innerHTML='<li class="empty">Zatím tu nikdo není. Buď první!</li>';return}
 ol.innerHTML=list.map((s,i)=>`<li class="${meRank===i+1?'me':''}"><span class="rk">${i+1}</span><b>${esc(s.name)}</b><span class="nn">${fmt(s.nights)}</span><span>${fmt(s.score)}</span></li>`).join('')}
async function loadTop(){$('#topNote').textContent='';try{const j=await api('top');renderTop(j.top);$('#topNote').textContent=j.total>10?`Celkem ${fmt(j.total)} zapsaných přeživších.`:''}
 catch(e){$('#top').innerHTML='<li class="empty">Žebříček je teď nedostupný.</li>';$('#topNote').textContent='Funguje na pustina.neonbay.eu.'}}
function die(){if(state==='dead')return;closeCamp();wheelClose(false);hideGhost();state='dead';run.over=true;mouseL=mouseR=false;aiming=false;if(document.pointerLockElement)document.exitPointerLock();
 try{localStorage.removeItem(SAVE_KEY)}catch(e){}
 const sc=runScore();
 $('#deadStats').innerHTML=[[run.nights,'přežitých '+nocí(run.nights)],[sc,'skóre'],[kills,'zabitých zombíků'],[run.moons,'krvavých měsíců']].map(([v,l])=>`<div><b>${fmt(v)}</b><span>${l}</span></div>`).join('');
 $('#dead').hidden=false;$('#hud').hidden=true;
 const t=$('#deadTxt');
 if(!run.ranked){t.textContent='Trénink se do žebříčku nepočítá.';return}
 if(!run.id){t.textContent='Žebříček nebyl dostupný, výsledek se nezapíše.';return}
 t.textContent='Zapisuji výsledek do žebříčku…';
 api('score',{...runState(),name:getName(),level:lvl}).then(j=>{t.textContent=j.rank&&j.rank<=10?`Jsi ${j.rank}. nejlepší přeživší ze všech!`:j.rank?`Umístil ses na ${fmt(j.rank)}. místě z ${fmt(j.total)}.`:'Výsledek zapsán.';renderTop(j.top,j.rank)})
  .catch(e=>{t.textContent='Výsledek se nepodařilo zapsat: '+e.message})}
function startPlay(){state='play';invOpen=false;$('#inv').hidden=true;$('#cross').hidden=false;$('#menu').hidden=$('#pause').hidden=true;$('#hud').hidden=false;heldId=-1;invDirty=true;initAudio();lock();canvas.focus()}
function pause(){if(state!=='play')return;wheelClose(false);state='pause';mouseL=mouseR=false;aiming=false;$('#pause').hidden=false;$('#pnote').textContent=save()?'Hra je uložená.':''}
function resume(){$('#pause').hidden=true;startPlay()}
function toMenu(){if(!run.over)save();closeCamp();wheelClose(false);hideGhost();buildTxt('');state='menu';$('#dead').hidden=true;for(const z of zombies)z.remove();zombies.length=0;for(const a of arrows)scene.remove(a.m);arrows.length=0;$('#pause').hidden=$('#hud').hidden=true;$('#bloodv').style.opacity=0;showMenu()}
function showMenu(){$('#menu').hidden=false;$('#oName').value=getName();loadTop();const sv=readSave();$('#bCont').hidden=!sv;$('#bNew').classList.toggle('main',!sv);$('#bNew').textContent=sv?'Nová hra (přepíše uložení)':'Nová hra'}
let worldUsed=false,fresh=true;
const SAVE_KEY='pustina-save-v5';let bed=null,exploreT=0,animT=2;const looted=new Set();const bkey=k=>[k%WX,(k/(WX*WZ))|0,((k/WX)|0)%WZ];
function readSave(){try{const s=localStorage.getItem(SAVE_KEY);return s?JSON.parse(s):null}catch(e){return null}}
function save(){if(!worldUsed)return false;try{const dm=[],bm=[];for(const[i,v]of densMods)dm.push(i,v[0],v[1]);for(const[i,t]of blkMods)bm.push(i,t);
 localStorage.setItem(SAVE_KEY,JSON.stringify({seed,dm,bm,ro:[...removedObjs],rt:[...removedTufts],p:[P.pos.x,P.pos.y,P.pos.z,P.yaw,P.pitch,P.hp,P.st,P.food,P.water],inv:inv.map(s=>s?[s.id,s.n]:0),time,day,dayLen,testMode,kills,gm:gunMag,dr:[...doors].map(([k,d])=>[k,d.rot,d.open?1:0]),lo:[...looted],bed,bd:buildSave(),xp:[xp,lvl,pts,perks],ex:[...explored].map((v,i)=>v?i:-1).filter(i=>i>=0),run}));return true}catch(e){return false}}
function buildWorld(s,sv){
 genWorld(s);densMods.clear();blkMods.clear();removedObjs.clear();removedTufts.clear();looted.clear();explored.fill(0);mapBase=null;for(const[k,g]of doorMeshes){scene.remove(g)}doorMeshes.clear();
 if(sv){if(sv.dr){doors.clear();for(const[k,r,o]of sv.dr)doors.set(k,{rot:r,open:!!o})}if(sv.lo)for(const k of sv.lo)looted.add(k);if(sv.ex)for(const i of sv.ex)explored[i]=1}
 if(sv){for(let i=0;i<sv.dm.length;i+=3){dens[sv.dm[i]]=sv.dm[i+1];gmat[sv.dm[i]]=sv.dm[i+2];densMods.set(sv.dm[i],[sv.dm[i+1],sv.dm[i+2]])}for(let i=0;i<sv.bm.length;i+=2){blk[sv.bm[i]]=sv.bm[i+1];blkMods.set(sv.bm[i],sv.bm[i+1])}}
 fires.clear();for(let i=0;i<blk.length;i++)if(blk[i]===FIRE)fires.add(i);navReset();
 buildAllTerrain();indexBlocks();buildObjGeos();
 if(sv){for(const id of sv.ro)if(objs[id])hideObj(objs[id]);for(const i of sv.rt)if(tufts[i])hideTuft(i)}
}
function newGame(){
 testMode=$('#oTest').checked;dayLen=testMode?300:RANKED_DAY;run={id:null,ranked:!testMode,nights:0,heads:0,moons:0,over:false,play:0};beatT=30;
 if(run.ranked)api('run',{}).then(j=>{run.id=j.id;save()}).catch(()=>{msg('Žebříček je nedostupný – tahle hra se do něj nezapíše.','r')});
 if(worldUsed||!fresh){$('#loading').hidden=false;$('#loading').textContent='Generuji novou pustinu…'}
 setTimeout(()=>{
  if(worldUsed||!fresh)buildWorld((Math.random()*1e9)|0,null);worldUsed=true;fresh=false;$('#loading').hidden=true;
  for(const z of zombies)z.remove();zombies.length=0;
  P.pos.set(spawn.x,spawn.y,spawn.z);P.vel.set(0,0,0);P.yaw=spawn.yaw;P.pitch=-.05;P.hp=P.st=P.food=P.water=100;P.sick=0;
  time=.3;day=1;kills=0;wasBlood=false;hordeLeft=0;inv=new Array(36).fill(null);sel=0;gunMag=3;reloadT=0;addItem(119,1);addItem(122,1);addItem(121,1);addItem(112,1);addItem(105,3);addItem(110,1);addItem(17,2);
  bed=null;buildLoad(null);xp=0;lvl=1;pts=0;for(const k in perks)perks[k]=0;for(const a of animals)a.remove();animals.length=0;
  if(testMode){addItem(2,40);addItem(1,30);addItem(4,10);addItem(117,1);addItem(118,40);addItem(120,1);addItem(109,4);addItem(5,1);time=.86;msg('Testovací režim: za chvíli padne noc a přijde horda.','r')}
  else msg('Máš jen jeden život, mačetu, kamenné kladivo a pistoli se 3 náboji na zkoušku. Prohledej městečko, než padne tma. S kladivem v ruce otevře Q kolo staveb.');
  save();startPlay()},30)}
function loadSave(s){$('#loading').hidden=false;$('#loading').textContent='Načítám…';
 setTimeout(()=>{if(worldUsed||seed!==s.seed)buildWorld(s.seed,s);worldUsed=true;fresh=false;$('#loading').hidden=true;
  bed=s.bed||null;buildLoad(s.bd);if(s.xp){[xp,lvl,pts]=s.xp;Object.assign(perks,s.xp[3])}
  const p=s.p;P.pos.set(p[0],p[1]+.05,p[2]);P.vel.set(0,0,0);P.yaw=p[3];P.pitch=p[4];P.hp=p[5];P.st=p[6];P.food=p[7];P.water=p[8];P.sick=0;
  inv=s.inv.map(x=>x?{id:x[0],n:x[1]}:null);while(inv.length<36)inv.push(null);time=s.time;day=s.day;dayLen=s.dayLen||600;testMode=!!s.testMode;kills=s.kills||0;gunMag=s.gm??0;reloadT=0;run=s.run||{id:null,ranked:false,nights:0,heads:0,moons:0,over:false};wasBlood=bloodNow();
  msg('Hra načtena. Den '+day+'.');startPlay()},30)}
function startNew(){const n=cleanName($('#oName').value);$('#oName').value=n;
 if(!$('#oTest').checked&&n.length<2){$('#nameNote').textContent='Zadej jméno (2–16 znaků), pod kterým se zapíšeš do žebříčku.';$('#oName').focus();return}
 try{localStorage.setItem('pustina-name',n)}catch(e){}$('#nameNote').textContent='';$('#dead').hidden=true;initAudio();newGame()}
$('#bNew').onclick=startNew;$('#bAgain').onclick=()=>{$('#dead').hidden=true;$('#menu').hidden=false;startNew()};$('#bDeadMenu').onclick=toMenu;
$('#oName').addEventListener('keydown',e=>{if(e.key==='Enter')startNew()});
$('#bCont').onclick=()=>{initAudio();const s=readSave();if(s)loadSave(s)};
$('#bResume').onclick=resume;$('#bSave').onclick=()=>{$('#pnote').textContent=save()?'Uloženo.':'Ukládání v tomto prohlížeči není dostupné.'};
$('#bMenu').onclick=toMenu;
$('#oPost').onchange=e=>{postOn=e.target.checked};
$('#oShadow').onchange=e=>{renderer.shadowMap.enabled=e.target.checked;scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)}})};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='play'||state==='pause'))save()});

/* ================= hlavní smyčka ================= */
let last=performance.now(),saveT=30,menuA=0;
function update(dt){
 const pt=time;time+=dt/dayLen;if(time>=1){time-=1;day++;msg('Den '+day)}
 if(pt<.25&&time>=.25){run.nights++;msg(`Přežil jsi ${run.nights}. noc! +1 000 bodů`,'g');sfx('level');addXP(25*run.nights);save()}
 if(keys.ArrowLeft)P.yaw+=2.2*dt;if(keys.ArrowRight)P.yaw-=2.2*dt;if(keys.ArrowUp)P.pitch=clamp(P.pitch+1.8*dt,-1.55,1.55);if(keys.ArrowDown)P.pitch=clamp(P.pitch-1.8*dt,-1.55,1.55);
 const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0),moving=(f||s)&&!invOpen;
 const sprint=moving&&(keys.ShiftLeft||keys.ShiftRight)&&P.st>2&&f>0&&!aiming;
 let sp=P.inWater?2.4:sprint?6.6:aiming?2.2:keys.KeyC||keys.ControlLeft?1.8:4.1;if(P.food<=0||P.water<=0)sp*=.8;
 const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);let mx=(-sy*f+cy*s),mz=(-cy*f-sy*s);const ml=Math.hypot(mx,mz)||1;
 const tx=moving?mx/ml*sp:0,tz=moving?mz/ml*sp:0,acc=1-Math.exp(-(P.onGround||P.inWater?12:2.5)*dt);
 P.vel.x+=(tx-P.vel.x)*acc;P.vel.z+=(tz-P.vel.z)*acc;
 P.vel.y-=(P.inWater?8:26)*dt;if(P.inWater)P.vel.y=Math.max(P.vel.y,-2.5);if(P.vel.y<-45)P.vel.y=-45;
 if(keys.Space&&!invOpen){if(P.onGround&&!P.inWater){P.vel.y=7.6;P.onGround=false;P.st=Math.max(0,P.st-3)}else if(P.inWater)P.vel.y=Math.min(P.vel.y+22*dt,3.2)}
 P.landV=0;move(P,dt);
 if(P.onGround&&P.landV<-12.5)hurt((-P.landV-12.5)*5.5);
 if(P.pos.y<-5)P.pos.set(spawn.x,spawn.y+1,spawn.z);
 if(moving&&P.onGround){const ob=P.bob;P.bob+=dt*sp*1.9;if(Math.floor(ob/Math.PI)!==Math.floor(P.bob/Math.PI))footstep()}
 P.st=clamp(P.st+(sprint?-16*(1-.08*perks.atlet):(P.onGround?13:6)*(1+.1*perks.atlet))*dt,0,100);
 P.food-=dt*(.065+(sprint?.06:0));P.water-=dt*(.09+(sprint?.07:0));
 if(P.sick>0){P.sick-=dt;P.water-=dt*.25;P.hp-=dt*.25}
 if(P.food<=0){P.food=0;P.hp-=dt*.9}if(P.water<=0){P.water=0;P.hp-=dt*1.1}
 if(P.food>45&&P.water>45&&P.hp<100&&!(P.sick>0)){P.hp=Math.min(100,P.hp+dt*(.4+.1*perks.lekar));P.food-=dt*.04}
 if(P.hp<=0){die();return}
 const it=held();if(it&&it.bow&&mouseL&&!invOpen&&count(118)>0)bowDraw=Math.min(1,bowDraw+dt/.8);else if(!mouseL)bowDraw=0;
 P.atkCd-=dt;updGun(dt);updMining(dt);
 const hit=held();if(mouseR&&hit&&hit.hammer){if(buildSel==='rozebrat')updDismantle(dt);else if(!PREFABS[buildSel])updUpgrade(dt)}else if(mouseR&&!aiming){placeT-=dt;if(placeT<=0){placeT=.25;useItem()}}
 updSearch(dt);noiseT-=dt;if(sprint&&Math.random()<dt)makeNoise2(14);
 updAnimals(dt);exploreT-=dt;if(exploreT<=0){exploreT=1;explore();if(mapOpen)drawMap()}
 animT-=dt;if(animT<=0){animT=6;if(animals.filter(a=>!a.dead).length<(isNight()?2:5))spawnAnimal()}
 updZombies(dt);updSpawns(dt);updArrows(dt);updAmbience(dt);updWeather(dt);updLoops();
 updRun(dt);saveT-=dt;if(saveT<=0){saveT=30;save()}
 return moving;
}
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.05,(now-last)/1000);last=now;const tt=now/1000;windU.value=tt;
 if(water)water.material.bumpMap.offset.set(tt*.01,tt*.007);
 if(state==='play'){const moving=update(dt);
  shake=Math.max(0,shake-dt);const bob=Math.sin(P.bob)*.04;
  camera.position.set(P.pos.x+(Math.random()-.5)*shake*.25,P.pos.y+1.62+bob,P.pos.z+(Math.random()-.5)*shake*.25);camera.rotation.set(P.pitch,P.yaw,0);
  const fov=fovOverride||(aiming?46:72);if(Math.abs(camera.fov-fov)>.1){camera.fov+=(fov-camera.fov)*Math.min(1,dt*12);camera.updateProjectionMatrix()}
  for(const id of tDirty)buildTerrain(Math.floor(id/WC),id%WC);tDirty.clear();for(const t of bDirty)rebuildBlocks(t);bDirty.clear();updCracks();updDoors(dt);flash.intensity=flashOn?2.6:0;
  updateHeld();updViewmodel(dt,moving);vm.visible=true;updHUD(dt);updGhost();
 }else if(state==='menu'||state==='load'){
  menuA+=dt*.03;time=.73;const cx=town.x,cz=town.z;camera.position.set(cx+Math.cos(menuA)*44,town.h+18,cz+Math.sin(menuA)*44);camera.lookAt(cx,town.h+2,cz);vm.visible=false;
 }else vm.visible=false;
 hurtFx=Math.max(0,hurtFx-dt*1.8);postU.uHurt.value=hurtFx;postU.uT.value=tt;postU.uLow.value=state==='play'?clamp((35-P.hp)/35,0,1)*(.6+.4*Math.sin(tt*5)):0;postU.uBlood.value=state==='play'&&bloodNow()?1:0;
 updParts(dt);updFlames(tt);updSky();updRegions();renderFrame();
}

/* ================= start ================= */
setTimeout(async()=>{
 try{const models=SDFQ.start();await Promise.all([loadCustom(),loadModels()]);initGfx();
  const sv=readSave(),tw=performance.now();if(sv&&sv.seed!==undefined&&sv.dm){buildWorld(sv.seed,sv);fresh=false}else buildWorld((Math.random()*1e9)|0,null);console.log('svět:',Math.round(performance.now()-tw),'ms');
  $('#loading').textContent='Připravuji modely…';await models;console.log('modely (SDF):',Math.round(SDFQ.ms),'ms');for(const k in OBJM)if(/^(ro|ir)_/.test(k)){OBJM[k].geometry=SDFQ.get('rock');OBJM[k].userData.lod=[SDFQ.get('rock'),SDFQ.get('rock-lo')]}vmInit();
  $('#loading').hidden=true;state='menu';showMenu();
  if(matchMedia('(pointer:coarse)').matches)$('#mnote').textContent='Vypadá to na dotykové zařízení – hra potřebuje klávesnici a myš.';
  requestAnimationFrame(frame);
  if(location.hash==='#dev')window.dev={setTime:v=>{time=v},spawn:(k,d)=>{for(let i=0;i<30;i++)if(spawnZombie(k||'walker',d||5,(d||5)+2))return true;return false},P,zombies,get state(){return state},sel:i=>{sel=i;invDirty=true},bodyHit,solidAt,groundAt,move,renderer,scene,camera,pick,update,interact,toggleMap,addItem,doors,BSET,animals,spawnAnimal,setFlash:v=>{flashOn=v},looted,blockDmg,setBlock,targetInfo,cellFloor,setWeather,weather,bloodDecal,
   B,BLK,get objs(){return objs},get town(){return town},get pois(){return pois},explored,buildMapBase,WX,nav,navBuild,navDir,updZombies,
   spawnAt:(k,x,z)=>{const y=topSurface(x,z);if(y<0)return null;const zz=new Zombie(x,y+.02,z,k||'walker');zombies.push(zz);return zz},
   lookAt:(x,z,y)=>{P.yaw=Math.atan2(-(x-P.pos.x),-(z-P.pos.z));P.pitch=y===undefined?-.05:Math.atan2(y-P.pos.y-1.62,Math.hypot(x-P.pos.x,z-P.pos.z))},
   setSlot:(i,id,n=1)=>{inv[i]=id?{id,n}:null;invDirty=true;heldId=-1},
   set spawnOff(v){spawnOff=!!v},set aim(v){aiming=!!v},set zoom(v){fovOverride=v},vm,
   animalAt:(k,x,z)=>{const y=topSurface(x,z);if(y<0)return null;const a=new Animal(k||'deer',x,y+.02,z);animals.push(a);return a},
   get gun(){return{mag:gunMag,reloadT,ammo:count(123)}},
   tick:s=>{for(let t=0;t<s&&state==='play';t+=.05)update(.05)},
   get camp(){return camp},builds,PREFABS,navC,campRaid,repairBuild,campHp,useItem,buildRMB,updGhost,save,ghostPlan,placeSite,buildHit,dismantle,openCamp,closeCamp,wheelOpenF,wheelClose,
   set buildSel(v){buildSel=v},get buildSel(){return buildSel},set buildRot(v){buildRot=v}};
 }catch(e){$('#loading').textContent='Chyba při startu: '+e.message;throw e}
},40);
