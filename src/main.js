'use strict';
const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q));
const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const swap=(btn,id)=>btn.querySelector('use').setAttribute('href','#i-'+id);
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const models=['鼓点','贝斯','主唱','键盘','铃铛'].map((role,i)=>({
  role, key:'ASDFG'[i], tint:['#ff9874','#c4ef57','#93b4ff','#ffb6d4','#ffda58'][i],
  on:true,hover:false,drag:false,shift:0,pitch:0
}));
const images=bodies.map(src=>Object.assign(new Image(),{src}));
const studio=$('#studio');
const scene=$('#scene'),stage=new FuzzStage(scene,images,models);
const presets=FuzzAudio.presets;
const meter=$('.meter');
meter.innerHTML='<i></i>'.repeat(16);
const lamps=Array.from(meter.children);
const sound=new FuzzAudio({onHit:(...args)=>stage.hit(...args),onStep:step=>{
   if(!playing)return;
   if(studio.open)lightGrid(step);
   const pos=Math.floor(step/4);
   if(step===0)stage.phase=0;
   lamps.forEach((l,j)=>l.className=j===pos?'current':j<pos?'on':'');
}});
let playing=false,muted=false,preset=0,bpm=presets[0].bpm,rec=null,making=false,solo=null;
let playVersion=0,noticeTimer,lastDraw=-1000;
function notify(message,ms=1600){
 if(studio.open) {
  const p=$('.studio-tip');const old=p.dataset.label||p.textContent;p.dataset.label=old;p.textContent=message;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>p.textContent=old,ms);return
 }
 const el=$('#notice');clearTimeout(noticeTimer);el.textContent=message;el.classList.add('show');
 noticeTimer=setTimeout(()=>el.classList.remove('show'),ms);
}
for(const [i,m] of models.entries()){
 const btn=document.createElement('button');
 btn.className='member';btn.style.setProperty('--tint',m.tint);
 btn.setAttribute('aria-label',m.role+' '+m.key);
 btn.setAttribute('aria-keyshortcuts',m.key);
 btn.setAttribute('aria-pressed','true');
 btn.innerHTML='<span class="identity"><kbd>'+m.key+'</kbd><b>'+m.role+'</b></span><span class="pitch-flag" hidden></span><span class="gauge" hidden aria-hidden="true">'+'<span></span>'.repeat(5)+'</span>';
 $('.performers').appendChild(btn);m.btn=btn;
}
function layout(){
 stage.resize(models.map(m=>m.btn.getBoundingClientRect()));
}
function render(time){
 const active=playing||stage.particles.length||models.some(m=>m.hover||m.drag);
 const budget=active?11:31;
 if(time-lastDraw>=budget){stage.frame(time);lastDraw=time}
 requestAnimationFrame(render);
}
const sizing=new ResizeObserver(layout);sizing.observe($('#app'));models.forEach(m=>sizing.observe(m.btn));
Promise.all(images.map(img=>img.decode())).then(()=>{
 stage.ready=true;layout();requestAnimationFrame(render);
});
document.addEventListener('pointermove',e=>{
 const rect=scene.getBoundingClientRect();if(e.pointerType!=='touch'||e.buttons)stage.look(e.clientX-rect.left,e.clientY-rect.top)
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>stage.look(null));
const playBtn=$('#play'),diceBtn=$('#dice'),resetBtn=$('#reset'),recordBtn=$('#record');
const songBtn=$('#song'),speedBtn=$('#speed'),songMenu=$('#songs'),speedMenu=$('#speed-range');
function showState(){
 playBtn.setAttribute('aria-label',playing?'暂停':'播放');swap(playBtn,playing?'pause':'play');
 $('#tip-click').textContent=playing?'点击毛球开关声部':'点击毛球试听';
 stage.playing=playing;
 if(studio.open)updateTransport();
 if(!playing)lamps.forEach(l=>l.className='');
}
async function start(){
 if(playing) return true;
 const id=++playVersion;
 if(!models.some(m=>m.on))models.forEach((_,i)=>voice(i,true));
 if(studio.open)syncLabels();
 playing=true;showState();
 try{await sound.play();return id===playVersion&&playing}
 catch(error){if(id===playVersion){playing=false;showState();notify('无法启动声音，请在浏览器中打开此页')}return false}
}
async function pause(){
 ++playVersion;playing=false;showState();
 sound.pause();
 if(rec)await finishRecording();
}
function togglePlay(){if(playing)pause();else start()}
playBtn.onclick=togglePlay;
function mute(value){
 muted=value;sound.setVolume(muted?0:.8);
 const btn=$('#sound');swap(btn,muted?'silent':'sound');btn.setAttribute('aria-label',btn.title=muted?'开启声音':'静音');
}
$('#sound').onclick=()=>mute(!muted);
function voice(i,on){
 const m=models[i];m.on=on;sound.setVoice(i,on);
 m.btn.classList.toggle('quiet',!on);
 m.btn.setAttribute('aria-pressed',String(on));
}
function setPitch(i,pitch,preview=true){
 const m=models[i],flag=m.btn.querySelector('.pitch-flag');
 m.pitch=pitch;sound.setPitch(i,pitch);flag.textContent=pitch>0?'+'+pitch:String(pitch);
 flag.hidden=!pitch;
 Array.from(m.btn.querySelector('.gauge').children).forEach((span,j)=>span.classList.toggle('active',j===2-pitch));
 if(preview){
   if(!m.on){voice(i,true);solo=null}
   if(!playing||stage.nodes[i].amp<.08)sound.preview(i);
 }
 m.btn.setAttribute('aria-label',m.role+' '+m.key+'，音高'+flag.textContent);
}
function press(i,held=false){
 const m=models[i];
 solo=null;
 if(playing){
   voice(i,!m.on);
   if(m.on){stage.pop(i,.86);sound.preview(i)}
   else{stage.nodes[i].sv=-2.6;stage.nodes[i].env=0}
   if(!models.some(m=>m.on))notify('所有声部已休息，点任意毛球加入');
 }else{
   if(!m.on)voice(i,true);
   stage.pop(i);sound.preview(i)
 }
 if(!held){
   m.btn.classList.add('down');
   window.setTimeout(()=>m.btn.classList.remove('down'),125)
 }
}
function toggleSolo(i){
 if(solo?.i===i){
    models.forEach((_,j)=>voice(j,solo.backup[j]));solo=null;
    notify('恢复合奏');return
 }
 solo={i,backup:solo?.backup||models.map(m=>m.on)};
 models.forEach((_,j)=>voice(j,i===j));stage.pop(i);
 if(!playing)start();else sound.preview(i);
 notify(models[i].role+'独奏');
}
for(const [i,m] of models.entries()){
 const btn=m.btn,gauge=btn.querySelector('.gauge');
 let gesture;
 btn.onpointerenter=()=>m.hover=true;
 btn.onpointerleave=()=>{if(!gesture)m.hover=false};
 btn.onpointerdown=e=>{
   if(e.button!==0||gesture)return;
   closePopovers();
   btn.setPointerCapture(e.pointerId);
   gesture={id:e.pointerId,y:e.clientY,origin:m.pitch,step:clamp(btn.clientHeight*.18,26,51)};
   btn.classList.add('down');stage.nodes[i].sv=-1.9;
 };
 btn.onpointermove=e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   const dy=gesture.y-e.clientY;
   if(Math.abs(dy)<8&&!m.drag)return;
   const first=!m.drag;
   m.drag=true;
   gauge.hidden=false;
   m.shift=clamp(gesture.origin+dy/gesture.step,-2.18,2.18);
   const value=clamp(Math.round(m.shift),-2,2);
   if(first||value!==m.pitch){
     setPitch(i,value);stage.confetti(i,1)
   }
 };
 function end(e){
   if(!gesture||gesture.id!==e.pointerId)return;
   if(e.type==='pointerup'&&!m.drag){if(e.shiftKey)toggleSolo(i);else press(i,true)}
   if(m.drag&&e.type==='pointercancel')setPitch(i,gesture.origin,false);
   if(m.drag)stage.nodes[i].sv=1.3;
   gauge.hidden=true;
   m.drag=false;gesture=null;
   btn.classList.remove('down');m.hover=e.pointerType==='mouse'&&btn.matches(':hover');
   if(e.pointerType!=='mouse')stage.look(null)
 }
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=end;
 btn.onclick=e=>{if(e.detail===0)press(i)};
 btn.onkeydown=e=>{
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault();setPitch(i,clamp(m.pitch+(e.key==='ArrowUp'?1:-1),-2,2))
   }
 };
 btn.oncontextmenu=e=>e.preventDefault()
}
function setSpeed(value){
 bpm=clamp(Math.round(value),64,156);stage.bpm=bpm;
 $('#bpm').textContent=bpm;$('#range').value=bpm;sound.setBpm(bpm);
 $('#slower').disabled=bpm===64;$('#faster').disabled=bpm===156
}
function closePopovers(){
 songMenu.hidden=speedMenu.hidden=true;
 songBtn.setAttribute('aria-expanded','false');speedBtn.setAttribute('aria-expanded','false');
}
function pop(btn,menu){
 const open=menu.hidden;closePopovers();
 btn.setAttribute('aria-expanded',String(open));menu.hidden=!open
}
songBtn.onclick=()=>pop(songBtn,songMenu);speedBtn.onclick=()=>pop(speedBtn,speedMenu);
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.popover,#song,#speed'))closePopovers()
});
document.addEventListener('focusin',e=>{
 if(!e.target.closest('.popover,#song,#speed'))closePopovers()
});
function selectSong(i){
 preset=i;setSpeed(presets[i].bpm);sound.setPreset(i);stage.phase=0;
 $('#song-name').textContent=presets[i].name;
 $$('#songs button').forEach((b,j)=>{b.classList.toggle('chosen',i===j);b.setAttribute('aria-pressed',String(i===j))});
 closePopovers()
}
presets.forEach((p,i)=>{
 const btn=document.createElement('button');
 btn.innerHTML=icon('check')+p.name+'<small>'+p.bpm+' BPM</small>';
 btn.onclick=()=>{
   selectSong(i);songBtn.focus({preventScroll:true});
   if(!playing)start();
 };songMenu.append(btn)
});
selectSong(0);showState();
$('#range').oninput=e=>setSpeed(e.target.valueAsNumber);
for(const [id,dir] of [['#slower',-1],['#faster',1]]){
 const btn=$(id);let hold,held=false;
 function end(){clearTimeout(hold);clearInterval(hold)}
 btn.onpointerdown=e=>{
   if(e.button!==0)return;
   held=false;btn.setPointerCapture(e.pointerId);
   hold=setTimeout(()=>{
     held=true;setSpeed(bpm+dir);hold=setInterval(()=>setSpeed(bpm+dir),86)
   },400)
 };
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=end;
 btn.onclick=e=>{if(!held||!e.detail)setSpeed(bpm+dir);held=false}
}
function flip(btn){
 btn.classList.remove('flip');void btn.offsetWidth;btn.classList.add('flip')
}
function remix(){
 flip(diceBtn);solo=null;
 const rest=1+Math.floor(Math.random()*4),skip=Math.random()>.18;
 const deltas=[-12,-7,-4,4,7,12];
 setSpeed(presets[preset].bpm+deltas[Math.floor(Math.random()*deltas.length)]);
 models.forEach((m,i)=>{
  voice(i,i!==rest||!skip);
  let n=Math.floor(Math.random()*5)-2;
  if(i===1)n=[-1,0,0,0,2][n+2];
  setPitch(i,n,false);
  if(m.on)stage.pop(i,.53+Math.random()*.55)
 });
 if(!playing)start()
}
diceBtn.onclick=remix;
resetBtn.onclick=()=>{
 flip(resetBtn);solo=null;
 models.forEach((m,i)=>{voice(i,true);setPitch(i,0,false);stage.nodes[i].sv=1.6});
 selectSong(preset);notify('已重置音高、速度和声部')
};
const guide=$('#guide'),vault=$('#vault');
function display(dialog){
 closePopovers();dialog.showModal();
}
$('#help').onclick=()=>display(guide);
$('.start').onclick=()=>guide.close();
for(const dialog of [guide,vault]){
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
 })
}
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||guide.open||vault.open)return;
 if(studio.open){
  if(e.code==='Space'&&!keyNavigation){e.preventDefault();if(!e.repeat)togglePlay()}
  if(e.code==='KeyB'&&!e.repeat)studio.close();
  return
 }
 if(e.code==='KeyB'&&!e.repeat){openEditor();return}
 if(e.code==='Escape'){closePopovers();return}
 const i=models.findIndex(m=>e.code==='Key'+m.key);
 if(i!==-1){
   e.preventDefault();if(e.repeat)return;
   if(e.shiftKey)toggleSolo(i);else press(i);return
 }
 if(e.code==='Space'){
   if(e.target.matches('input')||keyNavigation&&e.target.matches('button:not(#play)'))return;
   e.preventDefault();if(!e.repeat){closePopovers();togglePlay()}return
 }
 if(!e.repeat&&e.code==='KeyL')nightMode()
});
let keyNavigation=false;
document.addEventListener('keydown',e=>{if(e.key==='Tab'){keyNavigation=true;document.body.classList.add('nav-keys')}},true);
document.addEventListener('pointerdown',()=>{keyNavigation=false;document.body.classList.remove('nav-keys')},true);
const clockText=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
function countTapes(items){const b=$('#badge');b.hidden=!items.length;b.textContent=items.length>99?'99+':String(items.length)}
TapeStore.list().then(countTapes);
function recState(active){
 const label=active?'停止录音':'开始录音';
 recordBtn.setAttribute('aria-label',label);recordBtn.title=label;
 recordBtn.classList.toggle('busy',active);
 recordBtn.querySelector('span').textContent=active?'00:00':'录音';
 $('#sound').disabled=active;
}
async function beginRecording(){
 if(making||rec)return;
 making=true;recordBtn.disabled=true;
 try{
   if(muted)mute(false);
   if(!models.some(m=>m.on))models.forEach((_,i)=>voice(i,true));
   if(!playing&&!(await start()))return;
   await sound.play();
   if(!playing)return;
   sound.startRecording();
   rec={start:performance.now(),preset,bpm};
   recState(true);
   rec.timer=setInterval(()=>{
    if(!rec)return;
    const elapsed=(performance.now()-rec.start)/1000;
    recordBtn.querySelector('span').textContent=clockText(elapsed);
    if(elapsed>=180)finishRecording()
   },160)
 }catch{notify('当前浏览器无法录制，请试试 Chrome')}
 finally{making=false;recordBtn.disabled=false}
}
async function finishRecording(){
 if(!rec||making)return;
 const take=rec;rec=null;making=true;clearInterval(take.timer);
 if(studio.open)updateTransport();
 recState(false);recordBtn.disabled=true;
 try{
  const blob=await sound.stopRecording();
  if(!blob||blob.size<2048){notify('录音太短，再录一次吧');return}
  const num=String((await TapeStore.list()).length+1).padStart(2,'0');
  const item=await TapeStore.save({name:presets[take.preset].name+' · '+num,bpm:take.bpm,preset:take.preset,blob});
  countTapes(await TapeStore.list());
  notify(item.volatile?'录音只在本页保留，请及时下载':'已保存至「我的录音」',2400);
 }catch{notify('录音保存失败，请重试')}
 finally{making=false;recordBtn.disabled=false}
}
recordBtn.onclick=()=>rec?finishRecording():beginRecording();
window.addEventListener('beforeunload',e=>{if(rec||making){e.preventDefault();e.returnValue=''}});
let nowListening=null;
function stopTape(){
 if(!nowListening)return;
 const p=nowListening;nowListening=null;
 p.audio.pause();URL.revokeObjectURL(p.url);p.audio.removeAttribute('src');p.audio.load();p.reset()
}
vault.onclose=()=>{stopTape();$('#tapes').replaceChildren()};
function fileDownload(item){
 const a=document.createElement('a'),url=URL.createObjectURL(item.blob);
 a.href=url;a.download='FuzzJam - '+item.name.replace(/[\\/:*?"<>|]/g,'_')+'.wav';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
function addTape(item){
 const el=document.createElement('section');el.className='take';
 el.innerHTML='<div class="take-head"><b></b><button class="edit" aria-label="重命名" title="重命名">'+icon('pen')+'</button><button class="save" aria-label="下载 WAV" title="下载 WAV">'+icon('save')+'</button><button class="delete" aria-label="删除" title="删除">'+icon('trash')+'</button></div><div class="take-confirm" hidden><span>删除这段录音？</span><button>取消</button><button>确认删除</button></div><small></small><div class="track"><button class="circle-button" aria-label="播放录音">'+icon('play')+'</button><canvas width="620" height="70" aria-label="播放进度"></canvas><time></time></div>';
 const q=s=>el.querySelector(s),head=q('.take-head'),confirm=q('.take-confirm'),pen=q('.edit'),title=q('b'),play=q('.track button'),time=q('time'),wave=q('canvas');
 time.textContent=clockText(Math.ceil(item.duration));title.textContent=title.title=item.name;
 const date=new Date(item.created);
 q('small').textContent=date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'   ·   '+item.bpm+' BPM'+(item.volatile?'   ·   临时录音':'');
 let peaks,position=0,progress=0;
 const draw=()=>{
   const c=wave.getContext('2d'),count=75;
   c.clearRect(0,0,620,70);
   for(let i=0;i<count;i++){
     const h=peaks?Math.max(5,Math.sqrt(peaks[i])*71):5;
     c.fillStyle=i/count<progress?'#315dfa':'#aaa9a2';c.beginPath();c.roundRect(i*620/count,35-h/2,5.6,h,3);c.fill()
   }
 };
 draw();
 el.loadWave=async()=>{peaks=await TapeStore.peaks(item.blob,75);draw()};
 const reset=()=>{
   position=progress=0;time.textContent=clockText(Math.ceil(item.duration));draw();
   play.setAttribute('aria-label','播放录音');swap(play,'play')
 };
 const update=()=>{
   if(nowListening?.el!==el)return;
   const audio=nowListening.audio;
   position=audio.currentTime;progress=position/item.duration;
   time.textContent=clockText(position);draw();
   if(!audio.paused)requestAnimationFrame(update);
 };
 const toggle=async()=>{
   if(!nowListening||nowListening.el!==el){
     stopTape();const url=URL.createObjectURL(item.blob);
     const audio=new Audio(url);
     nowListening={el,url,audio,reset};
     audio.onended=()=>{if(nowListening?.el===el)stopTape()};
     if(position)audio.currentTime=position
   }
   const a=nowListening.audio;
   if(a.paused){
     try{await a.play()}catch{if(nowListening?.el===el){stopTape();q('small').textContent='无法播放，可下载 WAV 后试听'}return}
     if(nowListening?.audio!==a)return;
     play.setAttribute('aria-label','暂停录音');swap(play,'pause');update()
   }else{a.pause();play.setAttribute('aria-label','继续播放录音');swap(play,'play')}
 };
 play.onclick=toggle;
 wave.onclick=e=>{
   progress=clamp(e.offsetX/wave.clientWidth,0,.999);position=item.duration*progress;
   if(nowListening?.el===el)nowListening.audio.currentTime=position;
   time.textContent=clockText(position);draw()
 };
 q('.save').onclick=()=>fileDownload(item);
 pen.onclick=()=>{
   const field=head.querySelector('input');
   if(field){field.blur();return}
   const input=document.createElement('input');input.maxLength=42;input.value=item.name;input.setAttribute('aria-label','录音名称');
   head.insertBefore(input,title);title.hidden=true;swap(pen,'check');input.focus();input.select();
   input.onblur=async()=>{
    const name=input.value.trim();pen.disabled=true;
    input.remove();title.hidden=false;swap(pen,'pen');
    if(name&&name!==item.name)try{
      await TapeStore.rename(item.id,name);item.name=name;title.textContent=title.title=name
    }catch{q('small').textContent='未能保存名称，请重试'}
    pen.disabled=false
   };
   input.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'){e.preventDefault();input.blur()}
    if(e.key==='Escape'){e.stopPropagation();e.preventDefault();input.value=item.name;input.blur()}
   }
 };
 pen.onpointerdown=e=>{if(head.querySelector('input'))e.preventDefault()};
 q('.delete').onclick=()=>{head.hidden=true;confirm.hidden=false};
 q('.take-confirm button').onclick=()=>{head.hidden=false;confirm.hidden=true};
 q('.take-confirm button:last-child').onclick=async()=>{
   if(nowListening?.el===el)stopTape();
   try{await TapeStore.remove(item.id);el.remove();
    const items=await TapeStore.list();countTapes(items);
    if(!items.length)renderTapes(items)
   }catch{q('small').textContent='删除失败，请重试'}
 };
 $('#tapes').appendChild(el);return el;
}
async function renderTapes(items){
 const container=$('#tapes');container.replaceChildren();countTapes(items);
 $('.footnote').textContent=items.some(t=>t.volatile)||!TapeStore.persistent?'本次存储受限，请在关闭前下载临时录音。':'录音保存在当前浏览器里，下载 WAV 可长期保留。';
 if(!items.length){container.innerHTML='<div class="blank">'+icon('tape')+'<b>还没有录音</b><p>点舞台下方的「录音」，留下第一段合奏。</p></div>';return}
 const entries=items.map(addTape);container.scrollTop=0;
 for(const el of entries){if(!el.isConnected)break;await el.loadWave().catch(()=>{})}
}
$('#library').onclick=async()=>{
 if(making){notify('正在处理录音，请稍候');return}
 if(playing||rec)await pause();
 const items=await TapeStore.list();display(vault);renderTapes(items)
};
/* A second stage behind the little black mascot. */
let dark=false,lightingTime=0;
const characterColors=['#ff6741','#bff157','#628bff','#ff8fca','#ffcf44'];
const flash=new Path2D('M0 -1 Q.11 -.12 .82 0 Q.11 .1 0 1 Q-.12 .11 -.85 0 Q-.1 -.11 0 -1');
const dust=Array.from({length:119},(_,j)=>({x:Math.random(),y:Math.random()*.78,
 size:Math.random()*1.3+.32,speed:Math.random()*.63+.67,shape:j%11===0}));

function nightMode(){
 dark=!dark;
 document.querySelector('.brand').setAttribute('aria-pressed',String(dark));
 document.body.classList.toggle('night',dark);
 document.querySelector('meta[name=theme-color]').content=dark?'#0c0b23':'#faf9f5';
 if(!stage.less)for(let i=0;i<5;i++)stage.confetti(i,3);
}
$('.brand').onclick=nightMode;
function neon(now,dt){
 const c=stage.ctx,w=stage.w,h=stage.h;
 const gain=stage.less?0:1;
 if(!stage.less)lightingTime+=dt*(playing?bpm/104:.29);
 const t=lightingTime;
 c.save();
 c.globalCompositeOperation='lighter';
 const level=(playing&&gain)?(.5+.5*Math.sin(stage.phase-.7)):0;
 const f=stage.nodes[4].y;
 const row2=stage.nodes[0].y;
 const radius=Math.min(w,h*2);
 const small=row2!==f;
 const color=['#b370ff','#4d7efe','#6067ff','#fb51c8'];
 for(let k=0;k<4;k++){
   const x0=w*[.09,.245,.755,.91][k];
   const target=w*([.34,.22,.76,.64][k]+.129*Math.sin(t*.97+k*2.22));
   const dx=target-x0;
   const baseW=radius*(small?.34:.182);
   const x1=target-dx*.11,y1=f*.89;
   c.save();
   c.translate(x0,-5);c.transform(1,0,(x1-x0)/y1,1,0,0);
   c.globalAlpha=(.135+.055*Math.sin(t*1.47+k*3)+.048*level)*(small?.72:1);
   const g=c.createLinearGradient(0,0,0,f*1.04);
   g.addColorStop(0,color[k]+'ff');g.addColorStop(.43,color[k]+'89');g.addColorStop(1,color[k]+'00');
   c.fillStyle=g;
   for(let j=0;j<3;j++){
     const r=baseW*(1-j*.21);
     c.beginPath();c.moveTo(-9,0);c.lineTo(9,0);c.lineTo(r,f*1.03);c.lineTo(-r,f*1.03);c.closePath();c.fill()
   }
   c.restore()
 }
 for(const [i,n] of stage.nodes.entries()){
   const x=n.x, y=n.y, u=n.unit, glow=characterColors[i];
   c.globalAlpha=.27+n.amp*.18*gain;
   stage.radial(x,y-90*u,205*u,205*u,glow+'d0',glow+'40',glow+'00');
   c.globalAlpha=.7+n.amp*.22*gain;
   stage.radial(x,y-1,172*u,27*u,glow+'df',glow+'76',glow+'28',glow+'00');
   stage.radial(x,y+11*u,138*u,74*u,glow+'6a',glow+'18',glow+'00');
   const px=x+(10+7*Math.sin(t+i))*u;
   for(let j=0;j<11;j++){
    const v=(j*43.23+i*1.1618*33+t*28)%183;
    const sp=(n.wave*.23+.19)*Math.sin(v/183*Math.PI);
    c.globalAlpha=(.4+.4*Math.sin(t+i+j))*sp;
    const gx=px+Math.cos(j*3+i)*u*(108+26*Math.sin(t*.51+j*76));
    const r=(2+(j%4))*u;
    stage.ellipse(gx,y-v*u,r,r,glow);
   }
 }
 for(const p of dust){
   let x=p.x*w+Math.sin(t*.5+p.x*55)*4,y=p.y*h+Math.cos(t*.56+p.y*30)*6;
   c.globalAlpha=(.24+.72*(.5+.5*Math.sin(t*p.speed*3+p.x*25)))*(p.shape?1:.73);
   if(p.shape){c.save();c.translate(x,y);let s=(3+3.2*p.size)*(small?.66:1);c.scale(s,s);c.fillStyle='#fff9fc';c.fill(flash);c.restore()}
   else stage.ellipse(x,y,p.size,p.size,'#c5ceff');
 }
 c.restore()
}


const narrow=matchMedia('(max-width:635px)'),piano=$('#piano'),sectionBtn=$('#section-play');
const paints=['#ff805b','#b1e633','#6d93ff','#fc8fbd','#ffcb3a'];
let bar=0,drawing=null,lastLit=-1;
const undoStack=presets.map(()=>[]);
const unedited=presets.map((_,i)=>sound.pattern(i));
function restoreSong(p,saved){
 const old=sound.pattern(p);
 saved.forEach((row,i)=>row.forEach((val,j)=>{
   if(old[i][j]!==val)sound.setStep(p,i,j,val)
 }));
}
function remember(){
 try{
  const id='fuzz-jam-pattern-'+preset;
  const newState=JSON.stringify(sound.pattern(preset));
  if(newState===JSON.stringify(unedited[preset]))localStorage.removeItem(id);
  else localStorage.setItem(id,newState)
 }catch{}
}
for(let i=0;i<presets.length;i++){
 try{
   const p=JSON.parse(localStorage.getItem('fuzz-jam-pattern-'+i));
   if(Array.isArray(p)&&p.length===5&&p.every(r=>Array.isArray(r)&&r.length===64&&r.every(c=>typeof c==='boolean')))restoreSong(i,p)
 }catch{}
}
function checkpoint(){
 const stack=undoStack[preset];
 stack.push({bar,pattern:sound.pattern(preset)});
 if(stack.length>48)stack.shift();
 $('#undo').disabled=false
}
function lightGrid(step){
 if(lastLit===step)return;
 lastLit=step;
 $$('#piano .cursor').forEach(c=>c.classList.remove('cursor'));
 if(step>=0)$$('#piano [data-time="'+step+'"]').forEach(c=>c.classList.add('cursor'))
}
function updateTransport(){
 swap(sectionBtn,playing?'pause':'play');
 sectionBtn.setAttribute('aria-label',playing?'暂停':'播放本节');
 if(!playing)lightGrid(-1);
 $('.tune-label b').textContent=presets[preset].name;
 $('.tune-label small').textContent=(rec?'● REC · ':'')+bpm+' BPM';
 $('.tune-label small').style.color=rec?'#d93429':''
}
function makeGrid(){
 piano.replaceChildren();drawing=null;lastLit=-1;
 const p=sound.pattern(preset),count=narrow.matches?8:16;
 for(let offset=0;offset<16;offset+=count){
  const page=document.createElement('div');page.className='page';page.append(document.createElement('span'));
  for(let j=offset;j<offset+count;j++){
   const label=document.createElement('span');label.className='beat'+(j%4?'':' accent');
   label.dataset.time=bar*16+j;label.textContent=String(j+1);page.appendChild(label)
  }
  for(const [i,m] of models.entries()){
   const label=document.createElement('button');label.className='part';label.textContent=m.role;
   label.style.setProperty('--shade',paints[i]);label.setAttribute('aria-pressed',m.on);label.title='开关'+m.role;
   label.onclick=()=>{solo=null;voice(i,!m.on);if(!playing&&m.on)sound.preview(i);syncLabels()};
   page.appendChild(label);
   for(let j=offset;j<offset+count;j++){
     const t=bar*16+j,cell=document.createElement('button');
     cell.className='tile'+(j%4?'':' accent');
     cell.setAttribute('aria-label',m.role+' 第'+(j+1)+'格');cell.setAttribute('aria-pressed',p[i][t]);
     cell.dataset.voice=i;cell.dataset.time=t;
     cell.style.setProperty('--shade',paints[i]);
     cell.onclick=e=>{if(!e.detail){checkpoint();markCell(cell,cell.getAttribute('aria-pressed')!=='true');remember()}};
     page.appendChild(cell)
   }
  }
  piano.appendChild(page);
 }
 $('#undo').disabled=undoStack[preset].length===0;
 $$('#bars button').forEach((b,i)=>{
   b.textContent=narrow.matches?i+1:'第 '+(i+1)+' 节';b.setAttribute('aria-pressed',i===bar)
 });
}
function syncLabels(){
 $$('#piano .part').forEach((c,i)=>c.setAttribute('aria-pressed',models[i%5].on))
}
function markCell(cell,on){
 if(!cell||cell.getAttribute('aria-pressed')===String(on))return;
 const i=Number(cell.dataset.voice),step=Number(cell.dataset.time);
 cell.setAttribute('aria-pressed',String(on));sound.setStep(preset,i,step,on);
 if(on){
  if(!models[i].on){voice(i,true);solo=null;syncLabels()}
  if(!playing)sound.auditionCell(i,step)
 }
}
piano.onpointerdown=e=>{
 const target=e.target.closest('.tile');if(e.button!==0||!target||drawing)return;
 piano.setPointerCapture(e.pointerId);
 drawing={id:e.pointerId,value:target.getAttribute('aria-pressed')!=='true',x:e.clientX,y:e.clientY};
 checkpoint();markCell(target,drawing.value)
};
piano.onpointermove=e=>{
 if(e.pointerId!==drawing?.id)return;
 const dx=e.clientX-drawing.x,dy=e.clientY-drawing.y;
 const n=Math.ceil(Math.hypot(dx,dy)/10);
 for(let k=1;k<=n;k++){
  const btn=document.elementFromPoint(drawing.x+dx*k/n,drawing.y+dy*k/n);
  if(btn?.matches('#piano .tile'))markCell(btn,drawing.value)
 }
 drawing.x=e.clientX;drawing.y=e.clientY
};
piano.onpointerup=piano.onpointercancel=piano.onlostpointercapture=e=>{
 if(e.pointerId===drawing?.id){drawing=null;remember()}
};
function changeBar(i){
 bar=i;sound.setBarLoop(bar);makeGrid()
}
for(let i=0;i<4;i++){
 const b=document.createElement('button');
 b.onclick=()=>changeBar(i);b.setAttribute('aria-label','第'+(i+1)+'小节');$('#bars').appendChild(b)
}
$('#clear-bar').onclick=()=>{
 checkpoint();
 for(let i=0;i<5;i++)for(let j=0;j<16;j++)sound.setStep(preset,i,bar*16+j,false);
 makeGrid();remember()
};
$('#reset-bar').onclick=()=>{checkpoint();sound.resetBar(preset,bar);makeGrid();remember()};
$('#undo').onclick=()=>{
 const previous=undoStack[preset].pop();if(!previous)return;
 restoreSong(preset,previous.pattern);if(bar!==previous.bar)changeBar(previous.bar);else makeGrid();remember()
};
function openEditor(){
 clearTimeout(noticeTimer);$('#notice').classList.remove('show');
 const p=$('.studio-tip');if(p.dataset.label)p.textContent=p.dataset.label;
 display(studio);changeBar(Math.floor(sound.step/16));updateTransport()
}
$('#composer').onclick=openEditor;
sectionBtn.onclick=()=>{togglePlay();syncLabels()};
$('#done').onclick=$('#studio .close').onclick=()=>studio.close();
studio.onclose=()=>{sound.setBarLoop(null);remember();drawing=null};
studio.onclick=e=>{const r=studio.getBoundingClientRect();if(e.target===studio&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))studio.close()};
narrow.addEventListener('change',()=>{if(studio.open)makeGrid()});
