import {butcherBlock} from './pan-craft.js';
import * as T from 'three';
import {canvasMap, contact, ovenHeat, platter, seeded, toastMap} from './grill-surfaces.js';

const turn = Math.PI * 2;

function lathe(profile, sides = 40) {
  return new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides);
}

// Window-sill keepsakes. Leave the actual river view, plants and jars clear.
function haiheStall({box, cylinder, mesh, mat}) {
  const x=3.12, y=1.223, z=-2.933;
  const brass=mat('#b68a4e',.42,.62), iron='#583931', enamel='#923c2e';
  box(.83,.053,.283,iron,x,.784,z);
  box(.75,.018,.248,brass,x,.819,z);
  for (const r of [.327,.367]) {
    mesh(new T.TorusGeometry(r,.012,5,36),brass,x,y,z);
  }
  for (let i=0;i<10;i++) {
    const a=turn*i/10;
    const cx=x+.351*Math.cos(a), cy=y+.351*Math.sin(a);
    if (i<5) box(.72,.009,.013,brass,x,y,z).rotation.z=a;
    box(.076,.061,.086,enamel,cx,cy,z);
    box(.061,.022,.09,'#f4d693',cx,cy+.008,z);
    box(.083,.012,.094,iron,cx,cy+.036,z);
  }
  for(const side of [-1,1]) {
    for(const dz of [-.069,.069]) {
      box(.035,.435,.033,iron,x+side*.09,1.024,z+dz).rotation.z=side*.43;
    }
  }
  cylinder(.045,.045,.202,brass,x,y,z).rotation.x=Math.PI/2;
}

function snowyStreet({mesh, mat, box, cylinder}) {
  const x=3.19, z=-2.936, brass=mat('#ce9651',.42,.54);
  const copper=mat('#285954',.48,.28), brick='#853f2f', snow='#ede4ce';
  box(.826,.059,.312,'#523429',x,.787,z);
  box(.8,.018,.292,brass,x,.821,z);
  for (const side of [-1,0,1]) {
    const cx=x+.24*side, r=side ? .086 : .156, y=side ? 1.066 : 1.18;
    const body=lathe([[0,.83],[r,.83],[r*.91,y-.052],[r,y-.04],[r,y],[0,y]],12);
    mesh(body,mat(brick),cx,0,z);
    cylinder(r*1.07,r*1.07,.027,snow,cx,y,z);
    const dome=mesh(lathe([[0,0],[.92,0],[1.06,.49],[.88,.98],[.34,1.38],
      [.095,1.84],[0,1.84]],16),copper,cx,y+.01,z);
    dome.scale.setScalar(r);
    cylinder(.007,.015,.086,brass,cx,y+1.8*r+.033,z);
    for(const dx of side ? [0] : [-.063,.063]) {
      const front = z + Math.sqrt(r*r-dx*dx)*.95;
      box(.04,.094,.016,'#f3be65',cx+dx,y-.123,front);
      cylinder(.02,.02,.017,brass,cx+dx,y-.075,front).rotation.x=Math.PI/2;
    }
  }
}

// Reuse one instance buffer per shape, including per-piece colours.
function batch(h, geometry, capacity, roughness, castShadow = true, parent = h.bowl) {
  const material = new T.MeshStandardMaterial({roughness, vertexColors:geometry.hasAttribute('color')});
  const layer = h.instances(geometry, material, capacity, parent);
  if (!castShadow) layer.castShadow = false;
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
  return {add, finish, material};
}

// A single accumulating film replaces hundreds of overlapping brush meshes.
// Both the batter on the iron and starch on seven slices use dish-space UVs.
function batterBrush(h, starch, surface) {
  const w = 256, px = w / 2.24;
  const map = canvasMap(w, () => {});
  const g = map.image.getContext('2d');
  const layer = h.mesh(surface || new T.PlaneGeometry(2.24,2.24).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map, roughness:starch ? .55 : .63, transparent:true,
      depthWrite:false}), 0, starch ? 0 : .523, 0, h.bowl, false);
  layer.castShadow = false;
  const color = starch ? '#fff0d6' : g.createRadialGradient(96,90,9,128,128,123);
  if (!starch) {
    color.addColorStop(0,'#e6c78a');
    color.addColorStop(.76,'#c39f5c');
    color.addColorStop(1,'#9a743e');
  }
  layer.material.opacity = starch ? .86 : 1;
  let last, count = 0;
  function dab(x, z, r, rz, a, i) {
    g.beginPath();
    g.ellipse(x, z, r, rz, a, 0, turn);
    g.fillStyle = color;
    g.globalAlpha = starch ? .81 : 1;
    g.fill();
    g.globalAlpha = 1;
    for (let j = 0; j < 5; j++) {
      const t = i * 5 + j;
      g.fillStyle = j % 2 ? '#ffffff80' : '#9a521555';
      g.beginPath();
      g.arc(x + .71*r*Math.cos(7.3*t), z + .64*rz*Math.sin(3.7*t), .5 + .5*Math.cos(t),0,turn);
      g.fill();
    }
  }
  return function paint(traces) {
    layer.visible = !!traces;
    if (!traces) return;
    if (last !== traces || count > traces.length) {
      last = traces;
      count = 0;
      g.clearRect(0, 0, w, w);
      if (!starch) {
        dab(128,128,44,39,-.35,0);
        dab(98,133,23,19,.5,1);
        dab(158,115,22,14,0,2);
        g.beginPath();
        g.ellipse(126,128,36,29,-.35,.77,2.2);
        g.strokeStyle = '#fff3be';
        g.lineWidth = 2;
        g.stroke();
      }
      map.needsUpdate = true;
    }
    if (count === traces.length) return;
    g.save();
    g.beginPath();
    g.arc(128,128,1.061*px,0,turn);
    g.clip();
    for (; count < traces.length; count++) {
      const p = traces[count];
      dab(128 + (p.x-180)*1.03*px/100, 128 + (p.y-145)*1.03*px/65,
        17 + 1.3 * Math.sin(count), 15, p.angle || 0, count);
    }
    g.restore();
    map.needsUpdate = true;
  };
}

// Bake relief and colour together. Coincident vertices on adjoining faces
// sample the same point, even where the normals split at a crisp edge.
function sculpt(geometry, sample) {
  const p = geometry.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const point = new T.Vector3(), tint = new T.Color();
  for (let i = 0; i < p.count; i++) {
    sample(point.fromBufferAttribute(p, i), tint);
    p.setXYZ(i, point.x, point.y, point.z);
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  geometry.setAttribute('color', colors);
  geometry.computeVertexNormals();
  return geometry;
}

const foldLine = .39, cakeBase = .533;

// Use a common chord at the hinge. Fold around the cracker, then let the
// two corners fall away from the filling. The second lap only rises where
// it crosses the first, independent of which side was folded first.
function pancakeSection(cap, order = -1) {
  const radius = 1.063, chord = Math.sqrt(radius*radius - foldLine*foldLine);
  const honey = new T.Color('#bc6021'), toast = new T.Color('#692909');
  const gold = new T.Color('#f28f15'), albumen = new T.Color('#ffdf8c');
  const folded = order >= 0;
  const grid = new T.BoxGeometry(2, 2, 2, 40, 1, folded ? 19 : 12);
  const spots = [];
  const geometry = sculpt(grid, (p, tint) => {
    const u = p.x, face = p.y, t = (p.z+1)/2;
    const x = u * (cap ? chord : Math.sqrt(radius*radius - (p.z*foldLine)**2));
    const reach = Math.sqrt(radius*radius-x*x) - foldLine;
    const z = cap ? foldLine + t*reach : p.z*foldLine;
    const grain = Math.cos(29*x + 42*z) * Math.cos(19*x - 25*z);
    const wave = Math.sin(14*x + 12*z) + .39*Math.sin(37*x - 19*z);
    const rim = T.MathUtils.smoothstep(Math.hypot(x,z), .945, 1.062);
    const ripple = .015*Math.cos(9*u) - .025*u*u + .011*Math.cos(33*x)*Math.cos(25*z);
    const hinge = foldLine + ripple;
    if (!folded) {
      const edge = 1 + rim*.012*wave;
      p.set(x*edge, face*.019 + rim*.006*(1+wave) + .003*grain,
        (cap ? z + ripple*(1-t) : z*(1+ripple/foldLine))*edge);
      tint.set(face > 0 ? '#e7c77f' : '#8f4221').lerp(honey,.243*(1-grain)).lerp(toast,.77*rim+.41*Math.max(0,-grain)**6);
      return;
    }
    const bend = Math.PI*Math.min(1,t*19/7), s = Math.max(0,(t*19-7)/12);
    const brow = .108 + .019*Math.cos(4*x) + .008*wave;
    const height = .115 + .011*Math.cos(5*x) + .01*grain;
    const lap = .57 - .26*u*u + .098*u + .027*wave + .013*grain;
    const hem = s**7;
    const arc = height - face*.018;
    const free = s * (.009*wave + .009*grain);
    const lift = order * (.086 - .063*u**4) * T.MathUtils.smoothstep(s, .03, .78);
    const sag = Math.max(0, .036*(1-order)*s*s + .024*u**4*s);
    p.set(x*(1 - .206*s*s - .015*s*wave) - .052*s,
      height - arc*Math.cos(bend) + lift + free - sag + .012*hem,
      hinge + (brow-face*.018)*Math.sin(bend) - s*lap);
    // The underside is mottled egg curd. A narrow toasted edge keeps
    // the overlapping sheets distinct in overhead, shadowless views.
    const curd = Math.sin(9*x + 11*z + 1.45*wave) + .46*grain;
    const lace = Math.cos(21*x-8*z) * Math.sin(22*z+19*x+1.72*wave);
    tint.copy(albumen).lerp(gold,T.MathUtils.smoothstep(curd,-.45,.45)*.86)
      .lerp(honey, .21*(1-grain) + .31*(1-s)**5)
      .lerp(toast, .52*hem + .32*u**8 + .48*Math.max(0,lace)**3);
    if (face > 0) tint.set('#8a3611');
    if (face < 0 && s > .08 && s < .94 && Math.abs(u)<.93 && grain < -.78) {
      spots.push({x:p.x, y:p.y, z:p.z});
    }
  });
  const uv = geometry.attributes.uv;
  for (let i=0; i<uv.count; i++) uv.setY(i, uv.getY(i)*.42);
  return {geometry, spots};
}

// Thin, blistered fried dough with hand-cut vents. Build the bridges
// between cuts as strips so small buckles never span a whole opening.
function friedCracker() {
  const vertices = [], colors = [], index = [], bubbles = [];
  const rnd = seeded(479), tint = new T.Color(), light = new T.Color('#ffb83d');
  const map = toastMap(79);
  const coords = [];
  const slits = [-1.066,-.782,-.506,-.16,.146,.416,.71,1.063];
  const rows = 14, cols = 6;
  for (let k=0; k<7; k++) {
    const start = vertices.length/3;
    for (let j=0; j<=rows; j++) {
      const v = j/rows*2-1;
      for (let i=0; i<=cols; i++) {
        const u = i/cols;
        const cut = slits[k]*(1-u) + slits[k+1]*u;
        const slit = Math.max(0, 1-(v + .09*Math.sin(11*cut))**2*2.6);
        const open = ((k>0 ? (1-u)**3 : 0) - (k<6 ? u**3 : 0)) * .056*Math.sqrt(slit);
        const x = cut*(1 - .081*v*v*cut**4) + open + .044*v + .013*Math.cos(9*v+cut) + .02*Math.sin(37*cut);
        const z = v*(.295+.028*Math.cos(17*cut)+.021*Math.sin(43*cut)) + .013*Math.sin(8*v+cut);
        const bump = Math.sin(25*x-9*z)*Math.cos(15*z+8*x);
        const blister = Math.sin(33*x+58*z);
        const edge = Math.max(Math.abs(v)**6, Math.abs(open)*16, (Math.abs(cut)/1.07)**8);
        const y = .631 + .017*bump + .009*blister + .013*edge + .016*Math.cos(13*cut);
        vertices.push(x,y,z);
        coords.push(x*.44+.5,z*1.43+.5);
        tint.set('#9f370a').lerp(light,Math.min(1,.48+.25*bump+.19*blister+.22*rnd()-.54*edge));
        colors.push(tint.r,tint.g,tint.b);
        if (i>0 && i<cols && j>0 && j<rows && rnd()<.18) bubbles.push({x,y,z,r:.013+.032*rnd()});
        const a = start+j*(cols+1)+i, b = a+cols+1;
        if (j<rows && i<cols) index.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  // Downturned crust around all cut edges and the two frilled long sides.
  const top = vertices.length/3;
  for (let i=0; i<top; i++) {
    vertices.push(vertices[i*3],vertices[i*3+1]-.037,vertices[i*3+2]);
    coords.push(coords[i*2],coords[i*2+1]);
    colors.push(.31,.064,.009);
  }
  const end = index.length;
  for (let i=0; i<end; i+=3) index.push(index[i]+top,index[i+2]+top,index[i+1]+top);
  function wall(a,b) {index.push(a,b,a+top,b,b+top,a+top);}
  for (let k=0; k<7; k++) {
    const start=k*(rows+1)*(cols+1), last=start+rows*(cols+1);
    for(let j=0;j<rows;j++) {
      const a=start+j*(cols+1);
      wall(a+cols,a+cols*2+1);
      wall(a+cols+1,a);
    }
    for(let i=0;i<cols;i++) {wall(start+i,start+i+1);wall(last+i+1,last+i);}
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return {geo,map,bubbles};
}

// Each pass leaves a feathered streak, with a wet leading edge and gaps
// between fine bristles. Keep the sauce below the crisp and the folded skin.
function saucePass(h, cake, side) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  g.scale(2/3,2/3);
  for (let i = 0; i < 82; i++) {
    const y = 7 + i * .96;
    const taper = .015 * (y - 48) ** 2;
    const a = 22 + taper + 14 * Math.sin(i * 8.45 + side);
    const b = 351 - taper + 25 * Math.sin(i * 4.73);
    g.beginPath();
    g.moveTo(a, y + 7 * side);
    g.bezierCurveTo(91, y - 19 * side, 258, y + 18 * side, b, y - 3 * side);
    g.strokeStyle = ['#541c0a','#75260e','#aa4216','#401004'][i % 4];
    g.globalAlpha = .49 + .26 * Math.cos(i * 2.9);
    g.lineWidth = i % 4 ? 2.6 : 1.2;
    g.lineCap = 'round';
    g.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({map, roughness:.36, transparent:true, depthWrite:false});
  const stroke = h.mesh(new T.PlaneGeometry(1.94, .536), material, side * .023, .56, side * .157, cake, false);
  stroke.rotation.x = -Math.PI / 2;
  stroke.rotation.z = side * .084;
  return stroke;
}

// Fried white sets from the lacy brown perimeter towards a wet yolk.
function friedEgg(h, cake) {
  const white = new T.Color('#fffadd'), amber = new T.Color('#bb5f13');
  const film = sculpt(new T.PlaneGeometry(1,1,64,12), (p,tint) => {
    const a=(p.x+.5)*turn, r=.5-p.y;
    const scallop = Math.cos(a*5) + .61*Math.cos(9*a+1) + .23*Math.sin(22*a);
    const d = r * (1 + r*.099*scallop);
    const x = .71*d*Math.cos(a), z = -.55*d*Math.sin(a) + .22*x;
    const curd = Math.sin(25*x+6*z)*Math.cos(27*z-5*x);
    p.set(x,.563+.037*(1-r*r)+.009*curd,z);
    tint.copy(white).lerp(amber,.91*r**14+.065*(1-curd));
  });
  const egg = h.mesh(film,new T.MeshStandardMaterial({vertexColors:true,roughness:.49}),
    0,0,0,cake,false);
  const golden = new T.Color('#ffae0b');
  const yolk = sculpt(new T.SphereGeometry(1,32,16), (p,tint) => {
    tint.set('#ca4304').lerp(amber,.24).lerp(white,.015);
    if (p.y>0) tint.lerp(golden,Math.sqrt(p.y));
    p.set(.238*p.x,.159*Math.max(-.08,p.y),.222*p.z);
  });
  h.mesh(yolk,new T.MeshStandardMaterial({vertexColors:true,roughness:.33}),-.062,.588,.021,egg,false);
  return egg;
}

function jianbing(h) {
  const griddle = new T.Group(), cake = new T.Group();
  h.bowl.add(griddle, cake);
  h.cylinder(.95,.87,.34,h.accent,0,.17,0,griddle,false);
  h.cylinder(1.2,1.12,.17,h.mat('#353638',.62,.23),0,.425,0,griddle,false);
  h.torus(1.176,.022,'#746250',0,.51,0,griddle,false);
  const plate = platter(h, .51, '#963624');
  const shade = contact(h, cake, 1, .63);
  shade.count = 1;
  h.setInstance(shade,0,.045,.513,.046,1.22,1,.77);
  const paint = batterBrush(h, false);
  const skin = new T.MeshStandardMaterial({map:toastMap(83,1.6),vertexColors:true,roughness:.82});
  const curd = new T.MeshStandardMaterial({map:toastMap(124,1.9),vertexColors:true,roughness:.65});
  const sauce = [-1,1].map(side => saucePass(h,cake,side));
  const egg = friedEgg(h,cake);
  const middle = pancakeSection(false), open = pancakeSection(true);
  const rolled = [pancakeSection(true,0),pancakeSection(true,1)];
  h.mesh(middle.geometry,skin,0,cakeBase,0,cake,false);
  const rest = open.geometry.attributes.position.array.slice();
  const normal = open.geometry.attributes.normal.array.slice();
  const edges = [-1,1].map(side => {
    const flat = h.mesh(side===1 ? open.geometry : open.geometry.clone(),skin,0,cakeBase,0,cake,false);
    const roll = h.mesh(rolled[side<0 ? 0 : 1].geometry,curd,0,cakeBase,0,cake,false);
    flat.rotation.y = roll.rotation.y = side<0 ? Math.PI : 0;
    return {flat,roll,side,lift:0};
  });
  // Wrap the flexible edge around a cylinder, with the remaining length
  // tangent to its current angle. No committed fold until release.
  function bendEdge(edge,lift,layer){
    if(edge.lift===lift)return;
    edge.lift=lift;
    const {position,normal:n}=edge.flat.geometry.attributes;
    const radius=.107+layer*.034,turn=lift*3.008;
    for(let k=0;k<rest.length;k+=3){
      const x=rest[k],y=rest[k+1],z=rest[k+2];
      const hinge=foldLine+.015*Math.cos(9*x)-.025*x*x+.011*Math.cos(33*x)*Math.cos(25*foldLine);
      const length=Math.max(0,z-hinge),a=Math.min(length/radius,turn);
      const straight=length-radius*a,s=Math.sin(a),c=Math.cos(a);
      position.array[k+1]=radius+(y-radius)*c+straight*s;
      position.array[k+2]=z-length+(radius-y)*s+straight*c;
      n.array[k+1]=normal[k+1]*c+normal[k+2]*s;
      n.array[k+2]=normal[k+2]*c-normal[k+1]*s;
    }
    position.needsUpdate=n.needsUpdate=true;
  }
  const {geo,map,bubbles} = friedCracker();
  const crisp = h.mesh(geo,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.56}),
    0,0,0,cake,false);
  const spare=h.mesh(geo,crisp.material,0,-.056,0,h.source,false);
  spare.scale.set(.513,.564,.855);spare.rotation.y=.336;
  const dots = batch(h, new T.SphereGeometry(1,7,4), bubbles.length+42, .48, false, cake);
  const flecks = {'葱花':'#47782b', '芝麻':'#f3cc80', '辣酱':'#ab2107'};
  let lastAction, lastDrops, lastWrap, lastServe;
  return function update({food}, st) {
    const {actions,wrap,drops} = food;
    const spreading = st.kind === 'spread', serving = st.kind === 'serve';
    spare.visible=st.kind!=='wrap'&&!serving;
    griddle.visible = !serving;
    plate.visible = serving;
    cake.visible = !spreading;
    paint(spreading && food.traces);
    if (spreading) {
      lastAction = null;
      dots.finish();
      return;
    }
    const filling = st.kind === 'wrap' || serving;
    const key = (actions.egg||0) + 2*(actions.flip||0) + 4*(actions.glaze||0) +
      (filling ? 16 : 0) + (serving ? 32 : 0);
    const gesture=st.kind==='wrap'&&st.gesture;
    for(let i=0;i<2;i++){
      const edge=edges[i];
      const moving=gesture&&!wrap.includes(i)&&Math.abs(gesture.start.x-180)<82&&
        edge.side*(gesture.start.y-145)>17;
      const distance=moving?edge.side*(gesture.start.y-gesture.prev.y):0;
      bendEdge(edge,Math.round(Math.min(1,Math.max(0,distance/48))*90)/90,wrap.length);
    }
    const fold = wrap.length ? wrap[0] + 2*wrap.length : 0;
    if (lastAction === key && lastWrap === fold && lastDrops === drops.length && lastServe === food) return;
    lastAction = key;
    lastWrap = fold;
    lastDrops = drops.length;
    lastServe = food;
    cake.rotation.y = serving ? .44 : 0;
    cake.scale.x = cake.scale.z = serving ? .948 : 1;
    skin.color.set(actions.flip ? '#f1ba7e' : '#fffdea');
    egg.visible = !!actions.egg && !actions.flip;
    if (egg.visible) {
      dots.add('#fff9cd',-.133,.738,.08,.044,.009,.018,.7);
      for (let j=0;j<23;j++) {
        const a = j*2.4, r = .47+.1*Math.cos(j);
        const x = r*Math.cos(a);
        dots.add('#fff4c9',x,.579,.73*r*Math.sin(a)+.22*x,.023,.012,.023);
      }
    }
    sauce[0].visible = actions.glaze >= 1;
    sauce[1].visible = actions.glaze >= 2;
    crisp.visible = filling;
    if (filling) {
      for (let i=0; i<bubbles.length; i++) {
        const {x,y,z,r} = bubbles[i];
        dots.add(i%4 ? '#e88215' : '#ffb339',x,y-.005,z,r,r*.62,r*.88,i);
      }
    }
    for (let i=0;i<2;i++) {
      const {flat, roll} = edges[i];
      flat.visible = !wrap.includes(i);
      roll.visible = i < wrap.length;
      if (!roll.visible) continue;
      const side = edges[wrap[i]].side;
      roll.rotation.y = side<0 ? Math.PI : 0;
      const part = rolled[i];
      const spots = part.spots;
      for (let j=i; j<Math.min(drops.length,36); j+=2) {
        const p = spots[(j*17+3)%spots.length], name = drops[j].ingredient;
        if (!p || !flecks[name]) continue;
        const r = name === '芝麻' ? .028 : .047;
        dots.add(flecks[name],side*p.x,cakeBase+p.y,side*p.z,r,.014,r*.64,j*2.4);
      }
    }
    dots.finish();
  };
}

// The fibres fan out from a narrow silver skin on the loin. A single
// cut face is reused for the six cuts and the separated slices.
function loinGeometry() {
  const fat = new T.Color('#eec9b2'), pink = new T.Color('#d97768');
  return sculpt(new T.BoxGeometry(1,1,1,14,3,20), (p, tint) => {
    const {x,y,z} = p;
    const edge = (2*Math.max(Math.abs(x),Math.abs(z)))**5;
    const grain = z + .11*x + .037*Math.sin(6*x+5*z);
    const thread = .5 + .5*Math.sin(97*grain + 5*Math.sin(3*x));
    const vein = Math.min(Math.abs(grain+.23), Math.abs(grain-.04+.16*x));
    const silk = Math.max(0,1-27*vein)*(.46+.39*Math.cos(6*x-2*z));
    const fascia = T.MathUtils.smoothstep(-z+.034*Math.sin(12*x),.335,.49);
    tint.set('#8f2a2c').lerp(pink,.2+.26*thread+.12*Math.sin(9*grain))
      .lerp(fat, Math.max(silk*.72,fascia*.82)).multiplyScalar(.82+.3*y);
    p.set(x*(1-.74*z*z-.3*y*y+.04*Math.sin(11*z)),
      y*(1-.24*edge+.057*Math.cos(12*grain))+.045*Math.sin(7*x+2*z),
      z*(1-.46*x*x-.27*y*y)+.019*Math.sin(7*x+9*z));
  });
}

function cutLoin(raw, cuts) {
  for (let i=0;i<=cuts;i++) {
    const units = i===cuts ? 7-cuts : 1;
    const x = (i+units/2-3.5)*.29;
    raw.add(i%2 ? '#ffede6' : '#ffffff', x,.468, units===1 ? .055*Math.sin(i*3.8) : 0,
      units*.29-.021, .27, 1.24, units===1 ? .034*Math.cos(4*i) : 0);
  }
}

function paintSurface(geometry, layout) {
  const {position} = geometry.attributes;
  const verts = [], uv = [], index = [];
  const face = geometry.groups[2]; // +Y of the cut loin only
  const src = geometry.index.array;
  for (const s of layout) {
    const offset = verts.length / 3;
    const first = src[face.start];
    for (let i=first;i<first+(geometry.parameters.widthSegments+1)*(geometry.parameters.depthSegments+1);i++) {
      const dx = position.getX(i)*s.width, dz = position.getZ(i)*s.length;
      const x = s.x + dx*s.cos + dz*s.sin, z = s.z + dz*s.cos - dx*s.sin;
      verts.push(x,.498+position.getY(i)*.18,z);
      uv.push(.5+x/2.24,.5-z/2.24);
    }
    for (let i=face.start; i<face.start+face.count; i++) index.push(offset+src[i]-first);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Five supporting slices, with two crossing on top after tossing.
const pile = [
  [-.618, -.12, .003, -.22, .59, .87],
  [.025, -.553, .016, 1.45, .61, .94],
  [.59, -.135, .011, .39, .57, .98],
  [-.374, .427, .014, 1.08, .61, .86],
  [.385, .46, .021, -1.28, .62, .9],
  [.202, -.091, .132, -.57, .655, 1.06],
  [-.232, .012, .191, .98, .628, .98]
];

function sliceLayout(toss) {
  const slices = [];
  const spin = (3 - toss) * .71, c = Math.cos(spin), s = Math.sin(spin);
  for (let i = 0; i < 7; i++) {
    if (!toss) {
      // Keep the individual slices accessible to the starch brush.
      const a = i * turn / 6, r = i === 0 ? 0 : .675 + .041 * Math.sin(i * 4);
      const angle = -a + .38 * Math.sin(3.5 * i) + (i % 2) * Math.PI;
      slices.push({x:Math.cos(a) * r, z:Math.sin(a) * r, angle, y:0,
        width:i === 0 ? .657 : .53 + .032 * Math.cos(i), length:.784+.041*Math.sin(i*3.3)});
    } else {
      const [x, z, y, tilt, width, length] = pile[i];
      const angle = tilt + spin + .19 * Math.sin(i * 4 + toss) + ((i + toss) % 2) * Math.PI;
      slices.push({x:x*c + z*s, z:z*c - x*s, y, angle, width, length});
    }
    const slice = slices[i];
    if (toss) {
      slice.width *= .98 + .13 * Math.sin(3.74 * i);
      slice.length *= 1.02 + .12 * Math.cos(4.81 * i);
    }
    slice.cos = Math.cos(slice.angle);
    slice.sin = Math.sin(slice.angle);
  }
  return slices;
}

// Draw the exposed surface into a small CPU height field once per toss.
// The next layer rests on that field and the julienne follows the final
// crinkles. No GPU readback, raycasts or per-frame collision pass.
function relief() {
  const size = 128, field = new Float32Array(size * size);
  const toGrid = x => x * 52 + 64;
  function at(x,z) {
    return field[Math.round(toGrid(z))*size + Math.round(toGrid(x))] || 0;
  }
  function triangle(p,a,b,c) {
    const x = toGrid(p.getX(a)), z = toGrid(p.getZ(a));
    const u = toGrid(p.getX(b))-x, v = toGrid(p.getZ(b))-z;
    const w = toGrid(p.getX(c))-x, h = toGrid(p.getZ(c))-z;
    const det = u*h-w*v;
    if (det > -.00001) return;
    const maxX = Math.floor(x+Math.max(0,u,w)), maxZ = Math.floor(z+Math.max(0,v,h));
    const y = p.getY(a), dy = p.getY(b)-y, dz = p.getY(c)-y;
    for (let j=Math.ceil(z+Math.min(0,v,h)); j<=maxZ; j++) {
      for (let i=Math.ceil(x+Math.min(0,u,w)); i<=maxX; i++) {
        const s = ((i-x)*h-(j-z)*w)/det, t = ((j-z)*u-(i-x)*v)/det;
        const index = j*size+i;
        if (s>=0 && t>=0 && s+t<=1) field[index] = Math.max(field[index], y+dy*s+dz*t);
      }
    }
  }
  // Limit the support slope before laying the next piece across an edge.
  // Preserve the unsmoothed final surface for the finer garnish strands.
  function support() {
    for (let i=size;i<field.length;i++) {
      field[i] = Math.max(field[i], field[i-size]-.011, field[i-1]-.011);
    }
    for (let i=field.length-size-1;i>=0;i--) {
      field[i] = Math.max(field[i], field[i+size]-.011, field[i+1]-.011);
    }
  }
  function bed(x,z) {
    return .2*(at(x,z)+at(x-.038,z)+at(x+.038,z)+at(x,z-.038)+at(x,z+.038));
  }
  return {at, triangle, support, bed, clear:()=>field.fill(0)};
}

// Starch shells have an airy centre, a crimped rim and thinner curled ends.
// Build seven different silhouettes in one draw, reposing only on a toss.
function friedLoin(h) {
  const rings = 15, sides = 40, stride = (rings+1)*sides, count = stride*7;
  const geometry = new T.BufferGeometry();
  const p = new T.BufferAttribute(new Float32Array(count*3),3);
  const uv = new T.BufferAttribute(new Float32Array(count*2),2);
  const color = new T.BufferAttribute(new Float32Array(count*3),3);
  const raw = new Float32Array(count*3), gold = new Float32Array(count*3), glaze = new Float32Array(count*3);
  const home = new Float32Array(count*3), index = [], flecks = [];
  const tint = new T.Color(), toasted = new T.Color('#873207'), edge = new T.Color('#74340d');
  const amber = new T.Color('#ae4108'), caramel = new T.Color('#f88c18');
  const rnd = seeded(833);
  for (let k=0;k<7;k++) {
    const phase = k*4.07;
    for (let j=0; j<=rings; j++) {
      const r = j<=11 ? j/11 : [ .969,.89,.63,0 ][j-12];
      for (let i=0; i<sides; i++) {
        const a = turn*i/sides, n = k*stride+j*sides+i;
        const ripple = .5*Math.sin(9*a+phase) + .33*Math.sin(17*a+phase*2) + .21*Math.cos(a*5);
        const width = r * (1 + .086*ripple*r**3 + .104*Math.cos(3*a+phase));
        const x = width * Math.cos(a), z = width * Math.sin(a);
        const ridge = Math.sin(8*x+3*z+phase)*Math.cos(11*z-x+phase);
        const skin = (j===0 || j===rings ? .5 : rnd())-.5;
        const crust = .61*ridge+.87*skin*Math.min(1,r*2.5);
        const tip = Math.max(0,z*Math.sin(phase+1)+x*Math.cos(phase+1));
        const curl = .041*tip**3 + .017*r**3*(1+ripple) + .014*x*z;
        const y = j<=11 ? .139 - .059*r**3 + .046*crust :
          j===12 ? .043+.018*crust : j===13 ? .014 : .004;
        home[n*3] = .508*x + .046*z*z;
        home[n*3+1] = y+curl;
        home[n*3+2] = .503*z + .023*x;
        uv.setXY(n,.5+.39*x,.5+.389*z);
        const dark = T.MathUtils.clamp(.113+.54*r**4-.19*crust+.125*ripple*r,0,1);
        const side = j<11 ? 1 : j===11 ? .87 : j===12 ? .59 : .39;
        tint.set('#ffefc7').lerp(edge,.23*dark).multiplyScalar(side).toArray(raw,n*3);
        tint.set('#ffbf49').lerp(caramel,.39+.32*ridge).lerp(toasted,dark)
          .multiplyScalar(side*(.91+.16*skin)).toArray(gold,n*3);
        tint.set('#f78018').lerp(amber,.45+.24*Math.sin(phase)+.28*ridge)
          .lerp(toasted,dark*.91).multiplyScalar(side*(.86+.15*Math.cos(k)+.24*skin)).toArray(glaze,n*3);
        if (j>=4 && j<11 && skin>.32 && rnd()<.32) flecks.push(n);
        if (j<rings) {
          const b = n+(i+1)%sides-i;
          index.push(n,b,n+sides, b,b+sides,n+sides);
        }
      }
    }
  }
  geometry.setAttribute('color',color);
  geometry.setAttribute('uv',uv);
  geometry.setAttribute('position',p);
  geometry.setIndex(index);
  const material = new T.MeshStandardMaterial({vertexColors:true,map:toastMap(547,1.34),roughness:.6});
  const meat = h.mesh(geometry,material,0,0,0,h.bowl,false);
  const heights = relief();
  const cook = ovenHeat(meat, heat => {
    const array = color.array;
    for (let i=0;i<array.length;i++) array[i]=raw[i]+(gold[i]-raw[i])*heat;
    color.needsUpdate = true;
  });
  const flakes = h.instances(new T.SphereGeometry(1,6,3),h.mat('#ffffff',.44),flecks.length,meat);
  const axis = new T.Vector3(0,1,0), normal = new T.Vector3(), item = new T.Object3D();
  flakes.castShadow = false;
  let lastSlices, lastGlaze;
  function pose(slices) {
    heights.clear();
    for (let k=0;k<7;k++) {
      const s = slices[k];
      for (let i=k*stride; i<(k+1)*stride; i++) {
        const dx = home[i*3]*s.width, dz = home[i*3+2]*s.length;
        const x = s.x+dx*s.cos+dz*s.sin, z = s.z+dz*s.cos-dx*s.sin;
        const bank = k>4 ? .16*dx+.094*dz : .032*dz;
        const y = Math.max(0,s.y + (s.y ? bank : 0));
        // A small bevel cushions the overlap rather than clipping an edge.
        const bed = Math.max(y, heights.bed(x,z)*.97);
        p.setXYZ(i,x,bed+home[i*3+1],z);
      }
      const stop = (k+1)*rings*sides*6;
      for (let i=k*rings*sides*6; i<stop; i+=3) {
        heights.triangle(p,index[i],index[i+1],index[i+2]);
      }
      if (k<6) heights.support();
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
    const normals = geometry.attributes.normal;
    for (let k=0;k<7;k++) {
      for (let j=0;j<sides;j++) {
        const idx = k*stride+j;
        normals.setXYZ(idx,0,1,0);
        normals.setXYZ(idx+stride-sides,0,-1,0);
      }
    }
    geometry.computeBoundingSphere();
  }
  function finish(food, st, slices, glazed, base) {
    meat.position.y = base;
    cook(food,st);
    material.roughness = glazed ? .367 : food.cooked ? .66 : .49;
    flakes.visible = food.cooked;
    if (lastSlices === slices && lastGlaze === glazed) return;
    if (lastSlices !== slices) pose(slices);
    if (glazed || lastGlaze) {
      color.array.set(glazed ? glaze : food.cooked ? gold : raw);
      color.needsUpdate = true;
    }
    lastSlices = slices;
    lastGlaze = glazed;
    flakes.count = flecks.length;
    for (let j=0; j<flecks.length; j++) {
      const n = flecks[j];
      normal.fromBufferAttribute(geometry.attributes.normal,n);
      item.position.fromBufferAttribute(p,n);
      item.quaternion.setFromUnitVectors(axis, normal);
      item.rotateY(3.89*j);
      const r = .012 + .022*(j%7)/6;
      item.scale.set(glazed ? r*1.6 : r, glazed ? .005 : .014, glazed ? r*.43 : r*.88);
      item.updateMatrix();
      flakes.setMatrixAt(j,item.matrix);
      const highlight = glazed && j%3===0;
      flakes.setColorAt(j,tint.set(highlight ? '#ffe998' : j%3 ? glazed ? '#c9510f' : '#e7901c' : '#ffc054'));
    }
    flakes.instanceMatrix.needsUpdate = true;
    flakes.instanceColor.needsUpdate = true;
  }
  return {meat, finish, at:heights.at};
}

// Slender curls of scallion, ginger and carrot follow the glaze. Use only
// the player's drops, spreading successive cuts of the same bundle slightly.
function julienne(h, height) {
  const sides=5, steps=7, capacity=42, stride=sides*(steps+1);
  const geometry = new T.BufferGeometry(), indices=[];
  const position = new T.BufferAttribute(new Float32Array(capacity*stride*3),3);
  const color = new T.BufferAttribute(new Float32Array(capacity*stride*3),3);
  const normal = new T.BufferAttribute(new Float32Array(capacity*stride*3),3);
  for (let k=0;k<capacity;k++) {
    for (let j=0;j<steps;j++) for(let i=0;i<sides;i++) {
      const a=k*stride+j*sides+i, b=a+(i+1)%sides-i;
      indices.push(a,a+sides,b,b,a+sides,b+sides);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',position);
  geometry.setAttribute('color',color);
  geometry.setAttribute('normal',normal);
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0,.2,0),1.22);
  const strips = h.mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,
    side:T.DoubleSide}),0,.395,0,h.bowl,false);
  strips.castShadow=false;
  const hues = {'葱丝':['#297025','#a7c953'],'姜丝':['#f1bd49','#fff4a3'],'胡萝卜丝':['#e73705','#ff9026']};
  const tint = new T.Color(), tip = new T.Color();
  const hs = new Float32Array(steps+1), xs = hs.slice(), zs = hs.slice();
  let last, painted=0;
  return function update(drops) {
    strips.visible=!!drops && !!drops.length;
    if (!strips.visible) return;
    if (last!==drops || painted>drops.length) {
      painted=0;
      last=drops;
    }
    const end=Math.min(capacity,drops.length);
    if (end===painted) return;
    for (;painted<end;painted++) {
      const k=painted,d=drops[k],a=.43*Math.sin(k*2.4)+Math.floor(k/5)*1.18;
      const x=(d.x-180)*.0064+.058*Math.cos(k*2.4),z=(d.y-145)*.009+.064*Math.sin(k*2.4);
      const r=.158+.049*Math.cos(5*k), palette=hues[d.ingredient];
      for(let j=0;j<=steps;j++) {
        const t=2*j/steps-1, curve=.073*Math.sin(k+.7)*(1-t*t);
        xs[j]=x+t*r*Math.cos(a)-curve*Math.sin(a);
        zs[j]=z+t*r*Math.sin(a)+curve*Math.cos(a);
        hs[j]=height(xs[j],zs[j]);
      }
      // Bridge small cracks while keeping at least one point in contact.
      for (let j=1;j<=steps;j++) hs[j]=Math.max(hs[j],hs[j-1]-.035);
      for (let j=steps-1;j>=0;j--) hs[j]=Math.max(hs[j],hs[j+1]-.035);
      for(let j=0;j<=steps;j++) {
        const w=(j===0 || j===steps) ? .007 : .017;
        for(let i=0;i<sides;i++) {
          const v=turn*i/sides, dx=w*Math.cos(v), dy=.009*Math.sin(v);
          const idx=k*stride+j*sides+i;
          position.setXYZ(idx,xs[j]-dx*Math.sin(a), hs[j]+.009+dy+.004*(k%3), zs[j]+dx*Math.cos(a));
          normal.setXYZ(idx,-Math.cos(v)*Math.sin(a),Math.sin(v),Math.cos(v)*Math.cos(a));
          tint.set(palette[0]).lerp(tip.set(palette[1]),.29+.2*Math.sin(v)+.22*j/steps);
          color.setXYZ(idx,tint.r,tint.g,tint.b);
        }
      }
    }
    geometry.setDrawRange(0,painted*steps*sides*6);
    position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;
  };
}

function guobaorou(h) {
  const board = new T.Group(), wok = new T.Group();
  h.bowl.add(board,wok);
  butcherBlock(board).scale.set(.954,.33/.145,.929);
  const plate = platter(h,.395,'#256677');
  const iron = h.mat('#353334',.51,.32);
  const profile = [[0,0],[.52,0],[.95,.21],[1.24,.57],[1.2,.59],[1.07,.39],[.99,.35],[.66,.34],[0,.34]];
  h.mesh(lathe(profile),iron,0,0,0,wok,false);
  h.torus(1.218,.023,'#857774',0,.58,0,wok,false);
  const handles = h.instances(new T.TorusGeometry(.17,.042,5,24).rotateX(-Math.PI/2),iron,2,wok);
  for (const x of [-1.36,1.36]) h.setInstance(handles,handles.count++,x,.534,0,1.15,1,1);
  const oil = h.mesh(lathe([[0,.345],[1.0,.355],[1.095,.44],[1.048,.43],[.91,.428],[0,.434]]),
    h.mat('#9c4c0b',.37),0,0,0,wok,false);
  const syrup = sculpt(new T.CylinderGeometry(.778,.774,.011,56), (p,tint) => {
    const ripple=.124*Math.sin(11*p.x+7*p.z)+.077*Math.cos(17*p.z-12*p.x);
    tint.set(p.y<0 ? '#923b08' : '#d26a0b').multiplyScalar(1+2*ripple);
    p.x*=1+ripple;
    p.z*=.925+ripple;
  });
  const sauce = h.mesh(syrup,new T.MeshStandardMaterial({vertexColors:true,roughness:.38}),
    0,0,0,h.bowl,false);
  const layouts = [0,1,2,3].map(sliceLayout);
  const loin = loinGeometry(), raw = batch(h,loin,7,.64);
  const paint = batterBrush(h,true,paintSurface(loin,layouts[0]));
  const {meat,finish,at} = friedLoin(h);
  const garnish = julienne(h,at);
  const foam = batch(h,new T.SphereGeometry(1,6,3),134,.39,false);
  const pads = contact(h,h.bowl,7,.61);
  let lastSpread;
  return function update({food}, st) {
    const {actions,drops} = food;
    const spreading = st.kind==='spread', glazed = !!actions.pour;
    paint(spreading && food.traces);
    if (spreading && food===lastSpread) return;
    lastSpread = spreading ? food : null;
    board.visible = st.kind==='chop';
    wok.visible = st.kind==='heat'||st.kind==='toss'||st.kind==='pour';
    plate.visible = !board.visible && !wok.visible;
    oil.visible = st.kind==='heat';
    sauce.visible = glazed;
    const base = plate.visible ? .395 : oil.visible ? .377 : .347;
    sauce.position.y = base+.008;
    meat.visible = !board.visible && !spreading;
    const slices = layouts[actions.toss||0];
    if (board.visible) cutLoin(raw,Math.min(6,food.cuts.length));
    else if (spreading) {
      for (const p of slices) raw.add('#ffffff',p.x,.487,p.z,p.width,.18,p.length,p.angle);
    } else finish(food,st,slices,glazed,base);
    pads.count=0;
    if (plate.visible) {
      for (const p of slices) {
        h.setInstance(pads,pads.count++,p.x+.027,.399,p.z+.045,p.width*.71,1,p.length*.68,p.angle);
      }
      pads.instanceMatrix.needsUpdate=true;
    }
    garnish(glazed && plate.visible && drops);
    if (st.heating && !food.cooked) {
      for (let i=0;i<134;i++) {
        const r=.963+.094*Math.sin(i*3.8), a=i*2.4, size=.011+i%5*.008;
        foam.add(i%3 ? '#ffbd35' : '#fff2c0',r*Math.cos(a),.433,r*Math.sin(a),size,size*.68,size);
      }
    }
    raw.finish();
    foam.finish();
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
