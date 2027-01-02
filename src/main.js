import {bindViewGesture} from './view-gesture.js';
import {createCookingGuide,createReleaseCue} from './cooking-guide.js';
import {makeWorktop} from './worktop.js';
import * as T from 'three';
import {controlIcon} from './control-icon.js';
import {createScoreTrack,prepareMusic} from './instrumental.js';
import {kitchenMusic} from './kitchen-music.js';
import {pottery,bakeCounter} from './stoneware.js';
import {fitCounter} from './counter.js';
import {stockPantry} from './pantry.js';
import {makeVapour} from './atmosphere.js';
import {buildChengdu} from './chengdu-kitchen.js';
import {noodleGeometry} from './food-models.js';
import {brushSegment,knifeStroke,surfaceHeight} from './prep-gestures.js';
import {buildXian} from './xian.js';
import {buildCityKitchen,cityDetails} from './city-scenes.js';
import {addNewCities,newCityDetails} from './new-cities.js';
import {buildNewCityKitchen} from './new-city-scenes.js';
import {specialtyKitchens, buildSpecialtyKitchen} from './specialty-kitchen.js';
import {actionTargets,releaseTarget} from './shared/specialty-gestures.js';
import {mapFilms,createMapRewards} from './map-rewards.js';
import {initPlatformLayout} from './platform.js';
import './shared/core.js';
import './shared/data.js';

// Keep the static menu and startup.js recovery message if the language script failed.
if (window.CanteenI18n) startCanteen(window.CanteenI18n);

function startCanteen(I) {
const tr=I.text, f=I.format;
const $=id=>document.getElementById(id),K=window.KitchenCore;
const renderGuide=createCookingGuide($('viewport'));
const releaseCue=createReleaseCue($('viewport'));
const guidePoint=new T.Vector3();
function refreshGuide(changedView=false){
 const w=$('viewport').clientWidth,h=$('viewport').clientHeight;
 renderGuide(st,s.food,(x,y,z)=>{
  guidePoint.set(x,y,z).project(camera);
  return [(guidePoint.x+1)*w/2,(1-guidePoint.y)*h/2];
 },K.ready(st),changedView,st.kind==='season'?city.addons.map(tr):null,
 ingredientX,st.fresh?city.addons.indexOf(st.active):-1,workingHeight(0,.65));
}
const mapRewards=createMapRewards({browserPreview:__BROWSER_PREVIEW__});
if(!__BROWSER_PREVIEW__)initPlatformLayout();
addNewCities(window.KitchenData);
Object.assign(cityDetails,newCityDetails);
const playable=window.KitchenData.cities;
const requestedCity=new URLSearchParams(location.search).get('city')||document.body.dataset.startCity||'chengdu';
let city=playable.find(c=>c.id===requestedCity)||playable.find(c=>c.id==='chengdu');
let s=K.session(city),st=K.stepState(city.steps[0].kind),paused=false,resultOpen=false,homeOpen=true,lost=false,kitchenVisual=null;
let orbitYaw=0,orbitPitch=0;
let hasSession=false,booting=false,failureMessage='',menuScroll=0;
for(const button of document.querySelectorAll('.kitchen-bar [data-control-icon]')){
 button.insertAdjacentHTML('afterbegin',controlIcon(button.dataset.controlIcon));
}
$('lobby-music').innerHTML=controlIcon('sound');
const seal=document.querySelector('.kitchen-bar .seal');
seal.textContent='';seal.appendChild(document.querySelector('.lobby-sign').cloneNode(true));
for(const label of document.querySelectorAll('.city-replay span')){
 label.insertAdjacentHTML('afterbegin',controlIcon('map'));
}
const kitchenSound=kitchenMusic(createScoreTrack('kitchen'),$('music'),$('lobby-music'));
kitchenSound.setActive(true);
function syncMusic(){
 kitchenSound.setActive((homeOpen||(!paused&&!resultOpen&&!lost))&&!document.hidden&&$('modal').hidden);
}
let renderer,scene,camera,bowl,tool,flame,guide;
let simmeringNoodles, dishShade, dish;
const paintings=new Set();
let pendingPrepPaint=false;
// Shanghai spread feedback state: last stroke direction/strength for the
// dough dent, a short-lived flour puff, and the ready-pulse timer.
let rollRelax=0,rollPulse=0,flourPuff=null;
function flourPuffMesh(){
 if(flourPuff||!scene)return flourPuff;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,2,32,32,30);
 gradient.addColorStop(0,'rgba(255,250,238,.85)');gradient.addColorStop(.45,'rgba(255,250,238,.38)');gradient.addColorStop(1,'rgba(255,250,238,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const material=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:0});
 flourPuff=new T.Sprite(material);
 flourPuff.scale.set(.5,.34,1);flourPuff.visible=false;flourPuff.renderOrder=5;
 flourPuff.userData.age=99;
 scene.add(flourPuff);
 return flourPuff;
}
function puffFlour(x,y,z){
 const puff=flourPuffMesh();if(!puff)return;
 puff.position.set(x,y+.06,z);
 puff.userData.age=0;
 puff.visible=true;
}
// The puff is a module-level sprite; a scene rebuild must drop the old one or
// it stays parented to the discarded scene and never shows again.
function dropFlourPuff(){
 if(!flourPuff)return;
 if(flourPuff.parent)flourPuff.parent.remove(flourPuff);
 if(flourPuff.material){if(flourPuff.material.map)flourPuff.material.map.dispose();flourPuff.material.dispose();}
 flourPuff=null;
}
function tickFlourPuff(dt){
 if(!flourPuff||!flourPuff.visible)return;
 flourPuff.userData.age+=dt*.001;
 const age=flourPuff.userData.age,life=.55;
 if(age>=life){flourPuff.visible=false;flourPuff.material.opacity=0;return;}
 const k=age/life;
 flourPuff.material.opacity=.34*Math.sin(Math.PI*k);
 flourPuff.scale.set(.42+.5*k,.28+.3*k,1);
 flourPuff.position.y+=dt*.00012;
 dirty=true;
}
let raf=0,last=0,dirty=true,quality=1,viewIndex=0,drag=null,shaderFailed=false,orderTimer=0;
let frames=0,slow=0,renderTime=0,uiTime=0,readyAt=0,frameTimes=[],orderTick=performance.now();
let atmosphere,vapour,lastPaint=0,ambientDelta=0,motionEnabled=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const bowlPos=new T.Vector3(0,0,.65),servePos=new T.Vector3(3.05,.074,1.05);
const ray=new T.Raycaster(),pointer=new T.Vector2(),hit=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),-.77),dummy=new T.Object3D();
const staticMeshes=[],pickables=[],mats=new Map();
const mat=(color,roughness=.75,metalness=0)=>{const key=color+':'+roughness+':'+metalness;if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));return mats.get(key);};
function mesh(geo,material,x,y,z,parent=scene,fixed=true){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);if(fixed)staticMeshes.push(m);return m;}
function box(w,h,d,c,x,y,z,parent=scene,fixed=true){return mesh(new T.BoxGeometry(w,h,d),typeof c==='string'?mat(c):c,x,y,z,parent,fixed);}
function cylinder(rt,rb,h,c,x,y,z,parent=scene,fixed=true){return mesh(new T.CylinderGeometry(rt,rb,h,32),typeof c==='string'?mat(c):c,x,y,z,parent,fixed);}
function torus(r,t,c,x,y,z,parent=scene,fixed=true){const m=mesh(new T.TorusGeometry(r,t,6,48),typeof c==='string'?mat(c):c,x,y,z,parent,fixed);m.rotation.x=Math.PI/2;return m;}
function makeNoodles(parent,x,y,z,radius=1,count=24,fixed=false){
 const material=new T.MeshStandardMaterial({color:'#e2bd82',roughness:.52,vertexColors:true});
 const inPot=parent===scene&&x===-3;
 const foodMesh=mesh(noodleGeometry(city.id,radius,count),material,x,y,z,parent,fixed&&!inPot);
 if(inPot) simmeringNoodles=foodMesh;
 return foodMesh;
}
function instances(geometry,material,count,parent){const m=new T.InstancedMesh(geometry,material,count);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;parent.add(m);return m;}
function setInstance(m,i,x,y,z,sx,sy,sz,rotation=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,rotation,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}
function pickVolume(name,x,y,z,w,h,d){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));m.position.set(x,y,z);m.userData.target=name;m.updateMatrixWorld();pickables.push(m);}
function ingredientX(slot){return (specialtyKitchens[city.id]?-1.48:-.9)+slot*1.48;}
function buildScene(){
 simmeringNoodles=null;
 dropFlourPuff();rollRelax=0;rollPulse=0;
 scene=new T.Scene();scene.background=new T.Color('#c6d5bf');
 dishShade=makeWorktop(scene,ingredientX,city.id);
 dish=pottery(city.id,mesh);
 camera=new T.PerspectiveCamera(36,1,.1,80);
 const helpers={scene,mesh,box,cylinder,torus,mat,instances,setInstance,makeNoodles,dish,ingredientX};
 fitCounter(city,helpers,paintings,()=>{dirty=true;wake();});
 stockPantry(city,helpers);
 // A dimmer sky dome lets the key light model form; the old 1.34 wash
 // flattened every surface into the same warm tone.
 scene.add(new T.HemisphereLight('#fffaf0','#c9a582',.58));
 const sun=new T.DirectionalLight('#ffe9c4',1.9);
 sun.position.set(-2.95,8,-1.49);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-6.2,right:6.2,top:5,bottom:-5,near:.5,far:25});
 sun.shadow.bias=-.00035;sun.shadow.normalBias=.022;sun.shadow.radius=3.35;
 scene.add(sun);
 const fill=new T.DirectionalLight('#d9e7ee',.18);fill.position.set(4,4,4);scene.add(fill);
 // Warm bounce from the worktop so shadowed faces stay amber, not grey.
 const bounce=new T.DirectionalLight('#ffd9a8',.10);bounce.position.set(1.5,-2,3);scene.add(bounce);
 if(city.id==='chengdu') kitchenVisual=buildChengdu(city,helpers);
 else if (specialtyKitchens[city.id]) kitchenVisual=buildSpecialtyKitchen(city, helpers);
 else if (city.id === 'xian') kitchenVisual=buildXian(helpers);
 else if (newCityDetails[city.id]) kitchenVisual=buildNewCityKitchen(city, helpers);
 else kitchenVisual=buildCityKitchen(city, helpers);
 ({bowl,tool,guide,flame,atmosphere}=kitchenVisual);
 vapour=makeVapour(helpers,city.id==='haikou'||city.id==='chengdu');
 bakeCounter(scene,staticMeshes);
 pickVolume('pot',-3,.65,-.7,2.2,1.2,2);
 pickVolume('meat',-3,.25,1.5,1.6,.6,1.5);
 pickVolume('bowl',0,.4,.65,2.5,.8,2.5);
 pickVolume('serve',3.05,.12,1.05,2.15,.24,2.1);
 city.addons.forEach((name,i)=>pickVolume(name,ingredientX(i),.2,-1.57,1.05,.4,1.05));
}
// Frame both ends of the hand-off, including the near lip of the tray. At
// oblique angles, equal world-space padding gives very unequal screen space.
// For each corner, x ± k*z bounds the permissible camera centre at distance d.
function frameHandoff(focus,distance){
 const vertical=Math.tan(camera.fov*Math.PI/360)*.912, horizontal=vertical*camera.aspect;
 const q=camera.quaternion.clone().invert();
 const p=new T.Vector3();
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 function fit(x,y,z){
  p.set(x,y,z).sub(focus).applyQuaternion(q);
  l=Math.min(l,p.x-horizontal*p.z);r=Math.max(r,p.x+horizontal*p.z);
  b=Math.min(b,p.y-vertical*p.z);t=Math.max(t,p.y+vertical*p.z);
 }
 for(let j=0;j<16;j++){
  const a=j*Math.PI/8;
  fit(1.285*Math.sin(a),.655,.65+1.285*Math.cos(a));
  fit(1.207*Math.sin(a),0,.65+1.207*Math.cos(a));
 }
 for(const x of [1.874,4.226])for(const z of [-.01,2.11])fit(x,.158,z);
 fit(4.06,.18,2.49);fit(2,.01,2.49);
 const d=Math.max(distance,(r-l)/(2*horizontal),(t-b)/(2*vertical));
 camera.translateX((r+l)*.5);
 camera.translateY(Math.max(t-vertical*d,Math.min(0,b+vertical*d)));
 camera.translateZ(d-distance);
}
function cameraView(){
 // Frame the active surface, or both endpoints of a transfer. Use the
 // shorter viewport axis to keep the gesture inside the canvas on phones.
 const aspect=$('viewport').clientWidth/$('viewport').clientHeight||1;
 const prep=actionTargets[st.kind]||['chop','spread','fold','stir','roll'].includes(st.kind);
 const filling=st.kind==='fill', serving=st.kind==='serve', heating=st.kind==='heat';
 const focus=heating?new T.Vector3(-2.92,.65,-.51):
  filling?new T.Vector3(-1.36,.46,.89):serving?new T.Vector3(1.452,.38,.645-Math.max(0,Math.min(.65,1-aspect))*1.87):
  new T.Vector3(0,st.kind==='squeeze'?.245:prep?workingHeight(0,.65)-.08:.48,prep ? .65 : -.18);
 const span=prep?3.9:heating?4.46:serving?6.39:filling?5.95:5.32;
 const height=Math.max(prep?3.35:heating?3.15:serving?3.75:filling?3.56:4.39,span/aspect);
 const distance=height/(2*Math.tan(camera.fov*Math.PI/360));
 const view=[[serving?-.365:.38,prep ? .78 : serving ? .818 : .68],[.47,.93],[-.47,.93],[0,.3]][viewIndex];
 const yaw=view[0]+orbitYaw;
 // Lift an edge-on camera during service so the bowl never hides the drop zone.
 const tilt=serving?1.12-.28*T.MathUtils.smoothstep(Math.abs(yaw),.91,1.42):1.12;
 const pitch=Math.max(.25,Math.min(tilt,view[1]+orbitPitch));
 const offset=new T.Spherical(distance,pitch,yaw);
 camera.position.setFromSpherical(offset).add(focus);
 camera.lookAt(focus);
 if(serving)frameHandoff(focus,distance);
 camera.updateMatrixWorld();
 refreshGuide(true);
 dirty=true;
}
const kitchenPage=document.querySelector('#kitchen-screen main');
const ticket=kitchenPage.querySelector('.ticket');
const instructions=kitchenPage.querySelector('aside');
const actions=kitchenPage.querySelector('.instruction');
const serviceInfo=document.querySelector('.service-info');
const ticketTitle=ticket.querySelector('.ticket-head');
const ticketTime=ticket.querySelector('.ticket-foot');
let lastSurfaceWidth=0,lastSurfaceHeight=0;
// In a short landscape WebView the ticket and instructions share one
// scrollable column. Keep the worktop and the next button stationary.
// The original DOM order is restored in portrait, including on Chrome 61.
function arrangeKitchen(){
 const split=getComputedStyle(kitchenPage).getPropertyValue('--split-pane').trim()==='1';
 if(split===(ticket.parentElement===instructions))return;
 if(split){
  serviceInfo.appendChild(ticketTitle);
  serviceInfo.appendChild(ticketTime);
  instructions.insertBefore(ticket,actions);
  kitchenPage.appendChild($('next'));
 }else{
  ticket.insertBefore(ticketTitle,ticket.firstChild);
  ticket.appendChild(ticketTime);
  kitchenPage.insertBefore(ticket,kitchenPage.firstChild);
  actions.appendChild($('next'));
 }
 resetKitchenScroll();
}
function resize(){
 if(!renderer||document.body.dataset.screen==='home')return;
 arrangeKitchen();
 const w=$('viewport').clientWidth,h=$('viewport').clientHeight;
 if(!w||!h)return;
 const dpr=Math.min(devicePixelRatio||1,quality?1.5:1,Math.sqrt((quality?1800000:900000)/(w*h)));
 const scaleChanged=renderer.getPixelRatio()!==dpr;
 if(scaleChanged)renderer.setPixelRatio(dpr);
 if(w!==lastSurfaceWidth||h!==lastSurfaceHeight||scaleChanged||camera.aspect!==w/h){
  lastSurfaceWidth=w;lastSurfaceHeight=h;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 cameraView();if(readyAt)wake();
}
function qualitySet(value){
 const shadows=!!value;
 const change=renderer.shadowMap.enabled!==shadows;
 quality=value;
 renderer.shadowMap.enabled=shadows;
 renderer.shadowMap.needsUpdate=true;
 // Three r160 can reuse the old receiving shader when the lights stay the
 // same. Re-select it on a quality change or the last shadow will freeze.
 const materials=new Set();
 scene.traverse(object=>{
  if(change&&object.receiveShadow&&object.material){
   if(Array.isArray(object.material))object.material.forEach(m=>materials.add(m));
   else materials.add(object.material);
  }
 });
 materials.forEach(material=>{material.needsUpdate=true;});
 $('quality').querySelector('.tool-value').textContent=tr(value?'标准':'流畅');
 resize();
}
function project(x,y,z){const p=new T.Vector3(x,y,z).project(camera),r=renderer.domElement.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}
function workingHeight(x,z){
 // Match the meat, including its fall in height as the fibres are pounded.
 if(st.kind==='pound')return .48-.019*st.count;
 // A hand approaches the paste at its thin outer edge.
 if(st.kind==='squeeze')return .238;
 if(st.kind==='fold')return city.id==='changsha'?.575:.239;
 if(st.kind==='glaze'||st.kind==='wrap')return .64;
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
function logical(p){
 // The remaining paste recedes slightly as each pair is pinched away.
 const portions=st.kind==='squeeze'?st.count:0;
 const x=p.x/(1-.07*portions);
 return {x:180+x/1.03*100,y:145+(p.z-.65-portions*.218)/1.03*65};
}
function target(p){if(Math.hypot(p.x,p.z-.65)<1.25)return 'bowl';if(Math.hypot(p.x+3,p.z-1.5)<.9)return 'meat';if(Math.hypot(p.x+3,p.z+.7)<1.15)return 'pot';if(Math.abs(p.x-3.05)<1.2&&Math.abs(p.z-1.05)<1.15)return 'serve';for(let i=0;i<3;i++)if(Math.hypot(p.x-ingredientX(i),p.z+1.57)<.65)return city.addons[i];return '';}
function syncFood(){
 pendingPrepPaint=false;
 renderer.shadowMap.needsUpdate=true;
 kitchenVisual.update(s,st);
 dirty=true;
}
const hints={spread:'先点「取一勺酱」，按住碗内来回刷开。酱用完可再取。',heat:'点左侧煮面锅开火；指针进入绿色区间，再点锅捞面。',fill:'按住左侧臊子碟，拖进面碗后松手。共舀三勺。',season:'点后排配料碟取一份，再按住面碗拖动撒开。照小票放。',stir:'按住碗里，沿碗画两整圈。顺时针或逆时针都可以。',serve:'按住面碗，拖到右侧绿色出餐托盘，松手交给街坊。'};
function control(text,fn,cls=''){const b=document.createElement('button');b.textContent=text;b.className=cls;b.addEventListener('click',fn);$('stage-controls').appendChild(b);return b;}
function loadIngredient(name){st.confirmSkip=false;K.load(st,name);if(st.kind==='spread')st.message='已备好，直接在食物上来回刷';updateProgress();wake();}
function heatAction(){if(st.kind!=='heat'||st.heatStopped||paused)return;if(!st.heating){st.heating=true;last=0;}else K.stopHeat(s,st);syncFood();ui();wake();}
function ui(){
 if(document.body.dataset.step!==st.kind)resetKitchenScroll();
 document.body.dataset.step=st.kind;
 if(!drag){releaseCue();$('viewport').classList.remove('handling');}
 document.title=f('city.title',{city:tr(city.name),dish:tr(city.dish)});
 document.querySelector('.brand small').textContent=f('city.chapter',{city:tr(city.name)});
 document.querySelector('.ticket h2').textContent=tr(city.dish);
 document.querySelector('.ticket-head span').textContent=tr('当前订单');
 document.querySelector('.ticket-head .mobile-dish').textContent=tr(city.dish);
 document.querySelector('.ticket-head .ticket-place').textContent=tr(city.name);
 document.querySelector('.scene-heading h1').textContent=tr(cityDetails[city.id].heading);
 document.querySelector('.scene-heading .eyebrow').textContent=cityDetails[city.id].en+' / '+tr(city.sign);
 document.querySelector('.chapter').textContent=tr(city.name);document.querySelector('footer span').textContent=f('city.preview',{city:tr(city.name)});
 document.querySelector('.recipe-note p').innerHTML=tr(cityDetails[city.id].note);
 tool.userData.sticks.visible=['chop','roll'].includes(st.kind)||st.kind==='stir';tool.userData.ladle.visible=!tool.userData.sticks.visible;
 $('next').classList.remove('pending');
 $('progress').classList.remove('excess');
 $('order-number').textContent=String(s.index+1).padStart(2,'0')+' / 04';
 $('customer').textContent=tr(window.KitchenData.customers[s.index])+(s.order.limit?'':f('order.practice'));updateClock();
 $('wants').innerHTML=s.order.needs.map(n=>'<span>'+tr(n)+' × '+s.order.wants[n]+'</span>').join('');
 ticketProgress();
 $('avoid').textContent=f('order.avoid',{items:s.order.avoid.map(tr).join(I.locale==='en'?', ':'、')});
 $('step-number').textContent='STEP 0'+(s.step+1)+' / '+String(city.steps.length).padStart(2,'0');$('step-dots').innerHTML=city.steps.map((_,i)=>'<i class="'+(i<s.step?'past':i===s.step?'now':'')+'"></i>').join('');
 $('step-title').textContent=tr(city.steps[s.step].title);$('hint').textContent=tr(city.id!=='chengdu'?city.steps[s.step].hint:hints[st.kind]);$('stage-controls').innerHTML='';
 if(st.kind==='spread')control(tr(st.load?'重新取料':(cityDetails[city.id].load||'取一勺酱')),()=>loadIngredient());
 if(st.kind==='heat'){const words=cityDetails[city.id].heat||(city.id==='xian'?['开火烙馍','起馍出锅','已起馍']:['开火煮面','捞面出锅','已捞面']);control(tr(words[st.heatStopped?2:st.heating?1:0]),heatAction).disabled=st.heatStopped;}
 if(st.kind==='heat')$('stage-controls').firstElementChild.classList.toggle('active',st.heating);
 if(st.kind==='season')city.addons.forEach(n=>{const button=control(tr(n),()=>loadIngredient(n));button.dataset.ingredient=n;button.setAttribute('aria-label',f('order.take',{ingredient:tr(n)}));});
 if(st.kind==='fill'){const b=control(tr(cityDetails[city.id].fillControl||(city.id==='xian'?'按住拖入三份腊汁肉':city.id==='chongqing'?'按住拖入三束面':city.id==='chengdu'?'按住这里，也能拖臊子入碗':'按住拖入三份肉馅')),()=>{});b.style.touchAction='none';b.addEventListener('pointerdown',e=>beginDrag(e,'meat'));}
 $('next').textContent=st.kind==='serve'?f('order.serve',{dish:tr(city.dish)}):tr('下一步 →');$('progress').parentElement.classList.toggle('heat',st.kind==='heat');$('progress').style.left='0';
 // The "ready" tone belongs to the Shanghai spread step only; clear it on
 // every other step instead of letting it stick to the progress bar.
 $('progress').parentElement.classList.toggle('ready',st.kind==='spread'&&city.id==='shanghai'&&K.ready(st));
 const serving=st.kind==='serve';
 guide.scale.setScalar(serving&&!specialtyKitchens[city.id] ? .7 : 1);
 guide.position.set(serving?3.05:0,serving ? .16 : .83,serving?1.05:.65);
 guide.visible=false;
 updateProgress();
 if(st.kind==='season')$('hint').textContent=tr('点配料取一份 → 在食物上拖动撒开');
 if(st.kind==='chop'&&!specialtyKitchens[city.id])$('hint').textContent=tr('在食材上竖向短划，来回划也能连续切。');
 if(st.kind==='fold')$('hint').textContent=tr(cityDetails[city.id].foldHint||'依次点中央面皮的六个金色折点，捏好包口');
 if(serving)$('hint').textContent=f('progress.serve');
 resize();
}
function ticketProgress(){
 // Permission to proceed with a wrong order is separate from ticket progress.
 let asked=0,added=0;
 const labels=$('wants').children;
 s.order.needs.forEach((name,i)=>{
  const wanted=s.order.wants[name],amount=s.amounts[name]||0;
  asked+=wanted;added+=Math.min(amount,wanted);
  labels[i].classList.toggle('satisfied',amount===wanted);
  labels[i].classList.toggle('excess',amount>wanted);
 });
 return {added,asked};
}
function updateToppings(){
 const {added,asked}=ticketProgress();
 const extra=city.addons.find(name=>(s.amounts[name]||0)>(s.order.wants[name]||0));
 $('next').classList.toggle('pending',added!==asked||!!extra);
 $('progress').classList.toggle('excess',!!extra);
 $('progress').style.width=(100*added/asked)+'%';
 for(const b of $('stage-controls').children){
  const name=b.dataset.ingredient;
  b.classList.toggle('selected',name===st.active&&st.fresh);
  b.classList.toggle('seasoned',s.amounts[name]>0&&s.amounts[name]===s.order.wants[name]);
 }
 const skip=st.confirmSkip&&!added&&!extra;
 $('next').textContent=skip?f('order.skip'):tr('下一步 →');
 if(skip)return f('progress.noToppings');
 if(extra)return f('progress.extra',{ingredient:tr(extra)});
 if(st.fresh)return f('progress.ingredient',{ingredient:tr(st.active)});
 return f('progress.sides',{count:added,total:asked});
}
function updateProgress(){const p=K.progress(st);if(st.kind==='heat'){$('progress').style.width='3px';$('progress').style.left=Math.min(100,st.heatPoint/1.1*100)+'%';}else if(st.kind!=='season')$('progress').style.width=Math.min(100,p*100)+'%';
 let message=st.message==='已抓起'+st.active+'，在食物上拖动撒开'?f('progress.ingredient',{ingredient:tr(st.active)}):tr(st.message||'');
 if(!message){
  if(st.kind==='spread')message=f('progress.spreadFull',{value:Math.round(p*100)});
  if(st.kind==='fill')message=f('progress.fill',{value:st.portions});
  if(st.kind==='stir')message=f('progress.mix',{value:Math.min(2,st.angle/Math.PI/2).toFixed(1)});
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
  $('feedback').classList.toggle('touchup',!!missing);
   if(missing){
    guide.scale.setScalar(.13);
    guide.position.set(missing.x,workingHeight(missing.x,missing.z)+.045,missing.z);
    message=f('progress.touchup',{value:Math.floor(p*100)});
   }
 }
 // Settled warm tone once the sheet is rolled out, so "ready" reads at a
 // glance; every other step (and city) clears it again.
 $('progress').parentElement.classList.toggle('ready',st.kind==='spread'&&city.id==='shanghai'&&K.ready(st));
 if(actionTargets[st.kind]){
  const target=actionTargets[st.kind];
  message=f('progress.actions',{count:st.count,total:target});
  if(st.kind==='pound'&&st.count<target)message=f(st.count%2?'progress.right':'progress.left',{count:st.count});
  if(st.kind==='drizzle')message=f('progress.circle',{value:Math.floor(p*100)});
  if(st.kind==='wrap'&&st.count===1)message=f(s.food.wrap[0]===0?'progress.bottom':'progress.top');
  if(st.kind==='wrap'&&!st.count&&st.retry)message=f('progress.inward');
  if(st.kind==='pour'&&!st.count&&st.retry)message=f('progress.down');
 }
 if(st.kind==='season')message=updateToppings();
 if(st.kind!=='heat')refreshGuide();
 $('feedback').textContent=message;$('next').disabled=!K.ready(st)||st.kind==='serve';
}
function beginDrag(e,forced){if(paused||resultOpen||homeOpen||lost||drag||e.button>0)return;const p=point(e);if(!p)return;const name=forced||pickName();
 if((st.kind==='chop'||st.kind==='spread')&&Math.hypot(p.x,p.z-.65)>1.58)return;
 if(actionTargets[st.kind]){
  const radius=['wrap','pour','corners','split','drizzle','flip','toss','skewer'].includes(st.kind)?1.65:1.36;
  if(K.ready(st)||Math.hypot(p.x,p.z-.65)>radius)return;
 }
 if(['roll','fold'].includes(st.kind)&&name!=='bowl')return;
 if(st.kind==='heat'&&name==='pot'){heatAction();return;}
 if(st.kind==='season'&&city.addons.includes(name)){loadIngredient(name);return;}
 if(st.kind==='fill'&&name!=='meat')return;
 if(['season','stir','serve'].includes(st.kind)&&name!=='bowl')return;
 if(st.kind==='heat')return;
 if(st.kind==='season'&&!st.load){st.message='先点配料碟或按钮取一份，再来撒料';updateProgress();return;}
 e.preventDefault();
 $('viewport').classList.add('handling');
 releaseCue();
 drag={id:e.pointerId,element:e.currentTarget};
 // A second finger can arrive after the first stroke already changed the
 // dish. Snapshot only the state that the current stroke can change.
 if(['spread','season','chop','drizzle','glaze','flatten','stir','fill','serve','heat','roll','fold','wrap','pour','corners','split','flip','toss','skewer','squeeze','pound','ice','egg'].includes(st.kind)){
  const saved={...st};
  if(st.brush)saved.brush=st.brush.map(cell=>({...cell}));
  // Full snapshot for steps whose begin() mutates stage counters (fill
  // portions, serve delivery, heat) so a late second finger rolls back. Keep
  // the deep-copied brush grid authoritative and never nest the previous
  // snapshot: aliasing the live grid would strand every cell the cancelled
  // stroke painted.
  const full={...st};
  full.brush=saved.brush;
  delete full._full;
  saved._full=full;
  const {drops,traces,cuts,oilTrail,actions,mixed}=s.food;
  drag.checkpoint={stage:saved,amounts:{...s.amounts},actions:{...actions},mixed,
   drops:drops.length,traces:traces.length,cuts:cuts.length,oil:oilTrail.length};
 }
 if(!e.captured&&e.currentTarget.setPointerCapture)e.currentTarget.setPointerCapture(e.pointerId);
 // The actual 3D pickup has already succeeded. The core receives the same
 // anchor for a rim or a centre grab, even from an oblique camera.
 if(st.kind==='serve')drag.grip={x:p.x,z:p.z-.65};
 K.begin(s,st,st.kind==='fill'?{x:39,y:145}:st.kind==='serve'?{x:180,y:145}:logical(p));
 tool.visible=st.kind!=='serve'&&!actionTargets[st.kind];tool.position.copy(p);tool.position.y=p.y+.08;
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
  // Shanghai dough: feed the stroke into the directional dent and spin the
  // rolling pin. The dent relaxes after release (see frame loop).
  if(city.id==='shanghai'){
   const dx=p.x-prior.x,dz=p.z-prior.z,len=Math.hypot(dx,dz);
   if(len>.004){
    st.roll={x:dx/len,z:dz/len,power:Math.min(1,len/.5+.35)};
    if(kitchenVisual&&kitchenVisual.rollPin)kitchenVisual.rollPin(dx,dz);
    if(changed&&quality===1&&motionEnabled)puffFlour(p.x,p.y,p.z);
   }
  }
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
function overTray(p){
 return pickName()==='serve'||target(p)==='serve'||
  target({x:p.x-drag.grip.x,z:p.z-drag.grip.z})==='serve';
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
  const onTray=overTray(location);
  releaseCue(e,onTray,f('gesture.release'));
  if(onTray)bowl.position.set(servePos.x,.16,servePos.z);
  else bowl.position.set(location.x-drag.grip.x,.12,location.z-drag.grip.z);
  renderer.shadowMap.needsUpdate=true;
 }else{
  tool.position.set(location.x,.93,location.z);
  const mark=logical(location);
  K.move(s,st,mark);
  if(actionTargets[st.kind] && !['pound','ice','egg'].includes(st.kind)){
   const valid=releaseTarget(s.food,st,mark)>0||K.ready(st);
   releaseCue(e,valid,f('gesture.release'));
  }else if(st.kind==='fill'){
   releaseCue(e,st.portions<3&&K.inFood(mark.x,mark.y),f('gesture.release'));
  }
  syncFood();
 }
 updateProgress();dirty=true;wake();
}
function cancelStroke(){
 releaseCue();
 const checkpoint=drag&&drag.checkpoint;
 if(checkpoint){
  st=checkpoint.stage;
  if(st._full)Object.assign(st,st._full);
  s.amounts=checkpoint.amounts;
  s.food.mixed=checkpoint.mixed;
  s.food.actions=checkpoint.actions;
  s.food.drops.length=checkpoint.drops;
  s.food.traces.length=checkpoint.traces;
  s.food.cuts.length=checkpoint.cuts;
  s.food.oilTrail.length=checkpoint.oil;
 }
 st.gesture=null;
}
function endDrag(e,cancelled=false){if(!drag||drag.id!==e.pointerId)return;releaseCue();const p=point(e);if(!cancelled&&p){if(st.kind==='chop'||st.kind==='spread'){prepMove(e,p);st.gesture=null;}else{const end=st.kind==='serve'?(overTray(p)?{x:312,y:240}:{x:180,y:145}):logical(p);K.end(s,st,end);st.retry=true;}}else cancelStroke();
 $('viewport').classList.remove('handling');
 if(drag.element.hasPointerCapture&&drag.element.hasPointerCapture(e.pointerId))drag.element.releasePointerCapture(e.pointerId);drag=null;tool.visible=false;
 if(city.id==='shanghai'&&st.kind==='spread'&&st.roll&&st.roll.power>0)rollRelax=650;
 if(city.id==='shanghai'&&st.kind==='spread'&&K.ready(st))rollPulse=900;
 bowl.position.copy(st.delivered?servePos:bowlPos);syncFood();updateProgress();if(st.delivered)finish(false);wake();
}
function next(){
 if(!K.ready(st)||st.kind==='serve'||paused||resultOpen||drag)return;
 // A second tap on the previous step must not silently skip the order.
 if(st.kind==='season'&&!st.confirmSkip&&!city.addons.some(n=>s.amounts[n])){
  st.confirmSkip=true;updateProgress();return;
 }
 s.marks.push(K.stageScore(st));s.step++;st=K.stepState(city.steps[s.step].kind);syncFood();ui();wake();
}
function resetKitchenScroll(){
 kitchenPage.scrollTop=0;instructions.scrollTop=0;
 $('kitchen-screen').scrollTop=0;
}
let lastWindowWidth=innerWidth;
function refitKitchen(){
 if(lastWindowWidth!==innerWidth){resetKitchenScroll();lastWindowWidth=innerWidth;}
 resize();
}
let modalReturn=null,mapController=null,mapLoading=null,modalRefresh=null;
function loadMapReplay(){if(window.CanteenMapReplay)return Promise.resolve(window.CanteenMapReplay);if(mapLoading)return mapLoading;mapLoading=new Promise((resolve,reject)=>{const script=document.createElement('script');const timer=setTimeout(()=>{script.remove();mapLoading=null;reject(Error('地图加载超时'));},12000);script.src='./map-replay.js';script.onload=()=>{clearTimeout(timer);resolve(window.CanteenMapReplay);};script.onerror=()=>{clearTimeout(timer);script.remove();mapLoading=null;reject(Error('地图脚本未能加载'));};document.head.appendChild(script);});return mapLoading;}
function stopMap(){if(mapController){mapController.destroy();mapController=null;}const v=$('city-map-video');if(v){v.pause();v.removeAttribute('src');v.load();}$('modal').querySelector('.modal-card').classList.remove('map-mode');}
function modal(title,body,buttons,kicker='巷口回音'){
 stopMap();if($('modal').hidden)modalReturn=document.activeElement;modalRefresh=()=>modal(title,body,buttons,kicker);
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
 const panel=$('modal').querySelector('.modal-card');
 panel.classList.toggle('has-order',!!panel.querySelector('.result-score'));
 $('modal').hidden=false;
 if(navScreen!=='modal')navPush('modal');
 syncMusic();$('modal-actions').firstElementChild.focus();panel.scrollTop=0;
}
function closeModal(after){var wasOpen=!$('modal').hidden;modalRefresh=null;stopMap();$('modal').hidden=true;syncMusic();if(modalReturn&&modalReturn.isConnected)modalReturn.focus();last=0;orderTick=performance.now();wake();if(wasOpen&&navScreen==='modal'){if(after)afterPop=after;try{history.back();}catch(e){if(after)after();}}else if(after){after();}}
function mapButtons(returnTo){return mapRewards.has(city.id)&&mapFilms[city.id]?[[f('map.view',{city:tr(city.name)}),()=>showMap(city.id,returnTo),false,'map']]:[];}
function rewardNote(){return '<p class="reward-note">'+controlIcon('map')+(mapRewards.has(city.id)?(mapFilms[city.id]?f('map.collected',{city:tr(city.name)}):tr('✦ 城市地图动画即将加入')):tr('解锁本城城市地图动画：任意一单 ≥ 80 分，且配料全对。'))+'</p>';}
function showMap(id,returnTo=showHome){
 if(!mapRewards.has(id)||!mapFilms[id])return;if(kitchenSound.isEnabled())prepareMusic().catch(()=>{});
 modal(tr(mapFilms[id].name),'<div id="city-map-live"><p role="status">'+f('map.loading',{city:tr(mapFilms[id].name)})+'</p></div><p class="map-save-status"></p>',[['返回小食堂',returnTo,false,'back']],'已解锁 · 城市地图动画');$('modal').querySelector('.modal-card').classList.add('map-mode');
 const host=$('city-map-live');
 const refreshText=()=>{if(!host.isConnected)return;
  $('modal-title').textContent=tr(mapFilms[id].name);
  $('modal-body').querySelector('.map-save-status').classList.toggle('warn',mapRewards.status(id)!=='saved');
  $('modal-kicker').textContent=tr('已解锁 · 城市地图动画');$('modal-actions').querySelector('span').textContent=tr('返回小食堂');$('modal-body').querySelector('.map-save-status').textContent=tr(mapRewards.status(id)==='saved'?'解锁进度已保存，可从首页重看。':'本次已解锁；存档暂不可用，关闭后可能需要重新解锁。');};
 modalRefresh=refreshText;loadMapReplay().then(api=>{if(host.isConnected)mapController=api.mount(host,id,kitchenSound.isEnabled(),createScoreTrack);}).catch(()=>{if(host.isConnected)host.textContent=tr('地图未能加载，请返回后重试。');});mapRewards.whenSettled().then(refreshText);
}
let servedDish=null;
// One extra view of the actual plated order. Use the existing render target
// synchronously, then let the normal camera draw the kitchen behind the bill.
// Only a small 2D thumbnail lives until the next order. Nothing is persisted.
function platePortrait(){
 if(!renderer||lost||!st.delivered)return null;
 const {domElement:canvas}=renderer;
 const width=Math.min(canvas.width,Math.floor(canvas.height*4/3));
 const height=Math.floor(width*3/4);
 if(width<120)return null;
 const picture=document.createElement('canvas');
 picture.width=Math.min(width,480);picture.height=Math.floor(picture.width*3/4);
 const context=picture.getContext('2d');
 if(!context)return null;
 const snapshot=new T.PerspectiveCamera(30,canvas.width/canvas.height,.1,80);
 const span=['guangzhou','shanghai','changsha','dali'].includes(city.id)?3.66:
  ['chengdu','liuzhou','shantou','haikou','kashgar','wuhan','beijing'].includes(city.id)?3.26:3.45;
 const d=span*(canvas.height/width)/(2*Math.tan(snapshot.fov*Math.PI/360));
 const target=servePos.clone();
 target.y+=city.art==='noodle'||['liuzhou','shantou','haikou'].includes(city.id)?.55:.265;
 snapshot.position.setFromSpherical(new T.Spherical(d,.694,-.315)).add(target);
 snapshot.lookAt(target);
 const before=dishShade.position.clone(),opacity=dishShade.material.opacity;
 try {
  dishShade.position.set(servePos.x+.02,servePos.y+.004,servePos.z+.018);
  dishShade.material.opacity=.85;
  renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,snapshot);
  context.drawImage(canvas,Math.floor((canvas.width-width)/2),Math.floor((canvas.height-height)/2),
   width,height,0,0,picture.width,picture.height);
  return picture.toDataURL('image/jpeg',.95);
 }catch(e){
  // The original postcard still works on a WebView that blocks canvas reads.
  return null;
 }finally{
  dishShade.position.copy(before);dishShade.material.opacity=opacity;
  dirty=true;
 }
}
function finish(timeout){if(resultOpen)return;if(drag){cancelStroke();$('viewport').classList.remove('handling');drag=null;tool.visible=false;}s.marks.push(K.stageScore(st));const r=K.evaluate(s);r.mismatchDetails=city.addons.map(ingredient=>({ingredient,wanted:s.order.wants[ingredient]||0,actual:s.amounts[ingredient]||0})).filter(item=>item.wanted!==item.actual);if(timeout)Object.assign(r,{timeout:true,score:0,payment:0,earned:-r.cost});s.history.push(r);resultOpen=true;flame.visible=false;
 mapRewards.recordOrder(city.id,s.index,r);
 servedDish=timeout?null:platePortrait();
 renderResult(r);dirty=true;
}
function postcard(cityId){
 // Reuse the menu's local illustration and crop, without another image file.
 const original=document.querySelector('.lobby-card.city-'+cityId+' .city-art i');
 const crop=getComputedStyle(original);
 const card=document.createElement('span');
 card.className='postcard';card.setAttribute('aria-hidden','true');
 card.style.backgroundImage=crop.backgroundImage;
 card.style.backgroundPosition=crop.backgroundPosition;
 card.style.backgroundSize=crop.backgroundSize;
 return card;
}
function renderResult(r){
 const mood=r.timeout?'late':r.mismatches.length?'wrong':r.score>=85?'great':'okay';
 const feedback=I.locale==='en'&&!specialtyKitchens[city.id]?f('feedback.'+mood,{city:tr(city.name)}):K.feedback(city,r,s.index);
 const mismatch=I.locale==='zh-CN'?r.mismatches.join('，'):(r.mismatchDetails||[]).map(item=>f('result.mismatch',{ingredient:tr(item.ingredient),wanted:item.wanted,actual:item.actual,change:item.actual<item.wanted?'少放':'多放'})).join(I.locale==='en'?'; ':'，');
 const details='<div class="order-portrait"><div class="order-caption">'+
  '<div class="result-score" aria-label="'+tr('本单得分 / 100')+'">'+r.score+'<small> / 100</small></div>'+
  '<h3>'+tr(city.dish)+'</h3><p>'+tr(city.name)+' · '+$('order-number').textContent+'</p></div></div>'+
  '<div class="receipt-lines"><p class="'+(r.mismatches.length?'mismatch':'matches')+'">'+
  (r.mismatches.length?mismatch:tr('配料放得刚刚好。'))+'</p>'+
  '<p>'+f('result.details',r)+'</p><p>'+f('result.coins',r)+'</p></div>'+rewardNote();
 const another=()=>{
  servedDish=null;K.advance(s);resultOpen=false;
  if(s.completed){homeOpen=true;showClosed();}
  else{st=K.stepState(city.steps[0].kind);bowl.position.copy(bowlPos);syncFood();ui();closeModal();}
 };
 modal(feedback,details,[[s.index===3?'看看今日成绩':'接待下一位街坊',another,true],...mapButtons(()=>renderResult(r)),['返回首页',showHome]]);
 const card=postcard(city.id);
 if(servedDish&&!r.timeout){
  card.style.backgroundImage='url("'+servedDish+'")';
  card.style.backgroundSize='cover';card.style.backgroundPosition='center';
  card.dataset.plated='true';
 }
 if(r.score===100)card.dataset.stamp=I.locale==='en'?'A+':'满分';
 $('modal-body').querySelector('.order-portrait').appendChild(card);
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
function showClosed(){
 // Only show individual scores for orders played in this session. Older
 // saves carry the balance but contain no individual score history.
 const slips=s.history.length===4?'<ol class="round-scores">'+s.history.map((r,i)=>
  '<li><small>0'+(i+1)+'</small><strong>'+r.score+'</strong></li>').join('')+'</ol>':'';
 modal('今日收摊，辛苦啦。',slips+'<p>'+f('result.close',{coins:s.history.reduce((a,r)=>a+r.earned,s.carriedEarnings)})+'</p>',[[f('result.again',{city:tr(city.name)}),reset,true],...mapButtons(showClosed),['返回首页',showHome]],city.name);modalRefresh=showClosed;
}
function startCityOrder(){
 servedDish=null;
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
 for(const image of paintings)image.onload=image.onerror=null;
 paintings.clear();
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
 pickables.length=0;staticMeshes.length=0;mats.clear();kitchenVisual=null;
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
let collectionReturn=null,collectionScroll=0,collectionBodyStyle='',albumOffset=0;
function openCollection(refresh=false){
 const host=$('collection-list');
 const offset=refresh?host.scrollTop:albumOffset;
 host.textContent='';let count=0;
 const collected=playable.filter(c=>mapRewards.has(c.id));
 for(const c of collected.concat(playable.filter(c=>!mapRewards.has(c.id)))){
  const row=document.createElement('div');row.className='collection-item';
  const copy=document.createElement('div');const title=document.createElement('strong');title.textContent=tr(c.name);copy.appendChild(title);
  const note=document.createElement('small');const unlocked=mapRewards.has(c.id);if(unlocked)count++;
  row.classList.add(unlocked?'is-unlocked':'is-locked');row.dataset.city=c.id;row.dataset.mapState=unlocked?'unlocked':'locked';
  row.appendChild(postcard(c.id));
  note.textContent=tr(c.dish);copy.appendChild(note);row.appendChild(copy);
  if(unlocked){
   const button=document.createElement('button');button.type='button';
   button.innerHTML=controlIcon('play')+'<span>'+tr('查看地图')+'</span>';
   button.setAttribute('aria-label',f('map.viewLabel',{city:tr(c.name)}));
   button.addEventListener('click',()=>{
    albumOffset=host.scrollTop;
    closeCollection(()=>showMap(c.id,()=>closeModal(()=>openCollection())));
   });
   row.appendChild(button);
  }else{
   const state=document.createElement('span');state.className='collection-locked';
   state.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>'+tr('待解锁');
   row.appendChild(state);
  }
  host.appendChild(row);
 }
 $('collection-summary').textContent=count?f('map.summary',{count,total:playable.length}):tr('还没有收藏地图。先选一道喜欢的菜，完成订单后解锁。');
 if(count<playable.length)$('collection-summary').textContent+=' '+tr('任意一单 ≥ 80 分，且配料全对');
 const rail=$('collection-sheet').querySelector('.collection-tally');
 rail.innerHTML=playable.map((_,i)=>i<count?'<i class="collected"></i>':'<i></i>').join('');
 if(refresh){host.scrollTop=offset;return;}
 openCollectionDirect();
 host.scrollTop=offset;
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
$('collection-open').addEventListener('click',()=>{albumOffset=0;openCollection();});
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
 if(drag){cancelStroke();$('viewport').classList.remove('handling');drag=null;tool.visible=false;bowl.position.copy(bowlPos);}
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
function togglePause(){if(homeOpen||resultOpen||lost)return;paused=true;if(drag){cancelStroke();$('viewport').classList.remove('handling');drag=null;tool.visible=false;bowl.position.copy(bowlPos);}modal('灶火歇一会儿。','<p>制作进度和计时都已暂停。</p>',[['继续制作',()=>{paused=false;closeModal();},true],['返回首页',showHome]],'休息一下');dirty=true;}
function updateClock(){
 const seconds=Math.max(0,Math.ceil((s.order.limit-s.elapsed)/1000));
 const label=s.order.limit?f('clock.remaining',{seconds}):tr('练习单 · 不限时');
 if($('clock').textContent!==label)$('clock').textContent=label;
 $('clock').classList.toggle('urgent',!!s.order.limit&&seconds<=20);
}
function wake(){if(!renderer||!readyAt)return;if(!raf&&!document.hidden&&!lost)raf=requestAnimationFrame(frame);}
function frame(now){raf=0;if(document.hidden||lost)return;const dt=last?Math.min(100,now-last):0;last=now;const active=!paused&&!resultOpen&&!homeOpen;
 if(active&&pendingPrepPaint){syncFood();updateProgress();}
 // The flour puff keeps fading even after the step advances.
 if(active)tickFlourPuff(dt);
 // Shanghai spread: the directional dent relaxes after release, and the
 // ready threshold gets a short pulse on the guide ring.
 if(active&&city.id==='shanghai'&&st.kind==='spread'){
  if(rollRelax>0&&st.roll){
   rollRelax-=dt;
   st.roll.power*=Math.pow(.35,dt/420);
   if(st.roll.power<.04||rollRelax<=0){st.roll.power=0;rollRelax=0;}
   syncFood();
  }
  if(rollPulse>0){
   rollPulse-=dt;
   const k=1-Math.max(0,rollPulse)/900;
   if(guide&&guide.visible)guide.scale.setScalar(.13*(1+.55*Math.sin(Math.PI*k)));
   dirty=true;
  }
 }
 if(active){if(st.heating){st.heatElapsed+=dt;st.heatPoint=st.heatElapsed/6000;if(st.heatPoint>=1.1){K.stopHeat(s,st);syncFood();ui();}else updateProgress();}}
 if(now-uiTime>250){updateClock();uiTime=now;}
 const boiling=active&&st.heating,ambient=active&&motionEnabled&&quality===1;flame.visible=boiling;
 ambientDelta=active&&motionEnabled?ambientDelta+dt:0;
 const due=now-lastPaint>=1000/30;
 if(dirty||((ambient||boiling)&&due)){
   const state={camera,boiling,cooked:s.food.cooked,bowlPosition:bowl.position,quality,
     motion:motionEnabled,level:city.art==='noodle'?.882:city.id==='liuzhou'?.607:.69};
   atmosphere.update(ambientDelta,state);
   if(vapour)vapour(ambientDelta,state);
   ambientDelta=0;
   if(simmeringNoodles){
    const heat=st.kind==='heat'?Math.min(1,st.heatPoint):s.food.cooked?1:0;
    const ripple=boiling&&motionEnabled?Math.sin(now*.006)*.035:0;
    simmeringNoodles.scale.set(1+.16*heat,1-.45*heat+ripple,1+.12*heat);
    simmeringNoodles.rotation.y=heat*.42+ripple;
   }
   if(boiling&&kitchenVisual?.warm) kitchenVisual.warm(Math.min(1,st.heatPoint));
   dishShade.visible=st.kind!=='heat';
   dishShade.position.set(bowl.position.x+.032,st.delivered?servePos.y+.004:-.004,bowl.position.z+.032);
   dishShade.material.opacity=st.kind==='serve'&&drag?.id!=null ? .51 : .965;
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
 renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.debug.onShaderError=()=>{shaderFailed=true;fail('图形着色器未能编译，请更新浏览器后重新打开。');};
 $('viewport').appendChild(canvas);if(window.CanteenStartup)window.CanteenStartup.phase(f('load.build',{city:tr(city.name)}));await new Promise(r=>setTimeout(r,0));buildScene();resize();
 if(window.CanteenStartup)window.CanteenStartup.phase('正在准备灯光与材质…');
 if(!renderer.capabilities.isWebGL2){qualitySet(0);motionEnabled=false;}
 atmosphere.update(0,{camera,boiling:false,cooked:false,bowlPosition:bowl.position,quality});await renderer.compileAsync(scene,camera);renderer.render(scene,camera);renderer.shadowMap.autoUpdate=false;if(shaderFailed)return;
 bindViewGesture(canvas,{enabled:()=>!paused&&!homeOpen&&!resultOpen&&!lost,
  start:beginDrag,move:moveDrag,end:endDrag,
  cancel:()=>{
   if(!drag)return;
   $('viewport').classList.remove('handling');
   cancelStroke();drag=null;tool.visible=false;
   if(st.kind==='serve')bowl.position.copy(bowlPos);
   syncFood();updateProgress();dirty=true;
  },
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
 window.addEventListener('resize',refitKitchen);
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{
  if($('viewport').clientWidth!==lastSurfaceWidth||$('viewport').clientHeight!==lastSurfaceHeight)resize();
 }).observe($('viewport'));
 document.addEventListener('visibilitychange',()=>{last=0;syncMusic();if(document.hidden){const video=$('city-map-video');if(video)video.pause();clearInterval(orderTimer);cancelAnimationFrame(raf);raf=0;if(drag){cancelStroke();$('viewport').classList.remove('handling');drag=null;tool.visible=false;bowl.position.copy(bowlPos);dirty=true;}}else{startOrderClock();wake();}});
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
 if(hasSession&&renderer&&!lost){if(!homeOpen){ui();dirty=true;wake();}}
 $('quality').querySelector('.tool-value').textContent=tr(quality?'标准':'流畅');$('motion').querySelector('.tool-value').textContent=tr(motionEnabled?'开':'关');
 if(lost)$('loading').innerHTML=tr('暂时无法打开 3D 灶台')+'<small>'+tr(failureMessage)+'</small>';
 refreshLobby();if(!$('collection-sheet').hidden)openCollection(true);if(!$('modal').hidden&&modalRefresh)modalRefresh();
}
I.onChange(refreshLocale);refreshLocale();
}
