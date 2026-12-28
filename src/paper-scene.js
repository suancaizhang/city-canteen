import * as T from 'three';
import {mapCities,mapBounds,mapExportBounds,mercator} from './map-cities.js';
import {paintTravelMap,paintTravelAtlas} from './travel-map.js';
export function createPaperScene(container, onError=()=>{},cityId='xian') {
const I=window.CanteenI18n;let disposed=false,low=false;const labelPaints=[];
const title=container.querySelector('.paper-title'),station=container.querySelector('.paper-station');
const W=24,H=16,PI=Math.PI;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const lerp=(a,b,t)=>a+(b-a)*t;
const config=mapCities[cityId]||mapCities.xian;
const stops=config.stops.map((s,i)=>({...s,w:s.w*(cityId==='xian'?1:1.6),h:s.h*(cityId==='xian'?1:1.6),t:[7,13,19,25,33,40][i]}));
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setSize(360,640,false);renderer.setPixelRatio(1);low=!renderer.capabilities.isWebGL2;renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;container.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#302317');const camera=new T.PerspectiveCamera(38,1080/1920,.15,150);const hemi=new T.HemisphereLight('#fff4df','#645039',2);scene.add(hemi);const sun=new T.DirectionalLight('#ffdeb3',3);sun.position.set(-12,25,15);sun.castShadow=true;sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-19,right:19,top:15,bottom:-15,near:1,far:70});sun.shadow.bias=-.0007;sun.shadow.normalBias=.025;scene.add(sun);
const root=new T.Group();scene.add(root);const panels=[],cards=[],windows=[],floorLabels=[];
const paper=new T.MeshStandardMaterial({color:'#efe4ce',roughness:.93,side:T.DoubleSide});
function cube(w,h,d,material,x,y,z,parent=scene){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
function label(source,w,h){const c=document.createElement('canvas');c.width=1024;c.height=160;const cx=c.getContext('2d'),tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const paint=()=>{I.paintLabel(cx,source,1024,160,45,'#f4e9cd','#59412e');tx.needsUpdate=true;};paint();labelPaints.push(paint);return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tx,roughness:1,side:T.DoubleSide}));}
function woodTexture(){const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d');x.fillStyle='#765339';x.fillRect(0,0,1024,1024);for(let i=0;i<480;i++){x.strokeStyle=i%2?'rgba(99,69,45,0.1412)':'rgba(174,130,83,0.1569)';x.lineWidth=1+(i%5)*.6;x.beginPath();for(let j=0;j<=80;j++){const a=j/80*1024,b=i/480*1024+Math.sin(j*.06+i)*12+Math.sin(j*.15+i*.8)*3;x.lineTo(a,b);}x.stroke();}const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;return tx;}
cube(90,.5,75,new T.MeshStandardMaterial({map:woodTexture(),roughness:.8}),0,-.32,0);
const fireworks=new T.BufferGeometry(),particleCount=960,particlePositions=new Float32Array(particleCount*3),particleColors=new Float32Array(particleCount*3);fireworks.setAttribute('position',new T.BufferAttribute(particlePositions,3));fireworks.setAttribute('color',new T.BufferAttribute(particleColors,3));const sparks=new T.Points(fireworks,new T.PointsMaterial({vertexColors:true,size:.12,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));scene.add(sparks);
const loadImage=src=>new Promise((resolve,reject)=>{const i=new Image();const timer=setTimeout(()=>reject(Error('地图素材读取超时')),12000);i.onload=()=>{clearTimeout(timer);resolve(i);};i.onerror=()=>{clearTimeout(timer);reject(Error('地图素材未能加载'));};i.src=typeof __BROWSER_PREVIEW__!=='undefined'&&__BROWSER_PREVIEW__&&window.CanteenMapAssets?(window.CanteenMapAssets[src]||src):src;});
async function setup(){
 const geo=mapBounds(config);
 const map=document.createElement('canvas');map.width=1024;map.height=1024;const ctx=map.getContext('2d');
 if(config.illustrated){
  paintTravelMap(ctx,cityId);
 }else{
  const baseMap=await loadImage('./assets/'+(config.map||cityId+'-map.jpg'));
  if(disposed)return;
  const bounds=mapExportBounds(config),bw=bounds[2]-bounds[0],bh=bounds[3]-bounds[1];
  ctx.drawImage(baseMap,(geo[0]-bounds[0])/bw*baseMap.width,(bounds[3]-geo[3])/bh*baseMap.height,(geo[2]-geo[0])/bw*baseMap.width,(geo[3]-geo[1])/bh*baseMap.height,0,0,map.width,map.height);
  ctx.fillStyle='rgba(237,216,172,.22)';ctx.fillRect(0,0,map.width,map.height);
 }
 for(let i=0;i<6500;i++){ctx.fillStyle=i%2?'rgba(70,47,20,.035)':'rgba(255,255,255,.1)';ctx.fillRect((i*97)%map.width,(i*193)%map.height,1,1);}
 function position(lon,lat){const [x,y]=mercator(lon,lat);return [(x-geo[0])/(geo[2]-geo[0])*W-W/2,(geo[3]-y)/(geo[3]-geo[1])*H-H/2];}
 stops.forEach(s=>{[s.x,s.z]=position(s.lon,s.lat);});
 if(cityId!=='xian')stops.forEach(s=>{const distance=Math.min(...stops.filter(o=>o!==s).map(o=>Math.hypot(o.x-s.x,o.z-s.z)));const scale=Math.min(1,Math.max(.4,distance*.8/s.w));s.w*=scale;s.h*=scale;});
 ctx.strokeStyle='#b2603b';ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.beginPath();stops.forEach((s,i)=>{const x=(s.x/W+.5)*map.width,y=(s.z/H+.5)*map.height;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();ctx.setLineDash([]);
 const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 let parent=root;
 for(let i=0;i<4;i++){const hinge=new T.Group();hinge.position.set(i?6:0,0,0);parent.add(hinge);panels.push(hinge);parent=hinge;cube(6,.018,H,paper,3,-.01,0,hinge);const g=new T.PlaneGeometry(6,H);const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)+i)/4,uv.getY(k));const m=new T.Mesh(g,new T.MeshStandardMaterial({map:texture,roughness:.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-PI/2;m.position.set(3,.012,0);m.castShadow=false;m.receiveShadow=true;hinge.add(m);}
 // Both sources use the same six 512px cells for contour tracing. Only the
 // smaller texture survives setup, shared by all six pop-ups.
 const sample=document.createElement('canvas');
 sample.width=1536;sample.height=1024;
 const art=sample.getContext('2d');
 if(config.illustrated){
  paintTravelAtlas(art,cityId);
 }else{
  const img=await loadImage('./assets/'+(config.atlas||cityId+'-atlas.webp'));
  if(disposed)return;
  art.drawImage(img,0,0,sample.width,sample.height);
 }
 const small=document.createElement('canvas');
 small.width=1024;small.height=683;
 small.getContext('2d').drawImage(sample,0,0,small.width,small.height);
 const atlas=new T.CanvasTexture(small);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const pixels=art.getImageData(0,0,sample.width,sample.height).data;
 stops.forEach((s,i)=>{
   const panel=Math.min(3,Math.floor((s.x+W/2)/6));const anchor=new T.Group();anchor.position.set(s.x+W/2-panel*6,.035,s.z);panels[panel].add(anchor);
   const fold=new T.Group();anchor.add(fold);cards.push(fold);
   const cellX=(s.asset%3)*512,cellY=Math.floor(s.asset/3)*512;
   const top=[],bottom=[];for(let x=2;x<510;x+=4){let lo=512,hi=-1;for(let y=0;y<512;y++){if(pixels[((cellY+y)*sample.width+cellX+x)*4+3]>140){lo=Math.min(lo,y);hi=y;}}if(hi>=0){top.push([(x/512-.5)*s.w,(1-lo/512)*s.h]);bottom.push([(x/512-.5)*s.w,(1-hi/512)*s.h]);}}
   const shape=new T.Shape();const outline=bottom.concat(top.reverse());outline.forEach((p,j)=>j?shape.lineTo(...p):shape.moveTo(...p));shape.closePath();const geometry=new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:false,curveSegments:1});const pos=geometry.attributes.position,uv=geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,((pos.getX(k)/s.w+.5)+s.asset%3)/3,(pos.getY(k)/s.h+(1-Math.floor(s.asset/3)))/2);
   const face=new T.MeshStandardMaterial({map:atlas,roughness:.92,alphaTest:.45,side:T.DoubleSide});const card=new T.Mesh(geometry,[face,paper]);card.castShadow=card.receiveShadow=true;fold.add(card);
   cube(s.w*.55,.008,.13,paper,0,.004,.035,anchor);
   for(const side of [-1,1]){const tab=new T.BufferGeometry();tab.setAttribute('position',new T.Float32BufferAttribute([side*s.w*.23,0,-.1,side*s.w*.23,.10,-.006,side*s.w*.23,0,.015],3));tab.computeVertexNormals();const f=new T.Mesh(tab,paper);f.castShadow=true;fold.add(f);}
   const name=label(()=>I.locale==='en'?s.en:s.cn+' / '+s.en,s.w*1.4,.1);name.rotation.x=-PI/2;name.position.set(0,.012,.22);anchor.add(name);floorLabels.push(name);
   const glow=new T.PointLight('#ffb64c',0,2.5,2);glow.position.set(0,s.h*.25,.24);fold.add(glow);windows.push(glow);
 });
 if(!disposed)renderer.compile(scene,camera);
}
const target=new T.Vector3(),eye=new T.Vector3(),currentTarget=new T.Vector3(),currentEye=new T.Vector3(),previousTarget=new T.Vector3(),previousEye=new T.Vector3(),introEye=new T.Vector3(0,42,56),endEye=new T.Vector3(0,46,56),origin=new T.Vector3();let captionIndex=-2;
function pose(s,t,target,eye){const scale=Math.max(s.w,s.h),angle=.12+Math.sin(Math.max(0,t-s.t)*.3)*.24;target.set(s.x,s.h*.43,s.z);eye.set(s.x+Math.sin(angle)*scale*2.4,s.h*.5+scale*1.35,s.z+Math.cos(angle)*scale*2.7);}
const sparkColors=[new T.Color('#e7aaa0'),new T.Color('#f7c76d')];
let labelLocale=I.locale;
function frame(t){
 if(disposed)return;
 // Replay also draws on locale changes while paused. Refresh before that draw.
 if(labelLocale!==I.locale){
  labelLocale=I.locale;
  labelPaints.forEach(paint=>paint());
  captionIndex=-1;
 }
 for(const label of floorLabels)label.visible=!low;
 const opened=smooth((t-.5)/5.8);root.position.x=lerp(-3,-12,opened);panels.forEach((p,i)=>{p.rotation.z=i?(i%2?1:-1)*PI*.997*(1-smooth((t-.4-i*.35)/4.5)):0;});
 cards.forEach((c,i)=>{c.rotation.x=-PI/2*(1-smooth((t-stops[i].t)/2.4));c.visible=t>=stops[i].t;});
 target.set(0,0,0);eye.copy(introEye);let index=-1;
 if(t>=6){index=0;for(let i=1;i<stops.length;i++)if(t>=stops[i].t-2.2)index=i;const s=stops[index];
  pose(s,t,currentTarget,currentEye);pose(stops[Math.max(0,index-1)],t,previousTarget,previousEye);const arrival=index?smooth((t-s.t+2.2)/3.4):1;
  target.lerpVectors(previousTarget,currentTarget,arrival);eye.lerpVectors(previousEye,currentEye,arrival);
  if(t<8){const intro=smooth((t-6)/2);eye.lerpVectors(introEye,eye,intro);target.multiplyScalar(intro);}
 }
 const end=smooth((t-46)/8);if(end){eye.lerp(endEye,end);target.lerp(origin,end);}
 camera.position.copy(eye);camera.lookAt(target);
 const night=smooth((t-45)/7);hemi.intensity=lerp(2,.9,night);sun.intensity=lerp(3,.65,night);sun.color.setRGB(lerp(1,.36,night),lerp(.85,.45,night),lerp(.65,.8,night));renderer.toneMappingExposure=lerp(1.05,.95,night);windows.forEach(l=>l.intensity=night*.55);
 sparks.material.opacity=night*.85;sparks.visible=!low&&t>48;
 for(let i=0;i<particleCount;i++){const burst=Math.floor(i/240),ray=Math.floor((i%240)/4),trail=i%4,a=ray*2.399,age=((t-48-burst*.7)%3+3)%3,tail=Math.max(0,age-trail*.045),r=tail*2.4,centerX=-6+burst*4,centerZ=-2+Math.sin(burst)*3;particlePositions[i*3]=centerX+Math.cos(a)*r*Math.sin(ray*.7);particlePositions[i*3+1]=5+Math.sin(a)*r-tail*tail*.35;particlePositions[i*3+2]=centerZ+Math.cos(ray*.7)*r;const c=sparkColors[burst%2],brightness=(1-age/3)*(1-trail*.15)*1.6;particleColors[i*3]=c.r*brightness;particleColors[i*3+1]=c.g*brightness;particleColors[i*3+2]=c.b*brightness;}
 fireworks.attributes.position.needsUpdate=true;fireworks.attributes.color.needsUpdate=true;
 title.style.opacity=t<7?1-smooth((t-4)/2):smooth((t-51)/2);
 if(index>=0&&t<46){if(index!==captionIndex){station.innerHTML=I.locale==='en'?stops[index].en:stops[index].cn+'<small lang="en">'+stops[index].en+'</small>';captionIndex=index;}station.style.opacity=String(Math.min(smooth((t-stops[index].t+.5)/1),1-smooth((t-45)/1)));}else station.style.opacity='0';
 renderer.render(scene,camera);
}

function resize(w,h){const dpr=low?1:Math.min(window.devicePixelRatio||1,1.5);renderer.setSize(Math.max(1,Math.min(540,Math.round(w*dpr))),Math.max(1,Math.min(960,Math.round(h*dpr))),false);}
function downgrade(){low=true;renderer.shadowMap.enabled=false;sparks.visible=false;renderer.setSize(300,534,false);}
function release(){
 const gs=new Set(),ms=new Set(),ts=new Set();
 scene.traverse(o=>{
  if(o.geometry)gs.add(o.geometry);
  if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ms.add(m));
  if(o.shadow&&o.shadow.map)o.shadow.map.dispose();
 });
 ms.forEach(m=>Object.values(m).forEach(v=>{if(v&&v.isTexture)ts.add(v);}));
 ts.forEach(t=>t.dispose());
 gs.forEach(g=>g.dispose());
 ms.forEach(m=>m.dispose());
 renderer.dispose();
 if(!renderer.getContext().isContextLost())renderer.forceContextLoss();
 renderer.domElement.remove();
}
let released=false;function dispose(){if(disposed)return;disposed=true;const finish=()=>{if(!released){released=true;release();}};ready.then(finish,finish);}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!disposed)onError(I.text('地图画面已中断，请返回后重试。'));});renderer.debug.onShaderError=()=>onError(I.text('当前设备无法绘制地图，可返回小食堂。'));
const ready=setup();
return {ready,frame,resize,downgrade,dispose,inspect:()=>({city:cityId,cards:cards.length,raised:cards.filter(c=>c.visible&&Math.abs(c.rotation.x)<.01).length,sheetCorners:[[-12,-8],[-12,8],[12,-8],[12,8]].map(([x,z])=>{const v=new T.Vector3(x,0,z).project(camera);return{x:v.x,y:v.y};}),low,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,memory:{...renderer.info.memory},buffer:{width:renderer.domElement.width,height:renderer.domElement.height}})};
}
