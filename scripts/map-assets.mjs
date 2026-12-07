import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {mapCities,mapExportBounds} from '../src/map-cities.js';
const files={beijing:'exec-40a633e3-29ee-433d-955e-d62177e7acd5.png',shanghai:'exec-67ae0aea-9af3-4bf9-b345-e193efd15a28.png',guangzhou:'exec-654b9a1d-7676-4bb1-9272-39ab7646c446.png',chongqing:'exec-d527bc8a-a634-4908-979b-bc64c86bf82c.png',wuhan:'exec-6189ad10-f379-4416-b62c-eba013480ec6.png',chengdu:'exec-dee0ceb9-d5ad-485d-b99f-2d02a3726c2c.png'};
const folder='paper-map/assets';const manifest=[];
for(const [id,file] of Object.entries(files)){
 const source='C:/Users/home/.codex/generated_images/01a21594-94e4-7551-b7bd-64ee4c3f2e49/'+file;
 fs.copyFileSync(source,folder+'/'+id+'-atlas.png');
 execFileSync('ffmpeg',['-y','-v','error','-i',source,'-c:v','libwebp','-q:v','78',folder+'/'+id+'-atlas.webp']);
}
for(const id of Object.keys(files)){
 const bbox=mapExportBounds(mapCities[id]),url=new URL('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/export');
 Object.entries({bbox:bbox.join(','),bboxSR:3857,imageSR:3857,size:'1536,1024',format:'jpg',dpi:96,f:'json'}).forEach(([k,v])=>url.searchParams.set(k,v));
 const target=folder+'/'+id+'-map.jpg';
 if(!fs.existsSync(target)){let error;for(let attempt=0;attempt<4;attempt++){try{const meta=await (await fetch(url,{signal:AbortSignal.timeout(20000)})).json();if(!meta.href)throw Error(id+' map '+JSON.stringify(meta));const response=await fetch(meta.href,{signal:AbortSignal.timeout(20000)});if(!response.ok||!response.headers.get('content-type').includes('image'))throw Error(id+' map '+response.status);fs.writeFileSync(target,Buffer.from(await response.arrayBuffer()));error=null;break;}catch(e){error=e;console.log('Retry',id,attempt,e.message);}}if(error)throw error;}
 manifest.push({id,bbox,source:String(url),atlas:files[id],stops:mapCities[id].stops});console.log(id,fs.statSync(target).size,fs.statSync(folder+'/'+id+'-atlas.webp').size);
}
fs.writeFileSync('paper-map/city-assets-manifest.json',JSON.stringify({created:'2026-11-26',coordinateSystem:'WGS84 / EPSG:3857',note:'Illustrative sightseeing route; artwork is generated, not documentary photography.',cities:manifest},null,2));
