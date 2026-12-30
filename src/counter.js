import * as T from 'three';
import {pantryWalls} from './cupboards.js';
import {equipment} from './range.js';
import {memories} from './keepsakes.js';

function canvas(w,h) {
  const sheet=document.createElement('canvas');
  sheet.width=w; sheet.height=h;
  return sheet;
}
function mapped(sheet,lit=false){
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  return lit?new T.MeshStandardMaterial({map,roughness:.74}):
    new T.MeshBasicMaterial({map,toneMapped:false});
}

// A turned edge on a rounded rectangle, with a shallow recess on the inside.
// Each ring is [inset, elevation, stain]. Close the top with one triangle fan.
function moulding(w,d,corner,levels){
  const pos=[],colors=[],indices=[],n=20;
  levels.forEach(([inset,y,paint],j)=>{
    const col=new T.Color(paint);
    for(let k=0;k<n;k++){
      const q=Math.floor(k/5),a=q*Math.PI/2+(k%5)*Math.PI/8;
      const x=(q<2?1:-1)*(w*.5-corner)+Math.sin(a)*(corner-inset);
      const z=(q===0||q===3?1:-1)*(d*.5-corner)+Math.cos(a)*(corner-inset);
      pos.push(x,y,z);colors.push(col.r,col.g,col.b);
      if(j>0){
        const v=j*n+k,t=j*n+(k+1)%n;
        indices.push(v-n,t-n,v,v,t-n,t);
      }
    }
  });
  const end=levels.length*n;
  pos.push(0,levels[levels.length-1][1],0);
  colors.push(...colors.slice(-3));
  for(let k=0;k<n;k++)indices.push(end,end-n+k,end-n+(k+1)%n);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// Planked returns beyond both sides of the window. The wood grain, ageing
// and shadow under the sill share one small material for the two walls.
function windowReturns(h,wood,trim,teal,dusk) {
  const {box,mesh}=h;
  const sheet=canvas(512,256),c=sheet.getContext('2d');
  const palette=teal?['#736752','#796f59','#655e4c']:dusk?
    ['#744733','#754c36','#70462c']:['#956744','#9e704b','#95694b'];
  c.fillStyle=wood;c.fillRect(0,0,512,256);
  for(let column=0;column<12;column++){
    const x=column*44;
    c.fillStyle=palette[column%3];
    c.fillRect(x+1,0,43,256);
    c.fillStyle='rgba(251,206,144,.22)';
    c.fillRect(x+1,0,1.7,256);
    for(let j=0;j<13;j++){
      c.strokeStyle=(column+j)%2?'rgba(67,33,14,.14)':'rgba(235,199,124,.074)';
      c.lineWidth=.39+(j%5)*.135;
      c.beginPath();
      for(let k=0;k<=256;k+=16){
        const grain=Math.sin(j*3+k*.041)*.63+Math.sin(column+k*.09+j*.1)*.91;
        c.lineTo(x+2+j*3.22+grain,k);
      }
      c.stroke();
    }
  }
  const light=c.createLinearGradient(0,0,240,40);
  light.addColorStop(0,'rgba(255,226,156,.30)');light.addColorStop(.276,'rgba(206,156,101,.10)');
  light.addColorStop(1,'rgba(29,17,16,.27)');
  c.fillStyle=light;c.fillRect(0,0,512,256);
  const shade=c.createLinearGradient(0,0,0,256);
  for(const [stop,alpha] of [[0,.42],[.45,.09],[.815,0],[.853,.55],[.905,.26],[1,.68]]){
    shade.addColorStop(stop,'rgba(41,18,13,'+alpha+')');
  }
  c.fillStyle=shade;c.fillRect(0,0,512,256);
  const material=mapped(sheet,true);
  // The grain runs away from the opening on either side.
  for(const side of [-1,1]){
    const panel=new T.PlaneGeometry(10,5.2);
    if(side<0)for(let i=0;i<4;i++)panel.attributes.uv.setX(i,1-panel.attributes.uv.getX(i));
    mesh(panel,material,11.168*side,2.59,-2.935);
    box(9.1,.129,.134,wood,10.731*side,3.45,-2.86);
    box(.135,3.62,.131,wood,8.39*side,1.788,-2.857);
    box(.06,3.4,.045,trim,8.372*side,1.689,-2.761);
    // Small corbels connect the ledge to the window and cast a proper shadow.
    for(const x of [6.23,8.231]){
      box(.103,.574,.131,wood,x*side,.394,-2.84);
      box(.114,.076,.411,trim,x*side,.607,-2.822);
      box(.081,.389,.079,wood,x*side,.45,-2.741).rotation.x=.628;
    }
    box(2.14,.082,.143,wood,7.312*side,2.67,-2.81);
    for(let j=-2;j<=2;j++){
      const peg=mesh(new T.CylinderGeometry(.035,.048,.133,8),h.mat(trim),side*(7.294+j*.427),2.679,-2.686);
      peg.rotation.x=1.402;
    }
    // A nested pair of bamboo sieves in profile.
    const x=side*7.313,z=-2.628, y=2.021;
    const sieve=mesh(new T.CylinderGeometry(.578,.536,.118,36),h.mat('#865328'),x,y,z);
    sieve.rotation.x=Math.PI/2;
    for(const [r,w,color] of [[.527,.021,'#e0ad63'],[.573,.031,'#b2793e']]){
      mesh(new T.TorusGeometry(r,w,5,30),h.mat(color),x,y,z+.073);
    }
    for(let j=-8;j<=8;j++){
      const v=j*.06, length=Math.sqrt(.536*.536-v*v)*2;
      box(.031,length,.01,'#c78d4d',x+v,y,z+.064);
      box(length,.036,.012,j%3?'#b17d40':'#b98646',x,y+v,z+.071);
    }
    const cord=mesh(new T.TorusGeometry(.064,.014,4,12),h.mat('#be8247'),x,2.63,z-.027);
    cord.scale.y=1.45;
  }
}

function windowView(city,h,paintings,wake) {
  const {scene,box}=h;
  const sheets=[
    ['beijing','shanghai','guangzhou','chengdu','chongqing','xian','wuhan'],
    ['changsha','zhangjiajie','hangzhou'],
    ['tianjin','harbin','kashgar','zibo','liuzhou','shantou','dali','haikou']
  ];
  const slot=sheets.findIndex(row=>row.includes(city.id));
  const i=sheets[slot].indexOf(city.id);
  const img=canvas(1024,512),p=img.getContext('2d');
  p.scale(2,2);
  const sky=p.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#a3c6cb');sky.addColorStop(.58,'#f5e6bc');sky.addColorStop(1,'#a4ae78');
  p.fillStyle=sky;p.fillRect(0,0,512,256);
  // Keep a sky wash in the window even if a decorative asset was not decoded.
  const windowMat=mapped(img);
  const pane=new T.Mesh(new T.PlaneGeometry(16,6),windowMat);
  pane.position.set(0,1.84,-3.56);
  scene.add(pane);
  const image=new Image();
  image.onload=()=>{
    if(!pane.parent||!paintings.has(image))return;
    const w=image.naturalWidth/2, height=image.naturalHeight/(slot===1?2:4);
    // Only distant architecture and greenery belong outside. The plated food
    // in the lower part of the menu artwork would break the sense of scale.
    const skyline={
      changsha:.29,hangzhou:.31,zhangjiajie:.36,tianjin:.28,harbin:.216,kashgar:.195,zibo:.18,
      liuzhou:.223,shantou:.202,dali:.29,haikou:.158
    };
    const cropH=height*(skyline[city.id]||.44);
    const dy=city.id==='haikou'||city.id==='zibo'?204:219;
    const night=city.id==='zibo'||city.id==='changsha';
    // Put the top edge behind the lintel. Stretching a four-pixel strip to
    // fill the sky gave towers and leaves long vertical trails on rotation.
    const length=Math.max(dy-39,Math.min(222,cropH/w*256*16/6));
    const top=dy-length;
    const inset=Math.min(.102,Math.max(0,.24-cropH/height)) * w;
    const srcX=w*(i%2)+4+inset,srcY=height*Math.floor(i/2)+4;
    p.drawImage(image,srcX,srcY,w-8-inset*2,cropH,0,top,512,length);
    if(top>0){
      const haze=p.createLinearGradient(0,top,0,top+26);
      const rgb=night?'68,52,71':'184,211,228';
      haze.addColorStop(0,'rgb('+rgb+')');haze.addColorStop(1,'rgba('+rgb+',0)');
      p.fillStyle=haze;p.fillRect(0,0,512,top+27);
    }
    const hedge=p.createLinearGradient(0,dy-11,0,dy);
    hedge.addColorStop(0,'rgba(131,147,95,0)');hedge.addColorStop(1,'#848f59');
    p.fillStyle=hedge;p.fillRect(0,dy-11,512,76);
    p.fillStyle='rgba(255,245,207,.12)';
    p.fillRect(0,0,512,256);
    const light=p.createLinearGradient(0,256,0,0);
    light.addColorStop(0,'rgba(252,237,194,.48)');
    light.addColorStop(.66,'rgba(230,239,219,.04)');
    light.addColorStop(1,'rgba(91,77,56,.22)');
    p.fillStyle=light;p.fillRect(0,0,512,256);
    windowMat.map.needsUpdate=true;
    paintings.delete(image);
    wake();
  };
  image.onerror=()=>paintings.delete(image);
  paintings.add(image);
  // CSS owns the URL in both the offline bundle and the single-file build.
  const swatch=document.querySelector('.city-'+city.id+' .city-art i');
  const src=swatch&&getComputedStyle(swatch).backgroundImage.match(/^url\(["']?(.+?)["']?\)$/);
  if(src)image.src=src[1];
  else paintings.delete(image);
  const teal=/shanghai|shantou|haikou|hangzhou|wuhan/.test(city.id);
  const dusk=/changsha|zibo|chongqing/.test(city.id);
  const wood=teal?'#415c53':dusk?'#623327':'#77422b';
  const trim=teal?'#658574':dusk?'#974829':'#ae7349';
  // A continuous outer wall prevents open edges when orbiting past the window.
  box(44,14,.15,'#ac9774',0,5,-3.8);
  box(38,.73,.18,'#615644',0,.31,-3.04);
  box(17,.11,.47,wood,0,.69,-2.94);
  box(17,.025,.48,trim,0,.745,-2.94);
  windowReturns(h,wood,trim,teal,dusk);
  pantryWalls(scene,teal,dusk);
  for(const sx of [-1,1]){
    for(const x of [1.42,4.05,6.18]){
      box(.16,4.12,.21,wood,x*sx,2.76,-3.03);
      box(.065,4.09,.05,trim,x*sx,2.76,-2.896);
    }
    for(const x of (teal?[4.69,5.36,5.94]:[4.5,4.98,5.46,5.94])){
      box(.052,3.65,.12,wood,x*sx,2.55,-3.08);
    }
    for(const y of [1.02,1.74,2.52,3.24])box(2.06,.056,.13,wood,5.12*sx,y,-3.06);
  }
  for(const y of [3.44,3.98])box(13,.135,.24,wood,0,y,-2.99);
  box(13,.83,.24,wood,0,4.43,-3.006);
  // A reed shade rolls down from the lintel in the warm southern kitchens.
  if(/guangzhou|shantou|haikou|dali|liuzhou|hangzhou|wuhan/.test(city.id)){
    for(let i=0;i<11;i++)box(12.29,.066,.051,i%3?'#bd894a':'#a16f37',0,3.92-i*.077,-2.837);
    box(12.29,.086,.087,'#724627',0,3.067,-2.837);
    for(const x of [-5.74,-4.52,-3.21,-1.94,-.78,.78,1.94,3.21,4.52,5.74])
      box(.023,.876,.031,'#7a492d',x,3.51,-2.798);
  }
  if(dusk)for(const x of [-5.24,-1.02,5.24]){
    const lamp=h.mesh(new T.SphereGeometry(1,10,6),h.mat('#cf5721'),x,2.78,-2.735);
    lamp.scale.set(.203,.322,.203);
    box(.019,.514,.025,wood,x,3.26,-2.736);
    for(const y of [3.066,2.496])box(.219,.044,.164,'#d49038',x,y,-2.732);
    box(.027,.192,.027,'#c63719',x,2.393,-2.725);
  }
  const panel=canvas(1024,64),c=panel.getContext('2d');
  // Hand-set glazed wall tiles. Variation is in the glaze, not noisy pixels.
  const warm=/tianjin|kashgar|harbin|xian|changsha/.test(city.id);
  c.fillStyle=warm?'#ad875c':'#66847a';c.fillRect(0,0,1024,64);
  for(let row=0;row<2;row++)for(let col=-1;col<16;col++){
    const x=col*64+row*32,y=row*32;
    c.fillStyle=warm?'#ead0a6':'#bed2bb';
    c.globalAlpha=.69+.15*Math.sin(col*78+row);
    c.fillRect(x+1,y+1,63,31);c.globalAlpha=1;
    c.fillStyle='rgba(255,255,244,.43)';c.fillRect(x+2,y+2,60,1.5);
    c.fillStyle='rgba(40,38,26,.14)';c.fillRect(x+62,y+1,1.5,31);c.fillRect(x+1,y+30,63,2);
  }
  const cast=c.createLinearGradient(0,0,0,64);
  cast.addColorStop(0,'rgba(40,34,25,.65)');cast.addColorStop(.43,'rgba(40,34,25,.02)');
  cast.addColorStop(.8,'rgba(36,34,23,.07)');cast.addColorStop(1,'rgba(46,31,24,.38)');
  c.fillStyle=cast;c.fillRect(0,0,1024,64);
  const splash=new T.Mesh(new T.PlaneGeometry(12.6,.653),mapped(panel,true));
  splash.position.set(0,.314,-2.928);splash.receiveShadow=true;scene.add(splash);
  box(32,.098,.15,'#715036',0,.022,-2.89);
}

// A small herb pot gives the window a foreground layer. Each leaf has a
// midrib, a rolled tip and its own pitch, with the stem ending inside the pot.
function herbs(h,x,y,z,offset,type) {
  const {mesh,mat,scene}=h;
  const planter=new T.Group();
  scene.add(planter);planter.position.set(x,y,z);
  const [wide,tall,diameter,glaze,greens]=[
    [1,1,1,'#a64e29',['#658836','#477539','#93a740','#427456']],
    [.72,1.19,.59,'#416258',['#709742','#4a7d44','#94ae6e','#37613f']],
    [1.11,.687,1.57,'#e2ce9c',['#63773b','#436348','#709765','#2c735d']],
    [.83,.72,1.3,'#754021',['#c8a538','#73803e','#88a547','#b7a436']]
  ][type%4];
  planter.scale.set(wide,tall,wide);
  const pot=new T.LatheGeometry([[0,0],[.148,0],[.162,.045],[.205,.235],[.224,.25],
    [.226,.298],[.187,.298],[.18,.254],[0,.245]].map(a=>new T.Vector2(...a)),16);
  mesh(pot,mat(glaze,.57),0,0,0,planter);
  mesh(new T.CylinderGeometry(.183,.17,.018,14),mat('#553323'),0,.258,0,planter);
  const leaves=[],tone=[],faces=[];
  for(let i=0;i<19;i++){
    const a=i*2.4+offset, height=.32+(.5+.5*Math.cos(i*1.75))*.53;
    const length=(.97-height)*.48+.165, width=(i%2?.072:.052)*diameter;
    const color=new T.Color(greens[i%4]);
    for(let j=0;j<6;j++){
      const t=j/5;
      const u=.055+length*t;
      const w=Math.sin(Math.PI*t)**.72*width;
      const v=.257+height*(t*.78+.41*Math.sin(t*Math.PI))-.067*t*t*Math.cos(i+offset);
      const f=.61+t*.58;
      for(let l=-1;l<=1;l++){
        leaves.push(u*Math.cos(a)-l*w*Math.sin(a),v+(l===0?.01:-.016)*w/.08+l*w*.17,u*Math.sin(a)+l*w*Math.cos(a));
        const value=f*(l===0?1.11:l===1?.94:.86);
        tone.push(color.r*value,color.g*value,color.b*value);
        if(l>-1 && j){
          const n=leaves.length/3-1;
          faces.push(n,n-1,n-3,n-1,n-4,n-3);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(leaves,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tone,3));
  g.setIndex(faces);g.computeVertexNormals();
  mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.64}),0,0,0,planter);
}

function spiceJar(h,x,y,z,height,color) {
  const {mesh,mat}=h;
  const jar=new T.LatheGeometry([[0,0],[.71,0],[.88,.1],[1,.46],[.942,.645],
    [.76,.73],[.6,.74],[.62,.819],[0,.83]].map(([w,v])=>new T.Vector2(w*.41*height,v*height)),16);
  mesh(jar,mat(color,.28),x,y,z);
  mesh(new T.CylinderGeometry(height*.291,height*.27,height*.104,16),mat('#a36134'),x,y+height*.87,z);
  mesh(new T.CylinderGeometry(height*.083,height*.071,height*.094,12),mat('#633a23'),x,y+height*.956,z);
}

function stove(h,tone) {
  const {mat,mesh,cylinder,scene}=h;
  const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.33});
  mesh(moulding(2.39,2.1,.16,[
    [.066,-.008,'#39261d'],[.009,.04,tone],[0,.2,tone],
    [.015,.23,'#5f5342'],[.04,.248,'#bf9f6e'],[.064,.255,tone],[.1,.251,tone]
  ]),enamel,-3,0,-.7);
  for(const side of [-1,1]){
    const x=-3+side*.8;
    const dial=mesh(new T.CylinderGeometry(.067,.082,.07,12),mat('#282722',.36,.36),x,.12,.385);
    dial.rotation.x=Math.PI/2;
    mesh(new T.BoxGeometry(.016,.045,.012),mat('#f8d98b'),x,.144,.422);
  }
  for(const x of [-3.856,-2.144]){
    const knob=cylinder(.054,.056,.025,'#b69152',x,.265,.143,scene);
    knob.castShadow=false;
  }
}

function servingTray(h,accent) {
  const {scene,mesh,mat}=h;
  const edge=new T.MeshStandardMaterial({vertexColors:true,roughness:.44});
  const stain='#67381f',rim='#aa6935';
  const tray=moulding(2.38,2.12,.245,[
    [.078,-.005,'#412405'],[.028,.022,stain],[0,.124,'#95512c'],
    [.006,.151,rim],[.032,.17,'#d49550'],[.075,.17,rim],
    [.087,.154,stain],[.105,.078,'#442414'],[.145,.063,stain]
  ]);
  mesh(tray,edge,3.05,0,1.05);
  const sheet=canvas(256,256),c=sheet.getContext('2d');
  c.fillStyle=accent;c.fillRect(0,0,256,256);
  // Short, overlapping strokes below the gilt line suggest polished lacquer.
  for(let i=0;i<96;i++){
    c.fillStyle=i%3?'rgba(240,151,67,.048)':'rgba(48,15,6,.078)';
    c.fillRect(Math.sin(i*29)*91,128+Math.cos(i*7.7)*128,102+155*Math.cos(i*.29)**2,1+i%2);
  }
  c.globalAlpha=.74;
  c.strokeStyle='#f2d092';
  c.lineWidth=1.9;
  for(const r of [80,85]){
    c.beginPath();c.ellipse(128,126,r*.89,r,.0,0,Math.PI*2);c.stroke();
  }
  // Line drawing of the same rice bowl that appears on the shop seal.
  c.lineWidth=4;c.lineCap='round';
  c.beginPath();
  c.moveTo(99,112);c.bezierCurveTo(108,105,94,101,103,94);
  c.moveTo(111,108);c.bezierCurveTo(120,101,106,97,115,89);
  c.stroke();
  c.beginPath();
  c.moveTo(91,124);c.lineTo(165,124);c.bezierCurveTo(157,171,99,171,91,124);
  c.moveTo(112,166);c.lineTo(144,166);
  c.moveTo(117,118);c.lineTo(151,87);c.moveTo(134,119);c.lineTo(161,93);c.stroke();
  const shade=c.createRadialGradient(112,100,68,128,128,154);
  shade.addColorStop(0,'rgba(255,203,112,.13)');shade.addColorStop(.6,'rgba(63,28,11,.11)');
  shade.addColorStop(1,'rgba(36,13,8,.54)');
  c.fillStyle=shade;c.globalAlpha=1;c.fillRect(0,0,256,256);
  const centre=mesh(new T.PlaneGeometry(2.09,1.86),mapped(sheet,true),3.05,.068,1.05);
  centre.rotation.x=-Math.PI/2;
  centre.castShadow=false;
  // Chopsticks lie horizontally on a porcelain rest, clear of the drop zone.
  const rest=mesh(new T.SphereGeometry(1,10,5),mat('#fcf2dc',.31),3.73,.031,2.39);
  rest.scale.set(.084,.087,.226);
  for(let j=0;j<2;j++){
    const z=2.34+.118*j;
    const stick=mesh(new T.CylinderGeometry(.038,.019,2.03,10),mat('#6a321b',.46),3.03,.101,z,scene);
    stick.rotation.z=-Math.PI/2+.067;
    for(let i=0;i<2;i++){
      const ring=mesh(new T.CylinderGeometry(.04,.04,.022,8),mat('#e4aa5c',.32,.28),3.85+i*.05,.156+i*.00335,z);
      ring.rotation.z=stick.rotation.z;
    }
  }
}

export function fitCounter(city,h,paintings,wake) {
  const town=city.id;
  const red=/beijing|harbin|liuzhou|tianjin|chongqing|changsha|dali/.test(town);
  const primary=red?'#933c29':'#315d52';
  windowView(city,h,paintings,wake);
  const variant=town.charCodeAt(1)+town.length;
  if(!/dali|hangzhou|guangzhou|chongqing|zibo|xian/.test(town))herbs(h,1.96,.756,-2.951,variant,variant);
  herbs(h,-4.47,.756,-2.93,variant+15,variant+1);
  spiceJar(h,-2.16,.755,-2.94,.57,'#af663d');
  spiceJar(h,-1.77,.755,-2.89,.376,'#f0d49b');
  if(!/chengdu|liuzhou|tianjin|shantou|zibo|harbin|kashgar|haikou|dali/.test(town)){
    memories(town,h);
  }else if(town==='zibo'){
    spiceJar(h,2.478,.756,-2.935,.493,'#e2ad60');
    spiceJar(h,2.828,.756,-2.935,.342,'#58725b');
  }else if(town==='dali'){
    spiceJar(h,2.2,.756,-2.935,.388,'#3d616b');
  }
  if(town!=='haikou'&&town!=='tianjin')stove(h,primary);
  equipment(town,h);
  servingTray(h,red?'#853d30':'#366354');
}
