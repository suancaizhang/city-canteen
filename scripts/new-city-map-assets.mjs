// Build-time public map download only. No network capability is shipped in the H5.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {mapCities,mapExportBounds} from '../src/map-cities.js';
const cities=[];
for(const id of ['changsha','zhangjiajie','hangzhou']){
 const bbox=mapExportBounds(mapCities[id]),url=new URL('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/export');
 Object.entries({bbox:bbox.join(','),bboxSR:3857,imageSR:3857,size:'1536,1024',format:'jpg',dpi:96,f:'json'}).forEach(([k,v])=>url.searchParams.set(k,v));
 const target='paper-map/assets/'+id+'-map.jpg';
 if(!fs.existsSync(target)){
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error(id+' metadata HTTP '+response.status);
  const meta=await response.json();if(!meta.href)throw Error(JSON.stringify(meta));
  const image=await fetch(meta.href,{signal:AbortSignal.timeout(20000)});if(!image.ok||!image.headers.get('content-type')?.includes('image'))throw Error(id+' map HTTP '+image.status);
  const staging=target+'.download.jpg';fs.writeFileSync(staging,Buffer.from(await image.arrayBuffer()));
  try{execFileSync('ffmpeg',['-y','-v','error','-i',staging,'-vf','scale=1024:-1','-q:v','4',target]);}finally{fs.unlinkSync(staging);}
 }
 cities.push({id,bbox,source:String(url),stops:mapCities[id].stops});console.log(id,fs.statSync(target).size);
}
fs.writeFileSync('paper-map/new-city-assets-manifest.json',JSON.stringify({created:'2026-12-04',coordinateSystem:'WGS84 / EPSG:3857',note:'Approximate sightseeing anchors for an illustrated journey, not navigation. Landmark artwork is AI-generated. Base map copyright is preserved in licenses.json.',cities},null,2));
