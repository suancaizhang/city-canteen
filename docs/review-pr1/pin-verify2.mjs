import { chromium } from '/tmp/shot/node_modules/playwright-core/index.mjs';
import { mkdirSync } from 'fs';
import * as T from '/home/ubuntu/city-canteen/node_modules/three/build/three.module.js';

function rollPin(pin, dx, dz) {
  const len = Math.hypot(dx, dz);
  if (len < .002) return false;
  pin.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2;
  pin.rotateOnAxis(new T.Vector3(1, 0, 0), len / .087);
  return true;
}
const P0 = [-.55, .40], P1 = [.55, .95], STEPS = 24;
const dx = (P1[0] - P0[0]) / STEPS, dz = (P1[1] - P0[1]) / STEPS;
const pin = new T.Group();
for (let i = 0; i < STEPS; i++) rollPin(pin, dx, dz);
const buggy = new T.Vector3(1, 0, 0).applyQuaternion(pin.quaternion);
const heading = -Math.atan2(dz, dx) + Math.PI / 2;
const across = new T.Vector3(Math.cos(heading), 0, -Math.sin(heading));

const exe = '/usr/bin/chromium', base = 'http://127.0.0.1:58353/', out = '/tmp/review/shots';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.goto(base, { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(3000);
await p.evaluate(() => { const b = document.querySelector('.city-enter[data-city="shanghai"]:not(:disabled)'); if (b) { b.scrollIntoView(); b.click(); } });
await p.waitForTimeout(5000);
await p.evaluate(() => { const b = [...document.querySelectorAll('#stage-controls button')].find(x => /面团|取/.test(x.textContent)); if (b) b.click(); });
await p.waitForTimeout(600);
const proj = pts => p.evaluate(list => list.map(([x, z]) => Chengdu3D.project(x, z)), pts);
const path = await proj([P0, P1]);
console.log('stroke on screen', JSON.stringify(path));
await p.evaluate(({ path, buggy, across, P1 }) => {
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
  line(path[0], path[1], 'rgba(255,0,0,.55)', 2);            // stroke path
  cross(path[0], 'rgba(255,0,0,.9)');
  cross(path[1], 'rgba(255,0,0,.9)');
  const k = .5;
  const seg = a => [Chengdu3D.project(P1[0] + a[0] * k, P1[1] + a[2] * k), Chengdu3D.project(P1[0] - a[0] * k, P1[1] - a[2] * k)];
  line(...seg(buggy), 'rgba(0,90,255,.9)', 3);                 // predicted (buggy) axis
  line(...seg(across), 'rgba(0,200,60,.9)', 3);                // correct across axis
  document.body.appendChild(d);
}, { path, buggy: buggy.toArray(), across: across.toArray(), P1 });
await p.mouse.move(path[0].x, path[0].y);
await p.mouse.down();
for (let i = 1; i <= STEPS; i++) {
  const t = i / STEPS;
  await p.mouse.move(path[0].x + (path[1].x - path[0].x) * t, path[0].y + (path[1].y - path[0].y) * t);
  await p.waitForTimeout(20);
}
await p.waitForTimeout(200);
await p.screenshot({ path: `${out}/pin-verify2-diagonal.png` });
const s = await p.evaluate(() => Chengdu3D.inspect());
console.log('inspect', JSON.stringify({ step: s.step, coverage: +s.coverage.toFixed(3) }));
await p.mouse.up();
await browser.close();
