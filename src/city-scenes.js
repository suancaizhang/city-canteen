import * as T from 'three';
import {surfaceHeight} from './prep-gestures.js';
import {marbledMeat, meatMaterial, pastry, swipeFraction} from './food-models.js';

export const cityDetails={
 beijing:{en:'BEIJING',heading:'胡同深处，酱香刚好。',note:'菜码切细，炸酱拌匀。<br>一碗面，吃出胡同里的踏实。',wall:'#8e8a7b',accent:'#803f31',source:'炸酱 · 菜码',heat:['开火煮面','捞面出锅','已捞面'],load:'取一勺炸酱'},
 shanghai:{en:'SHANGHAI',heading:'弄堂口，等一声滋啦。',note:'薄皮包住鲜汁，六褶收好口。<br>底子煎金黄，撒点芝麻香。',wall:'#817d70',accent:'#3c6251',source:'鲜肉馅',heat:['开火煎包','起锅装盘','已起锅'],load:'取一份面团'},
 guangzhou:{en:'GUANGZHOU',heading:'骑楼下，一碟热辣辣。',note:'米浆摊薄，馅料铺匀。<br>蒸透再卷，肠粉要滑。',wall:'#a7ae8f',accent:'#476955',source:'鲜肉馅',heat:['开火蒸粉','揭盖取粉','已蒸好'],load:'取一勺米浆'},
 chongqing:{en:'CHONGQING',heading:'山城早晨，一碗麻辣鲜香。',note:'底料调匀，三束面挑入碗。<br>麻辣看小票，拌匀才够味。',wall:'#8a7665',accent:'#913d2b',source:'漏勺里的面 · 三束',heat:['开火煮面','捞面出锅','已捞面'],load:'取一勺底料'},
 wuhan:{en:'WUHAN',heading:'江城过早，芝麻酱正香。',note:'面要筋道，芝麻酱要浓。<br>萝卜丁脆，趁热拌开。',wall:'#9b9b83',accent:'#75553b',source:'芝麻酱',heat:['开火掸面','捞面沥水','已捞面'],load:'取一勺芝麻酱'},
 chengdu:{en:'CHENGDU',heading:'玉林巷口，烟火正暖。',note:'碗底有味，面条有劲。<br>臊子要香，红油要亮。'},
 xian:{en:'XI’AN',heading:'城门口，咥一口长安。',note:'白吉馍要酥，腊汁肉要烂。<br>馍里夹满，趁热咥。'}
};

// All food transforms follow the shared cooking state; decorative props are batched by the host.
export function buildCityKitchen(city,{scene,mesh,box,cylinder,torus,label,mat,instances,setInstance,makeNoodles,dish}){
 const d=cityDetails[city.id],bao=city.art==='bao',roll=city.art==='roll',noodle=city.art==='noodle';
 const pale='#eee1bf',wood='#a88156',dark='#334238',metal='#89988e',red='#9b4329',green='#5b803b';
 box(10,.3,6,wood,0,-.2,0);box(10,2.2,.16,d.wall,0,.9,-3);
 for(let i=0;i<11;i++)box(.014,.006,5.9,'#957046',-4.6+i*.9,-.044,0);
 box(5.2,1.05,.13,d.accent,0,1.55,-2.85);label(city.sign,0,1.78,-2.75,4.6,.6,d.accent,pale,true);label(d.en+' / '+city.name,0,1.32,-2.75,2.7,.25,d.accent,pale,true);
 // City-specific architecture: hutong gate, shikumen, arcade, cableway, river bridge.
 if(city.id==='beijing'){
  for(const x of [-4.1,4.1]){box(1.3,1.3,.22,d.accent,x,.65,-2.6);box(1.55,.12,.65,dark,x,1.4,-2.6);box(1.25,.08,.44,dark,x,1.52,-2.6);box(.1,1.15,.05,wood,x,.7,-2.45);for(const dx of [-.2,.2])torus(.075,.015,pale,x+dx,.7,-2.43).rotation.x=0;}
 }else if(city.id==='shanghai'){
  for(const x of [-4,4]){box(1.45,1.6,.12,pale,x,.8,-2.7);box(1.1,1.38,.14,dark,x,.68,-2.6);box(.04,1.3,.03,wood,x,.68,-2.51);box(1.6,.16,.25,pale,x,1.62,-2.7);for(let i=0;i<5;i++)box(1,.025,.03,wood,x,.3+i*.22,-2.5);}
 }else if(city.id==='guangzhou'){
  for(const x of [-4.1,4.1]){for(const dx of [-.55,.55])cylinder(.11,.14,1.65,pale,x+dx,.8,-2.6);const arch=mesh(new T.TorusGeometry(.55,.12,6,20,Math.PI),mat(pale),x,1.38,-2.6);box(1.5,.14,.5,pale,x,1.98,-2.6);}
 }else if(city.id==='chongqing'){
  for(let i=0;i<5;i++){const x=-4.6+i*.26;box(.24,.15+i*.13,.7,d.wall,x,.02+i*.065,-2.2);}
  box(2.3,.025,.025,dark,3.8,2,-2.35);box(.035,.4,.035,dark,3.8,1.8,-2.35);box(.7,.65,.5,d.accent,3.8,1.32,-2.35);box(.55,.25,.025,pale,3.8,1.45,-2.08);
 }else{
  for(const x of [-4,4]){box(1.7,.12,.45,dark,x,.8,-2.4);for(let i=0;i<4;i++){const b=box(.035,.72,.035,dark,x-.6+i*.4,1.17,-2.2);b.rotation.z=i%2?.55:-.55;}box(1.7,.05,.06,dark,x,1.5,-2.2);box(.2,.9,.4,pale,x,.3,-2.4);}
 }
 box(2.2,.28,1.9,d.accent,-3,.08,-.7);cylinder(.94,.94,.13,dark,-3,.3,-.7);
 const flame=torus(.82,.035,mat('#efac54'),-3,.26,-.7,scene,false);flame.visible=false;
 if (noodle || bao) {
  for (const side of [-1, 1]) {
   const grip = torus(.19,.045,mat('#676760',.32,.42),-3+side*.94,.65,-.7);
   grip.scale.x = 1.4;
  }
  if (bao) {
   cylinder(.96,.85,.18,mat('#383932',.42,.28),-3,.41,-.7);
   torus(.94,.034,mat('#676760',.32,.42),-3,.51,-.7);
  }
 }
 if(noodle){const pot=new T.Group();pot.position.set(-3,.38,-.7);scene.add(pot);dish(pot,.9,.65,metal);cylinder(.72,.72,.02,'#c6bd91',-3,.9,-.7);makeNoodles(scene,-3,.94,-.7,.65,10,true);}
 if(roll){box(1.8,.24,1.55,metal,-3,.5,-.7);for(let i=0;i<7;i++)box(1.65,.014,.025,dark,-3,.63,-1.3+i*.19);}
 label(bao?'生煎铁锅':roll?'抽屉蒸炉':'煮面锅',-3,.22,.38,1.4,.28,d.accent,pale);
 box(1.7,.12,1.6,wood,-3,.03,1.5);const source=new T.Group();source.position.set(-3,.12,1.5);scene.add(source);dish(source,.65,.3,pale);
 if(city.id==='chongqing')makeNoodles(source,0,.3,0,.48,9,true);else cylinder(.5,.5,.06,city.id==='beijing'||city.id==='wuhan'?'#805035':'#b07d5d',0,.28,0,source);
 if (bao || roll || city.id==='beijing') {
  const minced=instances(marbledMeat(1,bao||roll),meatMaterial(),32,source);
  minced.count=32;
  for(let index=0;index<32;index++){
   const angle=index*2.4, radius=.42*Math.sqrt(index/32);
   setInstance(minced,index,Math.cos(angle)*radius,.32+.14*(1-radius/.42),Math.sin(angle)*radius,.105,.083,.074,angle);
  }
  minced.instanceMatrix.needsUpdate=true;
 }
 label(d.source,-3,.1,2.45,1.8,.25,wood,dark);
 const colorFor=n=>/葱|生菜|青菜|黄瓜/.test(n)?green:/辣|红油/.test(n)?red:/芝麻/.test(n)?pale:/萝卜/.test(n)?'#d5aa6f':'#805035';
 city.addons.forEach((n,i)=>{const x=-.9+i*1.48,g=new T.Group();g.position.set(x,0,-1.57);scene.add(g);dish(g,.49,.32,pale);cylinder(.4,.4,.025,colorFor(n),x,.25,-1.57);label(n,x,.015,-.93,.95,.27);});
 box(2.1,.1,2,d.accent,3.05,.02,1.05);for(const x of [2.02,4.08])box(.06,.16,2,dark,x,.08,1.05);label('出 餐 区',3.05,.09,1.25,1.5,.35,d.accent,pale);
 const bowl=new T.Group();bowl.position.set(0,0,.65);scene.add(bowl);
 let strands,cutVeg,foodBits,vessel,cutBoard;
 const shapePastry=bao||roll ? pastry(bowl,bao) : null;
 if(noodle){vessel=new T.Group();bowl.add(vessel);dish(vessel,1.2,.8,pale,false);strands=makeNoodles(bowl,0,.65,0,.96,24,false);strands.visible=false;if(city.id==='beijing')cutBoard=cylinder(1.3,1.3,.13,wood,0,.05,0,bowl,false);}
 const plate=new T.Group();bowl.add(plate);
 if(bao||roll){cylinder(1.3,1.3,.08,pale,0,.1,0,plate,false);torus(1.22,.02,d.accent,0,.145,0,plate,false);}
 const sauce=instances(new T.SphereGeometry(1,6,3),mat(city.id==='guangzhou'?'#f4e8ca':city.id==='shanghai'?'#f4e8ca':city.id==='wuhan'?'#b58b51':'#805035',.35),900,bowl);sauce.castShadow=false;
 foodBits=instances(marbledMeat(1,bao||roll),meatMaterial(),60,bowl);
 if(city.id==='chongqing'){foodBits.visible=false;}
 const toppings=instances(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.65}),360,bowl);
 const cucumber=city.id==='beijing'?mesh(new T.SphereGeometry(1,16,8),mat('#50803b',.4),-.18,.27,0,bowl,false):null;
 cutVeg=instances(new T.BoxGeometry(1,1,1),mat(green),60,bowl);
 const folds=[];if(bao)for(const [x,y] of [[115,112],[180,94],[245,112],[245,175],[180,194],[115,175]]){const m=torus(.105,.025,'#e2b566',(x-180)/100*1.03,.79,(y-145)/65*1.03,bowl,false);folds.push(m);}
 const tool=new T.Group(),spoon=new T.Group(),blade=new T.Group();scene.add(tool);tool.add(spoon,blade);cylinder(.035,.035,.8,wood,0,.5,0,spoon,false);const scoop=mesh(new T.SphereGeometry(.18,10,6),mat(metal),0,.12,0,spoon,false);scoop.scale.y=.2;box(.5,.3,.04,metal,0,.2,0,blade,false);box(.1,.35,.1,wood,0,.5,0,blade,false);tool.userData={ladle:spoon,sticks:blade};tool.visible=false;
 const guide=torus(1.27,.02,'#e2b566',0,.83,.65,scene,false);
 const dust=instances(new T.SphereGeometry(1,6,3),new T.MeshBasicMaterial({color:'#fff1da',transparent:true,opacity:.12,depthWrite:false}),8,scene);dust.castShadow=false;let time=0;
 const atmosphere={update(dt,{boiling,cooked,bowlPosition,quality}){time+=dt;dust.count=quality&&(boiling||cooked)?8:0;for(let i=0;i<dust.count;i++){const t=(time*.00022+i/8)%1;setInstance(dust,i,(boiling?-3:bowlPosition.x)+Math.sin(i*2.4+time*.0005)*(.15+t*.25),(boiling?1: .9)+t*.9,(boiling?-.7:bowlPosition.z)+Math.cos(i*2.4)*.24,.05+t*.10,.09+t*.13,.05+t*.10);}dust.instanceMatrix.needsUpdate=true;flame.scale.setScalar(1+Math.sin(time*.012)*.035);},inspect:()=>({time,steamParticles:dust.count,lanternAngle:0,flames:1})};
 function update(s,st){
  heatingFood=s.food;heatingStage=st;
  const f=s.food;bowl.visible=true;if(st.kind==='heat'&&!noodle)bowl.position.set(-3,roll?.44:.34,-.7);else if(st.kind!=='serve')bowl.position.set(0,0,.65);
  if (strands) {
   strands.visible = f.cooked && st.kind!=='chop';
   strands.rotation.y = f.mixed*.18;
   if(city.id==='chongqing') strands.scale.set(.54+f.fillings.length*.15,.68+f.fillings.length*.12,.54+f.fillings.length*.15);
   const coating = Math.min(1,f.traces.length/100)*(.35+.65*Math.min(1,f.mixed/12));
   strands.material.color.set('#e9c784').lerp(sauce.material.color,coating);
  }
  if(cutBoard){cutBoard.visible=st.kind==='chop';vessel.visible=st.kind!=='chop';}
  const sauceStride=1+Math.floor(Math.min(1,f.mixed/12)*7);
  sauce.count=shapePastry?0:Math.ceil(f.traces.length/sauceStride);
  sauce.visible=st.kind!=='chop';
  for(let index=0;index<sauce.count;index++){
   const trace=f.traces[index*sauceStride],x=(trace.x-180)*.0103,z=(trace.y-145)/65*1.03;
   const height=surfaceHeight(city.id,f.cooked,x,z+.65)-.10*Math.min(1,f.mixed/12);
   setInstance(sauce,index,x,height,z,.115,.027,.115,trace.angle);
  }
  sauce.instanceMatrix.needsUpdate=true;
  plate.visible=st.kind!=='heat';
  if(shapePastry) {
   shapePastry(f,st);
   foodBits.material.color.set(f.cooked?'#dbc5aa':'#ffffff');
  }
  const curl=f.rolled?1:st.kind==='roll'?swipeFraction(st):0;
  foodBits.count=f.fillings.length*20;
  foodBits.visible=!(bao&&f.folds.length===6);
  for(let index=0;index<foodBits.count;index++){
   const portion=f.fillings[Math.floor(index/20)],angle=index*2.4;
   const radius=Math.sqrt((index%20+.5)/20);
   const x=roll?(1-curl)*.17*Math.cos(angle)+curl*.31:.36*radius*Math.cos(angle)+.12*(portion.x-180)/100;
   const z=roll?.75*Math.sin(angle)*radius:.40*radius*Math.sin(angle)+.1*(portion.y-145)/65;
   const y=(roll?.29+curl*.09:.28)+.14*(1-radius)+.037*(index%3);
   setInstance(foodBits,index,x,y,z,.084,.061,.103,angle);
  }
  foodBits.instanceMatrix.needsUpdate=true;
  if(cucumber){
   cucumber.visible=st.kind==='chop'&&f.cuts.length<6;
   cucumber.scale.set(.16,.135,.76-.095*f.cuts.length);
   cucumber.rotation.y=.93;
  }
  cutVeg.count=city.id==='beijing'?f.cuts.length*6:0;
  for(let index=0;index<cutVeg.count;index++){
   const cut=st.kind==='chop', layer=Math.floor(index/6);
   const x=(cut?-.48:.36)+(index%6)*.042+layer*.032;
   setInstance(cutVeg,index,x,cut?.16+layer*.024:.9+layer*.021,cut?.45:-.29,.036,.034,.42+.075*Math.sin(index),.82+layer*.06);
  }
  cutVeg.visible=st.kind==='chop'||f.cooked;
  cutVeg.instanceMatrix.needsUpdate=true;
  folds.forEach((marker,index)=>{marker.visible=st.kind==='fold'&&!f.folds.includes(index);});
  toppings.count=f.drops.length;for(let i=0;i<toppings.count;i++){const p=f.drops[i],x=(p.x-180)/100*.74,z=(p.y-145)/65*.74,y=noodle?.94:bao?.88-.43*Math.min(1,Math.hypot(x,z)):.58;setInstance(toppings,i,roll?.32+x*.20:x,y,z,.055,.018,.055,i);toppings.setColorAt(i,mat(colorFor(p.ingredient)).color);}toppings.instanceMatrix.needsUpdate=true;if(toppings.instanceColor)toppings.instanceColor.needsUpdate=true;
 }
 let heatingFood,heatingStage;
 function warm(){if(bao&&heatingFood)shapePastry(heatingFood,heatingStage);}
 return {bowl,tool,guide,flame,atmosphere,update,warm};
}
