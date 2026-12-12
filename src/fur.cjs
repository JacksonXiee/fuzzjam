const sharp = require('sharp');
const { Worker, isMainThread, workerData } = require('worker_threads');
const {sin,cos,sqrt,pow,abs,atan2,PI,min,max,hypot,exp,floor,round}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)), lerp=(a,b,x)=>a+(b-a)*x;
let seed=86390;
const r=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
const noiseTable=Float32Array.from({length:65536},()=>2*r()-1);
function noise(x,y) {
 let i=floor(x),j=floor(y);x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);
 let p=(i+256*j)&65535;
 return lerp(lerp(noiseTable[p],noiseTable[(p+1)&65535],x),lerp(noiseTable[(p+256)&65535],noiseTable[(p+257)&65535],x),y)
}
const ell=(x,y,a,b,p=2)=> (pow(pow(abs(x/a),p)+pow(abs(y/b),p),1/p)-1)*min(a,b)
function sm(x,y,k){let h=max(k-abs(x-y),0);return min(x,y)-h*h*.25/k}
const presets=[
 {w:266,h:214,len:16,rad:82, sdf:(x,y)=>ell(x,y,93+y*.135,76,2.55), colors:[[88,5,6],[198,19,8],[254,59,24],[255,123,67],[255,206,158]]},
 {w:218,h:328,len:15,rad:75, sdf:(x,y)=>ell(x+y*.035,y,71-y*.02,133,3.15), colors:[[24,52,0],[81,142,0],[168,221,10],[211,248,71],[240,255,164]]},
 {w:324,h:300,len:23,rad:118,sdf:(x,y)=>ell(x,y,125+y*.024,112,2.13),colors:[[5,5,62],[14,28,159],[36,75,242],[97,147,255],[183,212,255]]},
 {w:246,h:300,len:16,rad:93,sdf:(x,y)=>sm(ell(x,y-30,91,83,2.45),sm(ell(x-42-y*.04,y+40,36,78,2.25),ell(x+43+y*.045,y+37,35,71,2.5),13),20),colors:[[97,6,39],[194,33,100],[251,102,170],[255,166,213],[255,219,231]]},
 {w:284,h:278,len:15,rad:84,sdf:(x,y)=>{
   let d=1e9;
   for(let i=0;i<5;i++){
   const a=i*PI*2/5+.13, u=cos(a)*x+sin(a)*y,v=cos(a)*y-sin(a)*x;
   d=sm(d,ell(u,v+49,37+.165*(v+49),61,2.18),24);
   }
   return d;
 },colors:[[124,40,0],[219,105,0],[255,186,1],[255,222,55],[255,246,166]]}
]
function render(index){
let obj=presets[index]; const {w,h,sdf,len,rad,colors}=obj;
seed+=31798*index;
let scale=7, W=w*scale,H=h*scale;
const pic=Buffer.alloc(W*H*4)
const color=new Float32Array(5000*3);
for(let i=0;i<5000;i++){
 let t=i/1250,j=floor(t);for(let c=0;c<3;c++)color[i*3+c]=lerp(colors[j][c],colors[j+1][c],t-j)
}
function pixel(x,y,col,alpha){
 let p=(x+y*W)*4
 if(p<0||p>=pic.length||x<0||x>=W)return;
 if(alpha>.996){pic[p]=color[col];pic[p+1]=color[col+1];pic[p+2]=color[col+2];pic[p+3]=255;return}
 let a=pic[p+3]*(1-alpha)*.00392156863,b=1/(a+alpha);
 pic[p]=round((color[col]*alpha+pic[p]*a)*b);pic[p+1]=round((color[col+1]*alpha+pic[p+1]*a)*b);pic[p+2]=round((color[col+2]*alpha+pic[p+2]*a)*b);pic[p+3]=round(255*(alpha+a))
}
function line(x0,y0,x1,y1,r0,r1,col,alpha){
 let dx=x1-x0,dy=y1-y0,k=1/(dx*dx+dy*dy+.00001);
 const xlo=floor(min(x0,x1)-r0),xhi=floor(max(x0,x1)+r0+1),ylo=floor(min(y0,y1)-r0),yhi=floor(max(y0,y1)+r0+1);
 for(let y=ylo;y<=yhi;y++)for(let x=xlo;x<=xhi;x++){
  let u=clamp(((x-x0)*dx+(y-y0)*dy)*k);
  let a=x-x0-u*dx,b=y-y0-u*dy,d=lerp(r0,r1,u)+.55-sqrt(a*a+b*b);
  if(d>0)pixel(x,y,col,min(1,d)*alpha);
 }
}
let bins=Array.from({length:256},()=>[])
for(let i=0;i<w*h*6;i++) {
 let x=(r()-.5)*w,y=(r()-.5)*h;
 let d=sdf(x,y)
 if(d>1.2)continue
 let z=clamp(-d/rad);
 bins[floor(z*250)].push([x,y,d])
}
for(const bin of bins){
for(const [x,y,d] of bin){
 let z=clamp(-d/rad);
 const gx=(sdf(x+3,y)-sdf(x-3,y))/6,gy=(sdf(x,y+3)-sdf(x,y-3))/6;
 const f=(1-z)/(sqrt(gx*gx+gy*gy)+.001);
 const nx=gx*f,ny=gy*f,nz=sqrt(1-(1-z)**2)
 const n=noise(x*.054+4,y*.054),m=noise(x*.133-3,y*.133);
 const n2=noise(x*.023+15,y*.023),m2=noise(x*.074+10,y*.074+63)
 const l=clamp(-.355*nx-.68*ny+.64*nz)
 const rim=pow(1-nz,2)*clamp(.85-ny*.6-nx*.3)
 let intensity=.445+l*1.66+.32*nz+.49*rim + .225*n+.153*m+.115*n2 + .66*(r()+r()-1)+.27*(r()-.5);
 let flowX=nx+.16*sin(y/16)+.24*n2+.5*n+.35*m;
 let flowY=ny+1.12*nz+.49*m2+.19*n2+.25*m;
 if(index===2)flowX+=.14;
 let theta=atan2(flowY,flowX)+.58*(r()+r()-1)+m*.18
 let lent=1.09*len*(.59+.45*r()+.32*r()+.16*n+.08*m)*(.72+.31*(1-z))*(r()>.98?1.35:1);
 let curl=(r()-.5)*1.22+1.12*m2+.71*n;
 let jolt=1.42*(r()-.5)+1.26*m
 let start=(x+w*.5)*scale,top=(y+h*.5)*scale;
 let radius=(.106+.179*r())*scale;
 let strength=.68+.32*r();
 let steps=9,sx=start,sy=top,sr=radius;
 let spec=(.24+.52*r())*(r()>.96?1.62:1),specP=.54+.47*r()
 for(let j=1;j<=steps;j++){
   let t=j/steps
   let a=theta+curl*(t-.28)+jolt*sin(t*PI*2+.6)*.61
   let px=sx+cos(a)*lent*scale/steps,py=sy+sin(a)*lent*scale/steps;
   let nr=radius*(1-.91*t*t)
   let v=intensity-.65+.99*t+spec*exp(-((t-specP)**2)*15)+.034*(r()-.5);
   line(sx,sy,px,py,sr,nr,3*clamp(round(1250*v),0,4999),strength);
   sx=px;sy=py;sr=nr;
 }
}
}
return sharp(pic,{raw:{width:W,height:H,channels:4}}).resize(w*3,h*3).webp({quality:96,alphaQuality:97,effort:5}).toFile('fur'+index+'.webp')
}
if(!isMainThread) render(workerData); else {
 const indexes=process.argv.slice(2).length?process.argv.slice(2).map(Number):[0,1,2,3,4]
 const workers=indexes.map(i=>new Promise(res=>new Worker(__filename,{workerData:i}).on('exit',res)))
 Promise.all(workers).then(async()=>{
 const layers=[];
 let x=0;
 for(const [i,p] of presets.entries()){
  const s=[225,205,281,233,259][i]
  const b=await sharp('fur'+i+'.webp').resize(p.w).png().toBuffer()
  layers.push({input:b,left:Math.floor(x+s*.5-p.w*.5+25),top:350-p.h})
  x+=s;
 }
 await sharp({create:{width:x+50,height:366,channels:3,background:'#f8f7f3'}}).composite(layers).png().toFile('scene.png')
 })
}

