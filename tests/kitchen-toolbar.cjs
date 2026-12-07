const {chromium}=require('C:/Users/home/AppData/Local/OpenAI/Codex/runtimes/cua_node/5649c8f9b0cb6b03/bin/node_modules/playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Users/home/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
  await page.goto(pathToFileURL(resolve('artifacts/城市小食堂-七城与地图动画.html')).href);
  await page.locator('[data-city="chengdu"]').tap();
  await page.waitForFunction(()=>window.Chengdu3D);
  for(const [width,height] of [[320,568],[390,844],[430,932],[667,375],[844,390],[1280,800]]){
   await page.setViewportSize({width,height});
   const result=await page.evaluate(()=>{
    const canvas=document.querySelector('#viewport canvas').getBoundingClientRect();
    return {overflow:document.documentElement.scrollWidth>innerWidth,
     buttons:Array.from(document.querySelectorAll('.kitchen-bar button'),button=>{
      const rect=button.getBoundingClientRect();
      return {id:button.id,acceptable:rect.width>=44&&rect.height>=44&&rect.bottom<=canvas.top&&button.querySelectorAll('svg').length===1};
     })};
   });
   assert.equal(result.overflow,false);
   assert.equal(result.buttons.length,6);
   assert.ok(result.buttons.every(button=>button.acceptable),JSON.stringify([width,result]));
   if(width===390||width===844)await page.screenshot({path:'artifacts/厨房顶栏-'+width+'.png'});
   console.log('PASS toolbar layout',width,height);
  }
  await page.setViewportSize({width:390,height:844});
  for(const id of ['motion','quality']){
   const button=page.locator('#'+id),first=await button.innerText();
   await button.tap();assert.notEqual(await button.innerText(),first);assert.equal(await button.locator('svg').count(),1);
  }
  const before=await page.evaluate(()=>Chengdu3D.project(.6,.7));
  await page.locator('#view').tap();assert.notDeepEqual(await page.evaluate(()=>Chengdu3D.project(.6,.7)),before);
  await page.waitForFunction(()=>Chengdu3D.inspect().music.playing);
  await page.locator('#music').tap();await page.waitForFunction(()=>!Chengdu3D.inspect().music.playing);
  await page.locator('#music').tap();await page.waitForFunction(()=>Chengdu3D.inspect().music.playing);
  await page.locator('#pause').tap();await page.getByRole('button',{name:'继续制作'}).tap();
  await page.locator('#home-nav').tap();assert.ok(await page.locator('#lobby').isVisible());
  console.log('PASS all kitchen toolbar actions');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
