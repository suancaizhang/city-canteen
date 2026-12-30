// Mobile input regression: use the visible guides/buttons for gestures that
// failed in phone preview. No local server, game-state edits or external URLs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.CANTEEN_PLAYWRIGHT || 'playwright');
const {specialtyAction} = require('./specialty-actions.cjs');
const root = path.resolve(process.env.CANTEEN_DIST || 'minitool-dist');
const origin = 'https://canteen.test';
const out = path.resolve(process.env.CANTEEN_TOUCH_OUT || 'artifacts/touch-regression');
fs.mkdirSync(out, {recursive:true});

async function exercise(browser, width, height, low) {
  const context = await browser.newContext({viewport:{width,height}, isMobile:true, hasTouch:true,
    deviceScaleFactor:2, serviceWorkers:'block'});
  const errors = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(root, url.pathname.slice(1) || 'index.html');
    if (url.origin !== origin || !file.startsWith(root+path.sep) || !fs.existsSync(file)) {
      errors.push(url.href);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  await context.addInitScript(({low, height}) => {
    if (low) {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type === 'webgl2' ? null : get.call(this,type,...args);
      };
    }
    const saves = new Map();
    window.xhs = {launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{
      getStorage:async({key})=>({errMsg:'getStorage:ok',data:saves.get(key)||''}),
      setStorage:async({key,data})=>{saves.set(key,data);return {errMsg:'setStorage:ok'};},
      getWindowInfo:async()=>({safeArea:{top:26,bottom:height-16},windowHeight:height,
        menuButtons:{capsule:{bottom:56,width:90,height:30}}})
    }};
  }, {low,height});
  const page = await context.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror', error=>errors.push(error.stack||error.message));
  const cd = await context.newCDPSession(page);
  const state = () => page.evaluate(()=>Chengdu3D.inspect());
  const canvas = page.locator('#viewport canvas');
  const shot = name => page.screenshot({path:path.join(out,width+'-'+name+'.png')});
  const tap = selector => page.locator(selector).tap();
  const touch = (type,points=[]) => cd.send('Input.dispatchTouchEvent',
    {type,touchPoints:points.map(({x,y},i)=>({x,y,id:i+1}))});
  async function swipe(points,cancel=false) {
    await touch('touchStart',[points[0]]);
    for (const p of points.slice(1)) await touch('touchMove',[p]);
    await touch(cancel?'touchCancel':'touchEnd');
    await page.waitForTimeout(90);
  }
  const line = (a,b,n=6)=>Array.from({length:n+1},(_,i)=>({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}));
  async function preview(a,b,label) {
    const cue=page.locator('#viewport .release-cue');
    const track=line(a,b,10);
    await touch('touchStart',[track.shift()]);
    for(const [i,pt] of track.entries()) {
      await touch('touchMove',[pt]);
      if(i===2)await shot(label+'-partial');
    }
    await cue.waitFor({state:'visible',timeout:3500});
    assert.equal((await state()).count,0,'preview does not commit on movement');
    await shot(label+'-can-release');
    await touch('touchCancel');
    await page.waitForTimeout(120);
    assert.equal(await cue.isVisible(),false);
    assert.equal((await state()).count,0,'preview cancelled');
  }
  const middle = b=>({x:b.x+b.width/2,y:b.y+b.height/2});
  const marks = ()=>page.locator('#cooking-guide .touch-mark').evaluateAll(nodes=>nodes.map(node=>{
    const r=node.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
  }));
  const world = points=>page.evaluate(points=>points.map(([x,z,y])=>Chengdu3D.project(x,z,y)),points);
  const stroke = async points=>swipe(await world(points));
  // Follow the on-screen arrows. Ray-casting directly to perfect world
  // coordinates would miss a disagreement between the drawing and the food.
  const arrow = () => page.locator('#cooking-guide .stroke-ink.trail').evaluate(path=>{
    const matrix=path.getScreenCTM(),length=path.getTotalLength();
    const steps=Math.ceil(length/12);
    return Array.from({length:steps+1},(_,i)=>{
      const point=path.getPointAtLength(i*length/steps).matrixTransform(matrix);
      return {x:point.x,y:point.y};
    });
  });
  async function lateFinger() {
    const {x,y}=middle(await canvas.boundingBox());
    const before=await state();
    await touch('touchStart',[{x:x-36,y}]);
    await touch('touchMove',[{x:x-28,y}]);
    await touch('touchStart',[{x:x-28,y},{x:x+45,y}]);
    await touch('touchMove',[{x:x-12,y:y+9},{x:x+61,y:y+9}]);
    await touch('touchEnd');
    await page.waitForTimeout(90);
    const after=await state();
    assert.notDeepEqual(after.view,before.view,'late second finger should rotate the camera');
    assert.equal(after.coverage,before.coverage,'a camera drag should not spread batter');
    assert.deepEqual(after.amounts,before.amounts,'a camera drag must not add ingredients');
    assert.equal(after.activeIngredient,before.activeIngredient);
  }
  async function next(kind) {
    assert.equal((await state()).step,kind);
    assert.ok((await state()).ready,kind+' ready');
    await tap('#next');
    await page.waitForFunction(prev=>Chengdu3D.inspect().step!==prev,kind);
    await canvas.scrollIntoViewIfNeeded();
  }
  async function season() {
    // The first order in each city requests one of each of the first two.
    const progress = ()=>page.locator('#progress').evaluate(el=>el.style.width);
    assert.equal(await progress(),'0%');
    await tap('#next');
    assert.equal((await state()).step,'season','empty order needs confirmation');
    assert.equal(await progress(),'0%');
    for (const [i,b] of (await page.locator('[data-ingredient]').all()).slice(0,2).entries()) {
      await b.tap();
      await canvas.scrollIntoViewIfNeeded();
      if(!i)await lateFinger();
      await stroke([[-.51,.65],[0,.65],[.46,.83]]);
      assert.equal(await progress(),(i+1)*50+'%');
      assert.equal(await page.locator('#wants .satisfied').count(),i+1);
    }
    await next('season');
  }
  const summary = {width,height,low,orders:[],errors};
  async function serve(city) {
    await shot(city+'-serve');
    await swipe(await arrow());
    await page.locator('.result-score').waitFor();
    const s = await state();
    assert.equal(s.history[0].accuracy,100);
    assert.ok(s.history[0].score>=80);
    assert.equal(s.webgl,low?1:2);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    summary.orders.push({city,score:s.history[0].score,accuracy:s.history[0].accuracy,webgl:s.webgl});
    await tap('#modal-actions .action-quiet');
  }
  async function enter(city) {
    await tap('button.city-enter[data-city="'+city+'"]');
    await page.waitForFunction(city=>window.Chengdu3D?.inspect().city===city &&
      document.getElementById('loading').hidden && document.getElementById('lobby').hidden,city);
    await canvas.scrollIntoViewIfNeeded();
  }
  try {
    await page.goto(origin+'/');
    await tap('#new-menu');
    await enter('tianjin');
    await lateFinger();
    const rows = [];
    for(let row=0;row<8;row++) for(let col=0;col<7;col++) {
      rows.push([(row%2?-1:1)*(-1.02+col*.34),-.24+.255*row]);
    }
    await stroke(rows);
    await next('spread');
    for (const kind of ['egg','flip','glaze']) {
      await specialtyAction(kind,stroke,state);
      await next(kind);
    }
    await season();
    const [top] = await marks();
    assert.equal((await marks()).length,1,'only one finger is prompted');
    const bottom = {x:top.x,y:2*middle(await canvas.boundingBox()).y-top.y};
    await shot('fold');
    await swipe([top]);
    await swipe(line(top,{x:top.x,y:top.y-34}));
    await preview(top,bottom,'fold');
    await swipe(line(top,bottom),true);
    assert.equal((await state()).count,0,'tap, outward drag and cancel cannot fold');
    await swipe(line(top,bottom));
    assert.equal((await state()).count,1,'crossing the center counts exactly once');
    await swipe(line(top,bottom));
    assert.equal((await state()).count,1,'same edge cannot fold twice');
    await tap('#view');
    await canvas.scrollIntoViewIfNeeded();
    const [remaining] = await marks();
    await shot('rotated');
    await swipe(line(remaining,middle(await canvas.boundingBox()),1));
    await next('wrap');
    await serve('tianjin');
    await enter('liuzhou');
    if(low){
      await page.setViewportSize({width:height,height:width});
      await page.locator('.service-info #clock').waitFor();
      await page.waitForFunction(()=>{
        const hit=sel=>{
          const node=document.querySelector(sel),r=node.getBoundingClientRect();
          return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        };
        return hit('#stage-controls button')&&hit('.progress.heat');
      });
      await shot('landscape-heat');
    }
    await tap('#stage-controls button');
    // Locate the stop button before the target window. Resolving an animated
    // locator at the peak can delay an otherwise on-time touch by many frames.
    const stop = middle(await page.locator('#stage-controls button').boundingBox());
    await page.waitForFunction(()=>Chengdu3D.inspect().heatPoint>=.62);
    await page.touchscreen.tap(stop.x,stop.y);
    await next('heat');
    if(low){
      await page.setViewportSize({width,height});
      await page.locator('.ticket #clock').waitFor();
      await page.waitForFunction(()=>document.querySelector('#viewport').clientHeight>150);
    }
    const [start] = await marks(), center = middle(await canvas.boundingBox());
    await preview(start,{x:center.x,y:center.y+33},'pour');
    await swipe(line(center,start));
    await swipe(line(start,{x:start.x+40,y:start.y}));
    assert.equal((await state()).count,0,'reverse or horizontal swipe must not pour');
    await swipe(line({x:start.x+5,y:start.y-6},{x:center.x-4,y:center.y+13}));
    await next('pour');
    const button = page.locator('#stage-controls button');
    await button.scrollIntoViewIfNeeded();
    const from = middle(await button.boundingBox());
    const [plate] = await marks();
    const to = middle(await canvas.boundingBox());
    to.x += (to.x-plate.x)*.65;
    assert.ok(from.y<height && to.y>0);
    await shot('sides');
    await swipe(line(from,to),true);
    await swipe([from]);
    assert.equal((await state()).portions,0,'cancel or tap does not add a side');
    for(const [i,p] of [from,plate,from].entries()) {
      await swipe(line(p,to));
      assert.equal((await state()).portions,i+1,'button and plate can be interleaved');
    }
    await next('fill');
    const box = await canvas.boundingBox(), c = middle(box);
    const r = Math.min(box.width*.19,box.height*.22);
    const circle = a=>({x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r*.9});
    await swipe(Array.from({length:17},(_,i)=>circle(i*Math.PI/8)),true);
    assert.equal((await state()).count,0,'system cancellation restores previous oil progress');
    await swipe([0,1,0,1,0,1,0,1,0].map(circle));
    assert.equal((await state()).count,0,'rocking back and forth cannot complete the circle');
    if(low)await swipe(await arrow());
    else await swipe([circle(-.08),...Array.from({length:17},(_,i)=>circle(.09-i*Math.PI/8))]);
    await shot('oil');
    await next('drizzle');
    await season();
    await serve('liuzhou');
    assert.deepEqual(errors,[]);
    console.log('PASS',JSON.stringify(summary));
  } catch(error) {
    await shot('failure').catch(()=>{});
    throw error;
  } finally {
    fs.writeFileSync(path.join(out,width+'.json'),JSON.stringify(summary,null,2));
    await context.close();
  }
}
(async()=>{
  const browser = await chromium.launch({headless:true,timeout:120000,executablePath:process.env.CANTEEN_CHROMIUM,
    args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    await exercise(browser,390,844,false);
    await exercise(browser,320,568,true);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
