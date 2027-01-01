import {butcherBlock} from './pan-craft.js';
import * as T from 'three';
import {contact, ovenHeat, platter, toastMap} from './grill-surfaces.js';

// A single hammered ewer on the sill leaves the adobe street unobstructed.
function oldCity({mesh, mat, cylinder}) {
  const x=3.12,z=-2.921, brass=mat('#be8644',.38,.57);
  const glaze=mat('#196166',.37,.08);
  const profile=[[0,0],[.138,0],[.138,.043],[.108,.054],[.173,.14],[.185,.228],
    [.164,.292],[.094,.364],[.061,.418],[.053,.543],[.093,.59],[0,.592]];
  mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),22),glaze,x,.758,z);
  for(const [r,y,d] of [[.14,.788,.018],[.183,.95,.017],[.184,1.01,.013],
    [.085,1.142,.015],[.071,1.205,.021],[.098,1.35,.023]]) cylinder(r,r,d,brass,x,y,z);
  cylinder(.025,.099,.063,brass,x,1.39,z);
  mesh(new T.SphereGeometry(.035,9,6),glaze,x,1.444,z);
  const handle = new T.CatmullRomCurve3([[.051,1.268],[.216,1.28],[.282,1.14],
    [.256,1.038],[.172,.971]].map(([dx,y])=>new T.Vector3(x+dx,y,z)));
  mesh(new T.TubeGeometry(handle,16,.024,6),brass,0,0,0);
  const spout = new T.CatmullRomCurve3([[-.136,.965],[-.234,1.029],[-.281,1.146],
    [-.342,1.212],[-.402,1.23]].map(([dx,y])=>new T.Vector3(x+dx,y,z)));
  mesh(new T.TubeGeometry(spout,12,.033,8),brass,0,0,0);
}

// Hook a single strand of night-market bulbs to the two timber mullions.
function nightMarket({mesh, mat, cylinder}) {
  const wire = new T.QuadraticBezierCurve3(new T.Vector3(1.42,2.43,-2.884),
    new T.Vector3(2.74,1.35,-2.875),new T.Vector3(4.05,2.43,-2.884));
  mesh(new T.TubeGeometry(wire,20,.012,5),mat('#564132'),0,0,0);
  for(let i=1;i<=7;i++) {
    const p=wire.getPoint(i/8);
    cylinder(.028,.036,.083,'#66452c',p.x,p.y-.036,p.z);
    mesh(new T.SphereGeometry(.054,9,6),mat('#ffcf76',.37),p.x,p.y-.116,p.z).scale.y=1.22;
  }
}

// Paint both endpoints once. Only the colour buffer changes with the heat.
function heatColors(geometry, raw, cooked) {
  const color = new T.Float32BufferAttribute(raw, 3);
  geometry.setAttribute('color', color);
  let previousHeat = 0;
  return function bake(heat) {
    if (previousHeat === heat) return;
    previousHeat = heat;
    for (let i = 0; i < raw.length; i++) {
      color.array[i] = raw[i] + (cooked[i] - raw[i]) * heat;
    }
    color.needsUpdate = true;
  };
}

function doughBall() {
  const geometry = new T.SphereGeometry(1, 24, 12);
  const {position} = geometry.attributes;
  const colors = [], flour = new T.Color('#efe0c2'), shade = new T.Color('#b08a5c');
  const tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const ripple = Math.sin(7 * x - 2 * z) * Math.cos(5 * z + x);
    const width = 1.03 - .07 * y + .035 * ripple;
    position.setXYZ(i, x * width, y * (1 - .1 * y * y) + .05 * ripple, z * (width + .04 * x));
    tint.copy(flour).lerp(shade, .34 * (1 - Math.max(0, y)) + .09 * ripple + .05 * Math.sin(11 * x + 7 * z)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Keep the four movable flaps only while the filling is exposed.
function pastryQuarter(folded) {
  const rows = 20, foldRadius = .804;
  const geometry = new T.PlaneGeometry(1, 1, 16, rows);
  const {position, uv} = geometry.attributes;
  const power = folded ? 3.2 : 10;
  const raw = [], tint = new T.Color();
  const flour = new T.Color('#f7deb1'), shadow = new T.Color('#b37343');
  for (let i = 0; i < position.count; i++) {
    const r = uv.getX(i), row = Math.round(uv.getY(i) * rows);
    const v = folded ? T.MathUtils.clamp((row - 1) / (rows - 2), 0, 1) : row / rows;
    const extent = Math.pow(Math.pow(1 - v, power) + Math.pow(v, power), -1 / power);
    const across = Math.sin(Math.PI * v);
    const wave = across * r * Math.sin(15 * v + 4 * r);
    const span = r * extent * (folded ? foldRadius : .8) * (1 + .022 * wave);
    // Match the seam by physical distance even where a flat corner meets a folded one.
    const turn = .41 * Math.max(0, 1 - span / foldRadius) ** 2;
    const x = span * ((1 - v) * Math.cos(turn) - v * Math.sin(turn));
    const z = -span * ((1 - v) * Math.sin(turn) + v * Math.cos(turn));
    const seal = Math.min(1, 6 * r);
    const crease = folded ? Math.pow(1 - across, 4) * seal : 0;
    const lip = folded ? Math.exp(-Math.pow((v - .11) * 13, 2)) * seal : 0;
    const edge = folded && (row === 0 || row === rows);
    const rise = folded
      ? (.265 + .013 * seal - .023 * crease + .038 * lip + .018 * wave) * Math.sqrt(1 - r ** 3.6)
      : (.067 + .012 * wave + .016 * r ** 5) * Math.min(1, (1 - r) * 12);
    position.setXYZ(i, x, edge ? 0 : rise, z);
    const rim = edge ? 1 : r ** 9;
    tint.copy(flour).lerp(shadow, .61 * rim + .61 * crease + .067 * (1 - wave)).toArray(raw, i * 3);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new T.Float32BufferAttribute(raw, 3));
  return geometry;
}

// The four tucked corners press into a curved seam. Three perimeter rows
// roll back underneath the bun rather than ending in a vertical cut.
const bunCols=56, bunRows=48;
function sealedPastry() {
  const geometry = new T.PlaneGeometry(1,1,bunCols,bunRows);
  const {position} = geometry.attributes;
  const raw=[], cooked=[], tint=new T.Color();
  const flour=new T.Color('#f7dfb1'), shade=new T.Color('#a2653c');
  const butter=new T.Color('#ffd681'), amber=new T.Color('#dd6610');
  const chestnut=new T.Color('#913308'), scorch=new T.Color('#421307');
  for (let i=0;i<position.count;i++) {
    const col=i%(bunCols+1), row=Math.floor(i/(bunCols+1));
    const rim=Math.max(0,3-Math.min(col,bunCols-col,row,bunRows-row));
    const u=(col-bunCols/2)/(bunCols/2-3+rim);
    const v=(row-bunRows/2)/(bunRows/2-3+rim);
    const dome=((1-u*u)*(1-v*v))**.49;
    const pinch=(1-T.MathUtils.smoothstep(Math.abs(u+.025),.33,.98))
      *(.83+.14*Math.sin(23*u+1)+.03*Math.cos(39*u));
    const lip=pinch*Math.exp(-((v*9)**2));
    const tuck=pinch*Math.exp(-(((v-.086)*20)**2));
    const pleat=pinch*Math.sin(24*u+5*v+1.8*Math.sin(10*v))*Math.exp(-9*v*v);
    const bend=.076*Math.sin(5*u+.8)-.24*u-.093;
    const t=v+bend*(1-v*v);
    // Short gathered shoulders where the two side flaps meet the wide lap.
    const gather = (1-T.MathUtils.smoothstep(Math.abs(t),.25,.74))
      * Math.exp(-(((Math.abs(u)-.77-.14*Math.abs(t)+.06*t)*13)**2));
    const edge = rim===3 ? .932 : rim===2 ? .99 : rim===1 ? 1.015 : 1;
    const x=.815*edge*u*(1-.14*t**4+.022*t+.025*Math.sin(6*t+u));
    const z=.704*edge*t*(1-.176*u**4-.027*u+.018*Math.cos(5*u+2*t))+.024*lip;
    const mottle=Math.sin(17*x+1.72*Math.sin(9*z))*Math.cos(19*z-8*x);
    const fleck=Math.sin(46*z+17*x)*Math.cos(32*x-21*z);
    const blister=T.MathUtils.smoothstep(mottle+.53*fleck,.37,1);
    const ripple=.015*Math.sin(8*x-5*z)+.012*Math.cos(8*z+4*x);
    const rise=.116+.277*dome+(ripple+.022*blister)*(1-.61*lip)
      +.019*pleat+.038*lip-.054*tuck-.037*gather;
    const underside=rim===3 ? 0 : rim===2 ? .038+.37*ripple : .078+.61*ripple;
    position.setXYZ(i,x,rim ? underside : rise,z);
    const seam=.65*tuck+.33*gather-.12*lip;
    tint.copy(flour).lerp(shade,.16*(1-dome)+.19*rim+seam-.061*pleat).toArray(raw,i*3);
    const wash=T.MathUtils.clamp(.035+1.17*dome+.21*mottle+.135*fleck-.42*lip,0,1);
    const roast=T.MathUtils.clamp(.58*dome**3+.59*blister+seam-.21*lip-.154*pleat,0,1);
    const char=rim===3 ? .94 : rim===2 ? .58 : rim===1 ? .12 : .84*blister**3*(1-.72*lip);
    tint.copy(butter).lerp(amber,wash).lerp(chestnut,roast).lerp(scorch,char).toArray(cooked,i*3);
  }
  geometry.computeVertexNormals();
  return {geometry,bake:heatColors(geometry,raw,cooked)};
}

// Thin, raised flakes catch the light even when shadows are disabled. Sample
// the actual crust vertices so they follow the rounded slopes and the seal.
function crustBlisters({instances, mat}, bun) {
  const spots = instances(new T.SphereGeometry(1, 7, 3), mat('#ffffff', .48), 62, bun);
  const {position, normal} = bun.geometry.attributes;
  const up = new T.Vector3(0, 1, 0), n = new T.Vector3(), stamp = new T.Object3D();
  const colors = ['#f8ae40', '#7c270c', '#ffc86b', '#af4811', '#da6616'].map(c => new T.Color(c));
  spots.castShadow = false;
  spots.count = 62;
  for (let i = 0; i < spots.count; i++) {
    const row = 4 + (i * 11) % (bunRows - 7), col = 4 + (i * 17 + (i % 7) ** 2) % (bunCols - 7);
    const index = row * (bunCols + 1) + col;
    stamp.position.fromBufferAttribute(position, index);
    n.fromBufferAttribute(normal, index);
    stamp.quaternion.setFromUnitVectors(up, n);
    stamp.rotateY(i * 2.4);
    const size = .011 + .0034 * (i % 9);
    stamp.scale.set(size, .006 + .001 * (i % 7), size * (.31 + .13 * (i % 4)));
    stamp.updateMatrix();
    spots.setMatrixAt(i, stamp.matrix);
    spots.setColorAt(i, colors[i % colors.length]);
  }
  return spots;
}

// Unglazed clay, smoke stain below the rim, and a band of reflected
// ember light across the floor. No extra lights or animated particles.
function tandoor(h) {
  const profile=[[0,0],[.97,0],[1.151,.109],[1.213,.29],[1.187,.38],[1.135,.398],
    [1.084,.384],[1.048,.339],[1.005,.284],[.944,.262],[.766,.26],[0,.26]];
  const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64);
  const raw=[], hot=[], tint=new T.Color(), glow=new T.Color('#fc5b09');
  const {position}=geo.attributes;
  const colors=['#5e2c1b','#884128','#a65a36','#bd7345','#c67943','#d18b4e',
    '#98572c','#573125','#38201b','#402624','#291d19','#1c1410'];
  for (let i=0;i<position.count;i++) {
    const j=i%profile.length, a=2*Math.PI*Math.floor(i/profile.length)/64;
    const soot=Math.sin(13*a+Math.sin(7*a))*.15+.11*Math.sin(21*a+j);
    const shade=.84+soot;
    tint.set(colors[j]).multiplyScalar(shade).toArray(raw,i*3);
    if (j>=6) tint.lerp(glow,(j===9 ? .85 : j===8 ? .53 : j===7 ? .23 : .055)*shade);
    tint.toArray(hot,i*3);
  }
  const oven=h.mesh(geo,new T.MeshStandardMaterial({map:toastMap(91),vertexColors:true,
    roughness:.94}),-3,.4,-.7,h.scene,false);
  h.torus(1.168,.019,'#78452d',0,.172,0,oven,false);
  return heatColors(geo,raw,hot);
}

function mincedLamb() {
  const geometry = new T.SphereGeometry(1,9,6);
  const {position} = geometry.attributes, colors=[];
  const tint = new T.Color(), fat = new T.Color('#fff6d6');
  const cut = a=>Math.sign(a)*Math.abs(a)**.62;
  for (let i=0;i<position.count;i++) {
    const x=cut(position.getX(i)), y=cut(position.getY(i)), z=cut(position.getZ(i));
    const grain=Math.sin(8*z+4*x)*Math.cos(4*y-2*x);
    position.setXYZ(i,x*(.92+.13*y+.09*grain)+.18*z,y+.14*x*z,z-.16*y+.11*grain);
    tint.set('#e4b49c').lerp(fat,.56+.42*grain).multiplyScalar(.8+.26*y).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

function kashgar(h) {
  const {bowl, torus, mesh, instances, setInstance} = h;
  oldCity(h);
  const boardTop = .445;
  const board = new T.Group();
  board.position.y = boardTop - .2175;
  bowl.add(board);
  const block=butcherBlock(board,true);
  block.scale.set(.876,boardTop/.145,.876);
  block.position.y=-board.position.y;
  torus(1.182, .022, '#117779', 0, 0, 0, board, false);
  const plate = platter(h,.26,'#0d7074',true);
  const fire = tandoor(h);
  const shadow = contact(h,bowl,1,.67);
  shadow.count=1;
  const boardShade = contact(h,board,1,.48);
  boardShade.count=1;
  setInstance(boardShade,0,.022,.22,.049,1.01,1,.97);

  const flour = new T.MeshStandardMaterial({map:toastMap(731,.32), roughness: .86, vertexColors:true});
  const dough = mesh(doughBall(), flour, 0, 0, 0, bowl, false);
  const sheet = instances(pastryQuarter(false), flour, 4, bowl);
  const folded = instances(pastryQuarter(true), flour, 4, bowl);
  sheet.position.y = folded.position.y = boardTop;
  const {geometry, bake} = sealedPastry();
  const crust = new T.MeshStandardMaterial({map:toastMap(198,.75), roughness: .8, vertexColors:true});
  const bun = mesh(geometry, crust, 0, boardTop, 0, bowl, false);
  const blisters = crustBlisters(h, bun);
  const bakeBun = ovenHeat(bun, heat => {
    crust.roughness=.82-.33*heat;
    bake(1-(1-heat)**1.64);
    if (!plate.visible) bun.scale.y=.85+.15*heat;
  });
  const mince = instances(mincedLamb(),new T.MeshStandardMaterial({vertexColors:true,roughness:.41}),72,bowl);
  const ingredients = ['#b84945', '#f4927c', '#fff7d7', '#8b3026'].map(c => new T.Color(c));
  for (let i = 0; i < 72; i++) mince.setColorAt(i, ingredients[i % 4]);
  mince.count = 72;

  let lastMix;
  function mix(angle) {
    if (lastMix === angle) return;
    lastMix = angle;
    const progress = Math.min(1, angle / (4 * Math.PI));
    mince.rotation.y = angle * .65;
    for (let i = 0; i < mince.count; i++) {
      const distance = Math.sqrt((i + .5) / mince.count);
      const radius = (.516 - .131 * progress) * distance;
      const a = i * Math.PI / 2 + (i % 7) * .22 + distance * progress * 11 + .14 * Math.sin(i*1.3);
      const onion = i % 4 === 2;
      setInstance(mince, i, radius * Math.cos(a), boardTop + .119 + .061 * (1 - distance) * (i%3 ? .33 : 1),
        radius * Math.sin(a), .077 + .006 * (i % 6), onion ? .047 : .062,
        onion ? .045 : .061 + .005 * (i % 5), i);
    }
    mince.instanceMatrix.needsUpdate = true;
  }

  return function update({food}, st) {
    const preparing = st.kind === 'flatten' || st.kind === 'stir' || st.kind === 'corners';
    board.visible = preparing;
    const inOven = st.kind === 'heat';
    fire(inOven ? Math.min(1,st.heatPoint * 1.48) : food.cooked ? .14 : 0);
    plate.visible = !preparing && !inOven;
    shadow.visible = plate.visible || inOven;
    const passes = food.actions.flatten || 0;
    dough.visible = st.kind === 'flatten' && passes < 4;
    if (dough.visible) {
      boardShade.scale.setScalar(.57+.13*passes);
      dough.scale.set(.45 + .09 * passes, .124 - .021 * passes, .48 + .128 * passes);
      dough.position.y = boardTop + .89 * dough.scale.y;
    }
    if (!dough.visible) boardShade.scale.setScalar(1);
    bun.visible = food.corners.length === 4;
    sheet.count = folded.count = 0;
    if (!dough.visible && !bun.visible) {
      // Clockwise from top left, independently of the order in which corners were dragged.
      for (let corner = 0; corner < 4; corner++) {
        const part = food.corners.includes(corner) ? folded : sheet;
        setInstance(part, part.count++, 0, 0, 0, 1, 1, 1, (1 - corner) * Math.PI / 2);
      }
      sheet.instanceMatrix.needsUpdate = folded.instanceMatrix.needsUpdate = true;
    }
    if (bun.visible) {
      bun.position.y = preparing ? boardTop : .26;
      bun.rotation.y = preparing ? 0 : plate.visible ? .335 : .15;
      bun.scale.y = preparing ? .69 : food.cooked ? 1 : .85 + .15*Math.min(1,st.heatPoint*1.32);
      bakeBun(food,st);
      blisters.visible = food.cooked;
      setInstance(shadow,0,.025,.266,.05,1.08,1,.997,bun.rotation.y);
      shadow.instanceMatrix.needsUpdate=true;
    }
    const spare=st.kind==='flatten';
    mince.visible = spare || st.kind === 'stir' || (st.kind === 'corners' && !bun.visible);
    if(mince.visible){
      const parent=spare?h.source:bowl;
      if(mince.parent!==parent)parent.add(mince);
      mince.position.y=spare?-.186:0;
      mince.scale.set(1,spare?.79:1,1);
      mix(food.mixed);
    }
  };
}

// Ambient light catches grey ash on top of each coal. The orange fissures
// light up from underneath the rods, keeping the flame colour off the meat.
function charcoalGrill({bowl, box, mesh, instances, setInstance, mat}) {
  const grill = new T.Group();
  bowl.add(grill);
  const base = box(2.056,.215,1.775,'#392a27',0,.108,0,grill,false);
  const iron=mat('#68554b',.46,.57);
  const rails=instances(new T.BoxGeometry(),iron,8,grill);
  for (const side of [-1,1]) {
    setInstance(rails,rails.count++,side*.988,.249,0,.073,.139,1.775);
    setInstance(rails,rails.count++,0,.241,side*.847,1.91,.128,.069);
    setInstance(rails,rails.count++,0,.082,side*.893,2.027,.036,.025);
    setInstance(rails,rails.count++,side*.988,.161,0,.093,.037,1.753);
  }
  const rods = instances(new T.CylinderGeometry(.021,.021,1.94,8).rotateZ(Math.PI/2),
    mat('#837670',.43,.54),11,grill);
  for(let i=0;i<11;i++) setInstance(rods,rods.count++,0,.304,(i-5)*.153,1,1,1);
  const fire = new T.MeshBasicMaterial({color:'#211813'});
  mesh(new T.PlaneGeometry(1.92,1.639).rotateX(-Math.PI/2),fire,0,.216,0,grill,false);
  const geo = new T.SphereGeometry(1,9,5);
  const {position}=geo.attributes, raw=[], cooked=[];
  const tint=new T.Color(), ash=new T.Color('#777064'), ember=new T.Color('#fc4e09');
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    const grain=Math.sin(x*15-4*y)*Math.cos(9*z+4*y);
    const fissure=Math.max(0,grain);
    position.setXYZ(i, x*(1+.18*grain),y*(.89-.23*fissure),z*(1+.11*grain));
    tint.set('#241f1b').lerp(ash,.18+.14*grain).toArray(raw,i*3);
    const glow=T.MathUtils.clamp(.93-1.22*y+.93*fissure,0,1);
    tint.set('#281719').lerp(ash,.22*Math.max(0,y+grain)).lerp(ember,glow**2)
      .toArray(cooked,i*3);
  }
  geo.computeVertexNormals();
  const coals=instances(geo,new T.MeshBasicMaterial({vertexColors:true}),42,grill);
  coals.castShadow=false;
  coals.count=42;
  for(let i=0;i<42;i++) {
    const x=(i%7-3)*.266+.028*Math.sin(13*i), z=(Math.floor(i/7)-2.5)*.257+.03*Math.sin(4*i);
    setInstance(coals,i,x,.216,z,.173+.023*Math.sin(7*i),.064,.144+.021*Math.cos(i),i*2.4);
    coals.setColorAt(i,tint.set(['#ffe68a','#c59182','#f5974e','#fff7e3','#c6a899'][i%5]));
  }
  const warm=heatColors(geo,raw,cooked);
  const cold = new T.Color('#281917'), hot = new T.Color('#f7520b');
  function fireUp(heat) {
    const t=heat**.53;
    fire.color.copy(cold).lerp(hot,t);
    warm(t);
  }
  return {grill, base, fireUp};
}

// A belly slice, a tapered lean cut and a folded morsel. Keep the skewer
// along local Z and compress the corners differently on each cut.
function porkBite(cut) {
  const geometry = new T.SphereGeometry(1, 24, 16).rotateX(Math.PI / 2);
  const {position} = geometry.attributes;
  const raw = [], cooked = [], tint = new T.Color();
  const lean = new T.Color('#762026'), pink = new T.Color('#c96655'), fat = new T.Color('#e8c39e');
  const roast = new T.Color('#70220d'), glaze = new T.Color('#e5681a');
  const caramel = new T.Color('#ffb142'), char = new T.Color('#30150e');
  const power = [.44, .57, .5][cut];
  const round = n => Math.sign(n) * Math.pow(Math.abs(n), power);
  const phase = cut * 2.37;
  for (let i = 0; i < position.count; i++) {
    const x = round(position.getX(i)), y = round(position.getY(i)), axis = position.getZ(i);
    const z = axis * (.79 + .21 * axis * axis);
    const crisp = Math.sin(13*x - 11*z + 5*y) * Math.cos(19*z + 9*y + phase);
    const grain = Math.sin(5*x + 3*y + phase) * Math.cos(8*z - 2*x) + .39*crisp;
    const seam = cut === 1 ? x + .3 * z - .28 : z + .33 - .28 * cut - .32 * x;
    const vein = 1 - T.MathUtils.smoothstep(Math.abs(seam + .13 * grain), .035, cut === 0 ? .34 : .21);
    const edge = cut === 0 ? -.85 * x + .33 * z : cut === 1 ? -z - .34 * x : x + .39 * y;
    const cap = T.MathUtils.smoothstep(edge + .12 * grain, .6, 1.07);
    const marble = Math.max(vein * (.74 + .24 * Math.sin(3 * x + y + phase)), .94 * cap);
    const taper = cut === 1 ? -.25 * z : .1 * z;
    const fold = cut === 2 ? (1 - T.MathUtils.smoothstep(Math.abs(z + .25 * x), .04, .39)) : 0;
    const swell = .951 + .107*grain + .11*marble - .18*fold + .071*crisp;
    position.setXYZ(i, x * (swell + taper) + (cut === 0 ? .18 : -.13) * z,
      y * (.94 + .094*grain + .13*marble - .29*fold - .1*x + .066*crisp) + .095 * x * z,
      z * (.94 + .06 * grain) + (cut === 1 ? -.19 : .12) * x + .095 * y * Math.sin(4 * x + phase));

    const light = .53 + .25*grain + .13*Math.sin(9*z + phase)+.13*crisp;
    tint.copy(lean).lerp(pink, light * .72).lerp(fat, marble * .62).toArray(raw, i * 3);
    // The side touching the grate is the one exposed by the flip gesture.
    const stripe = Math.abs(Math.abs(z + .14 * x + .085 * grain - .1 * (cut - 1)) - .47);
    const contact = T.MathUtils.smoothstep(-y, .28, .88) * (1 - T.MathUtils.smoothstep(stripe, .04, .23));
    const corner = T.MathUtils.smoothstep(Math.abs(x) + Math.abs(z) + .19 * grain, 1.24, 1.66);
    const sear = Math.min(.98, .83 * contact + .79 * corner + .32 * fold + .27*Math.max(0,crisp)
      + .64 * T.MathUtils.smoothstep(grain, .5, .94));
    tint.copy(roast).lerp(glaze,light).lerp(caramel,.87*marble)
      .lerp(char,sear).multiplyScalar(.88+.18*crisp).toArray(cooked,i*3);
  }
  geometry.computeVertexNormals();
  return {geometry, bake: heatColors(geometry, raw, cooked)};
}

function bambooStick() {
  const profile = [[0, -1.05], [.036, -1.05], [.033, -.7], [.024, -.53], [.02, .85], [0, 1.05]];
  const geometry = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 8);
  const {position} = geometry.attributes;
  const colors = [], cane = new T.Color('#e9ac5d'), toasted = new T.Color('#844020');
  const tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    tint.copy(cane).lerp(toasted, .78 * T.MathUtils.smoothstep(y, -.75, -.52)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return geometry.rotateX(-Math.PI / 2);
}

function griddleSpots(x, z) {
  const bubbles = Math.sin(17 * x + 2 * Math.sin(6 * z)) * Math.cos(19 * z - 4 * x);
  return T.MathUtils.smoothstep(bubbles + .33 * Math.sin(8 * z + 5 * x), .38, 1);
}

// Toasted single-layer wheat bread. The front lip is shorter above the
// meat and turns under along the whole open rim. Leave a raised, loose lap.
function pancakeSkin(rolled) {
  const cols=rolled ? 56 : 60, rows=rolled ? 32 : 21;
  const geometry = new T.PlaneGeometry(1,1,cols,rows);
  const {position,uv}=geometry.attributes;
  const colors=[], bread=new T.Color('#efd09a'), toast=new T.Color('#8b3f1b');
  const tint=new T.Color(), edge=new T.Color('#bc732c');
  for (let i=0;i<position.count;i++) {
    const u=uv.getX(i), v=uv.getY(i);
    let blister, oil, brown;
    if (rolled) {
      const s=Math.min(1,u*cols/(cols-1)), t=T.MathUtils.clamp((v*rows-1)/(rows-2),0,1);
      const angle=7.81*s-2.16+1.047*t+.142*Math.sin(6*t+2*s)+.039*Math.sin(17*t-3*s);
      const top=Math.cos(angle), across=Math.sin(angle);
      const lip=v===0 || v===1;
      const end=.787 - (.21-.108*t)*Math.max(0,top)**2+.056*across
        +.032*Math.sin(3*angle+.6*t)+.012*Math.sin(10*angle+t);
      blister=griddleSpots(2.81*s+.12*Math.sin(9*t),1.55*t);
      const wave=.021*Math.sin(5*angle+8*t)+.018*Math.sin(9*angle-11*t);
      const radius=.89+.132*s+.053*blister+wave+.052*s**12-(u===1 ? .132 : lip ? .071 : 0);
      const x=.453*radius*across+.025*Math.cos(5*t);
      const y=.477+.229*radius*top+.013*Math.sin(6*t+angle)-.068*Math.max(0,-top)**4;
      position.setXYZ(i,x,Math.max(.2615,y),(1-2*t)*end);
      brown=u===1 || lip ? .96 : .42*s**20+.22*Math.abs(2*t-1)**9;
      oil=.11+.135*Math.sin(4*t+angle)+.42*Math.abs(2*t-1)**4;
      uv.setY(i,t*.682);
    } else {
      const angle=u*2*Math.PI;
      const r=Math.min(1,v*rows/(rows-1));
      const radius=r*(1.02+.019*Math.sin(5*angle)+.014*Math.cos(9*angle)+.008*Math.sin(19*angle));
      const x=radius*Math.cos(angle),z=radius*Math.sin(angle);
      blister=griddleSpots(x,z);
      const y=.305+.011*blister+.007*Math.sin(7*x-z)*r+.021*r**6;
      position.setXYZ(i,x,v===1 ? .26 : y,z);
      uv.setXY(i,.5+.46*x,.5+.46*z);
      brown=v===1 ? .89 : .34*r**8;
      oil=.635*(1-r**2);
    }
    tint.copy(bread).lerp(edge,Math.max(0,oil)).lerp(toast,Math.min(.97,.88*blister+brown)).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

// Three bamboo axes (x, z, yaw). Each row is threaded from its pointed end.
const skewerAxes = [[-.51, .105, -.083], [-.008, .04, -.014], [.508, .16, .071]];
// Cut, half-width, half-length, distance off axis, twist.
const bites = [
  [1, .166, .196, -.028, .18], [0, .201, .145, .022, -.12],
  [2, .184, .184, -.038, -.25], [1, .156, .153, .038, .21],
  [2, .188, .159, .026, -.27], [2, .149, .18, -.045, .18],
  [1, .195, .193, .016, .03], [0, .203, .134, -.022, -.17],
  [0, .204, .136, .026, .11], [1, .179, .215, .046, .22],
  [0, .16, .172, -.033, -.15], [2, .195, .155, .024, -.19]
];
// Pieces settle at different angles before being pressed into the roll.
const filling = [
  [-.2, -.59, -.47], [-.36, -.27, .67], [-.28, .08, .24], [-.31, .39, -.89],
  [.07, -.48, -1.1], [-.03, -.18, .33], [-.045, .2, .97], [-.065, .567, -.41],
  [.34, -.39, .18], [.246, -.107, -.96], [.294, .257, .59], [.208, .572, -.22]
];

// One batch of tiny caramelised edges and glints for both faces. Their
// transforms are local to each cut, including when the bamboo is removed.
function searDetails({instances, mat}, skewers) {
  const count = bites.length * 8;
  const specks = instances(new T.SphereGeometry(1, 6, 3), mat('#ffffff', .42), count, skewers);
  const palette = ['#4c1a0a', '#f6a340', '#69250b', '#ffcb7d', '#90310c'].map(c => new T.Color(c));
  specks.castShadow = false;
  specks.count = count;
  for (let i = 0; i < count; i++) specks.setColorAt(i, palette[i % palette.length]);
  const stamp = new T.Object3D(), up = new T.Vector3(0, 1, 0), n = new T.Vector3();
  function attach(i, geometry, transform) {
    const {position, normal} = geometry.attributes;
    const stride = geometry.parameters.widthSegments + 1;
    for (let j = 0; j < 8; j++) {
      const ring = 4 + (i + j * 5) % 9;
      const side = (j < 4 ? 6 : 18) + (i * 3 + 2 * j) % 7 - 3;
      const vertex = ring * stride + side;
      stamp.position.fromBufferAttribute(position, vertex);
      stamp.quaternion.setFromUnitVectors(up, n.fromBufferAttribute(normal, vertex));
      stamp.rotateY(i + 2.4 * j);
      stamp.scale.set(.095 + .034 * (j % 3), .054, .064 + .015 * (i % 3));
      stamp.updateMatrix();
      specks.setMatrixAt(i * 8 + j, stamp.matrix.premultiply(transform));
    }
  }
  return {specks, attach};
}

function zibo(h) {
  const {bowl, mesh, instances, setInstance, accent} = h;
  nightMarket(h);
  const {grill, base, fireUp} = charcoalGrill(h);
  const plate = platter(h,.26,accent);
  const bread = new T.MeshStandardMaterial({map:toastMap(73,1.48),vertexColors:true,roughness:.73,side:T.DoubleSide});
  const pancake = mesh(pancakeSkin(false), bread, 0, 0, 0, plate, false);
  const roll = mesh(pancakeSkin(true), bread, 0, 0, 0, plate, false);

  const shadow = contact(h,plate,12,.68);
  const yaw = -.55;
  roll.rotation.y=yaw;
  const skewers = new T.Group();
  bowl.add(skewers);
  const sticks = instances(bambooStick(), new T.MeshStandardMaterial({vertexColors: true}), 3, skewers);
  skewerAxes.forEach(([x, z, yaw], i) => setInstance(sticks, i, x, 0, z, 1, 1, 1, yaw));
  const glaze = new T.MeshStandardMaterial({map:toastMap(993,.99),roughness:.45,vertexColors:true});
  const shades = ['#fff7ed', '#edc7ac', '#ffebca', '#e7cbbe', '#ffffff', '#efdbbf'].map(c => new T.Color(c));
  const cuts = [0, 1, 2].map(cut => {
    const {geometry, bake} = porkBite(cut);
    const pieces = instances(geometry, glaze, 4, skewers);
    for (let i = 0; i < 4; i++) pieces.setColorAt(i, shades[(i + 2 * cut) % shades.length]);
    return {pieces, bake};
  });
  const {specks, attach} = searDetails(h, skewers);
  const bakeMeat = ovenHeat(base,heat => {
    glaze.roughness = .54-.141*heat;
    for (const cut of cuts) cut.bake(heat);
    fireUp(heat);
  });
  const bite = new T.Object3D();
  let lastLayout;

  return function update({food}, st) {
    const pulled = !!food.actions.pull;
    const flipped = !!food.actions.flip;
    const plating = st.kind === 'pull' || pulled;
    grill.visible = !plating;
    bakeMeat(food, st);
    plate.visible = plating;
    pancake.visible = !food.rolled;
    roll.visible = food.rolled;
    // Turn all handles to the right for the pull.
    skewers.position.y = food.rolled ? .478 : .477;
    skewers.rotation.y = food.rolled ? yaw : plating && !pulled ? Math.PI/2 : 0;
    sticks.count = pulled ? 0 : food.actions.skewer || 0;
    specks.visible = food.cooked;
    const layout = food.rolled ? 'roll' : pulled ? 'pile' : plating ? 'pull' : flipped ? 'flip' : food.cooked ? 'roast' : sticks.count;
    if (lastLayout === layout) return;
    lastLayout = layout;
    for (const cut of cuts) cut.pieces.count = 0;
    shadow.count=0;
    if (food.rolled) setInstance(shadow,shadow.count++, .054,.264,.066,.682,1,1.126,yaw);
    shadow.rotation.y=plating && !pulled ? Math.PI/2 : 0;
    shadow.instanceMatrix.needsUpdate=true;
    let along;
    for (let i = 0; i < bites.length; i++) {
      const row = Math.floor(i / 4), slot = i % 4;
      const [cut, width, depth, bias, twist] = bites[i];
      const height = .146 + .02 * Math.sin(i * 2.45) + (cut === 2 ? .009 : 0);
      let angle;
      if (food.rolled) {
        // Nest the outer pieces lower and narrower inside the curved bread.
        bite.position.set((row-1)*.22+bias*.12+.019*Math.cos(2*slot),row===1 ? -.019 : -.048,
          (slot-1.5)*.421+.029*Math.sin(3.7*i)+(i===7 ? .032 : 0));
        bite.scale.set(row===1 ? .124 : .101,row===1 ? .163 : .099,.136+.4*depth);
        angle = twist * .42;
      } else if (pulled) {
        const [x, z, turn] = filling[i];
        bite.position.set(x,0,z);
        bite.scale.set(.82 * width, height, depth);
        angle = turn;
      } else {
        // Rotate each bite about its own stick. The three axes stay put.
        const [x, z, yaw] = skewerAxes[row];
        if (!slot) along = -.838;
        const loose = row >= sticks.count;
        const sign = flipped ? -1 : 1;
        const side = sign * bias + (loose ? .067 * Math.sin(i * 4 + 1) : 0);
        const distance = along + depth + (loose ? .046 * Math.cos(i * 2.7) : 0);
        along += 2 * depth + .023;
        bite.position.set(x + side * Math.cos(yaw) + distance * Math.sin(yaw), 0,
          z - side * Math.sin(yaw) + distance * Math.cos(yaw));
        bite.scale.set(width, height, depth);
        angle = yaw + sign * twist + (loose ? .72 * Math.sin(i * 3.7 + 1) : 0);
      }
      bite.rotation.set(0, angle + (i % 3 ? 0 : Math.PI), (flipped ? Math.PI : 0) + .086 * Math.sin(4 * i));
      bite.updateMatrix();
      const batch = cuts[cut].pieces;
      if (!food.rolled) {
        // Rest each irregular cut on the grate, including after the flip.
        const p=batch.geometry.attributes.position, m=bite.matrix.elements;
        let min=Infinity;
        for (let j=0;j<p.count;j++) {
          min=Math.min(min,m[1]*p.getX(j)+m[5]*p.getY(j)+m[9]*p.getZ(j));
        }
        m[13]=(plating ? .315 : .325)-skewers.position.y-min;
        if (plating) {
          setInstance(shadow,shadow.count++,m[12]+.013,.327,m[14]+.029,width*1.45,1,depth*1.51,angle);
        }
      }
      batch.setMatrixAt(batch.count++, bite.matrix);
      if (specks.visible) attach(i, batch.geometry, bite.matrix);
    }
    for (const cut of cuts) cut.pieces.instanceMatrix.needsUpdate = true;
    if (specks.visible) specks.instanceMatrix.needsUpdate = true;
  };
}

export function buildPair(city, h) {
  return city.id === 'kashgar' ? kashgar(h) : zibo(h);
}
