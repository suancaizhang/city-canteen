import * as T from 'three';
import {buildPair as northern} from './northern-kitchens.js';
import {buildPair as grill} from './grill-kitchens.js';
import {buildPair as soup} from './soup-kitchens.js';
import {buildPair as sweet} from './sweet-kitchens.js';
import {newCityDetails} from './new-cities.js';
import {actionTargets, corners, edges} from './shared/specialty-gestures.js';

export const specialtyKitchens = {
  tianjin: northern, harbin: northern, kashgar: grill, zibo: grill,
  liuzhou: soup, shantou: soup, dali: sweet, haikou: sweet
};

// Mark the actual hit areas in the scene, so they rotate with the worktop.
function makeMarkers({instances, setInstance, bowl}) {
  const ring = new T.TorusGeometry(.18, .045, 6, 24).rotateX(Math.PI / 2);
  const ink = new T.MeshBasicMaterial({color: '#963019', depthTest: false, depthWrite: false, toneMapped: false});
  const marks = instances(ring, ink, 4, bowl);
  const trim = instances(new T.TorusGeometry(.18, .018, 5, 24).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial({color: '#fff3ab', depthTest: false, depthWrite: false, toneMapped: false}), 4, bowl);
  marks.castShadow = marks.receiveShadow = false;
  trim.castShadow = trim.receiveShadow = false;
  marks.renderOrder = 2;
  trim.renderOrder = 3;
  function mark(x, z) {
    setInstance(marks, marks.count++, x, .77, z, 1, 1, 1);
    setInstance(trim, trim.count++, x, .77, z, 1, 1, 1);
  }
  return function update(food, stage) {
    const {kind, count} = stage;
    marks.count = trim.count = 0;
    if (!actionTargets[kind] || count === actionTargets[kind]) return;
    if (kind === 'corners' || kind === 'wrap') {
      const targets = kind === 'corners' ? corners : edges;
      targets.forEach(([x, z], index) => {
        if (!food[kind].includes(index)) mark(x, z);
      });
    } else if (kind === 'pound') {
      mark(count % 2 ? .55 : -.55, 0);
    } else if (kind === 'ice' || kind === 'egg') {
      mark(0, 0);
    } else if (kind === 'squeeze') {
      mark(-.8, 0);
      mark(.8, 0);
    }
    marks.instanceMatrix.needsUpdate = true;
    trim.instanceMatrix.needsUpdate = true;
  };
}

function makeSteam({scene, instances, setInstance}, cold) {
  const material = new T.MeshBasicMaterial({
    color: '#fff3da', transparent: true, opacity: .13, depthWrite: false
  });
  const puffs = instances(new T.SphereGeometry(1, 6, 4), material, 8, scene);
  puffs.castShadow = puffs.receiveShadow = false;
  let elapsed = 0;
  return {
    update(dt, {boiling, cooked, bowlPosition, quality}) {
      elapsed += dt;
      puffs.count = quality && !cold && (boiling || cooked) ? 8 : 0;
      for (let i = 0; i < puffs.count; i++) {
        const t = (elapsed / 3200 + i / 8) % 1;
        const x = bowlPosition.x + Math.sin(i * 2.4 + t) * .38;
        const z = bowlPosition.z + Math.cos(i * 2.4) * .3;
        setInstance(puffs, i, x, bowlPosition.y + .8 + t, z, .04 + .1*t, .08 + .15*t, .04 + .1*t);
      }
      if (puffs.count) puffs.instanceMatrix.needsUpdate = true;
    },
    inspect: () => ({time: elapsed, steamParticles: puffs.count, lanternAngle: 0, flames: cold ? 0 : 1})
  };
}

function buildCounter(city, h) {
  const {scene, box, cylinder, torus, dish, label, accent, cream, dark, wood} = h;
  const details = newCityDetails[city.id];
  box(10, .3, 6, wood, 0, -.2, 0);
  box(10, 2.6, .14, details.wall, 0, 1.15, -3);
  for (let i = 1; i < 10; i++) box(.012, .009, 5.9, '#8d623e', i - 5, -.05, 0);
  box(4.9, 1.16, .12, accent, 0, 1.57, -2.82);
  const sign = label(city.sign, 0, 1.7, -2.74, 4.5, .76, accent, cream, true);
  sign.userData.lowOptional = false;
  sign.visible = true;
  label(details.en, 0, 1.29, -2.74, 2.35, .26, accent, cream, true);

  box(2.28, .28, 2, accent, -3, .09, -.7);
  cylinder(.96, .96, .12, dark, -3, .29, -.7);
  if (details.stove) label(details.stove, -3, .12, .45, 1.45, .27, accent, cream);
  const flame = torus(1.03, .06, '#fd921c', -3, .4, -.7, scene, false);
  flame.visible = false;
  if (city.id === 'haikou') {
    // A chilled coconut counter in place of the burner.
    for (const x of [-3.45, -2.65]) {
      cylinder(.38, .26, .38, '#816041', x, .55, -.7);
      cylinder(.33, .33, .04, cream, x, .75, -.7);
    }
  }

  const source = new T.Group();
  scene.add(source);
  source.position.set(-3, 0, 1.5);
  dish(source, .77, .34, cream);
  label(details.source, -3, .12, 2.42, 2.1, .31, wood, dark);
  const portions = {
    tianjin: ['#ce8328', '#ecb44e', '#da9036'],
    harbin: ['#dd825d', '#efaa83', '#cf7052'],
    kashgar: ['#a7442a', '#ecce96', '#bd4f32'],
    zibo: ['#c15835', '#f7b69a', '#cc513e'],
    dali: ['#f7cc85', '#f7dcab', '#eebb68'],
    shantou: ['#8c281d', '#c45433', '#ac3421'],
    haikou: ['#943833', '#74834c', '#fff7e6'],
    liuzhou: ['#ffcd75', '#c78843', '#432a21']
  };
  const chunks = city.id === 'haikou' || city.id === 'liuzhou' || city.id === 'kashgar';
  const quantity = chunks ? 54 : 9;
  for (let i = 0; i < quantity; i++) {
    const angle = i * 2.4, radius = .55 * Math.sqrt(i / quantity);
    const x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
    const y = .36 - radius * .12 + (i%3) * .018;
    const color = portions[city.id][chunks ? Math.floor(i / 18) : i%3];
    const piece = chunks
      ? box(.13, .09, .13, color, x, y, z, source)
      : box(.34, .12, .23, color, x, y, z, source);
    piece.rotation.set(.24, angle, i%2 ? .21 : -.21);
  }
  city.addons.forEach((name, index) => {
    const cup = new T.Group();
    scene.add(cup);
    cup.position.set(-.9 + index * 1.48, 0, -1.57);
    dish(cup, .49, .32, cream);
    label(name, cup.position.x, .02, -.93, 1.08, .29);
  });
  box(2.1, .1, 2, accent, 3.05, .02, 1.05);
  for (const x of [2.02, 4.08]) box(.06, .16, 2, dark, x, .08, 1.05);
  label('出 餐 区', 3.05, .09, 1.25, 1.5, .35, accent, cream);
  return flame;
}

function utensils({scene, box, cylinder, wood}) {
  const tool = new T.Group(), ladle = new T.Group(), sticks = new T.Group();
  scene.add(tool);
  tool.add(ladle, sticks);
  cylinder(.038, .04, .7, wood, 0, .44, 0, ladle, false);
  cylinder(.16, .11, .08, '#b8b7a8', 0, .06, 0, ladle, false);
  box(.54, .24, .045, '#b8b7a8', 0, .16, 0, sticks, false);
  box(.1, .38, .085, wood, 0, .44, 0, sticks, false);
  tool.userData = {ladle, sticks};
  tool.visible = false;
  return tool;
}

export function buildSpecialtyKitchen(city, helpers) {
  const {scene, torus, instances, setInstance} = helpers;
  const bowl = new T.Group();
  bowl.position.set(0, 0, .65);
  scene.add(bowl);
  const h = {...helpers, bowl, accent: newCityDetails[city.id].accent,
    cream: '#f9e9cb', wood: '#ac835a', dark: '#403931'};
  const flame = buildCounter(city, h);
  const drawDish = specialtyKitchens[city.id](city, h);
  const updateMarkers = makeMarkers(h);
  const mallets = [];
  if (city.id === 'shantou') {
    for (const side of [-1, 1]) {
      const hammer = new T.Group();
      bowl.add(hammer);
      hammer.position.set(side * .56, .72, -.45);
      h.cylinder(.11, .11, .52, '#606454', 0, 0, 0, hammer, false).rotation.z = Math.PI / 2;
      h.cylinder(.055, .055, .84, '#824326', 0, 0, -.44, hammer, false).rotation.x = Math.PI / 2;
      hammer.rotation.y = -side * .54;
      mallets.push(hammer);
    }
  }
  const tool = utensils(h);
  const guide = torus(1.22, .028, '#f6c769', 0, .83, .65, scene, false);
  const atmosphere = makeSteam(h, city.id === 'haikou');
  const toppings = instances(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial(), 360, bowl);
  const colors = new Map(city.addons.map(name => {
    const green = /葱|芹|香菜|青椒|薄荷/.test(name);
    return [name, new T.Color(green ? '#5a8d37' : /辣|酱|莓|汁|红/.test(name) ? '#b73622' : '#ebbc76')];
  }));
  function update(s, st) {
    if (st.kind === 'heat') bowl.position.set(-3, .4, -.7);
    else if (st.kind !== 'serve') bowl.position.set(0, 0, .65);
    drawDish(s, st);
    updateMarkers(s.food, st);
    mallets.forEach((hammer, index) => {
      hammer.visible = st.kind === 'pound';
      const raised = index === st.count % 2 && st.count < 8;
      hammer.position.y = raised ? .92 : .53 - st.count * .018;
      hammer.rotation.x = raised ? .38 : .14;
    });
    toppings.count = s.food.drops.length;
    for (let i = 0; i < toppings.count; i++) {
      const drop = s.food.drops[i];
      const x = (drop.x-180) / 100 * (s.food.rolled ? .32 : .83);
      const z = (drop.y-145) / 65 * (s.food.wrap.length === 2 ? .28 : .78);
      setInstance(toppings, i, x, .69 + i%3 * .012, z, .083, .037, .053, i*2.4);
      toppings.setColorAt(i, colors.get(drop.ingredient));
    }
    if (toppings.count) {
      toppings.instanceMatrix.needsUpdate = true;
      toppings.instanceColor.needsUpdate = true;
    }
  }
  return {bowl, flame, guide, tool, update, atmosphere};
}
