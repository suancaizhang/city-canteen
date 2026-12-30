// Quantities are per order. Repeated passes (glaze/flatten) can be made
// without lifting the finger, but must travel back across the work surface.
export const actionTargets = Object.freeze({
  egg: 1, flip: 1, glaze: 2, wrap: 2, toss: 3, pour: 1,
  flatten: 4, corners: 4, skewer: 3, pull: 1, drizzle: 1,
  pound: 8, squeeze: 3, lay: 1, split: 1, ice: 3
});

export const corners = [[-.66, -.66], [.66, -.66], [.66, .66], [-.66, .66]];
export const edges = [[0, -.75], [0, .75]];

function position(point) {
  // Reverse the logical coordinate projection used by the original recipes.
  return {x: (point.x - 180) * 1.03 / 100, z: (point.y - 145) * 1.03 / 65};
}

function record(food, stage) {
  stage.count++;
  food.actions[stage.kind] = stage.count;
}

// A finger may cross the target between two touch samples. Keep the hit,
// but only commit it on release so a cancelled drag cannot fold the food.
function crossesCenter(prev, x, z) {
  const a = position(prev);
  const dx = x - a.x, dz = z - a.z;
  const t = Math.max(0, Math.min(1, -(a.x * dx + a.z * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + t * dx, a.z + t * dz) < .48;
}

const degree = Math.PI / 180;
const gapDegrees = 24; // Original .42 radian allowance for the open guide and finger drift.

function arcDelta(from, to) {
  if (from === null) return null;
  let delta = to - from;
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta < -Math.PI) delta += 2 * Math.PI;
  return Math.abs(delta) <= Math.PI / 2 + .01 ? delta : null;
}

// One bit per degree, in twelve 30-degree groups per lap. Round endpoints, not
// each delta, so slow strokes and fast strokes cover the same sectors.
function coverArc(stage, start, sweep, base = stage) {
  const stirring = stage.kind === 'stir';
  const key = stirring ? 'stirArcs' : 'oilArcs';
  const from = Math.round(start / degree), to = Math.round((start + sweep) / degree);
  // Copy on write so a checkpoint can keep the old reference.
  const arcs = (base[key] || []).slice();
  let covered = Math.round(base.angle / degree);
  for (let i = 0; i < Math.abs(to - from); i++) {
    // A backwards step from 0 to -1 covers sector 359, not sector 0.
    const sector = ((to > from ? from + i : from - 1 - i) % 360 + 360) % 360;
    const bit = 1 << (sector % 30);
    let group = Math.floor(sector / 30);
    if (arcs[group] & bit) {
      // A small gap at a lift must not block the second lap. Leave the
      // missing degrees uncredited and allow each sector just one more pass.
      if (!stirring || covered < 360 - gapDegrees) continue;
      group += 12;
      if (arcs[group] & bit) continue;
    }
    arcs[group] |= bit;
    covered++;
  }
  stage[key] = arcs;
  stage.angle = covered * degree;
}

export function moveStir(food, stage, point) {
  if (stage.angle >= 4 * Math.PI) return;
  const {x, z} = position(point);
  // Keep the legacy 25..90 logical-pixel ring. Also accept the round bowl
  // on the work surface, where a little lateral drift can exceed 90 px.
  const logicalRadius = Math.hypot(point.x - 180, point.y - 145);
  const radius = Math.hypot(x, z);
  if (!(logicalRadius > 25 && logicalRadius < 90) && !(radius >= .28 && radius <= 1.12)) {
    stage.lastAngle = null;
    return;
  }
  const gesture = stage.gesture, angle = Math.atan2(z, x);
  const turn = arcDelta(stage.lastAngle, angle);
  stage.lastAngle = angle;
  if (turn === null) {
    gesture.origin = angle;
    gesture.base = {angle: stage.angle, stirArcs: stage.stirArcs};
    gesture.sweep = 0;
    return;
  }
  // Replay only the signed net arc against the pre-stroke mask. A
  // reversal can undo this stroke but never erases a previous one.
  gesture.sweep += turn;
  stage.direction = Math.sign(gesture.sweep);
  coverArc(stage, gesture.origin, gesture.sweep, gesture.base);
  if (stage.angle >= (720 - gapDegrees) * degree) stage.angle = 4 * Math.PI;
  food.mixed = stage.angle;
}

export function moveSpecialty(food, stage, point) {
  const {kind, gesture} = stage;
  if (stage.count >= actionTargets[kind]) return;
  const {x, z} = position(point);
  if (kind === 'wrap' || kind === 'corners' || kind === 'squeeze') {
    if (!gesture.reached) gesture.reached = crossesCenter(gesture.prev, x, z);
    return;
  }
  if (kind === 'drizzle') {
    const radius = Math.hypot(x, z);
    if (!(radius >= .16 && radius <= 1.42)) {
      stage.lastAngle = null;
      return;
    }
    const angle = Math.atan2(z, x);
    const trail = food.oilTrail;
    // Keep drops inside the rim and reserve trail space for unpainted areas.
    const r = Math.min(.89, radius), drop = {x:x*r/radius,z:z*r/radius};
    if (trail.length < 80 && !trail.some(p => Math.hypot(p.x-drop.x, p.z-drop.z) <= .09)) trail.push(drop);
    const turn = arcDelta(stage.lastAngle, angle);
    if (turn !== null) {
      coverArc(stage, stage.lastAngle, turn);
      if (stage.angle >= (360 - gapDegrees) * degree) record(food, stage);
    }
    stage.lastAngle = angle;
    return;
  }
  if (kind !== 'flatten' && kind !== 'glaze') return;
  const along = kind === 'flatten' ? z : x;
  const across = kind === 'flatten' ? x : z;
  if (Math.abs(across) > .88 || Math.abs(along) > 1.5 || Math.abs(along) < .44) return;
  const side = Math.sign(along);
  if (gesture.side && gesture.side !== side && stage.lastSide !== side) {
    record(food, stage);
    stage.lastSide = side;
  }
  gesture.side = side;
}

// A live guide and a pointer release must agree on when a motion counts.
// A positive result is the 1-based edge (or corner), or 1 for a swipe.
// Evaluating a preview never changes the recipe or consumes a gesture.
export function releaseTarget(food, stage, point) {
  const {kind, gesture} = stage;
  if (!gesture || stage.count >= actionTargets[kind]) return 0;
  const start = position(gesture.start);
  const end = position(point);
  const dx = end.x - start.x, dz = end.z - start.z;
  const tapped = Math.hypot(dx, dz) < .39;
  const vertical = Math.abs(dx) < .8 && Math.abs(start.x) < .83;
  let valid = false;
  switch (kind) {
    case 'egg':
    case 'ice':
      valid = tapped && Math.hypot(end.x, end.z) < .72;
      break;
    case 'pound':
      valid = tapped && Math.abs(end.z) < .67 && end.x * (stage.count % 2 ? 1 : -1) > .12;
      break;
    case 'wrap':
    case 'corners': {
      let index = -1;
      if (kind === 'wrap') {
        if (Math.abs(start.x) < .84 && Math.abs(start.z) > .3 && Math.abs(start.z) < 1.55 &&
            -Math.sign(start.z) * dz > .32 && Math.abs(dx) < Math.abs(dz) + .24) {
          index = start.z < 0 ? 0 : 1;
        }
      } else {
        if (-(start.x * dx + start.z * dz) <= .24 * Math.hypot(start.x, start.z)) return 0;
        index = corners.findIndex(([x, z]) => Math.hypot(start.x - x, start.z - z) < .57);
      }
      valid = index >= 0 && !food[kind].includes(index) && gesture.reached && Math.hypot(dx, dz) > .32;
      return valid ? index + 1 : 0;
    }
    case 'squeeze':
      valid = Math.abs(start.x) > .48 && gesture.reached && Math.abs(dx) > .4;
      break;
    case 'flip':
    case 'toss':
    case 'skewer':
      valid = vertical && start.z > -.2 && dz < -.78 && end.z < -.28;
      break;
    case 'split':
      valid = vertical && start.z < -.23 && dz > .74 && end.z > -.05;
      break;
    case 'pour':
      valid = vertical && start.z < .12 && dz > .52 && end.z > -.24 && Math.abs(dx) < dz;
      break;
    case 'lay':
    case 'pull':
      valid = start.x < -.36 && end.x > .36 && Math.abs(dz) < .75;
      break;
  }
  return valid ? 1 : 0;
}

export function endSpecialty(food, stage, point) {
  moveSpecialty(food, stage, point);
  const target = releaseTarget(food, stage, point);
  if (!target) return;
  if (stage.kind === 'wrap' || stage.kind === 'corners') food[stage.kind].push(target-1);
  record(food, stage);
}
