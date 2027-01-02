// Rolling-pin orientation test: drag a diagonal stroke, screenshot with the pin
// visible (S1) and after release (S2). The S1-S2 diff isolates the pin; the
// analyser compares its axis with three candidate screen angles:
//   worldX  = unrotated pin (broken wiring baseline)
//   drift   = old single-Euler math if it had been wired
//   across  = correct orientation (perpendicular to the stroke)
import { chromium } from '/tmp/shot/node_modules/playwright-core/index.mjs';
import { mkdirSync, writeFileSync } from 'fs';
import * as T from '/home/ubuntu/city-canteen/node_modules/three/build/three.module.js';

function buggyRollPin(pin, dx, dz) {
  const len = Math.hypot(dx, dz);
  if (len < .002) return false;
  pin.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2;
  pin.rotateOnAxis(new T.Vector3(1, 0, 0), len / .087);
  return true;
}
const label = process.argv[2] || 'run';
const out = `/tmp/review/fixes/${label}`;
mkdirSync(out, { recursive: true });
const base = 'http://127.0.0.1:58353/';
const P0 = [-.55, .40], P1 = [.55, .95], STEPS = 24;
const dx = (P1[0] - P0[0]) / STEPS, dz = (P1[1] - P0[1]) / STEPS;
const bugPin = new T.Group();
for (let i = 0; i < STEPS; i++) buggyRollPin(bugPin, dx, dz);
const drift = new T.Vector3(1, 0, 0).applyQuaternion(bugPin.quaternion).toArray();
const heading = -Math.atan2(dz, dx) + Math.PI / 2;
const across = [Math.cos(heading), 0, -Math.sin(heading)];

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', e => errors.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await p.goto(base, { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(3000);
await p.evaluate(() => { const b = document.querySelector('.city-enter[data-city="shanghai"]:not(:disabled)'); if (b) { b.scrollIntoView(); b.click(); } });
await p.waitForTimeout(5000);
await p.evaluate(() => { const b = [...document.querySelectorAll('#stage-controls button')].find(x => /面团|取/.test(x.textContent)); if (b) b.click(); });
await p.waitForTimeout(700);

const path = await p.evaluate(({ P0, P1 }) => [Chengdu3D.project(P0[0], P0[1]), Chengdu3D.project(P1[0], P1[1])], { P0, P1 });
async function dragPath() {
  await p.mouse.move(path[0].x, path[0].y);
  await p.mouse.down();
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS;
    await p.mouse.move(path[0].x + (path[1].x - path[0].x) * t, path[0].y + (path[1].y - path[0].y) * t);
    await p.waitForTimeout(20);
  }
}

await dragPath();
await p.waitForTimeout(150);
await p.screenshot({ path: `${out}/pin-S1.png` });
await p.mouse.up();
await p.waitForTimeout(950);
await p.screenshot({ path: `${out}/pin-S2.png` });

const meta = await p.evaluate(({ P1, drift, across }) => {
  const k = .6;
  const angleOf = a => {
    const s = Chengdu3D.project(P1[0] - a[0] * k, P1[1] - a[2] * k);
    const e = Chengdu3D.project(P1[0] + a[0] * k, P1[1] + a[2] * k);
    return Math.atan2(e.y - s.y, e.x - s.x) * 180 / Math.PI;
  };
  const c = Chengdu3D.project(P1[0], P1[1]);
  const s = Chengdu3D.project(P1[0] - across[0] * .6, P1[1] - across[2] * .6);
  const e = Chengdu3D.project(P1[0] + across[0] * .6, P1[1] + across[2] * .6);
  const stroke = Chengdu3D.project(-.55, .40);
  return {
    p1: [c.x, c.y], halfLenPx: Math.hypot(e.x - s.x, e.y - s.y) / 2,
    strokeAngle: Math.atan2(c.y - stroke.y, c.x - stroke.x) * 180 / Math.PI,
    worldX: angleOf([1, 0, 0]), drift: angleOf(drift), across: angleOf(across),
  };
}, { P1, drift, across });
writeFileSync(`${out}/pin-meta.json`, JSON.stringify(meta, null, 1));
console.log('meta', JSON.stringify(meta));

// Annotated record: same drag with reference lines drawn on top.
await p.evaluate(({ path, drift, across, P1 }) => {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999';
  const line = (a, b, color, w) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    const el = document.createElement('div');
    el.style.cssText = `position:fixed;left:${a.x}px;top:${a.y}px;width:${len}px;height:${w}px;background:${color};transform-origin:0 0;transform:rotate(${ang}deg)`;
    d.appendChild(el);
  };
  const cross = (c, color, r = 7) => {
    line({ x: c.x - r, y: c.y }, { x: c.x + r, y: c.y }, color, 2);
    line({ x: c.x, y: c.y - r }, { x: c.x, y: c.y + r }, color, 2);
  };
  line(path[0], path[1], 'rgba(255,0,0,.55)', 2);
  cross(path[0], 'rgba(255,0,0,.9)'); cross(path[1], 'rgba(255,0,0,.9)');
  const k = .6;
  const seg = a => [Chengdu3D.project(P1[0] + a[0] * k, P1[1] + a[2] * k), Chengdu3D.project(P1[0] - a[0] * k, P1[1] - a[2] * k)];
  line(...seg([1, 0, 0]), 'rgba(255,210,0,.95)', 3);   // world X (unrotated)
  line(...seg(drift), 'rgba(0,90,255,.9)', 3);         // old drift maths
  line(...seg(across), 'rgba(0,200,60,.9)', 3);        // correct across
  document.body.appendChild(d);
}, { path, drift, across, P1 });
await dragPath();
await p.waitForTimeout(150);
await p.screenshot({ path: `${out}/pin-annotated.png` });
await p.mouse.up();
console.log(JSON.stringify({ label, path, errors }));
await browser.close();
