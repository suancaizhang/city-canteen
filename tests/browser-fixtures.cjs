const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');

// The release has no server-side logic. Keep the browser's HTTP origin for
// same-origin behaviour, but never listen on a port or use the network.
const origin='http://127.0.0.1:58357';
async function mountPackage(context) {
  const root=path.resolve(process.env.CANTEEN_DIST || path.join(__dirname,'..','minitool-dist'));
  assert.ok(fs.existsSync(path.join(root,'index.html')),'Build the release first');
  const blocked=[];
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    const file=path.resolve(root,url.pathname.slice(1)||'index.html');
    if(url.origin!==origin || !file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      blocked.push(url.origin+url.pathname);
      return route.abort();
    }
    return route.fulfill({path:file,headers:{'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'"}});
  });
  return ()=>assert.deepEqual(blocked,[],'Unexpected request in the offline package');
}

async function tapHeat(page) {
  const button=page.locator('#stage-controls button').first();
  await button.tap();
  const r=await button.boundingBox();
  await page.waitForFunction(()=>Chengdu3D.inspect().heatPoint>=.62);
  await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  await page.waitForFunction(()=>Chengdu3D.inspect().ready);
}

async function tapFolds(page) {
  const dots=page.locator('#cooking-guide .fold-dot');
  await page.locator('#viewport canvas').scrollIntoViewIfNeeded();
  for(let n=6;n>0;n--){
    if(n<=4)await page.locator('#view').tap();
    assert.equal(await dots.count(),n);
    const dot=await dots.first().boundingBox();
    await page.touchscreen.tap(dot.x+dot.width/2,dot.y+dot.height/2);
    await page.waitForFunction(expected=>document.querySelectorAll('#cooking-guide .fold-dot').length===expected,n-1,{timeout:3500});
  }
}
module.exports={mountPackage,tapHeat,tapFolds,origin};
