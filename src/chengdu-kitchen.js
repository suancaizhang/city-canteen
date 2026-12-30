import * as T from 'three';
import {foodSurface} from './food-models.js';
import {makeGarnish} from './garnish.js';
import {createAtmosphere} from './atmosphere.js';

const tau=Math.PI*2;
const seed=i=>.5+.5*Math.sin(i*47.521+Math.cos(i*61.2)*9.6);
function canvas(size){
  const c=document.createElement('canvas');c.width=c.height=size;
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return [c.getContext('2d'),tex];
}

// A curved brush mark follows the porcelain, all the way up the sloping rim.
// Keep one small texture and only stamp the new part of the current stroke.
function sesamePaste(h,bowl){
  const [p,map]=canvas(256);
  const profile=[[0,.295],[.404,.303],[.535,.373],[.705,.50],[.845,.685],[.922,.863]];
  const g=new T.LatheGeometry(profile.reverse().map(([r,y])=>new T.Vector2(r*1.2,y*.8+.009)),48);
  const {position,uv}=g.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/2.25,.5-position.getZ(i)/2.25);
  const sauce=h.mesh(g,new T.MeshStandardMaterial({map,alphaTest:.33,roughness:.396}),0,0,0,bowl,false);
  sauce.castShadow=false;
  let last=0,source=null;
  return food=>{
    const strokes=food.traces;
    sauce.visible=!food.cooked&&strokes.length>0;
    if(!sauce.visible)return;
    if(source!==strokes||strokes.length<last){
      p.clearRect(0,0,256,256);last=0;source=strokes;
    }
    if(last===strokes.length)return;
    p.lineCap='round';
    for(let i=last;i<strokes.length;i++){
      const {x,y,angle}=strokes[i];
      p.save();p.translate(128+(x-180)*1.172,128+(y-145)*1.803);p.rotate(angle);
      p.translate(seed(i+97)*1.9-1,seed(i+7)*2.7-1.3);
      p.rotate((seed(i*3)-.5)*.71);
      const r=seed(i)*5.7;
      p.fillStyle=['#b5511b','#bb571f','#b45420','#be5922'][i%4];
      p.beginPath();p.ellipse(0,0,14.5+r,11.7+seed(i+5)*2.2,.045,0,tau);p.fill();
      for(let j=0;j<9;j++){
        const z=seed(9*i+j)*20-10;
        p.strokeStyle=j%3?'rgba(243,171,86,.199)':'rgba(91,29,6,.22)';
        p.lineWidth=.27+seed(6*i+j+1)*1.45;
        p.beginPath();
        p.moveTo(seed(i+j)*9-14,z);
        p.quadraticCurveTo(1,z+1,seed(i-j)*8+8,z+seed(j)*2.9-2);p.stroke();
      }
      for(let j=0;j<5;j++){
        p.fillStyle=j%4?'#953813':'#f59f48';
        p.fillRect(24*seed(5*i+j+37)-12,19*seed(i+2*j+29)-9,1.58,1.08);
      }
      p.restore();
    }
    map.needsUpdate=true;last=strokes.length;
  };
}

// The meniscus, small lenses of chilli oil and bubbles have different
// densities at the edge of the pot and in the centre.
function liquid(h,parent,hot,r,y){
  const [p,map]=canvas(256);
  const g=p.createRadialGradient(120,99,12,128,128,129);
  const palette=hot?['#c6b682','#9da78c','#718071','#444e42']:['#52210d','#63210c','#8d2e10','#c86217'];
  [0,.66,.926,1].forEach((v,i)=>g.addColorStop(v,palette[i]));
  p.fillStyle=g;p.fillRect(0,0,256,256);
  for(let i=0;i<(hot?105:405);i++){
    const a=2.399966*i;
    const extent=hot?77+44*seed(i+2):118*Math.sqrt(seed(i+2));
    const x=128+extent*Math.cos(a),z=128+extent*Math.sin(a);
    const rad=.56+seed(i+531)**3*(hot?5.7:2.97);
    p.beginPath();p.arc(x,z,rad,0,tau);
    p.fillStyle=hot?'rgba(255,245,195,.26)':i%2?'rgba(241,129,29,.52)':'rgba(74,19,4,.61)';p.fill();
    if(rad>2){
      p.strokeStyle=hot?'rgba(255,252,219,.85)':'rgba(255,212,124,.59)';
      p.lineWidth=.8;p.beginPath();p.arc(x,z,rad*.89,3.25,4.85);p.stroke();
    }
  }
  p.strokeStyle=hot?'rgba(255,248,219,.76)':'rgba(255,201,107,.73)';
  p.lineCap='round';
  for(let i=0;i<11;i++){
    const a=i*2.39;
    p.lineWidth=.86+i%3*.62;p.beginPath();p.arc(128,128,124-i%4*3,a,a+.05+.24*seed(i));p.stroke();
  }
  const fluid=h.mesh(new T.CircleGeometry(r,56),new T.MeshStandardMaterial({map,roughness:hot?.24:.32}),0,y,0,parent,false);
  fluid.rotation.x=-Math.PI/2;fluid.castShadow=false;return fluid;
}

// Fried pork comes off the spoon in irregular clumps. The first spoonful
// stays put when the second is added, even when all three land in one spot.
function mince(h,parent,base,onTop){
  const geometry=new T.IcosahedronGeometry(1,0),pos=geometry.attributes.position;
  const rgb=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=1+.17*Math.sin(6*x+4*y)*Math.cos(5*z);
    pos.setXYZ(i,x*k,y*k,z*k);
    geometry.attributes.normal.setXYZ(i,x,y,z);
    const v=.84+.18*y+.19*Math.sin(7*x+2*y+3*z);
    rgb.setXYZ(i,v,v*.96,v*.87);
  }
  geometry.setAttribute('color',rgb);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.376});
  const cooked=h.instances(geometry,material,126,parent);cooked.castShadow=false;
  const colors=['#46210e','#672809','#8c4116','#632108','#ae5c23','#5b3011','#df9144'].map(c=>new T.Color(c));
  const tmp=new T.Object3D(),clumps=[];
  function add(i,x,z,y,scale){
    const s=scale*(.033+seed(i+49)*.042);
    tmp.position.set(x,y+s*.46,z);
    tmp.scale.set(s*(1+.35*seed(i+138)),s*.79,s*(1.21-.54*seed(i+16)));
    tmp.rotation.set(seed(i+41),2.4*i,seed(i+181));
    tmp.updateMatrix();
    cooked.setMatrixAt(i,tmp.matrix);
    cooked.setColorAt(i,colors[i%19?i%6:6]);
    if(onTop)clumps.push({x,z,y:y+s*1.06,r:s});
  }
  if(!onTop){
    for(let i=0;i<126;i++){
      const a=2.4*i,r=.537*Math.sqrt(i%42/42);
      add(i,Math.cos(a)*r,Math.sin(a)*r,.222+Math.floor(i/42)*.045+.076*(1-r/.54),1.23);
    }
    cooked.count=126;
  }
  function height(x,z){
    let v=base(x,z);
    for(const item of clumps){
      const dx=x-item.x,dz=z-item.z,r=item.r;
      const d=(dx*dx+dz*dz)/(r*r);
      if(d<1.2)v=Math.max(v,item.y-.044*d);
    }
    return v;
  }
  let last;
  return {height,update(food){
    if(!onTop){cooked.count=126-food.fillings.length*33;return;}
    if(last===food&&cooked.count===food.fillings.length*42)return;
    last=food;clumps.length=0;
    food.fillings.forEach(({x,y},index)=>{
      const offset=[[-.234,.092],[.19,.085],[.088,-.285]][index];
      const cx=(x-180)*.0047+offset[0],cz=(y-145)*.0069+offset[1];
      for(let n=0;n<42;n++){
        const i=index*42+n,a=i*2.39996,r=.339*Math.sqrt((n+.8)/42)*(.76+.57*seed(i));
        const u=cx+Math.cos(a)*r,v=cz+Math.sin(a)*r*.94;
        const support=Math.min(base(u,v)+.125,height(u,v));
        add(i,u,v,support,.97);
      }
    });
    cooked.count=food.fillings.length*42;
    cooked.instanceMatrix.needsUpdate=true;
    if(cooked.instanceColor)cooked.instanceColor.needsUpdate=true;
  }};
}

function wok(h){
  const {scene,cylinder,torus,mesh,mat,box}=h;
  cylinder(.83,.83,.08,'#242d2a',-3,.28,-.7);
  const flame=torus(.66,.055,mat('#d7883a',.6),-3,.34,-.7,scene,false);
  flame.visible=false;
  const pot=new T.Group();pot.position.set(-3,.39,-.7);scene.add(pot);
  const section=[[0,0],[.69,0],[.78,.03],[.858,.123],[.896,.63],[.904,.7],[.866,.7],[.851,.62],[.818,.16],[.69,.08],[0,.08]];
  mesh(new T.LatheGeometry(section.map(pt=>new T.Vector2(...pt)),48),mat('#73928e',.32,.47),0,0,0,pot);
  torus(.893,.027,mat('#d5d7c1',.26,.48),0,.71,0,pot);
  for(const side of [-1,1]){
    for(const z of [-.165,.165])box(.24,.071,.068,mat('#8b9291',.26,.48),side*.971,.426,z,pot);
    const grip=cylinder(.072,.072,.51,'#392d23',side*1.096,.43,0,pot);
    grip.rotation.x=Math.PI/2;
  }
  liquid(h,pot,true,.865,.575);
  const batch=h.makeNoodles(scene,-3,.889,-.7,.694,12,true);
  batch.material.color.set('#f3d99f');
  return {flame,batch};
}

export function buildChengdu(city,h){
  const {scene,mesh,mat,dish,cylinder,torus}=h;
  const {flame,batch}=wok(h);
  const tray=new T.Group();tray.position.set(-3,0,1.5);scene.add(tray);
  dish(tray,.733,.338,'#feead3');
  const reserve=mince(h,tray,null,false);
  const bowl=new T.Group();bowl.position.set(0,0,.65);scene.add(bowl);
  dish(bowl,1.2,.8,'#f2ead2',false);
  const paste=sesamePaste(h,bowl);
  const contents=new T.Group();bowl.add(contents);
  liquid(h,contents,false,.956,.483);
  const noodles=h.makeNoodles(contents,0,.551,0,.973,28,false);
  noodles.material.color.set('#ffd889');noodles.material.roughness=.292;
  const {position:pos,color}=noodles.geometry.attributes;
  const baseColors=color.array.slice();
  // Sauce clings more heavily to the low turns of each strand.
  const style=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const outer=Math.max(0,(x*x+z*z-.29)*1.42);
    const bend=outer*(.056*Math.sin(z*14+7*x)+.032*Math.cos(z*9-6*x));
    pos.setXYZ(i,x*(1+bend),y-.018*outer+.29*bend,z*(1+bend));
    style[i]=Math.max(0,Math.min(1,.49-1.64*y+.11*Math.sin(11*x+4*z)+.24*Math.sin(6*z-9*x)+.14*Math.sin(9*y-18*z)));
  }
  const field=foodSurface(noodles);field.refresh();
  const pork=mince(h,contents,(x,z)=>Math.max(field.height(x,z),field.height(x+.042,z)-.021,
    field.height(x-.042,z)-.023,field.height(x,z+.042)-.021,field.height(x,z-.042)-.021),true);
  const garnish=makeGarnish(city,h,contents,pork);
  const tool=new T.Group();scene.add(tool);
  const ladle=new T.Group(),sticks=new T.Group();tool.add(ladle,sticks);tool.userData={ladle,sticks};
  cylinder(.042,.035,1.25,'#9d5728',0,.67,0,ladle,false);
  const spoon=mesh(new T.SphereGeometry(.193,16,9),mat('#a45c2d',.38),0,0,0,ladle,false);
  spoon.scale.set(.8,.328,1.18);
  for(const side of [-1,1]){
    const stick=cylinder(.033,.016,1.57,'#6a2812',.092*side,.67,0,sticks,false);
    stick.rotation.z=-.061*side;
  }
  sticks.visible=false;tool.rotation.z=-.55;tool.visible=false;
  const guide=torus(1.21,.018,mat('#e2b566',.5),0,.817,.65,scene,false);
  guide.castShadow=false;
  const atmosphere=createAtmosphere(h);
  let last=-1;
  function update(s,st){
    const food=s.food;
    paste(food);reserve.update(food);batch.visible=!food.cooked;
    contents.visible=food.cooked;
    if(!food.cooked)return;
    pork.update(food);garnish(food,st);
    const oil=s.amounts['红油']||0;
    const tint=Math.round((Math.min(1,food.mixed/12)*.45+Math.min(1,oil/2)*.22)*32)/32;
    if(last!==tint){
      last=tint;
      for(let i=0,j=0;i<pos.count;i++,j+=3){
        const t=Math.min(.977,style[i]+tint*.62);
        color.setXYZ(i,baseColors[j]*(1-.34*t),baseColors[j+1]*(1-.88*t),baseColors[j+2]*(1-.97*t));
      }
      color.needsUpdate=true;
    }
    contents.rotation.y=food.mixed*.18;
  }
  return {bowl,flame,tool,guide,atmosphere,update};
}
