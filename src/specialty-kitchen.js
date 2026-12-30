import * as T from 'three';
import {buildPair as northern} from './northern-kitchens.js';
import {buildPair as grill} from './grill-kitchens.js';
import {buildPair as soup} from './soup-kitchens.js';
import {buildPair as sweet} from './sweet-kitchens.js';
import {makeGarnish} from './garnish.js';
import {newCityDetails} from './new-cities.js';

export const specialtyKitchens = {
  tianjin: northern, harbin: northern, kashgar: grill, zibo: grill,
  liuzhou: soup, shantou: soup, dali: sweet, haikou: sweet
};

// Small cuts keep the same cross-section on the side plate as on the board.
// Use a rounded cube parametrisation with a pale seam for fat and tendon.
function butcherCuts(town,{mesh,source}){
  const beef=town==='shantou', belly=town==='zibo';
  const tint=new T.Color(),cream=new T.Color('#fbd3ac');
  const red=new T.Color(beef?'#7e1924':belly?'#b23326':'#cd6052');
  const rose=new T.Color(beef?'#c24035':'#ed8471');
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.4});
  const round=t=>Math.sign(t)*Math.abs(t)**.495;
  const cuts=belly?10:beef?4:5;
  for(let j=0;j<cuts;j++){
    const g=new T.SphereGeometry(1,14,9);
    const color=[],p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=round(p.getX(i)),y=round(p.getY(i)),z=round(p.getZ(i));
      const grain=Math.sin(4.7*x+5*z+j)*Math.cos(6.4*z-y+j);
      const ridge=Math.cos(z*2.6+j*1.179);
      const stripe=belly?Math.cos(5.6*z+.84*x+.31*grain):x*.89+.29*z+.21*ridge;
      const fat=T.MathUtils.smoothstep(stripe,belly?.02:.68,belly?.87:1.12);
      tint.lerpColors(red,rose,.38+.291*grain+.178*ridge).lerp(cream,(beef?.66:.86)*fat)
        .multiplyScalar(.82+.22*y).toArray(color,3*i);
      p.setXYZ(i,x*(.94+.11*z+.061*grain)+.09*ridge,
        y*(.96+.061*grain)+.09*ridge+.074*x*z,z+.071*grain+.136*x);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));
    g.computeVertexNormals();
    const a=2.4*j,r=.459*Math.sqrt(j/cuts);
    if(belly){
      const piece=mesh(g,finish,r*Math.cos(a),.331-r*.124+.04*Math.sin(a),r*Math.sin(a),source);
      piece.scale.set(.142,.107,.159);
      piece.rotation.set(.18,a,.133*Math.cos(j));
    }else{
      const offset=j-(cuts-1)/2;
      const slice=mesh(g,finish,.162*offset,.249+.031*j,-.036*offset,source);
      slice.scale.set(beef?.205:.158,beef?.096:.061,.398+.046*Math.cos(a));
      slice.rotation.set(.067,-.372+.16*Math.sin(j),-.318);
    }
  }
}

function buildCounter(city, h) {
  const {scene,torus,dish,cream,source}=h;
  const flame = torus(1.03, .06, '#fd921c', -3, .4, -.7, scene, false);
  flame.visible = false;
  scene.add(source);
  source.position.set(-3, 0, 1.5);
  dish(source, .77, .34, cream);
  if(/harbin|zibo|shantou/.test(city.id))butcherCuts(city.id,h);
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
  const {scene, torus} = helpers;
  const bowl = new T.Group();
  bowl.position.set(0, 0, .65);
  scene.add(bowl);
  const h = {...helpers, bowl, source:new T.Group(), accent: newCityDetails[city.id].accent,
    cream: '#f9e9cb', wood: '#ac835a', dark: '#403931'};
  const flame = buildCounter(city, h);
  const drawDish = specialtyKitchens[city.id](city, h);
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
  const guide = torus(.81, .022, '#ffdc94', 0, .1, .65, scene, false);
  let elapsed=0;
  const atmosphere={
    update(dt,{boiling}) {
      elapsed+=dt;
      flame.scale.setScalar(boiling?1+.034*Math.sin(elapsed*.012):1);
    },
    inspect:()=>({time:elapsed,steamParticles:0,lanternAngle:0,flames:/haikou|tianjin/.test(city.id)?0:1})
  };
  const garnish = makeGarnish(city, h, bowl);
  function update(s, st) {
    if (st.kind === 'heat') bowl.position.set(-3, .4, -.7);
    else if (st.kind !== 'serve') bowl.position.set(0, 0, .65);
    drawDish(s, st);
    mallets.forEach((hammer, index) => {
      hammer.visible = st.kind === 'pound';
      const raised = index === st.count % 2 && st.count < 8;
      hammer.position.y = raised ? .92 : .53 - st.count * .018;
      hammer.rotation.x = raised ? .38 : .14;
    });
    garnish(s.food, st);
  }
  return {bowl, flame, guide, tool, update, atmosphere};
}
