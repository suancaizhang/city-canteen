import * as T from 'three';
const W=24,H=16,PI=Math.PI;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const lerp=(a,b,t)=>a+(b-a)*t;
const stops=[
 {cn:'钟楼',en:'Bell Tower',lon:108.9423,lat:34.2610,asset:0,w:.85,h:.85,t:7},
 {cn:'洒金桥 · 回坊风味',en:'Sajinqiao · Flavours of the Old City',lon:108.927893,lat:34.265483,asset:3,w:.85,h:.85,t:13},
 {cn:'永宁门 · 西安城墙',en:'Yongning Gate · City Wall',lon:108.94232,lat:34.2531,asset:1,w:1.05,h:.8,t:19},
 {cn:'大雁塔',en:'Giant Wild Goose Pagoda',lon:108.95943,lat:34.2198,asset:2,w:.75,h:1.2,t:25},
 {cn:'华清宫 · 骊山',en:'Huaqing Palace · Mount Li',lon:109.20722,lat:34.3650,asset:4,w:1.6,h:1.35,t:33},
 {cn:'秦始皇兵马俑',en:'Terracotta Army',lon:109.2785,lat:34.3840,asset:5,w:1.3,h:1.3,t:40}
];
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1080,1920);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#302317');const camera=new T.PerspectiveCamera(38,1080/1920,.15,150);const hemi=new T.HemisphereLight('#fff4df','#645039',2);scene.add(hemi);const sun=new T.DirectionalLight('#ffdeb3',3);sun.position.set(-12,25,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-19,right:19,top:15,bottom:-15,near:1,far:70});sun.shadow.bias=-.0001;sun.shadow.normalBias=.008;scene.add(sun);
const root=new T.Group();scene.add(root);const panels=[],cards=[],windows=[];
const paper=new T.MeshStandardMaterial({color:'#efe4ce',roughness:.93,side:T.DoubleSide});
function cube(w,h,d,material,x,y,z,parent=scene){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
function label(text,w,h){const c=document.createElement('canvas');c.width=1024;c.height=160;const cx=c.getContext('2d');cx.fillStyle='#f4e9cd';cx.fillRect(0,0,1024,160);cx.fillStyle='#59412e';cx.font='45px "Microsoft YaHei"';cx.textAlign='center';cx.fillText(text,512,98);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tx,roughness:1,side:T.DoubleSide}));return m;}
function woodTexture(){const c=document.createElement('canvas');c.width=2048;c.height=2048;const x=c.getContext('2d');x.fillStyle='#765339';x.fillRect(0,0,2048,2048);for(let i=0;i<480;i++){x.strokeStyle=i%2?'#63452d24':'#ae825328';x.lineWidth=1+(i%5)*.6;x.beginPath();for(let j=0;j<=80;j++){const a=j/80*2048,b=i/480*2048+Math.sin(j*.06+i)*12+Math.sin(j*.15+i*.8)*3;x.lineTo(a,b);}x.stroke();}const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;return tx;}
cube(90,.5,75,new T.MeshStandardMaterial({map:woodTexture(),roughness:.8}),0,-.32,0);
const fireworks=new T.BufferGeometry(),particleCount=960,particlePositions=new Float32Array(particleCount*3),particleColors=new Float32Array(particleCount*3);fireworks.setAttribute('position',new T.BufferAttribute(particlePositions,3));fireworks.setAttribute('color',new T.BufferAttribute(particleColors,3));const sparks=new T.Points(fireworks,new T.PointsMaterial({vertexColors:true,size:.12,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));scene.add(sparks);
const loadImage=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});
let geo;
async function setup(){
 geo=await(await fetch('./assets/map.json')).json();
 const map=document.createElement('canvas');map.width=3072;map.height=2048;const ctx=map.getContext('2d');
 ctx.drawImage(await loadImage('./assets/map-hires.jpg'),0,0,map.width,map.height);
 // Warm paper ink wash; all printed roads, rivers, terrain and blocks remain on this one sheet.
 ctx.fillStyle='rgba(237,216,172,.22)';ctx.fillRect(0,0,map.width,map.height);
 for(let i=0;i<6500;i++){ctx.fillStyle=i%2?'rgba(70,47,20,.035)':'rgba(255,255,255,.1)';ctx.fillRect((i*97)%map.width,(i*193)%map.height,1,1);}
 function position(lon,lat){const n=2**geo.z,x=(lon+180)/360*n,y=(1-Math.asinh(Math.tan(lat*PI/180))/PI)/2*n;return [(x-geo.x)/geo.cols*W-W/2,(y-geo.y)/geo.rows*H-H/2];}
 stops.forEach(s=>{[s.x,s.z]=position(s.lon,s.lat);});
 ctx.strokeStyle='#b2603b';ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.beginPath();stops.forEach((s,i)=>{const x=(s.x/W+.5)*map.width,y=(s.z/H+.5)*map.height;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();ctx.setLineDash([]);
 const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 let parent=root;
 for(let i=0;i<4;i++){const hinge=new T.Group();hinge.position.set(i?6:0,0,0);parent.add(hinge);panels.push(hinge);parent=hinge;cube(6,.018,H,paper,3,-.01,0,hinge);const g=new T.PlaneGeometry(6,H);const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)+i)/4,uv.getY(k));const m=new T.Mesh(g,new T.MeshStandardMaterial({map:texture,roughness:.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-PI/2;m.position.set(3,.012,0);m.castShadow=m.receiveShadow=true;hinge.add(m);}
 const img=await loadImage('./assets/xian-atlas.png');const atlas=new T.CanvasTexture(img);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;const sample=document.createElement('canvas');sample.width=img.width;sample.height=img.height;sample.getContext('2d').drawImage(img,0,0);const pixels=sample.getContext('2d').getImageData(0,0,img.width,img.height).data;
 stops.forEach((s,i)=>{
   const panel=Math.min(3,Math.floor((s.x+W/2)/6));const anchor=new T.Group();anchor.position.set(s.x+W/2-panel*6,.035,s.z);panels[panel].add(anchor);
   const fold=new T.Group();anchor.add(fold);cards.push(fold);
   const cellX=(s.asset%3)*512,cellY=Math.floor(s.asset/3)*512;
   const top=[],bottom=[];for(let x=2;x<510;x+=4){let lo=512,hi=-1;for(let y=0;y<512;y++){if(pixels[((cellY+y)*img.width+cellX+x)*4+3]>140){lo=Math.min(lo,y);hi=y;}}if(hi>=0){top.push([(x/512-.5)*s.w,(1-lo/512)*s.h]);bottom.push([(x/512-.5)*s.w,(1-hi/512)*s.h]);}}
   const shape=new T.Shape();const outline=bottom.concat(top.reverse());outline.forEach((p,j)=>j?shape.lineTo(...p):shape.moveTo(...p));shape.closePath();const geometry=new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:false,curveSegments:1});const pos=geometry.attributes.position,uv=geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,((pos.getX(k)/s.w+.5)+s.asset%3)/3,(pos.getY(k)/s.h+(1-Math.floor(s.asset/3)))/2);
   const face=new T.MeshStandardMaterial({map:atlas,roughness:.92,alphaTest:.45,side:T.DoubleSide});const card=new T.Mesh(geometry,[face,paper]);card.castShadow=card.receiveShadow=true;fold.add(card);
   // Palace and lakeside are separate contour-cut cards in front of the mountain card.
   // Their printed overlap hides the fold supports while revealing parallax and paper edges.
   if(s.asset===4){
     const layers=[{depth:.075,edge:[[0,305],[60,270],[100,225],[170,260],[210,245],[205,226],[260,205],[270,191],[410,169],[435,215],[470,238],[512,245]].sort((a,b)=>a[0]-b[0])},{depth:.15,edge:[[0,355],[40,344],[85,359],[140,355],[190,371],[260,363],[320,368],[370,353],[430,350],[475,366],[512,369]]}];
     for(const layer of layers){const upper=bottom.map(p=>{const px=(p[0]/s.w+.5)*512;let j=0;while(j<layer.edge.length-2&&layer.edge[j+1][0]<px)j++;const a=layer.edge[j],b=layer.edge[j+1],cut=lerp(a[1],b[1],(px-a[0])/(b[0]-a[0]));const original=top.find(q=>q[0]===p[0]);return[p[0],Math.max(p[1],Math.min(original[1],(1-cut/512)*s.h))];});
       const sh=new T.Shape();bottom.concat(upper.reverse()).forEach((p,j)=>j?sh.lineTo(...p):sh.moveTo(...p));sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:false});const p=g.attributes.position,u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,((p.getX(k)/s.w+.5)+s.asset%3)/3,(p.getY(k)/s.h+(1-Math.floor(s.asset/3)))/2);const m=new T.Mesh(g,[face,paper]);m.position.z=layer.depth;m.castShadow=m.receiveShadow=true;fold.add(m);cube(s.w*.45,.008,.08,paper,0,.008,layer.depth,fold);
     }
   }
   cube(s.w*.55,.008,.13,paper,0,.004,.035,anchor);
   for(const side of [-1,1]){const tab=new T.BufferGeometry();tab.setAttribute('position',new T.Float32BufferAttribute([side*s.w*.23,0,-.1,side*s.w*.23,.10,-.006,side*s.w*.23,0,.015],3));tab.computeVertexNormals();const f=new T.Mesh(tab,paper);f.castShadow=true;fold.add(f);}
   const name=label(s.cn+' / '+s.en,s.w*1.4,.1);name.rotation.x=-PI/2;name.position.set(0,.012,.22);anchor.add(name);
   const glow=new T.PointLight('#ffb64c',0,2.5,2);glow.position.set(0,s.h*.25,.24);fold.add(glow);windows.push(glow);
 });
 renderer.compile(scene,camera);
}
function frame(t){
 const opened=smooth((t-.5)/5.8);root.position.x=lerp(-3,-12,opened);panels.forEach((p,i)=>{p.rotation.z=i?(i%2?1:-1)*PI*.997*(1-smooth((t-.4-i*.35)/4.5)):0;});
 cards.forEach((c,i)=>{c.rotation.x=-PI/2*(1-smooth((t-stops[i].t)/2.4));c.visible=t>=6;});
 let target=new T.Vector3(0,0,0),eye=new T.Vector3(0,42,56),index=-1;
 if(t>=6){index=Math.max(0,stops.findLastIndex(s=>t>=s.t-2.2));const s=stops[index];
  const pose=s=>{const scale=Math.max(s.w,s.h),angle=.12+Math.sin(Math.max(0,t-s.t)*.3)*.24;return {target:new T.Vector3(s.x,s.h*.43,s.z),eye:new T.Vector3(s.x+Math.sin(angle)*scale*2.4,s.h*.5+scale*1.35,s.z+Math.cos(angle)*scale*2.7)};};
  const current=pose(s),previous=pose(stops[Math.max(0,index-1)]),arrival=index?smooth((t-s.t+2.2)/3.4):1;
  target.lerpVectors(previous.target,current.target,arrival);eye.lerpVectors(previous.eye,current.eye,arrival);
  if(t<8){const intro=smooth((t-6)/2);eye.lerpVectors(new T.Vector3(0,42,56),eye,intro);target.multiplyScalar(intro);}
 }
 const end=smooth((t-46)/8);if(end){eye.lerp(new T.Vector3(0,66,35),end);target.lerp(new T.Vector3(0,0,0),end);}
 camera.position.copy(eye);camera.lookAt(target);
 const night=smooth((t-45)/7);hemi.intensity=lerp(2,.52,night);sun.intensity=lerp(3,.3,night);sun.color.setRGB(lerp(1,.36,night),lerp(.85,.45,night),lerp(.65,.8,night));renderer.toneMappingExposure=lerp(1.05,.95,night);windows.forEach(l=>l.intensity=night*.9);
 sparks.material.opacity=night*.85;sparks.visible=t>48;
 for(let i=0;i<particleCount;i++){const burst=Math.floor(i/240),ray=Math.floor((i%240)/4),trail=i%4,a=ray*2.399,age=((t-48-burst*.7)%3+3)%3,tail=Math.max(0,age-trail*.045),r=tail*2.4,centerX=-6+burst*4,centerZ=-2+Math.sin(burst)*3;particlePositions[i*3]=centerX+Math.cos(a)*r*Math.sin(ray*.7);particlePositions[i*3+1]=5+Math.sin(a)*r-tail*tail*.35;particlePositions[i*3+2]=centerZ+Math.cos(ray*.7)*r;const c=new T.Color(burst%2?'#f7c76d':'#e7aaa0').multiplyScalar((1-age/3)*(1-trail*.15)*1.6);particleColors[i*3]=c.r;particleColors[i*3+1]=c.g;particleColors[i*3+2]=c.b;}
 fireworks.attributes.position.needsUpdate=true;fireworks.attributes.color.needsUpdate=true;
 document.getElementById('title').style.opacity=t<7?1-smooth((t-4)/2):smooth((t-51)/2);
 const station=document.getElementById('station');if(index>=0&&t<46){station.innerHTML=stops[index].cn+'<small>'+stops[index].en+'</small>';station.style.opacity=String(Math.min(smooth((t-stops[index].t+.5)/1),1-smooth((t-45)/1)));}else station.style.opacity='0';
 renderer.render(scene,camera);
}
window.film={width:1080,height:1920,duration:55,ready:setup(),frame,inspect:()=>({camera:camera.position.toArray(),direction:camera.getWorldDirection(new T.Vector3()).toArray(),folds:panels.map(p=>p.rotation.z),landmarks:cards.map((c,i)=>({name:stops[i].cn,visible:c.visible,angle:c.rotation.x,position:c.getWorldPosition(new T.Vector3()).toArray()}))})};window.film.ready.then(()=>frame(0));
