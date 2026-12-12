process.chdir(__dirname);
const fs=require('fs');
const read=name=>fs.readFileSync(name,'utf8').trim();
const bodies=Array.from({length:5},(_,i)=>'data:image/webp;base64,'+fs.readFileSync('fur'+i+'.webp').toString('base64'));
const html=read('index.template.html').replace('<!-- LOGO -->',()=>read('logo.svg'))
  .replace('/* STYLE */',()=>read('style.css')).replace('/* STAGE */',()=>read('stage.js'))
  .replace('/* AUDIO */',()=>read('audio.js')).replace('/* TAPES */',()=>read('tapes.js'))
  .replace('/* MAIN */',()=>read('main.js')).replace('/* BODIES */[]',()=>JSON.stringify(bodies));
fs.writeFileSync('../index.html',html);

