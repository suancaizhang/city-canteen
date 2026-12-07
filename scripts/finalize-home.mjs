import fs from 'node:fs';
let s=fs.readFileSync('src/index.html','utf8').replace('<button id="lobby-resume"','<button aria-label="继续刚才这一单" id="lobby-resume"');
s=s.replace('<title>成都小食堂 · 3D 担担面</title>','<title>城市小食堂 · 今天从哪儿开灶</title>');fs.writeFileSync('src/index.html',s);
s=fs.readFileSync('src/main.js','utf8');const line=s.split('\n').find(l=>l.includes("document.addEventListener('keydown'"));s=s.replace(line+'\n','');const mark="$('home').addEventListener('click',e=>{e.preventDefault();showHome();});$('home-nav')";s=s.replace(mark,line.trim()+'\n'+mark);fs.writeFileSync('src/main.js',s);
for(const file of ['tests/city-maps.cjs','tests/minitool-map-lifecycle.cjs','tests/minitool-compat.cjs']){s=fs.readFileSync(file,'utf8').replaceAll("goto('http://127.0.0.1:58357/')","goto('http://127.0.0.1:58357/?city=xian')");if(file.includes('city-maps'))s=s.replace("encodeURIComponent('城市小食堂-七城与地图动画.html')","encodeURIComponent('城市小食堂-七城与地图动画.html')+'?city=xian'");fs.writeFileSync(file,s);}
