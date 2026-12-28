const runtimeRoot=process.env.LOCALAPPDATA+'/OpenAI/Codex/runtimes/cua_node';
const path=require('node:path'),runtimeFS=require('node:fs');
const playwrightPath=process.env.CANTEEN_PLAYWRIGHT||runtimeFS.readdirSync(runtimeRoot).map(name=>path.join(runtimeRoot,name,'bin/node_modules/playwright')).find(name=>runtimeFS.existsSync(name));
const {chromium}=require(playwrightPath);
const assert=require('node:assert/strict'),fs=require('node:fs');
const {specialtyAction}=require('./specialty-actions.cjs');
const ids=process.env.CANTEEN_CITIES?process.env.CANTEEN_CITIES.split(','):['beijing','shanghai','guangzhou','chongqing','wuhan','chengdu','xian','changsha','zhangjiajie','hangzhou','tianjin','harbin','kashgar','zibo','liuzhou','shantou','dali','haikou'];
const low=process.env.CANTEEN_LOW==='1';
const shotPrefix=low?'low-':'';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CANTEEN_CHROMIUM||'C:/Users/home/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});let page;
try{
 const saves=new Map([['city-canteen.locale.v1',JSON.stringify({version:1,locale:'en'})]]),errors=[],external=[],results=[];
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 if(low)await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args);};});
 await context.exposeBinding('testStorage',(_,method,key,value)=>{if(method==='set')saves.set(key,value);return saves.get(key)||'';});
 await context.addInitScript(()=>{window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{getStorage:async({key})=>({errMsg:'getStorage:ok',data:await window.testStorage('get',key)}),setStorage:async({key,data})=>{await window.testStorage('set',key,data);return{errMsg:'setStorage:ok'};}}};Object.defineProperty(window,'localStorage',{get(){throw Error('Forbidden browser storage');}});Object.defineProperty(window,'sessionStorage',{get(){throw Error('Forbidden browser storage');}});});
 page=await context.newPage();const cd=await context.newCDPSession(page);page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:58357')&&!r.url().startsWith('data:'))external.push(r.url());});
 const info=()=>page.evaluate(()=>Chengdu3D.inspect());
 async function stroke(points){for(let i=0;i<points.length;i++){const q=await page.evaluate(([x,z,y])=>y==null?Chengdu3D.project(x,z):Chengdu3D.project(x,z,y),points[i]);await cd.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:q.x,y:q.y,id:1}]});}await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(350);}
 for(const id of ids){
  await page.goto('http://127.0.0.1:58357/?city='+id);await page.waitForFunction(()=>window.Chengdu3D);assert.equal((await info()).city,id);const meta=await page.evaluate(()=>KitchenData.cities.find(c=>c.id===Chengdu3D.inspect().city));
  await page.waitForFunction(()=>CanteenI18n.locale==='en');
  if(!low)await page.screenshot({path:'artifacts/'+id+'-en-start.png'});
  for(let stage=0;stage<meta.steps.length;stage++){
   const snapshot=await info();const kind=snapshot.step;await page.evaluate(async()=>{await CanteenI18n.setLocale('zh-CN');await CanteenI18n.setLocale('en');});const switched=await info();for(const key of ['step','index','coverage','cuts','portions','angle','count'])assert.equal(switched[key],snapshot[key],id+' locale preserves '+key);assert.deepEqual(switched.amounts,snapshot.amounts);
   await specialtyAction(kind,stroke,info);
   if(kind==='spread'){
    const passes=[];
    for(let row=0;row<=8;row++){
     const z=-.31+row*.24;
     const ends=row%2?[1.04,-1.04]:[-1.04,1.04];
     for(let index=0;index<=12;index++)passes.push([ends[0]+(ends[1]-ends[0])*index/12,z]);
    }
    await stroke(passes);
    assert.equal((await info()).coverage,1,id+' can coat the whole dish in one continuous gesture');
   }
   if(kind==='heat'){await page.locator('#stage-controls button').first().tap();await page.waitForFunction(()=>Chengdu3D.inspect().heatPoint>=.67);await page.locator('#stage-controls button').first().tap();}
   if(kind==='chop'){
    const center=await page.evaluate(()=>Chengdu3D.project(0,.65));
    const touch=async(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    await touch('touchStart',center.x,center.y);await touch('touchMove',center.x+22,center.y);await touch('touchEnd');
    assert.equal((await info()).cuts,0,id+' ignores a horizontal drag');
    await page.locator('#view').tap();
    const cut=await page.evaluate(()=>Chengdu3D.project(0,.65));
    await touch('touchStart',cut.x,cut.y-11);
    for(let index=0;index<6;index++)await touch('touchMove',cut.x+(index%2)*3,cut.y+(index%2?-11:11));
    await touch('touchEnd');
    assert.equal((await info()).cuts,6,id+' short alternating cuts in rotated view');
   }
   if(kind==='fill')for(let i=0;i<3;i++)await stroke([[-3,1.5,.35],[-2,1.2],[-1,.8],[0,.65]]);
   if(kind==='fold')for(const [x,y] of [[115,112],[180,94],[245,112],[245,175],[180,194],[115,175]])await stroke([[(x-180)/100*1.03,.65+(y-145)/65*1.03]]);
   if(kind==='roll')await stroke([[-.8,.65],[-.4,.65],[0,.65],[.4,.65],[.8,.65]]);
   if(kind==='season')for(const name of meta.addons.slice(0,2)){await page.locator('[data-ingredient="'+name+'"]').tap();await stroke([[-.5,.65],[-.25,.4],[0,.65],[.25,.8],[.5,.65]]);}
   if(kind==='stir'){const circle=[];for(let j=0;j<=125;j++){const a=j/125*Math.PI*4.7;circle.push([Math.cos(a)*.6,.65+Math.sin(a)*.85]);}await stroke(circle);}
   if(low){const current=await info();assert.ok(current.drawCalls<=50,id+' '+kind+' calls '+current.drawCalls);assert.ok(current.triangles<50000,id+' '+kind+' triangles '+current.triangles);}
   if(kind==='serve'){
    if(!low)await page.screenshot({path:'artifacts/'+id+'-mobile-cooked.png'});
    await stroke([[0,.65],[1,.8],[2,1.05],[3.05,1.05]]);
   }else{
    assert.equal((await info()).ready,true,id+' '+kind+' ready');
    const next=page.locator('#next');
    const expected=meta.steps[stage+1].kind;
    if(expected==='season'){
     // The device simulator sends a synthetic click after the touch pointer pair.
     await next.evaluate(button=>{
      const rect=button.getBoundingClientRect();
      const point={bubbles:true,cancelable:true,clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2};
      for(const type of ['pointerdown','pointerup']){
       button.dispatchEvent(new PointerEvent(type,{...point,pointerId:1,pointerType:'touch'}));
      }
      button.dispatchEvent(new MouseEvent('click',point));
     });
    }else{
     await next.tap();
    }
    assert.equal((await info()).step,expected,id+' one tap advances exactly one step');
   }
  }
  const state=await info(),result=state.history[0];assert.ok(result&&result.score>=80,id+' score');assert.equal(result.accuracy,100,id+' ingredients');assert.equal(result.mismatches.length,0);
  await page.getByRole('button',{name:await page.evaluate(city=>CanteenI18n.format('map.view',{city:CanteenI18n.text(city)}),meta.name),exact:true}).tap();await page.waitForFunction(()=>{const m=Chengdu3D.inspect().mapReplay;return m&&m.time>0;});
  await page.locator('.paper-play').tap();const samples=[];
  for(const time of [0,10,22,37,54]){await page.locator('.paper-progress').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},time);const beforeMap=(await info()).mapReplay;await page.evaluate(()=>CanteenI18n.setLocale('zh-CN'));await page.evaluate(()=>CanteenI18n.setLocale('en'));const m=(await info()).mapReplay;assert.equal(m.time,beforeMap.time);assert.equal(m.scene.city,id);assert.equal(m.failed,false);assert.equal(m.scene.cards,6);assert.ok(m.scene.drawCalls<=100,JSON.stringify(m));if(time===54)assert.equal(m.scene.raised,6);samples.push(m);if(time===22||time===54)await page.screenshot({path:'artifacts/'+shotPrefix+id+'-map-'+time+'.png'});}
  await page.getByRole('button',{name:'Back to kitchen',exact:true}).tap();assert.equal((await info()).history[0].score,result.score);assert.equal(await page.locator('canvas').count(),1);
  await page.getByRole('button',{name:'Back to Home',exact:true}).tap();assert.equal(await page.locator('[data-replay="'+id+'"]').count(),1);
  await page.locator('[data-city="'+id+'"]').tap();
  assert.equal(await page.locator('#order-number').innerText(),'02 / 04',id+' returns to the second order');
  assert.match(await page.locator('#clock').innerText(),/^14[0-5]s left$/);
  if(id==='wuhan'){
   await page.reload();await page.waitForFunction(()=>window.Chengdu3D);
   assert.equal(await page.locator('#order-number').innerText(),'02 / 04');
   assert.match(await page.locator('#clock').innerText(),/^14[0-5]s left$/);
   await page.locator('#home-nav').tap();await page.locator('[data-city="xian"]').tap();
   assert.equal(await page.locator('#clock').innerText(),'Practice · No time limit');
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(await page.evaluate(()=>CanteenI18n.missing()),[],id+' missing phrases');results.push({city:id,dish:meta.dish,result,samples,drawCalls:state.drawCalls,triangles:state.triangles});console.log('PASS',id,meta.dish,result.score);
 }
 assert.equal(saves.size,ids.length+1);await page.reload();await page.waitForFunction(()=>window.Chengdu3D);await page.locator('#home').tap();assert.equal(await page.getByRole('button',{name:/Replay the .* map/}).count(),ids.length);assert.equal(await page.locator('.lobby-card').count(),18);await page.screenshot({path:'artifacts/'+shotPrefix+'eighteen-cities-home.png',fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 fs.writeFileSync('artifacts/i18n-'+(low?'low-':'')+(ids.length===18?'eighteen':'new')+'-cities-qa.json',JSON.stringify({results,errors,external,persistedCities:saves.size-1,platformStorageStub:true},null,2));
}catch(e){console.log(await page?.evaluate(()=>window.Chengdu3D?.inspect()).catch(()=>({})));if(page)await page.screenshot({path:'artifacts/seven-cities-failure.png',fullPage:true});throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
