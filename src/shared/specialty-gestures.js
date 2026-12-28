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

export function moveSpecialty(food, stage, point) {
  const {kind, gesture} = stage;
  if (stage.count >= actionTargets[kind]) return;
  const {x, z} = position(point);
  if (kind === 'drizzle') {
    const radius = Math.hypot(x, z);
    if (radius < .22 || radius > 1.19) {
      stage.lastAngle = null;
      return;
    }
    const angle = Math.atan2(z, x);
    if (stage.lastAngle !== null) {
      const d = angle - stage.lastAngle;
      const turn = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(turn) < 1) {
        if (!stage.direction && Math.abs(turn) > .02) stage.direction = Math.sign(turn);
        stage.angle = Math.max(0, stage.angle + turn * stage.direction);
        if (stage.angle >= 2 * Math.PI - .12) record(food, stage);
      }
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

export function endSpecialty(food, stage, point) {
  const {kind, gesture} = stage;
  moveSpecialty(food, stage, point);
  if (stage.count >= actionTargets[kind]) return;
  const start = position(gesture.start);
  const end = position(point);
  const dx = end.x - start.x, dz = end.z - start.z;
  const nearCenter = Math.hypot(end.x, end.z) < .52;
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
      const targets = kind === 'wrap' ? edges : corners;
      const index = targets.findIndex(([x, z]) => Math.hypot(start.x - x, start.z - z) < .49);
      valid = index >= 0 && !food[kind].includes(index) && nearCenter && Math.hypot(dx, dz) > .37;
      if (valid) food[kind].push(index);
      break;
    }
    case 'squeeze':
      valid = Math.abs(start.x) > .48 && nearCenter && Math.abs(dx) > .4;
      break;
    case 'flip':
    case 'toss':
    case 'skewer':
      valid = vertical && start.z > -.2 && dz < -.78 && end.z < -.28;
      break;
    case 'split':
    case 'pour':
      valid = vertical && start.z < -.23 && dz > .74 && end.z > -.05;
      break;
    case 'lay':
    case 'pull':
      valid = start.x < -.36 && end.x > .36 && Math.abs(dz) < .75;
      break;
  }
  if (valid) record(food, stage);
}
