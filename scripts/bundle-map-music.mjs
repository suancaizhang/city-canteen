import fs from 'node:fs';
import path from 'node:path';

export function bundleMapMusic(directory, embedded) {
 for(const city of ['beijing','shanghai','guangzhou','chengdu','chongqing','xian','wuhan']){
  const bytes=fs.readFileSync('src/map-music/'+city+'.mp3');
  const asset='./assets/map-'+city+'.mp3';
  fs.writeFileSync(path.join(directory,asset),bytes);
  if(embedded)embedded[asset]='data:audio/mpeg;base64,'+bytes.toString('base64');
 }
}
