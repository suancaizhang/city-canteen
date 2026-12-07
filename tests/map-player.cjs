const {chromium}=require('C:/Users/home/AppData/Local/OpenAI/Codex/runtimes/cua_node/5649c8f9b0cb6b03/bin/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Users/home/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}),p=await context.newPage(),cd=await context.newCDPSession(p),errors=[],media=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('.mp4'))media.push(r.url());});
 await p.goto('http://127.0.0.1:58353/?city=xian');await p.waitForFunction(()=>window.Chengdu3D);
 const info=()=>p.evaluate(()=>Chengdu3D.inspect());
 async function stroke(points){for(let i=0;i<points.length;i++){const q=await p.evaluate(([x,z])=>Chengdu3D.project(x,z),points[i]);await cd.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:q.x,y:q.y,id:1}]});}await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(350);}
 async function next(){const before=(await info()).step;await p.locator('#next').tap();await p.waitForFunction(before=>Chengdu3D.inspect().step!==before,before);}
 assert.equal(media.length,0);await p.locator('#home').tap();assert.equal(await p.getByRole('button',{name:'重看西安城市地图动画',exact:true}).count(),0);await p.getByRole('button',{name:'继续刚才这一单',exact:true}).tap();
 await p.getByRole('button',{name:'开火烙馍',exact:true}).tap();await p.waitForFunction(()=>Chengdu3D.inspect().heatPoint>=.67);await p.getByRole('button',{name:'起馍出锅',exact:true}).tap();await next();
 for(let i=0;i<6;i++)await stroke([[-.45+i*.16,.12],[-.45+i*.16,.5],[-.45+i*.16,1.15]]);await next();
 await stroke([[-.8,.65],[-.4,.65],[0,.65],[.4,.65],[.8,.65]]);await next();
 for(let i=0;i<3;i++)await stroke([[-3,1.5],[-2,1.2],[-1,.8],[0,.65]]);await next();
 for(const name of ['青椒','香菜']){await p.getByRole('button',{name:name+' · 取一份',exact:true}).tap();await p.waitForFunction(n=>Chengdu3D.inspect().activeIngredient===n,name);await stroke([[-.5,.65],[-.25,.4],[0,.65],[.25,.8],[.5,.65]]);}await next();
 await stroke([[0,.65],[1,.8],[2,1.05],[3.05,1.05]]);const result=(await info()).history[0];assert.ok(result.score>=80);assert.equal(result.accuracy,100);assert.equal(media.length,0);
 await p.screenshot({path:'artifacts/map-unlocked-mobile.png'});await p.getByRole('button',{name:'查看西安城市地图动画',exact:true}).tap();
 await p.waitForFunction(()=>{const v=document.getElementById('city-map-video');return v&&v.readyState>=2&&v.currentTime>0;});
 const videoInfo=await p.locator('video').evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight,inline:v.playsInline}));assert.equal(videoInfo.duration,55);assert.equal(videoInfo.inline,true);
 const before=await info();await p.waitForTimeout(1200);const after=await info();assert.equal(after.elapsed,before.elapsed);assert.ok(after.frames-before.frames<=1);
 await p.screenshot({path:'artifacts/map-player-mobile.png'});await p.locator('video').evaluate(v=>{v.currentTime=54.7;});await p.waitForFunction(()=>document.getElementById('city-map-video').ended);
 await p.getByRole('button',{name:'返回小食堂',exact:true}).tap();assert.equal(await p.locator('video').count(),0);assert.equal((await info()).history.length,1);await p.getByRole('button',{name:'接待下一位街坊',exact:true}).tap();assert.equal((await info()).index,1);
 await p.reload();await p.waitForFunction(()=>window.Chengdu3D);await p.locator('#home').tap();await p.getByRole('button',{name:'重看西安城市地图动画',exact:true}).tap();await p.waitForFunction(()=>document.getElementById('city-map-video').readyState>=2);
 await p.keyboard.press('Escape');assert.equal(await p.locator('video').count(),0);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
 fs.writeFileSync('artifacts/map-player-qa.json',JSON.stringify({result,videoInfo,lazyLoad:true,pausedDuringVideo:true,returnedToOrder:true,reloadPersisted:true,errors},null,2));console.log('PASS actual touch order unlock, lazy video playback, seek/end, pause, return and persisted replay');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
