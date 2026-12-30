import * as T from 'three';

// The silhouette matters more than the tint at phone scale. This is the
// same choice of garnish used for the bowls and the moving spoonful.
const recipes = {
  葱花:['ring','#26713b','#8bad42'],蒜苗:['ring','#478237','#badb66'],青椒:['ring','#387430','#76a73c'],
  酸豆角:['stem','#848228','#9e963e'],芹菜珠:['stem','#6b9434','#b5bf57'],
  辣椒:['ring','#a2190e','#e03d18'],蒜蓉:['chop','#d3a767','#fff1b8'],
  香菜:['leaf','#347c39','#6aa53a'],青菜:['leaf','#206340','#80ac40'],生菜:['leaf','#629123','#c1d653'],
  芽菜:['chop','#54381e','#875929'],
  葱丝:['julienne','#d1db93','#629c3a'],黄瓜丝:['julienne','#376e2c','#9fc856'],
  萝卜丝:['julienne','#f6e3c4','#f29975'],姜丝:['julienne','#e8ac38','#fddc77'],
  胡萝卜丝:['julienne','#da4814','#f9972e'],椰丝:['julienne','#d5c6ae','#fff8ed'],
  小葱:['stalk','#247140','#79ac3b'],萝卜丁:['chop','#b54724','#ef9341'],
  酱汁:['pool','#4e1f0b','#a75017'],香醋:['pool','#280f09','#6c2a0e'],卤汁:['pool','#66270d','#b24311'],
  红油:['pool','#9e170c','#ee4e0d'],辣酱:['pool','#8b1a0a','#d6360a'],
  辣椒面:['powder','#a4200b','#f26413'],孜然:['powder','#885221','#c89037'],
  白胡椒:['powder','#d9ba91','#e7cd96'],黑胡椒:['powder','#32241d','#71523b'],
  芝麻:['seed','#d49c57','#fff0ae'],花生:['nut','#9f3519','#d97331'],
  花生碎:['chop','#b15e27','#f4b552'],核桃碎:['chop','#80421e','#cf8832'],
  葡萄干:['nut','#461925','#7c3a37']
};
export function ingredientStyle(name) {
  return recipes[name]||['chop','#8a5026','#d8a350'];
}

function infusion(h,cup,name,base,light){
  const {mesh,mat}=h;
  const oil=name==='辣酱'||name==='红油';
  const c=document.createElement('canvas');c.width=c.height=128;
  const p=c.getContext('2d'),g=p.createRadialGradient(60,67,12,64,64,65);
  g.addColorStop(0,base);g.addColorStop(.83,base);g.addColorStop(1,light);
  p.fillStyle=g;p.fillRect(0,0,128,128);
  for(let k=0;k<(oil?88:19);k++){
    const a=k*2.39996,r=53*Math.sqrt((k*41%89)/89);
    p.fillStyle=k%7===0?'#ffbc5d':k%3?light:'#431706';
    p.globalAlpha=k%7===0?.83:.5;
    p.beginPath();p.ellipse(62+r*Math.sin(a),65+r*Math.cos(a),1.6+(k%3),1.56,a,0,Math.PI*2);p.fill();
  }
  p.globalAlpha=.72;
  p.strokeStyle='#ffe5ba';
  p.lineWidth=2.6;p.lineCap='round';
  p.beginPath();p.arc(61,61,51,3.28,4.31);p.stroke();
  p.lineWidth=2;p.beginPath();p.arc(64,64,43,3.5,4.05);p.stroke();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const pool=mesh(new T.CircleGeometry(.422,28),new T.MeshStandardMaterial({map,roughness:.21}),0,.267,0,cup);
  pool.rotation.x=-Math.PI/2;
  pool.castShadow=false;
  if(oil) for(let k=0;k<8;k++){
    const a=k*2.39996,r=.33*Math.sqrt(k/8);
    const seed=mesh(new T.IcosahedronGeometry(.024),mat(k%2?'#87220d':'#ef962e'),r*Math.cos(a),.274,r*Math.sin(a),cup);
    seed.scale.set(1.25,.42,.87);
  }
}

export function stockPantry(city,h){
  const {dish,scene,mesh,mat,ingredientX}=h;
  const templates={
    julienne:new T.BoxGeometry(1,1,1),
    ring:new T.TorusGeometry(.77,.275,4,7),
    leaf:new T.SphereGeometry(1,6,3),
    stem:new T.CylinderGeometry(.9,1,1.4,5),
    nut:new T.IcosahedronGeometry(1),
    seed:new T.OctahedronGeometry(1),
    chop:new T.DodecahedronGeometry(1)
  };
  city.addons.forEach((name,slot)=>{
    const cup=new T.Group();
    cup.position.set(ingredientX(slot),0,-1.57);
    scene.add(cup);
    dish(cup,.49,.32);
    const [type,dark,pale]=ingredientStyle(name);
    if(type==='pool'){infusion(h,cup,name,dark,pale);return;}
    const fine=type==='powder'||type==='seed', leaf=type==='leaf', strip=type==='julienne'||type==='stalk';
    const count=fine?68:strip?35:leaf?17:type==='nut'?22:type==='ring'?33:41;
    const mound=mesh(templates.leaf,mat(new T.Color(dark).multiplyScalar(.55).getStyle()),0,.227,0,cup);
    mound.scale.set(.39,fine?.118:.083,.39);
    for(let i=0;i<count;i++){
      const a=i*2.39996;
      const r=(strip?.225:leaf?.272:.332)*Math.sqrt(i/count);
      const size=.9+.17*Math.sin(a*6.23);
      const factor=(i*11%17)/16;
      const color='#'+new T.Color(dark).lerp(new T.Color(pale),factor*factor).multiplyScalar(.78+.35*factor).getHexString();
      const y=.279+(1-r/.35)*(fine?.098:.135)+.014*Math.sin(i*3.28);
      const bit=mesh(templates[type]||templates[strip?'julienne':'seed'],mat(color,.51),r*Math.cos(a),y,r*Math.sin(a),cup);
      if(strip){
        bit.scale.set((type==='stalk'?.42:.34)*size,.028,.038);
        bit.rotation.set(.11,a*.047+.28*Math.sin(i*3.34)+slot*1.26,.17*Math.sin(i));
      }else if(type==='ring'){
        bit.scale.set(.078*size,.061*size,.093*size);
        bit.rotation.set(1.46+Math.sin(i)*.59,Math.cos(i)*.52,a);
      }else if(leaf){
        bit.scale.set(.151*size,.035,.077*size);
        bit.rotation.set(a,.53+a,.56*Math.sin(i));
      }else if(type==='nut'){
        bit.scale.set(.106*size,.058,.064);
        bit.rotation.set(.26,a,.14*Math.cos(i));
      }else if(type==='stem'){
        bit.scale.set(.051,.08,.046);
        bit.rotation.set(a,.3,.45+Math.cos(i));
      }else if(fine){
        bit.scale.set(.041*size,.021,.024);
        bit.rotation.set(.31,a,.5*Math.sin(i));
      }else{
        bit.scale.set(.065*size,.048,.056);
        bit.rotation.set(.54,a,a*.4);
      }
    }
  });
  Object.values(templates).forEach(g=>g.dispose());
}
