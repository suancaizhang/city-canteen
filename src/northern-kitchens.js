import * as T from 'three';

const turn = Math.PI * 2;

function lathe(profile, sides = 40) {
  return new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides);
}

function haiheStall({box, cylinder, torus, cream, dark, wood, accent}) {
  const red = '#b74330', river = '#56939b', gold = '#efae4a';
  // The wheel straddles the bridge. Keep the cabins upright around its rim.
  const cx = -3.76, cy = 1.49;
  box(2.32, .6, .1, river, cx, .27, -2.82);
  for (const x of [cx - .65, cx + .65]) box(.14, .52, .18, cream, x, .28, -2.59);
  box(2.32, .13, .32, red, cx, .56, -2.6);
  torus(.85, .045, cream, cx, cy, -2.66).rotation.x = 0;
  for (let i = 0; i < 12; i++) {
    const a = turn * i / 12, x = cx + .85 * Math.cos(a), y = cy + .85 * Math.sin(a);
    if (i < 6) box(1.66, .025, .03, cream, cx, cy, -2.66).rotation.z = a;
    box(.155, .14, .14, red, x, y, -2.57);
    box(.126, .06, .02, cream, x, y + .016, -2.49);
  }
  for (const side of [-1, 1]) {
    box(.087, 1.08, .1, dark, cx + side * .29, 1.05, -2.42).rotation.z = side * .58;
  }
  cylinder(.12, .12, .1, gold, cx, cy, -2.34).rotation.x = Math.PI / 2;

  // Striped canvas, bamboo steamers and a pot of paired breakfast fritters.
  box(2.15, 1.92, .08, dark, 3.76, .98, -2.83);
  box(2.26, .12, .64, wood, 3.76, .52, -2.56);
  for (const x of [2.73, 4.79]) box(.11, 2, .12, wood, x, 1, -2.43);
  for (let i = 0; i < 9; i++) {
    const x = 2.68 + i * .27, color = i % 2 ? cream : red;
    box(.27, .08, .91, color, x, 2.04, -2.49).rotation.x = .34;
    cylinder(.135, .135, .08, color, x, 1.86, -2.07).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 3; i++) {
    cylinder(.41, .39, .21, gold, 3.3, .69 + i * .22, -2.48);
    cylinder(.42, .42, .04, accent, 3.3, .78 + i * .22, -2.48);
  }
  box(.21, .075, .075, wood, 3.3, 1.27, -2.48);
  cylinder(.28, .21, .42, cream, 4.26, .79, -2.5);
  for (const side of [-1, 1]) {
    for (const dx of [-.056, .056]) {
      cylinder(.06, .054, .68, gold, 4.26 + side * .15 + dx, 1.24, -2.5).rotation.z = -side * .21;
    }
  }
}

function snowyStreet({mesh, mat, box, cylinder, dark, accent}) {
  const snow = '#edf7ff', ice = '#85b5cd', roof = '#276063', glow = '#ffbd54';
  for (const x of [-3.77, 3.77]) {
    box(2.3, 2.1, .08, ice, x, 1.02, -2.85);
    box(2.32, .15, .65, snow, x, .14, -2.57);
  }
  function windowArch(x, y, z) {
    box(.24, .43, .07, glow, x, y, z);
    cylinder(.12, .12, .07, glow, x, y + .21, z).rotation.x = Math.PI / 2;
    box(.035, .56, .08, dark, x, y + .06, z + .015);
    box(.34, .065, .14, snow, x, y - .22, z);
  }
  // Copper onion dome, flanking towers and a snow-capped brick drum.
  for (const side of [-1, 0, 1]) {
    const x = -3.77 + side * .73, z = side ? -2.65 : -2.48;
    const height = side ? .93 : 1.53, radius = side ? .24 : .49;
    cylinder(radius, radius, height, accent, x, height / 2, z);
    cylinder(radius + .05, radius + .06, .095, snow, x, height, z);
    const dome = mesh(lathe([[0,0],[.92,0],[1.08,.39],[1,.78],[.68,1.08],
      [.22,1.43],[.045,1.78],[0,1.81]], 20), mat(roof), x, height + .05, z);
    dome.scale.setScalar(radius);
    cylinder(.029, .029, .23, glow, x, height + radius * 1.8 + .1, z);
    windowArch(x, height - .43, z + radius);
  }
  box(1.97, 1.21, .15, accent, 3.8, .74, -2.69);
  box(2.07, .13, .32, snow, 3.8, 1.38, -2.65);
  for (const x of [3.06, 3.57, 4.08, 4.59]) windowArch(x, .82, -2.58);
  for (const [x, size] of [[4.43, 1], [3.88, .65]]) {
    for (let i = 0; i < 3; i++) {
      const r = (.47 - .095 * i) * size, y = .22 + (.4 + .42 * i) * size;
      cylinder(0, r, .89 * size, roof, x, y, -2.25);
      cylinder(0, .96 * r, .82 * size, snow, x, y + .13 * size, -2.25);
    }
  }
  cylinder(.038, .067, 1.26, dark, 3.18, .8, -2.22);
  cylinder(.17, .11, .35, glow, 3.18, 1.54, -2.22);
  cylinder(.04, .24, .16, dark, 3.18, 1.79, -2.22);
  cylinder(0, .21, .15, snow, 3.18, 1.85, -2.22);
}

function enamelPlate(h, top, rim) {
  const plate = new T.Group();
  h.bowl.add(plate);
  const profile = [[0,0],[.59,0],[.62,top-.16],[1.04,top-.07],[1.24,top+.03],
    [1.23,top+.08],[1.16,top+.065],[1.02,top],[0,top]];
  h.mesh(lathe(profile), h.mat(h.cream, .3), 0, 0, 0, plate, false);
  h.torus(1.215, .022, rim, 0, top + .074, 0, plate, false);
  return plate;
}

// Reuse one instance buffer per shape, including per-piece colours.
function batch(h, geometry, capacity, roughness) {
  const material = new T.MeshStandardMaterial({roughness, vertexColors:geometry.hasAttribute('color')});
  const layer = h.instances(geometry, material, capacity, h.bowl);
  const tint = new T.Color();
  let count = 0;
  function add(color, x, y, z, width, height, depth, angle = 0) {
    h.setInstance(layer, count, x, y, z, width, height, depth, angle);
    layer.setColorAt(count, tint.set(color));
    count++;
  }
  function finish() {
    layer.count = count;
    layer.visible = count > 0;
    if (count) {
      layer.instanceMatrix.needsUpdate = true;
      layer.instanceColor.needsUpdate = true;
    }
    count = 0;
  }
  return {add, finish};
}

function batterBrush(h, color, heightAt) {
  const marks = h.instances(new T.SphereGeometry(1, 8, 3), h.mat(color, .51), 900, h.bowl);
  marks.castShadow = false;
  let previous;
  return function paint(traces) {
    const count = traces ? Math.min(traces.length, marks.instanceMatrix.count) : 0;
    const start = previous === traces ? marks.count : 0;
    marks.visible = count > 0;
    for (let i = start; i < count; i++) {
      const p = traces[i];
      const x = (p.x - 180) * 1.03 / 100, z = (p.y - 145) * 1.03 / 65;
      h.setInstance(marks, i, x, heightAt(x, z), z, .145, .028, .13, -(p.angle || 0));
    }
    if (count > start) marks.instanceMatrix.needsUpdate = true;
    marks.count = count;
    previous = traces;
  };
}

const foldLine = .46;

// Cut one disc along two chords so either flap can fold over first.
function pancakeSection(cap) {
  const radius = 1.05, angle = Math.asin(foldLine / radius);
  const outline = new T.Shape();
  if (cap) {
    outline.absarc(0, 0, radius, angle, Math.PI - angle);
  } else {
    outline.absarc(0, 0, radius, -angle, angle);
    outline.absarc(0, 0, radius, Math.PI - angle, Math.PI + angle);
  }
  outline.closePath();
  return new T.ExtrudeGeometry(outline, {depth:.045, bevelEnabled:false, curveSegments:12})
    .rotateX(Math.PI / 2);
}

function friedCracker() {
  const sheet = new T.Shape();
  sheet.moveTo(-1, -.27);
  sheet.lineTo(.97, -.31);
  sheet.lineTo(1.02, .26);
  sheet.lineTo(-.98, .3);
  sheet.closePath();
  for (let i = -3; i <= 3; i++) {
    const slit = new T.Path();
    slit.absellipse(i * .27, 0, .042, .165, 0, turn, false, -.32);
    sheet.holes.push(slit);
  }
  return new T.ExtrudeGeometry(sheet, {depth:.035, bevelEnabled:false, curveSegments:5})
    .rotateX(Math.PI / 2);
}

function jianbing(h) {
  const griddle = new T.Group();
  h.bowl.add(griddle);
  h.cylinder(.95, .87, .34, h.accent, 0, .17, 0, griddle, false);
  h.cylinder(1.2, 1.12, .17, h.mat('#343333', .55, .3), 0, .425, 0, griddle, false);
  h.torus(1.167, .025, '#8c7966', 0, .51, 0, griddle, false);
  const plate = enamelPlate(h, .51, h.accent);
  const batter = '#e4cb84', paint = batterBrush(h, batter, () => .533);
  const cake = new T.Group();
  h.bowl.add(cake);
  const pale = h.mat('#cfa953'), toasted = h.mat('#da923c');
  const eggSides = [h.mat('#e7ad49'), h.mat('#f4c65f')];
  const middle = h.mesh(pancakeSection(false), pale, 0, .555, 0, cake, false);
  const cap = pancakeSection(true);
  const edges = [-1, 1].map(() => h.mesh(cap, pale, 0, .555, 0, cake, false));
  const crisp = h.mesh(friedCracker(), h.mat('#e48a21'), 0, .6, 0, cake, false);
  const dots = batch(h, new T.SphereGeometry(1, 14, 6), 100, .49);

  return function update(s, st) {
    const food = s.food, actions = food.actions || {}, folds = food.wrap || [];
    const spreading = st.kind === 'spread';
    griddle.visible = st.kind !== 'serve';
    plate.visible = !griddle.visible;
    cake.visible = !spreading;
    paint(spreading && food.traces);
    if (spreading) {
      dots.add(batter, 0, .535, 0, .4, .032, .37);
      dots.add(batter, -.25, .53, .1, .24, .026, .19);
      dots.add(batter, .28, .53, -.12, .18, .026, .17);
      dots.add('#fff1bf', -.12, .565, .06, .093, .004, .033, .63);
      for (let i = 1; i <= 9; i++) {
        const a = i * 2.4, r = Math.sqrt(i) * .1;
        dots.add('#b69a5c', r * Math.cos(a), .56, r * Math.sin(a), .016, .008, .014);
      }
      dots.finish();
      return;
    }

    middle.material = actions.flip ? toasted : pale;
    edges.forEach((edge, i) => {
      const order = folds.indexOf(i), folded = order >= 0, side = i ? 1 : -1;
      const outward = i === 0 ? Math.PI : 0;
      edge.rotation.y = folded ? Math.PI - outward : outward;
      edge.position.z = folded ? side * 2 * foldLine : 0;
      edge.position.y = folded ? .622 + order * .024 : .555;
      edge.material = folded ? eggSides[order] : middle.material;
    });
    for (let i = 0; i < 62; i++) {
      const a = i * 2.4 + .16 * Math.sin(i), r = Math.sqrt(i / 62), x = r * Math.cos(a);
      let z = r * Math.sin(a), y = .555;
      if (Math.abs(z) > foldLine) {
        const edge = edges[z < 0 ? 0 : 1];
        if (edge.position.z) z = edge.position.z - z;
        y = edge.position.y;
      }
      const size = .014 + .045 * Math.sin(i * .79) ** 2;
      dots.add(actions.flip ? '#a15724' : '#a27537', x, y, z, size, .006, size * .66, a);
    }
    if (actions.egg && !actions.flip) {
      dots.add('#fff8dc', 0, .562, 0, .56, .03, .45, -.38);
      dots.add('#fff8dc', -.2, .56, .16, .33, .027, .34);
      dots.add('#fff8dc', .25, .56, .14, .36, .028, .24);
      dots.add('#f5940d', 0, .584, 0, .235, .083, .235);
      dots.add('#fff2ad', -.081, .659, .024, .046, .01, .027, .7);
    }
    for (let i = 0; i < (actions.glaze || 0) * 3; i++) {
      const z = (i - 2.5) * .126, angle = .036 * Math.sin(i);
      dots.add(i % 2 ? '#783018' : '#8b371b', .07 * Math.cos(i), .56, z, .78, .015, .135, angle);
      dots.add('#af5023', .24 * Math.sin(i), .574, z, .32, .003, .012, angle);
    }
    crisp.visible = st.kind === 'wrap' || st.kind === 'serve';
    if (crisp.visible) {
      for (let i = 0; i < 16; i++) {
        dots.add('#fcb748', (i % 8 - 3.5) * .26, .599, i < 8 ? -.16 : .16, .068, .017, .044, i);
      }
    }
    dots.finish();
  };
}

// Bake the marbling and the blistered crust into the two shared slice shapes.
function porkGeometry(battered) {
  const geometry = new T.BoxGeometry(1, 1, 1, 10, 4, 16);
  const p = geometry.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const tint = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const width = 1 - .67 * z*z - .42 * y*y;
    const depth = 1 - .57 * x*x - .32 * y*y;
    if (battered) {
      // Sample by position so the two faces sharing an edge stay joined.
      const grain = 103 * Math.sin(47 * x + 83 * z);
      const light = grain - Math.floor(grain);
      const ripple = 2 * light - 1;
      const edge = 1 - 1.15 * (x*x + z*z);
      tint.setRGB(.47 + .53 * light, .22 + .78 * light, .1 + .9 * light).multiplyScalar(edge);
      p.setXYZ(i, x * (width + .07 * ripple) + .12 * z,
        y * (1 - .6 * (x*x + z*z) + .26 * ripple) + .42 * (z*z - x*x),
        z * (depth + .065 * ripple));
    } else {
      const vein = z === -.25 || (z === .125 && x < .16);
      tint.set(vein ? '#f6ab8b' : '#cc5548');
      const wave = .019 * Math.sin(7 * x + 11 * z);
      p.setXYZ(i, x * width, y * (1 - .47 * (x*x + z*z)), z * depth + wave);
    }
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  geometry.setAttribute('color', colors);
  geometry.computeVertexNormals();
  return geometry;
}

function cutLoin(raw, cuts) {
  // Each stroke separates one strip and shortens the remaining piece.
  for (let i = 0; i <= cuts; i++) {
    const units = i === cuts ? 7 - cuts : 1;
    const x = (i + units / 2 - 3.5) * .29;
    raw.add('#ffffff', x, .465, 0, units * .29 - .024, .28, 1.24);
  }
}

function sliceLayout(toss) {
  const slices = [];
  for (let i = 0; i < 7; i++) {
    const a = i * turn / 6 + toss * .48;
    const r = i === 0 ? 0 : .64 + .055 * Math.sin(i * 4 + toss);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const angle = -a + .53 * Math.sin(3.5 * i + 1.74 * toss);
    const y = .48 + ((i + toss) % 3) * .022;
    const width = i === 0 ? .69 : .53 + .057 * Math.cos(i);
    slices.push({x, y, z, angle, width});
  }
  return slices;
}

// Starch lands on the plate in the gaps between the seven slices.
function starchHeight(slices, x, z) {
  for (const slice of slices) {
    const dx = x - slice.x, dz = z - slice.z;
    const cos = Math.cos(slice.angle), sin = Math.sin(slice.angle);
    const u = (dx * cos - dz * sin) / slice.width;
    const v = (dx * sin + dz * cos) / .88;
    const radius = u*u + v*v;
    if (radius < .26) return .58 - radius * .07;
  }
  return .407;
}

function guobaorou(h) {
  const board = new T.Group(), wok = new T.Group();
  h.bowl.add(board, wok);
  h.box(2.48, .28, 2.07, h.wood, 0, .14, 0, board, false);
  h.box(2.47, .05, 2.06, '#d4a673', 0, .305, 0, board, false);
  const plate = enamelPlate(h, .395, '#28677b');
  const iron = h.mat('#39393c', .45, .3);
  const profile = [[0,0],[.52,0],[.95,.21],[1.24,.57],[1.18,.59],[.99,.38],[.6,.34],[0,.34]];
  h.mesh(lathe(profile), iron, 0, 0, 0, wok, false);
  h.torus(1.21, .03, '#908884', 0, .581, 0, wok, false);
  for (const x of [-1.29, 1.29]) {
    h.torus(.19, .047, iron, x, .515, 0, wok, false).scale.x = 1.23;
  }
  const oil = h.cylinder(1.07, .73, .195, h.mat('#b86a16', .18), 0, .349, 0, wok, false);
  const sauce = h.cylinder(.93, .91, .03, h.mat('#983119', .19), 0, .413, 0, h.bowl, false);
  const layouts = [0, 1, 2, 3].map(sliceLayout);
  const paint = batterBrush(h, '#ffe6ab', (x, z) => starchHeight(layouts[0], x, z));
  const raw = batch(h, porkGeometry(false), 7, .62);
  const battered = batch(h, porkGeometry(true), 7, .39);
  const bubbles = batch(h, new T.SphereGeometry(1, 7, 4), 60, .31);

  return function update(s, st) {
    const food = s.food, actions = food.actions || {};
    const spreading = st.kind === 'spread', glazed = !!actions.pour;
    board.visible = st.kind === 'chop';
    wok.visible = st.kind === 'heat' || st.kind === 'toss' || st.kind === 'pour';
    plate.visible = !board.visible && !wok.visible;
    oil.visible = st.kind === 'heat';
    sauce.visible = glazed;
    paint(spreading && food.traces);

    if (board.visible) {
      cutLoin(raw, Math.min(6, food.cuts.length));
    } else if (spreading) {
      for (const p of layouts[0]) raw.add('#ffffff', p.x, .487, p.z, p.width, .18, .88, p.angle);
    } else {
      const fried = glazed ? '#f28429' : '#ffbc46';
      const color = food.cooked ? fried : '#ffefbf';
      for (const p of layouts[actions.toss || 0]) {
        battered.add(color, p.x, p.y, p.z, p.width, .163, .79, p.angle);
      }
    }
    if (st.heating) {
      for (let i = 0; i < 60; i++) {
        const r = .93 + .105 * Math.sin(i * 3.8), a = i * 2.4, size = .022 + i % 4 * .01;
        bubbles.add('#ffdf88', r * Math.cos(a), .45, r * Math.sin(a), size, size, size);
      }
    }
    raw.finish();
    battered.finish();
    bubbles.finish();
  };
}

export function buildPair(city, h) {
  if (city.id === 'tianjin') {
    haiheStall(h);
    return jianbing(h);
  }
  snowyStreet(h);
  return guobaorou(h);
}
