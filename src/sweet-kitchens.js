import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {foodMap, contacts, heatView} from './soup-sweet-surfaces.js';

const turn = Math.PI * 2;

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

function vessel(profile, segments = 36) {
  const path = profile.map(([radius, height]) => new T.Vector2(radius, height));
  return tint(new T.LatheGeometry(path, segments), profile.map(point => point[2]));
}

function baiRoses({mesh, mat}) {
  const x = 3.17, z = -2.93;
  const vase = vessel([[0,0,'#28405a'],[.105,0,'#2e5574'],[.16,.107,'#e9e1ca'],
    [.162,.195,'#325379'],[.151,.229,'#fef1d5'],[.066,.317,'#234565'],
    [.053,.389,'#f3dfb6'],[.086,.408,'#23416a'],[.04,.412,'#13283f'],[0,.352,'#14172b']], 18);
  mesh(vase, painted(.33), x, .758, z);
  for (let i = -1; i <= 1; i++) {
    const len = i ? .265 : .376;
    mesh(new T.CylinderGeometry(.009,.009,len,5), mat('#526334'),
      x + i * .072, 1.129 + len * .42, z).rotation.z = -i * .59;
    const px = x + i * .15, py = i ? 1.364 : 1.486;
    for (let j = 0; j < 5; j++) {
      const a = j * turn / 5;
      const petal = mesh(new T.SphereGeometry(1, 6, 4), mat(j % 3 ? '#af3443' : '#d06a68'),
        px + .041 * Math.cos(a), py + .041 * Math.sin(a), z + .02 * Math.cos(j));
      petal.scale.set(.048,.059,.046);
      petal.rotation.z = a;
    }
    mesh(new T.SphereGeometry(.048, 7, 4), mat('#822732'), px, py, z + .033);
    const leaf = mesh(new T.SphereGeometry(1, 6, 3), mat('#56632b'), x + i * .107, 1.24, z + .022);
    leaf.scale.set(.032, .091, .024);
    leaf.rotation.z = i ? -i * .91 : .43;
  }
}

function islandBasket({mesh, mat}) {
  const basket = vessel([[0,0,'#86502f'],[.123,0,'#85522c'],[.178,.074,'#c58540'],
    [.185,.122,'#c69955'],[.201,.143,'#844420'],[.184,.149,'#efba62'],[.166,.122,'#96511e'],
    [0,.056,'#854221']], 18);
  mesh(basket, painted(.71), 3.07, .758, -2.936).scale.x = 1.85;
  for (let i = 0; i < 4; i++) {
    const a = i ? (i - 2) * .19 : .065, top = i === 0;
    const shell = mesh(new T.SphereGeometry(1, 10, 6), mat(i % 2 ? '#744121' : '#94552c'),
      3.07 + a, top ? 1.08 : .899, -2.928 + .034 * Math.sin(i * 4));
    shell.rotation.z = a * 3 - .15;
    shell.scale.set(.108, .136, .115);
  }
}

// Bake shading into the geometry once, including for the instanced ingredients.
function shade(geometry, paint) {
  const {position} = geometry.attributes;
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  const color = new T.Color();
  for (let i = 0; i < position.count; i++) {
    paint(color, position.getX(i), position.getY(i), position.getZ(i), i);
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  geometry.setAttribute('color', colors);
  return geometry;
}

function painted(roughness) {
  return new T.MeshStandardMaterial({vertexColors: true, roughness});
}

function sheetRelief(x, z) {
  const u = x / 1.12, v = z / .87, edge = Math.max(u ** 8, v ** 8);
  const fold = Math.sin(17 * x + 1.7 * Math.sin(z * 5)) * Math.cos(z * 8 - x);
  const grain = Math.sin(x * 37 - z * 19) * Math.cos(z * 23);
  const bubble = Math.max(0, Math.cos(x * 23 + Math.sin(z * 11)) * Math.sin(19 * z + x * 3)) ** 3;
  const lift = .006 * fold + .003 * grain + .009 * bubble + edge * (.007 + .008 * Math.sin(9 * x + 13 * z));
  return {u, v, edge, fold, grain, lift};
}

// Toasted milk solids gather in lacy clusters on the stretched curd.
// Paint once, reveal the second face with the heat gauge, and re-use
// that same grain across the outside of the folded ribbon.
function curdMap(roast) {
  return foodMap(256, 256, (ctx, rnd, dab) => {
    ctx.fillStyle = roast ? '#ffdc91' : '#fffaed';
    ctx.fillRect(0, 0, 256, 256);
    ctx.lineCap = 'round';
    for (let i = 0; i < 790; i++) {
      const x = rnd() * 256, y = rnd() * 256, length = 3 + rnd() * 44;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 4 * Math.sin(.03 * y) + 4 * rnd(), y + length * .54,
        x + rnd() * 6 - 3, y + length);
      ctx.globalAlpha = .09 + .25 * rnd();
      ctx.lineWidth = .42 + 1.35 * rnd();
      ctx.strokeStyle = i % 3 ? '#fffeda' : roast ? '#b46321' : '#deb064';
      ctx.stroke();
    }
    for (let i = 0; i < 115; i++) {
      const x = 256 * rnd(), y = 256 * rnd(), size = 1 + 11 * rnd() ** 3;
      const heat = roast ? .27 + .73 * rnd() : .12;
      const a = i * .71;
      dab(x, y, size * 2, size * 1.74, a, '#cb6724', .13 * heat);
      dab(x, y, size * 1.36, size, a, '#c35b12', .51 * heat);
      dab(x - 1, y - .6, size * 1.16, size * .84, a, '#fff9c5', roast ? .64 : .97);
      for (let j = 0; j < 14; j++) {
        const b = turn * rnd(), r = size * rnd();
        const dx = x + r * Math.cos(b), dy = y + .86 * r * Math.sin(b);
        const w = .44 + size * rnd() * .53;
        dab(dx, dy, w, .73 * w, b, j % 3 ? '#af4613' : '#873411', heat * (.28 + .68 * rnd()));
      }
    }
    for (let i = 0; i < 640; i++) {
      const size = .26 + rnd() ** 2 * 1.8;
      dab(rnd() * 256, rnd() * 256, size, .81 * size, i, i % 2 ? '#8e330e' : '#fffdd9', roast ? .48 : .095);
    }
  });
}

function milkSkin(coarse=false) {
  const skin = new T.BoxGeometry(2.24, .052, 1.74, coarse?12:41, 1, coarse?9:33);
  const honey = new T.Color('#d48743'), toast = new T.Color('#a54b1a');
  shade(skin, (color, x, y, z, i) => {
    const {u, v, edge, fold, grain, lift} = sheetRelief(x, z);
    // Tuck in the corners so the membrane sits inside the brazier lip and
    // the serving plate. The lower face becomes the brush plane on flipping.
    skin.attributes.position.setXYZ(i, x * (1 - .138 * v ** 6 + .016 * grain + .008 * Math.sin(z * 9)),
      y + Math.sign(y) * lift, z * (1 - .159 * u ** 6 + .018 * fold + .01 * Math.cos(x * 14)));
    if (y < 0) skin.attributes.uv.setXY(i, .5 + v * .49, .5 + u * .49);
    const browning = .12 - .092 * fold + .058 * grain + edge * (.52 + .19 * grain);
    color.set('#fffbea').lerp(y < 0 ? toast : honey, browning);
  });
  skin.computeVertexNormals();
  return skin;
}

function rosePetal() {
  const petal = new T.SphereGeometry(1, 9, 5);
  shade(petal, (color, x, y, z, i) => {
    petal.attributes.position.setXYZ(i, x, y * .71 + .62 * z * z + .31 * x + .25 * Math.sin(x * 4),
      z * (1 + .42 * x) + .22 * x * x);
    color.set(x < -.2 ? '#660a23' : z > .36 ? '#ff9370' : y > .63 ? '#ff5260' : '#b41538');
  });
  petal.computeVertexNormals();
  return petal;
}

function roseBrush(skin, petals, {mesh, setInstance}) {
  // Reuse the flipped (-Y) face, including its ridges and toasted lip.
  // The glaze is a single translucent film over the blisters.
  const base = skin.geometry, face = base.groups[3];
  const {position, normal} = base.attributes;
  const film = new T.BufferGeometry();
  film.setIndex(base.index);
  film.setDrawRange(face.start, face.count);
  film.setAttribute('position', position);
  film.setAttribute('normal', normal);
  const uv = base.attributes.uv.clone();
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / 2.24, .5 - position.getZ(i) / 1.74);
  }
  film.setAttribute('uv', uv);

  const width = 224, height = 174; // 100 texels per unit, no mipmap rebuilds during a drag
  const pixels = new Uint8Array(width * height * 4);
  const map = new T.DataTexture(pixels, width, height);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.colorSpace = T.SRGBColorSpace;
  const syrup = mesh(film, new T.MeshStandardMaterial({
    map, roughness: .24, transparent: true, depthWrite: false
  }), 0, skin.position.y + .009, 0, skin.parent, false);
  syrup.renderOrder = 1;
  syrup.rotation.x = Math.PI;
  syrup.castShadow = syrup.visible = false;

  // Bristles follow the swipe, but their phase is anchored to the cheese.
  // Neighbouring samples join into long streaks even on the return stroke.
  function stroke(x, z, angle) {
    const cx = x * 100, cz = z * 100;
    const c = Math.cos(angle), s = Math.sin(angle);
    const x0 = Math.max(-width / 2, Math.floor(cx - 24)), x1 = Math.min(width / 2, cx + 24);
    const z0 = Math.max(-height / 2, Math.floor(cz - 24)), z1 = Math.min(height / 2, cz + 24);
    for (let v = z0; v < z1; v++) {
      for (let u = x0; u < x1; u++) {
        const dx = u - cx, dz = v - cz;
        const along = (dx * c + dz * s) / 23, across = (dz * c - dx * s) / 12;
        const falloff = 1 - along * along - across * across;
        if (falloff <= 0) continue;
        const run = u * c + v * s, cross = v * c - u * s;
        const strand = cross + 2.7 * Math.sin(.049 * run + .042 * cross);
        const bristle = .62 * Math.cos(.81 * strand + Math.sin(.23 * cross + .036 * run))
          + .38 * Math.cos(1.87 * strand - .052 * run);
        const pool = .23 * Math.cos(.19 * strand + Math.sin(.1 * cross))
          + .77 * Math.sin(.11 * u + .063 * v + 2 * Math.sin(.087 * v)) * Math.cos(.16 * v - .047 * u);
        // Drag out the wet edge unevenly and leave the four corners golden.
        const lip = Math.min(106 - Math.abs(u), 81 - Math.abs(v));
        const edge = lip - .0014 * Math.abs(u * v) + 4 * bristle + 9 * pool + 5 * Math.sin(u * .18 + v * .123);
        const pressure = Math.min(1, 2.5 * falloff, lip / 5, edge / 14);
        if (pressure <= 0) continue;
        const tornPetal = Math.cos(.21 * u + .47 * v + 2 * pool) * Math.sin(.45 * v - .058 * u);
        const pulp = Math.max(0, tornPetal - .39);
        const alpha = Math.min(250, Math.round(pressure * (198 + 48 * pool + 16 * bristle + 69 * pulp)));
        const offset = ((v + height / 2) * width + u + width / 2) * 4;
        // Take the denser wash once, so overlap never hides all the toast.
        if (alpha <= pixels[offset + 3]) continue;
        const glint = Math.max(0, bristle - .58) * Math.max(0, Math.cos(.13 * run + .12 * strand)) ** 3;
        const syrupDepth = .5 + .5 * Math.sin(.185 * cross + .092 * run + pool * 4);
        pixels[offset] = Math.min(255, 121 - 46 * pool + 41 * syrupDepth + 83 * pulp + 324 * glint);
        pixels[offset + 1] = 4 + 9 * syrupDepth + 46 * pulp + 395 * glint;
        pixels[offset + 2] = 21 + 6 * pool + 12 * syrupDepth + 36 * pulp + 342 * glint;
        pixels[offset + 3] = alpha;
      }
    }
  }

  let previous, paintedCount = 0;
  return function paint(traces) {
    if (previous !== traces || traces.length < paintedCount) {
      previous = traces;
      paintedCount = petals.count = 0;
      pixels.fill(0);
      syrup.visible = false;
    }
    if (paintedCount === traces.length) return;
    const oldPetals = petals.count;
    for (let i = paintedCount; i < traces.length; i++) {
      const p = traces[i], angle = p.angle || 0;
      const x = (p.x - 180) * 1.03 / 100, z = (p.y - 145) * 1.03 / 65;
      stroke(x, z, angle);
      // Choose petal pieces by their position on the sheet so repeated
      // passes and save restoration preserve the same pattern.
      const seed = Math.sin(45.71 * x + 82.48 * z + x * z * 11.3) * 452.213;
      if (Math.sin(seed) < .883 || Math.abs(x) > .93 || Math.abs(z) > .69) continue;
      if (petals.count >= petals.instanceMatrix.count) continue;
      const size = .068 + .031 * Math.sin(seed * 7);
      const px = x + .041 * Math.cos(seed * 3), pz = z + .039 * Math.sin(seed * 2);
      setInstance(petals, petals.count++, px, skin.position.y + .037 + sheetRelief(px, -pz).lift, pz,
        size, .013, size * (.34 + .09 * Math.sin(seed * 4)), -angle + .82 * Math.sin(seed * 5));
    }
    paintedCount = traces.length;
    syrup.visible = true;
    map.needsUpdate = true;
    if (petals.count !== oldPetals) petals.instanceMatrix.needsUpdate = true;
  };
}

// A rolled membrane has two cut edges and an overlapping flap. Sweep a
// thick spiral rather than drawing rings on the ends of a capped cylinder.
function coilPoint(t, v, layer, p) {
  const seam = .94 + .105 * Math.sin(5 * v + .21) + .054 * Math.sin(13 * v);
  const a = seam + (t - 1) * 1.94 * Math.PI * 2;
  const x = Math.cos(a), y = Math.sin(a);
  const fold = Math.sin(9 * x - 2 * y + 4 * v) * Math.cos(7 * v + 2 * x);
  const radius = (.197 + .692 * t + .175 * layer) * (1 + .035 * fold + .034 * Math.sin(6 * v));
  p.set(.433 * radius * x, Math.max(-.241, (y < 0 ? .272 : .237) * radius * y),
    .864 * v + .017 * Math.sin(3 * a + v) + .011 * Math.sin(7 * a + 3 * v) + .021 * x);
  return p;
}

function curledCurd() {
  const skin = [], jam = [];
  const p = new T.Vector3();
  const light = new T.Color('#ffedac'), brown = new T.Color('#b8521d');
  const filling = new T.Color('#76091f'), fruit = new T.Color('#f74041');
  function strip(parts, width, height, sample) {
    const panel = new T.PlaneGeometry(1, 1, width, height);
    shade(panel, (color, x, y, z, i) => {
      sample(color, x + .5, 2 * y, i, panel.attributes.uv);
      panel.attributes.position.setXYZ(i, p.x, p.y, p.z);
    });
    panel.computeVertexNormals();
    parts.push(panel);
  }
  strip(skin, 78, 19, (color, t, v, i, uv) => {
    coilPoint(t, v, 1, p);
    const edge = v ** 8;
    color.set('#fffdf1').lerp(brown, .03 + .55 * edge + .22 * Math.max(0, 1 - t * 2));
    uv.setXY(i, t, .5 + .5 * v);
  });
  for (const side of [-1, 1]) {
    strip(jam, 78, 4, (color, t, w) => {
      coilPoint(t, side, -.065 + .935 * w, p);
      color.lerpColors(light, brown, .14 + .27 * w * w + .079 * Math.sin(65 * t));
    });
    strip(jam, 78, 2, (color, t, w) => {
      coilPoint(t, side, -.858 + .19 * w, p);
      p.z += side * (.004 + .01 * (1 - w * w));
      color.lerpColors(filling, fruit, .32 + .23 * Math.sin(48 * t + w) + .22 * w);
    });
  }
  // Rounded finish on the last turn, with jam squeezed just below its lip.
  strip(jam, 5, 32, (color, u, v) => {
    coilPoint(1 + Math.sin(Math.PI * u) * .003, v, 1 - 1.86 * u, p);
    color.lerpColors(light, brown, .23 + .42 * u + .13 * Math.sin(v * 14));
  });
  strip(jam, 5, 42, (color, u, v) => {
    const bead = .5 + .5 * Math.sin(11 * v + Math.cos(19 * v));
    coilPoint(1 + u * (.008 + .008 * bead), v, -.57 - .55 * u + .12 * Math.sin(u * Math.PI), p);
    color.lerpColors(filling, fruit, .09 + .3 * bead + .39 * Math.sin(u * Math.PI));
  });
  return {skin: skin[0], jam: combine(jam)};
}

function roseRoll(h, petals, roast) {
  const {bowl, mesh, cylinder, instances, setInstance} = h;
  const roll = new T.Group();
  bowl.add(roll);
  roll.position.y = .422;
  roll.rotation.y = -.28;
  const coil = curledCurd();
  const curd = painted(.56);
  curd.map = roast;
  curd.color.set('#f1c983');
  curd.side = T.DoubleSide;
  mesh(coil.skin, curd, 0, 0, 0, roll, false);
  const edge = painted(.34);
  edge.side = T.DoubleSide;
  mesh(coil.jam, edge, 0, 0, 0, roll, false);
  cylinder(.049, .055, 2.46, '#bd7739', 0, 0, .14, roll, false).rotation.x = Math.PI / 2;
  const shadow = contacts(h, roll, 1, .59);
  shadow.count = 1;
  setInstance(shadow, 0, .024, -.238, .03, .54, 1, 1.13);
  const p = new T.Vector3();
  const pieces = instances(petals.geometry, petals.material, 12, roll);
  pieces.count = 12;
  pieces.castShadow = false;
  for (let i = 0; i < 12; i++) {
    const v = .914 * Math.sin(i * 13.66 + .64);
    coilPoint(1.009, v, -.67, p);
    setInstance(pieces, i, p.x, p.y, p.z, .048 + .02 * Math.sin(i), .013, .026, i * 2.38);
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
    [1.24, .57, dark], [1.19, .455, '#382620'], [.96, .434, '#722b13'], [0, .434, '#3f241c']]), glaze, 0, 0, 0, pan, false);
  for (const x of [-1.28, 1.28]) torus(.17, .04, dark, x, .42, 0, pan, false).scale.x = .72;
  const bars = instances(new T.BoxGeometry(1, .036, .038), mat('#756453'), 11, pan);
  bars.count = 11;
  for (let i = 0; i < bars.count; i++) {
    const z = (i - 5) * .2;
    setInstance(bars, i, 0, .49, z, 2 * Math.sqrt(1.39 - z * z), 1, 1);
  }
  const blue = '#3e6294';
  mesh(vessel([[0, 0, blue], [.72, 0, blue], [.74, .16, cream], [1.18, .4, cream],
    [1.3, .56, blue], [1.27, .58, blue], [1.23, .565, cream], [1.16, .5, cream],
    [1.105, .5, cream], [1.09, .5, '#8ea2ae'], [1.075, .5, cream], [0, .5, cream]]), glaze, 0, 0, 0, plate, false);
  torus(1.2, .012, blue, 0, .539, 0, plate, false);
  const roast = curdMap(true);
  const skin = mesh(milkSkin(), painted(.65), 0, .542, 0, flat, false);
  skin.material.map = curdMap(false);
  const spare=milkSkin(true);
  for(let j=0;j<3;j++){
    const curd=mesh(spare,skin.material,0,.246+j*.057,0,h.source);
    curd.rotation.set(.073*j,.42-.49*j,.061*Math.sin(j));
    curd.scale.set(.459,.79,.357);
  }
  // The hot layer shares the wrinkled sheet so its silhouette and pores
  // stay registered even when the player turns the sheet over.
  const baked = painted(.57);
  baked.map = roast;
  baked.transparent = true;
  baked.depthWrite = false;
  baked.polygonOffset = true;
  baked.polygonOffsetFactor = baked.polygonOffsetUnits = -1;
  const toast = mesh(skin.geometry, baked, 0, 0, 0, skin, false);
  toast.castShadow = false;
  const char = new T.Color('#a05525'), milk = new T.Color('#ffffff');
  const fire = heatView(skin, heat => {
    baked.opacity = T.MathUtils.smoothstep(heat, .03, .73);
    baked.color.lerpColors(milk, char, T.MathUtils.smoothstep(heat, .82, 1.1));
  });
  const curl = mesh(new T.CylinderGeometry(.101, .118, 1.59, 22, 1, false).rotateX(Math.PI / 2),
    new T.MeshStandardMaterial({map: skin.material.map, color: '#f6dc9c'}), -.332, .601, 0, flat, false);
  const petals = instances(rosePetal(), painted(.3), 42, flat);
  petals.castShadow = false;
  const paint = roseBrush(skin, petals, h);
  const roll = roseRoll(h, petals, roast);
  function laySheet(progress) {
    curl.visible = progress < .995;
    curl.position.x = -.332 + progress * 1.36;
    curl.scale.setScalar(1 - .44 * progress);
    curl.position.y = .602 - .04 * progress;
    skin.scale.x = .333 + .667 * progress;
    skin.position.x = -.665 * (1 - progress);
  }
  plate.visible = roll.visible = false;
  laySheet(0);
  return function update(s, st) {
    const food = s.food, actions = food.actions || {};
    pan.visible = st.kind === 'lay' || st.kind === 'heat' || st.kind === 'flip';
    plate.visible = !pan.visible;
    plate.scale.y = food.rolled ? .36 : 1;
    roll.visible = food.rolled;
    flat.visible = !food.rolled;
    const gesture = st.gesture;
    let opening = st.kind !== 'lay' || actions.lay ? 1 : 0;
    if (gesture && st.kind === 'lay') opening = T.MathUtils.smoothstep(gesture.prev.x - gesture.start.x, 2, 164);
    laySheet(opening);
    // Lift the near edge while the finger sweeps up. Do not change the
    // completed side on cancellation or a downward stroke.
    const flipping = gesture && st.kind === 'flip' && !actions.flip;
    const lift = flipping ? T.MathUtils.smoothstep(gesture.start.y - gesture.prev.y, 4, 92) : 0;
    skin.rotation.x = actions.flip ? Math.PI : -.51 * lift;
    skin.position.y = .542 + .883 * Math.sin(.51 * lift);
    fire(st, food);
    toast.visible = st.kind === 'heat' || food.cooked;
    if (actions.flip) baked.opacity = Math.min(1, .16 + baked.opacity);
    paint(food.traces);
  };
}

// Share the fibre pattern between the whole coconut and both cuts.
// Leave a white strip along the top for the exposed coconut flesh.
function coirMap() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const pen = canvas.getContext('2d');
  if (!pen) return null;
  pen.fillStyle = '#ffffff';
  pen.fillRect(0, 0, 256, 128);
  pen.fillStyle = '#eadbd0';
  pen.fillRect(0, 16, 256, 112);
  pen.lineCap = 'round';
  const strands = ['#855532', '#fffaf1', '#b37c56', '#ffffff', '#694327'];
  for (let i = 0; i < 290; i++) {
    const x = (i * 73.53) % 256, y = 18 + (i * 41.37) % 102;
    const length = 7 + (i * 19.31) % 48, bend = 2.8 * Math.sin(i * 2.4);
    pen.strokeStyle = strands[i % strands.length];
    pen.lineWidth = i % 4 ? .85 : 2.3;
    pen.globalAlpha = i % 4 ? .78 : .43;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + bend, y + length * .52, x + bend * .55, y + length);
    pen.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function coconutHusk() {
  const husk = new T.SphereGeometry(1, 32, 12).rotateX(Math.PI / 2);
  const {position, uv} = husk.attributes;
  const straw = new T.Color('#d08b4b');
  shade(husk, (color, x, y, z, i) => {
    const angle = uv.getX(i) * Math.PI * 2;
    const ridge = Math.cos(3 * angle + .35 * z), grain = Math.sin(13 * angle + z);
    const width = 1 - .09 * z + .035 * ridge + .014 * grain;
    position.setXYZ(i, x * width, y * width, z);
    uv.setY(i, uv.getY(i) * .85);
    color.set('#773718').lerp(straw, Math.max(0, .43 + .21 * ridge + .18 * grain - .24 * z * z));
  });
  husk.computeVertexNormals();
  return husk;
}

function coconutShell() {
  const profile = [[0, 0, '#49201c'], [.48, 0, '#5c2f1e'], [.89, .15, '#854026'],
    [1.14, .4, '#b66d38'], [1.19, .59, '#814220'], [1.135, .613, '#59251e'],
    [1.116, .62, '#dfaa6d'], [1.075, .625, '#fff9f5'], [1.004, .606, '#fdf3dd'],
    [.97, .49, '#c89162'], [.79, .34, '#c68c59'], [.55, .33, '#d2a578'], [0, .33, '#d2a577']];
  const shell = vessel(profile, 48);
  const {position, uv} = shell.attributes;
  for (let i = 0; i < position.count; i++) {
    const ring = i % profile.length, a = uv.getX(i) * Math.PI * 2;
    uv.setY(i, ring < 6 ? ring * .17 : .99);
    if (ring < 2 || ring > 8) continue;
    const scale = 1 + .012 * Math.sin(5 * a) + .008 * Math.cos(13 * a);
    const rise = .012 * Math.cos(3 * a) + .007 * Math.sin(11 * a);
    position.setXYZ(i, position.getX(i) * scale, position.getY(i) + rise, position.getZ(i) * scale);
  }
  shell.computeVertexNormals();
  return shell;
}

function combine(parts) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

// Three horizontal bands of exposed flesh. Use continuous UVs right across
// the cutting board. A separated piece carries the same seeds and fibres.
function freshFruitMap() {
  return foodMap(256, 256, (ctx, rnd, dab) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 3; row++) {
      const offset = 64 * row;
      const pale = ['#ffce3d', '#fffdf6', '#ff9780'][row];
      const main = ['#ffa00d', '#ffeae4', '#fb383d'][row];
      const dark = ['#dc6605', '#df618a', '#c5162a'][row];
      const juice = ctx.createLinearGradient(0, offset, 0, offset + 64);
      juice.addColorStop(0, dark);
      juice.addColorStop(.09, main);
      juice.addColorStop(.43, pale);
      juice.addColorStop(.79, main);
      juice.addColorStop(1, dark);
      ctx.fillStyle = juice;
      ctx.globalAlpha = 1;
      ctx.fillRect(0, offset, 256, 64);
      for (let j = 0; j < 1150; j++) {
        const x = 256 * rnd(), y = offset + 3 + 58 * rnd();
        const r = .37 + 2.54 * rnd() ** 3;
        const a = row === 0 ? .29 * Math.sin(x * .044) : rnd() * 6;
        dab(x, y, row === 0 ? r * 2.1 : r, r * .59, a,
          j % 2 ? '#fffade' : dark, .08 + rnd() * (row === 1 ? .13 : .22));
      }
      if (!row) continue;
      const n = row === 1 ? 78 : 14;
      for (let i = 0; i < n; i++) {
        const x = 5 + ((i + rnd() * .67) * 246 / n), a = rnd() * 2 - 1;
        const y = offset + (row === 1 ? 8 + 47 * rnd() : 31 + 10 * Math.sin(x * .068) + rnd() * 5);
        const r = row === 1 ? 1.18 + rnd() * .72 : 2.25 + rnd() * .91;
        dab(x, y, r * 1.55, r * 2.2, a, row === 1 ? '#eb9da8' : '#ac1524', .62);
        dab(x, y + .65, r, r * 1.66, a, '#fffadb', .88);
        dab(x, y, r, r * 1.61, a, row === 1 ? '#311c2a' : '#42171d');
        dab(x - .32 * r, y - .43 * r, .34 * r, .42 * r, a, '#fff4e1', .71);
      }
    }
  });
}

const rinds = [
  ['#bd5612', '#fc9911', '#ffc221', '#ff9206', '#ffb627'],
  ['#af0944', '#ed1c6a', '#ff7e9e', '#ffafc0', '#fff2f0'],
  ['#195f31', '#44952c', '#dfeb92', '#ff997a', '#ed2437']
];

function boardSlice(row, column) {
  const piece = new T.BoxGeometry(1, 1, 1, 3, 4, 9);
  const {position, uv, normal} = piece.attributes;
  const bands = [0, .108, .18, .29, 1];
  const pith = new T.Color(rinds[row][3]);
  shade(piece, (color, x, y, z, i) => {
    const u = (column + x + .5) / 7, t = u * 2 - 1, v = z * 2;
    const band = Math.round(4 * (y + .5)), h = bands[band];
    const arch = Math.sqrt(1 - [.89, .83, .73][row] * t * t);
    const side = (.18 + .82 * arch) * (1 + .032 * Math.sin(6 * t + row) + (row ? 0 : -.105 * t));
    const span = [.242, .254, .272][row] * side;
    const depth = (row === 2 ? .321 : .332) * (.26 + .74 * arch);
    const height = h * (depth - .043 * v ** 4 + .012 * Math.sin(5 * t - row) + .008 * v);
    const w = (1 - .124 * (1 - h) ** 2) * (1 - [ .12, .19, .068 ][row] * h);
    position.setXYZ(i, .898 * t, height,
      (row - 1) * .576 + w * v * span + .026 * Math.sin(t * 2.49 + row));
    const skin = Math.abs(normal.getZ(i)) > .8;
    const face = normal.getY(i) > .8;
    if (face) {
      const edge = T.MathUtils.smoothstep(Math.abs(v), .58, 1);
      color.set('#fffdf3').lerp(pith, edge * .43);
      uv.setXY(i, .014 + u * .972, 1 - (row * 64 + 32 + v * 30) / 256);
    } else {
      color.set(rinds[row][band]).multiplyScalar(.85 + .12 * Math.cos(13 * t + v + row));
      if (skin && row === 2 && band < 2) color.multiplyScalar(.8 + .32 * Math.sin(47 * t));
      uv.setXY(i, .5, .10);
    }
  });
  piece.computeVertexNormals();
  return piece;
}

function fruitBoard(h, fruitMap) {
  const {bowl, box, mesh, setInstance} = h;
  const board = new T.Group(), fruit = new T.Group();
  bowl.add(board);
  board.add(fruit);
  const timber = foodMap(128, 128, (ctx, rnd, dab) => {
    ctx.fillStyle = '#c68c55';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 440; i++) {
      dab(rnd() * 128, rnd() * 128, 3 + rnd() * 33, .18 + rnd() * .58,
        i % 4 ? .002 : 3 * rnd(), i % 3 ? '#ffe6a1' : '#6f391e', .11 + rnd() * .12);
    }
  });
  box(2.54, .16, 2.18, new T.MeshStandardMaterial({map: timber, roughness: .86}), 0, .08, 0, board, false);
  for (const x of [-1.15, 1.15]) box(.041, .009, 2.17, '#77462f', x, .16, 0, board, false);
  const shadow = contacts(h, fruit, 3, .57);
  shadow.count = 3;
  for (let i = 0; i < 3; i++) setInstance(shadow, i, .014, .163, (i - 1) * .576 + .036, 1.106, 1, .36);
  const slices = [];
  for (let i = 0; i < 7; i++) {
    for (let r = 0; r < 3; r++) slices.push(boardSlice(r, i));
  }
  // The two cap groups face +/-X. Cull them until a knife actually
  // opens the corresponding joint. No thin shadow lines on uncut flesh.
  const capIndices = slices[0].groups[0].count;
  const geometry = combine(slices);
  const indices = geometry.index.array.slice();
  const stride = indices.length / slices.length;
  const serving = painted(.35);
  serving.map = fruitMap;
  mesh(geometry, serving, 0, .16, 0, fruit, false);
  const pos = geometry.attributes.position, base = pos.array.slice();
  // Separate the available joint nearest each knife swipe. Adjacent pieces
  // still touch along every uncut face, including after a centre-first cut.
  let lastCuts;
  const boundaries = new Uint8Array(6);
  function chop(cuts) {
    if (cuts.length === lastCuts) return;
    lastCuts = cuts.length;
    boundaries.fill(0);
    for (let i = 0; i < cuts.length; i++) {
      const target = (cuts[i] - 180) * .0103;
      let best = 0, nearest = Infinity;
      for (let k = 0; k < 6; k++) {
        const d = Math.abs((k - 2.5) * .257 - target);
        if (!boundaries[k] && d < nearest) { best = k; nearest = d; }
      }
      boundaries[best] = 1;
    }
    let shift = -.5 * cuts.length;
    for (let k = 0; k < 7; k++) {
      for (let row = 0; row < 3; row++) {
        const a = (k * 3 + row) * stride, b = a + capIndices;
        const faces = geometry.index.array;
        if (k < 6 && !boundaries[k]) faces.fill(0, a, b);
        else faces.set(indices.subarray(a, b), a);
        if (k > 0 && !boundaries[k - 1]) faces.fill(0, b, b + capIndices);
        else faces.set(indices.subarray(b, b + capIndices), b);
      }
      const first = k * pos.count / 7, end = first + pos.count / 7;
      for (let j = first; j < end; j++) {
        pos.setX(j, base[3 * j] + shift * .064);
        pos.setZ(j, base[3 * j + 2] + .018 * Math.sin(shift * 2));
      }
      shift += boundaries[k] || 0;
    }
    pos.needsUpdate = geometry.index.needsUpdate = true;
    geometry.computeBoundingSphere();
  }
  return {board, fruit, chop};
}

// Each of the seven cuts has its own exposed face. Keep the peel on the
// board. Build the fruit with rounded edges and sloping, juicy cut planes.
function dicedFruit() {
  // x, z, width, yaw, extra lift where a piece rests on another piece.
  const heaps = [
    [[-.641,-.393,.251,.53,0],[-.426,-.62,.27,-.3,0],[-.166,-.704,.223,1.21,0],
      [-.394,-.358,.292,-.65,.009],[-.65,-.149,.228,1.12,0],[-.342,-.501,.238,.46,.14],[.358,.546,.239,.2,0]],
    [[-.756,.099,.223,-.48,0],[-.534,.062,.238,.49,0],[-.643,.329,.258,-.31,0],
      [-.445,.524,.239,1.13,0],[-.47,.283,.211,.38,.082],[-.619,.147,.208,-.92,.122],[.052,-.686,.218,-.3,0]],
    [[.301,-.643,.233,.19,0],[.526,-.473,.28,.73,0],[.413,-.23,.279,-.07,0],
      [.722,-.169,.239,-1.66,0],[.222,-.417,.237,.75,0],[.393,-.44,.268,-.72,.13],[.661,-.337,.184,1.27,.077]]
  ];
  const parts = [];
  heaps.forEach((heap, row) => heap.forEach(([x, z, size, yaw, lift], cut) => {
    const piece = new T.BoxGeometry(1, 1, 1, 4, 3, 4);
    const {position, uv} = piece.attributes;
    const pitch = .24 * Math.sin(cut * 2.2 + row), tilt = .19 * Math.cos(cut * 3.7 - row);
    const height = size * (.76 + .1 * Math.cos(cut * 2 + row));
    const width = size * (1 + .09 * Math.sin(cut * 4 + row));
    shade(piece, (color, a, b, c, i) => {
      const px = a * 2, py = b * 2, pz = c * 2;
      const bevel = row === 0 ? .169 : .114;
      const taper = row === 2 ? .874 + .23 * pz : 1 - .08 * pz;
      const swell = 1 + .061 * Math.sin(4 * a - 3 * c + cut * 1.7);
      position.setXYZ(i,
        width * (a * taper * (1 - bevel * c ** 2 * 2.6 - .078 * py ** 4) + .056 * c * Math.sin(cut)),
        height * b * (1 - .114 * (px ** 4 + pz ** 4) + .062 * Math.sin(px * 2 + cut)),
        size * c * (1 - bevel * a ** 2 * 2.6 - .071 * py ** 4) * swell);
      const su = .035 + .929 * (cut + .5 + a + .14 * b) / 7;
      const sv = (32 + 21 * (pz - .24 * py) + row * 64) / 256;
      uv.setXY(i, su, 1 - sv);
      const juice = Math.max(0, .93 - .77 * Math.abs(px + .48) - .64 * Math.abs(pz + .36)) * Math.max(0, py);
      color.setScalar(.71 + .25 * py + .084 * Math.sin(3 * a + c + cut * 4) + .56 * juice);
      if (row !== 1) color.g *= .83;
    });
    piece.computeVertexNormals();
    piece.rotateX(pitch).rotateZ(tilt).rotateY(yaw);
    piece.computeBoundingBox();
    const floor = .361 + .031 * Math.max(0, Math.hypot(x, z) - .53);
    piece.translate(x, floor - piece.boundingBox.min.y + lift - .004, z);
    parts.push(piece);
  }));
  return combine(parts);
}

function iceShard() {
  // The milky centre, narrow white edge and cool internal facets are all
  // opaque. No depth-sorting artefacts where several scoops overlap.
  const shard = new T.DodecahedronGeometry(1, 0);
  const {position, normal} = shard.attributes;
  shade(shard, (color, x, y, z, i) => {
    const face = normal.getY(i);
    color.set(face > .8 ? '#c5e6f5' : face > .3 ? '#8bc7dc' : face > 0 ? '#599ab7' : '#4986aa');
    if (x < -.1 && y > .4 || z > .62 && y > 0) color.set('#fcffff');
    color.multiplyScalar(1 + .52 * y);
    position.setXYZ(i, x + .32 * y, .92 * y - .24 * z, z * (1 - .23 * x));
  });
  shard.computeVertexNormals();
  return shard;
}

function sweetGrain(kind) {
  // Burgundy and olive bean skins curl around the pale hilum. Keep the sago
  // spherical, with a cool, pearly rim so it reads against warm coconut milk.
  const tones = [
    ['#4b0e1d', '#731324', '#ad2630', '#ffb787'],
    ['#393b17', '#777721', '#9cb542', '#f6de71'],
    ['#596273', '#95a8ba', '#e0e6ec', '#ffffff']
  ][kind];
  const grain = new T.SphereGeometry(1, 10, 6);
  const bend = kind === 0 ? .37 : kind === 1 ? .17 : 0;
  const glint = new T.Color('#fffaf5'), hilum = new T.Color(tones[3]);
  shade(grain, (color, x, y, z, i) => {
    grain.attributes.position.setXYZ(i, x, y * (1 - bend * .22 * x), z + bend * x * x);
    color.set(tones[y < 0 ? 0 : y > .5 ? 2 : 1]);
    if (y > .72 && z > .32 && Math.abs(x) < .26) color.lerp(hilum, .61);
    if (x < -.3 && y > .51 && z < -.25) color.lerp(glint, kind === 2 ? .86 : .36);
  });
  grain.computeVertexNormals();
  return grain;
}

function spoonfuls() {
  // The last value is lift off the shell floor. A few grains bridge two
  // neighbours, while the lowest ones will barely break the milk surface.
  const piles = [
    [[-.48,-.09,0], [-.32,-.04,.023], [-.17,-.15,0], [.06,-.08,.012],
      [-.31,.12,.061], [-.155,.054,.007], [.05,.115,.064], [-.39,.313,0],
      [-.23,.26,.01], [-.068,.215,.074], [.105,.269,.005], [-.14,.39,.012]],
    [[.634,-.012,.004], [.461,.042,.016], [.285,.013,0], [.207,.142,.031],
      [.332,.188,.073], [.563,.163,.027], [.763,.124,0], [.679,.237,.032],
      [.469,.308,.014], [.296,.332,0], [.63,.424,.008], [.458,.16,.103]],
    [[-.267,.516,.01], [-.123,.538,.035], [.038,.459,.016], [.17,.383,.014],
      [.138,.578,.061], [.257,.493,.008], [.037,.713,.012], [-.033,.615,.085],
      [-.214,.707,.005], [.178,.729,.015], [.051,.586,.028], [-.014,.336,.018]]
  ];
  const parts = [];
  piles.forEach((pile, kind) => {
    const grain = sweetGrain(kind);
    const radius = [.082, .075, .073][kind], length = [1.37, 1.16, 1][kind];
    pile.forEach(([x, z, lift], i) => {
      const r = radius * (1 + .13 * Math.sin(4.7 * i + kind));
      const piece = new T.BufferGeometry().copy(grain);
      const brightness = .91 + .13 * Math.cos(i * 2.77 - kind);
      const colors = piece.attributes.color;
      for (let j = 0; j < colors.array.length; j++) colors.array[j] *= brightness;
      parts.push(piece.scale(r * length, r * .97, r)
        .rotateX(.42 * Math.sin(i * 3.6)).rotateY(i * 2.4 + kind)
        .translate(x, .361 + r + lift * .74, z));
    });
    grain.dispose();
  });
  return combine(parts);
}

function dessertMix(parent, h, fruitMap) {
  const {mesh, instances, setInstance} = h;
  const mix = new T.Group();
  parent.add(mix);
  const juice = painted(.3);
  juice.map = fruitMap;
  mesh(dicedFruit(), juice, 0, 0, 0, mix, false);
  const beans = mesh(spoonfuls(), painted(.26), 0, 0, 0, mix, false);
  // Two independent draw ranges use one set of buffers. A grain appears in
  // precisely one vessel throughout the three transfers.
  const reserve = new T.BufferGeometry();
  reserve.setIndex(beans.geometry.index);
  for (const key in beans.geometry.attributes)reserve.setAttribute(key,beans.geometry.attributes[key]);
  const sweets=mesh(reserve,beans.material,-.073,-.202,-.23,h.source,false);
  sweets.scale.set(.79,1,.77);
  const ice = instances(iceShard(), painted(.2), 24, mix);
  const shadow = contacts(h, parent, 6, .53);
  [[-.46,-.45,.43,.47],[-.58,.216,.32,.56],[.427,-.412,.41,.46],
    [-.19,.133,.42,.36],[.48,.175,.37,.36],[.01,.564,.371,.32]].forEach(([x, z, w, d], i) => {
    setInstance(shadow, i, x, .373, z, w, 1, d, i * .73);
  });
  // Each spoonful nests against the preceding one and breaks through the
  // liquid surface. The blue undersides are progressively masked by milk.
  [[-.116,-.245,.431], [.157,-.131,.46], [.016,-.245,.549]].forEach(([x, z, y], scoop) => {
    for (let i = 0; i < 8; i++) {
      const chip = scoop * 8 + i, a = chip * 2.4, r = .068 * Math.sqrt(i);
      const size = .105 + .034 * Math.cos(chip * 3.7);
      setInstance(ice, chip, x + r * Math.cos(a), y + .071 - .388 * r, z + r * Math.sin(a),
        size, .084 + .026 * Math.sin(a), size * .87, a + .8);
    }
  });
  return function fill(portions, scoops, volume) {
    beans.visible = portions > 0;
    const taken=Math.min(3,portions)*(beans.geometry.index.count/3);
    beans.geometry.setDrawRange(0,taken);
    reserve.setDrawRange(taken,reserve.index.count-taken);
    sweets.visible=portions<3;
    ice.count = Math.min(3, scoops) * 8;
    // Let the fruit and ice settle into the opaque milk. Small grains
    // stay near the surface, otherwise the last scoop would disappear.
    mix.position.y = .032 * volume;
    beans.position.y = .024 * volume;
    ice.position.y = .027 * volume;
    shadow.count = volume > 0 ? 0 : 3 + Math.min(3, portions);
  };
}

function milkMap() {
  return foodMap(256, 256, (ctx, rnd, dab) => {
    ctx.fillStyle = '#fffefa';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 124; i++) {
      const a = i * 2.4, r = 125 * Math.sqrt(rnd());
      dab(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 12 + rnd() * 23, 4 + rnd() * 11,
        a + 1.57, i % 3 === 0 ? '#eec37e' : '#ffffff', .11 + .2 * rnd());
    }
    // Soft reflected colour around the edges of each fruit pile.
    for (const [x, y, color] of [[66,72,'#e59d33'],[66,158,'#d78185'],[184,76,'#e55d54'],
      [118,109,'#6cb9cd'],[113,150,'#a84042'],[198,159,'#98a330'],[123,206,'#6c849f']]) {
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4, r = 26 * rnd();
        dab(x + Math.cos(a) * r, y + Math.sin(a) * r, 10 + rnd() * 26, 12 + rnd() * 9, a, color, .16);
      }
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 52; i++) {
      const a = rnd() * turn;
      ctx.beginPath();
      ctx.arc(128, 128, 108 + rnd() * 17, a, a + .04 + rnd() * .31);
      ctx.lineWidth = rnd() * 2.1 + .55;
      ctx.strokeStyle = i % 3 ? '#ffffff' : '#c59f80';
      ctx.globalAlpha = i % 3 ? .72 : .24;
      ctx.stroke();
    }
    for (let j = 0; j < 19; j++) {
      for (let i = 0; i < 6; i++) {
        const a = j * 2.4 + .023 * i, r = 110 + rnd() * 12;
        const x = 128 + r * Math.cos(a), y = 128 + r * Math.sin(a), b = .6 + rnd() ** 2 * 2.7;
        dab(x, y, b, b, a, '#97673f', .64);
        dab(x - .31, y - .51, b * .83, b * .78, a, '#fffff3');
      }
    }
  });
}

function coconutMilk() {
  const profile = [0, .167, .305, .407, .523, .629, .746, .823, .909, .965, .995];
  const milk = new T.RingGeometry(0, 1, 44, profile.length - 1).rotateX(-Math.PI / 2);
  const {position, uv} = milk.attributes;
  shade(milk, (color, px, py, pz, i) => {
    const a = turn * (i % 45) / 44, r = profile[Math.floor(i / 45)];
    const x = r * Math.cos(a), z = -r * Math.sin(a);
    const wave = Math.sin(15 * x + 8 * z) * Math.cos(11 * z - 5 * x);
    const rim = T.MathUtils.smoothstep(r, .936, .995);
    position.setXYZ(i, x, .534 + .006 * wave + .016 * rim, z);
    uv.setXY(i, .5 + .5 * x, .5 - .5 * z);
    color.set('#f0f8ff').multiplyScalar(.90 + .15 * wave - .31 * rim);
  });
  milk.computeVertexNormals();
  return milk;
}

function qingbuliang(h) {
  const {bowl, mesh, instances, setInstance, cylinder, torus} = h;
  const fruitMap = freshFruitMap();
  const {board, fruit, chop} = fruitBoard(h, fruitMap);
  const whole = new T.Group(), dessert = new T.Group();
  board.add(whole);
  bowl.add(dessert);
  const rind = painted(.76);
  rind.map = coirMap();
  mesh(coconutHusk(), rind, 0, .436, 0, whole, false).scale.set(.79, .30, .97);
  const shadow = contacts(h, whole, 1, .62);
  shadow.count = 1;
  setInstance(shadow, 0, .032, .164, .042, .84, 1, 1.016);
  const eye = vessel([[.105, -.035, '#6a341c'], [.087, .015, '#bc814b'], [.065, .022, '#5b2717'],
    [.048, .011, '#341a16'], [0, .009, '#251518']], 12).rotateX(-.12);
  const eyes = instances(eye, painted(.78), 3, whole);
  eyes.count = 3;
  for (let i = -1; i <= 1; i++) {
    setInstance(eyes, i + 1, i * .16, i ? .718 : .742, i ? -.4 : -.175, i ? 1 : .91, 1, .92);
  }
  const shell = coconutShell();
  const halves = instances(shell, rind, 2, board);
  for (let i = 0; i < 2; i++) setInstance(halves, i, i ? .59 : -.59, .16, 0, .46, .73, .63);
  cylinder(1.28, 1.13, .065, '#286659', 0, .033, 0, dessert, false);
  torus(1.24, .028, '#d7a356', 0, .07, 0, dessert, false);
  mesh(shell, rind, 0, .065, 0, dessert, false).scale.y = .9;
  const footprint = contacts(h, dessert, 1, .87);
  footprint.count = 1;
  setInstance(footprint, 0, .044, .068, .075, 1.144, 1, 1.143);

  const cutShade = contacts(h, board, 2, .61);
  for (let i = 0; i < 2; i++) setInstance(cutShade, i, (i ? .59 : -.59) + .015, .164, .042, .544, 1, .744);
  const fill = dessertMix(dessert, h, fruitMap);
  const milk = mesh(coconutMilk(), painted(.28), 0, 0, 0, dessert, false);
  milk.material.map = milkMap();
  milk.castShadow = false;
  dessert.visible = fruit.visible = false;
  return function update(s, st) {
    const food = s.food, actions = food.actions || {};
    board.visible = st.kind === 'split' || st.kind === 'chop';
    whole.visible = st.kind === 'split' && !actions.split;
    halves.count = st.kind === 'split' && actions.split ? 2 : 0;
    cutShade.count = halves.count;
    fruit.visible = st.kind === 'chop';
    if (fruit.visible) chop(food.cuts);
    dessert.visible = !board.visible;
    const swipe = st.kind === 'pour' && st.gesture;
    const volume = actions.pour ? 1 : swipe ? T.MathUtils.smoothstep(swipe.prev.y - swipe.start.y, 4, 96) : 0;
    milk.visible = volume > 0;
    milk.position.y = -.16 * (1 - volume);
    const radius = .76 + .24 * Math.sqrt(volume);
    milk.scale.set(radius, 1, radius);
    fill(food.fillings.length, actions.ice || 0, volume);
  };
}

export function buildPair(city, h) {
  if (city.id === 'dali') {
    baiRoses(h);
    return rushan(h);
  }
  if (city.id === 'haikou') {
    islandBasket(h);
    return qingbuliang(h);
  }
}
