import fs from 'node:fs';
let s=fs.readFileSync('src/paper-scene.js','utf8').replace(/\r\n/g,'\n');
s=s.replace("import * as T from 'three';","import * as T from 'three';\nimport {mapCities,mapBounds,mercator} from './map-cities.js';");
s=s.replace('createPaperScene(container, onError=()=>{})','createPaperScene(container, onError=()=>{},cityId=\'xian\')');
const start=s.indexOf('const stops=['),end=s.indexOf('const renderer=',start);
s=s.slice(0,start)+"const config=mapCities[cityId]||mapCities.xian;\nconst stops=config.stops.map((s,i)=>({...s,t:[7,13,19,25,33,40][i]}));\n"+s.slice(end);
s=s.replace('geo={z:11,x:1643,y:815,cols:3,rows:2};','geo=mapBounds(config);');
s=s.replace("loadImage('./assets/map-mobile.jpg')","loadImage('./assets/'+(config.map||cityId+'-map.jpg'))");
const posStart=s.indexOf(' function position(lon,lat)'),posEnd=s.indexOf('\n stops.forEach',posStart);
s=s.slice(0,posStart)+" function position(lon,lat){const [x,y]=mercator(lon,lat);return [(x-geo[0])/(geo[2]-geo[0])*W-W/2,(geo[3]-y)/(geo[3]-geo[1])*H-H/2];}"+s.slice(posEnd);
s=s.replace("const img=await loadImage('./assets/xian-atlas.webp');","const img=await loadImage('./assets/'+(config.atlas||cityId+'-atlas.webp'));");
s=s.replace('if(s.asset===4){',"if(cityId==='xian'&&s.asset===4){");
s=s.replace('stops.forEach(s=>{[s.x,s.z]=position(s.lon,s.lat);});',`stops.forEach(s=>{[s.x,s.z]=position(s.lon,s.lat);});
 if(cityId!=='xian')stops.forEach(s=>{const distance=Math.min(...stops.filter(o=>o!==s).map(o=>Math.hypot(o.x-s.x,o.z-s.z)));const scale=Math.min(1,Math.max(.4,distance*.65/s.w));s.w*=scale;s.h*=scale;});`);
// Two-dimensional silhouettes retain their original baseline and hinge feet.
// Add a foreground contour layer on scenic cards for parallax without building a 3D city.
s=s.replace('cube(s.w*.55,.008,.13,paper,0,.004,.035,anchor);',`if(cityId!=='xian'&&[2,5].includes(s.asset)){
     const sh=new T.Shape(),upper=bottom.map(p=>[p[0],Math.min(s.h*.25,Math.max(p[1],p[1]+s.h*.07))]);
     bottom.concat(upper.reverse()).forEach((p,j)=>j?sh.lineTo(...p):sh.moveTo(...p));sh.closePath();
     const g=new T.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:false}),p=g.attributes.position,u=g.attributes.uv;
     for(let k=0;k<u.count;k++)u.setXY(k,((p.getX(k)/s.w+.5)+s.asset%3)/3,(p.getY(k)/s.h+(1-Math.floor(s.asset/3)))/2);
     const m=new T.Mesh(g,[face,paper]);m.position.z=.065;m.castShadow=m.receiveShadow=true;fold.add(m);
   }
   cube(s.w*.55,.008,.13,paper,0,.004,.035,anchor);`);
s=s.replace('inspect:()=>({low,','inspect:()=>({city:cityId,cards:cards.length,raised:cards.filter(c=>c.visible&&Math.abs(c.rotation.x)<.01).length,low,');
fs.writeFileSync('src/paper-scene.js',s);
s=fs.readFileSync('src/map-replay.js','utf8');
s=s.replace("import {createPaperScene} from './paper-scene.js';","import {createPaperScene} from './paper-scene.js';\nimport {mapCities} from './map-cities.js';");
s=s.replace('mount(host){',"mount(host,cityId='xian'){\n const config=mapCities[cityId]||mapCities.xian;");
s=s.replace('>XI’AN</div>',">'+config.title+'</div>").replace('正在展开西安地图…',"正在展开'+config.name+'地图…");
s=s.replace('createPaperScene(stage,error)','createPaperScene(stage,error,cityId)');
fs.writeFileSync('src/map-replay.js',s);
s=fs.readFileSync('build-minitool.mjs','utf8');s=s.replace("['xian-atlas.webp','map-mobile.jpg']","['xian-atlas.webp','map-mobile.jpg',...['beijing','shanghai','guangzhou','chongqing','wuhan','chengdu'].flatMap(id=>[id+'-atlas.webp',id+'-map.jpg'])]");s=s.replace('城市小食堂 · 成都与西安','城市小食堂 · 七城烟火');fs.writeFileSync('build-minitool.mjs',s);
fs.appendFileSync('src/style.css',`\n.city-collection{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-gap:8px;margin:16px 0}.city-stamp{border:1px solid #d8d4c4;border-radius:9px;padding:10px 12px;background:#f4f0e4;font-size:15px}.city-stamp small{display:block;font-size:10px;color:#888777;margin-top:5px}.city-stamp.unlocked{border-color:#69836c;background:#e9eddf}.city-stamp.unlocked small{color:#41654c}\n`);
