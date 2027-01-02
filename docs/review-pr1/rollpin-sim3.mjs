import * as T from '/home/ubuntu/city-canteen/node_modules/three/build/three.module.js';

function rollPin(pin, dx, dz) {
  const len = Math.hypot(dx, dz);
  if (len < .002) return false;
  pin.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2;
  pin.rotateOnAxis(new T.Vector3(1, 0, 0), len / .087);
  return true;
}
// suggested fix: heading on the outer group, spin on an inner group
function rollPinFixed(outer, inner, dx, dz) {
  const len = Math.hypot(dx, dz);
  if (len < .002) return false;
  outer.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2;
  inner.rotateOnAxis(new T.Vector3(1, 0, 0), len / .087);
  return true;
}
function sweepError(step, deltas) {
  const pin = new T.Group();
  const outer = new T.Group(), inner = new T.Group();
  outer.add(inner);
  let buggy = 0, fixed = 0;
  deltas.forEach(([dx, dz]) => {
    step(pin, dx, dz);
    pin.updateMatrixWorld(true);
    const axis = new T.Vector3(1, 0, 0).applyQuaternion(pin.quaternion);
    // angle between the barrel axis and the stroke direction: 90° = across it
    const stroke = new T.Vector3(dx, 0, dz).normalize();
    buggy = Math.max(buggy, Math.abs(axis.angleTo(stroke) * 180 / Math.PI - 90));
    rollPinFixed(outer, inner, dx, dz);
    outer.updateMatrixWorld(true);
    const axis2 = new T.Vector3(1, 0, 0).applyQuaternion(outer.quaternion.clone().multiply(inner.quaternion));
    fixed = Math.max(fixed, Math.abs(axis2.angleTo(stroke) * 180 / Math.PI - 90));
  });
  return [buggy, fixed];
}

const cases = {
  'straight along +X': Array.from({ length: 12 }, () => [.08, 0]),
  'straight diagonal': Array.from({ length: 12 }, () => [.076, .049]),
  'quarter-circle sweep': Array.from({ length: 16 }, (_, i) => {
    const t = i / 15 * Math.PI / 2;
    return [.09 * Math.cos(t), .09 * Math.sin(t)];
  }),
  'back and forth along X': [[.09, 0], [.09, 0], [.09, 0], [-.09, 0], [-.09, 0], [-.09, 0], [.09, 0], [.09, 0], [-.09, 0], [-.09, 0]],
  'jittery straight drag': (() => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 24 }, () => [.06 + (rnd() - .5) * .02, (rnd() - .5) * .02]);
  })(),
};
console.log('case                          max |axis-stroke-90°|  current   fixed');
for (const [name, deltas] of Object.entries(cases)) {
  const [buggy, fixed] = sweepError(rollPin, deltas);
  console.log(`${name.padEnd(30)} ${buggy.toFixed(1).padStart(8)}° ${fixed.toFixed(1).padStart(8)}°`);
}
