/* ================= SDF modelování (organické modely) ================= */
// Ruka, zombíci a zvěř se „sochají" z hladce spojených tvarů (signed distance field) a na síť se převádí
// stejnou metodou jako terén (surface nets). Normály se počítají přímo z pole, takže povrch je hladký.
// Každý tvar má štítek oblasti (kůže, tričko…) a kost; z toho vzniknou atributy pro materiál a skinning.
function SDF_LIB(){
 const hyp=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c),clampf=(v,a,b)=>v<a?a:v>b?b:v;
 // otočení zadané Eulerem (XYZ) → funkce, která převede bod do lokálních souřadnic tvaru
 function rotInv(rx=0,ry=0,rz=0){if(!rx&&!ry&&!rz)return null;const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).invert().elements;return m}
 const loc=(m,x,y,z,o)=>{if(!m){o[0]=x;o[1]=y;o[2]=z;return o}o[0]=m[0]*x+m[4]*y+m[8]*z;o[1]=m[1]*x+m[5]*y+m[9]*z;o[2]=m[2]*x+m[6]*y+m[10]*z;return o};
 const T=[0,0,0];
 const P={
  // koule
  sph:(x,y,z,r)=>({f:(px,py,pz)=>{const a=px-x,b=py-y,c=pz-z;return Math.sqrt(a*a+b*b+c*c)-r},b:[x-r,y-r,z-r,x+r,y+r,z+r]}),
  // elipsoid (přibližná vzdálenost podle iq)
  ell:(x,y,z,a,b,c,rx,ry,rz)=>{const m=rotInv(rx,ry,rz),R=Math.max(a,b,c);return{f:(px,py,pz)=>{loc(m,px-x,py-y,pz-z,T);const u=T[0]/a,v=T[1]/b,w=T[2]/c,k0=Math.sqrt(u*u+v*v+w*w),u2=u/a,v2=v/b,w2=w/c,k1=Math.sqrt(u2*u2+v2*v2+w2*w2);return k1<1e-9?-Math.min(a,b,c):k0*(k0-1)/k1},b:[x-R,y-R,z-R,x+R,y+R,z+R]}},
  // kužel se zaoblenými konci mezi body A a B s poloměry ra, rb (kosti prstů, končetiny)
  cap:(ax,ay,az,bx,by,bz,ra,rb=ra)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,l2=dx*dx+dy*dy+dz*dz,l=Math.sqrt(l2),rr=ra-rb,a2=l2-rr*rr,il2=1/l2,R=Math.max(ra,rb);
   return{f:(px,py,pz)=>{const yx=px-ax,yy=py-ay,yz=pz-az,y=yx*dx+yy*dy+yz*dz,z=y-l2;const qx=yx*l2-dx*y,qy=yy*l2-dy*y,qz=yz*l2-dz*y,x2=qx*qx+qy*qy+qz*qz,y2=y*y*l2,z2=z*z*l2,k=Math.sign(rr)*rr*rr*x2;
     if(Math.sign(z)*a2*z2>k)return Math.sqrt(x2+z2)*il2-rb;if(Math.sign(y)*a2*y2<k)return Math.sqrt(x2+y2)*il2-ra;return(Math.sqrt(x2*a2*il2)+y*rr)*il2-ra},
    b:[Math.min(ax,bx)-R,Math.min(ay,by)-R,Math.min(az,bz)-R,Math.max(ax,bx)+R,Math.max(ay,by)+R,Math.max(az,bz)+R]}},
  // kvádr se zaoblením r (polovina rozměrů hx,hy,hz), volitelně otočený
  box:(x,y,z,hx,hy,hz,r=0,rx,ry,rz)=>{const m=rotInv(rx,ry,rz),R=hyp(hx,hy,hz)+r;return{f:(px,py,pz)=>{loc(m,px-x,py-y,pz-z,T);const qx=Math.abs(T[0])-hx+r,qy=Math.abs(T[1])-hy+r,qz=Math.abs(T[2])-hz+r;
   return hyp(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-r},b:[x-R,y-R,z-R,x+R,y+R,z+R]}},
  // válec podél osy Y (r, polovina výšky h), zaoblení e, volitelně otočený
  cyl:(x,y,z,r,h,e=0,rx,ry,rz)=>{const m=rotInv(rx,ry,rz),R=hyp(r,h)+e;return{f:(px,py,pz)=>{loc(m,px-x,py-y,pz-z,T);const dx=hyp(T[0],T[2])-r+e,dy=Math.abs(T[1])-h+e;
   return Math.min(Math.max(dx,dy),0)+hyp(Math.max(dx,0),Math.max(dy,0))-e},b:[x-R,y-R,z-R,x+R,y+R,z+R]}},
  // torus v rovině XZ (hlavní poloměr R, tloušťka r)
  tor:(x,y,z,Rm,r,rx,ry,rz)=>{const m=rotInv(rx,ry,rz),B=Rm+r;return{f:(px,py,pz)=>{loc(m,px-x,py-y,pz-z,T);return hyp(hyp(T[0],T[2])-Rm,T[1])-r},b:[x-B,y-B,z-B,x+B,y+B,z+B]}},
 };
 const smin=(a,b,k)=>{if(k<=0)return Math.min(a,b);const h=clampf(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)};
 const smax=(a,b,k)=>-smin(-a,-b,k);
 // sestaví model: items = [{s:tvar, k:hladkost, sub:odečíst, tag:oblast, bone:kost}]
 function model(items,opt={}){
  const it=items.map(o=>({...o,k:o.k||0,bb:o.s.b}));
  const disp=opt.disp||null,dm=opt.dispMax||.02;// šum se počítá jen u povrchu (dál nemůže změnit znaménko)
  const N=it.length,ALL=it.map((_,i)=>i);
  function field(x,y,z,L=ALL){let d=1e9;const n=L.length;
   for(let q=0;q<n;q++){const o=it[L[q]],b=o.bb,m=o.k+.002;
    // rychlé přeskočení tvarů daleko od bodu (vzdálenost k obalovému kvádru je dolní mez)
    let ex=b[0]-x;if(ex<x-b[3])ex=x-b[3];if(ex<0)ex=0;let ey=b[1]-y;if(ey<y-b[4])ey=y-b[4];if(ey<0)ey=0;let ez=b[2]-z;if(ez<z-b[5])ez=z-b[5];if(ez<0)ez=0;const bd=Math.sqrt(ex*ex+ey*ey+ez*ez);
    if(o.sub){if(bd>m)continue;d=smax(d,-o.s.f(x,y,z),o.k)}
    else if(o.int){d=smax(d,o.s.f(x,y,z),o.k)}
    else{if(bd>d+m)continue;d=smin(d,o.s.f(x,y,z),o.k)}}
   return disp&&d<dm&&d>-dm?d+disp(x,y,z):d}
  // seznam tvarů, jejichž obal je blíž než marg k zadanému kvádru (pro rychlé vyhodnocení v bloku mřížky)
  function listFor(b0,b1,b2,b3,b4,b5,marg,wide){const L=[];for(let i=0;i<N;i++){const o=it[i],b=o.bb;if(wide&&(o.sub||o.int||o.tag===undefined&&o.bone===undefined))continue;
    const dx=Math.max(b[0]-b3,0,b0-b[3]),dy=Math.max(b[1]-b4,0,b1-b[4]),dz=Math.max(b[2]-b5,0,b2-b[5]);if(Math.sqrt(dx*dx+dy*dy+dz*dz)<=marg+(wide?0:o.k))L.push(i)}return L}
  return{field,items:it,listFor,
   bbox(){const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const o of it)if(!o.sub&&!o.int)for(let i=0;i<3;i++){b[i]=Math.min(b[i],o.bb[i]-o.k);b[i+3]=Math.max(b[i+3],o.bb[i+3]+o.k)}return b},
   // nejbližší tvar (pro štítek oblasti a váhy kostí)
   near(x,y,z,L=ALL){let best=null,bd=1e9;for(const i of L){const o=it[i];if(o.sub||o.int||o.tag===undefined&&o.bone===undefined)continue;const d=o.s.f(x,y,z);if(d<bd){bd=d;best=o}}return best},
   boneD(x,y,z,nb,L=ALL){const r=new Float32Array(nb).fill(1e9);for(const i of L){const o=it[i];if(o.sub||o.int||o.bone===undefined)continue;const d=o.s.f(x,y,z);if(d<r[o.bone])r[o.bone]=d}return r}};
 }
 // surface nets: pole → BufferGeometry (pozice, normály, oblast 'tag', případně skinIndex/skinWeight)
 function meshData(m,cell,opt={}){
  const bb=m.bbox(),pad=cell*2;const x0=bb[0]-pad,y0=bb[1]-pad,z0=bb[2]-pad;
  const nx=Math.ceil((bb[3]-bb[0]+2*pad)/cell)+1,ny=Math.ceil((bb[4]-bb[1]+2*pad)/cell)+1,nz=Math.ceil((bb[5]-bb[2]+2*pad)/cell)+1;
  const F=new Float32Array(nx*ny*nz),id=(i,j,k)=>(k*ny+j)*nx+i;
  // dvě úrovně: hrubá mřížka (krok S buněk) a jemné vzorkování jen tam, kde může ležet povrch (pole je ~1-lipschitzovské)
  const S=4,cx=Math.ceil((nx-1)/S)+1,cy=Math.ceil((ny-1)/S)+1,cz=Math.ceil((nz-1)/S)+1,Cg=new Float32Array(cx*cy*cz),cid=(i,j,k)=>(k*cy+j)*cx+i;
  for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0;i<cx;i++)Cg[cid(i,j,k)]=m.field(x0+i*S*cell,y0+j*S*cell,z0+k*S*cell);
  const lim=S*cell*.9*(opt.lip||1);
  const BL=new Array((cx-1)*(cy-1)*(cz-1)),BW=new Array(BL.length),bid=(I,J,K)=>(K*(cy-1)+J)*(cx-1)+I,bs=S*cell,wm=opt.wide||.1;
  for(let K=0;K<cz-1;K++)for(let J=0;J<cy-1;J++)for(let I=0;I<cx-1;I++){let mn=1e9,sg=0;for(let c=0;c<8;c++){const v=Cg[cid(I+(c&1),J+(c>>1&1),K+(c>>2&1))];mn=Math.min(mn,Math.abs(v));sg+=v<0?1:0}
   const far=mn>lim&&(sg===0||sg===8),fill=sg===8?-1:1;
   const bx0=x0+I*bs,by0=y0+J*bs,bz0=z0+K*bs;let L=null;
   if(!far){L=m.listFor(bx0,by0,bz0,bx0+bs,by0+bs,bz0+bs,cell*2.5*(opt.lip||1)+.002);const b=bid(I,J,K);BL[b]=L;BW[b]=m.listFor(bx0,by0,bz0,bx0+bs,by0+bs,bz0+bs,wm,true)}
   for(let k=K*S;k<=Math.min(nz-1,K*S+S);k++)for(let j=J*S;j<=Math.min(ny-1,J*S+S);j++)for(let i=I*S;i<=Math.min(nx-1,I*S+S);i++){const q=id(i,j,k);if(F[q]!==0)continue;F[q]=far?fill*lim:m.field(x0+i*cell,y0+j*cell,z0+k*cell,L)||1e-7}}
  const blkOf=(x,y,z)=>{const I=Math.min(cx-2,Math.max(0,Math.floor((x-x0)/bs))),J=Math.min(cy-2,Math.max(0,Math.floor((y-y0)/bs))),K=Math.min(cz-2,Math.max(0,Math.floor((z-z0)/bs)));return bid(I,J,K)};
  const V=new Int32Array(nx*ny*nz).fill(-1),pos=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],C=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],cv=new Float32Array(8);
  const OF=C.map(([a,b,c])=>(c*ny+b)*nx+a);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++){let base=id(0,j,k);for(let i=0;i<nx-1;i++,base++){let neg=0;for(let c=0;c<8;c++){const v=F[base+OF[c]];cv[c]=v;if(v<0)neg++}
   if(neg===0||neg===8)continue;let sx=0,sy=0,sz=0,n=0;
   for(const[a,b]of E){const va=cv[a],vb=cv[b];if((va<0)===(vb<0))continue;const t=va/(va-vb);sx+=C[a][0]+(C[b][0]-C[a][0])*t;sy+=C[a][1]+(C[b][1]-C[a][1])*t;sz+=C[a][2]+(C[b][2]-C[a][2])*t;n++}
   V[base]=pos.length/3;pos.push(x0+(i+sx/n)*cell,y0+(j+sy/n)*cell,z0+(k+sz/n)*cell)}}
  const idx=[];
  const sX=1,sY=nx,sZ=nx*ny;
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++){let c0=id(1,j,k);for(let i=1;i<nx-1;i++,c0++){const a=F[c0];
   if((a<0)===(F[c0+sX]<0)&&(a<0)===(F[c0+sY]<0)&&(a<0)===(F[c0+sZ]<0))continue;
   for(let ax=0;ax<3;ax++){const b=ax===0?F[c0+sX]:ax===1?F[c0+sY]:F[c0+sZ];if((a<0)===(b<0))continue;
    let q;if(ax===0)q=[id(i,j-1,k-1),id(i,j,k-1),id(i,j,k),id(i,j-1,k)];else if(ax===1)q=[id(i-1,j,k-1),id(i,j,k-1),id(i,j,k),id(i-1,j,k)];else q=[id(i-1,j-1,k),id(i,j-1,k),id(i,j,k),id(i-1,j,k)];
    const v=q.map(c=>V[c]);if(v.some(c=>c<0))continue;if((a<0)!==(ax===1))idx.push(v[0],v[1],v[2],v[0],v[2],v[3]);else idx.push(v[0],v[2],v[1],v[0],v[3],v[2])}}}
  const nv=pos.length/3,nrm=new Float32Array(nv*3),tag=new Float32Array(nv),ao=new Float32Array(nv),e=cell*.5;
  const nb=opt.bones||0,si=nb?new Uint16Array(nv*4):null,sw=nb?new Float32Array(nv*4):null,blend=opt.blend||.03;
  for(let v=0;v<nv;v++){const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],b=blkOf(x,y,z),L=BL[b]||undefined,LW=BW[b]||undefined;
   let gx=m.field(x+e,y,z,L)-m.field(x-e,y,z,L),gy=m.field(x,y+e,z,L)-m.field(x,y-e,z,L),gz=m.field(x,y,z+e,L)-m.field(x,y,z-e,L);const l=hyp(gx,gy,gz)||1;nrm[v*3]=gx/l;nrm[v*3+1]=gy/l;nrm[v*3+2]=gz/l;
   {const st=opt.ao||cell*3;let oc=0,sc=1;const nx_=nrm[v*3],ny_=nrm[v*3+1],nz_=nrm[v*3+2];
    for(let q=1;q<=5;q++){const h=st*q;oc+=(h-m.field(x+nx_*h,y+ny_*h,z+nz_*h,LW))*sc;sc*=.6}ao[v]=Math.max(.25,Math.min(1,1-oc*1.6/st/2.4))}
   if(opt.paint)tag[v]=opt.paint(x,y,z,m,LW);else{const o=m.near(x,y,z,LW);tag[v]=o&&o.tag!==undefined?o.tag:0}
   if(nb){// váhy kostí: měkké minimum přes vzdálenosti k tvarům jednotlivých kostí
    const bd=m.boneD(x,y,z,nb,LW);let mn=1e9;for(const d of bd)mn=Math.min(mn,d);const w=[];for(let b=0;b<nb;b++)if(bd[b]<mn+blend*3)w.push([b,Math.exp(-(bd[b]-mn)/blend)]);
    w.sort((p,q)=>q[1]-p[1]);let s=0;for(let q=0;q<4&&q<w.length;q++)s+=w[q][1];for(let q=0;q<4;q++){si[v*4+q]=q<w.length?w[q][0]:0;sw[v*4+q]=q<w.length?w[q][1]/s:0}}}
  return{pos:new Float32Array(pos),nrm,tag,ao,si,sw,idx:nv>65535?new Uint32Array(idx):new Uint16Array(idx)}}
 function toGeo(d){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(d.nrm,3));g.setAttribute('tag',new THREE.BufferAttribute(d.tag,1));g.setAttribute('ao',new THREE.BufferAttribute(d.ao,1));
  if(d.si){g.setAttribute('skinIndex',new THREE.BufferAttribute(d.si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(d.sw,4))}
  g.setIndex(new THREE.BufferAttribute(d.idx,1));g.computeBoundingSphere();g.computeBoundingBox();return g}
 return{...P,smin,smax,model,meshData,mesh:(m,cell,opt)=>toGeo(meshData(m,cell,opt))};
}
const SDF=SDF_LIB();
// hodnotový šum pro vrásky a nerovnosti (rychlý, deterministický)
function VNOISE_LIB(){const p=new Uint8Array(512);let s=1234567;for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<256;i++)p[i+256]=p[i];
 const h=(x,y,z)=>p[p[p[x&255]+(y&255)]+(z&255)]/255,f=t=>t*t*(3-2*t);
 return(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=f(x-X),v=f(y-Y),w=f(z-Z),L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(h(X,Y,Z),h(X+1,Y,Z),u),L(h(X,Y+1,Z),h(X+1,Y+1,Z),u),v),L(L(h(X,Y,Z+1),h(X+1,Y,Z+1),u),L(h(X,Y+1,Z+1),h(X+1,Y+1,Z+1),u),v),w)*2-1}}
const vnoise3=VNOISE_LIB();
// triplanární mapování textury v souřadnicích objektu (modely z SDF nemají UV) – vloží se do onBeforeCompile
// tags: pole [textura, barva, měřítko] pro oblasti 0..n; mezi oblastmi se nepřechází (štítek je celé číslo)
function triplanarMat(base,regions,o={}){
 const m=base;const U={};regions.forEach((r,i)=>{U['tT'+i]={value:r.map};U['tC'+i]={value:new THREE.Color(r.color??0xffffff)};U['tS'+i]={value:r.scale||4};U['tR'+i]={value:r.rough??.85}});
 m.userData.tri=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);const n=regions.length;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float tag;attribute float ao;varying float vTag;varying float vAO;varying vec3 vOP;varying vec3 vON;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvTag=tag;vAO=ao;vOP=position;vON=normal;');
  let fs='';for(let i=0;i<n;i++)fs+=`uniform sampler2D tT${i};uniform vec3 tC${i};uniform float tS${i};uniform float tR${i};`;
  let pick='';for(let i=0;i<n;i++)pick+=`${i?'else ':''}if(vTag<${i}.5){tc=tri(tT${i},vOP*tS${i},bw)*tC${i};rgh=tR${i};}`;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vTag;varying float vAO;varying vec3 vOP;varying vec3 vON;${fs}
vec3 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}`)
   .replace('#include <map_fragment>',`vec3 bw=pow(abs(normalize(vON)),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 tc=vec3(1.);float rgh=.85;${pick}
diffuseColor.rgb*=pow(tc,vec3(2.2))*vAO;`);
  if(sh.fragmentShader.includes('#include <roughnessmap_fragment>'))sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*rgh;');
  if(o.frag)sh.fragmentShader=o.frag(sh.fragmentShader)};
 m.customProgramCacheKey=()=>'tri'+regions.length+(o.key||'');
 return m}

// ---- fronta modelů: generují se paralelně ve Web Workerech hned po načtení stránky ----
// Úloha = {fn:'název modelové funkce', args, cell, opt, paint:{fn,args}}. Modelové funkce se do workeru předají jako zdrojový text,
// proto smí používat jen THREE, SDF, vnoise3 a konstanty z SDFQ.consts. Bez Workerů se spočítá vše na hlavním vlákně.
const SDFQ={fns:{},consts:{},jobs:[],geo:{},ready:null,ms:0,
 fn(...fs){for(const f of fs)this.fns[f.name]=f},
 add(key,spec){this.jobs.push({key,spec})},
 build(spec,F){const m=F[spec.fn](...spec.args),opt={...spec.opt};if(spec.paint)opt.paint=F[spec.paint.fn](...spec.paint.args);return SDF.meshData(m,spec.cell,opt)},
 start(){const t0=performance.now();const jobs=this.jobs.slice().sort((a,b)=>(b.spec.cost||1)-(a.spec.cost||1));
  const done=(k,d)=>{this.geo[k]=d.idx?SDF_toGeo(d):d};
  const local=()=>{for(const j of jobs)if(!this.geo[j.key])done(j.key,this.build(j.spec,this.fns));this.ms=performance.now()-t0};
  let url=null;try{const tsrc=document.querySelector('script[src*="three"]');
   const src=`importScripts(${JSON.stringify(tsrc?tsrc.src:'')});\n${SDF_LIB};\n${VNOISE_LIB};\nconst SDF=SDF_LIB(),vnoise3=VNOISE_LIB();\n`+
    Object.entries(this.consts).map(([k,v])=>`const ${k}=${JSON.stringify(v)};`).join('')+Object.values(this.fns).map(f=>f.toString()).join('\n')+
    `\nconst F={${Object.keys(this.fns).join(',')}};const build=${this.build.toString().replace(/^build/,'function')};
onmessage=e=>{const d=build(e.data.spec,F);postMessage({key:e.data.key,d},[d.pos.buffer,d.nrm.buffer,d.tag.buffer,d.ao.buffer,d.idx.buffer].concat(d.si?[d.si.buffer,d.sw.buffer]:[]))}`;
   url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))}catch(e){url=null}
  this.ready=new Promise(res=>{
   if(!url||typeof Worker==='undefined'){local();return res()}
   const n=Math.max(1,Math.min(6,(navigator.hardwareConcurrency||4)-1));let next=0,left=jobs.length,failed=false;
   const fin=()=>{this.ms=performance.now()-t0;res()};
   for(let w=0;w<Math.min(n,jobs.length);w++){let wk;try{wk=new Worker(url)}catch(e){failed=true;break}
    const feed=()=>{if(next<jobs.length){const j=jobs[next++];wk.postMessage(j)}else wk.terminate()};
    wk.onmessage=e=>{done(e.data.key,e.data.d);feed();if(--left===0)fin()};
    wk.onerror=e=>{e.preventDefault();wk.terminate();if(!failed){failed=true;console.warn('SDF worker selhal, počítám na hlavním vlákně:',e.message);local();fin()}};
    feed()}
   if(failed&&!Object.keys(this.geo).length){local();fin()}});
  return this.ready},
 get(k){return this.geo[k]}};
const SDF_toGeo=d=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(d.nrm,3));g.setAttribute('tag',new THREE.BufferAttribute(d.tag,1));g.setAttribute('ao',new THREE.BufferAttribute(d.ao,1));
 if(d.si){g.setAttribute('skinIndex',new THREE.BufferAttribute(d.si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(d.sw,4))}g.setIndex(new THREE.BufferAttribute(d.idx,1));g.computeBoundingSphere();g.computeBoundingBox();return g};
