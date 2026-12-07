import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const out=path.resolve('minitool-dist');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'assets'),{recursive:true});
// Dedicated directory; only explicit runtime files below enter the release ZIP.
for (const name of ['menu-cities.webp','menu-cover.webp','menu-airship.webp','menu-new-cities.webp']) fs.copyFileSync('src/'+name,path.join(out,'assets',name));

const common={bundle:true,minify:true,format:'iife',target:['chrome61','es2017'],alias:{three:'three-compat'},legalComments:'eof',define:{__BROWSER_PREVIEW__:'false'}};
await build({...common,entryPoints:['src/i18n.js'],outfile:path.join(out,'i18n.js')});
await build({...common,entryPoints:['src/main.js'],outfile:path.join(out,'main.js')});
await build({...common,entryPoints:['src/map-replay.js'],outfile:path.join(out,'map-replay.js')});
let html=fs.readFileSync('src/index.html','utf8').replace('<body>','<body data-start-city="xian">').replace('<title>成都小食堂 · 3D 担担面</title>','<title>城市小食堂 · 七城烟火</title>');
html=html.replace('等待启动成都灶台…','正在准备城市小食堂…').replace('如果一直停在此处，脚本可能未执行。请用完整浏览器打开，文件预览可能仅展示静态内容。','首次打开正在准备灶台。若长时间未完成，请退出后重新打开。');
for(const [from,to] of [['一城一味 · 成都篇','一城一味 · 西安篇'],['CHENGDU / 巷口担担面','XI’AN / 长安肉夹馍'],['玉林巷口，烟火正暖。','城墙根下，烙馍正香。'],['壹 · 成都','贰 · 西安'],['担担面 <span>一碗</span>','肉夹馍 <span>一个</span>'],['调好碗底','烙好白吉馍'],['先取一勺酱，再按住碗内来回刷开。','先开火烙馍，火候进入绿色区间时起馍。'],['按住碗内拖动，刷开碗底酱','点「开火烙馍」开始制作。'],['成都 3D 试玩版','西安 · 三维小食堂']])html=html.replace(from,to);
html=html.replace('<script src="./startup.js"></script><script src="./main.js"></script>','<script defer src="./startup.js"></script><script defer src="./main.js"></script>');
fs.writeFileSync(path.join(out,'index.html'),html);
const rgba=css=>css.replace(/#([a-f\d]{8}|[a-f\d]{4})(?![a-f\d])/gi,(_,hex)=>{if(hex.length===4)hex=hex.split('').map(c=>c+c).join('');return `rgba(${parseInt(hex.slice(0,2),16)},${parseInt(hex.slice(2,4),16)},${parseInt(hex.slice(4,6),16)},${(parseInt(hex.slice(6,8),16)/255).toFixed(4)})`;});
fs.writeFileSync(path.join(out,'style.css'),rgba(fs.readFileSync('src/style.css','utf8')+'\n'+fs.readFileSync('src/home.css','utf8')+'\n'+fs.readFileSync('src/platform.css','utf8')));
let startup=fs.readFileSync('src/startup.js','utf8').replaceAll('请使用完整浏览器打开本机试玩入口。','请退出后重新打开小工具。').replaceAll('请在完整浏览器打开本机试玩入口。','请退出后重新打开小工具。');fs.writeFileSync(path.join(out,'startup.js'),startup);
for(const name of ['xian-atlas.webp','map-mobile.jpg',...['beijing','shanghai','guangzhou','chongqing','wuhan','chengdu','changsha','zhangjiajie','hangzhou'].flatMap(id=>[id+'-atlas.webp',id+'-map.jpg'])])fs.copyFileSync('paper-map/assets/'+name,path.join(out,'assets',name));
// Remove only obsolete assets from this exact, dedicated build directory.
for(const name of ['xian-atlas.png','map-hires.jpg','kitchen-music.mp3',...['beijing','shanghai','guangzhou','chengdu','chongqing','xian','wuhan'].map(id=>'map-'+id+'.mp3')]){const old=path.join(out,'assets',name);if(fs.existsSync(old))fs.unlinkSync(old);}
fs.writeFileSync(path.join(out,'licenses.json'),JSON.stringify({three:fs.readFileSync('node_modules/three-compat/LICENSE','utf8'),gameplay:JSON.parse(fs.readFileSync('src/shared/licenses.json','utf8')),map:JSON.parse(fs.readFileSync('paper-map/assets/map-service.json','utf8')).copyrightText,landmarks:'Photographic-style generated artwork, not documentary photographs.'},null,2));
console.log('Built mini-tool directory:',out);
