const {mountPackage,origin}=require('./browser-fixtures.cjs');
const {chromium}=require(process.env.CANTEEN_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({executablePath:process.env.CANTEEN_CHROMIUM || 'C:/Users/home/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});try{
 const context=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await context.newPage(),errors=[],assets=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/atlas|map\.jpg|map-mobile|map-replay/.test(r.url()))assets.push(r.url());});
 await p.addInitScript(()=>{window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{getStorage:async({key})=>({errMsg:'getStorage:ok',data:key.includes('shanghai')?JSON.stringify({version:1,unlocked:true}):''}),setStorage:async()=>({errMsg:'setStorage:ok'})}};});
 const offline=await mountPackage(context);
 await p.goto(origin+'/');await p.waitForFunction(()=>!document.querySelector('[data-city]').disabled);
 assert.equal(await p.locator('#lobby').isVisible(),true);assert.equal(await p.locator('canvas').count(),0);assert.equal(await p.locator('#kitchen-screen main').isVisible(),false);assert.equal(await p.locator('[data-city]').count(),18);assert.equal(assets.length,0);await p.waitForFunction(()=>document.querySelector('#lobby-progress').textContent.trim().startsWith('1 /'));
 for(const [width,height] of [[320,568],[390,844],[430,932],[844,390],[1360,900]]){await p.setViewportSize({width,height});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await p.screenshot({path:'artifacts/home-'+width+'.png',fullPage:true});}
 for(const [width,height] of [[320,568],[390,844]]){
  await p.setViewportSize({width,height});
  await p.locator('#new-menu').tap();
  assert.equal(await p.locator('.lobby-card:visible').count(),8);
  assert.equal(await p.locator('.city-tianjin').isVisible(),true);
  await p.locator('#lobby [data-set-locale="en"]').tap();
  await p.waitForFunction(()=>document.getElementById('new-menu').textContent==='All cities');
  assert.equal(await p.locator('.lobby-card:visible').count(),8);
  assert.equal(await p.locator('#collection-open').evaluate(button=>
   button.getBoundingClientRect().bottom<=document.getElementById('city-menu').getBoundingClientRect().top
  ),true,'Map collection must stay above both columns of dishes');
  await p.locator('#new-menu').tap();
  assert.equal(await p.locator('.lobby-card:visible').count(),18);
  await p.locator('#lobby [data-set-locale="zh-CN"]').tap();
  await p.waitForFunction(()=>document.getElementById('new-menu').textContent==='新开八城');
 }
 await p.getByRole('button',{name:'重看上海城市地图动画',exact:true}).tap();await p.waitForFunction(()=>document.querySelector('.paper-play')&&!document.querySelector('.paper-play').disabled);assert.equal(await p.locator('.paper-title').innerText(),'SHANGHAI');assert.equal(await p.locator('.paper-credit,.paper-attribution').count(),0);await p.getByRole('button',{name:'返回小食堂',exact:true}).tap();assert.equal(await p.locator('#lobby').isVisible(),true);await p.waitForTimeout(200);assert.equal(await p.locator('canvas').count(),0);
 await p.getByRole('button',{name:'进入成都 · 担担面',exact:true}).tap();await p.waitForFunction(()=>window.Chengdu3D);assert.equal(await p.evaluate(()=>Chengdu3D.inspect().city),'chengdu');assert.equal(await p.locator('#lobby').isVisible(),false);assert.equal(await p.locator('#home-nav').isVisible(),true);await p.locator('#stage-controls button').first().tap();
 const probe=page=>page.evaluate(()=>Chengdu3D.project(.8,.7,.65));
 const initial=await probe(p);
 await p.locator('#view').tap();
 const rotated=await probe(p);
 assert.notDeepEqual(rotated,initial);
 await p.locator('#home-nav').tap();const paused=await p.evaluate(()=>Chengdu3D.inspect());await p.waitForTimeout(600);const still=await p.evaluate(()=>Chengdu3D.inspect());assert.equal(still.elapsed,paused.elapsed);assert.equal(still.frames,paused.frames);assert.equal(await p.locator('#lobby-resume').isVisible(),true);await p.locator('#lobby-resume').tap();assert.equal(await p.locator('#kitchen-screen main').isVisible(),true);
 assert.deepEqual(await probe(p),rotated,'Resuming keeps the current camera');
 const cities=await p.evaluate(()=>Object.fromEntries(KitchenData.cities.filter(city=>city.id!=='chengdu').map(city=>[city.id,city.name+' · '+city.dish])));
 const fresh=await context.newPage();
 await fresh.goto(origin+'/?city=beijing');
 await fresh.waitForFunction(()=>window.Chengdu3D);
 const beijingDefault=await probe(fresh);
 await fresh.close();
 for(const [id,label] of Object.entries(cities)){await p.locator('#home-nav').tap();await p.getByRole('button',{name:'进入'+label,exact:true}).tap();assert.equal(await p.evaluate(()=>Chengdu3D.inspect().city),id);assert.equal(await p.locator('canvas').count(),1);if(id==='shanghai'){assert.equal(await p.locator('#order-number').innerText(),'02 / 04');assert.match(await p.locator('#clock').innerText(),/^还剩/);}if(id==='beijing'){assert.deepEqual(await probe(p),beijingDefault,'Entering a different city resets the camera');await p.screenshot({path:'artifacts/kitchen-refresh.png'});}}
 await p.reload();await p.waitForFunction(()=>!document.querySelector('[data-city]').disabled);assert.equal(await p.locator('#lobby').isVisible(),true);assert.equal(await p.locator('canvas').count(),0);
 await p.setViewportSize({width:320,height:568});
 await p.locator('#new-menu').tap();
 const lastCity=p.locator('.city-haikou .city-enter');
 await lastCity.scrollIntoViewIfNeeded();
 const scrollBefore=await p.evaluate(()=>scrollY);
 assert.ok(scrollBefore>0);
 await lastCity.tap();
 await p.locator('#home-nav').tap();
 await p.locator('#lobby-resume').waitFor();
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await p.locator('.lobby-card:visible').count(),8);
 assert.ok(Math.abs(await p.evaluate(()=>scrollY)-scrollBefore)<=1,'Back restores the filtered menu position');
 const noJS=await b.newPage({javaScriptEnabled:false,viewport:{width:320,height:568}});const shell=await mountPackage(noJS.context());await noJS.goto(origin+'/');assert.equal(await noJS.locator('#lobby').isVisible(),true);assert.equal(await noJS.locator('[data-city]').count(),18);assert.equal(await noJS.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 const standalone=await b.newPage({viewport:{width:390,height:844}});await standalone.goto('file:///'+process.cwd().replace(/\\/g,'/')+'/artifacts/'+encodeURIComponent('城市小食堂-十八城烟火-中英双语.html'));await standalone.waitForFunction(()=>!document.querySelector('[data-city]').disabled);assert.equal(await standalone.locator('#lobby').isVisible(),true);assert.equal(await standalone.locator('canvas').count(),0);await standalone.getByRole('button',{name:'进入成都 · 担担面',exact:true}).click();await standalone.waitForFunction(()=>window.Chengdu3D);assert.equal(await standalone.evaluate(()=>Chengdu3D.inspect().city),'chengdu');
 offline();shell();
 assert.deepEqual(errors,[]);fs.writeFileSync('artifacts/homepage-qa.json',JSON.stringify({defaultHomepage:true,initialCanvasCount:0,initialMapRequests:0,eighteenCities:true,filteredScrollRestored:true,unlockedMapBeforeKitchen:true,resumeAndTimerPaused:true,citySwitches:18,reloadReturnsHome:true,noJsReadable:true,standaloneHomepage:true,widths:[320,390,430,844,1360],errors},null,2));console.log('PASS homepage first screen, lazy WebGL, 18 city entries, saved animation, resume, reload, five viewport sizes, no-JS shell and standalone HTML');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
