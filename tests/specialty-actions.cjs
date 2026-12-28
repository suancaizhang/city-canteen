// Use the public screen projection for both the simulator and touch suites.
const assert = require('node:assert/strict');

async function specialtyAction(kind, stroke, info) {
  const center = [0, .65];
  const left = [-.8, .65], right = [.8, .65];
  const top = [0, -.13], bottom = [0, 1.43];
  const up = [bottom, center, top], down = [top, center, bottom];
  const across = [left, center, right];
  const repeat = async (times, points) => {
    for (let index = 0; index < times; index++) await stroke(points);
  };
  switch (kind) {
    case 'egg': await stroke([center]); break;
    case 'ice': await repeat(3, [center]); break;
    case 'split':
    case 'pour': await stroke(down); break;
    case 'flip':
      await stroke(down);
      assert.equal((await info()).count, 0, 'wrong direction cannot flip');
      await stroke(up);
      break;
    case 'skewer':
    case 'toss': await repeat(3, up); break;
    case 'pull':
    case 'lay': await stroke(across); break;
    case 'glaze': await stroke([...across, center, left]); break;
    case 'flatten':
      await stroke([...down, center, top]);
      await stroke(down);
      await stroke(up);
      break;
    case 'wrap':
      await stroke([top, center]);
      await stroke([bottom, center]);
      break;
    case 'corners':
      await repeat(2, [[.66, 1.31], center]);
      assert.equal((await info()).count, 1, 'a corner folds only once');
      for (const corner of [[-.66, -.01], [.66, -.01], [-.66, 1.31]]) {
        await stroke([corner, center]);
      }
      break;
    case 'pound':
      await stroke([[.55, .65]]);
      assert.equal((await info()).count, 0, 'start on the left');
      for (let i = 0; i < 8; i++) await stroke([[i % 2 ? .55 : -.55, .65]]);
      break;
    case 'squeeze':
      for (const side of [left, right, left]) await stroke([side, center]);
      break;
    case 'drizzle':
      await stroke(Array.from({length: 32}, (_, i) => [
        Math.cos(i * .23) * .68, .65 + Math.sin(i * .23) * .68
      ]));
      break;
    default: return false;
  }
  assert.ok((await info()).ready, kind + ' completed via pointer input');
  return true;
}

module.exports = {specialtyAction};
