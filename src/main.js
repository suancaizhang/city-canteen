import {bindViewGesture} from './view-gesture.js';
import * as T from 'three';
import {controlIcon} from './control-icon.js';
import {createScoreTrack,prepareMusic} from './instrumental.js';
import {kitchenMusic} from './kitchen-music.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createAtmosphere} from './atmosphere.js';
import {noodleGeometry, marbledMeat, meatMaterial} from './food-models.js';
import {brushSegment,knifeStroke,surfaceHeight} from './prep-gestures.js';
import {buildXian} from './xian.js';
import {buildCityKitchen,cityDetails} from './city-scenes.js';
import {addNewCities,newCityDetails} from './new-cities.js';
import {buildNewCityKitchen} from './new-city-scenes.js';
import {specialtyKitchens, buildSpecialtyKitchen} from './specialty-kitchen.js';
import {actionTargets} from './shared/specialty-gestures.js';
import {mapFilms,createMapRewards} from './map-rewards.js';
import {initPlatformLayout} from './platform.js';
import './shared/core.js';
import './shared/data.js';

// Keep the static menu and startup.js recovery message if the language script failed.
if (window.CanteenI18n) startCanteen(window.CanteenI18n);

function startCanteen(I) {
const tr=I.text, f=I.format;
const $=id=>document.getElementById(id),K=window.KitchenCore;
const mapRewards=createMapRewards({browserPreview:__BROWSER_PREVIEW__});
if(!__BROWSER_PREVIEW__)initPlatformLayout();
addNewCities(window.KitchenData);
Object.assign(cityDetails,newCityDetails);
const playable=window.KitchenData.cities;
const requestedCity=new URLSearchParams(location.search).get('city')||document.body.dataset.startCity||'chengdu';
let city=playable.find(c=>c.id===requestedCity)||playable.find(c=>c.id==='chengdu');
let s=K.session(city),st=K.stepState(city.steps[0].kind),paused=false,resultOpen=false,homeOpen=true,lost=false,xianVisual=null;
let orbitYaw=0,orbitPitch=0;
let hasSession=false,booting=false,failureMessage='',menuScroll=0;
const kitchenLabels=[];
for(const button of document.querySelectorAll('.kitchen-bar [data-control-icon]')){
 button.insertAdjacentHTML('afterbegin',controlIcon(button.dataset.controlIcon));
}
const kitchenSound=kitchenMusic(createScoreTrack('kitchen'),$('music'),$('lobby-music'));
kitchenSound.setActive(true);
function syncMusic(){
 kitchenSound.setActive((homeOpen||(!paused&&!resultOpen&&!lost))&&!document.hidden&&$('modal').hidden);
}
let renderer,scene,camera,bowl,noodles,broth,sauce,crumbs,garnish,tool,steam,flame,water,guide;
let simmeringNoodles;
let pendingPrepPaint=false;
let raf=0,last=0,dirty=true,quality=1,viewIndex=0,drag=null,shaderFailed=false,orderTimer=0;
let frames=0,slow=0,renderTime=0,uiTime=0,readyAt=0,frameTimes=[],orderTick=performance.now();
let atmosphere,lastPaint=0,ambientDelta=0,motionEnabled=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const bowlPos=new T.Vector3(0,0,.65),servePos=new T.Vector3(3.05,0,1.05);
const ray=new T.Raycaster(),pointer=new T.Vector2(),hit=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),-.77),dummy=new T.Object3D();
const staticMeshes=[],pickables=[],mats=new Map();
const mat=(color,roughness=.75,metalness=0)=>{const key=color+':'+roughness+':'+metalness;if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));return mats.get(key);};
function mesh(geo,material,x,y,z,parent=scene,fixed=true){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);if(fixed)staticMeshes.push(m);return m;}
function box(w,h,d,c,x,y,z,parent=scene,fixed=true){return mesh(new T.BoxGeometry(w,h,d),typeof c==='string'?mat(c):c,x,y,z,parent,fixed);}
function cylinder(rt,rb,h,c,x,y,z,parent=scene,fixed=true){return mesh(new T.CylinderGeometry(rt,rb,h,32),typeof c==='string'?mat(c):c,x,y,z,parent,fixed);}
function torus(r,t,c,x,y,z,parent=scene,fixed=true){const m=mesh(new T.TorusGeometry(r,t,6,48),typeof c==='string'?mat(c):c,x,y,z,parent,fixed);m.rotation.x=Math.PI/2;return m;}
function label(text,x,y,z,width,height,bg='#e8e5cc',fg='#304f42',upright=false){
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const paint=()=>{I.paintLabel(ctx,text,512,128,48,bg,fg);tex.needsUpdate=true;};paint();kitchenLabels.push(paint);
 const m=mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex}),x,y,z,scene,false);if(!upright)m.rotation.x=-Math.PI/2;m.castShadow=false;m.userData.lowOptional=upright;m.visible=quality>0||!upright;return m;
}
function dish(parent,radius=1.15,height=.8,color='#efe9d3',fixed=true){const pts=[[0,.08],[.38,.08],[.43,.13],[.50,.2],[.70,.32],[.94,.60],[1,.77],[1,.8],[.95,.79],[.91,.62],[.65,.36],[.43,.25],[0,.25]].map(([r,y])=>new T.Vector2(r*radius,y*height/.8));const m=mesh(new T.LatheGeometry(pts,48),mat(color,.28),0,0,0,parent,fixed);torus(radius*.986,.025,mat('#385849',.3),0,height-.01,0,parent,fixed);return m;}
function staticBatch(){scene.updateMatrixWorld(true);const batches=new Map();for(const m of staticMeshes){const key=m.material.uuid;if(!batches.has(key))batches.set(key,{mat:m.material,geos:[]});const g=m.geometry.clone().applyMatrix4(m.matrixWorld);batches.get(key).geos.push(g);m.removeFromParent();m.geometry.dispose();}for(const {mat:material,geos} of batches.values()){const merged=mergeGeometries(geos,false);const m=new T.Mesh(merged,material);m.castShadow=true;m.receiveShadow=true;scene.add(m);geos.forEach(g=>g.dispose());}staticMeshes.length=0;}
function makeNoodles(parent,x,y,z,radius=1,count=24,fixed=false){
 const material=new T.MeshStandardMaterial({color:'#e5bf7d',roughness:.39,vertexColors:true});
 const inPot=parent===scene&&x===-3;
 const foodMesh=mesh(noodleGeometry(city.id,radius,count),material,x,y,z,parent,fixed&&!inPot);
 if(inPot) simmeringNoodles=foodMesh;
 return foodMesh;
}
function instances(geometry,material,count,parent){const m=new T.InstancedMesh(geometry,material,count);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;parent.add(m);return m;}
function setInstance(m,i,x,y,z,sx,sy,sz,rotation=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,rotation,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}
function pickVolume(name,x,y,z,w,h,d){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));m.position.set(x,y,z);m.userData.target=name;m.updateMatrixWorld();pickables.push(m);}
function dressIngredientBowls() {
 const leaf = new T.SphereGeometry(1, 7, 4).toNonIndexed();
 const ingredientMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.48});
 const seed = new T.IcosahedronGeometry(1, 0);
 city.addons.forEach((name, slot) => {
  const greens = /葱|菜|瓜|青椒/.test(name);
  const liquid = /油|汁|酱/.test(name);
  const colors = greens ? ['#4e7938','#86a950'] : liquid ? ['#a55024','#b96730'] : ['#ba8854','#e1be83'];
  const count = liquid ? 12 : 32;
  for (let index = 0; index < count; index++) {
   const angle = index * 2.39996;
   const radius = .34 * Math.sqrt(index / count);
   const geometry=(greens?leaf:seed).clone();
   const color=new T.Color(colors[index%2]);
   const tint=new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3);
   for(let vertex=0;vertex<tint.count;vertex++) tint.setXYZ(vertex,color.r,color.g,color.b);
   geometry.setAttribute('color',tint);
   const bit = mesh(geometry, ingredientMaterial,
    -.9 + slot * 1.48 + Math.cos(angle) * radius, .285 + .07 * (1 - radius / .34), -1.57 + Math.sin(angle) * radius);
   bit.scale.set(greens ? .082 : .049, liquid ? .014 : .04, .039);
   bit.rotation.set(.3, angle, greens ? .45 : .12);
  }
 });
 leaf.dispose();
 seed.dispose();
}
function buildScene(){
 simmeringNoodles=null;
 scene=new T.Scene();scene.background=new T.Color('#e8e1cf');
 camera=new T.PerspectiveCamera(38,1,.1,80);
 dressIngredientBowls();
 scene.add(new T.HemisphereLight('#fff4d9','#6c806a',1.45));
 const sun=new T.DirectionalLight('#fff0d3',3.3);sun.position.set(-3,9,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.5,far:25});sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;scene.add(sun);
 const fill=new T.DirectionalLight('#bcd9e0',.8);fill.position.set(5,4,-3);scene.add(fill);
 if(city.id!=='chengdu'){
   const helpers={scene,mesh,box,cylinder,torus,label,mat,instances,setInstance,makeNoodles,dish};
   if (specialtyKitchens[city.id]) xianVisual = buildSpecialtyKitchen(city, helpers);
   else if (city.id === 'xian') xianVisual = buildXian(helpers);
   else if (newCityDetails[city.id]) xianVisual = buildNewCityKitchen(city, helpers);
   else xianVisual = buildCityKitchen(city, helpers);
   ({bowl,tool,guide,flame,atmosphere}=xianVisual);steam=new T.Group();water=new T.Object3D();staticBatch();
   pickVolume('pot',-3,.65,-.7,2.2,1.2,2);pickVolume('meat',-3,.25,1.5,1.6,.6,1.5);pickVolume('bowl',0,.4,.65,2.5,.8,2.5);pickVolume('serve',3.05,.12,1.05,2.15,.24,2.1);
   city.addons.forEach((name,i)=>pickVolume(name,-.9+i*1.48,.2,-1.57,1.05,.4,1.05));return;
 }
 box(10,.3,6,'#a88156',0,-.2,0);box(10,.15,.18,'#765339',0,-.32,3);
 for(let i=0;i<11;i++)box(.012,.006,5.9,'#957046',-4.6+i*.9,-.044,0);
 box(10,1.8,.16,'#658071',0,.75,-3);
 for(let x=-4.9;x<5;x+=.8)box(.012,1.7,.02,'#8fa18a',x,.72,-2.9);
 for(let y=.2;y<1.6;y+=.5)box(9.9,.012,.02,'#8fa18a',0,y,-2.9);
 box(5.1,1.25,.15,'#304b3e',0,1.88,-2.88);label('巷 口 担 担 面',0,2.04,-2.78,4.5,.7,'#304b3e','#f0dfb3',true);
 // Stove, open pot, water and a separate mesh of noodles in the pot.
 box(2.25,.26,1.9,'#3e5148',-3,.1,-.7);cylinder(.83,.83,.08,'#242d2a',-3,.28,-.7);
 flame=torus(.66,.055,mat('#d7883a',.6),-3,.34,-.7,scene,false);flame.visible=false;
 const pot=new T.Group();pot.position.set(-3,.39,-.7);scene.add(pot);mesh(new T.LatheGeometry([[0,0],[.72,0],[.87,.12],[.91,.71],[.86,.71],[.82,.16],[.69,.08],[0,.08]].map(p=>new T.Vector2(...p)),40),mat('#89988e',.35,.6),0,0,0,pot);torus(.888,.028,mat('#c0c8b9',.28,.65),0,.71,0,pot);
 box(.38,.12,.14,'#334238',-4,.8,-.7);box(.38,.12,.14,'#334238',-2,.8,-.7);
 water=cylinder(.79,.79,.025,mat('#bcba86',.2),-3,.93,-.7,scene,false);makeNoodles(scene,-3,.96,-.7,.65,12,true);
 label('煮面锅',-3,.3,.35,1.2,.32,'#3e5148','#f0dfb3');
 // Prep board and meat tray.
 box(1.7,.12,1.6,'#baa277',-3,.03,1.65);
 const meatDish=new T.Group();meatDish.position.set(-3,.1,1.5);scene.add(meatDish);dish(meatDish,.66,.3,'#e2dbc1');
 const meatSource=instances(marbledMeat(.07,false,0),meatMaterial(),60,scene);meatSource.count=60;
 for(let i=0;i<60;i++){const a=i*2.399,r=.5*Math.sqrt(i/60);setInstance(meatSource,i,-3+Math.cos(a)*r,.36+(i%3)*.025,1.5+Math.sin(a)*r,1.3,1,1,i);}meatSource.instanceMatrix.needsUpdate=true;
 label('臊子 · 拖入碗中',-3,.11,2.45,1.5,.28,'#baa277','#4e4830');
 // Three ingredient bowls, all modeled with a real interior.
 const colors=['#9a3522','#477f3c','#736038'];city.addons.forEach((name,i)=>{const x=-.9+i*1.48,g=new T.Group();g.position.set(x,.01,-1.57);scene.add(g);dish(g,.5,.34,'#e7ddc0');cylinder(.41,.4,.05,mat(colors[i],i===0?.18:.9),x,.25,-1.57);label(name,x,.015,-.93,.85,.28);});
 // Bamboo chopsticks and red oil jar.
 for(let i=0;i<2;i++){const m=box(.065,.065,1.65,'#745735',1.72+i*.16,.04,.6);m.rotation.y=-.17;}
 cylinder(.3,.34,.5,'#6d4631',4,.2,-1.7);cylinder(.23,.28,.12,'#cfae75',4,.52,-1.7);
 // Serving tray and little counter sign.
 box(2.1,.1,2,'#456552',3.05,.02,1.05);for(const x of [2.02,4.08])box(.07,.15,2,'#34513f',x,.11,1.05);for(const z of [.06,2.04])box(2.1,.15,.07,'#34513f',3.05,.11,z);
 label('出 餐 区',3.05,.09,1.25,1.6,.4,'#456552','#e6dfbd');label('请慢用',3.05,.09,.6,1,.25,'#456552','#b9c7a8');
 // Main bowl: double-walled lathe geometry, foot ring, porcelain rim.
 bowl=new T.Group();bowl.position.copy(bowlPos);scene.add(bowl);dish(bowl,1.2,.8,'#f2ead2',false);torus(.48,.045,'#e2d7b5',0,.1,0,bowl,false);
 broth=cylinder(.93,.91,.024,mat('#9f4727',.24),0,.57,0,bowl,false);broth.visible=false;
 noodles=makeNoodles(bowl,0,.65,0,.96,28,false);noodles.visible=false;
 sauce=instances(new T.SphereGeometry(1,6,3),mat('#9e4827',.28),900,bowl);
 sauce.castShadow=false;
 crumbs=instances(marbledMeat(1,false,0),meatMaterial(),60,bowl);
 garnish=instances(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:.7}),360,bowl);
 tool=new T.Group();scene.add(tool);const ladle=new T.Group(),sticks=new T.Group();tool.add(ladle,sticks);tool.userData={ladle,sticks};cylinder(.055,.045,1.35,'#b58c50',0,.65,0,ladle,false);const spoon=mesh(new T.SphereGeometry(.2,12,6),mat('#b7b8a3',.3,.4),0,0,0,ladle,false);spoon.scale.set(1,.25,1.35);for(const x of [-.09,.09])cylinder(.028,.018,1.5,'#745735',x,.65,0,sticks,false);sticks.visible=false;tool.rotation.z=-.55;tool.visible=false;
 steam=instances(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:'#fff8df',transparent:true,opacity:.16,depthWrite:false}),9,scene);steam.castShadow=false;steam.visible=false;
 guide=torus(1.27,.025,mat('#e2b566',.5),0,.83,.65,scene,false);guide.castShadow=false;
 atmosphere=createAtmosphere({scene,mesh,box,cylinder,torus,label,mat});
 staticBatch();
 // Non-rendered physical hit volumes preserve correct picking at each object's height.
 pickVolume('pot',-3,.65,-.7,2.05,.95,1.9);pickVolume('meat',-3,.25,1.5,1.5,.5,1.5);pickVolume('bowl',0,.4,.65,2.4,.8,2.4);pickVolume('serve',3.05,.12,1.05,2.15,.24,2.1);
 city.addons.forEach((name,i)=>pickVolume(name,-.9+i*1.48,.2,-1.57,1.05,.4,1.05));
}
function cameraView(){const aspect=$('viewport').clientWidth/$('viewport').clientHeight;const distance=Math.max(10.2,10.6/aspect);const detail=actionTargets[st.kind]||['chop','roll','fold','stir','spread'].includes(st.kind);const views=[[0,.78,1],[.42,.9,.95],[-.42,.9,.95],[0,1.55,.62]];const prep=actionTargets[st.kind]||st.kind==='spread'||st.kind==='chop';const v=prep&&viewIndex===0?[0,1.06,.72]:views[viewIndex];camera.position.set(v[0]*distance,v[1]*distance,v[2]*distance);const heating=st.kind==='heat';if(detail||heating)camera.position.multiplyScalar(prep?.60:.72);if(heating)camera.position.x-=2;const focus=new T.Vector3(heating?-2:0,detail?.38:.35,detail?.65:0);const polar=new T.Spherical().setFromVector3(camera.position.clone().sub(focus));polar.theta+=orbitYaw;polar.phi=Math.max(.28,Math.min(1.25,polar.phi+orbitPitch));camera.position.copy(focus).add(new T.Vector3().setFromSpherical(polar));camera.lookAt(focus);camera.updateMatrixWorld();dirty=true;}
function resize(){if(!renderer||document.body.dataset.screen==='home')return;const w=$('viewport').clientWidth,h=$('viewport').clientHeight,dpr=Math.min(devicePixelRatio||1,quality?1.5:1,Math.sqrt((quality?1800000:900000)/(w*h)));renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();cameraView();if(readyAt)wake();}
function qualitySet(value){quality=value;scene.traverse(o=>{if(o.userData.lowOptional)o.visible=!!value;});renderer.shadowMap.enabled=!!value;renderer.shadowMap.needsUpdate=true;$('quality').querySelector('.tool-value').textContent=tr(value?'标准':'流畅');resize();}
function project(x,y,z){const p=new T.Vector3(x,y,z).project(camera),r=renderer.domElement.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}
function workingHeight(x,z){
 if(st.kind==='chop'&&city.id==='harbin')return .605;
 if(st.kind==='chop'&&newCityDetails[city.id])return .24;
 if(st.kind==='spread'&&specialtyKitchens[city.id])return .62;
 return st.kind==='spread'||st.kind==='chop'?surfaceHeight(city.id,s.food.cooked,x,z):.77;
}
function point(e,rect=renderer.domElement.getBoundingClientRect()){
 pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
 ray.setFromCamera(pointer,camera);
 plane.constant=-workingHeight(0,.65);
 if(!ray.ray.intersectPlane(plane,hit))return null;
 if(st.kind==='spread'){
  for(let pass=0;pass<4;pass++){
   plane.constant=-workingHeight(hit.x,hit.z);
   if(!ray.ray.intersectPlane(plane,hit))return null;
  }
 }
 return hit;
}
function pickName(){const hits=ray.intersectObjects(pickables,false);return hits.length?hits[0].object.userData.target:'';}
function logical(p){return {x:180+p.x/1.03*100,y:145+(p.z-.65)/1.03*65};}
function target(p){if(Math.hypot(p.x,p.z-.65)<1.25)return 'bowl';if(Math.hypot(p.x+3,p.z-1.5)<.9)return 'meat';if(Math.hypot(p.x+3,p.z+.7)<1.15)return 'pot';if(Math.abs(p.x-3.05)<1.2&&Math.abs(p.z-1.05)<1.15)return 'serve';for(let i=0;i<3;i++)if(Math.hypot(p.x-(-.9+i*1.48),p.z+1.57)<.65)return city.addons[i];return '';}
const ingredientColors=[new T.Color('#ae3d20'),new T.Color('#5f943c'),new T.Color('#64602b')];
function syncFood(){pendingPrepPaint=false;renderer.shadowMap.needsUpdate=true;if(xianVisual){xianVisual.update(s,st);dirty=true;return;}const oldSauce=sauce.count;sauce.count=s.food.traces.length;for(let i=Math.min(oldSauce,sauce.count);i<sauce.count;i++){const p=s.food.traces[i],x=(p.x-180)/100*1.03,z=(p.y-145)/65*1.03,height=surfaceHeight(city.id,false,x,z+.65);setInstance(sauce,i,x,height,z,.115,.023,.115,p.angle);}if(oldSauce!==sauce.count)sauce.instanceMatrix.needsUpdate=true;sauce.visible=!s.food.cooked;
 noodles.visible=broth.visible=s.food.cooked;const oldCrumbs=crumbs.count;crumbs.count=s.food.fillings.length*20;for(let i=Math.min(oldCrumbs,crumbs.count);i<crumbs.count;i++){const f=s.food.fillings[Math.floor(i/20)],a=i*2.399,r=.24*Math.sqrt(i%20/20);setInstance(crumbs,i,(f.x-180)/100*.6+Math.cos(a)*r,.93+(i%3)*.042,(f.y-145)/65*.6+Math.sin(a)*r,.095,.068,.073,a);}if(oldCrumbs!==crumbs.count)crumbs.instanceMatrix.needsUpdate=true;
 const oldGarnish=garnish.count;garnish.count=s.food.drops.length;for(let i=Math.min(oldGarnish,garnish.count);i<garnish.count;i++){const d=s.food.drops[i],oil=d.ingredient==='红油',green=d.ingredient==='葱花';setInstance(garnish,i,(d.x-180)/100*.91,.84+(i%3)*.012,(d.y-145)/65*.91,oil?.13:.075,oil?.009:.035,oil?.095:.05,i*2.399);garnish.setColorAt(i,ingredientColors[oil?0:green?1:2]);}if(oldGarnish!==garnish.count){garnish.instanceMatrix.needsUpdate=true;if(garnish.instanceColor)garnish.instanceColor.needsUpdate=true;}
 noodles.material.color.setRGB( .79, .54-.18*Math.min(1,s.food.mixed/12), .26-.11*Math.min(1,s.food.mixed/12));
 noodles.rotation.y=s.food.mixed*.18;crumbs.rotation.y=garnish.rotation.y=noodles.rotation.y;dirty=true;
}
const hints={spread:'先点「取一勺酱」，按住碗内来回刷开。酱用完可再取。',heat:'点左侧煮面锅开火；指针进入绿色区间，再点锅捞面。',fill:'按住左侧臊子碟，拖进面碗后松手。共舀三勺。',season:'点后排配料碟取一份，再按住面碗拖动撒开。照小票放。',stir:'按住碗里，沿碗画两整圈。顺时针或逆时针都可以。',serve:'按住面碗，拖到右侧绿色出餐托盘，松手交给街坊。'};
const tips={spread:'取酱 → 在碗底来回刷开',heat:'点煮面锅开火 · 绿色区间再点一下捞面',fill:'左侧臊子碟 → 拖进面碗，共三勺',season:'点配料碟取料 → 在面碗上拖动撒开',stir:'按住面碗画两圈，把香味拌匀',serve:'把面碗拖到右侧绿色出餐区'};
function control(text,fn,cls=''){const b=document.createElement('button');b.textContent=text;b.className=cls;b.addEventListener('click',fn);$('stage-controls').appendChild(b);return b;}
function loadIngredient(name){K.load(st,name);if(st.kind==='spread')st.message='已备好，直接在食物上来回刷';updateProgress();wake();}
function heatAction(){if(st.kind!=='heat'||st.heatStopped||paused)return;if(!st.heating){st.heating=true;last=0;}else K.stopHeat(s,st);syncFood();ui();wake();}
function ui(){
 cameraView();document.title=f('city.title',{city:tr(city.name),dish:tr(city.dish)});
 document.querySelector('.brand small').textContent=f('city.chapter',{city:tr(city.name)});
 document.querySelector('.ticket h2').textContent=tr(city.dish);
 document.querySelector('.ticket-head span').textContent=tr('当前订单');
 document.querySelector('.ticket-head .mobile-dish').textContent=tr(city.dish);
 document.querySelector('.scene-heading h1').textContent=tr(cityDetails[city.id].heading);
 document.querySelector('.scene-heading .eyebrow').textContent=cityDetails[city.id].en+' / '+tr(city.sign);
 document.querySelector('.chapter').textContent=tr(city.name);document.querySelector('footer span').textContent=f('city.preview',{city:tr(city.name)});
 document.querySelector('.recipe-note p').innerHTML=tr(cityDetails[city.id].note);
 tool.userData.sticks.visible=['chop','roll'].includes(st.kind)||st.kind==='stir';tool.userData.ladle.visible=!tool.userData.sticks.visible;
 $('order-number').textContent=String(s.index+1).padStart(2,'0')+' / 04';
 $('customer').textContent=tr(window.KitchenData.customers[s.index])+(s.order.limit?'':f('order.practice'));updateClock();
 $('wants').innerHTML=s.order.needs.map(n=>'<span>'+tr(n)+' × '+s.order.wants[n]+'</span>').join('');
 $('avoid').textContent=f('order.avoid',{items:s.order.avoid.map(tr).join(I.locale==='en'?', ':'、')});
 $('step-number').textContent='STEP 0'+(s.step+1)+' / '+String(city.steps.length).padStart(2,'0');$('step-dots').textContent=city.steps.map((_,i)=>i<=s.step?'●':'○').join('');
 $('step-title').textContent=tr(city.steps[s.step].title);$('hint').textContent=tr(city.id!=='chengdu'?city.steps[s.step].hint:hints[st.kind]);$('scene-tip').textContent=tr(city.id!=='chengdu'?city.steps[s.step].hint:tips[st.kind]);$('stage-controls').innerHTML='';
 if(st.kind==='spread')control(tr(st.load?'重新取料':(cityDetails[city.id].load||'取一勺酱')),()=>loadIngredient());
 if(st.kind==='heat'){const words=cityDetails[city.id].heat||(city.id==='xian'?['开火烙馍','起馍出锅','已起馍']:['开火煮面','捞面出锅','已捞面']);control(tr(words[st.heatStopped?2:st.heating?1:0]),heatAction).disabled=st.heatStopped;}
 if(st.kind==='season')city.addons.forEach(n=>{const button=control(f('order.take',{ingredient:tr(n)}),()=>loadIngredient(n));button.dataset.ingredient=n;});
 if(st.kind==='fill'){const b=control(tr(cityDetails[city.id].fillControl||(city.id==='xian'?'按住拖入三份腊汁肉':city.id==='chongqing'?'按住拖入三束面':city.id==='chengdu'?'按住这里，也能拖臊子入碗':'按住拖入三份肉馅')),()=>{});b.style.touchAction='none';b.addEventListener('pointerdown',e=>beginDrag(e,'meat'));}
 $('next').textContent=st.kind==='serve'?f('order.serve',{dish:tr(city.dish)}):tr('下一步 →');$('progress').parentElement.classList.toggle('heat',st.kind==='heat');$('progress').style.left='0';
 guide.scale.setScalar(1);guide.position.set(st.kind==='serve'?3.05:0,.83,st.kind==='serve'?1.05:.65);guide.visible=st.kind==='serve'||city.id==='chengdu';updateProgress();
 if(st.kind==='season'){$('hint').textContent=tr('照小票点配料取一份，再按住食物拖动撒开；每次取料计一份。');$('scene-tip').textContent=tr('点配料取一份 → 在食物上拖动撒开');}
 if(st.kind==='spread'){$('hint').textContent=tr(city.steps[s.step].hint);$('scene-tip').textContent=tr('直接按住食物来回刷，边缘也能刷到');}
 if(st.kind==='chop'&&!specialtyKitchens[city.id]){$('hint').textContent=tr('在食材上竖向短划，来回划也能连续切。');$('scene-tip').textContent=$('hint').textContent;}
 if(st.kind==='fold')$('scene-tip').textContent=tr(cityDetails[city.id].foldHint||'依次点中央面皮的六个金色折点，捏好包口');
 if(city.id==='xian'){guide.visible=st.kind==='serve';if(st.kind==='season'){$('hint').textContent=tr('点配料碟取一份，再在馍里拖动撒开。照小票放，份数别弄错。');$('scene-tip').textContent=tr('取一份配料 → 在馍里拖动撒开');}}
 if(specialtyKitchens[city.id] && st.kind==='serve')$('scene-tip').textContent=f('order.serve',{dish:tr(city.dish)});
 $('hint').hidden=$('hint').textContent===$('scene-tip').textContent;
}
function updateProgress(){const p=K.progress(st);if(st.kind==='heat'){$('progress').style.width='3px';$('progress').style.left=Math.min(100,st.heatPoint/1.1*100)+'%';}else $('progress').style.width=Math.min(100,p*100)+'%';
 let message=st.message==='已抓起'+st.active+'，在食物上拖动撒开'?f('progress.ingredient',{ingredient:tr(st.active)}):tr(st.message||'');
 if(!message){
  if(st.kind==='spread')message=f('progress.spreadFull',{value:Math.round(p*100)});
  if(st.kind==='fill')message=f('progress.fill',{value:st.portions});
  if(st.kind==='stir')message=f('progress.mix',{value:Math.min(2,st.angle/Math.PI/2).toFixed(1)});
  if(st.kind==='season')message=city.addons.map(n=>f('order.portions',{ingredient:tr(n),count:s.amounts[n]||0})).join(' · ');
  if(st.kind==='heat')message=st.heatStopped?f('progress.noodleHeat',{value:st.heatScore}):tr(st.heating?'看准绿色区间，及时捞面':'开火后等待指针进入绿色区间');
  if(st.kind==='serve')message=tr('碗和配料会一起跟着你的手移动');
 }
 if(city.id==='xian'){
  if(st.kind==='chop')message=f('progress.chop',{value:st.cuts});
  if(st.kind==='roll')message=tr(st.rolled?'馍已切开，可以夹肉':'按住馍左侧，横向划到右侧');
  if(st.kind==='heat')message=st.heatStopped?f('progress.breadHeat',{value:st.heatScore}):tr(st.heating?'绿色区间起馍，留住外酥里软':'点左边烙馍炉开火');
  if(st.kind==='serve')message=tr('把夹好的馍拖到右边出餐托盘');
 }
 if(city.id!=='chengdu'&&city.id!=='xian'){
  if(st.kind==='chop')message=f('progress.cut',{value:st.cuts});
  if(st.kind==='fold')message=f(city.id==='changsha'?'progress.pierce':'progress.fold',{value:st.folds.length});
  if(st.kind==='roll'){
   if(specialtyKitchens[city.id])message=st.rolled?f('progress.rolled'):f('progress.actions',{count:0,total:1});
   else message=tr(st.rolled?'肠粉已卷好':'按住中央粉皮左侧，横向划到右侧');
  }
  if(st.kind==='heat')message=st.heatStopped?f('progress.heat',{value:st.heatScore}):tr(st.heating?'指针进入绿色区间后，点击起锅按钮':'开火后等待绿色区间');
  if(st.kind==='serve')message=specialtyKitchens[city.id]?f('progress.tray'):f('order.serve',{dish:tr(city.dish)});
  if(st.kind==='spread')message=tr(st.message)||f('progress.spread',{value:Math.round(p*100)});
 }
 if(st.kind==='spread'){
  const missing=st.coverage>=.70&&st.coverage<1?st.brush.find(cell=>!cell.painted):null;
  guide.visible=!!missing;
  if(missing){
   guide.scale.setScalar(.13);
   guide.position.set(missing.x,workingHeight(missing.x,missing.z)+.045,missing.z);
   message=f('progress.touchup',{value:Math.floor(p*100)});
  }
 }
 if(actionTargets[st.kind]){
  const target=actionTargets[st.kind];
  message=f('progress.actions',{count:st.count,total:target});
  if(st.kind==='pound'&&st.count<target)message=f(st.count%2?'progress.right':'progress.left',{count:st.count});
  if(st.kind==='drizzle')message=Math.floor(p*100)+'%';
 }
 $('feedback').textContent=message;$('next').disabled=!K.ready(st)||st.kind==='serve';
 if(st.kind==='season')for(const b of $('stage-controls').children)b.classList.toggle('selected',b.dataset.ingredient===st.active);
}
function beginDrag(e,forced){if(paused||resultOpen||homeOpen||lost||drag||e.button>0)return;const p=point(e);if(!p)return;const name=forced||pickName();
 if((st.kind==='chop'||st.kind==='spread')&&Math.hypot(p.x,p.z-.65)>1.58)return;
 if(actionTargets[st.kind]&&(K.ready(st)||Math.hypot(p.x,p.z-.65)>1.36))return;
 if(['roll','fold'].includes(st.kind)&&name!=='bowl')return;
 if(st.kind==='heat'&&name==='pot'){heatAction();return;}
 if(st.kind==='season'&&city.addons.includes(name)){loadIngredient(name);return;}
 if(st.kind==='fill'&&name!=='meat')return;
 if(['season','stir','serve'].includes(st.kind)&&name!=='bowl')return;
 if(st.kind==='heat')return;
 if(st.kind==='season'&&!st.load){st.message='先点配料碟或按钮取一份，再来撒料';updateProgress();return;}
 e.preventDefault();drag={id:e.pointerId,element:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);K.begin(s,st,st.kind==='fill'?{x:39,y:145}:logical(p));tool.visible=st.kind!=='serve'&&!actionTargets[st.kind];tool.position.copy(p);tool.position.y=p.y+.08;
 if(st.kind==='chop'||st.kind==='spread'){
  drag.lastPoint={x:p.x,z:p.z};drag.lastScreen={clientX:e.clientX,clientY:e.clientY};
  drag.knifeThreshold=Math.max(8,Math.min(16,Math.abs(project(1,p.y,.65).x-project(0,p.y,.65).x)*.20));
  prepMove(e,p);
 }
 wake();
}
function prepMove(event,p){
 const prior=drag.lastPoint;
 let changed=false;
 if(st.kind==='spread'){
  const previous=s.food.traces.length;
  brushSegment(st,s.food,city.id,prior,p);
  changed=s.food.traces.length!==previous;
 }else if(st.cuts<6){
  const inside=Math.hypot(p.x,p.z-.65)<=1.48;
  let sample=event;
  if(!inside && drag.knife){
   const dx=p.x-prior.x,dz=p.z-prior.z;
   const len=dx*dx+dz*dz,dot=prior.x*dx+(prior.z-.65)*dz;
   const margin=1.48**2-prior.x**2-(prior.z-.65)**2;
   const fraction=len?Math.max(0,Math.min(1,(Math.sqrt(Math.max(0,dot*dot+len*margin))-dot)/len)):0;
   sample={clientX:drag.lastScreen.clientX+(event.clientX-drag.lastScreen.clientX)*fraction,
    clientY:drag.lastScreen.clientY+(event.clientY-drag.lastScreen.clientY)*fraction};
  }
  if(knifeStroke(drag,sample,inside||!!drag.knife,drag.knifeThreshold)){
   st.cuts++;s.food.cuts.push(logical(p).x);changed=true;
  }
  if(!inside)drag.knife=null;
 }
 drag.lastPoint={x:p.x,z:p.z};drag.lastScreen={clientX:event.clientX,clientY:event.clientY};
 tool.position.set(p.x,p.y+.08,p.z);
 if(changed)pendingPrepPaint=true;
 dirty=true;
}
function moveDrag(e){
 if(!drag||drag.id!==e.pointerId)return;
 e.preventDefault();
 if(st.kind==='chop'||st.kind==='spread'){
  const rect=renderer.domElement.getBoundingClientRect();
  const samples=e.getCoalescedEvents?e.getCoalescedEvents():[];
  for(const sample of samples){
   const location=point(sample,rect);
   if(location)prepMove(sample,location);
  }
  const lastSample=samples[samples.length-1];
  if(!lastSample||lastSample.clientX!==e.clientX||lastSample.clientY!==e.clientY){
   const location=point(e,rect);
   if(location)prepMove(e,location);
  }
  wake();
  return;
 }
 const location=point(e);
 if(!location)return;
 if(st.kind==='serve'){
  bowl.position.set(location.x,.12,location.z);
  renderer.shadowMap.needsUpdate=true;
 }else{
  tool.position.set(location.x,.93,location.z);
  K.move(s,st,logical(location));
  syncFood();
 }
 updateProgress();dirty=true;wake();
}
function endDrag(e,cancelled=false){if(!drag||drag.id!==e.pointerId)return;const p=point(e);if(!cancelled&&p){if(st.kind==='chop'||st.kind==='spread'){prepMove(e,p);st.gesture=null;}else K.end(s,st,st.kind==='serve'&&target(p)==='serve'?{x:312,y:240}:logical(p));}else st.gesture=null;
 if(drag.element.hasPointerCapture(e.pointerId))drag.element.releasePointerCapture(e.pointerId);drag=null;tool.visible=false;
 bowl.position.copy(st.delivered?servePos:bowlPos);syncFood();updateProgress();if(st.delivered)finish(false);wake();
}
function next(){if(!K.ready(st)||st.kind==='serve'||paused||resultOpen)return;s.marks.push(K.stageScore(st));s.step++;st=K.stepState(city.steps[s.step].kind);syncFood();ui();wake();}
let modalReturn=null,mapController=null,mapLoading=null,modalRefresh=null;
function loadMapReplay(){if(window.CanteenMapReplay)return Promise.resolve(window.CanteenMapReplay);if(mapLoading)return mapLoading;mapLoading=new Promise((resolve,reject)=>{const script=document.createElement('script');const timer=setTimeout(()=>{script.remove();mapLoading=null;reject(Error('地图加载超时'));},12000);script.src='./map-replay.js';script.onload=()=>{clearTimeout(timer);resolve(window.CanteenMapReplay);};script.onerror=()=>{clearTimeout(timer);script.remove();mapLoading=null;reject(Error('地图脚本未能加载'));};document.head.appendChild(script);});return mapLoading;}
function stopMap(){if(mapController){mapController.destroy();mapController=null;}const v=$('city-map-video');if(v){v.pause();v.removeAttribute('src');v.load();}$('modal').querySelector('.modal-card').classList.remove('map-mode');}
function modal(title,body,buttons,kicker='巷口回音'){
 stopMap();modalReturn=document.activeElement;modalRefresh=()=>modal(title,body,buttons,kicker);
 $('modal-title').textContent=tr(title);$('modal-kicker').textContent=tr(kicker);
 $('modal-body').innerHTML=I.html(body);$('modal-actions').innerHTML='';
 for(const [label,action,primary,icon=primary?'next':'home'] of buttons){
  const button=document.createElement('button');
  button.type='button';
  button.className=primary?'primary':icon==='home'?'action-quiet':'action-secondary';
  button.innerHTML=controlIcon(icon);
  const caption=document.createElement('span');caption.textContent=tr(label);button.appendChild(caption);
  button.addEventListener('click',action);$('modal-actions').appendChild(button);
 }
 $('modal').hidden=false;if(navScreen!=='modal')navPush('modal');syncMusic();$('modal-actions').firstElementChild.focus();
}
function closeModal(after){var wasOpen=!$('modal').hidden;modalRefresh=null;stopMap();$('modal').hidden=true;syncMusic();if(modalReturn&&modalReturn.isConnected)modalReturn.focus();last=0;orderTick=performance.now();wake();if(wasOpen&&navScreen==='modal'){if(after)afterPop=after;try{history.back();}catch(e){if(after)after();}}else if(after){after();}}
function mapButtons(returnTo){return mapRewards.has(city.id)&&mapFilms[city.id]?[[f('map.view',{city:tr(city.name)}),()=>showMap(city.id,returnTo),false,'map']]:[];}
function rewardNote(){return '<p class="reward-note">'+(mapRewards.has(city.id)?(mapFilms[city.id]?f('map.collected',{city:tr(city.name)}):tr('✦ 城市地图动画即将加入')):tr('解锁本城城市地图动画：任意一单 ≥ 80 分，且配料全对。'))+'</p>';}
function showMap(id,returnTo=showHome){
 if(!mapRewards.has(id)||!mapFilms[id])return;if(kitchenSound.isEnabled())prepareMusic().catch(()=>{});
 modal(mapFilms[id].title,'<div id="city-map-live"><p role="status">'+f('map.loading',{city:tr(mapFilms[id].name)})+'</p></div><p class="map-save-status"></p>',[['返回小食堂',returnTo,false,'back']],'已解锁 · 城市地图动画');$('modal').querySelector('.modal-card').classList.add('map-mode');
 const host=$('city-map-live');
 const refreshText=()=>{if(!host.isConnected)return;$('modal-kicker').textContent=tr('已解锁 · 城市地图动画');$('modal-actions').querySelector('span').textContent=tr('返回小食堂');$('modal-body').querySelector('.map-save-status').textContent=tr(mapRewards.status(id)==='saved'?'解锁进度已保存，可从首页重看。':'本次已解锁；存档暂不可用，关闭后可能需要重新解锁。');};
 modalRefresh=refreshText;loadMapReplay().then(api=>{if(host.isConnected)mapController=api.mount(host,id,kitchenSound.isEnabled(),createScoreTrack);}).catch(()=>{if(host.isConnected)host.textContent=tr('地图未能加载，请返回后重试。');});mapRewards.whenSettled().then(refreshText);
}
function finish(timeout){if(resultOpen)return;if(drag){st.gesture=null;drag=null;tool.visible=false;}s.marks.push(K.stageScore(st));const r=K.evaluate(s);r.mismatchDetails=city.addons.map(ingredient=>({ingredient,wanted:s.order.wants[ingredient]||0,actual:s.amounts[ingredient]||0})).filter(item=>item.wanted!==item.actual);if(timeout)Object.assign(r,{timeout:true,score:0,payment:0,earned:-r.cost});s.history.push(r);resultOpen=true;flame.visible=steam.visible=false;
 mapRewards.recordOrder(city.id,s.index,r);renderResult(r);dirty=true;
}
function renderResult(r){
 const mood=r.timeout?'late':r.mismatches.length?'wrong':r.score>=85?'great':'okay';
 const feedback=I.locale==='en'&&!specialtyKitchens[city.id]?f('feedback.'+mood,{city:tr(city.name)}):K.feedback(city,r,s.index);
 const mismatch=I.locale==='zh-CN'?r.mismatches.join('，'):(r.mismatchDetails||[]).map(item=>f('result.mismatch',{ingredient:tr(item.ingredient),wanted:item.wanted,actual:item.actual,change:item.actual<item.wanted?'少放':'多放'})).join(I.locale==='en'?'; ':'，');
 modal(feedback,'<div class="result-score">'+r.score+'<small>'+tr('本单得分 / 100')+'</small></div><p>'+(r.mismatches.length?mismatch:tr('配料放得刚刚好。'))+'<br>'+f('result.details',r)+'<br>'+f('result.coins',r)+'</p>'+rewardNote(),[[s.index===3?'看看今日成绩':'接待下一位街坊',()=>{K.advance(s);resultOpen=false;if(s.completed){homeOpen=true;showClosed();}else{st=K.stepState(city.steps[0].kind);bowl.position.copy(bowlPos);syncFood();ui();closeModal();}},true],...mapButtons(()=>renderResult(r)),['返回首页',showHome]]);
 const note=$('modal-body').querySelector('.reward-note');
 const id=city.id;
 mapRewards.whenSettled().then(()=>{
  if(!note.isConnected||mapRewards.status(id)==='saved')return;
  const notice=document.createElement('p');
  notice.setAttribute('role','status');
  notice.textContent=tr('本单进度暂未确认保存，关闭后可能丢失。');
  note.after(notice);
 });
 modalRefresh=()=>renderResult(r);
}
function showClosed(){modal('今日收摊，辛苦啦。','<p>'+f('result.close',{coins:s.history.reduce((a,r)=>a+r.earned,s.carriedEarnings)})+'</p>',[[f('result.again',{city:tr(city.name)}),reset,true],...mapButtons(showHome),['返回首页',showHome]]);modalRefresh=showClosed;}
function startCityOrder(){
 const progress=mapRewards.orders(city.id);
 s=K.session(city);
 if(progress){
  s.index=progress.nextOrder;
  s.order=K.order(city,s.index);
  // Subsequent four-order rounds use the regular time budget even at 01 / 04.
  if(s.index===0)s.order.limit=K.order(city,1).limit;
 }
 s.carriedEarnings=progress?progress.roundEarned:0;
 st=K.stepState(city.steps[0].kind);
 $('order-number').textContent=String(s.index+1).padStart(2,'0')+' / 04';
 updateClock();
}
function reset(){
 startCityOrder();
 resetKitchenView();
}
function resetKitchenView(){
 paused=resultOpen=homeOpen=false;drag=null;tool.visible=false;bowl.position.copy(bowlPos);syncFood();ui();closeModal();
}
function releaseKitchenResources(){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 scene.traverse(object=>{
  if(object.isInstancedMesh)object.dispose();
  if(object.geometry)geometries.add(object.geometry);
  if(object.material){
   const list=Array.isArray(object.material)?object.material:[object.material];
   list.forEach(material=>materials.add(material));
  }
  if(object.shadow?.map){
   object.shadow.map.dispose();
   object.shadow.map=null;
  }
 });
 for(const material of materials){
  for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
  for(const uniform of Object.values(material.uniforms||{})){
   if(uniform.value?.isTexture)textures.add(uniform.value);
  }
 }
 textures.forEach(texture=>texture.dispose());
 geometries.forEach(geometry=>geometry.dispose());
 materials.forEach(material=>material.dispose());
}
function switchCity(id){
 if(city.id===id){reset();return;}
 releaseKitchenResources();
 pickables.forEach(o=>{o.geometry.dispose();o.material.dispose();});
 pickables.length=0;staticMeshes.length=0;kitchenLabels.length=0;mats.clear();xianVisual=null;
 city=window.KitchenData.cities.find(c=>c.id===id);startCityOrder();buildScene();resize();renderer.shadowMap.needsUpdate=true;resetKitchenView();
}
function refreshLobby(){
 if($('collection-open').disabled)return;
 const readFailed=playable.some(c=>mapRewards.status(c.id)==='read-error');
 $('lobby-status').textContent=tr(readFailed?'部分城市进度读取失败，本次进度仅在当前页面保留。':'每城首次练习不限时');
 let count=0;
 for(const c of playable){
  const unlocked=mapRewards.has(c.id);
  if(unlocked)count++;
  const card=document.querySelector('.city-'+c.id);card.dataset.mapState=unlocked?'unlocked':'locked';card.querySelector('.menu-tag').textContent=tr(unlocked?'地图已解锁':'城市招牌');card.querySelector('.city-replay').hidden=!unlocked;
 }
 $('lobby-progress').innerHTML=count+' <small>/ '+playable.length+'</small>';
 $('lobby-resume').hidden=!hasSession||resultOpen||s.completed||lost;
 if(!$('lobby-resume').hidden)$('lobby-resume').innerHTML=f('home.resume',{city:tr(city.name)})+'<span>→</span>';
}
let collectionReturn=null,collectionScroll=0,collectionBodyStyle='';
function openCollection(refresh=false){
 const host=$('collection-list');host.textContent='';let count=0;
 for(const c of playable){
  const row=document.createElement('div');row.className='collection-item';
  const copy=document.createElement('div');const title=document.createElement('strong');title.textContent=tr(c.name);copy.appendChild(title);
  const note=document.createElement('small');const unlocked=mapRewards.has(c.id);if(unlocked)count++;
  row.classList.add(unlocked?'is-unlocked':'is-locked');row.dataset.city=c.id;row.dataset.mapState=unlocked?'unlocked':'locked';
  const icon=document.createElement('span');icon.className='collection-state-icon';icon.setAttribute('aria-hidden','true');
  icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(unlocked?'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>':'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>')+'</svg>';row.appendChild(icon);
  note.textContent=tr(unlocked?'城市地图已收藏':'任意一单 ≥ 80 分，且配料全对');copy.appendChild(note);row.appendChild(copy);
  if(unlocked){const button=document.createElement('button');button.type='button';button.textContent=tr('查看地图');button.setAttribute('aria-label',f('map.viewLabel',{city:tr(c.name)}));button.addEventListener('click',()=>{closeCollection(()=>showMap(c.id,()=>closeModal(()=>openCollection())));});row.appendChild(button);}
  else {const state=document.createElement('span');state.className='collection-locked';state.textContent=tr('待解锁');row.appendChild(state);}
  host.appendChild(row);
 }
 $('collection-summary').textContent=count?f('map.summary',{count,total:playable.length}):tr('还没有收藏地图。先选一道喜欢的菜，完成订单后解锁。');
 if(refresh)return;
 openCollectionDirect();
 if(navScreen==='home')navPush('collection');
}
function openCollectionDirect(){
 if(!$('collection-sheet').hidden)return;
 collectionReturn=document.activeElement;collectionScroll=window.scrollY;collectionBodyStyle=document.body.style.cssText;
 document.body.style.position='fixed';document.body.style.top=-collectionScroll+'px';document.body.style.width='100%';
 $('lobby').setAttribute('aria-hidden','true');$('collection-sheet').hidden=false;$('collection-open').setAttribute('aria-expanded','true');$('collection-close').focus();
}
function closeCollectionDirect(){
 if($('collection-sheet').hidden)return;
 $('collection-sheet').hidden=true;$('collection-open').setAttribute('aria-expanded','false');$('lobby').removeAttribute('aria-hidden');
 document.body.style.cssText=collectionBodyStyle;window.scrollTo(0,collectionScroll);if(collectionReturn&&collectionReturn.isConnected)collectionReturn.focus();
}
function closeCollection(after){
 if($('collection-sheet').hidden){if(after)after();return;}
 closeCollectionDirect();
 if(navScreen==='collection'){if(after)afterPop=after;try{history.back();}catch(e){if(after)after();}}
 else if(after){after();}
}
$('collection-open').addEventListener('click',()=>openCollection());
$('collection-close').addEventListener('click',()=>closeCollection());
$('collection-sheet').addEventListener('click',e=>{if(e.target===$('collection-sheet'))closeCollection();});
document.addEventListener('keydown',e=>{
 if($('collection-sheet').hidden)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeCollection();}
 if(e.key==='Tab'){const items=Array.from($('collection-sheet').querySelectorAll('button:not(:disabled)'));const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
},true);
function kitchenScreen(id){
 document.body.dataset.screen='kitchen';
 $('lobby').hidden=true;
 $('kitchen-screen').scrollTop=0;
 homeOpen=false;
 syncMusic();
 if(navScreen!=='kitchen')navPush('kitchen',id);
}
// History-backed navigation: the system back key / swipe returns to the
// previous screen instead of closing the minitool. Levels: home, kitchen,
// collection. The modal is an overlay; going back from it returns to the
// screen underneath. All state changes flow through popstate so the
// in-page screen and the history entry can never disagree for long.
var navDepth=0,navScreen='home',afterPop=null;
// The browser would otherwise restore the hidden menu's zero offset after popstate.
try{if('scrollRestoration' in history)history.scrollRestoration='manual';}catch(e){}
try{history.replaceState({screen:'home',depth:0},'');}catch(e){}
function navPush(screen,cityId){
 var entry={screen:screen,depth:navDepth+1};
 if(cityId)entry.city=cityId;
 try{history.pushState(entry,'');navDepth++;navScreen=screen;}catch(e){}
}
function navRender(entry){
 if(!entry||typeof entry.depth!=='number')return;
 navDepth=entry.depth;navScreen=entry.screen||'home';
 if(entry.screen==='collection')openCollectionDirect();
 else if(entry.screen==='kitchen')showKitchenDirect(entry.city);
 else if(entry.screen==='modal'){if(homeOpen)showHomeDirect();else showKitchenDirect(entry.city);}
 else showHomeDirect();
 if(afterPop){var fn=afterPop;afterPop=null;fn();}
}
window.addEventListener('popstate',function(e){navRender(e.state);});
function showHomeDirect(){
 const returningFromKitchen=$('lobby').hidden;
 if(drag){st.gesture=null;drag=null;tool.visible=false;bowl.position.copy(bowlPos);}
 homeOpen=true;syncMusic();modalRefresh=null;stopMap();$('modal').hidden=true;$('modal-body').innerHTML='';$('modal-actions').innerHTML='';if(!$('collection-sheet').hidden)closeCollectionDirect();document.body.dataset.screen='home';$('lobby').hidden=false;cancelAnimationFrame(raf);raf=0;last=0;refreshLobby();document.title=tr('城市小食堂 · 十八城烟火');
 if(returningFromKitchen){
  const entry=document.querySelector('.city-enter[data-city="'+city.id+'"]');
  if(menuScroll>0 && entry)entry.focus();
  else $('lobby-title').focus();
  window.scrollTo(0,menuScroll);
 }
}
function showHome(){
 if(navDepth>0){try{history.go(-navDepth);}catch(e){showHomeDirect();}}
 else showHomeDirect();
}
function showKitchenDirect(cityId){
 if(!hasSession||lost||s.completed||resultOpen){showHomeDirect();return;}
 if(cityId&&cityId!==city.id){switchCity(cityId);return;}
 if(paused)paused=false;
 if(homeOpen){resumeKitchen();return;}
 if(!$('modal').hidden)closeModal();
}
async function enterCity(id){
 if(booting||!playable.some(c=>c.id===id))return;
 menuScroll=window.scrollY;
 if(hasSession&&!lost&&!resultOpen&&!s.completed&&city.id===id){resumeKitchen();return;}
 viewIndex=0;orbitYaw=0;orbitPitch=0;
 kitchenScreen(id);window.scrollTo(0,0);
 if(hasSession&&!lost){switchCity(id);resize();return;}
 if(lost){$('loading').hidden=false;return;}
 booting=true;city=playable.find(c=>c.id===id);startCityOrder();$('loading').hidden=false;$('loading').textContent=f('load.kitchen',{city:tr(city.name)});await boot();booting=false;
}
function resumeKitchen(){if(!hasSession||lost)return;if(!$('lobby').hidden)menuScroll=window.scrollY;kitchenScreen(city.id);paused=false;resize();closeModal();window.scrollTo(0,0);}
function togglePause(){if(homeOpen||resultOpen||lost)return;paused=true;if(drag){st.gesture=null;drag=null;tool.visible=false;bowl.position.copy(bowlPos);}modal('灶火歇一会儿。','<p>制作进度和计时都已暂停。</p>',[['继续制作',()=>{paused=false;closeModal();},true],['返回首页',showHome]],'休息一下');dirty=true;}
function updateClock(){ $('clock').textContent=s.order.limit?f('clock.remaining',{seconds:Math.max(0,Math.ceil((s.order.limit-s.elapsed)/1000))}):tr('练习单 · 不限时'); }
function wake(){if(!renderer||!readyAt)return;if(!raf&&!document.hidden&&!lost)raf=requestAnimationFrame(frame);}
function frame(now){raf=0;if(document.hidden||lost)return;const dt=last?Math.min(100,now-last):0;last=now;const active=!paused&&!resultOpen&&!homeOpen;
 if(active&&pendingPrepPaint){syncFood();updateProgress();}
 if(active){if(st.heating){st.heatElapsed+=dt;st.heatPoint=st.heatElapsed/6000;if(st.heatPoint>=1.1){K.stopHeat(s,st);syncFood();ui();}else updateProgress();}}
 if(now-uiTime>250){updateClock();uiTime=now;}
 const boiling=active&&st.heating,ambient=active&&motionEnabled&&quality===1;flame.visible=boiling;steam.visible=false;
 ambientDelta=active&&motionEnabled?ambientDelta+dt:0;
 const due=now-lastPaint>=1000/30;
 if(dirty||((ambient||boiling)&&due)){
   atmosphere.update(ambientDelta,{camera,boiling,cooked:s.food.cooked,bowlPosition:bowl.position,quality});ambientDelta=0;
   if(simmeringNoodles){
    const heat=st.kind==='heat'?Math.min(1,st.heatPoint):s.food.cooked?1:0;
    const ripple=boiling&&motionEnabled?Math.sin(now*.006)*.035:0;
    simmeringNoodles.scale.set(1+.16*heat,1-.45*heat+ripple,1+.12*heat);
    simmeringNoodles.rotation.y=heat*.42+ripple;
   }
   if(boiling&&xianVisual?.warm) xianVisual.warm(Math.min(1,st.heatPoint));
   if(boiling&&motionEnabled)water.position.y=.93+Math.sin(now*.008)*.008;
   const start=performance.now();renderer.render(scene,camera);renderTime=performance.now()-start;lastPaint=now;frames++;dirty=false;
   if(dt>0&&dt<100&&boiling){frameTimes.push(dt);if(frameTimes.length>180)frameTimes.shift();}if(renderTime>32||((ambient||boiling)&&dt>45))slow++;else slow=Math.max(0,slow-1);if(slow>35&&quality){qualitySet(0);slow=0;}
 }
 if(ambient||boiling||drag)wake();else last=0;
}
function fail(message){failureMessage=message;if(window.CanteenStartup)window.CanteenStartup.ready();lost=true;syncMusic();cancelAnimationFrame(raf);raf=0;$('loading').hidden=false;$('loading').innerHTML=tr('暂时无法打开 3D 灶台')+'<small>'+tr(message)+'</small>';$('viewport').setAttribute('aria-busy','false');$('next').disabled=true;}
function startOrderClock(){clearInterval(orderTimer);orderTick=performance.now();orderTimer=setInterval(()=>{const now=performance.now(),delta=now-orderTick;orderTick=now;if(document.hidden||lost||paused||homeOpen||resultOpen)return;s.elapsed+=Math.min(300,delta);updateClock();if(s.order.limit&&s.elapsed>=s.order.limit)finish(true);},250);}
// Activate a deliberate finger tap immediately; suppress its delayed compatibility click.
function bindTouchButtons(){let pending=null,recent=null;
 document.addEventListener('pointerdown',e=>{
  // The simulator dispatches its own click after synthetic touch events.
  // Only fast-track a physical tap, otherwise Next can skip the toppings step.
  pending=null;
  if(!e.isTrusted||e.pointerType!=='touch')return;
  const button=e.target.closest('button');
  if(button&&!button.disabled)pending={button,id:e.pointerId,x:e.clientX,y:e.clientY};
 },true);
 document.addEventListener('pointercancel',()=>{pending=null;},true);
 document.addEventListener('pointerup',e=>{const p=pending;pending=null;if(!p||p.id!==e.pointerId||p.button.disabled||Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)return;const r=p.button.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;e.preventDefault();recent={button:p.button,time:performance.now(),x:e.clientX,y:e.clientY};p.button.click();},true);
 document.addEventListener('click',e=>{if(e.isTrusted&&(e.pointerType==='touch'||e.detail>0)&&recent&&Math.hypot(e.clientX-recent.x,e.clientY-recent.y)<18&&performance.now()-recent.time<700){e.preventDefault();e.stopImmediatePropagation();}},true);
}
async function boot(){try{
 if(window.CanteenStartup)window.CanteenStartup.phase('正在检查 3D 环境…');
 const canvas=document.createElement('canvas'),options={alpha:false,antialias:true,powerPreference:'low-power'};let gl=canvas.getContext('webgl2',options);if(!gl)gl=canvas.getContext('webgl',options)||canvas.getContext('experimental-webgl',options);if(!gl){fail('当前设备无法启用三维灶台。请关闭其他占用图形的页面，再重新打开小工具。');return;}
 renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.debug.onShaderError=()=>{shaderFailed=true;fail('图形着色器未能编译，请更新浏览器后重新打开。');};
 $('viewport').appendChild(canvas);if(window.CanteenStartup)window.CanteenStartup.phase(f('load.build',{city:tr(city.name)}));await new Promise(r=>setTimeout(r,0));buildScene();resize();
 if(window.CanteenStartup)window.CanteenStartup.phase('正在准备灯光与材质…');
 if(!renderer.capabilities.isWebGL2){qualitySet(0);motionEnabled=false;}
 atmosphere.update(0,{camera,boiling:false,cooked:false,bowlPosition:bowl.position,quality});await renderer.compileAsync(scene,camera);renderer.render(scene,camera);renderer.shadowMap.autoUpdate=false;if(shaderFailed)return;
 bindViewGesture(canvas,{enabled:()=>!paused&&!homeOpen&&!resultOpen&&!lost,
  start:beginDrag,move:moveDrag,end:endDrag,
  cancel:()=>{if(drag){st.gesture=null;drag=null;tool.visible=false;if(st.kind==='serve')bowl.position.copy(bowlPos);dirty=true;}},
  rotate:(dx,dy)=>{orbitYaw=Math.max(-.95,Math.min(.95,orbitYaw-dx*.006));orbitPitch=Math.max(-.55,Math.min(.55,orbitPitch-dy*.005));cameraView();wake();}
 });
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  fail('图形上下文已中断，制作进度保留。恢复后可继续。');
  // Detach the old renderer's disposal listeners before Three.js restores its context.
  // The scene keeps its CPU data and can upload it again on the next render.
  releaseKitchenResources();
 });
 canvas.addEventListener('webglcontextrestored',()=>{
  lost=false;
  renderer.shadowMap.needsUpdate=true;
  syncMusic();
  last=0;
  $('loading').hidden=true;
  dirty=true;
  ui();
  wake();
 });
 $('next').addEventListener('click',next);$('pause').addEventListener('click',togglePause);$('view').addEventListener('click',()=>{viewIndex=(viewIndex+1)%4;orbitYaw=0;orbitPitch=0;cameraView();if(readyAt)wake();});$('quality').addEventListener('click',()=>qualitySet(quality?0:1));
 const motionButton=$('motion');
 function updateMotionButton(){
  motionButton.querySelector('.tool-value').textContent=tr(motionEnabled?'开':'关');
  motionButton.setAttribute('aria-pressed',String(motionEnabled));
 }
 updateMotionButton();
 motionButton.addEventListener('click',()=>{motionEnabled=!motionEnabled;updateMotionButton();dirty=true;wake();});
 window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{last=0;syncMusic();if(document.hidden){const video=$('city-map-video');if(video)video.pause();clearInterval(orderTimer);cancelAnimationFrame(raf);raf=0;if(drag){st.gesture=null;drag=null;tool.visible=false;bowl.position.copy(bowlPos);dirty=true;}}else{startOrderClock();wake();}});
 startOrderClock();
 hasSession=true;
 ui();syncFood();if(window.CanteenStartup)window.CanteenStartup.ready();$('loading').hidden=true;$('viewport').setAttribute('aria-busy','false');readyAt=performance.now();wake();
 // Read-only diagnostics for repeatable scene and input QA; no gameplay mutation hooks.
 window.Chengdu3D=Object.freeze({inspect:()=>({city:city.id,view:{yaw:orbitYaw,pitch:orbitPitch},music:kitchenSound.inspect(),revision:T.REVISION,webgl:renderer.capabilities.isWebGL2?2:1,mapReplay:mapController?mapController.inspect():null,step:st.kind,count:st.count,index:s.index,elapsed:s.elapsed,ready:K.ready(st),coverage:st.coverage,cuts:st.cuts,rolled:st.rolled,portions:st.portions,angle:st.angle,activeIngredient:st.active,amounts:{...s.amounts},heating:st.heating,heatPoint:st.heatPoint,history:s.history.map(r=>({...r,mismatches:r.mismatches.slice()})),paused,homeOpen,resultOpen,lost,quality,motionEnabled,atmosphere:atmosphere.inspect(),frames,renderTime,frameTimes:frameTimes.slice(),readyAt,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,memory:{...renderer.info.memory},buffer:{width:canvas.width,height:canvas.height}}),project:(x,z,y=workingHeight(x,z))=>project(x,y,z)});
 }catch(error){console.error(error);fail('初始化失败。请重新打开，或更换支持 WebGL 2 的浏览器。');}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('city-map-video')||$('city-map-live'))$('modal-actions').firstElementChild.click();else if($('modal').hidden)togglePause();}if(e.key==='Tab'&&!$('modal').hidden){const b=Array.from($('modal').querySelectorAll('video,input,button,summary'));if(e.shiftKey&&document.activeElement===b[0]){e.preventDefault();b[b.length-1].focus();}else if(!e.shiftKey&&document.activeElement===b[b.length-1]){e.preventDefault();b[0].focus();}}});
$('home').addEventListener('click',e=>{e.preventDefault();showHome();});$('home-nav').addEventListener('click',showHome);
document.querySelectorAll('[data-replay]').forEach(b=>b.addEventListener('click',()=>showMap(b.dataset.replay,showHome)));
$('lobby-resume').addEventListener('click',resumeKitchen);
const menuFilter=$('new-menu');
function updateMenuFilter(){
 const onlyNew=menuFilter.getAttribute('aria-pressed')==='true';
 menuFilter.textContent=tr(onlyNew?'全部城市':'新开八城');
 for(const c of playable){
  document.querySelector('.city-'+c.id).hidden=onlyNew&&!specialtyKitchens[c.id];
 }
}
menuFilter.addEventListener('click',()=>{
 menuFilter.setAttribute('aria-pressed',String(menuFilter.getAttribute('aria-pressed')!=='true'));
 updateMenuFilter();
});
bindTouchButtons();
mapRewards.ready.then(()=>{
 document.querySelectorAll('.city-enter[data-city]').forEach(b=>{
  b.addEventListener('click',()=>enterCity(b.dataset.city));
  b.disabled=false;
  const card=b.closest('.lobby-card');card.tabIndex=0;card.setAttribute('role','group');
  card.addEventListener('click',e=>{if(!e.target.closest('button'))enterCity(b.dataset.city);});
  card.addEventListener('keydown',e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();enterCity(b.dataset.city);}});
 });
 menuFilter.disabled=false;
 $('collection-open').disabled=false;
 refreshLobby();
 if(window.CanteenStartup)window.CanteenStartup.ready();
 const directCity=new URLSearchParams(location.search).get('city');
 if(playable.some(c=>c.id===directCity))enterCity(directCity);else showHome();
});

function refreshLocale(){
 updateMenuFilter();
 for(const c of playable){const card=document.querySelector('.city-'+c.id);card.querySelector('h3').textContent=tr(c.dish);card.querySelector('.city-name').textContent=tr(c.name);card.querySelector('.city-enter').setAttribute('aria-label',f('city.enter',{city:tr(c.name),dish:tr(c.dish)}));card.querySelector('[data-replay]').setAttribute('aria-label',f('city.replay',{city:tr(c.name)}));}
 if(homeOpen)document.title=tr('城市小食堂 · 十八城烟火');
 if(hasSession&&renderer&&!lost){kitchenLabels.forEach(paint=>paint());if(!homeOpen){ui();dirty=true;wake();}}
 $('quality').querySelector('.tool-value').textContent=tr(quality?'标准':'流畅');$('motion').querySelector('.tool-value').textContent=tr(motionEnabled?'开':'关');
 if(lost)$('loading').innerHTML=tr('暂时无法打开 3D 灶台')+'<small>'+tr(failureMessage)+'</small>';
 refreshLobby();if(!$('collection-sheet').hidden)openCollection(true);if(!$('modal').hidden&&modalRefresh)modalRefresh();
}
I.onChange(refreshLocale);refreshLocale();
}
