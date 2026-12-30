import * as T from 'three';
import {Skin,TAU,unit,seed,radius,paint,grain,plate,butcherBlock,contact,utensils,seasonings} from './pan-craft.js';

// The rim is supplied by the shared dish. Fit the bail ends to its outer
// wall, leaving both the food and the inner glaze uninterrupted.
function pot(h,parent,r,height,color) {
  const body=h.dish(parent,r,height,color,false);
  const potter = color==='#844026';
  const dark=potter?0x5a2416:0x262822, light=potter?0xb46538:0x737064;
  const handles = new Skin();
  if(potter){
    body.material.metalness=.03;
    body.material.roughness=.29;
    handles.lathe(48,[[.986*r,.869*height,0x71341e],[1.003*r,.926*height,0x994a2a],
      [1.006*r,.975*height,0x4d231b],[1.001*r,1.003*height,0x4b261c],
      [.985*r,1.01*height,0xbc7643],[.955*r,1.002*height,0x66301d]]);
  }
  for (const side of [1,-1]) {
    handles.rings(8,19,(a,j)=>{
      const b=(j/18-.5)*3.74, w=(j<3||j>15?.067:.048)*(potter?1.38:1);
      const x=.978+.168*Math.cos(b)+w*Math.cos(a)*Math.cos(b);
      const z=.171*Math.sin(b)+w*Math.cos(a)*Math.sin(b);
      return [side*x*r,height*.814+w*Math.sin(a)+.055*Math.cos(b),side*z*r,
        j===3||j===15 ? 0xc78442 : Math.sin(a)>.55 ? light : dark];
    });
  }
  const obj=handles.mesh(parent,potter?.26:.36);
  obj.material.metalness=potter?0:.28;
}

// Oil separates into thin films around the hotter edge. This surface follows
// the inner radius of the shared bowl at the specified liquid level.
function liquor(parent,r,y,kind) {
  const random=seed(6487);
  const clear=kind==='water', amber=kind==='oil', thick=kind==='soy', ladled=kind==='jus';
  const colors=clear ? ['#c49154','#f0ce8e','#deb171'] :
    amber ? ['#603514','#b96c13','#f7ad27'] :
    thick ? ['#230a04','#4e1b09','#943410'] :
    ladled ? ['#521905','#933a10','#db781d'] : ['#45170a','#762409','#c24b11'];
  const map=paint(256,(ctx,n)=>{
    ctx.fillStyle=colors[1];ctx.fillRect(0,0,n,n);
    for(let j=0;j<110;j++){
      const x=random()*n,z=random()*n,w=random()*45;
      const pool=ctx.createRadialGradient(x,z,0,x,z,w+.1);
      pool.addColorStop(0,colors[j%3]);pool.addColorStop(1,colors[1]);
      ctx.globalAlpha=.62;
      ctx.fillStyle=pool;ctx.beginPath();ctx.arc(x,z,w,0,TAU);ctx.fill();
    }
    for(let j=0;j<575;j++){
      const a=random()*TAU,d=Math.sqrt(random())*124,w=.39+random()**4*(amber?3.2:2.65);
      const x=128+d*Math.cos(a),y=128+d*Math.sin(a);
      ctx.globalAlpha=.62;
      ctx.beginPath();ctx.arc(x,y,w,0,TAU);
      ctx.fillStyle=colors[j%2?2:0];ctx.fill();
      ctx.globalAlpha=.43;
      ctx.beginPath();ctx.arc(x,y,w,3.4,5.33);
      ctx.lineWidth=.7;ctx.strokeStyle='#ffe495';ctx.stroke();
    }
  });
  const radial=[1,.965,.947,.90,.85,.74,.57,.39,.22,0];
  const broth=new Skin().rings(44,radial.length,(a,j)=>{
    const d=radial[j]*(ladled?1+.043*Math.cos(7*a)+.052*Math.sin(5*a)+.032*Math.cos(15*a):1);
    const x=d*Math.cos(a),z=d*Math.sin(a);
    const ripple=(.003*Math.cos(a*9+j*3)+.002*Math.sin(a*19+j))*d;
    return [x*r, ladled ? (j===0?-.016:ripple*.61) : j===0?.014:ripple,z*r,0xffffff,
      [ .39,.64,1.22,1,.84,1.16,.96,.81,.75,.7 ][j],.5+x*.5,.5+z*.5];
  }).mesh(parent,thick?.22:.27,map);
  broth.position.y=y;
  broth.castShadow=false;
  return broth;
}

function heatBubbles(h,parent,r,y) {
  const foam=h.instances(new T.SphereGeometry(1,6,4),h.mat(y>.39?'#ad4b10':'#e7ac54',.21),76,parent);
  const random=seed(11401);
  for(let i=0;i<76;i++){
    const a=i*2.4+random()*.16, d=r*(i%3?.8+.16*random():.73*Math.sqrt(random()));
    const w=.009+random()**2*.026;
    h.setInstance(foam,i,d*Math.cos(a),y,d*Math.sin(a),w,.78*w,w);
  }
  foam.instanceMatrix.needsUpdate=true;
  foam.castShadow=false;
  return foam;
}

const tofuPlaces=[[115,112],[180,94],[245,112],[245,175],[180,194],[115,175]].map(([x,y])=>
  [(x-180)*1.03/100,(y-145)*1.03/65]);

// Each puff is a single craggy crust around a real recess. Pull away the
// middle plug on piercing, revealing creamy curd beneath the fried shell.
function beanCurd(id, small=false) {
  const shell=new Skin(), plug=new Skin(), sauce=new Skin();
  const detail=small?14:28;
  const outline=[[.01,0,0x352213],[.84,.006,0x35251b],[.96,.034,0x54432a],
    [1,.076,0x382d22],[.98,.143,0x4a3f2a],[1,.228,0x51432d],[1,.307,0x35291d],
    [.982,.351,0x59472b],[.931,.391,0x7e6639],[.836,.413,0x3b3225],
    [.704,.426,0x4a3b26],[.612,.419,0x53422a],[.529,.432,0x403421],
    [.439,.431,0x775839],[.334,.398,0xffca75],[.296,.335,0xe8c180],
    [.29,.298,0xb48945],[0,.294,0x594021]];
  function trace(a,j){
    const [r,b,c]=outline[j];
    const crack=Math.cos(13*a+id*7)+Math.sin(7*a-id*5);
    const rumple=Math.sin(11*a+j*4+id*21)+Math.cos(7*a-2*j+id);
    const warp=.02*Math.cos(a*3+id*2)+.017*rumple;
    const tear=.126*Math.sin(4*a+id)+.087*Math.cos(7*a-id*2)+.09*Math.sin(3*a+id);
    const edge=j>=13 ? 1+tear : radius(a,5.7)+warp;
    const x=.291*r*edge*Math.cos(a), z=.262*r*edge*Math.sin(a);
    const y=b+unit(b*8)*unit(4*r)*(.008*rumple+.005*crack+.007*Math.sin(4*a+id));
    return [x,y,z,c,1.13+.25*crack+.29*rumple,
      j<8?.5+.86*(x-z):.5+x*1.43, j<8?.1+1.98*y:.49-z*1.48];
  }
  shell.rings(detail,small?14:outline.length,trace);
  (small?shell:plug).rings(detail,4,(a,j)=>{
    const p=trace(a,13);
    return [p[0]*(1-j/3),j===3?.43:p[1]-.003*j,p[2]*(1-j/3),
      j?0x4a3927:p[3],p[4],.5+p[0]*(1-j/3)*1.43,.49-p[2]*(1-j/3)*1.48];
  });
  if(!small) {
    // Raised air blisters are fused to the lip rather than sprinkled about it.
    for(let k=0;k<24;k++){
      const a=2.4*k+id, j=8+k%5,[x,y,z]=trace(a,j), w=.012+.009*(1+Math.cos(k*7));
      shell.rings(5,3,(b,i)=>[x+w*(i===1)*Math.cos(b),y-.006+w*(i-1)*.75,
        z+w*(i===1)*Math.sin(b), k%3 ? 0x715431 : 0x937543,1+.29*Math.cos(k)]);
    }
    sauce.rings(detail,5,(a,j)=>{
      const p=trace(a,13), k=[.67,.78,.82,.57,0][j];
      return [p[0]*k,[-.045,-.006,0,.006,.011][j],p[2]*k,
        [0x3a1005,0x792404,0xad4b0e,0x802304,0x5d1907][j]];
    });
  }
  return {shell,plug,sauce};
}

function changsha(h,bowl,source) {
  const pan=new T.Group(), serving=new T.Group();
  bowl.add(pan,serving);
  pot(h,pan,1.2,.48,'#343534');
  const oil=liquor(pan,1.075,.37,'oil');
  const foam=heatBubbles(h,pan,1.02,.373);
  plate(serving,true);
  const pool=liquor(serving,.928,.113,'jus');
  const shade=contact(serving,h,6);
  const map=grain(true);
  const supply=h.instances(beanCurd(2,true).shell.geometry(),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.78,map}),6,source);
  const pieces=[], surfaces=[];
  for(let i=0;i<6;i++){
    const [x,z]=tofuPlaces[i];
    const angle=[.11,-.08,-.16,.061,.14,-.12][i];
    const chunk=new T.Group();
    bowl.add(chunk);
    const {shell,plug,sauce}=beanCurd(i);
    const crust=shell.mesh(chunk,.59,map), middle=plug.mesh(chunk,.59,map);
    const soup=sauce.mesh(chunk,.23);
    pieces.push({chunk,crust,middle,soup});
    chunk.position.set(x,.105,z);
    chunk.rotation.y=angle;
    surfaces.push(crust,soup);
    h.setInstance(shade,i,x,.117,z+.008,.434,1,.393,angle);
    h.setInstance(supply,i,(i%2-.5)*.327,.12,(Math.floor(i/2)-1)*.298,.51,.58,.51,angle*.4);
  }
  supply.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true;
  shade.count=6;
  const scatter=(name,i,d,part)=>{
    const [x,z]=tofuPlaces[(i*5+(name==='香菜'?2:0))%6];
    const a=(name==='香菜'?-1.1:name==='辣椒'?1.86:.48)+Math.sin(i*2.36+part)*1.12;
    const r=(name==='香菜'?.153:.132)+.024*Math.sin(i*3.7);
    return [x+Math.cos(a)*r,z+Math.sin(a)*r];
  };
  const sprinkle=seasonings(h,bowl,['辣椒','香菜','蒜蓉'],surfaces,scatter);
  const raw=new T.Color('#c2bfce'),fried=new T.Color('#f3f4e6');
  function warm(t){
    const f=unit(1.45*t);
    for(const piece of pieces){
      piece.crust.material.color.copy(raw).lerp(fried,f);
      piece.middle.material.color.copy(piece.crust.material.color);
      piece.crust.material.roughness=.76-.33*f;
      piece.middle.material.roughness=piece.crust.material.roughness;
    }
    foam.count=Math.floor(f*76);
    oil.material.color.setRGB(.77+.23*f,.8+.2*f,.72);
  }
  const soaked=new Float32Array(6);
  let prior=0;
  function update(food,st) {
    const cooked=food.cooked, count=food.fillings.length*2;
    serving.visible=cooked;
    pan.visible=!cooked;
    supply.count=6-count;
    if(food.traces.length<prior){soaked.fill(0);prior=0;}
    for(;prior<food.traces.length;prior++){
      const p=food.traces[prior];
      for(let j=0;j<6;j++){
        const x=tofuPlaces[j][0],z=tofuPlaces[j][1];
        const dist=Math.hypot(x-(p.x-180)*.0103,z-(p.y-145)*1.03/65);
        soaked[j]=Math.max(soaked[j],unit((.56-dist)*2.5));
      }
    }
    const coverage=unit(prior/125);
    pool.visible=prior>0;
    pool.scale.setScalar(.19+.81*coverage);
    warm(cooked?1:st.heatPoint);
    for(let i=0;i<6;i++){
      const {chunk,crust,middle,soup}=pieces[i];
      chunk.visible=i<count;
      chunk.position.y=cooked?.104:.278;
      chunk.scale.setScalar(cooked?1:.87);
      if(!cooked){
        chunk.position.x=tofuPlaces[i][0]*.87;
        chunk.position.z=tofuPlaces[i][1]*.87;
      } else {
        chunk.position.x=tofuPlaces[i][0];chunk.position.z=tofuPlaces[i][1];
      }
      const pierced=food.folds.includes(i), wet=Math.max(soaked[i],coverage*.87);
      middle.visible=!pierced;
      soup.visible=pierced&&wet>0;
      soup.position.y=.324+wet*.081;
      if(wet) {
        crust.material.roughness=.43-.086*wet;
        crust.material.color.setRGB(.98+.09*wet,.93,.86-.15*wet);
      }
    }
    sprinkle(food.drops);
  }
  return {update,warm};
}

// A Dongpo cut, traced vertically from lean meat to connective tissue,
// softened fat, amber rind and the darker crown left by the reduction.
// The three colours are the fresh, brushed and braised states.
const bellyBands=[
  [0,0,0x962f22,0x54220e,0x491606],
  [.80,0,0xa23f32,0x65200b,0x411304],
  [.94,.04,0xad443a,0x70260e,0x551705],
  [.982,.13,0xd67b70,0x8e3116,0x883719],
  [1,.206,0xd26455,0x9c4622,0xa3461e],
  [.984,.251,0xf3bdab,0xe19b62,0xd17a3b],
  [.976,.27,0xffead6,0xeab581,0xecaa62],
  [.996,.34,0xf2cbb9,0xd18a54,0xd67d35],
  [.974,.373,0xca6b59,0x9f3a1b,0x893114],
  [.989,.437,0xb24739,0x85300f,0x68200d],
  [1.002,.495,0xd26a56,0xb84f1e,0x943515],
  [.984,.551,0xe38b75,0xc57541,0xc66024],
  [.991,.592,0xffdbbe,0xe39550,0xe8954c],
  [1.017,.66,0xffeee0,0xf3bc73,0xffc574],
  [1.012,.72,0xffead3,0xe5ae68,0xef9944],
  [.993,.78,0xffceae,0xe6863b,0xc45113],
  [.974,.808,0xedaa82,0xae4519,0x832307],
  [.997,.84,0xefb18a,0xb44d1f,0x8b270b],
  [.996,.875,0xffc9a2,0xca5e26,0xcc4e0d],
  [.968,.913,0xffd1ac,0xdf7330,0xd65f12],
  [.913,.95,0xffc5a0,0xc45514,0xa5390a],
  [.81,.966,0xf6b995,0xaa380e,0x7e2107],
  [.708,.982,0xf8c09a,0xbc4815,0xa33107],
  [.566,.991,0xf3b38e,0xad400d,0x89300b],
  [.41,.992,0xffc19c,0xa13610,0x7e2409],
  [.23,1,0xf4b799,0xb14110,0x9a320d],
  [0,1,0xfbb89a,0xb24514,0x992c08]
];

function porkBelly(i,map,small=false) {
  const n=small?12:32, surface=new Skin();
  const raw=[],marinade=[],tint=new T.Color(), lean=new T.Color(0xb84439);
  surface.rings(n,bellyBands.length,(a,j)=>{
    const [r,h,fresh,brown,red]=bellyBands[j];
    const corrugation=.017*Math.sin(5*a+i-h*2)+.011*Math.sin(11*a-i+h*4);
    const waviness=Math.sin(3*a+i*6.6+h*6)+.7*Math.sin(5*a-i*2+h*3);
    const edge=r*(radius(a,5.2+.7*Math.sin(h*3+i))+corrugation+.021*waviness);
    const x=.5*edge*Math.cos(a)+h*.022*Math.sin(i*3),z=.5*edge*Math.sin(a)+.015*Math.cos(i*3)*h;
    const melt=r*(.97-Math.abs(.5-h)*1.46)*.047;
    const y=h+melt*waviness+h*r*.009*Math.cos(8*a+i)+.032*x*Math.sin(i*3);
    const stripe=Math.sin(10*a+3*h+i)*Math.sin(19*a+i);
    const fat=j>=12&&j<=15;
    const blush=.86+.17*stripe+.17*Math.sin(3*a+i+h*3)+.12*Math.cos(i+4*a-h*11);
    const lacquer=.93+r*(.19*Math.sin(4*a+i+4*r)+.168*Math.cos(11*a+i)+.19*Math.cos(2*a+5*r));
    const light=j>=17 ? lacquer : blush*(fat?1.07:1);
    tint.set(fresh);
    if(j>=17){
      // Pink seams of lean under the translucent membrane before braising.
      const seam=z+.073*Math.cos(5*x+i)+.051*Math.sin(7*x+2*i);
      const pink=unit(1.52-5.7*Math.abs(seam+.113*Math.sin(i*4)));
      tint.lerp(lean,pink*unit((h-.82)*7)*(.74+.16*stripe));
    }
    tint.multiplyScalar(light);
    raw.push(tint.r,tint.g,tint.b);
    tint.set(brown).multiplyScalar(light);
    marinade.push(tint.r,tint.g,tint.b);
    const run=unit((.67+.15*Math.cos(4*a+i)+.1*Math.sin(11*a-i)-h)*24);
    const caramel=j>=12&&j<=17 ? .57+.43*run:1;
    return [x,y,z,red,light*caramel,j<17?.5+.405*(x-z):.5+x*.76+h*.067,
      j<17?.09+h*.93:.48-z*.72+.12*(h-1)];
  });
  const geometry=surface.geometry();
  if(small){
    geometry.setAttribute('color',new T.Float32BufferAttribute(marinade,3));
    return geometry;
  }
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map,roughness:.35,vertexColors:true}));
  mesh.castShadow=mesh.receiveShadow=true;
  const colors=geometry.attributes.color;
  const cooked=colors.array.slice(), local=geometry.attributes.position, heights=local.array.slice();
  const brush=new Float32Array(colors.count);
  let lastTrace=0,previous=-1,inPot=false;
  function place(x,z,a,w,d,h,board) {
    mesh.position.set(x,board?.145:.173,z);
    mesh.rotation.y=a;
    mesh.scale.set(w,h,d);
    // The bowl curves upwards at the perimeter. Tuck the foot of each
    // piece against that profile without cutting off its upper fat layer.
    if(inPot===!board)return;
    inPot=!board;
    const c=Math.cos(a),s=Math.sin(a);
    for(let k=0;k<local.count;k++){
      const dx=local.getX(k)*w,dz=local.getZ(k)*d;
      const dist=Math.hypot(x+c*dx+s*dz,z-s*dx+c*dz)/1.2;
      const bottom=(.25+Math.max(0,dist-.43)*.44+Math.max(0,dist-.68)*1.31)*.55;
      const y=heights[k*3+1];
      local.setY(k,board?y:y+Math.max(0,bottom-.169)*unit(1-y*1.6)/h);
    }
    local.needsUpdate=true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  function brushOn(traces) {
    if(lastTrace>traces.length){lastTrace=0;brush.fill(0);}
    if(previous===-2 && lastTrace===traces.length)return;
    previous=-2;
    const c=Math.cos(mesh.rotation.y),s=Math.sin(mesh.rotation.y);
    for(let k=0;k<colors.count;k++){
      const dx=local.getX(k)*mesh.scale.x,dz=local.getZ(k)*mesh.scale.z;
      const x=mesh.position.x+c*dx+s*dz,z=mesh.position.z-s*dx+c*dz;
      for(let j=lastTrace;j<traces.length && brush[k]<1;j++) {
        const t=traces[j],u=x-(t.x-180)*.0103,v=z-(t.y-145)*1.03/65;
        brush[k]=Math.max(brush[k],unit((.064-u*u-v*v)*23));
      }
      const stain=brush[k]*unit(.24+local.getY(k)*1.2);
      for(let p=3*k;p<3*k+3;p++)colors.array[p]=raw[p]+stain*(marinade[p]-raw[p]);
    }
    lastTrace=traces.length;
    colors.needsUpdate=true;
    mesh.material.roughness=.54-.26*unit(lastTrace/80);
  }
  function caramelize(t) {
    const progress=Math.round(unit(t*1.45)*24)/24;
    if(previous===progress)return;
    previous=progress;
    for(let k=0;k<cooked.length;k++)colors.array[k]=marinade[k]+(cooked[k]-marinade[k])*progress;
    colors.needsUpdate=true;
    mesh.material.roughness=.335-.076*progress;
  }
  return {mesh,place,brushOn,caramelize};
}

function hangzhou(h,bowl,source) {
  const board=new T.Group(), vessel=new T.Group();
  bowl.add(board,vessel);
  butcherBlock(board);
  const shade=contact(board,h,6);
  shade.count=6;
  pot(h,vessel,1.2,.55,'#844026');
  const glaze=liquor(vessel,1.068,.396,'soy');
  const bubbles=heatBubbles(h,vessel,.98,.397);
  const map=grain();
  const supply=h.instances(porkBelly(2,map,true),
    new T.MeshStandardMaterial({map,vertexColors:true,roughness:.34}),6,source);
  const chunks=[], targets=[glaze];
  for(let i=0;i<6;i++) {
    const piece=porkBelly(i,map);
    chunks.push(piece);
    bowl.add(piece.mesh);targets.push(piece.mesh);
    h.setInstance(supply,i,(i%2-.5)*.31,.12,(Math.floor(i/2)-1)*.31,.296,.25,.278,.06*Math.sin(4*i));
  }
  supply.instanceMatrix.needsUpdate=true;
  const order=[1,4,0,3,2,5];
  const ends=[[-.569,-.259,.122],[.016,-.368,-.065],[.582,-.274,-.129],
    [-.55,.343,-.126],[.038,.25,.076],[.612,.315,.117]];
  const sprinkle=seasonings(h,bowl,['葱花','姜丝','酱汁'],targets,(name,i,d,part)=>{
    const p=ends[order[(i+(name==='姜丝'?2:0))%6]],a=i*2.388+part*.57;
    const f=name==='姜丝'?.91:1;
    return [p[0]+.108*Math.cos(a)*f,p[1]+.105*Math.sin(a)*f];
  });
  let simmer=false;
  function warm(t){
    const level=unit(t*1.48);
    for(const block of chunks)block.caramelize(t);
    glaze.material.color.setRGB(.95-.17*level,1.08-.14*level,1);
    bubbles.count=simmer ? Math.round(68*level) : 0;
  }
  function update(food,st) {
    const prep=st.kind==='chop'||st.kind==='spread';
    const filled=food.fillings.length*2;
    board.visible=prep;
    vessel.visible=!prep;
    glaze.visible=filled>0;
    supply.count=prep?0:6-filled;
    const cuts=food.cuts.length;
    for(let i=0;i<6;i++) {
      const piece=chunks[i];
      if(prep){
        const row=Math.floor(i/3), col=i%3;
        const sliced=Math.max(0,Math.min(3,cuts-row*3));
        const span=col===sliced?3-col:1;
        piece.mesh.visible=col<=sliced;
        const separated=unit(cuts-i),gap=sliced/3;
        const x=(col-1)*(.588+.076*gap)+.021*separated*Math.cos(i*2.7)+(span-1)*.294;
        const z=(row-.5)*(.59+.11*gap)+.041*separated*Math.sin(i*4);
        const angle=.11*Math.sin(3.9*i+.42)*separated;
        piece.place(x,z,angle,.572*span,.558,.405+.013*Math.cos(i*2),true);
        piece.brushOn(food.traces);
        h.setInstance(shade,i,x,.148,z+.022,piece.mesh.visible?.439*span:0,1,.394,angle);
      } else {
        piece.mesh.visible=order.indexOf(i)<filled;
        const [x,z,a]=ends[i];
        piece.place(x,z,a,.53,.546,.601+.034*Math.sin(i*2.68),false);
      }
    }
    shade.instanceMatrix.needsUpdate=prep;
    simmer=st.kind==='heat'&&!food.cooked;
    if(!prep)warm(food.cooked?1:st.heatPoint);
    sprinkle(food.drops);
  }
  return {update,warm};
}

// Three different cuts for the Tujia iron pot. The cross-sections bend
// along the length of each piece. Fat and rind follow the bend of the slice.
function ribbon(skin,kind,i,x,y,z,angle,w,d,height,braised,small=false,floor=0) {
  const c=Math.cos(angle),s=Math.sin(angle),phase=2.41*i;
  const sides=small?9:16, steps=small?8:kind===1?19:13;
  const palette = braised ? [
    [0x92320c,0x792407,0xe07c33,0xde933f,0x9b3113,0x702f10,0x551b08,0xad5420],
    [0xb45f26,0xe79542,0xc2691e,0x9e4311,0x97320d,0xb1430b,0xc77528,0xe49546],
    [0x852607,0x762206,0x531806,0xb64913,0x80230c,0x4b1708,0x7d2607,0x92310a]
  ] : [
    [0xba7151,0x91422a,0xeeae80,0xffe1ab,0xc68259,0x944627,0xb46949,0xf6c395],
    [0xe3b985,0xfce1ba,0xd5aa73,0xbd8759,0xcf9b61,0xb57f50,0xeab284,0xf6d4a6],
    [0xa44c2c,0x904831,0x74341f,0xc07b58,0x8f452e,0x79321c,0xa55833,0xaa6245]
  ];
  skin.rings(sides,steps,(a,j,k)=>{
    const t=j/(steps-1)*2-1, end=Math.abs(t);
    const rib=Math.sin(4.2*Math.PI*t+.55*Math.cos(5*a+phase)+1.44*Math.cos(2*a));
    const crimp=kind===1?.11*rib:.14*Math.sin(6*t+phase)+.048*Math.cos(3*a+t);
    const section=radius(a,3.4)*(end===1?0:1-end**4*.5)*(1+crimp);
    const u=-section*Math.sin(a), v=section*Math.cos(a);
    const b=w*(t+.047*u*Math.sin(4*t+phase)+.08*u);
    const l=d*(u+(.51+.24*Math.cos(phase))*(t*t-.35)+.08*Math.sin(t*4+phase));
    const curl=kind===1?.42*Math.cos(4*t+phase)+.17*end :
      kind===0?.65*t*t+.34*Math.sin(t*4+phase) : .39*Math.sin(5*t+phase)+.31*u*u;
    const ridge=kind===1?.23*rib : .118*Math.cos(7*t+phase);
    const h=height*(v+curl+ridge+.45*u*Math.sin(phase)+.28*t);
    const light=.82+.21*Math.cos(a)+.12*Math.sin(4*a+1.5*t+phase)+(kind===1?.32*rib:.15*Math.cos(8*t));
    const band=Math.floor(k*16/sides);
    const fat=kind===0&&(band===14||band===2||band===1&&Math.sin(t*3+phase)>.51);
    const color=fat ? (braised?0xf7a74f:0xffdfb2) : palette[kind][Math.floor(band/2)];
    const surface=Math.max(floor,y+h);
    return [x+c*b-s*l,surface,z+s*b+c*l,color,light,.49+.46*t,.49+.32*u];
  });
}

function threeCuts(h,bowl,source,stove) {
  const map=grain();
  const board=new T.Group(),vessel=new T.Group(), stockpot=new T.Group();
  bowl.add(board,vessel);stove.add(stockpot);
  butcherBlock(board);
  pot(h,vessel,1.2,.55,'#343c36');
  const stock=liquor(vessel,1.073,.401,'stock');
  pot(h,stove,.94,.52,'#4d4941');
  liquor(stove,.843,.38,'water');
  const foam=heatBubbles(h,stove,.79,.385);
  const blanch=new Skin(),raw=new Skin(),cut=new Skin(),platter=new Skin();
  const shadows=contact(board,h,6);
  shadows.count=6;
  const servings=[new Skin(),new Skin(),new Skin()], cuts=[0];
  for(let i=0;i<6;i++){
    const a=i*TAU/6+.13;
    ribbon(blanch,i%3,i,.498*Math.cos(a),.396,.498*Math.sin(a),a+1.47,.229,.13,.073,false,true);
    const x=(i%2-.5)*.96+.061*Math.sin(i*3.5),z=(Math.floor(i/2)-1)*.468;
    const rotation=.15*Math.sin(i*4)-.1;
    ribbon(raw,Math.floor(i/2),i,x,.218,z,rotation,.45,.178,.087,false,false,.145);
    cuts.push(raw.faces.length);
    h.setInstance(shadows,i,x,.149,z+.015,.585,1,.294,-rotation);
    for(let j=0;j<3;j++){
      const id=i*3+j;
      ribbon(cut,Math.floor(i/2),id,x+(j-1)*.291,.193,z+Math.sin(id*2.4)*.035,
        1.23+.17*Math.cos(id*4),.217,.112,.063,false,true,.145);
      const b=id*2.399,r=.535*Math.sqrt(id/18);
      ribbon(platter,id%3,id,Math.cos(b)*r,.174+.114*(1-r/.535),Math.sin(b)*r,b+1.51,
        .168,.092,.054,false,true,.118);
    }
  }
  shadows.instanceMatrix.needsUpdate=true;
  ribbon(blanch,1,9,0,.412,0,.71,.264,.193,.083,false);
  const poached=blanch.mesh(stockpot,.37,map);
  const supply=platter.mesh(source,.44,map);
  const chunks=raw.mesh(board,.48,map), strips=cut.mesh(board,.42,map);
  const outer=[0,1,2,0,2,1,0,1,2,0];
  // A partially immersed foundation, a loose ring of folds, then a few
  // higher slices in the middle. No green vegetables until seasoning.
  for(let i=0;i<10;i++){
    const a=TAU*i/10+.4,r=.783+.028*Math.sin(5.4*i);
    ribbon(servings[0],outer[i],i,Math.cos(a)*r,.449+.015*Math.sin(i*2.4),Math.sin(a)*r,
      a+1.54+.32*Math.sin(i*1.4),.237+.031*Math.sin(i*2),.143,.066,true);
  }
  for(let i=0;i<7;i++){
    const a=TAU*i/7+.1,r=.45+.045*Math.cos(i*2.6);
    ribbon(servings[1],(i+1)%3,i+11,Math.cos(a)*r,.481+.035*Math.sin(i*2.9),Math.sin(a)*r,
      a+1.01+.38*Math.sin(i*1.7),.256,.151,.091,true);
  }
  for(let i=0;i<4;i++){
    const a=1.57*i+.17;
    ribbon(servings[2],[2,0,1,0][i],i+22,.228*Math.cos(a),.561+.032*Math.sin(i*2),
      .186*Math.sin(a),a+1.62,.24,.146,.104,true);
  }
  ribbon(servings[2],0,29,.009,.517,.029,.61,.36,.135,.104,true);
  const layers=servings.map(shape=>shape.mesh(vessel,.30,map));
  const sprinkle=seasonings(h,bowl,['青椒','蒜苗','辣椒'],[stock,...layers],(name,i,d,part)=>{
    const a=2.4*i+(name==='青椒'?.62:0)+part*.24;
    const r=.282+.562*Math.abs(Math.sin(i*1.72+(name==='蒜苗'?2.1:.84)));
    return [Math.cos(a)*r,Math.sin(a)*r];
  });
  const rose=new T.Color('#f49780'), beige=new T.Color('#fffce4');
  function warm(t) {
    poached.material.color.copy(rose).lerp(beige,unit(t*1.5));
    foam.count=Math.round(76*unit(t*1.54));
  }
  function update(food,st){
    const cutCount=food.cuts.length, count=food.fillings.length;
    board.visible=st.kind==='chop';vessel.visible=!board.visible;
    stockpot.visible=st.kind==='heat';
    warm(stockpot.visible?st.heatPoint:0);
    if(board.visible) {
      const offset=cuts[cutCount];
      chunks.geometry.setDrawRange(offset,chunks.geometry.index.count-offset);
      strips.geometry.setDrawRange(0,strips.geometry.index.count*cutCount/6);
    }
    supply.visible=!stockpot.visible&&!board.visible&&count<3;
    supply.geometry.setDrawRange(0,supply.geometry.index.count*(3-count)/3);
    stock.visible=count>0;
    for(let i=0;i<3;i++){
      layers[i].visible=i<count;
      layers[i].rotation.y=food.mixed*(.135+i*.064);
    }
    sprinkle(food.drops);
  }
  return {update,warm};
}

export function buildNewCityKitchen(city,h) {
  const {scene,cylinder,torus,mat}=h;
  const tofu=city.id==='changsha', hotpot=city.id==='zhangjiajie';
  const cream='#f7e7c5';
  if(hotpot)cylinder(.91,.91,.1,'#363832',-3,.28,-.7);
  const flame=torus(.79,.035,mat('#e7a14a'),-3,.338,-.7,scene,false);
  flame.visible=false;
  const source=new T.Group(),bowl=new T.Group(),stove=new T.Group();
  source.position.set(-3,0,1.5);
  stove.position.set(-3,.33,-.7);
  bowl.position.set(0,0,.65);
  scene.add(source,bowl,stove);
  plate(source);
  const dish=tofu?changsha(h,bowl,source):hotpot?threeCuts(h,bowl,source,stove):hangzhou(h,bowl,source);
  const guide=torus(1.27,.02,'#dfb464',0,.83,.65,scene,false);
  guide.castShadow=false;
  const tool=utensils(h);
  let elapsed=0;
  const atmosphere={
    update(dt,{boiling}) {
      elapsed+=dt;
      flame.scale.setScalar(boiling?1+.043*Math.sin(elapsed*.013):1);
    },
    inspect:()=>({time:elapsed,steamParticles:0,lanternAngle:0,flames:1})
  };
  function update(s,st){
    // The filled pan itself moves to the left burner. Only Zhangjiajie
    // needs a separate blanching vessel, never nested inside the main pot.
    if(st.kind==='heat'&&!hotpot)bowl.position.set(-3,.33,-.7);
    else if(st.kind!=='serve')bowl.position.set(0,0,.65);
    dish.update(s.food,st);
  }
  return {bowl,tool,guide,flame,atmosphere,update,warm:dish.warm};
}
