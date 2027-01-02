// Simulate the drag checkpoint / cancel logic exactly as written in
// src/main.js (beginDrag snapshot + cancelStroke restore) to check whether a
// cancelled stroke leaves the brush grid mutated.
function makeStage() {
  return { kind: 'spread', count: 0, coverage: 0, gesture: null, message: '' };
}
const st = makeStage();
// first stroke: build the brush grid
st.brush = [];
for (let i = 0; i < 20; i++) st.brush.push({ x: i, z: 0, painted: false });
st.brush[0].painted = true;
st.coverage = 1 / 20;

// --- beginDrag snapshot (exact copy of the PR code) ---
const saved = { ...st };
if (st.brush) saved.brush = st.brush.map(cell => ({ ...cell }));
saved._full = { ...st };
const checkpoint = { stage: saved };

// --- the stroke: brushSegment mutates the LIVE cells in place ---
for (let i = 5; i < 10; i++) st.brush[i].painted = true;
st.coverage = 6 / 20;

// --- cancelStroke (exact copy of the PR code) ---
let restored = checkpoint.stage;
if (restored._full) Object.assign(restored, restored._full);

const paintedAfter = restored.brush.filter(c => c.painted).length;
console.log('coverage restored to', restored.coverage, '(expected', 1 / 20 + ')');
console.log('painted cells after cancel:', paintedAfter, '(expected 1)');
console.log('same array as live brush?', restored.brush === st.brush);
console.log(paintedAfter === 1 ? 'PASS: brush rolled back' : 'BUG: cancelled stroke left cells painted');

// --- what the next stroke can achieve ---
let added = 0;
for (const cell of restored.brush) {
  if (cell.painted) continue;   // brushSegment skips painted cells
  if (added < 5) { cell.painted = true; added++; }
}
console.log('next stroke adds', added, 'cells; max reachable coverage now',
  restored.brush.filter(c => c.painted).length / restored.brush.length);

// --- nested _full growth check ---
let chain = restored, depth = 0;
while (chain && chain._full) { chain = chain._full; depth++; }
console.log('nested _full depth after 1 cancel:', depth);
