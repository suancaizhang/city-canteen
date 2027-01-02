import { chromium } from '/tmp/shot/node_modules/playwright-core/index.mjs';
const exe = '/usr/bin/chromium', base = 'http://127.0.0.1:58353/';
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.goto(base, { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(3000);
await p.evaluate(() => { const b = document.querySelector('.city-enter[data-city="shanghai"]:not(:disabled)'); if (b) { b.scrollIntoView(); b.click(); } });
await p.waitForTimeout(5000);
await p.evaluate(() => { const b = [...document.querySelectorAll('#stage-controls button')].find(x => /面团|取/.test(x.textContent)); if (b) b.click(); });
await p.waitForTimeout(600);
const geo = await p.evaluate(() => { const c = Chengdu3D.project(0, .65); return { c }; });
const cx = geo.c.x, cy = geo.c.y;
const R = 120;
async function stroke(dy) {
  await p.mouse.move(cx - R, cy + dy);
  await p.mouse.down();
  for (let i = 0; i <= 8; i++) await p.mouse.move(cx - R + (2 * R) * i / 8, cy + dy, { steps: 2 });
  await p.mouse.up();
  await p.waitForTimeout(120);
}
const cls = () => p.evaluate(() => document.querySelector('.progress').className + ' | ' + document.body.dataset.step);
for (let i = 0; i < 6; i++) {
  await stroke((i - 2.5) * 34);
  const s = await p.evaluate(() => Chengdu3D.inspect());
  console.log(`stroke ${i}: coverage ${s.coverage.toFixed(3)} ready ${s.ready} progress="${await cls()}"`);
  if (s.ready) break;
}
await p.waitForTimeout(300);
console.log('after spread ready   ->', await cls());
await p.screenshot({ path: '/tmp/review/shots/ready-spread.png' });
// advance to the next step and inspect the progress element class again
await p.evaluate(() => { const b = document.querySelector('#next'); if (!b.disabled) b.click(); });
await p.waitForTimeout(900);
console.log('on next step         ->', await cls());
await p.screenshot({ path: '/tmp/review/shots/ready-next-step.png' });
await browser.close();
