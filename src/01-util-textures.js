'use strict';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(!window.THREE){$('#loading').textContent='Nepodařilo se načíst Three.js – zkus stránku obnovit.';throw new Error('no three')}
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function makeNoise(seed){
 const r=rng(seed),perm=[...Array(256).keys()],p=new Uint8Array(512);
 for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
 for(let i=0;i<512;i++)p[i]=perm[i&255];
 const gr=(h,x,y)=>{const g=h&7,u=g<4?x:y,v=g<4?y:x;return((g&1)?-u:u)+((g&2)?-v:v)};
 const fade=t=>t*t*t*(t*(t*6-15)+10);
 return(x,y)=>{const fx=Math.floor(x),fy=Math.floor(y),X=fx&255,Y=fy&255;x-=fx;y-=fy;const u=fade(x),v=fade(y),a=p[X]+Y,b=p[X+1]+Y;
  return lerp(lerp(gr(p[a],x,y),gr(p[b],x-1,y),u),lerp(gr(p[a+1],x,y-1),gr(p[b+1],x-1,y-1),u),v)};
}
const fbm=(n,x,y,o)=>{let s=0,a=1,f=1,t=0;for(let i=0;i<o;i++){s+=n(x*f,y*f)*a;t+=a;a*=.5;f*=2}return s/t};
const lin=h=>new THREE.Color(h).convertSRGBToLinear();

/* ================= procedurální textury ================= */
const TX=256;
function pnoise(S,cx,cy,seed){const r=rng(seed),L=new Float32Array(cx*cy);for(let i=0;i<L.length;i++)L[i]=r();const o=new Float32Array(S*S);
 for(let y=0;y<S;y++){const fy=y/S*cy,iy=Math.floor(fy);let ty=fy-iy;ty=ty*ty*(3-2*ty);const y0=(iy%cy)*cx,y1=((iy+1)%cy)*cx;
  for(let x=0;x<S;x++){const fx=x/S*cx,ix=Math.floor(fx);let tx=fx-ix;tx=tx*tx*(3-2*tx);const x0=ix%cx,x1=(ix+1)%cx;
   const a=L[y0+x0],b=L[y0+x1],c=L[y1+x0],d=L[y1+x1];o[y*S+x]=a+(b-a)*tx+(c-a)*ty+(a-b-c+d)*tx*ty}}return o}
function nfbm(S,cx,cy,oct,seed){const o=new Float32Array(S*S);let amp=1,tot=0;for(let k=0;k<oct;k++){const n=pnoise(S,cx<<k,cy<<k,seed+k*31);for(let i=0;i<o.length;i++)o[i]+=n[i]*amp;tot+=amp;amp*=.5}for(let i=0;i<o.length;i++)o[i]/=tot;return o}
function mkCanvas(w=TX,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function paint(S,fn){const c=mkCanvas(S),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data;
 for(let i=0,p=0;i<S*S;i++,p+=4){const col=fn(i%S,(i/S)|0,i);d[p]=col[0];d[p+1]=col[1];d[p+2]=col[2];d[p+3]=col[3]===undefined?255:col[3]}g.putImageData(img,0,0);return c}
const mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const rgb=(c,a)=>a===undefined?`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`:`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
function wrapDo(S,x,y,m,fn){const xs=[0],ys=[0];if(x<m)xs.push(S);if(x>S-m)xs.push(-S);if(y<m)ys.push(S);if(y>S-m)ys.push(-S);for(const dx of xs)for(const dy of ys)fn(dx,dy)}
function shade(c,S,n,amt){const g=c.getContext('2d'),img=g.getImageData(0,0,S,S),d=img.data;for(let i=0;i<S*S;i++){const k=1-amt/2+n[i]*amt;d[i*4]*=k;d[i*4+1]*=k;d[i*4+2]*=k}g.putImageData(img,0,0)}
function crackLines(g,S,r,n,col,w){for(let k=0;k<n;k++){let x=r()*S,y=r()*S,a=r()*6.28;g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);for(let s=0;s<14;s++){a+=(r()-.5)*1.2;x+=Math.cos(a)*5;y+=Math.sin(a)*5;g.lineTo(x,y)}g.stroke()}}

const TEXC={};
function genTextures(){
 const S=TX;
 {// tráva
  const n=nfbm(S,4,4,5,11),m=nfbm(S,16,16,3,12);
  const c=paint(S,(x,y,i)=>{let col=mix3([44,66,24],[90,108,44],n[i]);col=mix3(col,[124,114,60],smooth(.6,.8,m[i])*.55);const k=(m[i]-.5)*26;return[col[0]+k,col[1]+k,col[2]+k*.5]});
  const g=c.getContext('2d'),r=rng(13);
  for(let k=0;k<2600;k++){const x=r()*S,y=r()*S,l=4+r()*10,a=-1.57+(r()-.5)*1.2,sh=r(),w=.8+r()*.9;const col=rgb([50+sh*80,78+sh*64,26+sh*34],.75);
   wrapDo(S,x,y,16,(dx,dy)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x+dx+Math.cos(a)*l,y+dy+Math.sin(a)*l);g.stroke()})}
  TEXC.grass=c}
 {// hlína
  const n=nfbm(S,6,6,5,21),m=nfbm(S,32,32,2,22);
  const c=paint(S,(x,y,i)=>{const col=mix3([64,46,32],[120,90,60],n[i]);const k=(m[i]-.5)*36;return[col[0]+k,col[1]+k*.9,col[2]+k*.8]});
  const g=c.getContext('2d'),r=rng(23);
  for(let k=0;k<320;k++){const x=r()*S,y=r()*S,s=1+r()*3.5,v=r()<.5?55+r()*40:125+r()*60;const fs=rgb([v,v*.86,v*.72]);wrapDo(S,x,y,6,(dx,dy)=>{g.fillStyle=fs;g.beginPath();g.ellipse(x+dx,y+dy,s,s*.8,0,0,6.3);g.fill()})}
  TEXC.dirt=c}
 {// skála
  const n=nfbm(S,4,4,6,31),m=nfbm(S,24,24,3,32),l=nfbm(S,8,8,3,33);
  const c=paint(S,(x,y,i)=>{const v=64+n[i]*96+(m[i]-.5)*36;let col=[v,v*.98,v*.94];if(l[i]>.66)col=mix3(col,[92,104,66],Math.min(1,(l[i]-.66)*2.6));return col});
  crackLines(c.getContext('2d'),S,rng(34),26,'rgba(25,25,28,.55)',1.3);TEXC.rock=c}
 {// železná ruda
  const n=nfbm(S,4,4,5,35),m=nfbm(S,12,12,4,36);
  const c=paint(S,(x,y,i)=>{const v=58+n[i]*80;let col=[v,v*.96,v*.92];const vein=1-Math.abs(m[i]-.5)*14;if(vein>0)col=mix3(col,[156,78,36],Math.min(1,vein));if(n[i]>.62)col=mix3(col,[120,62,34],.5);return col});
  TEXC.ore=c}
 {// písek
  const n=nfbm(S,5,5,4,41),m=nfbm(S,64,64,1,42);
  TEXC.sand=paint(S,(x,y,i)=>{const col=mix3([170,150,108],[212,196,150],n[i]);const k=(m[i]-.5)*30;return[col[0]+k,col[1]+k,col[2]+k]})}
 {// asfalt
  const n=nfbm(S,4,4,5,51),m=nfbm(S,64,64,1,52),r=rng(53);
  const c=paint(S,(x,y,i)=>{let v=44+n[i]*34+(m[i]-.5)*26;if(r()<.04)v+=40;return[v,v,v*1.04]});
  const g=c.getContext('2d');crackLines(g,S,r,14,'rgba(12,12,12,.8)',1.4);
  for(let k=0;k<6;k++){g.fillStyle='rgba(90,86,70,.18)';g.beginPath();g.ellipse(r()*S,r()*S,10+r()*30,6+r()*16,r()*3,0,6.3);g.fill()}
  TEXC.asphalt=c}
 {// kůra
  const n=nfbm(S,24,3,4,61),m=nfbm(S,6,6,3,62);
  TEXC.bark=paint(S,(x,y,i)=>{const f=smooth(.35,.55,n[i]);const v=30+f*58+(m[i]-.5)*20;return[v*1.05,v*.82,v*.62]})}
 {// voda (bump)
  const n=nfbm(S,8,8,4,71);TEXC.waterBump=paint(S,(x,y,i)=>{const v=n[i]*255;return[v,v,v]})}
 // listy (karty s průhledností)
 const leafCard=(seed,cols,berries)=>{const c=mkCanvas(128),g=c.getContext('2d'),r=rng(seed);
  g.strokeStyle='rgba(60,44,28,.9)';g.lineWidth=2;g.beginPath();g.moveTo(64,124);g.quadraticCurveTo(58,70,66,10);g.stroke();
  for(let k=0;k<95;k++){const a=r()*6.28,d=Math.sqrt(r())*52,x=64+Math.cos(a)*d*.9,y=64+Math.sin(a)*d,cc=cols[r()*cols.length|0],l=.7+r()*.5;
   g.save();g.translate(x,y);g.rotate(r()*6.28);g.fillStyle=rgb(mix3(cc,[0,0,0],r()*.35));g.beginPath();g.ellipse(0,0,7*l,3.6*l,0,0,6.3);g.fill();g.fillStyle='rgba(255,255,220,.12)';g.beginPath();g.ellipse(-1,-1,4*l,1.6*l,0,0,6.3);g.fill();g.restore()}
  if(berries)for(let k=0;k<18;k++){const x=24+r()*80,y=24+r()*80;g.fillStyle=rgb([150+r()*60,20,30]);g.beginPath();g.arc(x,y,3.2,0,6.3);g.fill();g.fillStyle='rgba(255,200,200,.6)';g.fillRect(x-1.5,y-1.5,1.2,1.2)}
  return c};
 TEXC.leaf=leafCard(81,[[58,92,34],[74,108,40],[46,76,28],[96,118,48]]);
 TEXC.bush=leafCard(82,[[52,86,34],[66,98,40],[40,70,28]],true);
 {// smrková větev
  const c=mkCanvas(128),g=c.getContext('2d'),r=rng(83);
  g.strokeStyle='#3b2c1d';g.lineWidth=3;g.beginPath();g.moveTo(64,128);g.lineTo(64,4);g.stroke();
  for(let y=124;y>6;y-=2.2){const w=(1-Math.abs(y-70)/70)*44+12;for(const s of[-1,1]){const cc=mix3([24,52,30],[48,82,44],r());g.strokeStyle=rgb(cc);g.lineWidth=1.6;g.beginPath();g.moveTo(64,y);g.lineTo(64+s*w*(.7+r()*.3),y-10-r()*8);g.stroke()}}
  for(let k=0;k<30;k++){const y=10+r()*110,s=r()<.5?-1:1,x0=64,len=10+r()*26;g.strokeStyle='#33261a';g.lineWidth=1.2;g.beginPath();g.moveTo(x0,y);g.lineTo(x0+s*len,y-len*.5);g.stroke()}
  TEXC.pine=c}
 {// trs trávy
  const c=mkCanvas(128),g=c.getContext('2d'),r=rng(91);
  for(let k=0;k<44;k++){const x=20+r()*88,h=50+r()*72,b=(r()-.5)*40,cc=mix3([60,88,32],[150,146,80],r()*r());g.fillStyle=rgb(cc);g.beginPath();g.moveTo(x-2.4,128);g.quadraticCurveTo(x+b*.3,128-h*.6,x+b,128-h);g.quadraticCurveTo(x+b*.3+1.5,128-h*.6,x+2.4,128);g.fill()}
  TEXC.tuft=c}
 {// cihly
  const c=mkCanvas(),g=c.getContext('2d'),r=rng(101);g.fillStyle='#9b958a';g.fillRect(0,0,S,S);
  const rows=12,rh=S/rows,bw=S/4;
  for(let row=0;row<rows;row++){const off=row%2?bw/2:0;for(let k=-1;k<5;k++){const v=r();let b=[132+v*46,62+v*26,46+v*20];if(r()<.1)b=b.map(q=>q*.72);g.fillStyle=rgb(b);g.fillRect(k*bw+off+2,row*rh+2,bw-3.5,rh-3.5)}}
  shade(c,S,nfbm(S,6,6,4,102),.5);const g2=c.getContext('2d');for(let k=0;k<5;k++){const x=r()*S;const gr=g2.createLinearGradient(0,0,0,S);gr.addColorStop(0,'rgba(20,18,14,.35)');gr.addColorStop(1,'rgba(20,18,14,0)');g2.fillStyle=gr;g2.fillRect(x,0,8+r()*30,S)}
  TEXC.brick=c}
 {// omítka
  const n=nfbm(S,5,5,5,111),m=nfbm(S,40,2,2,112);
  const c=paint(S,(x,y,i)=>{let col=mix3([150,142,124],[204,196,176],n[i]);const st=smooth(.55,.8,m[i])*(1-y/S)*.5;col=mix3(col,[90,84,70],st);col=mix3(col,[110,96,74],smooth(.75,1,y/S)*.5);return col});
  const g=c.getContext('2d'),r=rng(113);crackLines(g,S,r,8,'rgba(60,56,48,.6)',1);
  for(let k=0;k<2;k++){const x=r()*S*.8,y=r()*S*.8,w=24+r()*36,h=16+r()*24;g.fillStyle='rgba(110,78,60,.35)';g.fillRect(x,y,w,h);g.strokeStyle='rgba(60,50,40,.35)';g.strokeRect(x,y,w,h)}
  TEXC.plaster=c}
 const planks=(seed,dark,horizontal)=>{const n=nfbm(S,48,3,3,seed),m=nfbm(S,4,4,3,seed+1),r=rng(seed+2);const cols=[0,1,2,3].map(()=>[(118+r()*40)*dark,(84+r()*24)*dark,(52+r()*18)*dark]);
  const c=paint(S,(x,y,i)=>{const a=horizontal?y:x,b=horizontal?x:y,j=horizontal?(b*S+a):i;const bd=Math.floor(a/(S/4)),loc=a%(S/4);let col=cols[bd];const gv=(n[horizontal?(x*S+y)%(S*S):i]-.5)*46;col=[col[0]+gv,col[1]+gv*.8,col[2]+gv*.6];if(loc<3)col=col.map(q=>q*.35);col=mix3(col,[60,56,50],smooth(.6,.85,m[i])*.4);return col});
  const g=c.getContext('2d');g.fillStyle='rgba(30,30,30,.8)';for(let k=0;k<4;k++)for(const p of[12,S-12]){const a=k*S/4+S/8;horizontal?g.fillRect(p,a,3,3):g.fillRect(a,p,3,3)}return c};
 TEXC.planks=planks(121,1,false);TEXC.floor=planks(131,.78,true);
 {// střecha
  const c=mkCanvas(),g=c.getContext('2d'),r=rng(141);g.fillStyle='#232120';g.fillRect(0,0,S,S);
  const rh=S/8,bw=S/6;for(let row=0;row<8;row++){const off=row%2?bw/2:0;for(let k=-1;k<7;k++){const v=40+r()*30;g.fillStyle=rgb([v,v*.92,v*.86]);g.fillRect(k*bw+off+1,row*rh,bw-2,rh-2);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(k*bw+off+1,row*rh+rh-6,bw-2,4)}}
  shade(c,S,nfbm(S,5,5,4,142),.5);TEXC.roof=c}
 {// beton
  const n=nfbm(S,6,6,5,151),m=nfbm(S,48,48,1,152);
  const c=paint(S,(x,y,i)=>{let v=104+n[i]*70+(m[i]-.5)*16;if(y%64<2)v-=14;return[v,v,v*.98]});
  const g=c.getContext('2d'),r=rng(153);for(let k=0;k<70;k++){g.fillStyle='rgba(30,30,30,.55)';g.beginPath();g.arc(r()*S,r()*S,.8+r()*1.8,0,6.3);g.fill()}crackLines(g,S,r,5,'rgba(40,40,40,.5)',1);
  TEXC.concrete=c}
 {// kamenná zeď
  const r=rng(161),pts=Array.from({length:22},()=>[r()*S,r()*S,.75+r()*.5]),n=nfbm(S,8,8,4,162);
  TEXC.stonewall=paint(S,(x,y,i)=>{let d1=1e9,d2=1e9,k=0;pts.forEach((p,j)=>{for(const ox of[-S,0,S])for(const oy of[-S,0,S]){const d=Math.hypot(x-p[0]-ox,y-p[1]-oy);if(d<d1){d2=d1;d1=d;k=j}else if(d<d2)d2=d}});
   if(d2-d1<5)return[70+n[i]*30,68+n[i]*28,62+n[i]*24];const b=(86+(k*37%60))*pts[k][2];const v=b+(n[i]-.5)*40-(d2-d1<9?14:0);return[v,v*.97,v*.92]})}
 {// ocel / železobeton
  const n=nfbm(S,6,6,5,171),m=nfbm(S,10,10,4,172);
  const c=paint(S,(x,y,i)=>{let col=[78+n[i]*40,84+n[i]*40,92+n[i]*40];const ru=smooth(.58,.75,m[i]);col=mix3(col,[118,62,30],ru*.85);if(x%128<3||y%128<3)col=col.map(q=>q*.5);return col});
  const g=c.getContext('2d');for(const px of[12,116,140,244])for(const py of[12,116,140,244]){g.fillStyle='#2a2c30';g.beginPath();g.arc(px,py,5,0,6.3);g.fill();g.fillStyle='rgba(200,205,210,.5)';g.beginPath();g.arc(px-1.5,py-1.5,2,0,6.3);g.fill()}
  TEXC.steel=c}
 {// okno
  const c=mkCanvas(),g=c.getContext('2d'),r=rng(181);g.fillStyle='rgba(150,180,196,.32)';g.fillRect(0,0,S,S);
  const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(.3,'rgba(255,255,255,0)');gr.addColorStop(.45,'rgba(255,255,255,.25)');gr.addColorStop(.55,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);
  g.fillStyle='rgba(70,60,40,.35)';for(let k=0;k<40;k++)g.fillRect(r()*S,r()*S,2+r()*6,2+r()*6);
  g.strokeStyle='rgba(230,240,245,.6)';g.lineWidth=1;g.beginPath();const cx=S*.62,cy=S*.4;for(let k=0;k<7;k++){g.moveTo(cx,cy);const a=r()*6.28,l=30+r()*60;g.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l)}g.stroke();
  g.fillStyle='#d8d4c8';g.fillRect(0,0,S,14);g.fillRect(0,S-14,S,14);g.fillRect(0,0,14,S);g.fillRect(S-14,0,14,S);g.fillRect(S/2-5,0,10,S);
  TEXC.glass=c}
 {// bedna
  const c=planks(191,.95,true),g=c.getContext('2d');g.fillStyle='rgba(70,48,26,1)';g.fillRect(0,0,S,22);g.fillRect(0,S-22,S,22);g.fillRect(0,0,22,S);g.fillRect(S-22,0,22,S);
  g.save();g.translate(S/2,S/2);g.rotate(-.785);g.fillRect(-S*.7,-11,S*1.4,22);g.restore();
  g.fillStyle='rgba(20,20,20,.75)';g.font='bold 34px sans-serif';g.textAlign='center';g.fillText('ZÁSOBY',S/2,S/2+64);TEXC.crate=c}
 {// rez (auta)
  const n=nfbm(S,6,6,5,201),m=nfbm(S,14,14,4,202);
  TEXC.rust=paint(S,(x,y,i)=>{let col=[170+n[i]*50,170+n[i]*50,170+n[i]*50];const ru=smooth(.45,.7,m[i]);return mix3(col,[110+n[i]*60,56+n[i]*30,28],ru)})}
 {// kůže zombíka
  const n=nfbm(S,6,6,5,211),m=nfbm(S,20,20,3,212);
  const c=paint(S,(x,y,i)=>{let col=mix3([108,112,90],[170,168,146],n[i]);col=mix3(col,[90,70,78],smooth(.62,.8,m[i])*.6);return col});
  const g=c.getContext('2d'),r=rng(213);crackLines(g,S,r,18,'rgba(70,40,70,.45)',1.2);
  for(let k=0;k<9;k++){const x=r()*S,y=r()*S,s=6+r()*16;wrapDo(S,x,y,30,(dx,dy)=>{g.fillStyle='rgba(90,12,12,.85)';g.beginPath();g.ellipse(x+dx,y+dy,s,s*.6,r()*3,0,6.3);g.fill();g.fillStyle='rgba(30,4,4,.8)';g.beginPath();g.ellipse(x+dx,y+dy,s*.4,s*.25,0,0,6.3);g.fill()})}
  for(let k=0;k<10;k++){const x=r()*S,y=r()*S;g.fillStyle='rgba(100,14,14,.7)';g.fillRect(x,y,2+r()*3,12+r()*40)}
  TEXC.skin=c}
 {// látka
  const n=nfbm(S,5,5,4,221),m=nfbm(S,8,8,4,222);
  const c=paint(S,(x,y,i)=>{let v=150+n[i]*70+((x%4<2)^(y%4<2)?8:-8);let col=[v,v,v];const bl=smooth(.6,.72,m[i]);col=mix3(col,[110,18,16],bl*.9);if(m[i]<.2)col=col.map(q=>q*.45);return col});
  TEXC.cloth=c}
 {// oheň
  const c=mkCanvas(64,128),g=c.getContext('2d');
  const gr=g.createRadialGradient(32,110,4,32,90,60);gr.addColorStop(0,'rgba(255,250,200,1)');gr.addColorStop(.25,'rgba(255,190,60,.95)');gr.addColorStop(.6,'rgba(230,80,10,.6)');gr.addColorStop(1,'rgba(120,20,0,0)');
  g.fillStyle=gr;g.beginPath();g.moveTo(32,4);g.bezierCurveTo(54,50,62,90,48,124);g.lineTo(16,124);g.bezierCurveTo(2,90,10,50,32,4);g.fill();TEXC.fire=c}
 {// dřevěná kostra (průhledná)
  const c=mkCanvas(),g=c.getContext('2d');g.drawImage(TEXC.planks,0,0);const img=g.getImageData(0,0,S,S),d=img.data;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const edge=x<26||y<26||x>S-27||y>S-27,diag=Math.abs(x-y)<16;if(!edge&&!diag)d[(y*S+x)*4+3]=0}g.putImageData(img,0,0);TEXC.frame=c}
 {// kuchyňská skříňka
  const c=mkCanvas(),g=c.getContext('2d');g.drawImage(TEXC.floor,0,0);g.fillStyle='rgba(120,96,70,.35)';g.fillRect(0,0,S,S);
  g.fillStyle='rgba(50,36,24,.85)';g.fillRect(S/2-3,10,6,S-20);g.fillRect(8,8,S-16,6);g.fillRect(8,S-14,S-16,6);g.fillRect(8,8,6,S-16);g.fillRect(S-14,8,6,S-16);
  g.fillStyle='#c9c4b4';g.fillRect(S/2-22,S/2-24,8,48);g.fillRect(S/2+14,S/2-24,8,48);TEXC.cabinet=c}
 {// lednice
  const n=nfbm(S,6,6,4,231),c=paint(S,(x,y,i)=>{const v=196+n[i]*40;let col=[v,v*.99,v*.95];if(n[i]>.66)col=mix3(col,[150,120,80],.5);return col});
  const g=c.getContext('2d');g.fillStyle='rgba(40,40,40,.7)';g.fillRect(0,S*.36,S,5);g.fillStyle='#777';g.fillRect(S-40,40,10,50);g.fillRect(S-40,S*.36+30,10,90);
  crackLines(g,S,rng(232),3,'rgba(90,70,50,.5)',2);TEXC.fridge=c}
 {// dveře
  const c=mkCanvas(),g=c.getContext('2d');g.drawImage(TEXC.planks,0,0);g.fillStyle='rgba(90,60,36,.45)';g.fillRect(0,0,S,S);
  g.strokeStyle='rgba(40,26,14,.9)';g.lineWidth=10;g.strokeRect(30,24,S-60,S*.38);g.strokeRect(30,S*.52,S-60,S*.4);g.fillStyle='#b8a878';g.beginPath();g.arc(S-40,S/2,9,0,6.3);g.fill();TEXC.door=c}
 {// praskliny
  for(let lv=1;lv<=3;lv++){const c=mkCanvas(),g=c.getContext('2d'),r=rng(240+lv);crackLines(g,S,r,lv*7,'rgba(15,12,10,.85)',1.4+lv*.5);for(let k=0;k<lv*12;k++){g.fillStyle='rgba(20,16,12,.6)';g.beginPath();g.arc(r()*S,r()*S,1+r()*4,0,6.3);g.fill()}TEXC['crack'+lv]=c}}
 {// mraky
  const n=nfbm(S,4,4,6,251);TEXC.cloud=paint(S,(x,y,i)=>{const a=smooth(.48,.78,n[i]);return[255,255,255,a*230]})}
 {// spací pytel
  const n=nfbm(S,4,4,4,261);TEXC.bedroll=paint(S,(x,y,i)=>{let v=n[i];let col=[70+v*40,84+v*40,52+v*24];if(y%32<3)col=col.map(q=>q*.6);return col})}

}
