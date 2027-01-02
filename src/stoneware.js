import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The camera often looks straight into a bowl. The rolled lip, glaze and
// underglaze brushwork are one surface, so they can't separate while dragging.
function brushwork(ink) {
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 512;
  const c = sheet.getContext('2d');
  c.scale(2,2);
  c.fillStyle = '#fffdf8';
  c.fillRect(0,0,512,256);
  const wash = c.createLinearGradient(0,0,0,256);
  for (const [y,color] of [[0,'#eadac1'],[.17,'#f6ead5'],[.21,'#fffcf1'],[.37,'#fffefb'],
    [.54,'#f6f2e4'],[.67,'#f1e8d7'],[.8,'#bfad96'],[.88,'#a08a75'],[.94,'#84654b'],[1,'#664a37']]) {
    wash.addColorStop(y,color);
  }
  c.fillStyle = wash;
  c.fillRect(0,0,512,256);
  c.fillStyle = c.strokeStyle = ink;
  c.lineCap = 'round';
  function line(y,width,alpha) {
    c.lineWidth = width;
    c.globalAlpha = alpha;
    c.beginPath();
    for(let i=0;i<=512;i+=4) c.lineTo(i,y+.66*Math.sin(i*Math.PI/64)+.3*Math.sin(i*Math.PI/16));
    c.stroke();
  }
  line(44,2.5,.65); line(87,2,.71); line(94,5,.94);
  line(133,4,.91); line(143,1.8,.7); line(204,3,.9);
  function leaf(x,y,a,rx,ry,opacity) {
    c.globalAlpha = opacity;
    c.beginPath();
    c.ellipse(x,y,rx,ry,a,0,Math.PI*2);
    c.fill();
  }
  for (let i=0;i<16;i++) {
    const x=16+i*32;
    c.lineWidth = 1.2;
    c.globalAlpha = .65;
    c.beginPath(); c.moveTo(x-12,77); c.quadraticCurveTo(x-4,67,x+9,58); c.stroke();
    leaf(x-4,65,1.7,6,1.45,.88);
    leaf(x+1,71,-.41,7,2,.82);
    leaf(x+8,59,-.62,4,1.65,.8);
    leaf(x-9,59,0,1.5,1.9,.86);
    for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5 + .17*Math.cos(i);
      leaf(x+Math.cos(a)*6,174+Math.sin(a)*10,a,5,3,.63+.18*Math.sin(i+j));
    }
    leaf(x,174,0,1.4,2.2,.97);
    leaf(x+13,193,-.77,4,1.6,.68);
  }
  c.globalAlpha=1;
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function pottery(city,mesh) {
  // Different workshops use different pigment, with a common rice-white body.
  const ink = /dali|shanghai|beijing|hangzhou|haikou|kashgar|guangzhou|shantou/.test(city)
    ? '#27557c' : /chengdu|liuzhou|xian|chongqing/.test(city) ? '#1c564f' : '#563c33';
  const glazed = new T.MeshStandardMaterial({map:brushwork(ink),color:'#f3eee2',roughness:.34});
  return function dish(parent,radius=1.15,height=.8,color='#efe9d3',fixed=true) {
    const iron = new T.Color(color).r < .4;
    const small = radius < .84;
    // Profile entries carry independent UVs. Preserve brush width on the rim
    // without using equally spaced rings or adding a separate torus.
    const form = iron ?
      [[0,0],[.48,0],[.69,.24],[.92,.64],[.993,.88],[1,.99],[.957,1],[.936,.88],[.87,.69],[.68,.36],[.43,.25],[0,.25]] :
      [[0,.065,256],[.37,.065,241],[.375,0,239],[.45,0,230],[.49,.112,217],
       [.72,.244,196],[.891,.476,173],[.979,.754,148],[.993,.925,132],
       [1,.968,120],[.99,.995,112],[.97,1,104],[.951,.971,94],
       [.922,.863,82],[.845,.685,64],[.705,.5,46],[.535,.373,30],[.404,.303,22],[0,.295,0]];
    const geom=new T.LatheGeometry(form.map(([r,y])=>new T.Vector2(r*radius,y*height)),small?24:radius<1?32:48);
    if(!iron){
      const uv=geom.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setY(i,1-form[i%form.length][2]/256);
    }
    const material=iron?new T.MeshStandardMaterial({color,roughness:.46,metalness:.29}):glazed;
    return mesh(geom,material,0,0,0,parent,fixed);
  };
}

// Paint opaque static geometry in linear colour. Splitting by surface finish,
// rather than colour, keeps the budget available for movable food. Textures,
// transparency and custom materials retain their exact material and UVs.
export function bakeCounter(scene,objects) {
  scene.updateMatrixWorld(true);
  const library = new Map(), batches = new Map();
  const originals = new Set();
  for(const m of objects){
    const src=m.material;
    const plain=src.isMeshStandardMaterial && !src.transparent && src.opacity===1 &&
      !src.map && !src.normalMap && !src.roughnessMap && !src.alphaMap && !src.emissiveMap &&
      !src.emissive.getHex() && src.side===T.FrontSide && !src.flatShading;
    let mat=src;
    const g=m.geometry.clone().applyMatrix4(m.matrixWorld);
    if(plain){
      const finish=src.metalness>.18?'metal':src.roughness<.49?'glaze':'matte';
      if(!library.has(finish))library.set(finish,new T.MeshStandardMaterial({
        vertexColors:true,metalness:finish==='metal'?.38:0,
        roughness:finish==='metal'?.38:finish==='glaze'?.33:.76
      }));
      mat=library.get(finish);
      const set=g.attributes;
      const rgb=src.color;
      const color=new T.BufferAttribute(new Float32Array(set.position.count*3),3);
      for(let v=0;v<color.count;v++){
        const shade=.86+.14*Math.min(1,Math.max(0,set.position.getY(v)*4));
        const painted=set.color && src.vertexColors;
        color.setXYZ(v,shade*rgb.r*(painted?set.color.getX(v):1),
          shade*rgb.g*(painted?set.color.getY(v):1),shade*rgb.b*(painted?set.color.getZ(v):1));
      }
      g.setAttribute('color',color);
      g.deleteAttribute('uv');
    }
    const key=[mat.uuid,m.castShadow,m.receiveShadow,!!g.index].join('.');
    if(!batches.has(key))batches.set(key,{mat,parts:[],cast:m.castShadow,receive:m.receiveShadow});
    batches.get(key).parts.push(g);
    originals.add(m.geometry);
    m.removeFromParent();
  }
  originals.forEach(g=>g.dispose());
  for(const {mat,parts,cast,receive} of batches.values()){
    const geo=parts.length===1?parts[0]:mergeGeometries(parts,false);
    const m = new T.Mesh(geo,mat);
    m.castShadow=cast;
    m.receiveShadow=receive;
    scene.add(m);
    if(parts.length>1)parts.forEach(g=>g.dispose());
  }
  objects.length=0;
}
