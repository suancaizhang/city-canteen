import * as T from 'three';

export const TAU = Math.PI * 2;
export const unit = x => Math.max(0, Math.min(1, x));
export const seed = n => () => (n = n * 16807 % 2147483647) / 2147483647;

// Build the skin as one indexed mesh. Sections run from the foot up the
// outside, over the lip, then towards the centre. Preserve smooth seams.
export class Skin {
  constructor() {
    this.xyz = [];
    this.rgb = [];
    this.uv = [];
    this.faces = [];
    this.tint = new T.Color();
  }
  rings(n, rows, sample) {
    const start = this.xyz.length / 3;
    let previousPole=false;
    for (let j = 0; j < rows; j++) {
      const first=start+j*n;
      let pole=true;
      for (let i = 0; i < n; i++) {
        const [x,y,z,color,light=1,u=.5+x,v=.5-z] = sample(i*TAU/n, j, i);
        this.xyz.push(x,y,z);
        if(x!==this.xyz[3*first] || y!==this.xyz[3*first+1] || z!==this.xyz[3*first+2])pole=false;
        this.uv.push(u,v);
        const c = this.tint.set(color);
        this.rgb.push(c.r*light,c.g*light,c.b*light);
      }
      // Share one normal at a pole. Independent fans leave a star of
      // alternating highlights on a glossy surface.
      if(j) for(let i=0;i<n;i++) {
        const a=first-n+i,b=first-n+(i+1)%n;
        if(previousPole)this.faces.push(first-n,a+n,b+n);
        else if(pole)this.faces.push(a,first,b);
        else this.faces.push(a,a+n,b, b,a+n,b+n);
      }
      previousPole=pole;
    }
    return this;
  }
  lathe(n, sections) {
    return this.rings(n, sections.length, (a,j) => {
      const [r,y,c] = sections[j];
      return [r*Math.cos(a),y,r*Math.sin(a),c];
    });
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    return g;
  }
  mesh(group, roughness, map=null) {
    const material = new T.MeshStandardMaterial({vertexColors:true,roughness,map});
    const obj = new T.Mesh(this.geometry(),material);
    obj.castShadow = obj.receiveShadow = true;
    group.add(obj);
    return obj;
  }
}

// Rounded square cross-sections, with continuous normals at the corners.
export function radius(a, power) {
  return Math.pow(Math.pow(Math.abs(Math.cos(a)),power) +
                  Math.pow(Math.abs(Math.sin(a)),power), -1/power);
}

export function paint(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Fine pores, small blisters and strands in the surface. Use the same swatch
// across pieces; placement and scale are determined by the mesh's own UVs.
export function grain(crisp=false) {
  const random = seed(1147);
  return paint(256,(ctx,n) => {
    ctx.fillStyle = crisp ? '#f7e8c8' : '#f9f2eb';
    ctx.fillRect(0,0,n,n);
    for (let i=0; i<1900; i++) {
      const x=random()*n, y=random()*n, r=.7+random()**3*4.9;
      if (crisp) {
        ctx.fillStyle = 'rgba(255,255,247,.87)';
        ctx.beginPath(); ctx.arc(x,y+r*.37,r,0,TAU); ctx.fill();
        ctx.fillStyle = i%3 ? 'rgba(110,74,38,.16)' : 'rgba(150,104,58,.10)';
        ctx.beginPath(); ctx.arc(x,y,r*.91,0,TAU); ctx.fill();
      } else {
        ctx.strokeStyle = i%3 ? 'rgba(255,255,255,.52)' : 'rgba(129,47,25,.21)';
        ctx.lineWidth = .45+random()*1.65;
        ctx.beginPath(); ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x+r*1.4,y+Math.sin(x*.065)*4,x+4*r,y+Math.sin(x*.065)*4+random()*4);
        ctx.stroke();
      }
    }
  });
}

export function butcherBlock(parent, round=false) {
  const random = seed(5375);
  const map = paint(256,(ctx,n) => {
    ctx.fillStyle='#edc389';
    ctx.fillRect(0,0,n,n);
    for (let i=0; i<380; i++) {
      const v = random()*n;
      ctx.strokeStyle=i%3 ? 'rgba(144,66,22,.145)' : 'rgba(255,240,191,.36)';
      ctx.lineWidth=.2+random()**3*2;
      ctx.beginPath();
      for (let x=0; x<=n; x+=4) {
        const y=v+Math.sin(x*.029+v*.1)+1.65*Math.sin(x*.046+v*.13)+random()*.64;
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    for(let i=0;i<105;i++){
      const x=60+random()*146, y=30+random()*130;
      ctx.beginPath(); ctx.moveTo(x,y);
      ctx.lineTo(x+random()*90-54,y+random()*110);
      ctx.strokeStyle=i%2?'rgba(113,51,22,.13)':'rgba(255,238,196,.32)';
      ctx.lineWidth=.55; ctx.stroke();
    }
    const shade=ctx.createRadialGradient(128,133,47,128,133,112);
    shade.addColorStop(0,'rgba(80,31,8,.30)');
    shade.addColorStop(1,'rgba(80,31,8,0)');
    ctx.fillStyle=shade; ctx.fillRect(0,0,n,n);
  });
  const bands=[[0,-.027,0x75401d],[.94,-.027,0x94552b],[.995,.005,0xb86e38],
    [1,.043,0xd09960],[1,.056,0x643d29],[1,.073,0x915830],[1,.116,0xddb789],
    [.985,.138,0xffebba],[.955,.145,0xffffed],[.927,.143,0xb57f50],
    [.913,.138,0x94562f],[.9,.145,0xffeac4],[.885,.145,0xffffff],[0,.145,0xffffff]];
  const block = new Skin().rings(56,bands.length,(a,j)=>{
    const [r,y,c] = bands[j], b=r*(round?1:radius(a,8));
    const x=b*Math.cos(a), z=b*Math.sin(a);
    return [x*(round?1.37:1.31),y,z*(round?1.37:1.12),c,1,.5+x*.495,.5-z*.495];
  }).mesh(parent,.69,map);
  return block;
}

// Shallow footed plate with a sunken well and two underglaze brush lines.
export function plate(parent, wide=false) {
  const sea = wide ? 0x2e6666 : 0x35544e;
  const shell = new Skin().lathe(48,[
    [0,-.02,0xa69a7b],[.59,-.02,0xc9be9c],[.62,.026,0xe1d6ba],[.87,.068,0xb7b6a2],
    [.98,.135,0xf0ebd8],[1,.188,sea],[1,.206,sea],[.982,.224,0xe9ce8f],
    [.969,.224,0xfff4d8],[.954,.21,sea],[.941,.187,sea],[.92,.157,0xe9ebd8],
    [.9,.132,0xfaf5de],[.874,.12,0xc2d4bd],[.83,.116,0xfcf8e7],[0,.116,0xe8dcc2]
  ]).mesh(parent,.29);
  shell.scale.set(wide?1.27:.726,wide?.88:1.02,wide?1.27:.726);
  return shell;
}

// Instanced soft contact for the board and flat plates, also in shadowless mode.
export function contact(parent,h,count) {
  const map=paint(64,ctx=>{
    const fade=ctx.createRadialGradient(32,32,3,32,32,32);
    fade.addColorStop(0,'rgba(43,12,4,.87)');
    fade.addColorStop(.57,'rgba(60,19,5,.72)');
    fade.addColorStop(1,'rgba(64,17,2,0)');
    ctx.fillStyle=fade; ctx.fillRect(0,0,64,64);
  });
  const shade=h.instances(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),count,parent);
  shade.castShadow=shade.receiveShadow=false;
  return shade;
}

export function utensils(h) {
  const {scene,box,cylinder,mesh,mat}=h;
  const tool=new T.Group(), sticks=new T.Group(), ladle=new T.Group();
  tool.visible=false; scene.add(tool); tool.add(sticks,ladle);
  tool.userData={sticks,ladle};
  const steel=mat('#bdc7c1',.28,.52);
  box(.53,.28,.032,steel,0,.155,0,sticks,false);
  box(.535,.038,.022,mat('#ece9d4',.22,.26),0,.019,0,sticks,false);
  cylinder(.041,.058,.43,'#603726',.14,.47,0,sticks,false);
  cylinder(.06,.061,.056,'#d5ae6d',.14,.316,0,sticks,false);
  cylinder(.032,.022,.82,'#764127',0,.49,0,ladle,false);
  const spoon=mesh(new T.SphereGeometry(.163,14,7),steel,0,.03,0,ladle,false);
  spoon.scale.set(.93,.35,1.1);
  tool.rotation.z=-.38;
  return tool;
}

// A cut section with a pale interior, a torn three-lobed leaf, or a thin
// sliver. Each ingredient is one draw, including its differently coloured faces.
function mince(name) {
  const shape=new Skin();
  if(name==='香菜') {
    for(let i=-1;i<=1;i++) {
      const b=i*.85, c=Math.cos(b), s=Math.sin(b);
      shape.rings(8,4,(a,j)=>{
        const r=[0,.91,1,0][j]*(1+.22*Math.cos(4*a));
        const x=.35+.58*r*Math.cos(a),z=.34*r*Math.sin(a);
        return [x*c-z*s,[0,.08,.17,.34][j]+.18*x+.14*z,x*s+z*c,
          [0x1d5121,0x28772a,0x7bb62d,0x498e1e][j],1+.35*Math.sin(3*a+i)];
      });
    }
  } else if(name==='蒜苗') {
    shape.rings(8,5,(a,j)=>{
      const r=[0,.95,1,.83,0][j],x=[-1,-.92,.02,.92,1][j];
      return [x,.21+.24*r*Math.cos(a)+.12*x*x,-.36*r*Math.sin(a)+.27*x*x,
        [0xcce569,0xa7cb39,0x449228,0x247332,0x2d6021][j]];
    });
  } else if (/椒|葱/.test(name)) {
    const chili=name==='辣椒', ring=name==='葱花';
    const inner=chili ? 0xf89427 : 0xcde85d, outer=chili ? 0xc61108 : 0x38811e;
    const sections=[[.58,0,outer],[1,.02,outer],[.97,.53,outer],
      [.88,.75,chili?0xff3620:0x85c92c],[.48,.72,inner],[.46,.02,outer],[.58,0,outer]];
    shape.rings(8,sections.length,(a,j)=>{
      const [r,y,tint]=sections[j];
      const x=r*Math.cos(a)*(1+.15*Math.sin(a*3)),z=r*Math.sin(a);
      return [x*(ring?1:1.23),y+.2*x,z*(ring?.89:.76),tint,1+.23*Math.cos(2*a)];
    });
    if(chili)shape.rings(5,3,(a,j)=>[.61+.24*(j===1)*Math.cos(a),.77+j*.12,
      .14+.19*(j===1)*Math.sin(a),0xffdb7b]);
  } else if(name==='姜丝') {
    shape.rings(5,6,(a,j)=>{
      const r=j===0||j===5 ? 0 : 1;
      const x=[-1,-.94,-.34,.23,.87,1][j];
      return [x,.075+.086*r*Math.sin(a)+.013*x*x,.092*r*Math.cos(a)+.196*x*x,
        j===1 ? 0xf2ac40 : 0xffda74];
    });
  } else {
    const garlic=name==='蒜蓉';
    shape.rings(garlic?6:10,5,(a,j)=>{
      const r=[0,.89,1,.8,0][j]*(1+.14*Math.cos(3*a)+.08*Math.sin(5*a));
      return [r*Math.cos(a),[0,.05,.43,.8,1][j]*(garlic?.78:.14),.73*r*Math.sin(a),
        (garlic?[0xb77131,0xd9a84b,0xf6c563,0xffdf88,0xffedb7]:
          [0x431509,0x621807,0x903013,0xac4213,0x6d1d08])[j]];
    });
  }
  return shape.geometry();
}

// Only sample the actual plated triangles when a new sprinkle lands. The
// result stays in bowl coordinates, including during the drag to the tray.
export function seasonings(h, parent, names, surfaces, scatter) {
  const batches = names.map(name=>{
    const sauce=/汁/.test(name);
    const m=h.instances(mince(name),new T.MeshStandardMaterial({
      vertexColors:true,roughness:sauce?.18:name==='香菜'?.62:.33
    }), 48, parent);
    m.castShadow=false;
    return m;
  });
  const ray = new T.Raycaster(), hit=[], normal=new T.Vector3(), origin=new T.Vector3();
  const up=new T.Vector3(0,1,0), twist=new T.Quaternion(), piece=new T.Object3D();
  const sizes={'辣椒':.055,'青椒':.069,'香菜':.113,'蒜蓉':.04,'葱花':.045,'姜丝':.096,
    '蒜苗':.105,'酱汁':.09,'卤汁':.092};
  let past=0,previous;
  return drops=>{
    if (previous===drops && past===drops.length) return;
    if (previous!==drops || drops.length<past) {
      for (const batch of batches) batch.count=0;
      past=0;
      previous=drops;
    }
    parent.updateWorldMatrix(true,true);
    parent.getWorldPosition(origin);
    ray.ray.direction.set(0,-1,0);
    for (; past<drops.length; past++) {
      const d=drops[past], name=d.ingredient, m=batches[names.indexOf(name)];
      if (!m) continue;
      const pieces=(name==='香菜' || /汁/.test(name))?2:3;
      for(let part=0;part<pieces && m.count<48;part++) {
        const index=m.count;
        const [x,z]=scatter(name,index,d,part);
        ray.ray.origin.set(x+origin.x,origin.y+2,z+origin.z);
        hit.length=0;
        ray.intersectObjects(surfaces,false,hit);
        if(!hit.length) continue;
        const top=hit[0], size=sizes[name]*(.97+.14*Math.cos(index*4.3));
        normal.copy(top.face.normal).transformDirection(top.object.matrixWorld);
        piece.position.set(x,top.point.y-origin.y-size*(/汁/.test(name)?.028:.06),z);
        piece.quaternion.setFromUnitVectors(up,normal);
        piece.quaternion.multiply(twist.setFromAxisAngle(up, index*2.41+(name==='姜丝'?.7:0)));
        piece.scale.set(size,size,size);
        piece.updateMatrix();
        m.setMatrixAt(m.count++,piece.matrix);
        m.instanceMatrix.needsUpdate=true;
      }
    }
  };
}
