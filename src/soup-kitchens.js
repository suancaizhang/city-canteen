import * as T from 'three';

const turn = Math.PI * 2;

function riverAlley({box, cylinder, mesh, mat, cream, wood, dark}) {
  const jade = '#48796d', ochre = '#efb651', red = '#b83420';
  // A view across the Liujiang on one side, the pickle shop on the other.
  for (const x of [-3.68, 3.68]) {
    box(2.05, 1.85, .08, cream, x, 1.06, -2.85);
    for (const side of [-1, 1]) box(.11, 1.92, .18, wood, x + side, 1.06, -2.65);
    box(2.18, .14, .5, dark, x, 2.06, -2.63);
    for (let i = -6; i <= 6; i++) {
      mesh(new T.CylinderGeometry(.055, .055, .55, 8), mat(jade), x + i * .16, 2.12, -2.62).rotation.x = 1.34;
    }
    box(2.12, .11, .44, wood, x, .22, -2.59);
  }
  cylinder(.22, .22, .04, ochre, -4.13, 1.63, -2.77).rotation.x = Math.PI / 2;
  for (const [x, height, color] of [[-4.32, .77, jade], [-3.91, .56, jade], [-3.38, 1.09, '#84a880'], [-3.05, .69, jade]]) {
    cylinder(.12, .38, height, color, x, .62 + height / 2, -2.72).scale.z = .18;
  }
  box(1.93, .43, .1, '#469790', -3.68, .48, -2.59);
  for (let i = 0; i < 4; i++) box(.26, .025, .02, cream, -4.34 + i * .44, .4 + i % 2 * .13, -2.53);
  const bridge = mesh(new T.TorusGeometry(.66, .085, 6, 20, Math.PI), mat(cream), -3.68, .65, -2.49);
  bridge.scale.y = .58;
  box(1.97, .09, .15, cream, -3.68, 1.07, -2.49);
  for (const x of [-4.43, -2.93]) box(.22, .43, .15, cream, x, .84, -2.49);

  box(1.92, .87, .09, dark, 3.68, 1.48, -2.76);
  for (let i = 0; i < 8; i++) box(.16, .72, .04, ochre, 2.88 + i * .23, 1.48, -2.7);
  for (const x of [3.02, 3.68, 4.34]) {
    box(.03, .61, .03, wood, x, 1.66, -2.5);
    for (let i = 0; i < 5; i++) {
      const side = i % 2 ? 1 : -1;
      mesh(new T.ConeGeometry(.092, .3, 8), mat(red), x + side * .08, 1.76 - i * .12, -2.46).rotation.z = Math.PI + side * .61;
    }
    cylinder(.24, .19, .28, '#865034', x, .42, -2.48);
    cylinder(.16, .24, .18, '#865034', x, .65, -2.48);
    cylinder(.15, .22, .1, red, x, .78, -2.48);
    cylinder(.17, .17, .045, ochre, x, .84, -2.48);
  }
}

function chaoshanWorkshop({box, cylinder, torus, mesh, mat, wood, cream, dark}) {
  const bamboo = '#dda35a', glaze = '#236968';
  // Brickwork and upturned swallowtail ridges frame the two workshop bays.
  for (const x of [-3.67, 3.67]) {
    box(2.09, 1.94, .1, '#aa5138', x, 1.05, -2.83);
    for (let row = 0; row < 7; row++) {
      const y = .19 + row * .26;
      box(2.09, .021, .035, cream, x, y, -2.77);
      for (let i = 0; i < 4; i++) box(.018, .26, .035, cream, x - .91 + row % 2 * .26 + i * .52, y + .13, -2.77);
    }
    box(2.16, .15, .28, dark, x, 1.98, -2.66);
    box(1.63, .1, .32, glaze, x, 2.09, -2.66);
    for (const side of [-1, 1]) {
      box(.12, 1.92, .18, wood, x + side, 1.01, -2.63);
      box(.46, .11, .32, glaze, x + side * .94, 2.21, -2.66).rotation.z = side * .63;
    }
  }
  for (const [x, y, radius] of [[-4.05, 1.25, .51], [-3.24, .77, .42]]) {
    box(.045, 1.92 - y, .045, dark, x, (1.92 + y) / 2, -2.58);
    cylinder(radius, radius, .1, bamboo, x, y, -2.58).rotation.x = Math.PI / 2;
    for (let i = -4; i <= 4; i++) {
      const offset = radius * i / 5;
      const length = 2 * Math.sqrt(radius * radius - offset * offset);
      box(.025, length, .015, wood, x + offset, y, -2.52);
      box(length, .025, .015, wood, x, y + offset, -2.51);
    }
    torus(radius, .054, bamboo, x, y, -2.49).rotation.x = 0;
  }
  for (const y of [.24, 1.1]) box(2.06, .11, .65, dark, 3.67, y, -2.51);
  const cup = [[0, 0], [.15, 0], [.31, .18], [.28, .18], [.13, .04], [0, .04]].map(([r, y]) => new T.Vector2(r, y));
  for (const [x, stack] of [[3.23, 3], [4.1, 2]]) {
    for (let i = 0; i < stack; i++) {
      cylinder(.34, .34, .21, bamboo, x, .4 + i * .21, -2.39);
      cylinder(.35, .35, .034, wood, x, .48 + i * .21, -2.39);
      mesh(new T.LatheGeometry(cup, 16), mat(cream), x, 1.15 + i * .14, -2.39);
      mesh(new T.TorusGeometry(.3, .023, 5, 20), mat(glaze), x, 1.33 + i * .14, -2.39).rotation.x = Math.PI / 2;
    }
  }
}

function soupVessels(h, rim, brothColor, level) {
  const {bowl, mesh, cylinder, torus, dish, mat, instances, setInstance, dark, cream} = h;
  const pot = new T.Group(), porcelain = new T.Group();
  bowl.add(pot, porcelain);
  const profile = [[0, 0], [.87, 0], [1.06, .14], [1.12, .59], [1.06, .59], [1, .16], [.86, .08], [0, .08]];
  mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 32), mat(dark, .42, .3), 0, 0, 0, pot, false);
  torus(1.09, .035, mat('#b1b6a9', .33, .4), 0, .59, 0, pot, false);
  for (const x of [-1.19, 1.19]) torus(.16, .045, dark, x, .42, 0, pot, false);
  dish(porcelain, 1.16, .6, cream, false);
  cylinder(.46, .46, .11, rim, 0, .01, 0, porcelain, false);
  torus(1.05, .032, rim, 0, .415, 0, porcelain, false);

  const water = new T.Color('#ceb47f'), broth = new T.Color(brothColor);
  const surface = new T.MeshStandardMaterial({roughness: .21});
  const liquid = cylinder(1.085, 1, .05, surface, 0, level - .025, 0, bowl, false);
  const bubbles = instances(new T.TorusGeometry(1, .15, 4, 10).rotateX(Math.PI / 2), mat('#ffe8ac'), 18, bowl);
  bubbles.castShadow = liquid.castShadow = false;
  for (let i = 0; i < 18; i++) {
    const angle = i * 2.4, radius = .84 + .05 * (i % 4), size = .025 + i % 3 * .014;
    setInstance(bubbles, i, Math.cos(angle) * radius, level + .003, Math.sin(angle) * radius, size, size, size);
  }
  return function updateVessels(food, st, prepping = false) {
    const heating = st.kind === 'heat';
    pot.visible = heating;
    porcelain.visible = !heating && !prepping;
    liquid.visible = heating || (porcelain.visible && !!(food.actions && food.actions.pour));
    surface.color.copy(heating ? water : broth);
    bubbles.visible = liquid.visible;
    bubbles.count = heating && food.cooked ? 18 : 7;
    return liquid.visible;
  };
}

function riceNoodles({bowl, instances, setInstance, mat}) {
  // Three strands in each bundle follow the same folded path at different offsets.
  const path = [
    [-.7, -.04, -.02], [-.54, .01, -.36], [-.1, .025, -.35], [.33, -.02, -.18],
    [.67, -.035, -.28], [.77, .02, -.03], [.55, .02, .34], [.17, 0, .24],
    [-.27, -.055, .02], [-.6, 0, .02], [-.64, -.02, .26], [-.35, .02, .42], [.24, -.03, .42]
  ].map(point => new T.Vector3(...point));
  const strand = new T.TubeGeometry(new T.CatmullRomCurve3(path), 40, .034, 5);
  const noodles = instances(strand, mat('#fbeac9', .38), 12, bowl);
  const angles = [.18, 1.67, -.81, .39];
  noodles.count = 12;
  for (let i = 0; i < noodles.count; i++) {
    const bundle = Math.floor(i / 3), angle = angles[bundle], offset = (i % 3 - 1) * .083;
    setInstance(noodles, i, Math.sin(angle) * offset, bundle * .02, Math.cos(angle) * offset, 1.06, 1, 1.06, angle);
    noodles.setColorAt(i, new T.Color().setScalar(.78 + bundle * .07));
  }
  return noodles;
}

function luosifen(h) {
  const {bowl, instances, setInstance, mat} = h;
  const updateVessels = soupVessels(h, '#b8391f', '#a53714', .515);
  const noodles = riceNoodles(h);
  const shoots = instances(new T.BoxGeometry(1, 1, 1), mat('#ebbe56'), 10, bowl);
  const skin = new T.BoxGeometry(1, 1, 1, 6);
  const pos = skin.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + .56 * Math.cos(pos.getX(i) * 6 * Math.PI));
  skin.computeVertexNormals();
  const tofu = instances(skin, mat('#d48320'), 6, bowl);
  const curl = new T.TorusGeometry(.78, .31, 5, 9, 3.9).rotateX(1.22);
  const ears = instances(curl, mat('#432427', .38), 8, bowl);
  for (let i = 0; i < 10; i++) {
    const x = -.7 + (i % 5) * .081, z = -.32 + .05 * Math.sin(i);
    setInstance(shoots, i, x, .586 + Math.floor(i / 5) * .035, z, .06, .036, .43, .44 + .36 * Math.cos(i));
    shoots.setColorAt(i, new T.Color().setScalar(.76 + i * .025));
  }
  for (let i = 0; i < 6; i++) {
    const x = .33 + i % 3 * .19, z = -.47 + Math.floor(i / 3) * .23;
    setInstance(tofu, i, x, .592 + i % 2 * .023, z, .3, .032, .2, i * .78);
    tofu.setColorAt(i, new T.Color().setScalar(.72 + .27 * (i % 2)));
  }
  for (let i = 0; i < 8; i++) {
    const x = -.28 + (i % 4) * .18, z = .48 + Math.floor(i / 4) * .17 + .04 * Math.sin(i);
    setInstance(ears, i, x, .57 + i % 3 * .01, z, .17, .094, .115, i * 2.4);
  }
  const oil = instances(new T.SphereGeometry(1, 8, 4), mat('#ffffff', .18), 60, bowl);
  oil.castShadow = false;
  // Drops cling to the strands and spread into thin pools on the exposed broth.
  for (let i = 0; i < 60; i++) {
    const angle = i / 60 * turn, pool = i % 3 === 0;
    const radius = pool ? .91 + .05 * Math.sin(i) : .39 + .093 * Math.cos(3 * angle);
    const size = (pool ? .064 : .036) + .016 * Math.sin(i * 1.6);
    setInstance(oil, i, Math.cos(angle) * radius, pool ? .517 : .599, Math.sin(angle) * radius, size, .014, size * 1.74, -angle);
    oil.setColorAt(i, new T.Color(pool ? '#ed7314' : '#c52e0c'));
  }
  return function update(s, st) {
    const {cooked, fillings, actions = {}} = s.food;
    const wet = updateVessels(s.food, st);
    noodles.position.y = wet ? .493 : .42;
    if (cooked) noodles.scale.setScalar(1);
    else noodles.scale.set(.82, .62, .82);
    shoots.count = fillings.length >= 1 ? 10 : 0;
    tofu.count = fillings.length >= 2 ? 6 : 0;
    ears.count = fillings.length >= 3 ? 8 : 0;
    const angle = st.kind === 'drizzle' ? st.angle || s.food.mixed || 0 : 0;
    oil.count = actions.drizzle ? 60 : Math.floor(60 * Math.min(1, angle / turn));
  };
}

function marbledCut() {
  const cut = new T.SphereGeometry(1, 24, 16);
  const pos = cut.attributes.position, tint = [];
  const lean = new T.Color('#a03024'), fat = new T.Color('#f5b894'), color = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const vein = Math.cos(10 * x + 5 * z + Math.sin(z * 6));
    color.copy(lean).lerp(fat, Math.max(0, vein - .77) * 3);
    tint.push(color.r, color.g, color.b);
    pos.setXYZ(i, x * (1 + .14 * z + .055 * Math.sin(z * 7)), Math.sign(y) * Math.pow(Math.abs(y), .72), z);
  }
  cut.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  return cut;
}

function poundingBlock({bowl, cylinder, torus, mesh, instances, setInstance, mat, wood, dark}) {
  const board = new T.Group();
  bowl.add(board);
  cylinder(1.21, 1.2, .21, wood, 0, .065, 0, board, false);
  torus(1.2, .026, dark, 0, .055, 0, board, false);
  cylinder(1.15, 1.15, .02, '#d8a768', 0, .174, 0, board, false);
  const rings = instances(new T.TorusGeometry(1, .009, 4, 32).rotateX(Math.PI / 2), mat('#b8824b'), 5, board);
  rings.count = 5;
  for (let i = 0; i < 5; i++) {
    const r = .39 + i * .17;
    setInstance(rings, i, -.04, .185, 0, r, 1, r * .96);
  }
  const cut = marbledCut();
  const meat = new T.MeshStandardMaterial({vertexColors: true, roughness: .55});
  const halves = [-1, 1].map(side => {
    const half = new T.Group();
    board.add(half);
    const beef = mesh(cut, meat, 0, .5, 0, half, false);
    beef.scale.set(1, .57, 1);
    beef.rotation.y = side * .13;
    const mince = instances(new T.IcosahedronGeometry(1), mat('#ffffff'), 40, half);
    for (let i = 0; i < 40; i++) {
      const angle = i * 2.4, r = .89 * Math.sqrt(i % 10 / 10 + .06);
      setInstance(mince, i, r * Math.cos(angle), 1.08 - r * r * .3, r * Math.sin(angle), .24, .16, .18, angle);
      mince.setColorAt(i, new T.Color(i % 7 === 0 ? '#f2b089' : i % 3 ? '#c75a47' : '#9f342a'));
    }
    return function shape(hits, squeezed) {
      const remaining = 1 - squeezed / 3;
      half.visible = remaining > 0;
      half.position.set(side * (.55 - hits * .04), .184, squeezed * .26);
      half.scale.set(.36 + hits * .023, .38 - hits * .037, (.65 + hits * .027) * remaining);
      mince.count = hits * 10;
    };
  });
  return function updateBlock(prepping, hits, squeezed) {
    board.visible = prepping;
    if (!prepping) return;
    halves[0](Math.ceil(hits / 2), squeezed);
    halves[1](Math.floor(hits / 2), squeezed);
  };
}

function beefBalls(h) {
  const {bowl, instances, setInstance} = h;
  const updateBlock = poundingBlock(h);
  const updateVessels = soupVessels(h, '#226578', '#deb66e', .46);
  const sphere = new T.SphereGeometry(1, 18, 12).rotateX(Math.PI / 2);
  const pos = sphere.attributes.position, tint = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const grain = Math.sin((x * 17 + y * 8) * (z * 12 - y * 4));
    const r = 1 + .036 * grain, shade = .91 + .21 * grain;
    pos.setXYZ(i, x * r, y * r, z * r);
    tint.push(shade, shade, shade);
  }
  sphere.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  const balls = instances(sphere, new T.MeshStandardMaterial({vertexColors: true, roughness: .45}), 6, bowl);
  const raw = new T.Color('#c36351'), cooked = new T.Color('#956b51');
  let onBoard;
  return function update(s, st) {
    const {actions = {}} = s.food;
    const prepping = st.kind === 'pound' || st.kind === 'squeeze';
    const squeezed = actions.squeeze || 0;
    updateBlock(prepping, actions.pound || 0, squeezed);
    updateVessels(s.food, st, prepping);
    balls.material.color.copy(s.food.cooked ? cooked : raw);
    balls.count = prepping ? squeezed * 2 : 6;
    if (onBoard === prepping) return;
    onBoard = prepping;
    for (let i = 0; i < 6; i++) {
      const angle = i * turn / 5 + .28, radius = i === 5 ? 0 : .59;
      const x = prepping ? (i % 2 ? .31 : -.31) : Math.sin(angle) * radius;
      const z = prepping ? Math.floor(i / 2) * .52 - .52 : Math.cos(angle) * radius;
      setInstance(balls, i, x, .405, z, .256, .22, .246, angle);
    }
    balls.instanceMatrix.needsUpdate = true;
  };
}

export function buildPair(city, h) {
  if (city.id === 'liuzhou') {
    riverAlley(h);
    return luosifen(h);
  }
  if (city.id === 'shantou') {
    chaoshanWorkshop(h);
    return beefBalls(h);
  }
}
