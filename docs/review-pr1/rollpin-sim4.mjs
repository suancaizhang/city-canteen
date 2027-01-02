import * as T from '/home/ubuntu/city-canteen/node_modules/three/build/three.module.js';

function rollPin(pin, dx, dz) {
  const len = Math.hypot(dx, dz);
  if (len < .002) return false;
  pin.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2;
  pin.rotateOnAxis(new T.Vector3(1, 0, 0), len / .087);
  return true;
}
function report(name, deltas) {
  const pin = new T.Group();
  console.log('\n== ' + name);
  deltas.forEach(([dx, dz], i) => {
    rollPin(pin, dx, dz);
    const axis = new T.Vector3(1, 0, 0).applyQuaternion(pin.quaternion);
    const stroke = new T.Vector3(dx, 0, dz).normalize();
    // azimuth: 0° = perfectly across the stroke, growing as the pin swings
    const azimuth = Math.abs(axis.angleTo(stroke) * 180 / Math.PI - 90);
    // tilt: how far the barrel lifts out of the board plane
    const tilt = Math.asin(Math.min(1, Math.abs(axis.y))) * 180 / Math.PI;
    if (i % 3 === 0 || i === deltas.length - 1)
      console.log(`  step ${String(i + 1).padStart(2)}  swing ${azimuth.toFixed(1).padStart(5)}°  tilt ${tilt.toFixed(1).padStart(5)}°`);
  });
}
report('straight diagonal drag (12 steps)', Array.from({ length: 12 }, () => [.076, .049]));
report('quarter-circle sweep (16 steps)', Array.from({ length: 16 }, (_, i) => {
  const t = i / 15 * Math.PI / 2;
  return [.09 * Math.cos(t), .09 * Math.sin(t)];
}));
report('long straight drag along +Z (12 steps)', Array.from({ length: 12 }, () => [0, .09]));
