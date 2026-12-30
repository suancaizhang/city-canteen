import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {foodMap, contacts, heatView} from './soup-sweet-surfaces.js';

const turn = Math.PI * 2;

// Only small objects on the clear section of the existing window ledge.
function pickleJars({mesh, mat}) {
  const clay = mat('#884120', .38), glaze = mat('#43251e', .3);
  for (let i = 0; i < 2; i++) {
    const x = 3.04 + .394 * i, size = i ? .74 : 1;
    const profile = [[0,0],[.125,0],[.17,.063],[.193,.266],[.178,.333],[.111,.393],[.117,.426],[0,.426]];
    mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * size, y * size)), 16),
      i ? clay : glaze, x, .758, -2.932);
    const cloth = new T.CylinderGeometry(.115, .178, .113, 16, 2);
    const pos = cloth.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      if (pos.getY(k) > 0) continue;
      const a = Math.atan2(pos.getX(k), pos.getZ(k));
      pos.setY(k, pos.getY(k) + .014 * Math.sin(6 * a) + .009 * Math.cos(3 * a));
    }
    cloth.computeVertexNormals();
    mesh(cloth, mat('#922d1e'), x, .758 + size * .391, -2.932).scale.setScalar(size);
    mesh(new T.TorusGeometry(.137 * size, .01, 4, 16).rotateX(Math.PI / 2), mat('#ce9b52'),
      x, .758 + .416 * size, -2.932);
    mesh(new T.CylinderGeometry(.101 * size, .099 * size, .04, 16), mat('#945635'),
      x, .777 + .447 * size, -2.932);
  }
}

function gongfuTea({mesh, mat}) {
  // Two small flared cups beside a squat red-clay pot.
  const z = -2.932, clay = mat('#8d3e23', .47);
  const pot = [[0,0],[.115,0],[.177,.064],[.19,.149],[.14,.229],[.125,.234],[.135,.253],[.047,.279],[.04,.323],[0,.323]];
  mesh(new T.LatheGeometry(pot.map(([r, y]) => new T.Vector2(r, y)), 16), clay, -3.29, .758, z);
  mesh(new T.TorusGeometry(.102, .022, 5, 16), clay, -3.47, .91, z);
  mesh(new T.CylinderGeometry(.035, .071, .218, 9), clay, -3.1, .933, z).rotation.z = -.93;
  const rim = [[0,0],[.065,0],[.071,.023],[.115,.134],[.1,.134],[.06,.049],[0,.049]];
  for (const x of [-2.84, -2.58]) {
    mesh(new T.LatheGeometry(rim.map(([r, y]) => new T.Vector2(r, y)), 14), mat('#ecdcb9', .33), x, .758, z);
    mesh(new T.TorusGeometry(.11, .007, 4, 14).rotateX(Math.PI / 2), mat('#2d5f63'), x, .886, z);
  }
}

// Shape and tint each shared geometry once, before the first GPU upload.
function paint(geometry, brush) {
  const pos = geometry.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const tint = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    brush(tint, pos.getX(i), pos.getY(i), pos.getZ(i), i, pos);
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  return geometry.setAttribute('color', colors);
}

function paintedMaterial(roughness) {
  return new T.MeshStandardMaterial({vertexColors: true, roughness});
}

// Paint a shallow layer of broth under a separate reflective meniscus. The
// two kitchens use very different fat emulsions, not tinted opaque discs.
function brothMap(clear, balls) {
  return foodMap(256, 256, (ctx, rnd, dab) => {
    const gradient = ctx.createRadialGradient(111, 109, 11, 128, 128, 129);
    const palette = clear
      ? ['#99562a', '#bd7834', '#d69c47', '#e5b76e', '#8c4b1c', '#f3d49e']
      : ['#5c190e', '#792211', '#882609', '#9d3008', '#5f1308', '#f37920'];
    [0, .48, .78, .915, .985, 1].forEach((s, i) => gradient.addColorStop(s, palette[i]));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 78; i++) {
      const a = rnd() * turn, r = 120 * Math.sqrt(rnd());
      const x = 128 + r * Math.cos(a), y = 128 + r * Math.sin(a);
      dab(x, y, 6 + rnd() * 23, 2 + 8 * rnd(), a + 1.55 + rnd() * .22,
        i % 3 ? (clear ? '#ffedb9' : '#ff9327') : (clear ? '#83461b' : '#501002'), .039 + rnd() * .08);
    }
    // Narrow floating islands have a darker contact edge and a highlight
    // on the side facing the window. Keep the broth free of solid garnishes.
    for (let i = 0; i < (clear ? 52 : 81); i++) {
      const a = rnd() * turn, r = 121 * Math.sqrt(rnd());
      const cx = 128 + r * Math.cos(a), cy = 128 + r * Math.sin(a);
      for (let j = 0; j < 4; j++) {
        const x = cx + 17 * (rnd() - .5), y = cy + 17 * (rnd() - .5);
        const size = (.52 + 5.2 * rnd() ** 2) / (1 + j * .68), ratio = .65 + rnd() * .37;
        dab(x, y, size + .46, size * ratio + .42, a, clear ? '#8e4f15' : '#6e1602', .54);
        dab(x, y, size, size * ratio, a, clear ? '#ffde78' : '#ed650e', .79);
        dab(x - size * .36, y - size * .42, size * .56, .25 + .09 * size, -.5, '#fff3b5', .83);
      }
    }
    if (balls) {
      for (const [bx, bz, radius] of balls) {
        const x = 128 + 122 * bx, y = 128 + 122 * bz, size = 122 * radius;
        const shade = ctx.createRadialGradient(x, y, size * .75, x + 2, y + 3, 1.4 * size);
        shade.addColorStop(0, '#613211');
        shade.addColorStop(.38, 'rgba(121,59,9,.45)');
        shade.addColorStop(1, 'rgba(139,67,11,0)');
        dab(x + 2, y + 3, 1.4 * size, 1.4 * size, 0, shade);
        ctx.beginPath();
        ctx.arc(x, y, size * 1.04, 2.2 + rnd(), 3.68 + rnd() * .58);
        ctx.strokeStyle = '#ffe394';
        ctx.lineWidth = 1.55;
        ctx.stroke();
      }
    }
    ctx.lineCap = 'round';
    for (let k = 0; k < 33; k++) {
      const a = (k % 3 ? 3.22 : .33) + rnd() * .92;
      ctx.globalAlpha = .21 + rnd() * .61;
      ctx.beginPath();
      ctx.arc(128, 128, 107 + rnd() * 19, a, a + .012 + rnd() ** 3 * .28);
      ctx.strokeStyle = k % 2 ? '#fff6d0' : '#ffc577';
      ctx.lineWidth = .8 + rnd() * 1.81;
      ctx.stroke();
    }
  });
}

function stockSurface(radius) {
  const profile = [0, .23, .42, .59, .74, .88, .955, .989, 1];
  const sides = 40;
  const disc = new T.RingGeometry(0, 1, sides, profile.length - 1).rotateX(-Math.PI / 2);
  paint(disc, (color, x, y, z, i, pos) => {
    const r = profile[Math.floor(i / (sides + 1))];
    const a = turn * (i % (sides + 1)) / sides;
    x = r * Math.cos(a);
    z = -r * Math.sin(a);
    const ripple = Math.sin(11 * x + 4 * z) * Math.cos(8 * z - 5 * x);
    pos.setXYZ(i, radius * x, .004 * ripple + (r === 1 ? .012 : 0), radius * z);
    disc.attributes.uv.setXY(i, x * .5 + .5, .5 - z * .5);
    const shade = .87 + .09 * ripple + .11 * r + .09 * (z - x);
    color.setScalar(shade);
  });
  disc.computeVertexNormals();
  return disc;
}

function soupVessels(h, level, balls) {
  const {bowl, mesh, torus, dish, mat, instances, setInstance, dark, cream} = h;
  const pot = new T.Group(), porcelain = new T.Group();
  // Stock stays on the burner when the porcelain bowl moves to the counter.
  h.scene.add(pot);
  pot.position.set(-3, .4, -.7);
  bowl.add(porcelain);
  const profile = [[0, 0], [.87, 0], [1.06, .14], [1.12, .59], [1.06, .59], [1, .16], [.86, .08], [0, .08]];
  const metal = mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 40), mat('#443634', .39, .36), 0, 0, 0, pot, false);
  torus(1.09, .035, mat('#b1b6a9', .33, .4), 0, .59, 0, pot, false);
  for (const x of [-1.19, 1.19]) {
    const loop = mesh(new T.TorusGeometry(.164, .045, 5, 18).rotateX(Math.PI / 2), mat(dark), x, .42, 0, pot, false);
    loop.scale.z = 1.32;
  }
  dish(porcelain, 1.16, .6, cream, false);

  const stock = stockSurface(balls ? 1.018 : 1.07);
  const hot = brothMap(true, balls);
  const cooked = balls ? hot : brothMap(false);
  function layer(map, y, scale, opacity) {
    const material = paintedMaterial(opacity < 1 ? .245 : .55);
    material.map = map;
    material.opacity = opacity;
    material.transparent = opacity < 1;
    material.depthWrite = !material.transparent;
    const layer = mesh(stock, material, 0, y, 0, bowl, false);
    layer.scale.set(scale, 1, scale);
    layer.castShadow = layer.visible = false;
    if (material.transparent) layer.renderOrder = -1;
    return layer;
  }
  const water = layer(hot, level - .069, .965, 1);
  const surface = layer(hot, level, balls ? 1.028 : .981, .36);
  pot.add(water, surface);
  water.visible = true;
  const broth = layer(cooked, level - .064, .939, 1);
  broth.material.color.setScalar(.91);
  const sheen = layer(cooked, level, 1, balls ? .52 : .64);
  const bead = paint(new T.SphereGeometry(1, 6, 3), (color, x, y, z) => {
    color.set(y < 0 ? '#7c3b10' : x < -.15 && z < .1 ? '#fffcef' : y > .8 ? '#d99a46' : '#ffdc8a');
  });
  const bubbles = instances(bead, paintedMaterial(.19), 56, bowl);
  bubbles.castShadow = false;
  for (let i = 0; i < 56; i++) {
    const cluster = i % 14, part = Math.floor(i / 14);
    const angle = cluster * 2.4 + .37 + part * (.053 + .025 * Math.sin(cluster));
    const radius = .939 + .04 * Math.cos(2 * cluster + part) - .023 * part;
    const size = [.019, .028, .044, .03][part] * (1 + .26 * Math.sin(i * 2.31));
    setInstance(bubbles, i, Math.cos(angle) * radius, level + .002, Math.sin(angle) * radius,
      size, size * .62, size * (1.09 + .26 * Math.cos(i)), -angle);
  }
  const warmWater = new T.Color('#f1e9e3'), boiling = new T.Color('#fff5d3');
  const fire = heatView(metal, heat => {
    bubbles.count = 7 + Math.floor(49 * T.MathUtils.smoothstep(heat, .04, .87));
    water.material.color.lerpColors(warmWater, boiling, heat);
  });
  return function updateVessels(food, st, prepping = false) {
    const heating = st.kind === 'heat';
    porcelain.visible = !heating && !prepping;
    surface.visible = heating;
    const poured = !!(food.actions && food.actions.pour);
    const swipe = st.kind === 'pour' && st.gesture;
    const fill = poured ? 1 : swipe ? T.MathUtils.smoothstep(swipe.prev.y - swipe.start.y, 4, 96) : 0;
    broth.visible = sheen.visible = porcelain.visible && fill > 0;
    if (broth.visible) {
      // Preview the rising liquid on the current stroke. Only the existing
      // action flag leaves the stock in the bowl after release.
      const size = .489 + .511 * Math.sqrt(fill);
      const y = .19 + (level - .19) * fill;
      sheen.position.y = y;
      sheen.scale.set(size, 1, size);
      broth.position.y = Math.max(.169, y - .064);
      broth.scale.set(size * .939, 1, size * .939);
    }
    bubbles.visible = heating || (broth.visible && poured);
    if (heating) fire(st, food);
    else bubbles.count = 9;
    return heating ? 1 : fill;
  };
}

function riceNoodles({bowl, mesh}) {
  // Draw long bundles in the direction of the fold. Crossings at the back
  // and the left dip under the bamboo, bean curd and wood ears.
  const folds = [
    [[-.68,.2,-.08],[-.78,-.19,-.04],[-.5,-.55,-.012],[-.09,-.74,.026],[.39,-.62,-.015],
      [.74,-.28,-.05],[.79,.12,-.03],[.63,.45,.013],[.42,.62,-.08]],
    [[.17,-.66,-.08],[.51,-.38,-.02],[.71,-.07,.02],[.71,.25,.047],[.44,.56,.05],
      [.11,.74,.018],[-.21,.73,-.021],[-.51,.54,-.069],[-.38,.25,-.08]],
    [[-.6,-.32,-.084],[-.62,-.06,-.012],[-.43,.17,.033],[-.12,.3,.042],[.27,.24,.017],
      [.53,.02,.052],[.49,-.21,.02],[.2,-.39,-.02],[-.16,-.4,-.08]],
    [[-.23,.48,-.092],[.17,.57,.031],[.48,.36,.052],[.56,.07,.036],[.38,-.17,.051],
      [.04,-.25,.065],[-.32,-.15,.035],[-.46,.07,.026],[-.31,.19,-.091]],
    [[.32,-.58,-.088],[.04,-.46,.02],[-.17,-.21,.06],[-.13,.05,.111],[.1,.26,.087],
      [.35,.38,.045],[.48,.49,.015],[.23,.67,-.08]],
    [[-.42,.34,-.095],[-.2,.18,.038],[-.04,-.08,.097],[.17,-.18,.117],[.36,-.08,.103],
      [.34,.15,.058],[.12,.36,.038],[-.09,.54,-.023],[-.21,.46,-.08]],
    [[-.59,.05,-.07],[-.35,-.125,.028],[-.104,.032,.098],[.08,.07,.142],[.217,.01,.125],
      [.37,.122,.092],[.29,.297,.061],[.14,.4,-.058]],
    [[.58,-.29,-.073],[.44,-.199,-.018],[.15,.039,.021],[.102,.286,.026],[.157,.485,.065],
      [.378,.625,.064],[.535,.6,.04],[.758,.318,-.085]]
  ];
  const rice = new T.Color('#f5ddb2'), folded = new T.Color('#a96d32');
  const strands = [];
  folds.forEach((line, bundle) => {
    const count = bundle === 7 ? 2 : 3;
    for (let j = 0; j < count; j++) {
      const phase = bundle * 2.4 + j * 1.7;
      const path = line.map(([x, z, height], k) => {
        const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const wave = Math.sin(phase + 1.61 * k);
        const offset = ((j - (count - 1) / 2) * .059 + .024 * wave) / Math.hypot(dx, dz);
        x += .033 * Math.cos(phase + 1.313 * k) - dz * offset;
        z += .022 * Math.sin(phase * 2 + .87 * k) + dx * offset;
        const tuck = T.MathUtils.smoothstep(-x, .12, .35) * T.MathUtils.smoothstep(z, .035, .28)
          + T.MathUtils.smoothstep(-z, .16, .44) * T.MathUtils.smoothstep(Math.abs(x), .1, .39);
        return new T.Vector3(x, height + .023 * wave - .116 * tuck, z);
      });
      const tube = new T.TubeGeometry(new T.CatmullRomCurve3(path), 35, .027 + .002 * Math.cos(phase), 6);
      const tone = .85 + .118 * Math.cos(phase);
      paint(tube, (color, x, y, z, i, pos) => {
        const up = tube.attributes.normal.getY(i);
        const swell = .0024 * Math.sin(phase + 13 * tube.attributes.uv.getX(i));
        const nx = tube.attributes.normal.getX(i), nz = tube.attributes.normal.getZ(i);
        pos.setXYZ(i, x + swell * nx, y + swell * up, z + swell * nz);
        const light = T.MathUtils.clamp(.56 + 1.92 * y + .34 * up, 0, 1);
        const glint = Math.max(0, .87 * up - .45 * nx + .21 * nz - .84);
        color.lerpColors(folded, rice, light).multiplyScalar(tone + 2.8 * glint);
      });
      strands.push(tube);
    }
  });
  const noodles = mesh(mergeGeometries(strands), paintedMaterial(.29), 0, 0, 0, bowl, false);
  strands.forEach(strand => strand.dispose());
  const {position, color} = noodles.geometry.attributes;
  const plain = color.array.slice(), steeped = plain.slice();
  const amber = new T.Color('#bd5116');
  for (let i = 0; i < position.count; i++) {
    const dry = T.MathUtils.smoothstep(position.getY(i), -.042, .114);
    rice.fromBufferAttribute(color, i).lerp(amber, .91 * (1 - dry)).toArray(steeped, i * 3);
  }
  // Drained strands cannot run through the rising porcelain wall.
  const wet = position.array.slice(), drained = wet.slice();
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getZ(i));
    const min = soupFloor(r) - .333;
    drained[i * 3 + 1] = Math.max(min, wet[i * 3 + 1] * .87 - .026);
  }
  let wasWet;
  function settle(filled) {
    if (wasWet === filled) return;
    wasWet = filled;
    position.array.set(filled ? wet : drained);
    position.needsUpdate = true;
  }
  return {noodles, plain, steeped, settle};
}

function friedSkin() {
  return foodMap(128, 128, (ctx, rnd, dab) => {
    ctx.fillStyle = '#fff3d9';
    ctx.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 540; j++) {
      const x = rnd() * 128, y = rnd() * 128, r = .46 + rnd() ** 3 * 5;
      dab(x, y, r, r * .85, 0, '#a4420f', .58);
      dab(x - .58, y - .9, r * .78, r * .65, 0, '#fffac3', .92);
    }
  });
}

function luosifenGarnishes({bowl, instances, setInstance}) {
  const honey = new T.Color('#ffe082'), pickle = new T.Color('#9d501d');
  const sliver = paint(new T.BoxGeometry(1, 1, 1, 3, 1, 4), (color, x, y, z, i, pos) => {
    const bend = 1 - 4 * z * z;
    pos.setXYZ(i, x * (.86 - .68 * z) + .42 * bend, y + .53 * bend + .79 * z + .22 * x, z + .044 * x);
    color.lerpColors(pickle, honey, .31 + .58 * y + .18 * z + .23 * x + .22 * Math.cos(13 * x + z));
  });
  sliver.computeVertexNormals();
  const shoots = instances(sliver, paintedMaterial(.33), 15, bowl);
  shoots.material.map = foodMap(32, 128, (ctx, rnd, dab) => {
    ctx.fillStyle = '#ffefcd';
    ctx.fillRect(0, 0, 32, 128);
    for (let i = 0; i < 54; i++) {
      dab(rnd() * 32, rnd() * 128, .31 + rnd() * .87, rnd() * 42, .035,
        i % 4 ? '#af6021' : '#fffeda', .38);
    }
  });
  for (let i = 0; i < 15; i++) {
    const row = Math.floor(i / 5), col = i % 5;
    const x = -.725 + col * .126 + row * .031, z = -.176 - col * .103 - row * .01 + .041 * Math.sin(i);
    setInstance(shoots, i, x, .516 + row * .039 + .012 * Math.cos(i), z,
      .069 + .017 * Math.cos(i), .037, .448 + .086 * Math.sin(2 * i),
      1.01 - row * .32 + .58 * Math.cos(4 * i) + (i % 3 ? 0 : Math.PI));
    shoots.setColorAt(i, new T.Color().setScalar(.83 + .19 * Math.sin(i * 2.4)));
  }

  const crust = new T.Color('#933907'), gold = new T.Color('#ffb642');
  const skin = paint(new T.BoxGeometry(1, 1, 1, 10, 1, 4), (color, x, y, z, i, pos) => {
    const fold = Math.cos(17 * x + 2.8 * z) + .33 * Math.sin(10 * z - x);
    const blister = Math.sin(34 * x - 21 * z) * Math.cos(16 * z + 7 * x);
    pos.setXYZ(i, x * (1 + .22 * z), y + .66 * fold + 2.15 * z * z + .25 * blister + .61 * x,
      z + .089 * Math.sin(14 * x) - .13 * x * x);
    color.lerpColors(crust, gold, .48 + .22 * fold + .35 * y + .21 * blister + .1 * x);
  });
  skin.computeVertexNormals();
  const tofu = instances(skin, paintedMaterial(.47), 7, bowl);
  tofu.material.map = friedSkin();
  for (let i = 0; i < 7; i++) {
    const row = Math.floor(i / 3), x = i === 6 ? .48 : .196 + i % 3 * .194 + .098 * row;
    const z = i === 6 ? -.445 : -.547 + row * .21 + .047 * Math.sin(i * 2.13);
    setInstance(tofu, i, x, .533 + row * .063 + i % 2 * .022, z,
      .397 + .075 * Math.sin(i), .065, .257 + .048 * Math.cos(i), i * 1.86 - .48);
    tofu.setColorAt(i, new T.Color().setScalar(.83 + .18 * Math.sin(i * 1.58)));
  }

  // Wood ears curl upwards from a pinched foot to a thin, fluted amber edge.
  const base = new T.Color('#1a0d13'), edge = new T.Color('#a15330');
  const fan = paint(new T.PlaneGeometry(1, 1, 17, 4), (color, x, y, z, i, pos) => {
    const t = y + .5, a = x * 3.95, wave = Math.cos(5.3 * a + t);
    const r = .19 + t * (.75 + .11 * wave);
    pos.setXYZ(i, r * Math.sin(a), -.44 + t * t * .78 + t * (.244 * wave + x * .42), .33 - r * Math.cos(a));
    color.lerpColors(base, edge, t * t * t * (.49 + .33 * wave + .16 * x));
  });
  fan.computeVertexNormals();
  const fungus = paintedMaterial(.295);
  fungus.side = T.DoubleSide;
  const ears = instances(fan, fungus, 8, bowl);
  for (let i = 0; i < 8; i++) {
    const x = -.694 + (i % 4) * .159 + .052 * Math.sin(i);
    const z = .198 + Math.floor(i / 4) * .205 + .048 * Math.cos(2 * i) + .067 * (i % 4);
    setInstance(ears, i, x, .562 + i % 3 * .023, z, .212 + .034 * Math.cos(i), .166, .197, i * 2.4);
  }
  return {shoots, tofu, ears};
}

// A single 64px oil film. Lobes touch and overlap, with a broken amber line
// where light catches the thinning edge. No texture uploads during a stroke.
function oilFilm() {
  const size = 64, pixels = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + .5) * 2 / size - 1, z = (j + .5) * 2 / size - 1;
      const a = Math.atan2(z, x);
      const radius = .79 + .11 * Math.cos(3 * a) + .07 * Math.sin(5 * a) + .026 * Math.cos(9 * a);
      const d = Math.sqrt(x * x + z * z) / radius;
      const rim = Math.max(0, 1 - 8 * Math.abs(d - .87));
      const glint = rim * Math.max(0, Math.sin(2 * a + .56)) ** 6;
      const honey = .5 + .5 * Math.cos(4 * x - 3 * z);
      const p = (j * size + i) * 4;
      pixels[p] = Math.min(255, 199 + 36 * honey + 48 * rim);
      pixels[p + 1] = 28 + 32 * honey + 58 * rim + 98 * glint;
      pixels[p + 2] = 4 + 9 * rim + 104 * glint;
      pixels[p + 3] = (145 + 42 * honey + 61 * rim) * (1 - T.MathUtils.smoothstep(d, .88, 1));
    }
  }
  const map = new T.DataTexture(pixels, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function chilliOil({bowl, instances, setInstance}, level, {noodles, plain, steeped}) {
  const film = new T.MeshBasicMaterial({
    map: oilFilm(), transparent: true, depthWrite: false, toneMapped: false
  });
  const oil = instances(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), film, 80 * 3, bowl);
  oil.castShadow = oil.receiveShadow = false;
  const {position, color, normal} = noodles.geometry.attributes;
  const legacy = Array.from({length: 40}, (_, i) => {
    const a = turn * i / 40, r = .77 + .074 * Math.sin(3 * a) + .047 * Math.cos(7 * a);
    return {x: r * Math.cos(a), z: r * Math.sin(a)};
  });

  function pool(i, x, z, length, width, angle) {
    const r = Math.hypot(x, z), limit = Math.min(1, 1 / (r || 1));
    const scale = Math.min(1, (1.055 - r * limit) / Math.max(length, width));
    setInstance(oil, i, x * limit, level + .007, z * limit, length * scale, 1, width * scale, -angle);
  }

  // Stain the actual exposed noodle vertices where the rice occludes the film.
  // Keep the strongest stain so repeated passes cannot turn the rice solid red.
  function stain(x, z, width) {
    const extent = width * width;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < 0 || normal.getY(i) < 0) continue;
      const dx = position.getX(i) - x, dz = position.getZ(i) - z;
      const d = dx * dx + dz * dz;
      if (d >= extent) continue;
      const amount = (1 - d / extent) * (.55 + .41 * normal.getY(i));
      const j = i * 3;
      color.array[j + 1] = Math.min(color.array[j + 1], steeped[j + 1] * (1 - amount));
      color.array[j + 2] = Math.min(color.array[j + 2], steeped[j + 2] * (Math.max(0, 1 - 1.18 * amount)));
    }
  }

  let lastTrail, lastCount = 0, lastBroth;
  return function updateOil(trail, progress, inBroth) {
    const points = trail && trail.length ? trail : legacy;
    const count = inBroth ? (points === legacy ? Math.floor(progress * legacy.length) : Math.min(80, points.length)) : 0;
    const reset = lastBroth !== inBroth || lastTrail !== points || count < lastCount;
    if (!reset && count === lastCount) return;
    if (reset) color.array.set(inBroth ? steeped : plain);
    for (let i = reset ? 0 : lastCount; i < count; i++) {
      const {x, z} = points[i], prev = points[i - 1];
      const tangent = prev ? Math.atan2(z - prev.z, x - prev.x) : Math.atan2(x, -z);
      const angle = tangent + .32 * Math.sin(3.7 * i);
      const width = .093 + .042 * Math.sin(i * 1.44) + .029 * Math.cos(i * .8);
      const k = i * 3;
      pool(k, x, z, .143 + .059 * Math.sin(i * 2.25), width, angle);
      // Unequal lobes break the ribbon up into slicks and a few pinprick drops.
      const a = angle + (i % 3 ? 1.37 : -1.32);
      const side = .049 + .028 * Math.cos(i * 1.73);
      const gap = prev ? Math.hypot(x - prev.x, z - prev.z) : 0;
      if (gap > .18 && gap < .43) {
        // Reuse the side lobe for sparse samples. Leave large jumps unconnected.
        const mx = (x + prev.x) / 2, mz = (z + prev.z) / 2;
        pool(k + 1, mx, mz, gap * .54, .039 + side * .56, tangent);
        stain(mx, mz, .085);
      } else {
        pool(k + 1, x + width * Math.cos(a), z + width * Math.sin(a), side * 1.48, side, angle + .56);
      }
      const d = width + .047 + .022 * Math.sin(i * 2.41);
      pool(k + 2, x - d * Math.cos(a), z - d * Math.sin(a), .024, .017 + .009 * Math.cos(i), a);
      stain(x, z, .084 + .65 * width);
    }
    oil.count = 3 * count;
    if (count) oil.instanceMatrix.needsUpdate = true;
    color.needsUpdate = true;
    lastBroth = inBroth;
    lastTrail = points;
    lastCount = count;
  };
}

// Interior profile of the shared 1.16 by .60 porcelain bowl.
function soupFloor(r) {
  return .162 + .184 * Math.max(0, r - .418) + .263 * Math.max(0, r - .603)
    + .385 * Math.max(0, r - .835);
}

function drainedShadow(h, layout) {
  const disc = new T.RingGeometry(0, .945, 36, 15).rotateX(-Math.PI / 2);
  const pos = disc.attributes.position;
  const color = new T.BufferAttribute(new Float32Array(pos.count * 4), 4);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    pos.setY(i, soupFloor(r) + .005);
    let weight = layout ? 0 : .58 * (1 - T.MathUtils.smoothstep(r, .31, .922));
    if (layout) {
      for (const [bx, bz, s] of layout) {
        const distance = Math.hypot(x - bx - .038, z - bz - .026) / s;
        weight = Math.max(weight, .83 * (1 - T.MathUtils.smoothstep(distance, .55, 1.36)));
      }
    }
    color.setXYZW(i, .11, .035, .008, weight * (1 - T.MathUtils.smoothstep(r, .86, .945)));
  }
  disc.setAttribute('color', color);
  const shadow = h.mesh(disc, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false
  }), 0, 0, 0, h.bowl, false);
  shadow.castShadow = shadow.receiveShadow = false;
  return shadow;
}

// Shorter folds lie on the inside of the bowl, supporting the drained
// bundles. Cull the whole bed once it is hidden below the broth.
function lowerFolds(h) {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const line = [];
    for (let k = 0; k <= 15; k++) {
      const a = k * .39 + i * 2.4, r = .237 + .081 * i + .055 * Math.cos(a * 3 + i);
      const x = r * Math.cos(a) + .037 * Math.cos(2 * i);
      const z = r * Math.sin(a) + .049 * Math.sin(i + a * 4);
      const height = soupFloor(Math.hypot(x, z)) + .029 + .017 * Math.sin(a * 4 + i);
      line.push(new T.Vector3(x, height, z));
    }
    const curl = new T.TubeGeometry(new T.CatmullRomCurve3(line), 41, .033, 5);
    paint(curl, (color, x, y, z, j) => {
      color.set('#d3a461').multiplyScalar(.61 + .31 * curl.attributes.normal.getY(j));
    });
    parts.push(curl);
  }
  const base = h.mesh(mergeGeometries(parts), paintedMaterial(.42), 0, 0, 0, h.bowl, false);
  base.castShadow = false;
  parts.forEach(part => part.dispose());
  return base;
}

function luosifen(h) {
  const level = .515;
  const updateVessels = soupVessels(h, level);
  const rice = riceNoodles(h);
  const {noodles} = rice;
  const {shoots, tofu, ears} = luosifenGarnishes(h);
  // An ingredient is either in the source dish or in the noodles. Reparent
  // the same instanced mesh so a cancelled gesture can put it back exactly.
  const piles=[shoots,tofu,ears];
  const nests=[[-.04,-.151,.008],[.032,-.13,-.01],[.205,-.157,.006]];
  function plate(portions){
    piles.forEach((part,i)=>{
      const added=portions>i, parent=added?h.bowl:h.source;
      if(part.count&&part.parent===parent)return;
      parent.add(part);part.count=part.instanceMatrix.count;
      if(added){
        part.position.set(0,0,0);part.scale.setScalar(1);
      }else{
        part.position.set(...nests[i]);part.scale.set(.621,.733,.621);
      }
    });
  }
  const updateOil = chilliOil(h, level, rice);
  const bed = drainedShadow(h), base = lowerFolds(h);
  const swell = heatView(noodles, heat => {
    const rise = T.MathUtils.smoothstep(heat, 0, .73);
    noodles.scale.set(.79 + .21 * rise, .73 + .27 * rise, .79 + .21 * rise);
    noodles.rotation.y = -.19 * (1 - rise);
    noodles.updateMatrixWorld();
  });
  return function update(s, st) {
    const {fillings, actions = {}, oilTrail} = s.food;
    const fill = updateVessels(s.food, st);
    bed.visible = fill < .2;
    base.visible = fill < .81;
    rice.settle(fill > .58);
    noodles.position.y = .334 + (level - .334) * fill;
    if (st.kind === 'heat') swell(st, s.food);
    else {
      noodles.scale.setScalar(1);
      noodles.rotation.y = 0;
    }
    plate(fillings.length);
    const angle = st.kind === 'drizzle' ? st.angle || s.food.mixed || 0 : 0;
    updateOil(oilTrail, actions.drizzle ? 1 : T.MathUtils.clamp(angle / turn, 0, 1), !!actions.pour);
  };
}

// Run the long fibres through the cut, then break them up into tiny warm
// flecks on the formed ball. The colour of cooked lean is controlled separately.
function beefGrain(formed) {
  return foodMap(256, 128, (ctx, rnd, dab) => {
    ctx.fillStyle = '#eee2d7';
    ctx.fillRect(0, 0, 256, 128);
    ctx.lineCap = 'round';
    for (let j = 0; j < 680; j++) {
      const x = rnd() * 256, y = rnd() * 128;
      const length = formed ? 2 + rnd() * 10 : 4 + rnd() * 29;
      const dx = (rnd() - .5) * length * .77;
      ctx.strokeStyle = j % 3 ? '#fffcdf' : '#822311';
      ctx.lineWidth = .55 + 1.35 * rnd();
      ctx.globalAlpha = rnd() * (formed ? .24 : .32);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dx * .5 + 2.3, y + length * .47, x + dx, y + length);
      ctx.stroke();
    }
    for (let j = 0; j < (formed ? 1150 : 700); j++) {
      const x = rnd() * 256, y = rnd() * 128;
      const r = .48 + rnd() ** 3 * (formed ? 2.12 : 1.48);
      dab(x, y, r * 1.31, r * .81, j, '#723324', .19 + rnd() * .48);
      dab(x - .48, y - .58, r * .83, r * .47, j, '#fff7df', .7);
    }
  });
}

function endGrain() {
  return foodMap(256, 256, (ctx, rnd, dab) => {
    ctx.fillStyle = '#da9a5e';
    ctx.fillRect(0, 0, 256, 256);
    for (let ring = 2; ring < 182; ring += 1.5 + rnd() * 4) {
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const a = turn * i / 80;
        const r = ring * (1 + .028 * Math.sin(4 * a + .2) + .018 * Math.sin(9 * a + ring * .035));
        ctx.lineTo(102 + r * Math.cos(a), 139 + .93 * r * Math.sin(a));
      }
      ctx.strokeStyle = ring % 4 > 2 ? '#733312' : '#ffeaba';
      ctx.globalAlpha = .07 + .32 * rnd();
      ctx.lineWidth = .32 + .87 * rnd();
      ctx.stroke();
    }
    for (let i = 0; i < 325; i++) {
      dab(rnd() * 256, rnd() * 256, 1 + rnd() ** 3 * 32, .43, i * .9, i % 3 ? '#783619' : '#ffefba', .17);
    }
  });
}

// One sheet for both cuts. Initially the three centre columns sit underneath
// the board. Beating draws them up into the same surface as the surrounding
// meat, so the last stroke leaves neither an outline nor an overlapping seam.
function poundedBeef(board, mesh) {
  const across = 44, rows = 34;
  const geometry = new T.PlaneGeometry(2, 2, across, rows);
  const {position} = geometry.attributes;
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  geometry.setAttribute('color', colors);
  const material = paintedMaterial(.56);
  material.map = beefGrain(false);
  const beef = mesh(geometry, material, 0, .184, 0, board, false);
  const lean = new T.Color('#962928'), fat = new T.Color('#dfaa8c');
  const paste = new T.Color('#bc5845'), tint = new T.Color();
  let lastHits = -1;

  return function shape(hits, squeezed) {
    beef.visible = squeezed < 3;
    if (!beef.visible) return;
    beef.position.z = squeezed * .26;
    beef.scale.set(1 - squeezed * .055, 1, 1 - squeezed / 3);
    if (hits === lastHits) return;
    lastHits = hits;
    const joined = T.MathUtils.smoothstep(hits, 2, 8);
    material.roughness = .53 - .107 * joined;
    for (let i = 0; i < position.count; i++) {
      const col = i % (across + 1) - across / 2;
      const side = Math.sign(col);
      const blows = side < 0 ? Math.ceil(hits / 2) : Math.floor(hits / 2);
      const u = col * 2 / across, v = Math.floor(i / (across + 1)) * 2 / rows - 1;
      const w = Math.max(0, Math.abs(col) - 1) * 2 / (across / 2 - 1) - 1;
      const grain = Math.sin(5 * v + 1.6 * w + side);
      const vein = Math.cos(8 * w + 2 * v + 1.8 * grain + .58 * Math.cos(9 * v - 5 * w));
      const branching = Math.cos(22 * w - 6 * v + 2 * Math.sin(11 * v + w));
      const marble = Math.max(0, (vein - .83) * (1.75 + 1.14 * branching),
        .32 * Math.max(0, branching - .72), (w + .12 * grain - .68) * 1.87);
      const cutX = side * (.55 - .025 * blows + .062 * v + .016 * grain +
        w * (.35 + .017 * blows) * Math.sqrt(1 - .38 * v * v));
      const cutZ = v * (.645 + .026 * blows) * (1 - .16 * w ** 4) + .029 * side * w;
      const cutY = Math.pow((1 - w * w) * (1 - v * v), .24) * (.35 - .039 * blows + .017 * grain);

      // Folded ridges run across the old divide. The outside flares into
      // short uneven smears; fine fat streaks break up as the grain shortens.
      const curl = Math.sin(5 * u - 2 * v), ridge = Math.cos(17 * v + 6 * u + 2.7 * curl);
      const fibre = Math.sin(38 * v + 8 * u + 4 * curl + 1.5 * Math.sin(12 * u + 3 * v));
      const fold = Math.cos(8 * u + 3 * v) * Math.sin(8 * v + 2 * curl);
      // Bend one axis at a time so the fluted edges never fold back on themselves.
      const x = .91 * u * Math.sqrt(1 - .43 * v * v), z = .694 * v * Math.sqrt(1 - .43 * u * u);
      const pasteX = x + .052 * z + .041 * Math.sin(10 * z + 3 * x) + .018 * Math.cos(22 * z + 4 * x);
      const pasteZ = z + .04 * Math.sin(5 * pasteX - 2 * z) + .022 * Math.sin(17 * pasteX + z);
      const rise = Math.pow((1 - u * u) * (1 - v * v), .35);
      const depth = .202 + .014 * (8 - hits) + .023 * u * (hits % 2);
      const pasteY = rise * (depth + .032 * fold + .016 * ridge + .018 * fibre);
      const height = T.MathUtils.lerp(cutY, pasteY, joined);
      position.setXYZ(i, T.MathUtils.lerp(cutX, pasteX, joined), height - .019,
        T.MathUtils.lerp(cutZ, pasteZ, joined));

      const minced = blows * .25;
      const fleck = Math.max(0, fibre * Math.cos(21 * u - 9 * v) - .74);
      tint.lerpColors(lean, fat, marble).lerp(paste, minced).lerp(fat, 2.7 * fleck * minced);
      tint.multiplyScalar(.65 + .35 * Math.min(1, height * 5) + (1 - minced) * .085 * grain +
        minced * (.14 * ridge + .1 * fibre + .12 * fold));
      colors.setXYZ(i, tint.r, tint.g, tint.b);
    }
    position.needsUpdate = colors.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  };
}

function poundingBlock(h) {
  const {bowl, cylinder, torus, mesh, wood, dark, setInstance} = h;
  const board = new T.Group();
  bowl.add(board);
  cylinder(1.21, 1.2, .21, wood, 0, .065, 0, board, false);
  torus(1.2, .026, dark, 0, .055, 0, board, false);
  cylinder(1.165, 1.17, .018, new T.MeshStandardMaterial({map: endGrain(), roughness: .83}),
    0, .175, 0, board, false);
  const shade = contacts(h, board, 2, .56);
  const shape = poundedBeef(board, mesh);
  return function updateBlock(prepping, hits, squeezed) {
    board.visible = prepping;
    if (!prepping) return;
    shape(hits, squeezed);
    shade.count = squeezed < 3 ? 2 : 0;
    for (let i = 0; i < shade.count; i++) {
      const t = T.MathUtils.smoothstep(hits, 0, 8);
      setInstance(shade, i, (i ? 1 : -1) * (.55 - .18 * t), .187, squeezed * .255 + .03,
        .46 + .24 * t, 1, .79 * (1 - squeezed / 3));
    }
    shade.instanceMatrix.needsUpdate = true;
  };
}

function handFormedBall() {
  // The pinched tail and shallow folds catch the light differently as each
  // ball turns. Keep the cut-off base flat enough to rest on the board.
  const sphere = paint(new T.SphereGeometry(1, 28, 19).rotateX(1.47), (color, x, y, z, i, pos) => {
    const fold = Math.sin(4 * x + 3 * y + z) * Math.cos(5 * z - 2 * x);
    const grain = Math.sin(47 * x + 65 * y + 43 * z + 3.1 * Math.sin(12 * z - 9 * x)) * Math.cos(26 * y - 19 * z);
    const pore = Math.max(0, -.48 - grain), fat = Math.max(0, grain - .47);
    const pinch = Math.max(0, 1 - 6 * ((x + .19) ** 2 + (z - .36) ** 2)) * Math.max(0, y);
    const r = 1 + .035 * fold + .015 * grain - .037 * pore + .068 * pinch;
    const shade = .81 + .26 * y + .11 * fold + .078 * grain - .47 * pore;
    pos.setXYZ(i, x * r, Math.max(-.91, y * r), z * r);
    color.setRGB(shade + 1.15 * fat, shade + 1.59 * fat, shade + 1.82 * fat);
  });
  sphere.computeVertexNormals();
  return sphere;
}

function beefBalls(h) {
  const {bowl, instances, setInstance} = h;
  const updateBlock = poundingBlock(h);
  // Match each stock meniscus to its ball, including the lopsided outer ring.
  const layout = [
    [-.61, -.12, .286], [-.173, -.606, .295], [.457, -.421, .282],
    [.522, .25, .307], [-.118, .572, .284], [-.037, -.026, .277]
  ];
  const updateVessels = soupVessels(h, .46, layout);
  const balls = instances(handFormedBall(), paintedMaterial(.42), layout.length, bowl);
  balls.material.map = beefGrain(true);
  const shade = contacts(h, bowl, layout.length, .65);
  const drained = drainedShadow(h, layout);
  for (let i = 0; i < layout.length; i++) {
    balls.setColorAt(i, new T.Color().setScalar(.94 + .1 * Math.cos(i * 2.4)));
  }
  const raw = new T.Color('#bd554b'), cooked = new T.Color('#bb967c'), over = new T.Color('#a47652');
  const fire = heatView(balls, heat => {
    const done = T.MathUtils.smoothstep(heat, .06, .69);
    balls.material.color.lerpColors(raw, cooked, done).lerp(over, T.MathUtils.smoothstep(heat, .82, 1.1));
    balls.material.roughness = .49 - done * .11;
  });
  let onBoard;
  return function update(s, st) {
    const {actions = {}} = s.food;
    const prepping = st.kind === 'pound' || st.kind === 'squeeze';
    const squeezed = actions.squeeze || 0;
    updateBlock(prepping, actions.pound || 0, squeezed);
    const fill = updateVessels(s.food, st, prepping);
    fire(st, s.food);
    balls.count = prepping ? squeezed * 2 : layout.length;
    shade.count = prepping ? balls.count : 0;
    drained.visible = fill < .14 && !prepping;
    if (onBoard === prepping) return;
    onBoard = prepping;
    for (let i = 0; i < layout.length; i++) {
      const [bx, bz, size] = layout[i];
      const x = prepping ? (i % 2 ? .31 : -.31) + .018 * Math.cos(i) : bx;
      const z = prepping ? Math.floor(i / 2) * .535 - .535 + .012 * Math.sin(i) : bz;
      const radius = prepping ? .248 : size;
      const height = prepping ? .235 : radius * .89;
      const floor = prepping ? .184 : soupFloor(Math.hypot(bx, bz));
      const y = floor + height * (prepping ? .91 : .862);
      setInstance(balls, i, x, y, z, radius, height, radius * (.971 + .02 * Math.cos(i)), i * 2.4);
      setInstance(shade, i, x + .025, floor + .004, z + .024, radius * 1.29, 1, radius * 1.23);
    }
    balls.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true;
  };
}

export function buildPair(city, h) {
  if (city.id === 'liuzhou') {
    pickleJars(h);
    return luosifen(h);
  }
  if (city.id === 'shantou') {
    gongfuTea(h);
    return beefBalls(h);
  }
}
