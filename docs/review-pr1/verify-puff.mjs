// Flour-puff lifetime test, measured through draw calls instead of pixels:
// the sprite adds exactly one render call while it is alive and parented to
// the live scene. A city switch rebuilds the scene, so before the fix the
// sprite stayed parented to the discarded scene and stopped being drawn.
//   visit 1 (motion on)  -> delta_within must be 1  (control)
//   visit 2 (motion on, scene rebuilt in between) -> fixed: 1, buggy: 0
//   visit 3 (motion off) -> delta_within must be 0  (control)
import { chromium } from '/tmp/shot/node_modules/playwright-core/index.mjs';
import { mkdirSync, writeFileSync } from 'fs';

const label = process.argv[2] || 'run';
const out = `/tmp/review/fixes/${label}`;
mkdirSync(out, { recursive: true });
const base = 'http://127.0.0.1:58353/';

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', e => errors.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await p.goto(base, { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(3000);

async function enter(id) {
  await p.evaluate(id => { const b = document.querySelector(`.city-enter[data-city="${id}"]:not(:disabled)`); if (b) { b.scrollIntoView(); b.click(); } }, id);
  await p.waitForTimeout(5500);
}
async function load() {
  await p.evaluate(() => { const b = [...document.querySelectorAll('#stage-controls button')].find(x => /面团|取/.test(x.textContent)); if (b) b.click(); });
  await p.waitForTimeout(700);
}
async function home() {
  await p.evaluate(() => { const b = document.querySelector('#pause'); if (b) b.click(); });
  await p.waitForTimeout(700);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#modal-actions button')].find(x => /返回首页|首页/.test(x.textContent)); if (b) b.click(); });
  await p.waitForTimeout(1600);
}
const inspect = () => p.evaluate(() => { const i = Chengdu3D.inspect(); return { calls: i.drawCalls, q: i.quality, motion: i.motionEnabled, step: i.step }; });
// SwiftShader drops the quality tier after ~35 slow frames (the puff needs
// quality 1). Force it back right before each probe and measure within ~2.5s.
async function ensureQuality() {
  if (!(await inspect()).q) {
    await p.evaluate(() => { const b = document.querySelector('#quality'); if (b) b.click(); });
    await p.waitForTimeout(150);
  }
  return (await inspect()).q;
}

const P0 = [-.2, .6], P1 = [.3, .6], STEPS = 10;
async function puffProbe(file) {
  const a = await p.evaluate(([x, z]) => Chengdu3D.project(x, z), P0);
  const b = await p.evaluate(([x, z]) => Chengdu3D.project(x, z), P1);
  const mid = [], step = { x: (b.x - a.x) / STEPS, y: (b.y - a.y) / STEPS };
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  for (let i = 1; i <= STEPS; i++) {
    await p.mouse.move(a.x + step.x * i, a.y + step.y * i);
    await p.waitForTimeout(24);
    if (i >= 4) mid.push((await inspect()).calls);
  }
  mid.push((await inspect()).calls);
  // The puff lives ~0.55s; at SwiftShader frame rates it can expire before the
  // last sample, so the stroke's peak call count is the reliable signal.
  const callsMid = Math.max(...mid);
  await p.screenshot({ path: file });
  // let the puff expire, then nudge backwards (already-painted cells, no new
  // puff) to force a fresh render without the sprite.
  await p.waitForTimeout(900);
  await p.mouse.move(b.x - step.x * 0.6, b.y - step.y * 0.6);
  await p.waitForTimeout(250);
  const callsLate = (await inspect()).calls;
  await p.mouse.up();
  await p.waitForTimeout(220);
  return { callsMid, callsLate, delta: callsMid - callsLate, midSamples: mid };
}

// visit 1: motion on (control for the probe itself)
await enter('shanghai'); await load();
await ensureQuality();
const v1 = await puffProbe(`${out}/puff-A.png`);
const i1 = await inspect();

// round trip through another city so the next visit rebuilds the scene
await home(); await enter('beijing'); await home();
// visit 2: motion on, scene rebuilt -> the fix must keep the puff alive
await enter('shanghai'); await load();
await ensureQuality();
const v2 = await puffProbe(`${out}/puff-C.png`);
const i2 = await inspect();

// round trip again, visit 3: motion off (control: no puff at all)
await home(); await enter('beijing'); await home();
await enter('shanghai');
await p.evaluate(() => { const b = document.querySelector('#motion'); if (b) b.click(); });
await load();
await ensureQuality();
const v3 = await puffProbe(`${out}/puff-B.png`);
const i3 = await inspect();

const res = {
  label,
  visit1_motion_on: { ...v1, quality: i1.q, motion: i1.motion, step: i1.step },
  visit2_motion_on_rebuilt: { ...v2, quality: i2.q, motion: i2.motion, step: i2.step },
  visit3_motion_off: { ...v3, quality: i3.q, motion: i3.motion, step: i3.step },
  errors,
};
writeFileSync(`${out}/puff-meta.json`, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
await browser.close();
