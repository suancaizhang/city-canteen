const {chromium}=require('C:/Users/home/AppData/Local/OpenAI/Codex/runtimes/cua_node/5649c8f9b0cb6b03/bin/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({executablePath:'C:/Users/home/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});try{
const results=[];
for(const webgl1 of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(webgl1=>{window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{getStorage:async({key})=>({errMsg:'getStorage:ok',data:key.includes('xian')?JSON.stringify({version:1,unlocked:true}):''}),setStorage:async()=>({errMsg:'setStorage:ok'})}};Promise.prototype.finally=undefined;if(webgl1){const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args);};}},webgl1);
 await p.goto('http://127.0.0.1:58357/?city=xian');await p.waitForFunction(()=>window.Chengdu3D);await p.locator('#home').click();
 const samples=[];
 for(let cycle=0;cycle<3;cycle++){
  await p.getByRole('button',{name:'重看西安城市地图动画',exact:true}).click();await p.waitForFunction(()=>{const m=Chengdu3D.inspect().mapReplay;return m&&m.time>0;});await p.getByRole('button',{name:'暂停',exact:true}).last().click();
  for(const time of (cycle===0?[10,22,37,54]:[37])){await p.locator('.paper-progress').evaluate((v,time)=>{v.value=time;v.dispatchEvent(new Event('input',{bubbles:true}));},time);const m=await p.evaluate(()=>Chengdu3D.inspect().mapReplay);assert.equal(m.failed,false);assert.ok(m.scene.drawCalls<=(webgl1?50:100),JSON.stringify({webgl1,time,scene:m.scene}));assert.ok(m.scene.triangles<50000);samples.push(m);}
  if(cycle===0){await p.screenshot({path:'artifacts/minitool-map-'+(webgl1?'webgl1':'standard')+'.png'});const bounds=await p.getByRole('button',{name:'返回小食堂',exact:true}).boundingBox();assert.ok(bounds.y+bounds.height<=844);}
  if(cycle===1){await p.locator('.paper-stage canvas').evaluate(c=>{const gl=c.getContext('webgl2')||c.getContext('webgl');gl.getExtension('WEBGL_lose_context').loseContext();});await p.waitForFunction(()=>Chengdu3D.inspect().mapReplay.failed);}
  await p.getByRole('button',{name:'返回小食堂',exact:true}).click();await p.waitForTimeout(100);assert.equal(await p.locator('canvas').count(),1);
 }
 assert.deepEqual(errors,[]);results.push({webgl1,samples,cycles:3,contextLossRecoverable:true,returnButtonVisible:true,remainingCanvases:1,errors});await p.close();
}
fs.writeFileSync('artifacts/minitool-map-lifecycle-qa.json',JSON.stringify(results,null,2));console.log('PASS standard/WebGL1 map shots, budgets, visible return button, context loss and three teardown/reopen cycles');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
