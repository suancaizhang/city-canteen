import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {newCityDetails} from './new-cities.js';

// One instanced mesh for each food layer; no per-frame geometry or texture allocation.
function layeredPork(){
 const parts=[];
 for(const [y,h,color] of [[-.19,.12,'#85452b'],[-.07,.12,'#e5bc88'],[.055,.13,'#a85835'],[.15,.06,'#f0d2a1'],[.21,.06,'#a64925']]){
  const g=new T.BoxGeometry(1,h,1).translate(0,y,0),c=new T.Color(color),colors=[];
  for(let i=0;i<g.attributes.position.count;i++)colors.push(c.r,c.g,c.b);
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));parts.push(g);
 }
 const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());return geometry;
}
export function buildNewCityKitchen(city,{scene,mesh,box,cylinder,torus,label,mat,instances,setInstance,dish}){
 const d=newCityDetails[city.id],tofu=city.id==='changsha',hotpot=city.id==='zhangjiajie';
 const cream='#eee4cb',wood='#aa855b',dark='#3c4035',accent=d.accent;
 box(10,.3,6,wood,0,-.2,0);box(10,2.2,.15,d.wall,0,.9,-3);
 for(let i=0;i<11;i++)box(.012,.008,5.9,'#997247',-4.6+i*.9,-.044,0);
 box(5.2,1.05,.13,accent,0,1.55,-2.85);label(city.sign,0,1.78,-2.75,4.6,.58,accent,cream,true);label(d.en+' / '+city.name,0,1.32,-2.75,2.8,.26,accent,cream,true);
 if(tofu){
  // Red lanterns, timber lattice, a night-market awning.
  for(const x of [-4.1,4.1]){box(1.35,.12,.7,accent,x,1.85,-2.4);cylinder(.22,.25,.47,'#a94d32',x,1.3,-2.25);cylinder(.1,.1,.08,'#d7b778',x,1.6,-2.25);box(.025,.25,.025,'#d7b778',x,.95,-2.25);for(let i=0;i<4;i++)box(.035,.75,.04,dark,x-.45+i*.3,.45,-2.65);}
 }else if(hotpot){
  // Sandstone silhouettes and a Tujia timber house.
  for(const [x,h] of [[-4.6,1.5],[-4,1.1],[4,1.6],[4.6,1.2]]){cylinder(.18,.36,h,'#8b8063',x,h/2,-2.6);cylinder(.24,.16,.12,'#5f754c',x,h+.02,-2.6);}
  for(const x of [-3.4,3.4]){box(1,.72,.2,wood,x,.7,-2.55);const roof=box(1.2,.12,.6,dark,x,1.18,-2.5);roof.rotation.z=x<0?.12:-.12;for(const dx of [-.38,.38])box(.08,.7,.08,dark,x+dx,.3,-2.45);}
 }else{
  // White walls, dark tiled roofs and willow branches at a lakeside stall.
  for(const x of [-4,4]){box(1.5,1.2,.15,cream,x,.58,-2.6);box(1.7,.13,.65,dark,x,1.25,-2.6);for(let i=0;i<3;i++)box(.05,.65,.04,wood,x-.4+i*.4,.7,-2.49);for(let i=0;i<4;i++){const branch=box(.035,.75,.035,'#668052',x-.5+i*.3,1.55,-2.3);branch.rotation.z=(i-1.5)*.14;}}
 }
 box(2.2,.27,1.9,accent,-3,.07,-.7);cylinder(.91,.91,.1,dark,-3,.28,-.7);
 const flame=torus(.79,.035,'#e7a14a',-3,.31,-.7,scene,false);flame.visible=false;
 // An open left-side pot always supplies a visible heating target.
 const stove=new T.Group();stove.position.set(-3,.34,-.7);scene.add(stove);dish(stove,.88,.48,hotpot?'#656a60':'#48493d');cylinder(.72,.72,.02,tofu?'#98713d':'#ac8b56',-3,.73,-.7);
 const blanching=hotpot?instances(layeredPork(),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),6,stove):null;
 if(blanching){for(let i=0;i<6;i++)setInstance(blanching,i,(i%3-1)*.36,.42,(Math.floor(i/3)-.5)*.35,.27,.4,.25,i);blanching.instanceMatrix.needsUpdate=true;}
 for(const x of [-3.95,-2.05])box(.24,.1,.18,dark,x,.7,-.7);
 label(tofu?'炸豆腐锅':hotpot?'焯料锅':'慢炖灶',-3,.12,.42,1.4,.27,accent,cream);
 const source=new T.Group();source.position.set(-3,.06,1.5);scene.add(source);dish(source,.7,.3,cream);
 const sourceFood=instances(tofu?new T.BoxGeometry(1,.55,1):layeredPork(),tofu?mat('#39392e'):new T.MeshStandardMaterial({vertexColors:true,roughness:.4}),6,source);sourceFood.count=6;
 for(let i=0;i<6;i++)setInstance(sourceFood,i,(i%2-.5)*.4,.32,(Math.floor(i/2)-1)*.3,.31,.5,.26,i*.06);
 sourceFood.instanceMatrix.needsUpdate=true;label(d.source,-3,.1,2.42,1.85,.26,wood,dark);
 city.addons.forEach((n,i)=>{const g=new T.Group();g.position.set(-.9+i*1.48,0,-1.57);scene.add(g);dish(g,.49,.32,cream);label(n,-.9+i*1.48,.015,-.93,.95,.27);});
 box(2.1,.1,2,accent,3.05,.02,1.05);for(const x of [2.02,4.08])box(.06,.16,2,dark,x,.08,1.05);label('出 餐 区',3.05,.09,1.25,1.5,.35,accent,cream);
 const bowl=new T.Group();bowl.position.set(0,0,.65);scene.add(bowl);
 const board=box(2.55,.13,2.3,wood,0,.08,0,bowl,false),vessel=new T.Group();bowl.add(vessel);
 const tofuPlate=tofu?new T.Group():null,tofuPan=tofu?new T.Group():null;
 if(tofu){vessel.add(tofuPlate,tofuPan);cylinder(1.22,1.22,.1,cream,0,.1,0,tofuPlate,false);torus(1.16,.025,accent,0,.16,0,tofuPlate,false);dish(tofuPan,1.2,.48,dark,false);for(const x of [-1.23,1.23])torus(.16,.04,dark,x,.34,0,tofuPan,false);}else{dish(vessel,1.2,.55,hotpot?'#42473d':'#79513a',false);for(const x of [-1.23,1.23])torus(.16,.045,dark,x,.41,0,vessel,false);}
 const liquid=cylinder(.95,.95,.025,mat(hotpot?'#9f653b':'#8c3b21',.18),0,.31,0,vessel,false);
 const porkMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.34});
 const food=instances(tofu?new T.BoxGeometry(1,1,1):layeredPork(),tofu?mat('#393a2d',.82):porkMaterial,12,bowl);
 const crumbs=instances(new T.IcosahedronGeometry(1,0),mat('#7c754e'),90,bowl);
 const greens=instances(new T.BoxGeometry(1,1,1),mat('#688041'),36,bowl);
 const sauce=instances(new T.SphereGeometry(1,6,3),mat('#a24a24',.22),900,bowl);sauce.castShadow=false;
 const toppings=instances(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.55}),360,bowl);
 const spots=[[115,112],[180,94],[245,112],[245,175],[180,194],[115,175]],markers=[],holes=[];
 if(tofu)for(const [x,y] of spots){const px=(x-180)/100*1.03,pz=(y-145)/65*1.03;markers.push(torus(.105,.022,'#dfb464',px,.57,pz,bowl,false));holes.push(cylinder(.055,.055,.008,'#121c16',px,.551,pz,bowl,false));}
 const tool=new T.Group(),ladle=new T.Group(),sticks=new T.Group();scene.add(tool);tool.add(ladle,sticks);cylinder(.035,.035,.8,wood,0,.5,0,ladle,false);const scoop=mesh(new T.SphereGeometry(.17,10,6),mat('#a7a998'),0,.1,0,ladle,false);scoop.scale.y=.18;box(.5,.3,.035,'#aaa991',0,.2,0,sticks,false);box(.09,.35,.09,wood,0,.5,0,sticks,false);tool.userData={ladle,sticks};tool.visible=false;
 const guide=torus(1.27,.02,'#dfb464',0,.83,.65,scene,false);
 const mist=instances(new T.SphereGeometry(1,6,3),new T.MeshBasicMaterial({color:cream,transparent:true,opacity:.12,depthWrite:false}),8,scene);mist.castShadow=false;
 let elapsed=0;
 const atmosphere={update(dt,{boiling,cooked,bowlPosition,quality}){elapsed+=dt;mist.count=quality&&(boiling||cooked)?8:0;for(let i=0;i<mist.count;i++){const t=(elapsed*.00024+i/8)%1;setInstance(mist,i,(boiling?-3:bowlPosition.x)+Math.sin(i*2.4+elapsed*.0004)*.28,.85+t*.8,(boiling?-.7:bowlPosition.z)+Math.cos(i*2.4)*.2,.04+t*.1,.06+t*.13,.04+t*.1);}mist.instanceMatrix.needsUpdate=true;},inspect:()=>({time:elapsed,steamParticles:mist.count,lanternAngle:0,flames:1})};
 function update(s,st){
  const f=s.food,prep=st.kind==='chop'||(!tofu&&!hotpot&&st.kind==='spread');
  if(st.kind==='heat'&&!hotpot)bowl.position.set(-3,.38,-.7);else if(st.kind!=='serve')bowl.position.set(0,0,.65);
  board.visible=prep;vessel.visible=!prep;liquid.visible=!tofu&&f.fillings.length>0;
  if(tofu){tofuPlate.visible=f.cooked;tofuPan.visible=!f.cooked;}
  if(blanching)blanching.count=st.kind==='heat'?6:0;
  const count=tofu?f.fillings.length*2:prep?6:f.fillings.length*(hotpot?4:2);
  food.count=count;const spread=Math.min(1,f.cuts.length/6),coated=Math.min(1,f.traces.length/100);
  if(!tofu)porkMaterial.color.set('#ffffff').lerp(new T.Color('#b7663d'),coated*.38+(f.cooked&&!hotpot?.15:0));
  for(let i=0;i<count;i++){
   const index=tofu?i%6:i,x=tofu?(spots[index][0]-180)/100*1.03:(i%3-1)*(.49+spread*.1),z=tofu?(spots[index][1]-145)/65*1.03:(Math.floor(i/3)-(count>6?1.5:.5))*.49;
   setInstance(food,i,x,prep?.30:tofu?.35:.5,z,tofu?.48:hotpot?.32:.46,tofu?.4:hotpot?.55:.9,tofu?.43:hotpot?.26:.43,hotpot?i*1.8+f.mixed*.12:0);
  }
  food.instanceMatrix.needsUpdate=true;
  crumbs.count=tofu&&count?count*12:0;for(let i=0;i<crumbs.count;i++){const j=Math.floor(i/12),x=(spots[j][0]-180)/100*1.03,z=(spots[j][1]-145)/65*1.03;setInstance(crumbs,i,x+Math.sin(i*2.4)*.2,.554,z+Math.cos(i*2.4)*.17,.026,.016,.027,i);}crumbs.instanceMatrix.needsUpdate=true;
  greens.count=hotpot&&!prep&&count?24:0;for(let i=0;i<greens.count;i++)setInstance(greens,i,Math.sin(i*2.4+f.mixed*.12)*.8,.58,Math.cos(i*2.4+f.mixed*.12)*.7,.19,.05,.08,i);greens.instanceMatrix.needsUpdate=true;
  markers.forEach((m,i)=>{m.visible=st.kind==='fold'&&!f.folds.includes(i);holes[i].visible=f.folds.includes(i);});
  // Small pools of broth sit on the six tofu pieces rather than obscuring them.
  sauce.count=tofu?Math.min(72,Math.ceil(f.traces.length/8)):0;for(let i=0;i<sauce.count;i++){const j=i%6,a=i*2.4,r=.025+.10*Math.sqrt((i%12)/12);setInstance(sauce,i,(spots[j][0]-180)/100*1.03+Math.cos(a)*r,.56,(spots[j][1]-145)/65*1.03+Math.sin(a)*r,.042,.006,.04,a);}sauce.instanceMatrix.needsUpdate=true;
  toppings.count=f.drops.length;for(let i=0;i<toppings.count;i++){const p=f.drops[i],green=/葱|菜|椒|苗/.test(p.ingredient)&&!/辣/.test(p.ingredient),j=i%6;
   const x=tofu?(spots[j][0]-180)/100*1.03+Math.sin(i*2.4)*.14:(p.x-180)/100*.85;
   const z=tofu?(spots[j][1]-145)/65*1.03+Math.cos(i*2.4)*.14:(p.y-145)/65*.85;
   setInstance(toppings,i,x,(tofu?.58:hotpot?.68:.76)+(i%3)*.008,z,.08,.025,.04,i);toppings.setColorAt(i,new T.Color(green?'#6d8b42':/汁|辣/.test(p.ingredient)?'#ad492b':'#dfbd83'));}toppings.instanceMatrix.needsUpdate=true;if(toppings.instanceColor)toppings.instanceColor.needsUpdate=true;
 }
 return{bowl,tool,guide,flame,atmosphere,update};
}
