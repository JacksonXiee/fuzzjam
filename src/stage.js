/* Fuzz Jam · realtime character rig */
class FuzzStage {
  constructor(canvas,images,models){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.models=models;this.images=images;
    this.props=[
      {cx:-2,cy:112,foot:42,eyeY:-11,eyeR:27.5,spread:26.5,mouthY:27,mouthW:17,mouthH:9,tilt:-.04},
      {cx:0,cy:170,foot:33,eyeY:-39,eyeR:21,spread:23,mouthY:6,mouthW:16,mouthH:4,tilt:.048},
      {cx:1,cy:156,foot:49,eyeY:-29,eyeR:33.5,spread:31.8,mouthY:23,mouthW:31,mouthH:29,tilt:-.028},
      {cx:0,cy:153,foot:39,eyeY:3,eyeR:25.8,spread:24.4,mouthY:37,mouthW:16,mouthH:9,tilt:.04},
      {cx:0,cy:132,foot:48,eyeY:-13,eyeR:22.7,spread:21.6,mouthY:24,mouthW:13,mouthH:10,tilt:-.07}
    ];
    this.nodes=models.map((m,i)=>({
       amp:0,env:0,dur:0,jump:0,v:0,angle:0,av:0,scale:0,sv:0,blink:0,nextBlink:1.3+i*1.09,lx:0,ly:0,
       wave:0,reach:0,pitch:0,smile:0,squint:0,muted:0,beat:0,vowel:'a',
       x:0,y:0,unit:1
    }));
    this.particles=[];this.prev=0;this.pointer=null;this.playing=false;this.bpm=108;this.phase=0;
    this.less=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ready=false;
  }
  resize(bounds){
    const rect=this.canvas.getBoundingClientRect(), d=Math.min(2.5,devicePixelRatio||1,2850/rect.width);
    this.w=rect.width; this.h=rect.height;
    this.canvas.width=Math.round(rect.width*d);this.canvas.height=Math.round(rect.height*d);this.dpr=d;
    this.nodes.forEach((node,i)=>{
      const b=bounds[i];node.x=b.left-rect.left+b.width/2;node.y=b.bottom-rect.top;node.unit=b.width/[251,212,313,247,261][i];
    });
  }
  look(x,y){ this.pointer=x==null?null:{x,y}; }
  pop(i,amount=1){
    const n=this.nodes[i];n.v=Math.max(n.v,340*amount);n.sv=2.7*amount;n.av=2.3*amount*(Math.random()>.5?1:-1);
    n.smile=1;
    this.confetti(i,3);
  }
  hit(i,velocity=.8,duration=.16,vowel='a'){
    const n=this.nodes[i];n.env=Math.max(n.env,velocity);n.vowel=vowel;n.dur=Math.max(.105,Math.min(.41,duration));n.beat++;
    n.sv=-[2.7,2.6,1.8,2.1,2.4][i]*velocity;
    n.av=(n.beat%2?1:-1)*[.51,1,.69,1.18,1.65][i]*velocity;
    if(n.jump<2)n.v=Math.max(n.v,[104,115,153,133,185][i]*velocity);
    if(!this.less && n.beat%[9,6,4,4,5][i]===0)this.confetti(i,1);
  }
  confetti(i,count){
    if(this.less)return;
    const n=this.nodes[i],cfg=this.props[i],unit=n.unit;
    for(let k=0;k<count;k++){
      const side=Math.random()<.5?-1:1;
      this.particles.push({x:n.x+side*(cfg.foot*1.8+Math.random()*27)*unit,y:n.y-unit*(cfg.cy*1.65+Math.random()*28),vx:side*(23+Math.random()*41)*unit,vy:(110+Math.random()*40)*unit,age:0,life:.52+Math.random()*.51,s:unit*(.65+Math.random()*.52),roll:side*(.12+.46*Math.random()),shape:Math.floor(Math.random()*3),color:Math.random()<.6?'#181818':['#f94b24','#96bf00','#3159e8','#f669a6','#ffae00'][i]});
    }
  }
  frame(now){
    const t=now*.001,dt=Math.min(.04,t-this.prev||.016);
    this.prev=t;if(!this.ready)return;
    const c=this.ctx,d=this.dpr;
    c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,this.w,this.h);
    if(this.playing)this.phase+=dt*this.bpm*Math.PI/30;
    for(let i=0;i<5;i++)this.update(i,t,dt);
    if(dark)neon(now,dt);
    for(let i=0;i<5;i++)this.shadow(i);
    for(let i=0;i<5;i++)this.character(i,t);
    for(let k=this.particles.length-1;k>=0;k--){
      let p=this.particles[k];p.age+=dt;
      if(p.age>p.life){this.particles.splice(k,1);continue}
      p.x+=p.vx*dt;p.y-=p.vy*dt;p.vy-=95*dt;
      c.save();c.translate(p.x,p.y);c.rotate(p.roll+.23*Math.sin(t*6+k*1.7));
      let u=p.age/p.life,z=p.s*Math.min(u*8,1);c.scale(z,z);c.globalAlpha=Math.min(1,(1-u)*2.9);
      c.fillStyle=c.strokeStyle=(dark&&p.color==='#181818')?'#fff':p.color;c.lineWidth=3.6;c.lineCap='round';
      if(p.shape===0){
        this.ellipse(0,0,5.8,4.4,c.fillStyle,-.51);
        c.beginPath();c.moveTo(4,-1);c.lineTo(4,-20);c.quadraticCurveTo(6,-15,12,-15);c.stroke();
      }else if(p.shape===1){
        c.fill(new Path2D('M0 -13 Q1 -2 10 0 Q1 1 0 13 Q-1 2 -10 0 Q-1 -2 0 -13'));
      }else{
        c.beginPath(); c.moveTo(-5,-4);c.lineTo(-12,-12);c.moveTo(3,-7);c.lineTo(4,-18);c.stroke();
      }
      c.restore();
    }
  }
  update(i,t,dt){
    const n=this.nodes[i],m=this.models[i],p=this.props[i];
    const damp=(a,b,f)=>a+(b-a)*(1-Math.exp(-f*dt));
    n.reach=damp(n.reach,m.hover?1:0,11);n.smile=Math.max(0,n.smile-dt*1.52);
    n.pitch=damp(n.pitch,m.drag?m.shift:m.pitch,14);
    n.muted=damp(n.muted,m.on?0:1,9);
    n.wave=damp(n.wave,(this.playing&&m.on)?1:0,9);
    if(t>n.nextBlink){
      n.blink=Math.max(0,Math.sin(Math.PI*(t-n.nextBlink)/.145));
      if(t>n.nextBlink+.145){n.nextBlink=t+2+Math.random()*5;n.blink=0}
    }
    if(this.less)n.blink=0;
    let dx=.14*Math.sin(t*.98+i*1.53)-.07*(i-2),dy=.12*Math.cos(t*1.2+i);
    if(this.pointer){
      const x=this.pointer.x-n.x,y=this.pointer.y-(n.y-n.unit*p.cy);
      const l=Math.sqrt(x*x+y*y+21000*n.unit*n.unit);dx=x/l;dy=y/l;
    }
    n.lx=damp(n.lx,dx,9);n.ly=damp(n.ly,dy,9);
    n.amp=damp(n.amp,n.env,26);n.env=Math.max(0,n.env-dt/n.dur);
    const steps=Math.ceil(dt*140);
    for(let h=0;h<steps;h++){
      const s=dt/steps;
      n.sv-=(n.scale*291+n.sv*16)*s;n.scale+=n.sv*s;
      n.av-=(n.angle*130+n.av*9)*s;n.angle+=n.av*s;
      n.v-=s*2260;n.jump+=n.v*s;
      if(n.jump<0){if(n.v< -195)n.sv+=n.v*.004;n.v=0;n.jump=0}
    }
    const idle=Math.sin(t*2.6+i*1.4), groove=Math.sin(this.phase*.5+i*.96);
    const motion=this.less?.16:1;
    n.sy=1+motion*(idle*.012+n.scale+n.wave*.022*Math.sin(this.phase-1.3)+n.reach*.025)+n.pitch*.071-n.muted*.062;
    n.sx=1+motion*(-n.scale*.64-idle*.0075-n.wave*.012*Math.sin(this.phase-1.3))+n.reach*.022-n.pitch*.032;
    n.lean=p.tilt+motion*(n.angle+n.wave*.061*groove+.013*Math.sin(t*1.71+i*3)+.032*n.lx);
    n.lift=motion*(n.jump+n.reach*4+4.5*n.wave*(1+Math.sin(this.phase-.72)));
    n.dx=motion*(n.lx*4+n.wave*7*groove+n.angle*41);
  }
  ellipse(x,y,rx,ry,fill,ang=0){
    const c=this.ctx;c.beginPath();c.ellipse(x,y,rx,ry,ang,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  grad(x,y,a,b,...colors){
    const g=this.ctx.createLinearGradient(x,y,a,b);colors.forEach((s,j)=>g.addColorStop(j/(colors.length-1),s));return g
  }
  radial(x,y,rx,ry,...colors){
    const c=this.ctx;c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);colors.forEach((s,j)=>g.addColorStop(j/(colors.length-1),s));
    this.ellipse(0,0,1,1,g);c.restore();
  }
  shadow(i){
    const c=this.ctx,n=this.nodes[i],p=this.props[i];
    c.save();c.translate(n.x,n.y);c.scale(n.unit,n.unit);c.globalAlpha=Math.max(.32,1-n.lift/52);
    const w=[149,120,185,138,136][i];
    this.radial(8,-2,w,20,'#49362243','#56473a23','#775c430d','#8c744700');
    this.radial(0,-1,w*.69,8,'#321d1766','#3a26142d','#49361900');
    for(const dir of [-1,1])this.radial(dir*p.foot,0,33,6.3,'#37210999','#41220e57','#3c220000');
    c.restore()
  }
  foot(i,dir){
    const c=this.ctx,n=this.nodes[i],p=this.props[i];
    c.save();
    const x=p.foot*dir,y= -10-Math.max(0,n.lift-7)*.67;
    c.translate(x,y);
    c.rotate(dir*(.04+n.lift*.004)+n.lean*.22);
    c.scale(dir*(i===2?1.08:.96),1);
    c.fillStyle=this.grad(-9,0,10,0,'#1b1918','#2b292a','#070707');c.beginPath();c.roundRect(-9,-54,18,55,8);c.fill();
    c.fillStyle=this.grad(-1,-13,4,9,'#181716','#343231','#100e0d','#090908');
    c.fill(new Path2D('M -13 -6 Q-10 -17 2 -15 C13 -14 26 -8 26 3 Q26 10 17 10 L-5 10 Q-17 10 -13 -6'));
    this.radial(9,-6,13,6,'#ffffff12','#ffffff00');
    c.restore()
  }
  band(){
    const c=this.ctx;
    c.save();c.lineCap='round';
    for(const [width,color] of [[14,'#11100f'],[10,this.grad(0,-117,0,25,'#31302e','#161613','#050505')]]){
      c.beginPath();c.moveTo(-103,6);c.bezierCurveTo(-119,-149,102,-151,104,1);c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    c.restore();
  }
  phones(dir){
    const c=this.ctx;
    c.save();c.scale(dir,1);c.translate(99,0);c.rotate(-.195);
    this.radial(-6,7,30,52,'#3a0a0488','#42130347','#4a130000');
    const roundBox=(x,y,w,h,r,fill)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()};
    roundBox(0,-53,10,42,4,this.grad(1,0,9,0,'#5b5c59','#d1ccbe','#47494b'));
    roundBox(-16,-37,29,75,14,this.grad(-7,-36,9,32,'#565551','#1e1d1d','#1b1a1a','#090807'));
    roundBox(0,-33,21,66,10,this.grad(1,-31,14,24,'#72716e','#343330','#111110','#201f1d'));
    roundBox(7,-29,15,58,9,this.grad(12,-28,17,26,'#393938','#141311','#050504'));
    roundBox(13,-10,3,20,1.5,'#ffffff45');
    c.restore();
  }
  glasses(){
    const c=this.ctx;c.save();c.translate(0,-35);c.rotate(-.02);
    this.radial(0,12,83,41,'#132402aa','#15240b66','#24310a00');
    c.fillStyle='#100f0d';
    c.fill(new Path2D('M-80 -13 Q-80 -19 -75 -19 Q-37 -25 -11 -18 Q0 -15 12 -18 Q42 -25 75 -19 Q80 -19 80 -13 L80 -7 Q74 -5 71 6 C65 33 31 36 17 19 C8 9 8 -4 0 -4 C-8 -4 -8 11 -18 20 C-36 35 -66 30 -71 7 Q-73 -5 -80 -7 Z'));
    for(let dir of [1,-1]){
      c.save();c.scale(dir,1);
      let path=new Path2D('M14 -9 Q16 -16 40 -16 Q66 -17 67 -9 C67 15 56 22 40 22 Q16 22 14 -9');
      c.fillStyle=this.grad(38,-20,42,19,'#3a3837','#191919','#080808');c.fill(path);c.clip(path);
      c.fillStyle='#ffffff22';c.translate(42,0);c.transform(1,0,-dir*.59,1,0,0);c.fillRect(-9,-25,7,55);c.fillRect(2,-25,3,55);c.restore();
      this.ellipse(74*dir,-13,1.6,1.6,'#c9c7b9')
    }
    c.restore();
  }
  eye(x,y,r,n,i,dir){
    const c=this.ctx;
    c.save();c.translate(x,y);c.scale(1,1.06);
    const blink=Math.max(.012,1-n.blink*.997-n.muted*.19);
    c.scale(1,blink);
    if(i===3){
      c.save();c.rotate(dir*.46);c.lineCap='round';c.strokeStyle='#280f1b';c.lineWidth=4.2;
      c.beginPath();c.moveTo(dir*r*.55,-r*.81);c.quadraticCurveTo(dir*r*.7,-r*.97,dir*r*.62,-r*1.17);
      c.moveTo(dir*r*.79,-r*.57);c.quadraticCurveTo(dir*r*.95,-r*.64,dir*r*.98,-r*.93);c.stroke();c.restore()
    }
    const white=c.createRadialGradient(-r*.35,-r*.51,0,0,0,r*1.02);
    white.addColorStop(0,'#fff');white.addColorStop(.53,'#fffefa');white.addColorStop(.76,'#f5f3ef');white.addColorStop(.93,'#dfdcda');white.addColorStop(1,'#b8b5b4');
    this.ellipse(0,0,r,r,white);
    const gx=n.lx*.294-dir*.153,gy=n.ly*.297+.014;
    c.translate(r*gx,r*gy);
    const pr=r*([.53,.52,.53,.58,.51][i]+n.reach*.035);
    const pupil=c.createRadialGradient(-pr*.38,-pr*.56,0,0,0,pr);
    pupil.addColorStop(0,'#2b2727');pupil.addColorStop(.42,'#121112');pupil.addColorStop(.79,'#060506');pupil.addColorStop(1,'#131212');
    this.ellipse(0,0,pr,pr*1.05,pupil);
    this.ellipse(-pr*.31,-pr*.39,pr*.167,pr*.168,'#ffffffed');
    this.ellipse(-pr*.04,-pr*.58,pr*.058,pr*.061,'#ffffffc2');c.restore();
  }
  mouth(i,p,n){
    const c=this.ctx,mut=n.muted;
    const speak=n.amp*(1-mut),round=n.vowel==='o'||n.vowel==='u',tall=n.vowel==='a';
    let h=p.mouthH*(1-mut)+n.reach*3+speak*(tall?25:round?22:12)+n.smile*6;
    let w=p.mouthW*(1-(round?.41:.12)*speak)+n.reach*1.3;
    c.save();c.translate(0,p.mouthY+n.amp*2);c.rotate(i===1?.087:0);
    c.lineCap='round';c.lineJoin='round';
    if(h<5.1||mut>.56){
      c.beginPath();c.moveTo(-w*.77,-1.3);c.quadraticCurveTo(0,7*(1-mut),w*.78,-1.5);c.lineWidth=4.6;c.strokeStyle='#1b1111';c.stroke();
    }else if((i===4&&speak<.06&&n.reach<.2&&n.smile<.1)){
      this.ellipse(0,1,9,10,this.grad(0,-8,0,9,'#170e0c','#34201e'));this.ellipse(0,6,5,2.75,'#fe7159');
    }else{
      c.translate(0,-(h-p.mouthH)*.25);
      const shape=new Path2D(),a=speak*(round?.98:.28);
      const top=-(i===2?4:2)-h*a*.54;
      shape.moveTo(-w,-2);
      shape.bezierCurveTo(-w,-8-h*a*.24,-w*.53,top+1,0,top+2);
      shape.bezierCurveTo(w*.53,top+1,w,-8-h*a*.24,w,-2);
      shape.bezierCurveTo(w,h*.51,w*.53,h,0,h);shape.bezierCurveTo(-w*.53,h,-w,h*.55,-w,-2);
      this.radial(0,0,w*1.34,h*1.22,'#19090f99','#19090f66','#19090f00');
      c.fillStyle=this.grad(0,-4,0,h,'#0c090e','#231114','#48151d');c.fill(shape);c.clip(shape);
      this.ellipse(1,h*.99,w*.69,h*.44,this.grad(0,h*.49,0,h,'#ff847f','#fa4952'));
      if(i===2||i===0){
        c.fillStyle=this.grad(0,top,0,top+9,'#dad8d3','#fffef9');
        c.beginPath();c.roundRect(i===2?-15:2,top-4,i===2?12:8,i===2?14:9,3.5);c.fill();
        if(i===2){c.beginPath();c.roundRect(-2,top-4,12,13,3.5);c.fill()}
      }
    }
    c.restore()
  }
  character(i,t){
    const c=this.ctx,n=this.nodes[i],p=this.props[i],img=this.images[i];
    c.save();c.translate(n.x,n.y);c.scale(n.unit,n.unit);
    this.foot(i,-1);this.foot(i,1);
    c.translate(n.dx,-p.cy*n.sy-n.lift);c.rotate(n.lean);c.scale(n.sx,n.sy);
    if(i===0)this.band();
    c.globalAlpha=1-n.muted*.44;
    c.drawImage(img,-img.width/6,-img.height/6,img.width/3,img.height/3);
    c.globalAlpha=1;
    if(i===0){this.phones(-1);this.phones(1)}
    c.translate(p.cx+n.lx*7.2,p.eyeY+n.ly*5+n.scale*9+Math.sin(t*2.6+i*2)*.7);
    if(i===1){c.translate(0,-p.eyeY);this.glasses()}
    else{
      const left=p.eyeR*(i===0?1.04:1),right=p.eyeR*(i===4?.93:1);
      for(const dir of [-1,1])this.radial(dir*p.spread+3,6,p.eyeR*1.49,p.eyeR*1.5,'#17091cca','#13081593','#24101c55','#27000f00');
      this.eye(p.spread,0,right,n,i,1);
      this.eye(-p.spread,0,left,n,i,-1);
      c.translate(0,-p.eyeY)
    }
    this.mouth(i,p,n);
    c.restore()
  }
}
