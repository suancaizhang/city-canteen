import {build} from 'esbuild';
import fs from 'node:fs';
fs.mkdirSync('artifacts',{recursive:true});
fs.mkdirSync('dist/assets',{recursive:true});
const options={bundle:true,minify:true,format:'iife',target:['chrome61','es2017'],alias:{three:'three-compat'},define:{__BROWSER_PREVIEW__:'true'},legalComments:'eof'};
await build({...options,entryPoints:['src/i18n.js'],outfile:'dist/i18n.js'});
await build({...options,entryPoints:['src/main.js'],outfile:'dist/main.js'});
await build({...options,entryPoints:['src/map-replay.js'],outfile:'dist/map-replay.js'});
const assets={};
const menuImages = new Map();
for (const name of ['menu-cities.webp','menu-cover.webp','menu-airship.webp','menu-new-cities.webp']) {
 const bytes=fs.readFileSync('src/'+name);
 fs.writeFileSync('dist/assets/'+name,bytes);
 menuImages.set('./assets/'+name,'data:image/webp;base64,'+bytes.toString('base64'));
}
for(const name of ['map-mobile.jpg','xian-atlas.webp',...['beijing','shanghai','guangzhou','chongqing','wuhan','chengdu','changsha','zhangjiajie','hangzhou'].flatMap(id=>[id+'-map.jpg',id+'-atlas.webp'])]){
 const buffer=fs.readFileSync('paper-map/assets/'+name);fs.writeFileSync('dist/assets/'+name,buffer);assets['./assets/'+name]='data:image/'+(name.endsWith('.jpg')?'jpeg':'webp')+';base64,'+buffer.toString('base64');
}
let html=fs.readFileSync('src/index.html','utf8').replace('<title>成都小食堂 · 3D 担担面</title>','<title>城市小食堂 · 七城与地图动画</title>');
const css=fs.readFileSync('src/style.css','utf8')+'\n'+fs.readFileSync('src/home.css','utf8')+'\n'+fs.readFileSync('src/platform.css','utf8');fs.writeFileSync('dist/index.html',html);fs.writeFileSync('dist/style.css',css);fs.copyFileSync('src/startup.js','dist/startup.js');fs.copyFileSync('minitool-dist/licenses.json','dist/licenses.json');
const code=fs.readFileSync('dist/i18n.js','utf8')+'\n'+fs.readFileSync('src/startup.js','utf8')+'\nwindow.CanteenMapAssets='+JSON.stringify(assets)+';\n'+fs.readFileSync('dist/map-replay.js','utf8')+'\n'+fs.readFileSync('dist/main.js','utf8');
let standaloneCss=css;
for (const [url,embedded] of menuImages) standaloneCss=standaloneCss.split(url).join(embedded);
html=html.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+standaloneCss+'</style>').replace('<script src="./i18n.js"></script><script src="./startup.js"></script><script src="./main.js"></script>',()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>');
html=html.replace('</body>',()=>'<script type="application/json" id="licenses">'+fs.readFileSync('dist/licenses.json','utf8').replace(/</g,'\\u003c')+'</script></body>');
fs.writeFileSync('artifacts/城市小食堂-十城中英双语.html',html);console.log('Standalone ten-city preview bytes',Buffer.byteLength(html));
