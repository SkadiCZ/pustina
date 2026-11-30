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
const TX=512,TK=TX/256;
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
// praskliny: lomená čára, kreslí se i přes okraj (bezešvé)
function crackLines(g,S,r,n,col,w,len=14){const st=S/51;for(let k=0;k<n;k++){let x=r()*S,y=r()*S,a=r()*6.28;const pts=[[x,y]];for(let s=0;s<len;s++){a+=(r()-.5)*1.2;x+=Math.cos(a)*st;y+=Math.sin(a)*st;pts.push([x,y])}
 g.strokeStyle=col;g.lineWidth=w*S/256;g.lineJoin='round';for(const ox of[-S,0,S])for(const oy of[-S,0,S]){g.beginPath();g.moveTo(pts[0][0]+ox,pts[0][1]+oy);for(const p of pts)g.lineTo(p[0]+ox,p[1]+oy);g.stroke()}}}
// Voronoi na mřížce (bezešvé): id buňky a vzdálenost k hraně
function voronoi(S,cells,seed,jit=.7){const r=rng(seed),P=[];for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)P.push([(i+.5+(r()-.5)*jit)*S/cells,(j+.5+(r()-.5)*jit)*S/cells,r()]);
 const id=new Int32Array(S*S),e=new Float32Array(S*S),c=S/cells;
 for(let y=0;y<S;y++){const cy=Math.floor(y/c);for(let x=0;x<S;x++){const cx=Math.floor(x/c);let d1=1e18,d2=1e18,k=0;
  for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){let gx=cx+ox,gy=cy+oy,sx=0,sy=0;if(gx<0){gx+=cells;sx=-S}else if(gx>=cells){gx-=cells;sx=S}if(gy<0){gy+=cells;sy=-S}else if(gy>=cells){gy-=cells;sy=S}
   const q=gy*cells+gx,p=P[q],dx=x-p[0]-sx,dy=y-p[1]-sy,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;k=q}else if(d<d2)d2=d}
  const i=y*S+x;id[i]=k;e[i]=(Math.sqrt(d2)-Math.sqrt(d1))/2}}return{id,e,P}}
// svislé šmouhy (zatékání, rez, saze)
function streaks(g,S,r,n,col,a0,wMin,wMax,fromTop=true){for(let k=0;k<n;k++){const x=r()*S,w=(wMin+r()*(wMax-wMin))*S/256,y0=fromTop?0:r()*S*.7,h=(.3+r()*.7)*S;
 const gr=g.createLinearGradient(0,y0,0,y0+h);gr.addColorStop(0,rgb(col,a0*(.5+r()*.5)));gr.addColorStop(1,rgb(col,0));g.fillStyle=gr;wrapDo(S,x,0,w,(dx)=>g.fillRect(x+dx,y0,w,h))}}
function blot(g,S,x,y,rx,ry,col,a){wrapDo(S,x,y,Math.max(rx,ry)*1.2,(dx,dy)=>{const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,Math.max(rx,ry));gr.addColorStop(0,rgb(col,a));gr.addColorStop(1,rgb(col,0));g.fillStyle=gr;g.beginPath();g.ellipse(x+dx,y+dy,rx,ry,0,0,6.3);g.fill()})}

const TEXC={};
function genTextures(){
 const S=TX,K=TK;
 {// tráva: barevné skvrny, suché ostrůvky, prosvítající hlína a tisíce stébel
  const n=nfbm(S,4,4,5,11),m=nfbm(S,12,12,4,12),d=nfbm(S,6,6,4,14);
  const c=paint(S,(x,y,i)=>{let col=mix3([34,54,20],[82,100,38],n[i]);col=mix3(col,[128,116,60],smooth(.58,.8,m[i])*.6);col=mix3(col,[78,62,42],smooth(.7,.86,d[i])*.75);const k=(m[i]-.5)*18;return[col[0]+k,col[1]+k,col[2]+k*.5]});
  const g=c.getContext('2d'),r=rng(13);
  for(let k=0;k<500;k++){const x=r()*S,y=r()*S;blot(g,S,x,y,(3+r()*6)*K,(2+r()*4)*K,[20,30,12],.35)}
  for(let k=0;k<11000;k++){const x=r()*S,y=r()*S,dry=m[(y|0)*S+(x|0)],l=(5+r()*15)*K,a=-1.57+(r()-.5)*1.4,sh=r(),w=(.6+r()*.9)*K,bend=(r()-.5)*4*K;
   const col=mix3([36+sh*72,64+sh*70,20+sh*30],[156,142,82],smooth(.55,.82,dry)*r()),al=.5+r()*.4,ex=Math.cos(a)*l,ey=Math.sin(a)*l;
   wrapDo(S,x,y,22*K,(dx,dy)=>{g.strokeStyle=rgb(col,al);g.lineWidth=w;g.beginPath();g.moveTo(x+dx,y+dy);g.quadraticCurveTo(x+dx+ex*.5+bend,y+dy+ey*.5,x+dx+ex+bend*1.5,y+dy+ey);g.stroke()})}
  TEXC.grass=c}
 {// hlína: vlhké skvrny, kamínky se stínem, kořínky
  const n=nfbm(S,6,6,5,21),m=nfbm(S,40,40,2,22),w=nfbm(S,3,3,3,24);
  const c=paint(S,(x,y,i)=>{let col=mix3([54,40,28],[118,88,58],n[i]);const k=(m[i]-.5)*34;col=[col[0]+k,col[1]+k*.9,col[2]+k*.8];const wet=smooth(.55,.75,w[i])*.3;return col.map(q=>q*(1-wet))});
  const g=c.getContext('2d'),r=rng(23);
  crackLines(g,S,r,24,'rgba(38,26,16,.55)',.8,10);
  for(let k=0;k<900;k++){const x=r()*S,y=r()*S,s=(.8+r()*r()*5)*K,v=r()<.5?60+r()*40:120+r()*70,ell=.6+r()*.4,rot=r()*3;
   wrapDo(S,x,y,8*K,(dx,dy)=>{g.fillStyle='rgba(20,14,8,.45)';g.beginPath();g.ellipse(x+dx+s*.25,y+dy+s*.3,s,s*ell,rot,0,6.3);g.fill();
    const gr=g.createRadialGradient(x+dx-s*.3,y+dy-s*.3,0,x+dx,y+dy,s);gr.addColorStop(0,rgb([v*1.25,v*1.12,v*.98]));gr.addColorStop(1,rgb([v*.8,v*.7,v*.6]));g.fillStyle=gr;g.beginPath();g.ellipse(x+dx,y+dy,s,s*ell,rot,0,6.3);g.fill()})}
  TEXC.dirt=c}
 {// skála: vrstvy, praskliny se světlou hranou, lišejník
  const n=nfbm(S,4,4,6,31),m=nfbm(S,24,24,3,32),l=nfbm(S,8,8,3,33),st=nfbm(S,3,3,3,35),f=nfbm(S,64,64,1,36);
  const c=paint(S,(x,y,i)=>{const band=.5+.5*Math.sin((y/S*7+st[i]*2.4)*6.283);let v=58+n[i]*104+(m[i]-.5)*30+(f[i]-.5)*18;v*=.93+.07*band;let col=[v*1.02,v*.98,v*.92];
   if(l[i]>.64){const t=Math.min(1,(l[i]-.64)*3);col=mix3(col,f[i]>.5?[150,146,96]:[88,100,60],t*.8)}return col});
  const g=c.getContext('2d'),r=rng(34),r2=rng(34);
  crackLines(g,S,r,30,'rgba(22,22,24,.6)',1.4);g.save();g.translate(1.2*K,1.2*K);crackLines(g,S,r2,30,'rgba(230,226,215,.12)',1);g.restore();
  TEXC.rock=c}
 {// železná ruda
  const n=nfbm(S,4,4,5,35),m=nfbm(S,12,12,4,36);
  const c=paint(S,(x,y,i)=>{const v=58+n[i]*80;let col=[v,v*.96,v*.92];const vein=1-Math.abs(m[i]-.5)*14;if(vein>0)col=mix3(col,[156,78,36],Math.min(1,vein));if(n[i]>.62)col=mix3(col,[120,62,34],.5);return col});
  crackLines(c.getContext('2d'),S,rng(37),14,'rgba(25,20,18,.5)',1.2);TEXC.ore=c}
 {// písek: vlnky od větru a zrnka
  const n=nfbm(S,5,5,4,41),m=nfbm(S,128,128,1,42),w=nfbm(S,4,4,3,43);
  const c=paint(S,(x,y,i)=>{const rip=Math.sin((x/S*12+w[i]*3)*6.283)*.5+.5;const col=mix3([164,144,104],[214,198,152],n[i]);const k=(m[i]-.5)*34+(rip-.5)*14;return[col[0]+k,col[1]+k,col[2]+k*.9]});
  const g=c.getContext('2d'),r=rng(44);for(let k=0;k<160;k++){const x=r()*S,y=r()*S,s=(1+r()*2)*K;g.fillStyle=rgb([90+r()*60,80+r()*50,60+r()*40]);g.beginPath();g.arc(x,y,s,0,6.3);g.fill()}
  TEXC.sand=c}
 {// asfalt: kamenivo, síť „krokodýlích" prasklin, mastné skvrny a záplaty
  const n=nfbm(S,4,4,5,51),m=nfbm(S,128,128,1,52),r=rng(53),cm=nfbm(S,3,3,3,54),vo=voronoi(S,7,55,.9);
  const c=paint(S,(x,y,i)=>{let v=40+n[i]*30+(m[i]-.5)*24;const q=r();if(q<.05)v+=30+r()*40;else if(q<.1)v-=12;
   if(vo.e[i]<.8*K&&cm[i]>.63)v*=.45;return[v,v,v*1.04]});
  const g=c.getContext('2d');crackLines(g,S,r,9,'rgba(10,10,10,.8)',1.2,18);
  for(let k=0;k<7;k++)blot(g,S,r()*S,r()*S,(12+r()*34)*K,(8+r()*20)*K,[16,14,12],.45);
  for(let k=0;k<2;k++){const x=r()*S,y=r()*S,w=(40+r()*60)*K,h=(30+r()*40)*K;g.fillStyle='rgba(22,22,24,.55)';wrapDo(S,x,y,w+h,(dx,dy)=>{g.fillRect(x+dx,y+dy,w,h)})}
  for(let k=0;k<5;k++)blot(g,S,r()*S,r()*S,(10+r()*20)*K,(10+r()*20)*K,[110,104,86],.18);
  TEXC.asphalt=c}
 {// kůra: hluboké svislé brázdy, destičky, mech
  const n=nfbm(S,18,2,4,61),m=nfbm(S,6,6,3,62),f=nfbm(S,40,5,3,63),mo=nfbm(S,4,4,3,64);
  TEXC.bark=paint(S,(x,y,i)=>{const ridge=smooth(.32,.62,n[i]+(f[i]-.5)*.45);let v=18+ridge*72+(m[i]-.5)*22;let col=[v*1.06,v*.8,v*.6];if(ridge<.12)col=col.map(q=>q*.55);
   const moss=smooth(.6,.75,mo[i])*(1-ridge*.6);col=mix3(col,[58,76,32],moss*.7);return col})}
 {// voda (bump)
  const n=nfbm(S,8,8,4,71);TEXC.waterBump=paint(S,(x,y,i)=>{const v=n[i]*255;return[v,v,v]})}
 // listy (karty s průhledností)
 const leafCard=(seed,cols,berries)=>{const c=mkCanvas(256),g=c.getContext('2d'),r=rng(seed);g.scale(2,2);
  g.strokeStyle='rgba(60,44,28,.9)';g.lineWidth=2;g.beginPath();g.moveTo(64,124);g.quadraticCurveTo(58,70,66,10);g.stroke();
  for(let k=0;k<6;k++){const y=100-k*15;g.lineWidth=1.2;g.beginPath();g.moveTo(63,y);g.lineTo(63+(k%2?1:-1)*(20+r()*14),y-14);g.stroke()}
  for(let k=0;k<120;k++){const a=r()*6.28,d=Math.sqrt(r())*52,x=64+Math.cos(a)*d*.9,y=64+Math.sin(a)*d,cc=cols[r()*cols.length|0],l=.7+r()*.5;
   g.save();g.translate(x,y);g.rotate(r()*6.28);g.fillStyle=rgb(mix3(cc,[0,0,0],r()*.35));g.beginPath();g.moveTo(-8*l,0);g.quadraticCurveTo(0,-4.2*l,8*l,0);g.quadraticCurveTo(0,4.2*l,-8*l,0);g.fill();
   g.strokeStyle='rgba(20,30,10,.35)';g.lineWidth=.5;g.beginPath();g.moveTo(-7*l,0);g.lineTo(7*l,0);g.stroke();g.fillStyle='rgba(255,255,220,.13)';g.beginPath();g.ellipse(-1,-1.2,4*l,1.4*l,0,0,6.3);g.fill();g.restore()}
  if(berries)for(let k=0;k<18;k++){const x=24+r()*80,y=24+r()*80;g.fillStyle=rgb([150+r()*60,20,30]);g.beginPath();g.arc(x,y,3.2,0,6.3);g.fill();g.fillStyle='rgba(255,200,200,.6)';g.fillRect(x-1.5,y-1.5,1.2,1.2)}
  return c};
 TEXC.leaf=leafCard(81,[[58,92,34],[74,108,40],[46,76,28],[96,118,48]]);
 TEXC.bush=leafCard(82,[[52,86,34],[66,98,40],[40,70,28]],true);
 {// smrková větev: hlavní větvička, boční výhony a husté jehličí (tmavé uvnitř, světlejší konečky), obrys se zužuje ke špičce
  const N=512,c=mkCanvas(N),g=c.getContext('2d'),r=rng(83);g.scale(N/128,N/128);g.lineCap='round';
  const needle=(x,y,a,l,cc)=>{g.strokeStyle=rgb(cc);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()};
  const twig=(x0,y0,ang,len,w,depth)=>{const x1=x0+Math.cos(ang)*len,y1=y0+Math.sin(ang)*len;g.strokeStyle=depth?'#4a3622':'#3a2a1a';g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
   const n=Math.floor(len*2.6);for(let i=0;i<n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,fade=1-t*.35;for(const s of[-1,1]){const a=ang+s*(.9+r()*.5)-.25*s,l=(3.2+r()*2.4)*fade*(depth?.85:1);
     needle(x,y,a,l,mix3([20,40,22],[54,86,44],Math.min(1,t*.6+r()*.5)))}}
   // světlé nové výhony na koncích
   g.lineWidth=.7;for(let i=0;i<10;i++){const a=ang+(r()-.5)*2.2,l=2+r()*2.5;needle(x1,y1,a,l,mix3([70,110,50],[110,140,70],r()))}
   if(depth<1)for(let k=0;k<5;k++){const t=.2+k*.15+r()*.05,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,s=k%2?1:-1;twig(x,y,ang+s*(.7+r()*.3),len*(.42-.04*k)*(1-t*.3),w*.55,depth+1)}};
  g.lineWidth=.8;twig(64,126,-Math.PI/2,118,2.2,0);
  TEXC.pine=c}
 {// trs suché trávy (laděný k fotce trávy): světlá stébla s pár zelenými, tmavší jen u země
  const c=mkCanvas(256),g=c.getContext('2d'),r=rng(91);g.scale(2,2);
  for(let k=0;k<70;k++){const x=16+r()*96,h=44+r()*78,b=(r()-.5)*46,dry=r(),cc=dry<.62?mix3([150,136,78],[196,180,118],r()):mix3([82,104,46],[120,134,62],r());
   const gr=g.createLinearGradient(0,128,0,128-h);gr.addColorStop(0,rgb(mix3(cc,[40,34,20],.45)));gr.addColorStop(.35,rgb(cc));gr.addColorStop(1,rgb(mix3(cc,[230,220,170],.25)));g.fillStyle=gr;
   const w=.9+r()*1.1;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x+b*.3,128-h*.6,x+b,128-h);g.quadraticCurveTo(x+b*.3+w*.6,128-h*.6,x+w,128);g.fill()}
  TEXC.tuft=c}
 {// cihly: každá cihla vlastní odstín a zrno, otlučené hrany, zapuštěná malta, saze, výkvěty
  const rows=14,rh=S/rows,bw=S/4,mo=2.2*K,n=nfbm(S,16,16,4,102),f=nfbm(S,96,96,1,103),e=nfbm(S,24,24,2,104),r=rng(101);
  const BC=[];for(let k=0;k<rows*6;k++){const v=r();let b=[128+v*50,58+v*28,42+v*20];if(r()<.12)b=b.map(q=>q*.68);if(r()<.08)b=[b[0]*.9,b[1]*1.05,b[2]*1.1];BC.push(b)}
  const c=paint(S,(x,y,i)=>{const row=Math.floor(y/rh),off=row%2?bw/2:0,xx=(x-off+S)%S,col=Math.floor(xx/bw),lx=xx-col*bw,ly=y-row*rh;
   const ed=Math.min(lx,bw-lx,ly,rh-ly)-mo-(e[i]-.5)*4*K;
   if(ed<0){const v=104+f[i]*34+(n[i]-.5)*20;return[v,v*.97,v*.9].map(q=>q*(ed<-1.5*K?.78:.9))}
   const b=BC[(row*6+col)%BC.length],t=(n[i]-.5)*34+(f[i]-.5)*26,edge=ed<1.6*K?.86:1;return[(b[0]+t)*edge,(b[1]+t*.7)*edge,(b[2]+t*.6)*edge]});
  const g=c.getContext('2d');streaks(g,S,r,6,[20,18,14],.4,8,30);streaks(g,S,r,4,[230,226,214],.12,10,40,false);for(let k=0;k<4;k++)blot(g,S,r()*S,S*(.6+r()*.4),(20+r()*40)*K,(10+r()*20)*K,[226,222,210],.16);
  TEXC.brick=c}
 {// omítka: zrno, zatékání shora, špína u země, opadané kusy s cihlou pod nimi
  const n=nfbm(S,5,5,5,111),m=nfbm(S,40,2,2,112),gr=nfbm(S,128,128,1,114),pe=nfbm(S,3,3,4,115),st=nfbm(S,4,4,3,116);
  const c=paint(S,(x,y,i)=>{const p=pe[i];let col=mix3([150,142,124],[206,198,178],n[i]);const g0=(gr[i]-.5)*20;col=[col[0]+g0,col[1]+g0,col[2]+g0];
   col=mix3(col,[100,92,76],smooth(.58,.82,m[i])*.28);col=mix3(col,[112,100,80],smooth(.55,.8,st[i])*.3);
   if(p>.78){const v=112+(gr[i]-.5)*40+(n[i]-.5)*20;return[v,v*.96,v*.9]}if(p>.765)return mix3(col,[60,56,48],.45);return col});
  const g=c.getContext('2d'),r=rng(113);crackLines(g,S,r,9,'rgba(56,52,44,.6)',.9);
  TEXC.plaster=c}
 const planks=(seed,dark,horizontal,boards=4)=>{const n=nfbm(S,horizontal?3:20,horizontal?20:3,3,seed),m=nfbm(S,4,4,3,seed+1),f=nfbm(S,96,96,1,seed+4),r=rng(seed+2),bw=S/boards;
  const cols=[],kn=[];for(let b=0;b<boards;b++){cols.push([(116+r()*42)*dark,(80+r()*26)*dark,(50+r()*18)*dark,r()*10]);if(r()<.7)kn.push([b,bw*(.3+r()*.4),r()*S,(2+r()*2.5)*K])}
  const c=paint(S,(x,y,i)=>{const a=horizontal?y:x,b=horizontal?x:y,bd=Math.floor(a/bw),loc=a-bd*bw,C=cols[bd];
   let w=loc/K*.11+n[i]*7+C[3];for(const k of kn){if(k[0]!==bd)continue;let db=b-k[2];if(db>S/2)db-=S;if(db<-S/2)db+=S;const dd=Math.hypot(loc-k[1],db*.4);if(dd<k[3]*5)w+=Math.max(0,1-dd/(k[3]*5))*3*Math.sign(loc-k[1]);if(dd<k[3]){const t=dd/k[3];return[C[0]*(.5+.25*t),C[1]*(.46+.24*t),C[2]*(.42+.22*t)]}}
   const ring=Math.pow(.5+.5*Math.sin(w*6.283),3);let col=[C[0]*(.78+.22*(1-ring)),C[1]*(.76+.24*(1-ring)),C[2]*(.74+.26*(1-ring))];const fv=(f[i]-.5)*16;col=[col[0]+fv,col[1]+fv*.8,col[2]+fv*.6];
   col=mix3(col,[92,90,84],smooth(.55,.82,m[i])*.45);if(loc<2.5*K)col=col.map(q=>q*.28);else if(loc<5*K)col=col.map(q=>q*.78);else if(loc>bw-2*K)col=col.map(q=>q*1.08);return col});
  const g=c.getContext('2d');for(let k=0;k<boards;k++)for(const p of[12*K,S-12*K]){const a=k*bw+bw/2;const x=horizontal?p:a,y=horizontal?a:p;
   const gr=g.createLinearGradient(0,y,0,y+28*K);gr.addColorStop(0,'rgba(110,50,20,.45)');gr.addColorStop(1,'rgba(110,50,20,0)');g.fillStyle=gr;g.fillRect(x-1.5*K,y,3*K,28*K);
   g.fillStyle='#1c1a18';g.beginPath();g.arc(x,y,2.4*K,0,6.3);g.fill();g.fillStyle='rgba(190,180,170,.4)';g.beginPath();g.arc(x-.7*K,y-.7*K,.9*K,0,6.3);g.fill()}return c};
 TEXC.planks=planks(121,1,false);TEXC.floor=planks(131,.76,true,5);
 {// střecha: šindele s granulátem, výřezy, mech, chybějící kusy
  const rows=9,rh=S/rows,bw=S/6,r=rng(141),gr=nfbm(S,128,128,1,142),mo=nfbm(S,5,5,3,143),n=nfbm(S,5,5,4,144);const SC=[];for(let k=0;k<rows*8;k++)SC.push([36+r()*30,r()<.04]);
  const c=paint(S,(x,y,i)=>{const row=Math.floor(y/rh),off=row%2?bw/2:0,xx=(x+off)%S,col=Math.floor(xx/bw),lx=xx-col*bw,ly=y-row*rh,sc=SC[(row*8+col)%SC.length];
   if(sc[1])return[24,20,18];if(lx<1.5*K||(Math.abs(lx-bw/2)<1.2*K&&ly>rh*.45))return[14,13,12];let v=sc[0]+(gr[i]-.5)*26+(n[i]-.5)*14;if(ly>rh-6*K)v*=.55;else if(ly>rh-9*K)v*=.8;
   let colr=[v,v*.93,v*.88];colr=mix3(colr,[64,78,40],smooth(.62,.78,mo[i])*.75);return colr});
  TEXC.roof=c}
 {// beton: póry, spáry bednění, otvory po spínačích s rezavými šmouhami, praskliny
  const n=nfbm(S,6,6,5,151),m=nfbm(S,96,96,1,152),st=nfbm(S,30,2,2,154);
  const c=paint(S,(x,y,i)=>{let v=100+n[i]*72+(m[i]-.5)*20;v*=1-smooth(.6,.85,st[i])*.18;if(y%(S/2)<1.6*K||x%(S/2)<1.2*K)v-=18;return[v,v*.995,v*.97]});
  const g=c.getContext('2d'),r=rng(153);for(let k=0;k<260;k++){const x=r()*S,y=r()*S,s=(.5+r()*r()*2.2)*K;g.fillStyle='rgba(30,30,30,.6)';g.beginPath();g.arc(x,y,s,0,6.3);g.fill();g.fillStyle='rgba(230,230,225,.15)';g.beginPath();g.arc(x+s*.4,y+s*.4,s*.6,0,6.3);g.fill()}
  for(const hx of[S/4,S*3/4])for(const hy of[S/4,S*3/4]){const gr=g.createLinearGradient(0,hy,0,hy+70*K);gr.addColorStop(0,'rgba(120,70,40,.4)');gr.addColorStop(1,'rgba(120,70,40,0)');g.fillStyle=gr;g.fillRect(hx-3*K,hy,6*K,70*K);
   g.fillStyle='#3a3836';g.beginPath();g.arc(hx,hy,5*K,0,6.3);g.fill();g.fillStyle='#1a1918';g.beginPath();g.arc(hx,hy,3*K,0,6.3);g.fill()}
  crackLines(g,S,r,6,'rgba(36,36,36,.55)',1);TEXC.concrete=c}
 {// kamenná zeď: Voronoi kameny s vlastní texturou a vypouklými hranami
  const vo=voronoi(S,5,161,.8),n=nfbm(S,10,10,4,162),f=nfbm(S,96,96,1,163),l=nfbm(S,6,6,3,164),r=rng(165),tone=vo.P.map(()=>[.8+r()*.45,r()]);
  TEXC.stonewall=paint(S,(x,y,i)=>{const e=vo.e[i],k=vo.id[i];if(e<3.5*K){const v=92+f[i]*40+(n[i]-.5)*20;return[v,v*.97,v*.9].map(q=>q*(e<2*K?.62:.8))}
   const t=tone[k],bul=smooth(3.5*K,12*K,e),v=(70+n[i]*70+(f[i]-.5)*30)*t[0]*(.62+.38*bul);let col=[v,v*(.96+t[1]*.04),v*(.88+t[1]*.06)];if(l[i]>.66)col=mix3(col,[84,96,58],.5);return col})}
 {// ocel / železobeton: plechy, broušené stopy, rez s důlky, nýty se šmouhami, škrábance
  const n=nfbm(S,6,6,5,171),m=nfbm(S,10,10,4,172),b=nfbm(S,2,96,2,173),p=nfbm(S,128,128,1,174);
  const c=paint(S,(x,y,i)=>{let col=[74+n[i]*40,80+n[i]*40,88+n[i]*40];const bv=(b[i]-.5)*16;col=[col[0]+bv,col[1]+bv,col[2]+bv];const ru=smooth(.56,.74,m[i]);col=mix3(col,[118,60,28],ru*.88);if(ru>.5&&p[i]>.7)col=col.map(q=>q*.55);
   if(x%(S/2)<2.5*K||y%(S/2)<2.5*K)col=col.map(q=>q*.45);return col});
  const g=c.getContext('2d'),r=rng(175);
  for(const px of[12,116,140,244].map(v=>v*K))for(const py of[12,116,140,244].map(v=>v*K)){const gr=g.createLinearGradient(0,py,0,py+40*K);gr.addColorStop(0,'rgba(120,58,24,.5)');gr.addColorStop(1,'rgba(120,58,24,0)');g.fillStyle=gr;g.fillRect(px-2.5*K,py,5*K,40*K);
   g.fillStyle='#24262a';g.beginPath();g.arc(px,py,5*K,0,6.3);g.fill();g.fillStyle='rgba(200,205,210,.55)';g.beginPath();g.arc(px-1.5*K,py-1.5*K,2*K,0,6.3);g.fill()}
  g.strokeStyle='rgba(210,215,220,.22)';g.lineWidth=.8*K;for(let k=0;k<40;k++){const x=r()*S,y=r()*S,a=r()*6.28,l=(8+r()*30)*K;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  TEXC.steel=c}
 {// okno
  const c=mkCanvas(),g=c.getContext('2d'),r=rng(181);g.fillStyle='rgba(150,180,196,.32)';g.fillRect(0,0,S,S);
  const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(.3,'rgba(255,255,255,0)');gr.addColorStop(.45,'rgba(255,255,255,.25)');gr.addColorStop(.55,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);
  for(let k=0;k<60;k++)blot(g,S,r()*S,r()*S,(3+r()*10)*K,(3+r()*10)*K,[70,60,40],.3);const dg=g.createLinearGradient(0,S*.6,0,S);dg.addColorStop(0,'rgba(80,70,50,0)');dg.addColorStop(1,'rgba(80,70,50,.4)');g.fillStyle=dg;g.fillRect(0,0,S,S);
  g.strokeStyle='rgba(230,240,245,.6)';g.lineWidth=K;g.beginPath();const cx=S*.62,cy=S*.4;for(let k=0;k<7;k++){g.moveTo(cx,cy);const a=r()*6.28,l=(30+r()*60)*K;g.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l)}g.stroke();
  g.fillStyle='#d8d4c8';g.fillRect(0,0,S,14*K);g.fillRect(0,S-14*K,S,14*K);g.fillRect(0,0,14*K,S);g.fillRect(S-14*K,0,14*K,S);g.fillRect(S/2-5*K,0,10*K,S);
  g.strokeStyle='rgba(60,56,48,.5)';g.lineWidth=K;g.strokeRect(14*K,14*K,S-28*K,S-28*K);TEXC.glass=c}
 {// bedna
  const c=planks(191,.95,true),g=c.getContext('2d');g.fillStyle='rgba(70,48,26,1)';g.fillRect(0,0,S,22*K);g.fillRect(0,S-22*K,S,22*K);g.fillRect(0,0,22*K,S);g.fillRect(S-22*K,0,22*K,S);
  g.save();g.translate(S/2,S/2);g.rotate(-.785);g.fillRect(-S*.7,-11*K,S*1.4,22*K);g.restore();
  g.fillStyle='rgba(20,20,20,.75)';g.font=`bold ${34*K}px sans-serif`;g.textAlign='center';g.fillText('ZÁSOBY',S/2,S/2+64*K);TEXC.crate=c}
 {// rez (auta): barva s odřeninami, rez, důlky
  const n=nfbm(S,6,6,5,201),m=nfbm(S,14,14,4,202),p=nfbm(S,96,96,1,203);
  TEXC.rust=paint(S,(x,y,i)=>{let col=[172+n[i]*50,172+n[i]*50,172+n[i]*50];const ru=smooth(.45,.7,m[i]);col=mix3(col,[110+n[i]*60,56+n[i]*30,28],ru);if(ru>.6&&p[i]>.72)col=col.map(q=>q*.6);if(ru>.3&&ru<.42)col=col.map(q=>q*.85);return col})}
 {// kůže zombíka: skvrnitá, žilky, modřiny, rány, stékající krev
  const n=nfbm(S,6,6,5,211),m=nfbm(S,20,20,3,212),f=nfbm(S,96,96,1,214),vo=voronoi(S,9,215,1),vm=nfbm(S,4,4,3,216);
  const c=paint(S,(x,y,i)=>{let col=mix3([100,108,88],[172,170,148],n[i]);const fv=(f[i]-.5)*14;col=[col[0]+fv,col[1]+fv,col[2]+fv];col=mix3(col,[92,68,82],smooth(.6,.8,m[i])*.65);
   if(vo.e[i]<.9*K&&vm[i]>.45)col=mix3(col,[78,62,92],.55);return col});
  const g=c.getContext('2d'),r=rng(213);
  for(let k=0;k<12;k++){const x=r()*S,y=r()*S,s=(6+r()*16)*K,rot=r()*3;blot(g,S,x,y,s*1.5,s,[110,30,30],.6);wrapDo(S,x,y,30*K,(dx,dy)=>{g.fillStyle='rgba(60,6,6,.9)';g.beginPath();g.ellipse(x+dx,y+dy,s*.45,s*.25,rot,0,6.3);g.fill()})}
  for(let k=0;k<14;k++){const x=r()*S,y=r()*S,w=(1.5+r()*2.5)*K,h=(12+r()*50)*K;const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'rgba(100,12,12,.8)');gr.addColorStop(1,'rgba(60,6,6,.2)');g.fillStyle=gr;g.fillRect(x,y,w,h);g.beginPath();g.arc(x+w/2,y+h,w*.8,0,6.3);g.fill()}
  TEXC.skin=c}
 {// kůže hráče (ruce ve výhledu)
  const n=nfbm(S,6,6,4,217),f=nfbm(S,128,128,1,218),m=nfbm(S,3,3,3,219);
  TEXC.skinP=paint(S,(x,y,i)=>{let col=mix3([186,138,112],[214,170,140],n[i]);const fv=(f[i]-.5)*12;col=[col[0]+fv,col[1]+fv*.9,col[2]+fv*.9];return mix3(col,[120,96,70],smooth(.6,.85,m[i])*.35)})}
 {// látka: kepr, špína, krev, díry s roztřepenými okraji
  const n=nfbm(S,5,5,4,221),m=nfbm(S,8,8,4,222),f=nfbm(S,64,64,1,223);
  const c=paint(S,(x,y,i)=>{const tw=((x+y)/(2*K)|0)%2?9:-9,wf=((x/K|0)%2)^((y/K|0)%2)?3:-3;let v=146+n[i]*72+tw+wf+(f[i]-.5)*10;let col=[v,v,v];const bl=smooth(.6,.72,m[i]);col=mix3(col,[104,16,14],bl*.88);if(m[i]<.22)col=col.map(q=>q*.5);return col});
  const g=c.getContext('2d'),r=rng(224);for(let k=0;k<6;k++){const x=r()*S,y=r()*S,s=(5+r()*12)*K,rot=r()*3;wrapDo(S,x,y,20*K,(dx,dy)=>{g.fillStyle='#141210';g.beginPath();g.ellipse(x+dx,y+dy,s,s*.55,rot,0,6.3);g.fill()});
   g.strokeStyle='rgba(200,196,186,.6)';g.lineWidth=.7*K;for(let j=0;j<14;j++){const a=r()*6.28;g.beginPath();g.moveTo(x+Math.cos(a)*s*.9,y+Math.sin(a)*s*.5);g.lineTo(x+Math.cos(a)*s*1.25,y+Math.sin(a)*s*.75);g.stroke()}}
  TEXC.cloth=c}
 {// rukojeť pistole: zdrsněný polymer
  const n=nfbm(256,4,4,3,225),r=rng(226);TEXC.grip=paint(256,(x,y,i)=>{const d=((x%6)-3)**2+((y%6)-3)**2<5?16:0;const v=44+n[i]*14+d+(r()-.5)*10;return[v,v,v*1.04]})}
 {// záblesk výstřelu (aditivní – černá je průhledná)
  const c=mkCanvas(128),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,128,128);g.translate(64,64);g.globalCompositeOperation='lighter';
  for(let k=0;k<7;k++){g.save();g.rotate(k/7*6.283+.3);const gr=g.createLinearGradient(0,0,58,0);gr.addColorStop(0,'rgba(255,240,190,1)');gr.addColorStop(.5,'rgba(255,150,40,.6)');gr.addColorStop(1,'rgba(255,90,0,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-6);g.lineTo(58-(k%2)*18,0);g.lineTo(0,6);g.fill();g.restore()}
  const rg=g.createRadialGradient(0,0,0,0,0,30);rg.addColorStop(0,'rgba(255,255,230,1)');rg.addColorStop(.4,'rgba(255,190,80,.8)');rg.addColorStop(1,'rgba(255,120,20,0)');g.fillStyle=rg;g.beginPath();g.arc(0,0,30,0,6.3);g.fill();TEXC.muzzle=c}
 {// oheň
  const c=mkCanvas(64,128),g=c.getContext('2d');
  const gr=g.createRadialGradient(32,110,4,32,90,60);gr.addColorStop(0,'rgba(255,250,200,1)');gr.addColorStop(.25,'rgba(255,190,60,.95)');gr.addColorStop(.6,'rgba(230,80,10,.6)');gr.addColorStop(1,'rgba(120,20,0,0)');
  g.fillStyle=gr;g.beginPath();g.moveTo(32,4);g.bezierCurveTo(54,50,62,90,48,124);g.lineTo(16,124);g.bezierCurveTo(2,90,10,50,32,4);g.fill();TEXC.fire=c}
 {// dřevěná kostra (průhledná)
  const c=mkCanvas(),g=c.getContext('2d');g.drawImage(TEXC.planks,0,0);const img=g.getImageData(0,0,S,S),d=img.data;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const edge=x<26*K||y<26*K||x>S-27*K||y>S-27*K,diag=Math.abs(x-y)<16*K;if(!edge&&!diag)d[(y*S+x)*4+3]=0}g.putImageData(img,0,0);TEXC.frame=c}
 {// kuchyňská skříňka
  const c=mkCanvas(),g=c.getContext('2d');g.drawImage(TEXC.floor,0,0);g.fillStyle='rgba(120,96,70,.35)';g.fillRect(0,0,S,S);
  g.fillStyle='rgba(50,36,24,.85)';g.fillRect(S/2-3*K,10*K,6*K,S-20*K);g.fillRect(8*K,8*K,S-16*K,6*K);g.fillRect(8*K,S-14*K,S-16*K,6*K);g.fillRect(8*K,8*K,6*K,S-16*K);g.fillRect(S-14*K,8*K,6*K,S-16*K);
  g.fillStyle='#c9c4b4';g.fillRect(S/2-22*K,S/2-24*K,8*K,48*K);g.fillRect(S/2+14*K,S/2-24*K,8*K,48*K);TEXC.cabinet=c}
 {// lednice
  const n=nfbm(S,6,6,4,231),c=paint(S,(x,y,i)=>{const v=196+n[i]*40;let col=[v,v*.99,v*.95];if(n[i]>.66)col=mix3(col,[150,120,80],.5);return col});
  const g=c.getContext('2d');g.fillStyle='rgba(40,40,40,.7)';g.fillRect(0,S*.36,S,5*K);g.fillStyle='#777';g.fillRect(S-40*K,40*K,10*K,50*K);g.fillRect(S-40*K,S*.36+30*K,10*K,90*K);
  streaks(g,S,rng(233),4,[110,90,60],.25,6,20);crackLines(g,S,rng(232),3,'rgba(90,70,50,.5)',2);TEXC.fridge=c}
 {// dveře
  const c=mkCanvas(),g=c.getContext('2d');g.drawImage(TEXC.planks,0,0);g.fillStyle='rgba(90,60,36,.45)';g.fillRect(0,0,S,S);
  g.strokeStyle='rgba(40,26,14,.9)';g.lineWidth=10*K;g.strokeRect(30*K,24*K,S-60*K,S*.38);g.strokeRect(30*K,S*.52,S-60*K,S*.4);g.fillStyle='#b8a878';g.beginPath();g.arc(S-40*K,S/2,9*K,0,6.3);g.fill();TEXC.door=c}
 {// praskliny
  for(let lv=1;lv<=3;lv++){const c=mkCanvas(),g=c.getContext('2d'),r=rng(240+lv);crackLines(g,S,r,lv*7,'rgba(15,12,10,.85)',1.4+lv*.5);for(let k=0;k<lv*12;k++){g.fillStyle='rgba(20,16,12,.6)';g.beginPath();g.arc(r()*S,r()*S,(1+r()*4)*K,0,6.3);g.fill()}TEXC['crack'+lv]=c}}
 {// mraky
  const n=nfbm(S,4,4,6,251);TEXC.cloud=paint(S,(x,y,i)=>{const a=smooth(.48,.78,n[i]);return[255,255,255,a*230]})}
 {// spací pytel
  const n=nfbm(S,4,4,4,261);TEXC.bedroll=paint(S,(x,y,i)=>{let v=n[i];let col=[70+v*40,84+v*40,52+v*24];if(y%(32*K)<3*K)col=col.map(q=>q*.6);return col})}
 {// pytle s pískem: řady oblých pytlů z pytloviny, špína a zaprášené spáry
  const n=nfbm(S,6,6,4,271),m=nfbm(S,10,10,3,272),r=rng(273),rows=4,rh=S/rows,bw=S/2,J=[];for(let k=0;k<rows*2;k++)J.push([(r()-.5)*.08,(r()-.5)*18]);
  TEXC.sandbag=paint(S,(x,y,i)=>{const row=Math.floor(y/rh),off=row%2?bw/2:0,xx=(x+off)%S,col=Math.floor(xx/bw),j=J[row*2+col];
   const u=(xx-col*bw)/bw*2-1,v=(y-row*rh)/rh*2-1+j[0],q=Math.pow(Math.pow(Math.abs(u),3.2)+Math.pow(Math.abs(v),2.4),1/3),sh=clamp(1.08-q*q*.95,0,1);
   const wv=((x/(2*K)|0)+(y/(2*K)|0))%2?7:-7,base=mix3([118,100,68],[156,136,96],n[i]);let c=base.map(t=>t*(.28+.72*sh)+wv+j[1]);
   c=mix3(c,[96,82,60],smooth(.55,.8,m[i])*.5);if(Math.abs(u)<.06&&v<-.55)c=c.map(t=>t*.7);return c})}
 {// palisáda: svislé kmeny s kůrou, stínem mezi kmeny a zašpičatělými konci
  const n=nfbm(S,40,3,3,281),m=nfbm(S,5,5,3,282),logs=4,lw=S/logs,r=rng(283),L=[];for(let k=0;k<logs;k++)L.push([.85+r()*.3,r()*20]);
  TEXC.palis=paint(S,(x,y,i)=>{const lg=Math.floor(x/lw),u=(x-lg*lw)/lw*2-1,l=L[lg],cyl=Math.sqrt(Math.max(0,1-u*u));
   if(cyl<.18)return[22,18,14];let v=(40+n[i]*60+l[1])*l[0];let c=[v*1.12,v*.9,v*.68].map(t=>t*(.35+.65*cyl));
   c=mix3(c,[86,84,70],smooth(.6,.82,m[i])*.4);if(((y+lg*37*K)%(170*K))<5*K)c=c.map(t=>t*.55);return c})}
 {// gabion: kameny za drátěnou sítí, rám z ocelových prutů
  const vo=voronoi(S,9,291,.9),n=nfbm(S,8,8,4,292),r=rng(293),SC=vo.P.map(()=>[88+r()*60,r()*.12]);
  const c=paint(S,(x,y,i)=>{const e=vo.e[i],s=SC[vo.id[i]];if(e<3*K)return[30,28,26];let v=s[0]+(n[i]-.5)*40;const sh=clamp(e/(14*K),0,1);v*=.55+.45*sh;return[v*(1+s[1]),v,v*(.92-s[1])]});
  const g=c.getContext('2d'),st=S/8;g.lineCap='round';
  for(let k=0;k<=8;k++){for(const[w,col]of[[5*K,'rgba(20,20,20,.55)'],[2.6*K,'#a7aaa8']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(k*st,0);g.lineTo(k*st,S);g.moveTo(0,k*st);g.lineTo(S,k*st);g.stroke()}}
  for(const[w,col]of[[16*K,'rgba(20,20,20,.6)'],[10*K,'#8d918f']]){g.strokeStyle=col;g.lineWidth=w;g.strokeRect(0,0,S,S)}
  streaks(g,S,rng(294),6,[120,70,30],.35,4,12);TEXC.gabion=c}
 {// tábor: bedna potažená olivovou plachtou se špinavými popruhy a nápisem
  const n=nfbm(S,5,5,4,301),f=nfbm(S,96,96,1,302),m=nfbm(S,8,8,3,303);
  const c=paint(S,(x,y,i)=>{const tw=((x+y)/(2*K)|0)%2?6:-6;let col=mix3([66,72,44],[98,104,66],n[i]).map(q=>q+tw+(f[i]-.5)*12);col=mix3(col,[70,58,40],smooth(.6,.82,m[i])*.55);return col});
  const g=c.getContext('2d');g.fillStyle='rgba(26,24,18,.9)';g.fillRect(S*.22,0,16*K,S);g.fillRect(S*.72,0,16*K,S);g.fillRect(0,S*.12,S,10*K);g.fillRect(0,S*.84,S,10*K);
  g.fillStyle='#8d918f';for(const x of[S*.22,S*.72])for(const y of[S*.12,S*.84])g.fillRect(x-3*K,y-3*K,22*K,16*K);
  g.fillStyle='rgba(225,215,180,.75)';g.font=`bold ${46*K}px 'Black Ops One',sans-serif`;g.textAlign='center';g.fillText('TÁBOR',S/2,S/2+16*K);TEXC.camp=c}
 {// lešení (staveniště): ocelové trubky se žlutými pruhy, zbytek průhledný
  const c=mkCanvas(),g=c.getContext('2d'),t=9*K,e=14*K;
  const tube=(x0,y0,x1,y1)=>{for(const[w,col]of[[t+4*K,'rgba(15,15,15,.9)'],[t,'#7d8284'],[t*.35,'#b8bcbc']]){g.strokeStyle=col;g.lineWidth=w;g.lineCap='butt';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}};
  tube(e,0,e,S);tube(S-e,0,S-e,S);tube(0,e,S,e);tube(0,S-e,S,S-e);tube(e,S-e,S-e,e);
  g.save();g.beginPath();g.rect(0,S*.46,S,S*.08);g.clip();for(let k=-S;k<S*2;k+=26*K){g.fillStyle='#d8b02a';g.beginPath();g.moveTo(k,S*.46);g.lineTo(k+13*K,S*.46);g.lineTo(k+13*K-S*.08,S*.54);g.lineTo(k-S*.08,S*.54);g.fill()}g.restore();
  g.fillStyle='#d8b02a';for(const[x,y]of[[e,e],[S-e,e],[e,S-e],[S-e,S-e]]){g.beginPath();g.arc(x,y,t*.9,0,6.3);g.fill()}TEXC.scaff=c}
}
