import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const turn = Math.PI * 2;
const clamp = value => Math.max(0, Math.min(1, value));

export function noodleGeometry(city, radius, count) {
 const width = {beijing:.053, wuhan:.037, chongqing:.026, chengdu:.033}[city];
 const sections = [];
 for (let strand = 0; strand < count; strand++) {
  const bundle = Math.floor(strand / 4);
  const angle = bundle * 2.4;
  const offset = (strand % 4 - 1.5) * width * 1.8;
  const points = [];
  for (let step = 0; step <= 24; step++) {
   const phase = step / 24 * (1.35 + .12 * (bundle % 3)) * turn + angle;
   const across = .69 * Math.cos(phase) + .13 * Math.sin(phase * 2 + bundle);
   const along = .40 * Math.sin(phase) + .17 * Math.sin(phase * 2 - bundle) + offset;
   const height = .24 * Math.max(0, 1 - across * across - along * along) +
    .085 * Math.sin(phase * 2 + angle) + .025 * (bundle % 3);
   points.push(new T.Vector3(radius * (across*Math.cos(angle)-along*Math.sin(angle)),
    radius * height, radius * (along*Math.cos(angle)+across*Math.sin(angle))));
  }
  const tube = new T.TubeGeometry(new T.CatmullRomCurve3(points), 36, radius * width, 5, false);
  const shades=[];
  for(let index=0;index<tube.attributes.position.count;index++){
   const tint=.84+.08*Math.cos(strand)+.07*Math.sin(index/28+angle);
   shades.push(tint,tint*tint,tint*tint*.97);
  }
  tube.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  if (city === 'beijing') tube.scale(1,.72,1);
  sections.push(tube);
 }
 const noodles = mergeGeometries(sections);
 sections.forEach(section => section.dispose());
 return noodles;
}

export function marbledMeat(radius, raw = false, detail = 1) {
 const geo = new T.IcosahedronGeometry(radius, detail);
 const positions = geo.attributes.position;
 const colors = [];
 const lean = new T.Color(raw ? '#b76758' : '#844529');
 const fat = new T.Color(raw ? '#f6cdc0' : '#d9a476');
 const shade = new T.Color();
 for (let index = 0; index < positions.count; index++) {
  const x = positions.getX(index)/radius, y = positions.getY(index)/radius, z = positions.getZ(index)/radius;
  const seam = Math.sin(6*x + 2*y + 3*z + Math.sin(4*y));
  const warp = 1 + .14 * Math.sin(3*x - 2*z) * Math.cos(4*y);
  positions.setXYZ(index, x*radius*warp, y*radius*warp, z*radius*warp);
  shade.copy(lean).lerp(fat, clamp((seam-.30)*1.6));
  colors.push(shade.r,shade.g,shade.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return geo;
}

export function meatMaterial() {
 return new T.MeshStandardMaterial({vertexColors:true,roughness:.48});
}

export function swipeFraction(stage) {
 const gesture = stage.gesture;
 if (!gesture || gesture.start.x >= 120 || Math.abs(gesture.start.y-145)>=40) return 0;
 return clamp((gesture.prev.x-gesture.start.x)/155);
}

function surface(columns, rows, material, parent, colors) {
 const geometry = new T.PlaneGeometry(1,1,columns,rows);
 if(colors) geometry.setAttribute('color',colors);
 const mesh = new T.Mesh(geometry, material);
 mesh.frustumCulled = false;
 mesh.castShadow = mesh.receiveShadow = true;
 parent.add(mesh);
 let previous;
 return (key, sample) => {
  if (key === previous) return;
  previous = key;
  const position = geometry.attributes.position;
  for (let row=0; row<=rows; row++) for (let col=0; col<=columns; col++) {
   const index = row*(columns+1)+col;
   position.setXYZ(index,...sample(col/columns,row/rows));
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
 };
}

export function pastry(parent, bao) {
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const context=canvas.getContext('2d');
 const pixels=context.createImageData(128,128);
 for(let row=0;row<128;row++) for(let col=0;col<128;col++){
  const index=(row*128+col)*4;
  const grain=Math.sin(col*78.23+row*31.67)*437.54;
  const speck=grain-Math.floor(grain);
  const band=bao ? 0 : 8*Math.cos(col*.22+Math.sin(row*.15));
  const value=240+(speck-.5)*(bao?29:11)+band;
  pixels.data.set([value,value-3,value-8,255],index);
 }
 context.putImageData(pixels,0,0);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 const material = new T.MeshStandardMaterial({color:bao?'#ebd4aa':'#f3e8d6',
  map:texture,roughness:bao?.72:.28,side:T.DoubleSide});
 const colors=bao?new T.Float32BufferAttribute(new Float32Array(61*19*3).fill(1),3):null;
 material.vertexColors=bao;
 const deform = surface(bao?60:42,bao?18:22,material,parent,colors);
 let lastHeat=-1;
 const foldAngles = [[-65,-33],[0,-51],[65,-33],[65,30],[0,49],[-65,30]].map(([x,z])=>Math.atan2(z/65,x/100));
 return (food, stage) => {
  const spread = stage.kind==='spread' ? Math.sqrt(clamp(stage.coverage)) : 1;
  const rolled = food.rolled ? 1 : stage.kind==='roll' ? swipeFraction(stage) : 0;
  const key = [spread,rolled,food.folds.join(','),food.cooked].join('/');
  if (bao) {
   const heat=food.cooked?1:stage.heatPoint;
   if(heat!==lastHeat){
    for(let index=0;index<colors.count;index++){
     const height=Math.floor(index/61)/18;
     const toast=heat*clamp((.51-height)*5+.09*Math.sin(index*6.1));
     colors.setXYZ(index,1-.36*toast,1-.77*toast,1-.90*toast);
    }
    colors.needsUpdate=true;
    lastHeat=heat;
   }
   const closed = food.folds.length/6;
   deform(key,(u,v)=>{
    const angle = u*turn;
    const local = food.folds.reduce((total,fold)=>total+Math.exp(-5*(1-Math.cos(angle-foldAngles[fold]))),0);
    const pinch = closed===1 ? 1 : clamp(local*.83);
    const rim = v*v;
    const pleat = Math.cos(angle*12 + 1.6*v);
    const base = (.54+.5*spread)*Math.sin(v*Math.PI*.51);
    const gathered=closed===1 ? .87*Math.pow(Math.sin(v*Math.PI),.66) : base*(1-.94*pinch*rim);
    const radius = gathered*(1+.018*Math.cos(5*angle)+.08*pinch*pleat*v);
    const height = .155 + (1-spread)*.31*(1-v*v) + .055*v + (.61*pinch+.08*closed)*v*v
     + .032*pleat*pinch*v*(1-v);
    return [radius*Math.cos(angle),height,radius*Math.sin(angle)];
   });
  } else {
   deform(key,(u,v)=>{
    const length = .8+1.42*spread, width=.7+.95*spread;
    const edge = .034*Math.sin(v*19)+.021*Math.sin(u*22+v*8);
    const distance = Math.max(0,rolled-u)*length;
    const angle = distance*6.8;
    const radius = .195-.055*distance/length;
    const x = u<rolled ? (rolled-.5)*length-radius*Math.sin(angle) : (u-.5)*length;
    const y = .225 + radius*(1-Math.cos(angle)) + edge*(.5+.5*Math.cos(v*turn));
    const round=1-(1-spread*.78)*Math.pow(Math.abs(u-.5)*2,4)*.65;
    return [x-rolled*.78,y,(v-.5)*width*round+edge*.65];
   });
  }
 };
}
