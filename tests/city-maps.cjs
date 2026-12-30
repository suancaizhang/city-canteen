const {mountPackage,origin}=require('./browser-fixtures.cjs');
const {chromium}=require(process.env.CANTEEN_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');

(async()=>{const browser=await chromium.launch({executablePath:process.env.CANTEEN_CHROMIUM || 'C:/Users/home/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});try{
 const {mapCities}=await import('../src/map-cities.js');
 const results=[];
 for(const low of [false,true]){
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(low=>{window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{getStorage:async()=>({errMsg:'getStorage:ok',data:JSON.stringify({version:1,unlocked:true})}),setStorage:async()=>({errMsg:'setStorage:ok'})}};Promise.prototype.finally=undefined;if(low){const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args);};}},low);
  const offline=await mountPackage(page.context());
  await page.goto(origin+'/?city=xian');await page.waitForFunction(()=>window.Chengdu3D);
  for(const [id,{name}] of Object.entries(mapCities)){
   await page.locator('#home-nav').click();await page.getByRole('button',{name:new RegExp('^进入'+name+' ·')}).click();await page.waitForTimeout(150);
   const game=await page.evaluate(()=>Chengdu3D.inspect());assert.equal(game.city,id);assert.ok(game.drawCalls<=(low?50:100));assert.ok(game.triangles<=(low?50000:100000));
   await page.locator('#home-nav').click();await page.getByRole('button',{name:'重看'+name+'城市地图动画',exact:true}).click();await page.waitForFunction(()=>{const m=Chengdu3D.inspect().mapReplay;return m&&m.time>0;});await page.waitForFunction(()=>Chengdu3D.inspect().mapReplay.music.playing && Chengdu3D.inspect().mapReplay.music.time>.05);
   const music=()=>page.evaluate(()=>Chengdu3D.inspect().mapReplay.music);
   assert.equal((await music()).id,id);
   await page.locator('.paper-sound').click();assert.equal((await music()).playing,false);
   await page.locator('.paper-sound').click();await page.waitForFunction(()=>Chengdu3D.inspect().mapReplay.music.playing);
   await page.locator('.paper-play').click();assert.equal((await music()).playing,false);
   const samples=[];
   for(const time of [0,4,10,16,22,28,36,43,54]){
    await page.locator('.paper-progress').evaluate((el,time)=>{el.value=time;el.dispatchEvent(new Event('input',{bubbles:true}));},time);const m=await page.evaluate(()=>Chengdu3D.inspect().mapReplay);assert.equal(m.failed,false);assert.ok(Math.abs((await music()).time-time)<.15);assert.equal(m.scene.city,id);assert.ok(m.scene.drawCalls<=(low?50:100),JSON.stringify(m));assert.ok(m.scene.triangles<50000);if(time===54)assert.equal(m.scene.raised,6);samples.push(m);
    if(!low&&[4,10,22,43,54].includes(time))await page.screenshot({path:'artifacts/'+id+'-map-final-'+time+'.png'});
   }
   const ending=await page.evaluate(()=>Chengdu3D.inspect().mapReplay.scene);assert.ok(ending.sheetCorners.every(p=>Math.abs(p.x)<1&&Math.abs(p.y)<1),'Whole paper fits at the ending');
   await page.getByRole('button',{name:'返回小食堂',exact:true}).click();assert.equal(await page.evaluate(()=>Chengdu3D.inspect().mapReplay),null);const resume=page.locator('#lobby-resume');assert.ok((await resume.innerText()).includes(name));await resume.click();assert.equal(await page.locator('canvas').count(),1);
   for(const viewport of [{width:320,height:568},{width:430,height:932},{width:844,height:390}]){await page.setViewportSize(viewport);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,id+' overflow');}
   await page.setViewportSize({width:390,height:844});results.push({city:id,low,game,samples});console.log('PASS map',id,low?'WebGL1':'standard');
  }
  offline();assert.deepEqual(errors,[]);await page.close();
 }
 fs.writeFileSync('artifacts/city-map-quality-qa.json',JSON.stringify({results},null,2));
 const file=await browser.newPage({viewport:{width:390,height:844}});await file.addInitScript(()=>{localStorage.setItem('city-canteen.map.shanghai.v1',JSON.stringify({version:1,unlocked:true}));});
 await file.goto('file:///'+process.cwd().replace(/\\/g,'/')+'/artifacts/'+encodeURIComponent('城市小食堂-十八城烟火-中英双语.html')+'?city=xian');await file.waitForFunction(()=>window.Chengdu3D);await file.locator('#home-nav').click();await file.getByRole('button',{name:'重看上海城市地图动画',exact:true}).click();await file.waitForFunction(()=>{const m=Chengdu3D.inspect().mapReplay;return m&&m.time>0&&!m.failed;});assert.equal(await file.locator('.paper-title').innerText(),'SHANGHAI');await file.waitForFunction(()=>Chengdu3D.inspect().mapReplay.music.playing && Chengdu3D.inspect().mapReplay.music.time>.05);
 assert.equal(await file.evaluate(()=>Chengdu3D.inspect().mapReplay.music.id),'shanghai');
 console.log('PASS embedded standalone HTML and Shanghai map');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
