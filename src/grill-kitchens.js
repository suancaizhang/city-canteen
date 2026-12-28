import * as T from 'three';

// Only the wall reliefs use the host's static batching.
function oldCity({box, mesh, cylinder, mat, cream, dark}) {
  const adobe = '#c37843', tile = '#107d80';
  const arch = new T.Shape();
  arch.moveTo(-.52, 0);
  arch.lineTo(-.52, .66);
  arch.bezierCurveTo(-.52, 1.04, -.24, 1.21, 0, 1.39);
  arch.bezierCurveTo(.24, 1.21, .52, 1.04, .52, .66);
  arch.lineTo(.52, 0);
  arch.closePath();

  for (const side of [-1, 1]) {
    const gate = side * 3.42, tower = side * 4.52;
    box(2.13, 1.96, .21, adobe, side * 3.71, .97, -2.8);
    box(1.63, .09, .29, cream, gate, 1.91, -2.74);
    for (let i = -2; i <= 2; i++) box(.18, .18, .22, adobe, gate + i * .34, 2.04, -2.77);
    for (const [scale, color, z] of [[1.16, tile, -2.68], [1, cream, -2.66], [.88, dark, -2.64]]) {
      mesh(new T.ShapeGeometry(arch, 8), mat(color), gate, .11, z).scale.set(scale, scale, 1);
    }
    for (const dx of [-.23, 0, .23]) box(.035, .81, .06, tile, gate + dx, .52, -2.6);
    box(.3, .3, .04, cream, gate, 1.02, -2.59);
    box(.3, .3, .04, cream, gate, 1.02, -2.58).rotation.z = Math.PI / 4;
    box(.17, .17, .05, tile, gate, 1.02, -2.55).rotation.z = Math.PI / 4;

    cylinder(.24, .36, 2.05, adobe, tower, 1, -2.62);
    cylinder(.36, .37, .09, cream, tower, .34, -2.62);
    for (const y of [1.79, 2]) cylinder(.31, .32, .09, cream, tower, y, -2.62);
    for (const y of [.71, 1.32]) box(.09, .21, .1, dark, tower, y, -2.33);
    const dome = [[0, 0], [.27, 0], [.31, .14], [.26, .27], [.1, .4], [0, .52]];
    mesh(new T.LatheGeometry(dome.map(([r, y]) => new T.Vector2(r, y)), 16),
      mat(tile), tower, 2.04, -2.62);
    cylinder(.012, .055, .22, cream, tower, 2.55, -2.62);
  }
}

function nightMarket({box, mesh, dark, cream}) {
  const sky = '#27304a', canvas = '#cd432b';
  const light = new T.MeshBasicMaterial({color: '#ffcb62'});
  for (const side of [-1, 1]) {
    const center = side * 3.77;
    box(2.32, 2.35, .1, sky, center, 1.14, -2.85);
    for (let i = -3; i <= 3; i++) {
      const x = center + i * .32;
      const roof = 1.38 + ((i + 3) % 4) * .14;
      box(.32, roof, .07, dark, x, roof / 2, -2.75);
      for (const dx of [-.07, .07]) box(.064, .11, .03, cream, x + dx, roof - .13, -2.69);
      const stripe = i % 2 ? canvas : cream;
      box(.32, .07, .67, stripe, x, 1.16, -2.51).rotation.x = .39;
      box(.32, .17, .06, stripe, x, .96, -2.22);
    }
    for (const dx of [-1.09, 1.09]) box(.055, 2.36, .06, dark, center + dx, 1.15, -2.54);
    box(1.67, .25, .17, dark, center, .33, -2.55);
    box(1.56, .06, .18, canvas, center, .47, -2.55);
    for (let i = -3; i <= 3; i++) {
      box(.04, .36, .045, cream, center + i * .2, .6, -2.48).rotation.z = -.42;
      box(.13, .18, .08, canvas, center + i * .2, .6, -2.45).rotation.z = -.42;
    }
    // Suspended bulbs follow the same shallow sag as the cable.
    for (let i = -3; i <= 3; i++) {
      const x = center + i * .34, y = 1.95 + .035 * i * i;
      box(.36, .035, .04, dark, x, y, -2.51).rotation.z = Math.atan(.07 * i / .34);
      box(.05, .13, .05, dark, x, y - .06, -2.5);
      mesh(new T.SphereGeometry(.095, 8, 6), light, x, y - .18, -2.5);
    }
  }
}

// A shallow glazed plate with a level food surface at y=.26.
function plate({bowl, mesh, mat, torus, cream}, band) {
  const group = new T.Group();
  bowl.add(group);
  const rim = [[0, .01], [.75, .01], [.8, .09], [1.22, .28], [1.23, .34],
    [1.17, .35], [1.04, .26], [0, .26]];
  mesh(new T.LatheGeometry(rim.map(([r, y]) => new T.Vector2(r, y)), 40),
    mat(cream, .34), 0, 0, 0, group, false);
  torus(1.2, .034, band, 0, .345, 0, group, false);
  torus(1.09, .012, band, 0, .3, 0, group, false);
  return group;
}

// One quadrant runs from the centre to the edge, between +x and -z.
// Folding brings the square corner inward and lifts the seam over the filling.
function pastryQuarter(folded) {
  const geometry = new T.PlaneGeometry(1, 1, 12, 16);
  const {position, uv} = geometry.attributes;
  const power = folded ? 1.2 : 8;
  for (let i = 0; i < position.count; i++) {
    const radius = uv.getX(i), across = uv.getY(i);
    const v = folded ? T.MathUtils.clamp((across * 16 - 1) / 14, 0, 1) : across;
    const extent = Math.pow(Math.pow(1 - v, power) + Math.pow(v, power), -1 / power);
    const span = radius * extent * (folded ? .89 : .8);
    const crease = (1 - Math.sin(Math.PI * v)) * Math.min(1, radius * 5);
    const rise = folded
      ? (.37 - .04 * crease) * Math.sqrt(1 - Math.pow(radius, 4))
      : .075 * Math.min(1, (1 - radius) * 12);
    const edge = folded && (across === 0 || across === 1);
    position.setXYZ(i, span * (1 - v), edge ? 0 : rise, -span * v);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function crustColor(geometry, flour) {
  const {position} = geometry.attributes;
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  geometry.setAttribute('color', colors);
  const golden = new T.Color('#f7bc5c'), brown = new T.Color('#8e3011');
  const tint = new T.Color();
  let previousHeat;
  return function bake(heat) {
    if (previousHeat === heat) return;
    previousHeat = heat;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i);
      const blister = Math.sin(28 * x + 5 * z) * Math.cos(25 * z - 9 * x);
      const toast = .09 + .56 * position.getY(i) + .58 * Math.max(0, blister);
      tint.lerpColors(golden, brown, toast).lerp(flour, 1 - heat);
      colors.setXYZ(i, tint.r, tint.g, tint.b);
    }
    colors.needsUpdate = true;
  };
}

function kashgar(h) {
  const {bowl, cylinder, torus, mesh, mat, instances, setInstance, dark, wood} = h;
  oldCity(h);
  const boardTop = .445;
  const board = cylinder(1.2, 1.15, .435, wood, 0, boardTop - .2175, 0, bowl, false);
  torus(1.11, .014, '#73452d', 0, .217, 0, board, false);
  torus(1.176, .024, '#117779', 0, 0, 0, board, false);
  const platter = plate(h, '#117779');
  const oven = new T.Group();
  bowl.add(oven);
  cylinder(1.14, .93, .25, '#a35532', 0, .125, 0, oven, false);
  cylinder(1.04, 1.04, .03, dark, 0, .245, 0, oven, false);
  torus(1.1, .105, '#dc854d', 0, .28, 0, oven, false);
  torus(.97, .025, '#f69a32', 0, .27, 0, oven, false);

  const flour = mat('#f5d9a0');
  const dough = mesh(new T.SphereGeometry(1, 24, 12), flour, 0, 0, 0, bowl, false);
  const sheet = instances(pastryQuarter(false), flour, 4, bowl);
  sheet.position.y = boardTop;
  const crust = new T.MeshStandardMaterial({roughness: .57, vertexColors: true});
  const folded = instances(pastryQuarter(true), crust, 4, bowl);
  const bake = crustColor(folded.geometry, flour.color);
  const mince = instances(new T.IcosahedronGeometry(1, 0), mat('#ffffff', .48), 64, bowl);
  const ingredients = ['#b7553f', '#e68f73', '#fbdfca', '#944235'].map(c => new T.Color(c));
  for (let i = 0; i < 64; i++) mince.setColorAt(i, ingredients[i % 4]);
  mince.count = 64;

  function mix(angle) {
    const progress = Math.min(1, angle / (4 * Math.PI));
    mince.rotation.y = angle * .65;
    for (let i = 0; i < mince.count; i++) {
      const distance = Math.sqrt((i + .5) / mince.count);
      const radius = (.5 - .12 * progress) * distance;
      const a = i * Math.PI / 2 + (i % 7) * .22 + distance * progress * 9;
      setInstance(mince, i, radius * Math.cos(a), boardTop + .09 + .04 * (1 - distance),
        radius * Math.sin(a), .104, .056, .085, i);
    }
    mince.instanceMatrix.needsUpdate = true;
  }

  return function update({food}, st) {
    const preparing = st.kind === 'flatten' || st.kind === 'stir' || st.kind === 'corners';
    board.visible = preparing;
    oven.visible = st.kind === 'heat';
    platter.visible = !preparing && !oven.visible;
    // The pastry puffs up in the oven while the working surface stays near y=.63.
    folded.position.y = preparing ? boardTop : .26;
    folded.scale.y = preparing ? .5 : 1;
    const passes = food.actions.flatten || 0;
    dough.visible = st.kind === 'flatten' && passes < 4;
    if (dough.visible) {
      dough.scale.set(.44 + .09 * passes, .093 - .014 * passes, .48 + .135 * passes);
      dough.position.y = boardTop + dough.scale.y;
    }
    sheet.count = folded.count = 0;
    if (!dough.visible) {
      // Clockwise from top left, independently of the order in which corners were dragged.
      for (let corner = 0; corner < 4; corner++) {
        const part = food.corners.includes(corner) ? folded : sheet;
        setInstance(part, part.count++, 0, 0, 0, 1, 1, 1, (1 - corner) * Math.PI / 2);
      }
      sheet.instanceMatrix.needsUpdate = folded.instanceMatrix.needsUpdate = true;
    }
    bake(food.cooked ? 1 : Math.min(1, st.heatPoint || 0));
    mince.visible = st.kind === 'stir' || (st.kind === 'corners' && folded.count < 4);
    if (mince.visible) mix(food.mixed);
  };
}

function charcoalGrill({bowl, box, instances, setInstance, mat}) {
  const grill = new T.Group();
  bowl.add(grill);
  box(1.99, .21, 1.74, '#34282a', 0, .115, 0, grill, false);
  const bars = instances(new T.BoxGeometry(), mat('#999691', .38, .52), 14, grill);
  for (let i = 0; i < 10; i++) {
    setInstance(bars, bars.count++, 0, .304, (i - 4.5) * .17, 1.91, .044, .047);
  }
  for (const side of [-1, 1]) {
    setInstance(bars, bars.count++, side * .96, .25, 0, .08, .16, 1.76);
    setInstance(bars, bars.count++, 0, .25, side * .84, 1.85, .16, .08);
  }
  const coals = instances(new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({emissive: '#541300'}), 30, grill);
  const embers = ['#ff651e', '#9c2d17', '#ffac36'].map(c => new T.Color(c));
  coals.count = 30;
  for (let i = 0; i < coals.count; i++) {
    setInstance(coals, i, (i % 6 - 2.5) * .297, .225, (Math.floor(i / 6) - 2) * .31,
      .178, .067, .162, i);
    coals.setColorAt(i, embers[(i + Math.floor(i / 6)) % 3]);
  }
  return {grill, coals};
}

// Soft, uneven edges make the pork and its pale fat band share a single silhouette.
function porkBite() {
  const geometry = new T.SphereGeometry(1, 12, 8);
  const {position} = geometry.attributes;
  const round = n => Math.sign(n) * Math.pow(Math.abs(n), .56);
  for (let i = 0; i < position.count; i++) {
    const x = round(position.getX(i)), y = round(position.getY(i)), z = round(position.getZ(i));
    position.setXYZ(i, x + .07 * y * z, y + .05 * x * z, z + .08 * x);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// A little over one turn leaves an overlapping diagonal edge and both ends open.
function pancakeRoll() {
  const geometry = new T.PlaneGeometry(1, 1, 36, 24);
  const {position, uv} = geometry.attributes;
  const colors = [];
  const bread = new T.Color('#efc585'), toast = new T.Color('#95461c'), tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const angle = 7.25 * u - 1.57 + .84 * v;
    const radius = .88 + .12 * u;
    const end = .69 + .047 * Math.sin(angle * 3);
    position.setXYZ(i, .42 * radius * Math.sin(angle), .445 + .19 * radius * Math.cos(angle),
      (1 - 2 * v) * end);
    const blister = Math.sin(53 * u + 9 * v) * Math.cos(34 * v - 8 * u);
    tint.copy(bread).lerp(toast, Math.max(0, (blister - .59) * 2, u === 1 ? .4 : 0));
    colors.push(tint.r, tint.g, tint.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function zibo(h) {
  const {bowl, cylinder, mesh, instances, setInstance, mat, accent} = h;
  nightMarket(h);
  const {grill, coals} = charcoalGrill(h);
  const platter = plate(h, accent);
  const pancake = cylinder(1.045, 1.01, .064, '#ecc488', 0, .292, 0, platter, false);
  const spots = instances(new T.SphereGeometry(1, 7, 4), mat('#b76c32'), 28, pancake);
  spots.count = 28;
  for (let i = 0; i < spots.count; i++) {
    const angle = i * 2.4, r = .97 * Math.sqrt((i + 1) / spots.count);
    setInstance(spots, i, r * Math.cos(angle), .032, r * Math.sin(angle),
      .04 + .014 * (i % 3), .006, .025, i);
  }
  const roll = mesh(pancakeRoll(), new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide}),
    0, 0, 0, platter, false);

  const skewers = new T.Group();
  bowl.add(skewers);
  const bamboo = new T.CylinderGeometry(.018, .037, 2.1, 8).rotateX(-Math.PI / 2);
  const sticks = instances(bamboo, mat('#edaf59'), 3, skewers);
  for (let i = 0; i < 3; i++) setInstance(sticks, i, (i - 1) * .51, 0, .1, 1, 1, 1);
  const bite = porkBite();
  const pork = instances(bite, new T.MeshStandardMaterial({roughness: .41}), 12, skewers);
  const fat = instances(bite, new T.MeshStandardMaterial({roughness: .38}), 12, skewers);
  const sear = instances(new T.SphereGeometry(1, 8, 4), mat('#562713'), 24, skewers);
  const raw = new T.Color('#c94e43'), roasted = new T.Color('#ad431a');
  const pale = new T.Color('#fed7b9'), caramel = new T.Color('#ee993b');
  pork.count = fat.count = 12;
  sear.count = 24;
  const shades = ['#ffffff', '#eed3bd', '#eab391'].map(c => new T.Color(c));
  for (let i = 0; i < pork.count; i++) pork.setColorAt(i, shades[i % 3]);

  return function update({food}, st) {
    const pulled = !!food.actions.pull;
    const plating = st.kind === 'pull' || pulled;
    grill.visible = !plating;
    coals.visible = st.heating || food.cooked;
    platter.visible = plating;
    pancake.visible = !food.rolled;
    roll.visible = food.rolled;
    // Flip around the bamboo axis, then turn handles to the right for the pull.
    skewers.position.y = food.rolled ? .436 : .476;
    skewers.rotation.z = food.actions.flip ? Math.PI : 0;
    skewers.rotation.y = plating && !pulled ? Math.PI / 2 : 0;
    sticks.count = pulled ? 0 : food.actions.skewer || 0;
    const heat = food.cooked ? 1 : Math.min(1, st.heatPoint || 0);
    pork.material.color.copy(raw).lerp(roasted, heat);
    fat.material.color.copy(pale).lerp(caramel, heat);
    sear.visible = !!food.actions.flip;
    for (let i = 0; i < pork.count; i++) {
      const row = Math.floor(i / 4), slot = i % 4;
      const loose = !pulled && row >= sticks.count;
      const x = (row - 1) * (pulled ? .217 : .51) + (loose ? .096 * Math.sin(i * 4) : 0);
      const z = pulled ? (slot - 1.5) * .445 + (row - 1) * .044 : (slot - 1.5) * .36 - .065;
      const angle = (loose ? .65 : .14) * Math.sin(i * 3.7);
      const width = pulled ? .112 : .18 + .014 * Math.cos(i);
      const height = food.rolled ? .113 : .148;
      setInstance(pork, i, x, 0, z, width, height, .167, angle);
      setInstance(fat, i, x, 0, z, width * 1.04, height * 1.03, .044, angle);
      for (let line = 0; line < 2; line++) {
        setInstance(sear, i * 2 + line, x, -height * .96, z + (line - .5) * .135,
          width * (.72 + .12 * Math.sin(i + line)), .014, .02, angle + .24);
      }
    }
    pork.instanceMatrix.needsUpdate = fat.instanceMatrix.needsUpdate = sear.instanceMatrix.needsUpdate = true;
  };
}

export function buildPair(city, h) {
  return city.id === 'kashgar' ? kashgar(h) : zibo(h);
}
