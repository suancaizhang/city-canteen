import fs from 'node:fs';
let s=fs.readFileSync('src/main.js','utf8');const start=s.indexOf('function showMap('),end=s.indexOf('function finish(',start);
s=s.slice(0,start)+`function showMap(id,returnTo=showHome){
 if(!mapRewards.has(id)||!mapFilms[id])return;
 modal(mapFilms[id].title,'<div id="city-map-live"><p role="status">正在准备'+mapFilms[id].name+'立体地图…</p></div><p class="map-save-status"></p>',[['返回小食堂',returnTo,true]],'已解锁 · 城市地图动画');$('modal').querySelector('.modal-card').classList.add('map-mode');
 const host=$('city-map-live');loadMapReplay().then(api=>{if(host.isConnected)mapController=api.mount(host,id);}).catch(()=>{if(host.isConnected)host.textContent='地图未能加载，请返回后重试。';});
 mapRewards.whenSettled().then(()=>{if(host.isConnected)$('modal-body').querySelector('.map-save-status').textContent=mapRewards.status(id)==='saved'?'解锁进度已保存，可从首页重看。':'本次已解锁；存档暂不可用，关闭后可能需要重新解锁。';});
}
`+s.slice(end);
fs.writeFileSync('src/main.js',s);
s=fs.readFileSync('src/paper-scene.js','utf8').replace('i.src=src;',"i.src=typeof __BROWSER_PREVIEW__!=='undefined'&&__BROWSER_PREVIEW__&&window.CanteenMapAssets?(window.CanteenMapAssets[src]||src):src;");fs.writeFileSync('src/paper-scene.js',s);
for(const filename of fs.readdirSync('tests').filter(n=>n.endsWith('.cjs'))){let t=fs.readFileSync('tests/'+filename,'utf8');t=t.replaceAll('美食地图','城市地图动画').replaceAll('进入成都 · 重新开张','进入成都 · 担担面').replaceAll('进入西安 · 重新开张','进入西安 · 肉夹馍').replaceAll('继续做面','继续制作');fs.writeFileSync('tests/'+filename,t);}
