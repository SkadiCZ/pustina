/* ================= stavění ve stylu Wardogs: tábor, kolo staveb, náhled, staveniště ================= */
// Stavba = šablona bloků. Po položení stojí jako lešení (SCAF), kladivem (levé tlačítko) se dostavuje blok po bloku
// a každý blok bere materiál ze zásob tábora a pak z batohu. Hotové bloky jsou obyčejné bloky hry, takže kolize,
// prokousávání, navigace zombíků, praskliny, opravy i vylepšování fungují bez dalšího kódu.
const CAMP_R=14,CAMP_MAX=999,SITE_MAX=4,CAMP_MATS=[100,101,102,103,104];
let camp=null;// {x,y,z,st:{id:počet}}
const builds=new Map(),cellBuild=new Map();let buildNext=1,buildSel=null,buildRot=0;
// cena a pracnost jednoho bloku (pracnost: kamenné kladivo udělá 0,5 za úder, úder je každých 0,5 s)
const BCOST={[SANDB]:[[103,2],[102,1]],[PALIS]:[[100,3]],[GABION]:[[101,3],[104,1]],[CONCRETE]:[[101,3],[103,2]],[WIRE]:[[104,1],[102,1]],[SPIKES]:[[100,2]],[DOOR]:[[100,6]],[DOORT]:[]};
const BWORK={[SANDB]:.8,[PALIS]:1,[GABION]:1.6,[CONCRETE]:2.2,[WIRE]:.6,[SPIKES]:.6,[DOOR]:1.5,[DOORT]:0};
const HAMMER_N=['','kamenné kladivo','železné kladivo','stavební kladivo'],HAMMER_SPD=[0,1,1.5,2.2];
// řádky šablony odspodu nahoru, sloupce zleva doprava (z pohledu stavitele)
function grid(rows,map){const c=[];rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(map[ch])c.push([x,y,0,map[ch]])}));return c}
const PREFABS={
 pytle:{n:'Barikáda z pytlů',tier:1,w:3,cells:grid(['sss','sss'],{s:SANDB}),icon:SANDB,d:'Zeď 3×2 z pytlů s pískem. Jde postavit kdekoli.'},
 drat:{n:'Ostnatý drát',tier:1,w:3,follow:1,cells:grid(['www'],{w:WIRE}),icon:WIRE,d:'3 m drátu. Zpomalí a poraní každého zombíka, který jím projde.'},
 bodce:{n:'Řada bodců',tier:1,w:3,follow:1,cells:grid(['bbb'],{b:SPIKES}),icon:SPIKES,d:'3 m bodců – nejlíp před zeď.'},
 palisada:{n:'Palisáda',tier:2,camp:1,w:3,cells:grid(['ppp','ppp','ppp'],{p:PALIS}),icon:PALIS,d:'Zeď z kmenů 3×3.'},
 brana:{n:'Brána',tier:2,camp:1,w:3,cells:grid(['pdp','ptp','ppp'],{p:PALIS,d:DOOR,t:DOORT}),icon:DOOR,d:'Palisáda 3×3 s dveřmi uprostřed.'},
 gabion:{n:'Gabionová zeď',tier:2,camp:1,w:3,cells:grid(['ggg','ggg'],{g:GABION}),icon:GABION,d:'Koše s kamením 3×2 – vydrží víc než kamenná zeď.'},
 beton:{n:'Betonová zeď',tier:3,camp:1,w:3,cells:grid(['ccc','ccc','ccc'],{c:CONCRETE}),icon:CONCRETE,d:'Nejpevnější zeď 3×3. Kladivem ji vylepšíš na železobeton.'},
};
const scafCost=n=>Math.ceil(n/3);
function pfCost(pf){const m={100:scafCost(pf.cells.filter(c=>c[3]!==DOORT).length)};for(const c of pf.cells)for(const[id,n]of BCOST[c[3]]||[])m[id]=(m[id]||0)+n;return Object.entries(m).map(([id,n])=>[+id,n])}
const costTxt=l=>l.map(([id,n])=>`${n}× ${IT[id].n}`).join(', ');
const PFICON={};function pfIcon(k){if(PFICON[k])return PFICON[k];const id=k==='rozebrat'?121:k==='vylepsit'?FRAME:PREFABS[k].icon;return PFICON[k]=ICON[id]||drawIcon(id).toDataURL()}

/* ---------- tábor a materiál ---------- */
const hTier=()=>{const it=held();return(it&&it.hammer)||0};
function campIn(x,y,z){return!!camp&&Math.hypot(x-camp.x-.5,z-camp.z-.5)<=CAMP_R&&Math.abs(y-camp.y)<=10}
const haveMat=(id,uc)=>count(id)+(uc&&camp?camp.st[id]||0:0);
function takeMats(list,uc){if(!list.every(([id,n])=>haveMat(id,uc)>=n))return false;
 for(const[id,n]of list){let k=n;if(uc&&camp){const c=Math.min(k,camp.st[id]||0);camp.st[id]=(camp.st[id]||0)-c;k-=c}if(k)removeItem(id,k)}return true}
function refundMats(m,uc){for(const id in m){let n=m[id];if(n<=0)continue;if(uc&&camp&&CAMP_MATS.includes(+id)){const c=Math.min(n,CAMP_MAX-(camp.st[id]||0));camp.st[id]=(camp.st[id]||0)+c;n-=c}if(n)give(+id,n)}}
function campPlaced(x,y,z){camp={x,y,z,st:{}};msg('Tábor stojí – kolem je stavební zóna 14 m. E otevře zásoby, Q s kladivem kolo staveb.','g');addXP(10)}
function campRemoved(i){if(!camp||bi(camp.x,camp.y,camp.z)!==i)return;const had=CAMP_MATS.some(id=>camp.st[id]>0);camp=null;if(campOpen)closeCamp();if(state==='play')msg(had?'Tábor je zničený – zásoby v něm jsou pryč!':'Tábor rozebrán.',had?'r':'')}
function campRefund(){if(!camp)return;for(const id of CAMP_MATS){const n=camp.st[id]||0;if(n)give(id,n)}camp.st={}}

let campOpen=false;
function openCamp(){if(!camp)return;campOpen=true;invOpen=true;mouseL=mouseR=false;aiming=false;$('#camp').hidden=false;$('#cross').hidden=true;renderCamp();if(document.pointerLockElement)document.exitPointerLock()}
function closeCamp(){if(!campOpen)return;campOpen=false;invOpen=false;$('#camp').hidden=true;$('#cross').hidden=false;heldId=-1;if(state==='play')lock()}
function renderCamp(){if(!camp)return;
 $('#campMats').innerHTML=CAMP_MATS.map(id=>{const s=camp.st[id]||0,c=count(id);return`<div class="rec ok"><img src="${ICON[id]}" alt=""><div><b>${esc(IT[id].n)}</b><small>v táboře <b class="cn">${s}</b> · v batohu ${c}</small></div><div class="cbtn"><button data-m="${id}" data-a="in10" ${c&&s<CAMP_MAX?'':'disabled'}>+10</button><button data-m="${id}" data-a="in" ${c&&s<CAMP_MAX?'':'disabled'}>Vložit vše</button><button data-m="${id}" data-a="out" ${s?'':'disabled'}>Vybrat 10</button></div></div>`}).join('');
 const t=hTier()||Math.max(0,...inv.map(s=>s&&IT[s.id].hammer||0));
 $('#campList').innerHTML=Object.entries(PREFABS).map(([k,pf])=>`<div class="rec${pf.tier<=t?' ok':''}"><img src="${pfIcon(k)}" alt=""><div><b>${esc(pf.n)}</b><small>${esc(pf.d)}</small><small>${esc(costTxt(pfCost(pf)))}</small></div><u class="${pf.tier<=t?'':'no'}">${esc(HAMMER_N[pf.tier])}${pf.camp?'':' · kdekoli'}</u></div>`).join('')}
$('#camp').addEventListener('click',e=>{if(e.target.closest('#bCampClose')){closeCamp();return}const b=e.target.closest('button[data-m]');if(!b||!camp)return;const id=+b.dataset.m,a=b.dataset.a,s=camp.st[id]||0;
 if(a==='out'){const n=Math.min(10,s),left=addItem(id,n);camp.st[id]=s-(n-left);if(left)msg('Batoh je plný','r')}
 else{const n=Math.min(a==='in10'?10:count(id),count(id),CAMP_MAX-s);if(n>0){removeItem(id,n);camp.st[id]=s+n}}
 sfx('craft',.5);renderCamp();renderHotbar()});

/* ---------- plán stavby pod zaměřovačem ---------- */
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
function cellFree(x,y,z){return x>=1&&z>=1&&x<WX-1&&z<WZ-1&&y>=1&&y<WH-2&&!B(x,y,z)&&densAt(x+.5,y+.5,z+.5)<=.35&&!objSolid(x+.5,y+.5,z+.5)}
function cellSup(x,y,z){const b=B(x,y-1,z);return(b&&BLK[b].solid&&!BLK[b].h)||densAt(x+.5,y-.05,z+.5)>0}
function colBase(x,z,y0){for(let y=y0+2;y>=y0-4;y--)if(cellFree(x,y,z)&&cellSup(x,y,z))return y;return null}
const openSites=()=>{let n=0;for(const b of builds.values())if(b.c.some(c=>blk[c[0]]===SCAF))n++;return n};
const blocksBody=(x,y,z)=>overlapsCell(P,x,y,z)||zombies.some(zz=>!zz.dead&&overlapsCell(zz,x,y,z));
function ghostPlan(){const pf=PREFABS[buildSel];if(!pf)return null;
 const h=pick(5.5,false);if(!h||h.k==='obj')return{ok:false,why:'Namiř na volné místo na zemi',cells:[]};
 let ax,ay,az;if(h.k==='blk'){ax=h.x+h.nx;ay=h.y+h.ny;az=h.z+h.nz}else{const q=h.k==='ter'?h.prev:new THREE.Vector3().copy(rayO).addScaledVector(rayD,Math.max(0,h.t-.05));ax=Math.floor(q.x);ay=Math.floor(q.y);az=Math.floor(q.z)}
 const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);let r=Math.abs(fx)>Math.abs(fz)?(fx>0?1:3):(fz>0?2:0);r=(r+buildRot)%4;
 let F=DIRS[r],R=[-F[1],F[0]];const w=pf.w;let sx=ax-R[0]*(w>>1),sz=az-R[1]*(w>>1),base=colBase(ax,az,ay);
 if(base===null)return{ok:false,why:'Tady stavět nejde',cells:[]};
 // přichycení na konec sousední zdi ve stejné ose (stavby navazují)
 // ve stejné ose navazuje za konec; kolmo začíná vedle krajního bloku a tvoří roh do L
 let best=1.7;const R0=R;for(const b of builds.values()){if(Math.abs(b.y-base)>1||Math.abs(b.sx-sx)+Math.abs(b.sz-sz)>12)continue;
  const bw=PREFABS[b.pf].w,RR=b.R,par=Math.abs(RR[0])===Math.abs(R0[0]);let socks;
  if(par)socks=[[b.sx+RR[0]*bw,b.sz+RR[1]*bw,RR],[b.sx-RR[0]*w,b.sz-RR[1]*w,RR]];
  else{socks=[];for(const[ex,ez]of[[b.sx,b.sz],[b.sx+RR[0]*(bw-1),b.sz+RR[1]*(bw-1)]])socks.push([ex+R0[0],ez+R0[1],R0],[ex-R0[0]*w,ez-R0[1]*w,R0])}
  for(const[cx,cz,r2]of socks){const d=Math.hypot(cx-sx,cz-sz);if(d<best){best=d;sx=cx;sz=cz;base=b.y;R=r2;F=[r2[1],-r2[0]]}}}
 const cells=[];let why='';const fill=pf.cells[0][3];
 for(let lx=0;lx<w&&!why;lx++){const cx=sx+R[0]*lx,cz=sz+R[1]*lx,cb=colBase(cx,cz,base);if(cb===null){why='Překáží terén, strom nebo jiný blok';break}
  let y0=base;if(pf.follow){if(Math.abs(cb-base)>2){why='Moc strmý svah';break}y0=cb}
  else{if(cb>base+1||cb<base-2){why='Moc strmý svah – zkus rovnější místo';break}for(let y=cb;y<base;y++)cells.push([cx,y,cz,fill])}// zvýšení na nerovném terénu
  for(const[lxx,ly,,t]of pf.cells){if(lxx!==lx)continue;const y=y0+ly;
   if(!pf.follow&&y<cb){if(t===DOOR||t===DOORT){why='Brána musí stát na rovině';break}continue}// zapuštěno do svahu
   if(!cellFree(cx,y,cz)){why='Překáží terén, strom nebo jiný blok';break}cells.push([cx,y,cz,t])}}
 if(!why){const solid=cells.filter(c=>BLK[c[3]].solid);if(solid.some(c=>blocksBody(c[0],c[1],c[2])))why='Stojíš v cestě (nebo zombík)';
  else if(pf.tier>hTier())why=`Potřebuješ ${HAMMER_N[pf.tier]}`;
  else if(pf.camp&&!cells.every(c=>campIn(c[0]+.5,c[1],c[2]+.5)))why=camp?'Jen v zóně tábora (14 m)':'Nejdřív postav stavební tábor';
  else if(openSites()>=SITE_MAX)why='Nejdřív dostav rozestavěné stavby';}
 return{ok:!why,why,cells,sx,sz,base,R,F}}

/* ---------- staveniště ---------- */
function placeSite(pl){const pf=PREFABS[buildSel],n=pl.cells.filter(c=>c[3]!==DOORT).length,uc=campIn(pl.sx+.5,pl.base,pl.sz+.5),sc=[[100,scafCost(n)]];
 if(!takeMats(sc,uc)){msg(`Na lešení potřebuješ ${sc[0][1]}× Dřevo`,'r');return}
 const id=buildNext++,c=[];for(const[x,y,z,t]of pl.cells){setBlock(x,y,z,SCAF);const i=bi(x,y,z);c.push([i,t]);cellBuild.set(i,id)}
 c.sort((a,b)=>Math.floor(a[0]/(WX*WZ))-Math.floor(b[0]/(WX*WZ)));
 builds.set(id,{id,pf:buildSel,c,w:0,sx:pl.sx,sz:pl.sz,y:pl.base,R:pl.R});
 sfx('place');swingT=.6;const m=pl.cells[pl.cells.length>>1];burstAt(m[0]+.5,m[1]+.5,m[2]+.5,[180,160,90],8);
 msg(`Staveniště: ${pf.n} – dostav ho kladivem (levé tlačítko)`)}
function nextPending(b){for(const c of b.c){const[i,t]=c;if(t===DOORT)continue;const cur=blk[i];if(cur===t)continue;if(cur===SCAF)return c;
  if(!cur){const[x,y,z]=bkey(i);if(cellFree(x,y,z)&&!(BLK[t].solid&&blocksBody(x,y,z)))return c}}return null}
function siteProg(b){let tot=0,d=0;for(const[i,t]of b.c){if(t===DOORT)continue;tot++;if(blk[i]===t)d++}return[d,tot]}
function finishCell(b,i,t){const[x,y,z]=bkey(i);
 if(t===DOOR){const a=B(x,y+1,z);if(a===SCAF||!a&&cellFree(x,y+1,z)){setBlock(x,y+1,z,0);setBlock(x,y,z,DOOR,{rot:b.R[0]?0:Math.PI/2,open:false});setBlock(x,y+1,z,DOORT)}else setBlock(x,y,z,PALIS)}
 else setBlock(x,y,z,t);
 burstAt(x+.5,y+.5,z+.5,[150,140,130],8);sfx('place',.7);addXP(1)}
let bWarnT=0;
// staveniště pod zaměřovačem: lešení nebo už hotový blok stavby, která ještě není dostavěná
function siteAt(h){const b=buildAt(h);return b&&b.c.some(c=>blk[c[0]]===SCAF)?b:null}
function buildHit(){const h=pick(3.2,false),b=siteAt(h);if(!b)return false;
 const pf=PREFABS[b.pf],tier=hTier();if(pf.tier>tier){msg(`${pf.n}: dostavíš jen s nástrojem ${HAMMER_N[pf.tier]}`,'r');sfx('hit',.4);return true}
 const uc=campIn(b.sx+.5,b.y,b.sz+.5);b.w+=.5*HAMMER_SPD[tier]*(1+.12*perks.tezar);sfx('hit',.8);burstAt(h.p.x,h.p.y,h.p.z,[170,150,110],4);makeNoise2(14);
 for(let k=0;k<20;k++){const c=nextPending(b);if(!c){b.w=0;const[d,t]=siteProg(b);msg(d===t?`Postaveno: ${pf.n}`:`${pf.n}: víc toho postavit nejde – něco překáží`,'g');sfx('craft');addXP(4);break}
  const[i,t]=c,need=BWORK[t];if(b.w<need)break;const cost=BCOST[t]||[];
  if(!takeMats(cost,uc)){b.w=need;if(performance.now()>bWarnT){bWarnT=performance.now()+2500;msg(`Chybí materiál: ${costTxt(cost)}${uc?' (v táboře ani v batohu)':' (v batohu)'}`,'r')}break}
  b.w-=need;finishCell(b,i,t);if(!nextPending(b)){b.w=0;msg(`Postaveno: ${pf.n}`,'g');sfx('craft');addXP(4);break}}
 return true}
function buildRing(){const b=siteAt(pick(3.2,false));if(!b)return 100.5;const[d,t]=siteProg(b);
 const nx=nextPending(b),f=nx?Math.min(1,b.w/(BWORK[nx[1]]||1)):0;return 100.5*(1-clamp((d+f)/t,0,1))}

/* ---------- rozebírání ---------- */
const dis={id:0,t:0};
function liveCell(i,t){const cur=blk[i];return!!cur&&(cur===t||cur===SCAF||(t===CONCRETE&&cur===REINF))}
function buildAt(h){if(!h||h.k!=='blk')return null;const b=builds.get(cellBuild.get(bi(h.x,h.y,h.z)));if(!b)return null;const c=b.c.find(c=>c[0]===bi(h.x,h.y,h.z));return c&&liveCell(c[0],c[1])?b:null}
function updDismantle(dt){const ring=$('#ring circle'),b=buildAt(pick(3.2,false));if(!b){dis.id=0;ring.style.strokeDashoffset=100.5;return}
 if(dis.id!==b.id){dis.id=b.id;dis.t=0}dis.t+=dt*(.6+.4*hTier());swingT=Math.max(swingT,.7);if(Math.random()<dt*4)sfx('hit',.6);ring.style.strokeDashoffset=100.5*(1-clamp(dis.t/1.6,0,1));
 if(dis.t>=1.6){dismantle(b);dis.id=0;dis.t=0;ring.style.strokeDashoffset=100.5}}
function dismantle(b){const ref={},pf=PREFABS[b.pf];let sc=0;const uc=campIn(b.sx+.5,b.y,b.sz+.5);
 for(const[i,t]of b.c){if(!liveCell(i,t))continue;if(blk[i]===SCAF)sc++;else for(const[id,n]of BCOST[t]||[])ref[id]=(ref[id]||0)+n;cellBuild.delete(i);const[x,y,z]=bkey(i);setBlock(x,y,z,0)}
 for(const id in ref)ref[id]=Math.floor(ref[id]/2);ref[100]=(ref[100]||0)+Math.floor(sc/3);builds.delete(b.id);
 const back=Object.entries(ref).filter(e=>e[1]>0).map(([id,n])=>[+id,n]);refundMats(ref,uc);sfx('break');addXP(2);
 msg(`Rozebráno: ${pf.n}`+(back.length?` · vráceno ${costTxt(back)}${uc?' do tábora':''}`:''),'g')}

/* ---------- kolo staveb (Q s kladivem) ---------- */
const WITEMS=[...Object.keys(PREFABS),'rozebrat','vylepsit'],WNAME_={rozebrat:'Rozebrat stavbu',vylepsit:'Vylepšovat bloky'};
let wheelOpen=false,wHover=-1;const wv={x:0,y:0};
function wheelOpenF(){const it=held();if(!it||!it.hammer){msg('Kolo staveb: vezmi do ruky kladivo.');return}
 wheelOpen=true;mouseL=mouseR=false;wv.x=wv.y=0;wHover=WITEMS.indexOf(buildSel||'vylepsit');renderWheel();$('#wheel').hidden=false}
function wheelMove(dx,dy){wv.x+=dx;wv.y+=dy;const l=Math.hypot(wv.x,wv.y);if(l>70){wv.x*=70/l;wv.y*=70/l}
 if(l>26){const n=WITEMS.length,a=Math.atan2(wv.x,-wv.y);const k=((Math.round(a/(Math.PI*2/n))%n)+n)%n;if(k!==wHover){wHover=k;updWheel();sfx('click',.25)}}}
function wheelClose(apply){if(!wheelOpen)return;wheelOpen=false;$('#wheel').hidden=true;
 if(apply&&wHover>=0){const k=WITEMS[wHover];buildSel=k==='vylepsit'?null:k;buildRot=0;$('#itemName').textContent=WNAME_[k]||PREFABS[k].n;nameT=1.6}}
function wLock(k){const pf=PREFABS[k];if(!pf)return'';if(pf.tier>hTier())return`Potřebuješ ${HAMMER_N[pf.tier]}`;if(pf.camp&&!camp)return'Jen v zóně stavebního tábora';return''}
function renderWheel(){const n=WITEMS.length,R=148;
 $('#wheel .items').innerHTML=WITEMS.map((k,i)=>{const a=i/n*Math.PI*2;return`<div class="wi${wLock(k)?' lock':''}${k==='rozebrat'?' dis':''}" data-i="${i}" style="left:${(Math.sin(a)*R).toFixed(1)}px;top:${(-Math.cos(a)*R).toFixed(1)}px"><img src="${pfIcon(k)}" alt=""><span>${esc(WNAME_[k]||PREFABS[k].n)}</span></div>`}).join('');updWheel()}
function updWheel(){document.querySelectorAll('#wheel .wi').forEach(e=>e.classList.toggle('on',+e.dataset.i===wHover));const k=WITEMS[wHover],pf=PREFABS[k],c=$('#wcen');if(!k){c.innerHTML='';return}
 if(!pf){c.innerHTML=`<b>${esc(WNAME_[k])}</b><small>${k==='rozebrat'?'Drž pravé tlačítko na stavbě z kola. Vrátí polovinu materiálu.':'Pravé tlačítko vylepšuje bloky, levé opravuje.'}</small>`;return}
 const lk=wLock(k);c.innerHTML=`<b>${esc(pf.n)}</b><small>${esc(pf.d)}</small><small class="cost">${esc(costTxt(pfCost(pf)))}</small>${lk?`<small class="lk">${esc(lk)}</small>`:pf.camp?'<small>jen v zóně tábora</small>':''}`}

/* ---------- náhled (duch) a HUD ---------- */
let ghost=null,ghostL=null,lastBuildTxt='',pruneT=0;const gM=new THREE.Matrix4(),gS=new THREE.Vector3(),gQ=new THREE.Quaternion(),gP=new THREE.Vector3();
function initGhost(){ghost=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x62d24e,transparent:true,opacity:.26,depthWrite:false}),64);ghost.count=0;ghost.frustumCulled=false;ghost.renderOrder=5;scene.add(ghost);
 ghostL=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x9fe38a,transparent:true,opacity:.9,depthWrite:false}));ghostL.frustumCulled=false;ghostL.renderOrder=6;scene.add(ghostL)}
const EDG=[[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]];
function drawGhost(cells,col){if(!ghost)initGhost();const n=Math.min(cells.length,64),pos=new Float32Array(n*72);
 for(let k=0;k<n;k++){const[x,y,z,t]=cells[k],hh=BLK[t].solid?1:.6;gS.set(1.01,hh,1.01);gP.set(x+.5,y+hh/2,z+.5);gM.compose(gP,gQ,gS);ghost.setMatrixAt(k,gM);
  EDG.forEach((e,j)=>{for(let v=0;v<2;v++){const o=k*72+j*6+v*3;pos[o]=x+e[v*3];pos[o+1]=y+e[v*3+1]*hh;pos[o+2]=z+e[v*3+2]}})}
 ghost.count=n;ghost.instanceMatrix.needsUpdate=true;ghost.material.color.setHex(col);ghostL.material.color.setHex(col);
 ghostL.geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));ghostL.geometry.computeBoundingSphere();ghost.visible=ghostL.visible=n>0}
function hideGhost(){if(ghost)ghost.visible=ghostL.visible=false}
function buildTxt(s){if(s!==lastBuildTxt){lastBuildTxt=s;const e=$('#build');e.innerHTML=s;e.hidden=!s}}
function updGhost(){
 pruneT-=1/60;if(pruneT<=0){pruneT=3;for(const[id,b]of builds)if(!b.c.some(c=>liveCell(c[0],c[1])))builds.delete(id)}
 const it=held();if(state!=='play'||invOpen||wheelOpen||!it||!it.hammer){hideGhost();buildTxt(it&&it.hammer&&!invOpen?lastBuildTxt:'');return}
 const ch=campHp(),zone=camp?(campIn(P.pos.x,P.pos.y,P.pos.z)?' · <i class="ok">v zóně tábora</i>':' · mimo zónu tábora')+(ch<100?` · <i class="no">tábor ${ch} %</i>`:''):'';
 if(buildSel==='rozebrat'){const b=buildAt(pick(3.2,false));if(b)drawGhost(b.c.filter(c=>liveCell(c[0],c[1])).map(c=>[...bkey(c[0]),c[1]===DOORT?DOOR:c[1]]),0xd8423a);else hideGhost();
  buildTxt(`<b>Rozebrat stavbu</b> · drž pravé tlačítko na stavbě · Q kolo staveb${zone}`);return}
 const pl=ghostPlan();if(pl&&siteAt(pick(3.2,false))){hideGhost();buildTxt(`<b>${esc(PREFABS[buildSel].n)}</b> · levým tlačítkem dostav staveniště${zone}`);return}
 if(!pl){hideGhost();buildTxt(`<b>Vylepšování bloků</b> · Q kolo staveb${zone}`);return}
 drawGhost(pl.cells,pl.ok?0x62d24e:0xd8423a);const pf=PREFABS[buildSel];
 buildTxt(`<b>${esc(pf.n)}</b> · pravé položit · R otočit · Q kolo staveb${zone}`+(pl.ok?'':`<br><i class="no">${esc(pl.why)}</i>`))}
function buildRMB(){if(buildSel==='rozebrat'){dis.id=0;dis.t=0;return true}if(!PREFABS[buildSel])return false;if(siteAt(pick(3.2,false)))return true;const pl=ghostPlan();if(!pl.ok){msg(pl.why,'r');sfx('hit',.35);return true}placeSite(pl);return true}
function buildRotate(){const it=held();if(!it||!it.hammer||!PREFABS[buildSel])return false;buildRot=(buildRot+1)%4;sfx('click',.4);return true}
// popisek zaměřeného bloku
function buildLabel(h,n){if(h.b===CAMP)return n+' · E zásoby';const b=builds.get(cellBuild.get(bi(h.x,h.y,h.z)));if(!b)return n;const pf=PREFABS[b.pf];
 if(h.b===SCAF||b.c.some(c=>blk[c[0]]===SCAF)){const[d,t]=siteProg(b);return`Staveniště: ${pf.n} ${d}/${t} · levé tlačítko kladivem stavět`}
 const hm=held()&&held().hammer;if(hm&&buildSel==='rozebrat')return n+' · drž pravé: rozebrat';
 return hm&&b.c.some(c=>blockDmg.get(c[0])>0)?`${n} · levé: opravit celou stavbu`:n}

/* ---------- nájezd na tábor, varování, hromadná oprava ---------- */
// v noci, když je hráč u tábora, jde část zombíků (35 %, za krvavého měsíce 50 %) po táboře – viz updZombies v 04
let raidWas=false;
function campRaid(){const r=!!camp&&state==='play'&&isNight()&&Math.hypot(P.pos.x-camp.x-.5,P.pos.z-camp.z-.5)<=CAMP_R+10;
 if(!r){raidWas=false;return r}if(!raidWas&&zombies.some(z=>!z.dead)){raidWas=true;msg('Zombíci jdou i po táboře – braň ho, jinak přijdeš o zásoby!','r')}return r}
const campHp=()=>camp?Math.max(0,Math.round(100-(blockDmg.get(bi(camp.x,camp.y,camp.z))||0)/BLK[CAMP].hp*100)):0;
const DIR8=['severu','severovýchodě','východě','jihovýchodě','jihu','jihozápadě','západě','severozápadě'];
function dirFrom(x,z){const a=(Math.atan2(x+.5-P.pos.x,-(z+.5-P.pos.z))*180/Math.PI+360)%360;return DIR8[Math.round(a/45)%8]}
let warnT=0;const warnB=new Map();
function buildDamaged(x,y,z,b,i,d){const now=performance.now();if(now<warnT)return;
 if(b===CAMP){warnT=now+5000;msg(`Tábor je pod útokem! Zbývá ${Math.max(0,Math.round(100-d/BLK[CAMP].hp*100))} %`,'r');return}
 const bd=builds.get(cellBuild.get(i));if(!bd||d<BLK[b].hp*.4||(warnB.get(bd.id)||0)>now)return;
 warnB.set(bd.id,now+15000);warnT=now+3000;msg(`${PREFABS[bd.pf].n} na ${dirFrom(x,z)} povoluje!`,'r')}
// kladivo na hotové stavbě: každý úder opraví až 3 nejpoškozenější bloky celé stavby (materiál z tábora, pak z batohu)
function repairBuild(){const h=pick(3.2,false);if(!h||h.k!=='blk')return false;
 let list,uc,name;if(h.b===CAMP&&camp){const i=bi(camp.x,camp.y,camp.z);list=[[i,CAMP]];uc=true;name='Tábor'}
 else{const b=buildAt(h);if(!b)return false;uc=campIn(b.sx+.5,b.y,b.sz+.5);name=PREFABS[b.pf].n;list=b.c.filter(c=>c[1]!==DOORT&&blk[c[0]]&&blk[c[0]]!==SCAF).map(c=>[c[0],blk[c[0]]])}
 const dmg=list.filter(([i])=>blockDmg.get(i)>0).sort((a,b)=>blockDmg.get(b[0])/BLK[b[1]].hp-blockDmg.get(a[0])/BLK[a[1]].hp);
 if(!dmg.length){if(h.b===CAMP||list.length>1){sfx('hit',.6);return true}return false}
 let n=0,miss=0;for(const[i,t]of dmg.slice(0,3)){const m=REPMAT[t];if(!m){continue}if(!takeMats([[m,1]],uc)){miss=m;break}blockDmg.delete(i);n++;const[x,y,z]=bkey(i);burstAt(x+.5,y+.5,z+.5,[160,140,110],4)}
 if(n){crackDirty=true;sfx('hit');addXP(n);const left=dmg.length-n;msg(left?`Opraveno: ${name} – zbývá ${left} ${left<5?'bloky':'bloků'}`:`Opraveno: ${name}`,'g')}
 else if(miss)msg(`Na opravu potřebuješ: ${IT[miss].n}`,'r');return true}

/* ---------- ukládání ---------- */
function buildSave(){return{camp,n:buildNext,b:[...builds.values()].map(b=>[b.id,b.pf,Math.round(b.w*100)/100,b.sx,b.sz,b.y,b.R[0],b.R[1],b.c.flat()])}}
function buildLoad(d){builds.clear();cellBuild.clear();camp=null;buildNext=1;buildSel=null;buildRot=0;if(!d)return;
 if(d.camp&&blk[bi(d.camp.x,d.camp.y,d.camp.z)]===CAMP)camp={x:d.camp.x,y:d.camp.y,z:d.camp.z,st:d.camp.st||{}};buildNext=d.n||1;
 for(const[id,pf,w,sx,sz,y,r0,r1,cf]of d.b||[]){if(!PREFABS[pf])continue;const c=[];for(let k=0;k<cf.length;k+=2){c.push([cf[k],cf[k+1]]);cellBuild.set(cf[k],id)}builds.set(id,{id,pf,w,sx,sz,y,R:[r0,r1],c})}}
