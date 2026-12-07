import * as T from 'three';
import {marbledMeat, meatMaterial, swipeFraction} from './food-models.js';

function braisedPork(radius) {
 const meat=marbledMeat(radius);
 const position=meat.attributes.position, colors=meat.attributes.color;
 const muscle=new T.Color('#66361f'), fat=new T.Color('#be845c'), tint=new T.Color();
 for(let index=0;index<position.count;index++){
  const x=position.getX(index)/radius, y=position.getY(index)/radius,z=position.getZ(index)/radius;
  const fibre=Math.cos(5*y+2*z+Math.sin(2*x));
  const taper=1-.32*Math.min(1,Math.abs(x));
  position.setXYZ(index,x*radius,(y*taper+.16*x*x)*radius,(z*taper+.22*Math.sin(2*x))*radius);
  tint.copy(muscle).lerp(fat,Math.max(0,fibre-.30));
  colors.setXYZ(index,tint.r,tint.g,tint.b);
 }
 return meat;
}

export function buildXian({scene,mesh,box,cylinder,torus,label,mat,instances,setInstance}){
 box(10,.3,6,'#a88156',0,-.2,0);box(10,2.1,.18,'#847767',0,.9,-3);
 for(let row=0;row<5;row++)for(let j=0;j<14;j++){box(.68,.012,.025,'#b6aa92',-4.7+j*.72+(row%2)*.3,.13+row*.4,-2.89);box(.015,.38,.025,'#b6aa92',-4.7+j*.72+(row%2)*.3,.32+row*.4,-2.89);}
 for(let x=-4.7;x<5;x+=.65)box(.4,.35,.4,'#847767',x,2.14,-3);
 box(5,1,.15,'#603d2a',0,1.6,-2.75);label('城 门 口 肉 夹 馍',0,1.75,-2.65,4.5,.6,'#603d2a','#f2dfae',true);
 label('西 安 · 长 安 味',0,1.3,-2.65,2.5,.3,'#603d2a','#e6bd78',true);
 label('馍香 · 肉烂',-3.8,1.6,-2.75,1.65,.4,'#847767','#fff0cc',true);label('嘹 咋 咧',3.8,1.6,-2.75,1.6,.4,'#847767','#fff0cc',true);
 // A miniature city gate with layered eaves, and a terracotta-style guardian.
 for(let i=0;i<3;i++){box(1.3-i*.24,.22,.65-i*.1,'#603d2a',-4, .3+i*.31,-2.1);box(1.5-i*.22,.08,.8-i*.12,'#334238',-4,.44+i*.31,-2.1);}box(.25,.35,.03,'#242d2a',-4,.13,-1.75);
 const guard=new T.Group();guard.position.set(4.25,0,-2.1);scene.add(guard);
 cylinder(.16,.22,.6,'#a57954',0,.4,0,guard);const head=mesh(new T.SphereGeometry(.15,12,8),mat('#a57954'),0,.85,0,guard);box(.21,.09,.19,'#603d2a',0,1,0,guard);
 for(const x of [-.24,.24]){box(.1,.45,.11,'#a57954',x,.5,0,guard);box(.11,.16,.18,'#603d2a',x*.4,.06,.04,guard);}for(let y=.25;y<.7;y+=.09)box(.32,.012,.015,'#603d2a',0,y,.18,guard);
 // Griddle and visible warm embers.
 box(2.2,.28,1.9,'#603d2a',-3,.08,-.7);cylinder(.93,.93,.12,'#242d2a',-3,.3,-.7);label('烙馍炉',-3,.24,.4,1.2,.3,'#603d2a','#f2dfae');
 const flame=torus(.83,.035,mat('#efac54'),-3,.25,-.7,scene,false);
 const board=cylinder(1.4,1.4,.14,'#baa277',0,.04,.65);torus(1.35,.015,'#765339',0,.12,.65);
 label('案板 · 剁肉 / 开馍',0,.02,2.36,2,.28,'#a88156','#603d2a');
 box(1.6,.13,1.4,'#603d2a',-3,.03,1.5);cylinder(.63,.54,.17,'#e2dbc1',-3,.17,1.5);label('腊汁肉 · 拖入馍中',-3,.05,2.4,1.75,.27,'#a88156','#603d2a');
 const source=instances(braisedPork(.09),meatMaterial(),55,scene);source.count=55;for(let i=0;i<55;i++){const a=i*2.399,r=.48*Math.sqrt(i/55);setInstance(source,i,-3+Math.cos(a)*r,.3+(i%4)*.025,1.5+Math.sin(a)*r,1.35+(i%4)*.18,.56+(i%3)*.16,.60+(i%5)*.09,a);}source.instanceMatrix.needsUpdate=true;
 ['青椒','香菜','卤汁'].forEach((n,i)=>{const x=-.9+i*1.48;cylinder(.48,.36,.23,'#e2dbc1',x,.12,-1.57);cylinder(.4,.4,.025,mat(['#4d813c','#6c983e','#713821'][i],.4),x,.24,-1.57);label(n,x,.015,-.93,.85,.28);});
 box(2.1,.1,2,'#603d2a',3.05,.02,1.05);label('出 餐 · 趁 热 咥',3.05,.08,1.15,1.8,.4,'#603d2a','#f2dfae');
 const bowl=new T.Group();bowl.position.set(0,0,.65);scene.add(bowl);
 const lower=cylinder(1.03,.92,.22,'#dba760',0,.28,0,bowl,false);
 const upper=new T.Group();bowl.add(upper);const top=mesh(new T.SphereGeometry(1,32,12),mat('#e7bf7b',.85),0,.48,0,upper,false);top.scale.set(1.06,.24,1.06);
 const freckles=instances(new T.SphereGeometry(1,6,3),mat('#9d6437'),55,upper);freckles.count=55;for(let i=0;i<55;i++){const a=i*2.399,r=.9*Math.sqrt(i/55);setInstance(freckles,i,Math.cos(a)*r,.482+.24*Math.sqrt(1-r*r/(1.06*1.06)),Math.sin(a)*r,.045+(i%4)*.023,.013,.035+(i%3)*.022,a);}freckles.instanceMatrix.needsUpdate=true;
 const meat=instances(braisedPork(1),meatMaterial(),60,bowl);
 const drops=instances(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff}),360,bowl);
 const chopping=instances(braisedPork(1),meatMaterial(),60,scene);
 const tool=new T.Group(),blade=new T.Group(),spoon=new T.Group();scene.add(tool);tool.add(blade,spoon);box(.5,.35,.045,'#b7b8a3',0,.18,0,blade,false);box(.11,.4,.1,'#603d2a',0,.54,0,blade,false);cylinder(.035,.035,.8,'#603d2a',0,.55,0,spoon,false);const scoop=mesh(new T.SphereGeometry(.17,12,6),mat('#b7b8a3'),0,.12,0,spoon,false);scoop.scale.y=.25;tool.visible=false;tool.userData={sticks:blade,ladle:spoon};
 const guide=torus(1.27,.025,mat('#e2b566'),0,.83,.65,scene,false);
 const dust=instances(new T.SphereGeometry(1,6,3),new T.MeshBasicMaterial({color:'#fff1da',transparent:true,opacity:.1,depthWrite:false}),8,scene);dust.castShadow=false;
 let time=0;
 const atmosphere={update(dt,{boiling,cooked,bowlPosition,quality}){time+=dt;dust.count=cooked&&quality?8:0;for(let i=0;i<dust.count;i++){const t=(time*.00018+i/8)%1;setInstance(dust,i,bowlPosition.x+Math.sin(i*2.4+time*.0006)*.28,bowlPosition.y+.85+t*.8,bowlPosition.z+Math.cos(i*2.4)*.22,.06+t*.08,.1+t*.13,.06+t*.08);}dust.instanceMatrix.needsUpdate=true;flame.scale.setScalar(boiling?1+Math.sin(time*.01)*.035:1);},inspect:()=>({time,steamParticles:dust.count,lanternAngle:0,flames:1})};
 function update(s,st){const heat=st.kind==='heat',chop=st.kind==='chop';bowl.visible=!chop;if(heat)bowl.position.set(-3,.25,-.7);else if(st.kind!=='serve')bowl.position.set(0,0,.65);
   const opening=s.food.rolled?1:st.kind==='roll'?swipeFraction(st):0;
   const serving=st.kind==='serve';
   upper.position.set(-.04*opening,(serving?.19:.32)*opening,-.08*opening);
   upper.rotation.x=-(serving?.10:.44)*opening;
   warm(s.food.cooked?1:st.heatPoint);
   chopping.count=chop?6+st.cuts*8:0;for(let i=0;i<chopping.count;i++){const a=i*2.399,r=.65*Math.sqrt(i/chopping.count),size=.19-st.cuts*.018;setInstance(chopping,i,Math.cos(a)*r,.25+(i%3)*.025,.65+Math.sin(a)*r,size*(1.25+.18*(i%4)),size*.65,size*.69,a);}chopping.instanceMatrix.needsUpdate=true;
   meat.count=s.food.fillings.length*20;for(let i=0;i<meat.count;i++){const a=i*2.399,r=.91*Math.sqrt((i%20+.5)/20);setInstance(meat,i,Math.cos(a)*r,.44+.06*(i%3),Math.sin(a)*r,.13+(i%5)*.027,.045+(i%3)*.018,.056+(i%4)*.016,a);}meat.instanceMatrix.needsUpdate=true;
   drops.count=s.food.drops.length;for(let i=0;i<drops.count;i++){const d=s.food.drops[i];setInstance(drops,i,(d.x-180)/100*.85,.59,(d.y-145)/65*.85,.07,.03,.07,i);drops.setColorAt(i,new T.Color(d.ingredient==='青椒'?'#4d813c':d.ingredient==='香菜'?'#6c983e':'#713821'));}drops.instanceMatrix.needsUpdate=true;if(drops.instanceColor)drops.instanceColor.needsUpdate=true;
 }
 const rawBread=new T.Color('#f1dec0'), bakedBread=new T.Color('#d3a265');
 function warm(heat){
  top.material.color.copy(rawBread).lerp(bakedBread,heat);
  freckles.visible=heat>.1;
  freckles.count=Math.round(55*heat);
 }
 return {bowl,tool,guide,flame,atmosphere,update,warm};
}
