import * as T from 'three';

const sweetFillings = ['#943833', '#74834c', '#fff7e6'];

// One material for the wall batch. Lathed dishes repeat their palette along each meridian.
function tint(geometry, palette) {
  const colors = palette.map(value => new T.Color(value));
  const count = geometry.attributes.position.count;
  const attribute = new T.BufferAttribute(new Float32Array(count * 3), 3);
  for (let i = 0; i < count; i++) {
    const color = colors[i % colors.length];
    attribute.setXYZ(i, color.r, color.g, color.b);
  }
  geometry.setAttribute('color', attribute);
  return geometry;
}

function vessel(profile) {
  const path = profile.map(([radius, height]) => new T.Vector2(radius, height));
  return tint(new T.LatheGeometry(path, 36), profile.map(point => point[2]));
}

function wallParts({mesh}) {
  const paint = new T.MeshStandardMaterial({vertexColors: true});
  function part(geometry, color, x, y, z) {
    return mesh(tint(geometry, [color]), paint, x, y, z);
  }
  function panel(w, h, d, color, x, y, z) {
    return part(new T.BoxGeometry(w, h, d), color, x, y, z);
  }
  function oval(rx, ry, rz, color, x, y, z, tilt = 0) {
    const shape = part(new T.SphereGeometry(1, 8, 5), color, x, y, z);
    shape.scale.set(rx, ry, rz);
    shape.rotation.z = tilt;
  }
  return {part, panel, oval};
}

function baiCourtyard(h) {
  const {part, panel, oval} = wallParts(h);
  const lime = '#faf3de', slate = '#384958', indigo = '#234679';
  for (const x of [-3.72, 3.72]) {
    panel(2.24, 2.06, .12, lime, x, 1, -2.84);
    panel(2.25, .12, .18, slate, x, 1.88, -2.76);
    panel(2.25, .07, .18, indigo, x, .28, -2.76);
    // Lift the outer tiles to turn up both ends of each eave.
    for (let i = -6; i <= 6; i++) {
      const tile = panel(.178, .12, .57, i % 2 ? slate : '#526575', x + i * .18, 2.01 + .004 * i * i, -2.72);
      tile.rotation.set(.35, 0, i * .05);
    }
    const edge = x * 1.19;
    part(new T.CylinderGeometry(.22, .14, .34, 10), '#a3543f', edge, .19, -2.46);
    for (let i = -1; i <= 1; i++) {
      oval(.095, .34, .08, '#476844', edge + i * .13, .55, -2.45, -i * .54);
      oval(.14, .13, .13, i ? '#be3757' : '#e97589', edge + i * .21, .92 - Math.abs(i) * .17, -2.41);
    }
  }
  // Round lattice window and an indigo resist-dyed hanging.
  part(new T.CircleGeometry(.65, 32), '#93b9c4', -3.62, 1.08, -2.76);
  part(new T.TorusGeometry(.65, .059, 6, 32), slate, -3.62, 1.08, -2.69);
  for (let i = -1; i <= 1; i++) {
    const chord = i ? 1.13 : 1.3;
    panel(.043, chord, .05, slate, -3.62 + i * .33, 1.08, -2.7);
    panel(chord, .043, .05, slate, -3.62, 1.08 + i * .33, -2.69);
  }
  panel(1.66, .075, .09, h.wood, 3.57, 1.77, -2.62);
  panel(1.31, 1.38, .055, indigo, 3.57, 1.07, -2.61);
  for (const y of [.49, 1.65]) panel(1.31, .05, .015, lime, 3.57, y, -2.57);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    oval(.157, .065, .02, lime, 3.57 + .31 * Math.cos(a), 1.07 + .31 * Math.sin(a), -2.57, a);
  }
  panel(.16, .16, .025, lime, 3.57, 1.07, -2.57).rotation.z = Math.PI / 4;
}

function islandShop(h) {
  const {part, panel, oval} = wallParts(h);
  const teal = '#177c78', sand = '#ffe5b7';
  for (const x of [-3.72, 3.72]) {
    panel(2.24, 2.1, .1, '#96d6d1', x, 1.04, -2.84);
    panel(2.24, .76, .12, '#399da1', x, .38, -2.81);
    panel(2.24, .08, .14, sand, x, .77, -2.8);
    for (let i = -3; i <= 3; i++) {
      const color = i % 2 ? teal : sand;
      panel(.32, .09, .75, color, x + i * .32, 2.11, -2.61).rotation.x = .38;
      panel(.32, .155, .09, color, x + i * .32, 1.93, -2.26);
      oval(.16, .125, .042, color, x + i * .32, 1.855, -2.26);
    }
  }
  part(new T.CircleGeometry(.25, 20), '#ffc05a', -3.08, 1.2, -2.76);
  panel(.155, 1.46, .14, '#885136', -4.17, .72, -2.65).rotation.z = -.3;
  for (let i = -1; i <= 1; i++) {
    for (const side of [-1, 1]) {
      oval(.45, .104, .09, i ? '#30704a' : '#699338', -3.97 + side * .39,
        1.41 + i * .18, -2.56, side * (i * .51 - .15));
    }
  }
  for (let i = -1; i <= 1; i++) oval(.112, .14, .11, '#935434', -3.97 + i * .16, 1.19 + Math.abs(i) * .08, -2.47);
  // The three jars match the portions on the worktop.
  panel(2.19, .1, .52, h.wood, 3.72, .62, -2.59);
  sweetFillings.forEach((color, i) => {
    const x = 3.12 + i * .6, height = i === 1 ? .82 : .64;
    part(new T.CylinderGeometry(.22, .225, height, 12), color, x, .67 + height / 2, -2.54);
    part(new T.CylinderGeometry(.245, .245, .09, 12), teal, x, .7 + height, -2.54);
    panel(.045, .3, .025, sand, x - .083, .78 + height / 2, -2.33);
  });
}

function milkSkin() {
  // Keep the corners of the 2.16 by 1.60 brush grid on the sheet.
  const geometry = new T.BoxGeometry(2.2, .078, 1.7, 16, 1, 16);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    const ripple = Math.sin(16 * x + 3 * z) * .009 + Math.cos(13 * z) * .006;
    const width = 1 - .062 * (z / .85) ** 4 + ripple;
    const depth = 1 - .08 * (x / 1.1) ** 4 - ripple;
    positions.setXYZ(i, x * width, positions.getY(i) + ripple, z * depth);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function roseRoll({bowl, mesh, mat, cylinder, wood, instances, setInstance}) {
  const roll = new T.Group();
  bowl.add(roll);
  roll.position.y = .405;
  roll.rotation.y = -.28;
  const skin = new T.CylinderGeometry(1, 1, 1.78, 28).rotateX(Math.PI / 2);
  mesh(skin, mat('#e6a14b'), 0, 0, 0, roll, false).scale.set(.425, .225, 1);
  cylinder(.044, .044, 2.46, wood, 0, 0, .14, roll, false).rotation.x = Math.PI / 2;
  const spiral = [];
  for (let i = 0; i <= 40; i++) {
    const angle = i * Math.PI / 10, radius = .05 + i * .0085;
    spiral.push(new T.Vector3(radius * Math.cos(angle), .51 * radius * Math.sin(angle), .895));
  }
  const jam = mat('#ad234b', .32);
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral), 48, .021, 5), jam, 0, 0, 0, roll, false);
  cylinder(.021, .021, 1.78, jam, .39, .088, 0, roll, false).rotation.x = Math.PI / 2;
  const freckles = instances(new T.SphereGeometry(1, 7, 4), mat('#a95823'), 24, roll);
  freckles.count = 24;
  for (let i = 0; i < freckles.count; i++) {
    const a = Math.sin(i * 2.4) * .88;
    setInstance(freckles, i, .425 * Math.sin(a), .225 * Math.cos(a), (i - 11.5) * .07, .047, .014, .066, i);
  }
  return roll;
}

function rushan(h) {
  const {bowl, mesh, mat, torus, instances, setInstance, dark, cream} = h;
  const pan = new T.Group(), plate = new T.Group(), flat = new T.Group();
  bowl.add(pan, plate, flat);
  pan.scale.x = plate.scale.x = 1.1;
  const glaze = new T.MeshStandardMaterial({vertexColors: true, roughness: .42});
  mesh(vessel([[0, 0, dark], [.91, 0, dark], [1.22, .33, dark], [1.3, .57, '#cb8746'],
    [1.24, .57, dark], [1.19, .48, dark], [0, .48, dark]]), glaze, 0, 0, 0, pan, false);
  for (const x of [-1.28, 1.28]) torus(.17, .04, dark, x, .42, 0, pan, false).scale.x = .72;
  const bars = instances(new T.BoxGeometry(1, .03, .038), mat('#756453'), 11, pan);
  bars.count = 11;
  for (let i = 0; i < bars.count; i++) {
    const z = (i - 5) * .2;
    setInstance(bars, i, 0, .49, z, 2 * Math.sqrt(1.39 - z * z), 1, 1);
  }
  const blue = '#284f7e';
  mesh(vessel([[0, 0, blue], [.72, 0, blue], [.74, .16, cream], [1.18, .4, cream],
    [1.3, .56, blue], [1.27, .58, blue], [1.23, .565, cream], [1.16, .5, cream],
    [0, .5, cream]]), glaze, 0, 0, 0, plate, false);
  torus(1.2, .012, blue, 0, .539, 0, plate, false);
  const raw = '#fff0bd';
  const skin = mesh(milkSkin(), new T.MeshStandardMaterial({color: raw}), 0, .54, 0, flat, false);
  const curl = h.cylinder(.09, .09, 1.55, '#f7d89c', -.41, .59, 0, flat, false);
  curl.rotation.x = Math.PI / 2;
  const spots = instances(new T.SphereGeometry(1, 7, 4), mat('#ffffff'), 46, flat);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, r = Math.sqrt((i + .5) / 46), size = .036 + (i % 5) * .016;
    setInstance(spots, i, Math.cos(a) * r, .574, Math.sin(a) * r * .74, size, .024, size * .78, a);
    spots.setColorAt(i, new T.Color(i % 3 ? '#bb6425' : '#8f3c1f'));
  }
  const rose = instances(new T.SphereGeometry(1, 7, 3), mat('#b02149', .26), 900, flat);
  const petalCapacity = Math.floor(rose.instanceMatrix.count / 7);
  const petals = instances(new T.SphereGeometry(1, 6, 3), mat('#ef798b', .3), petalCapacity, flat);
  rose.castShadow = petals.castShadow = false;
  const roll = roseRoll(h);
  function laySheet(laid) {
    curl.visible = !laid;
    skin.scale.x = laid ? 1 : .34;
    skin.position.x = laid ? 0 : -.65;
  }
  // The first render can precede the first game-state update.
  plate.visible = roll.visible = false;
  laySheet(false);
  let previousTraces;
  return function update(s, st) {
    const food = s.food, actions = food.actions || {};
    const flipped = actions.flip > 0;
    pan.visible = st.kind === 'lay' || st.kind === 'heat' || st.kind === 'flip';
    plate.visible = !pan.visible;
    plate.scale.y = food.rolled ? .36 : 1;
    roll.visible = food.rolled;
    flat.visible = !food.rolled;
    laySheet(st.kind !== 'lay' || actions.lay > 0);
    skin.rotation.x = flipped ? Math.PI : 0;
    skin.material.color.set(flipped ? '#f0b351' : food.cooked ? '#f7cb79' : raw);
    spots.count = food.cooked ? (flipped ? 46 : 12) : 0;
    // The brush appends logical grid cells. Reuse the prefix until a fresh order.
    const traces = food.traces;
    const start = previousTraces === traces ? rose.count : 0;
    previousTraces = traces;
    rose.count = Math.min(traces.length, rose.instanceMatrix.count);
    petals.count = Math.floor(rose.count / 7);
    for (let i = start; i < rose.count; i++) {
      const p = traces[i];
      const x = (p.x - 180) * 1.03 / 100, z = (p.y - 145) * 1.03 / 65;
      const side = Math.abs(x) > .95, end = Math.abs(z) > .7;
      const angle = side || end ? 0 : -(p.angle || 0);
      setInstance(rose, i, x, .59, z, side ? .064 : .14, .028, end ? .05 : .12, angle);
    }
    // Pick a different painted cell in each group so the petals don't line up.
    for (let i = Math.floor(start / 7); i < petals.count; i++) {
      const offset = Math.round(3 + 3 * Math.sin(i * 2.4));
      const p = traces[i * 7 + offset];
      setInstance(petals, i, (p.x - 180) * 1.03 / 100, .614, (p.y - 145) * 1.03 / 65, .061, .01, .032, i);
    }
    if (rose.count > start) rose.instanceMatrix.needsUpdate = petals.instanceMatrix.needsUpdate = true;
  };
}

function fruitBoard({bowl, box, instances, setInstance, mat, wood}) {
  const board = new T.Group(), fruit = new T.Group();
  bowl.add(board);
  board.add(fruit);
  box(2.54, .16, 2.18, wood, 0, .08, 0, board, false);
  for (const x of [-1.15, 1.15]) box(.065, .012, 2.17, '#77462f', x, .16, 0, board, false);
  const slices = instances(new T.BoxGeometry(1, 1, 1), mat('#ffffff', .46), 42, fruit);
  const seeds = instances(new T.SphereGeometry(1, 6, 3), mat('#472e28'), 21, fruit);
  slices.count = 42;
  seeds.count = 21;
  const colors = ['#ec762c', '#ffc036', '#cf2460', '#fff2df', '#498542', '#ef4245'];
  for (let i = 0; i < slices.count; i++) slices.setColorAt(i, new T.Color(colors[i % 6]));

  let lastCuts = -1;
  function chop(cuts) {
    if (cuts === lastCuts) return;
    lastCuts = cuts;
    // Each stroke separates a column of mango, dragon fruit and watermelon.
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * .248 + (Math.min(i, cuts) - cuts / 2) * .067;
      for (let row = 0; row < 3; row++) {
        const z = (row - 1) * .59, index = i * 6 + row * 2;
        setInstance(slices, index, x, .219, z, .248, .118, .51);
        setInstance(slices, index + 1, x, .415, z, .248, .274, .51);
      }
      setInstance(seeds, i * 3, x - .046, .552, -.1, .023, .012, .036, i);
      setInstance(seeds, i * 3 + 1, x + .044, .552, .09, .024, .012, .035, -i);
      setInstance(seeds, i * 3 + 2, x, .552, .59, .04, .015, .069, i * .38);
    }
    slices.instanceMatrix.needsUpdate = seeds.instanceMatrix.needsUpdate = true;
  }
  return {board, fruit, chop};
}

function dessertMix(parent, {instances, setInstance, mat}) {
  const mix = new T.Group();
  parent.add(mix);
  const cubes = instances(new T.BoxGeometry(1, 1, 1), mat('#ffffff', .35), 15, mix);
  const fruits = ['#ffb624', '#fff0ce', '#ed4847'];
  cubes.count = 15;
  for (let i = 0; i < cubes.count; i++) {
    const angle = i * Math.PI * 2 / cubes.count;
    setInstance(cubes, i, .787 * Math.cos(angle), .425 + (i % 3) * .014, .787 * Math.sin(angle),
      .235, .206, .251, -angle + Math.sin(i) * .32);
    cubes.setColorAt(i, new T.Color(fruits[i % 3]));
  }

  // Fill one sector per drag, leaving the centre for three scoops of crushed ice.
  const beans = instances(new T.SphereGeometry(1, 7, 4), mat('#ffffff', .3), 36, mix);
  const ice = instances(new T.IcosahedronGeometry(1, 0), mat('#ffffff', .18), 18, mix);
  const sector = Math.PI * 2 / 3;
  let index = 0;
  sweetFillings.forEach((color, portion) => {
    const ingredient = new T.Color(color);
    const size = portion === 2 ? .076 : .094;
    for (const [radius, count] of [[.55, 6], [.38, 4], [.21, 2]]) {
      for (let i = 0; i < count; i++) {
        const a = (portion + (i + .5) / count) * sector, r = radius + Math.sin(index * 2.4) * .021;
        setInstance(beans, index, r * Math.cos(a), .455 + .012 * (i % 3), r * Math.sin(a),
          size, .075, .078, Math.PI / 2 - a);
        beans.setColorAt(index++, ingredient);
      }
    }
    const angle = (portion + .5) * sector;
    for (let i = 0; i < 6; i++) {
      const x = .172 * Math.cos(angle) + .095 * Math.sin(i * sector / 2);
      const z = .172 * Math.sin(angle) + .095 * Math.cos(i * sector / 2);
      const chip = portion * 6 + i;
      setInstance(ice, chip, x, .481 + .018 * (i % 2), z, .099, .081, .105, chip);
      ice.setColorAt(chip, new T.Color(i % 2 ? '#cfedff' : '#91d5ed'));
    }
  });
  return {mix, beans, ice};
}

function qingbuliang(h) {
  const {bowl, mesh, mat, instances, setInstance, cylinder, torus} = h;
  const {board, fruit, chop} = fruitBoard(h);
  const whole = new T.Group(), dessert = new T.Group();
  board.add(whole);
  bowl.add(dessert);
  const rind = new T.MeshStandardMaterial({vertexColors: true, roughness: .58});
  const husk = tint(new T.SphereGeometry(1, 24, 12).rotateX(Math.PI / 2),
    ['#84552c', '#986038', '#b07b48', '#936238', '#84552c']);
  mesh(husk, rind, 0, .405, 0, whole, false).scale.set(.79, .26, .97);
  const eyes = instances(new T.SphereGeometry(1, 8, 4), mat('#472c1e'), 3, whole);
  eyes.count = 3;
  for (let i = -1; i <= 1; i++) {
    setInstance(eyes, i + 1, i * .16, i ? .63 : .656, i ? -.4 : -.19, .083, .025, .072);
  }
  const shell = vessel([[0, 0, '#582b20'], [.48, 0, '#582b20'], [.89, .15, '#7e4326'],
    [1.14, .4, '#955c2f'], [1.19, .59, '#673621'], [1.14, .61, '#673621'],
    [1.13, .615, '#fff6df'], [1.01, .61, '#fff6df'], [.97, .49, '#efd1aa'],
    [.79, .34, '#d7ae83'], [.55, .33, '#c99b6c'], [0, .33, '#c99b6c']]);
  const halves = instances(shell, rind, 2, board);
  for (let i = 0; i < 2; i++) setInstance(halves, i, i ? .59 : -.59, .16, 0, .46, .73, .63);
  cylinder(1.28, 1.13, .065, '#127a78', 0, .033, 0, dessert, false);
  torus(1.24, .028, '#efae4e', 0, .07, 0, dessert, false);
  mesh(shell, rind, 0, .065, 0, dessert, false).scale.y = .9;

  const {mix, beans, ice} = dessertMix(dessert, h);
  const milk = cylinder(.982, .95, .095, mat('#ffefd2', .22), 0, .487, 0, dessert, false);
  dessert.visible = fruit.visible = false;
  return function update(s, st) {
    const food = s.food, actions = food.actions || {};
    board.visible = st.kind === 'split' || st.kind === 'chop';
    whole.visible = st.kind === 'split' && !actions.split;
    halves.count = st.kind === 'split' && actions.split ? 2 : 0;
    fruit.visible = st.kind === 'chop';
    if (fruit.visible) chop(food.cuts.length);
    dessert.visible = !board.visible;
    beans.count = Math.min(3, food.fillings.length) * 12;
    ice.count = Math.min(3, actions.ice || 0) * 6;
    milk.visible = actions.pour > 0;
    mix.position.y = milk.visible ? .071 : 0;
  };
}

export function buildPair(city, h) {
  if (city.id === 'dali') {
    baiCourtyard(h);
    return rushan(h);
  }
  if (city.id === 'haikou') {
    islandShop(h);
    return qingbuliang(h);
  }
}
