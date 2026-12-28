const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CANTEEN_PLAYWRIGHT || 'playwright');

async function verify(browser,url,offline){
 const context=await browser.newContext({viewport:{width:320,height:640},hasTouch:true,isMobile:true,offline});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
  const original=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   const samples=this.buffer.getChannelData(0);
   let energy=0;
   for(let i=0;i<samples.length;i+=100)energy+=samples[i]*samples[i];
   window.testMusic={loop:this.loop,rms:Math.sqrt(energy*100/samples.length)};
   return original.apply(this,args);
  };
 });
 const playing=()=>page.waitForFunction(()=>Chengdu3D.inspect().music.playing && Chengdu3D.inspect().music.time>.1 && document.querySelector('#music').getAttribute('aria-pressed')==='true');
 const paused=()=>page.waitForFunction(()=>!Chengdu3D.inspect().music.playing);
 try{
  await page.goto(url);
  assert.equal(await page.evaluate(()=>window.testMusic),undefined);
  await page.locator('[data-city="chengdu"]').tap();
  await page.waitForFunction(()=>window.Chengdu3D);
  await playing();
  const duration=await page.evaluate(()=>Chengdu3D.inspect().music.duration);
  assert.ok(Math.abs(duration-64*60/84)<.01,'64 beats at 84 bpm');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const rendered=await page.evaluate(()=>window.testMusic);
  assert.ok(rendered.loop && rendered.rms>.008 && rendered.rms<.5,JSON.stringify(rendered));
  await page.locator('#pause').tap();await paused();
  await page.getByRole('button',{name:'继续制作',exact:true}).tap();await playing();
  await page.locator('#music').tap();await paused();
  await page.locator('#home-nav').tap();
  await page.locator('[data-city="shanghai"]').tap();await paused();
  await page.locator('#music').tap();await playing();
  await page.evaluate(()=>{
   Object.defineProperty(document,'hidden',{value:true,configurable:true});
   document.dispatchEvent(new Event('visibilitychange'));
  });
  await paused();
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await playing();
  await page.locator('#home-nav').tap();
  await page.locator('#lobby-resume').waitFor();
  await playing();
  assert.equal(await page.locator('#lobby-music').getAttribute('aria-pressed'),'true');
  await page.locator('#lobby-resume').tap();await playing();
  assert.deepEqual(errors,[]);
  console.log('PASS',offline?'offline HTML':'mini-tool','audio playback, loop, mute, city switch, pause/resume and visibility');
 }finally{await context.close();}
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CANTEEN_CHROMIUM || 'C:/Users/home/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe',args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
 try{
  await verify(browser,'http://127.0.0.1:58357/',false);
  await verify(browser,pathToFileURL(resolve('artifacts/城市小食堂-十八城烟火-中英双语.html')).href,true);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
