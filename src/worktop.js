import * as T from 'three';

const TAU=2*Math.PI;
function gradient(c,x1,y1,x2,y2,stops) {
  const g=c.createLinearGradient(x1,y1,x2,y2);
  for(const [p,color] of stops)g.addColorStop(p,color);
  return g;
}
// Warm pecan, light planed maple, dark walnut, and honey bamboo. Put the
// contrast at the edges of the frame, under the tips of the serving tray.
const woods=[
  ['#b37950','#bb8357','#c2895e','#ac724e','#c08a60'],
  ['#c09165','#c89868','#c89d76','#be8f65','#c59971'],
  ['#976448','#a86e48','#966143','#9c674f','#a47157'],
  ['#b67b46','#b4824c','#b8864e','#bb7d48','#bc8951']
];
const runners={
  beijing:    [0,'#315270','key'],
  shanghai:   [1,'#39596e','wave'],
  guangzhou:  [3,'#3b6764','sprig'],
  chengdu:    [0,'#315b54','sprig'],
  chongqing:  [2,'#5b4241','key'],
  xian:       [0,'#863d33','diamond'],
  wuhan:      [3,'#396063','wave'],
  changsha:   [2,'#355650','check'],
  zhangjiajie:[2,'#38536b','diamond'],
  hangzhou:   [1,'#336064','wave'],
  tianjin:    [0,'#3d5369','check'],
  harbin:     [1,'#723d34','check'],
  kashgar:    [3,'#7a3232','diamond'],
  zibo:       [2,'#345767','key'],
  liuzhou:    [0,'#364873','diamond'],
  shantou:    [1,'#465d6b','wave'],
  dali:       [1,'#295984','bloom'],
  haikou:     [3,'#32655e','sprig']
};
function motif(c,pattern,base) {
  c.strokeStyle='rgba(247,239,200,.39)';
  c.lineCap='round';c.lineJoin='round';
  if(pattern==='check'){
    for(let u=-212;u<210;u+=18){
      c.fillStyle='rgba(240,212,170,.13)';
      c.fillRect(-85,u,170,7);c.fillRect(u,-130,7,320);
      c.fillStyle='rgba(247,235,190,.41)';
      c.fillRect(-85,u-3,170,1);c.fillRect(u-3,-130,1,320);
    }
    return;
  }
  const pitch=pattern==='wave'?24:pattern==='key'?25:pattern==='sprig'?28:36;
  const jump=pattern==='key'?pitch:pitch/2;
  for(let j=-Math.ceil(120/jump);j<190/jump;j++){
    const y=j*jump;
    for(let i=-4;i<=4;i++){
      const x=i*pitch+(jump<pitch?j%2*jump:0);
      c.save();
      c.translate(x,y);
      if(pattern==='wave'){
        c.fillStyle=base;
        for(const r of [12,8.5,5]){
          c.beginPath();c.arc(0,0,r,Math.PI,TAU);
          if(r===12)c.fill();
          c.stroke();
        }
      }else if(pattern==='key'){
        c.beginPath();
        c.moveTo(-11,-8);c.lineTo(-11,10);c.lineTo(10,10);c.lineTo(10,-11);
        c.lineTo(-6,-11);c.lineTo(-6,5);c.lineTo(5,5);c.lineTo(5,-6);
        c.lineTo(-1,-6);c.lineTo(-1,0);c.stroke();
      }else if(pattern==='sprig'){
        c.rotate(.52);
        c.beginPath();c.moveTo(0,10);c.quadraticCurveTo(-1,1,1,-8);c.stroke();
        c.fillStyle='rgba(228,233,177,.29)';
        for(let k=0;k<2;k++){
          c.beginPath();c.ellipse(k?-3:3,k?-2:1,1.8,5.6,k?-.59:.63,0,TAU);c.fill();
        }
      }else if(pattern==='diamond'){
        c.rotate(Math.PI*.25);
        c.strokeRect(-12,-12,24,24);
        c.lineWidth=2;c.strokeRect(-7.9,-7.9,15.8,15.8);
        c.fillStyle=j%2?'#d7aa64':'#d38668';
        c.fillRect(-2.1,-2.1,4.2,4.2);
      }else{
        // Resist-dyed flower with a broken ring of dots.
        c.fillStyle='rgba(225,236,234,.48)';
        for(let k=0;k<6;k++){
          c.rotate(TAU/6);
          c.beginPath();c.ellipse(0,-5,1.7,3.5,.24,0,TAU);c.fill();
          c.fillRect(1,-11,1.25,1.25);
        }
      }
      c.restore();
    }
  }
}

function timber(c,random,tones) {
  c.fillStyle='#734229';
  c.fillRect(0,0,1024,1024);
  for(let j=0;j<12;j++){
    const y=j*89;
    c.save();
    c.translate(0,y);
    c.fillStyle=tones[(j*3+1)%5];
    c.fillRect(0,1,1024,88);
    c.beginPath();
    c.rect(0,1,1024,87);
    c.clip();
    const knot=80+830*random(),v=18+random()*52;
    const slope=random()*.012-.006;
    for(let i=0;i<57;i++){
      const base=random()*93-2;
      c.strokeStyle=random()>.53?'rgba(255,216,158,.15)':'rgba(72,34,17,.11)';
      c.lineWidth=.26+random()*1.5;
      c.beginPath();
      for(let x=0;x<=1024;x+=12){
        const dx=(x-knot)/70,dy=(base-v)/22;
        const distort=Math.exp(-dx*dx-dy*dy)*Math.sign(dy)*10;
        c.lineTo(x,base+(x-480)*slope+distort+Math.sin(x*.022+base*.083+j)*2.2+Math.sin(x*.05+base*.035)+random()*.67);
      }
      c.stroke();
    }
    for(let k=0;k<6;k++){
      c.strokeStyle=k===0?'rgba(66,32,10,.30)':'rgba(87,41,18,.14)';
      c.beginPath();
      c.ellipse(knot,v,4+k*3.7,1.6+k*1.15,.025,0,TAU);
      c.stroke();
    }
    c.fillStyle='rgba(255,218,168,.37)';
    c.fillRect(0,1,1024,1.2);
    c.restore();
  }
}

// Indigo resist print under the serving tray, including a stitched selvedge.
// The two borders are different so the rotated runner still reads at a glance.
function textile(c,indigo,pattern,random){
  c.save();
  c.translate(714,267);
  c.rotate(-.087);
  c.fillStyle='rgba(51,29,15,.23)';
  c.fillRect(-91,-117,189,306);
  c.fillStyle=indigo;
  c.fillRect(-92,-119,187,304);
  c.fillStyle='rgba(233,232,200,.62)';
  for (const u of [-87,-79,80,86]) c.fillRect(u,-119,u%2===0?2.4:1,304);
  c.fillRect(-90,-114,183,1.4);c.fillRect(-90,179,183,1.4);
  c.save();
  c.beginPath();
  c.rect(-74,-114,150,292);
  c.clip();
  motif(c,pattern,indigo);
  c.restore();
  for(let v=-119;v<185;v+=2){
    c.fillStyle=random()>.5?'rgba(245,231,179,.094)':'rgba(16,25,35,.11)';
    c.fillRect(-91,v,185,.95);
  }
  for(let x=-90;x<94;x+=2.8){
    c.fillStyle='rgba(27,37,39,.095)';
    c.fillRect(x,-118,.7,302);
    c.fillStyle=indigo;
    c.fillRect(x,184,1.65,1+random()*3.5);
  }
  c.restore();
}

function daylight(c,random) {
  const shade=gradient(c,0,0,0,600,[
    [0,'rgba(40,20,17,.66)'],[.06,'rgba(62,31,18,.28)'],[.19,'rgba(63,38,29,.10)'],
    [.39,'rgba(255,231,164,.07)'],[.67,'rgba(82,41,23,.11)'],[1,'rgba(50,29,27,.49)']]);
  c.fillStyle=shade;
  c.fillRect(0,0,1024,1024);
  // The same projected direction is used for the key light and shelf shadows.
  c.save();
  c.rotate(-.66);
  for(const x of [91,236,376,516,656]){
    c.fillStyle=gradient(c,x,0,x+132,0,[
      [0,'rgba(255,226,142,0)'],[.12,'rgba(255,221,149,.16)'],[.61,'rgba(255,235,178,.18)'],
      [.9,'rgba(255,223,145,.14)'],[1,'rgba(255,215,131,0)']]);
    c.fillRect(x,0,132,1080);
  }
  c.restore();
  // Clusters of overlapping leaf shadows soften the outer planks. Keep the
  // central gesture space unpatterned so that subtle food colours survive.
  const leaf=c.createRadialGradient(0,0,0,0,0,1);
  leaf.addColorStop(0,'rgba(47,46,27,.24)');leaf.addColorStop(.54,'rgba(42,41,31,.14)');
  leaf.addColorStop(1,'rgba(47,46,27,0)');
  c.fillStyle=leaf;
  for(const [px,py] of [[251,155],[301,347],[414,406],[714,85],[804,311],[118,240]]){
    for(let i=0;i<27;i++){
      const a=i*2.399,r=14+random()*78;
      c.save();
      c.translate(px+Math.cos(a)*r*1.3,py+Math.sin(a)*r*.84);
      c.rotate(a-.37);
      c.scale(9+random()*25,5+random()*9);
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
  }
}

// Paint once per kitchen. All static wood, cloth and soft shadows share a
// mipmapped surface in both quality modes. Each unit occupies 64 texels.
export function makeWorktop(scene,ingredientX,cityId) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  let seed=405;
  const random=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const [timberIndex,indigo,pattern]=runners[cityId]||runners.chengdu;
  seed+=cityId.charCodeAt(2)*13+cityId.length*93;
  timber(c,random,woods[timberIndex]);
  textile(c,indigo,pattern,random);
  daylight(c,random);
  function contact(x,z,rx,rz,density) {
    c.save();
    c.translate(512+64*x,192+64*z);
    c.scale(rx*64,rz*64);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(46,18,12,'+density+')');
    g.addColorStop(.58,'rgba(56,26,16,'+density*.82+')');
    g.addColorStop(1,'rgba(69,31,15,0)');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  for(const x of [0,1,2].map(ingredientX)){
    contact(x+.08,-1.49,.562,.54,.47);
    contact(x,-1.56,.366,.36,.77);
  }
  contact(-2.88,1.62,.97,.88,.64);
  contact(-2.86,-.58,1.82,1.6,.56);
  contact(3.19,1.21,1.85,1.53,.61);
  // Thin contact shadows must also read with real-time shadows disabled.
  contact(3.75,2.41,.169,.27,.65);
  for(const z of [2.34,2.458])contact(3.055,z+.04,1.24,.083,.55);
  if(cityId==='chengdu')contact(3.86,-2.34,1.25,.534,.46);
  for(const x of [0,1024]){
    c.fillStyle=gradient(c,x,0,x===0?96:928,0,[[0,'rgba(39,22,16,.74)'],[.54,'rgba(40,22,14,.17)'],[1,'rgba(50,32,21,0)']]);
    c.fillRect(x===0?0:928,0,96,1024);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  // Keep the place setting unique. Side cupboards meet the last plank
  // before the working surface runs out, even at a grazing camera angle.
  const surface=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshStandardMaterial({map:texture,roughness:.83}));
  surface.position.set(0,-.013,5);
  surface.rotation.x=-Math.PI/2;
  surface.receiveShadow=true;
  scene.add(surface);
  const patch=document.createElement('canvas');
  patch.width=patch.height=128;
  const pen=patch.getContext('2d');
  const g=pen.createRadialGradient(64,64,0,64,64,64);
  for(const [t,w] of [[0,.964],[.39,.937],[.51,.744],[.65,.367],[.78,.128],[1,0]])g.addColorStop(t,'rgba(43,19,6,'+w+')');
  pen.fillStyle=g;
  pen.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(2.71,2.68),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(patch),transparent:true,depthWrite:false,toneMapped:false
  }));
  shadow.rotation.x=-Math.PI/2;
  scene.add(shadow);
  return shadow;
}
