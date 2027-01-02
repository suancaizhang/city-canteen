// Behavioural test: a cancelled stroke must not burn brush cells.
// Stroke A (committed) -> stroke B (cancelled via pointercancel) -> stroke B again.
// Fixed build: the redraw adds the same coverage the cancelled stroke added.
// Buggy build: the redraw adds almost nothing (cells were left painted).
import { chromium } from '/tmp/shot/node_modules/playwright-core/index.mjs';
import { mkdirSync } from 'fs';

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
await p.evaluate(() => { window.addEventListener('pointerdown', e => { window.__pid = e.pointerId; }, true); });
await p.evaluate(() => { const b = document.querySelector('.city-enter[data-city="shanghai"]:not(:disabled)'); if (b) { b.scrollIntoView(); b.click(); } });
await p.waitForTimeout(5000);
await p.evaluate(() => { const b = [...document.querySelectorAll('#stage-controls button')].find(x => /面团|取/.test(x.textContent)); if (b) b.click(); });
await p.waitForTimeout(700);

const proj = (x, z) => p.evaluate(([x, z]) => Chengdu3D.project(x, z), [x, z]);
async function dragWorld(from, to, steps, release) {
  const a = await proj(from[0], from[1]), b = await proj(to[0], to[1]);
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await p.mouse.move(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    await p.waitForTimeout(22);
  }
  if (release) { await p.mouse.up(); await p.waitForTimeout(200); }
}
const cov = async () => (await p.evaluate(() => Chengdu3D.inspect())).coverage;
const stepKind = async () => (await p.evaluate(() => Chengdu3D.inspect())).step;

const A = [-0.55, 0.32], B = [-0.12, 0.32];   // committed stroke, upper-left band
const C = [0.12, 0.88], D = [0.52, 0.88];     // stroke that will be cancelled

await dragWorld(A, B, 8, true);
const c1 = await cov();

await dragWorld(C, D, 8, false);              // hold, do not release
const c2 = await cov();

const pid = await p.evaluate(() => window.__pid);
await p.evaluate(pid => {
  window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: pid, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true, clientX: 640, clientY: 400 }));
}, pid);
await p.waitForTimeout(320);
const c3 = await cov();
await p.mouse.up();                            // no-op for the game, resets the device
await p.waitForTimeout(250);

await dragWorld(C, D, 8, true);                // redraw the same path
const c4 = await cov();

const res = {
  label,
  c1_committed: +c1.toFixed(4),
  c2_cancelled_stroke: +c2.toFixed(4),
  c3_after_cancel: +c3.toFixed(4),
  c4_after_redraw: +c4.toFixed(4),
  rollback_ok: Math.abs(c3 - c1) < 0.004,
  redraw_gain: +(c4 - c3).toFixed(4),
  cancelled_gain: +(c2 - c1).toFixed(4),
  step: await stepKind(),
  errors,
};
res.redraw_ratio = +(res.redraw_gain / Math.max(1e-6, res.cancelled_gain)).toFixed(3);
console.log(JSON.stringify(res, null, 1));
await p.screenshot({ path: `${out}/brush.png` });
await browser.close();
