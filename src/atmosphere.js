import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A small Chengdu street-side tea-and-noodle shop. All assets are generated locally.
export function createAtmosphere({scene,mesh,box,cylinder,torus,mat}) {
  const wood='#765339',bamboo='#baa277',cream='#f2ead2',ink='#242d2a';
  function ellipsoid(parent,x,y,z,sx,sy,sz,color){const m=mesh(new T.SphereGeometry(1,12,8),mat(color),x,y,z,parent);m.scale.set(sx,sy,sz);return m;}
  function pole(parent,a,b,r,color){const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);const m=mesh(new T.CylinderGeometry(r,r,delta.length(),8),mat(color),...(start.add(end).multiplyScalar(.5).toArray()),parent);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m;}
  // A raised side shelf keeps decorations away from the player's working surface.
  box(2.4,.11,.94,'#975935',3.66,1.02,-2.41);
  box(2.4,.028,.92,bamboo,3.66,1.074,-2.41);
  for(const x of [2.69,4.41])pole(scene,[x,.19,-2.894],[x,1.01,-2.13],.048,wood);
  // Gaiwan: saucer, flared cup, separate tilted lid and lid knob.
  const tea=new T.Group();tea.position.set(2.94,1.08,-2.24);scene.add(tea);
  cylinder(.31,.3,.035,cream,0,.02,0,tea);cylinder(.25,.13,.25,cream,0,.15,0,tea);
  cylinder(.20,.2,.012,'#736038',0,.28,0,tea);
  const lid=cylinder(.26,.22,.045,cream,.045,.31,-.035,tea);lid.rotation.z=-.16;
  ellipsoid(tea,.06,.37,-.035,.065,.045,.065,cream);
  torus(.245,.014,'#385849',0,.265,0,tea);
  // Panda ceramic mascot: modelled black eye patches, ears, limbs and bamboo sprig.
  const panda=new T.Group();panda.position.set(4.1,1.09,-2.22);scene.add(panda);
  ellipsoid(panda,0,.26,0,.23,.28,.17,cream);
  ellipsoid(panda,0,.63,.01,.29,.25,.22,cream);
  for(const side of [-1,1]){
    ellipsoid(panda,side*.22,.81,-.025,.10,.10,.085,ink);
    const patch=ellipsoid(panda,side*.11,.65,.197,.067,.089,.023,ink);patch.rotation.z=side*-.25;
    ellipsoid(panda,side*.105,.67,.221,.022,.028,.01,cream);
    ellipsoid(panda,side*.19,.28,.035,.09,.17,.095,ink);
    ellipsoid(panda,side*.14,.07,.11,.11,.07,.13,ink);
  }
  ellipsoid(panda,0,.55,.23,.045,.03,.025,ink);
  pole(panda,[.27,.04,.2],[.35,.75,.15],.018,'#477f3c');
  for(let i=0;i<3;i++){const leaf=ellipsoid(panda,.33+i*.025,.42+i*.1,.16,.095,.024,.025,'#477f3c');leaf.rotation.z=.4;}
  // A short chili garland, a familiar kitchen ingredient rather than extra UI badges.
  for(let i=0;i<7;i++){
    const x=-4.8+i*.16,y=2.18-(i%3)*.18;
    const pepper=ellipsoid(scene,x,y,-2.45,.055,.16,.045,'#9a3522');pepper.rotation.z=.4-i*.1;
    pole(scene,[x,y+.13,-2.45],[x+.03,y+.23,-2.45],.012,'#477f3c');
  }
  // Lantern pendulums: one vertex-coloured mesh each, no moving shadow maps.
  const lanterns=[];
  const lanternMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,emissive:'#8e341d',emissiveIntensity:.28});
  function part(geo,color,pos,scale=[1,1,1]){
    geo.scale(...scale);geo.translate(...pos);const rgb=new T.Color(color),colors=new Float32Array(geo.attributes.position.count*3);for(let i=0;i<colors.length;i+=3){colors[i]=rgb.r;colors[i+1]=rgb.g;colors[i+2]=rgb.b;}geo.setAttribute('color',new T.BufferAttribute(colors,3));return geo;
  }
  for(const x of [-2.65,2.65]){
    const pieces=[part(new T.SphereGeometry(1,16,12),'#b94d32',[0,-.57,0],[.25,.34,.25]),part(new T.CylinderGeometry(.17,.17,.05,12),'#d8ad66',[0,-.25,0]),part(new T.CylinderGeometry(.17,.17,.06,12),'#d8ad66',[0,-.89,0]),part(new T.CylinderGeometry(.012,.012,.23,6),'#765339',[0,-.115,0]),part(new T.CylinderGeometry(.05,.025,.22,8),'#ba603b',[0,-1.02,0])];
    for(let i=0;i<8;i++){const rib=new T.TorusGeometry(.26,.007,3,24);rib.scale(1,1.25,1);rib.rotateY(i*Math.PI/4);pieces.push(part(rib,'#d8ad66',[0,-.57,0]));}
    const geometry=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());const lamp=new T.Mesh(geometry,lanternMat);lamp.position.set(x,2.66,-2.19);pole(scene,[x,2.664,-2.19],[x,3.445,-2.19],.015,wood);box(.075,.062,.986,wood,x,3.446,-2.605);scene.add(lamp);lanterns.push(lamp);
  }
  // Soft steam billboards with per-particle fade, not opaque floating spheres.
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,2,32,32,30);
  gradient.addColorStop(0,'rgba(255,255,255,.65)');gradient.addColorStop(.4,'rgba(255,255,255,.35)');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const texture=new T.CanvasTexture(canvas);
  const smokeGeometry=new T.PlaneGeometry(1,1);const opacity=new T.InstancedBufferAttribute(new Float32Array(30),1);smokeGeometry.setAttribute('aOpacity',opacity);
  const smokeMaterial=new T.ShaderMaterial({uniforms:{map:{value:texture}},vertexShader:'attribute float aOpacity; varying float vAlpha; varying vec2 vUv; void main(){vUv=uv;vAlpha=aOpacity;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',fragmentShader:'uniform sampler2D map; varying float vAlpha; varying vec2 vUv; void main(){gl_FragColor=vec4(vec3(1.0,.97,.90),texture2D(map,vUv).a*vAlpha);}',transparent:true,depthWrite:false,toneMapped:false});
  const smoke=new T.InstancedMesh(smokeGeometry,smokeMaterial,30);smoke.frustumCulled=false;scene.add(smoke);
  const fire=new T.InstancedMesh(new T.ConeGeometry(.07,1,5),new T.MeshBasicMaterial({color:'#efac54'}),16);fire.frustumCulled=false;scene.add(fire);
  const bubbles=new T.InstancedMesh(new T.TorusGeometry(.06,.008,3,12),new T.MeshBasicMaterial({color:'#f7e8b1',transparent:true,opacity:.5,depthWrite:false}),8);bubbles.frustumCulled=false;scene.add(bubbles);
  const transform=new T.Object3D();let elapsed=0;
  return {
    update(dt,{camera,boiling,cooked,bowlPosition,motion,quality}){
      elapsed+=dt;const t=elapsed/1000;
      for(let i=0;i<lanterns.length;i++){lanterns[i].rotation.z=Math.sin(t*.75+i*1.7)*.032+Math.sin(t*1.3+i)*.008;}
      const total=quality?30:12;smoke.count=total;
      for(let i=0;i<total;i++){
        const source=i<total*.55?0:i<total*.8?1:2;
        const life=(t*(source===0?(boiling?.42:.20):.19)+i*.618)%1;
        const x=source===0?-3:source===1?bowlPosition.x:2.94,z=source===0?-.7:source===1?bowlPosition.z:-2.24;
        const y=source===0?1.12:source===1?bowlPosition.y+.88:1.45;
        const drift=Math.sin(t*.65+i*2.4)*.13+Math.sin(life*4+i)*.07;
        const size=(source===0?.26:.12)+life*(source===0?.48:.28);
        transform.position.set(x+drift+Math.sin(i*2.4)*.22,y+life*(source===0?1.45:.75),z+Math.cos(i*2.4)*.16);
        transform.quaternion.copy(camera.quaternion);transform.scale.set(size,size*1.5,size);transform.updateMatrix();smoke.setMatrixAt(i,transform.matrix);
        opacity.array[i]=Math.sin(Math.PI*life)**2*(source===0?(boiling?.72:.42):.38)*(source===1&&!cooked?0:1);
      }
      opacity.needsUpdate=true;smoke.instanceMatrix.needsUpdate=true;
      transform.quaternion.identity();fire.count=boiling?16:0;
      for(let i=0;i<fire.count;i++){const a=i/fire.count*Math.PI*2,height=(boiling?.19:.055)*(1+Math.sin(t*12+i*2.1)*.22+Math.sin(t*19+i)*.12);transform.position.set(-3+Math.cos(a)*.78,.32+height*.5,-.7+Math.sin(a)*.78);transform.scale.set(boiling?1:.65,height,boiling?1:.65);transform.updateMatrix();fire.setMatrixAt(i,transform.matrix);}fire.instanceMatrix.needsUpdate=true;
      bubbles.count=boiling?8:0;transform.rotation.x=Math.PI/2;
      for(let i=0;i<bubbles.count;i++){const life=(t*.9+i*.618)%1,a=i*2.399;transform.position.set(-3+Math.cos(a)*.68,.973,-.7+Math.sin(a)*.68);transform.scale.setScalar(life*.95+.05);transform.updateMatrix();bubbles.setMatrixAt(i,transform.matrix);}bubbles.instanceMatrix.needsUpdate=true;
      smoke.visible=!!(motion&&(quality||boiling));fire.visible=!!boiling;
    },
    inspect:()=>({time:elapsed,steamParticles:smoke.visible?smoke.count:0,lanternAngle:lanterns[0].rotation.z,flames:fire.count})
  };
}

// Curves rise from the active vessel. Each column fades to zero on all
// four edges. One small indexed mesh, no full-screen blur or texture.
export function makeVapour(h,cold) {
  if(cold)return null;
  const g=new T.BufferGeometry(),rows=15,strands=4,across=5;
  const position=new T.BufferAttribute(new Float32Array(rows*strands*across*3),3);
  const color=new T.BufferAttribute(new Float32Array(rows*strands*across*4),4);
  const faces=[];
  for(let i=0;i<strands;i++)for(let j=1;j<rows;j++)for(let k=1;k<across;k++){
    const n=(i*rows+j)*across+k;
    faces.push(n-1-across,n-across,n-1,n-1,n-across,n);
  }
  g.setAttribute('position',position);g.setAttribute('color',color);g.setIndex(faces);
  const steam=h.mesh(g,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide
  }),0,0,0,h.scene,false);
  steam.castShadow=steam.receiveShadow=steam.visible=steam.frustumCulled=false;
  steam.material.forceSinglePass=true;
  let elapsed=0;
  const right=new T.Vector3();
  return function update(dt,{boiling,cooked,bowlPosition,camera,quality,motion,level}){
    steam.visible=!!(quality && motion && (boiling||cooked));
    if(!steam.visible)return;
    elapsed+=dt*.001;
    const t=elapsed;
    const y=boiling?1.087:bowlPosition.y+level;
    steam.position.set(boiling?-3:bowlPosition.x,y,boiling?-.7:bowlPosition.z);
    right.set(1,0,0).applyQuaternion(camera.quaternion);
    for(let i=0;i<strands;i++){
      const a=i*2.399;
      const power=.85+.18*Math.sin(2.5*t+a);
      const bend=.043+.03*Math.sin(i+t*.52);
      for(let j=0;j<rows;j++){
        const v=j/(rows-1);
        const drift=t*2.83+a-v*5.6;
        const x=.306*Math.cos(a)+v*.168+Math.sin(drift)*bend*(1+v);
        const z=.278*Math.sin(a)+.093*Math.cos(drift*1.13);
        const w=(.047+.19*v)*power;
        const alpha=(boiling?.263:.152)*Math.sin(Math.PI*Math.pow(v,.687))*power;
        for(let k=0;k<across;k++){
          const u=k/(across-1)*2-1,n=(i*rows+j)*across+k;
          position.setXYZ(n,x+w*u*right.x,v*(boiling?1.23:.88)*power,z+w*u*right.z);
          color.setXYZW(n,1,.957,.894,alpha*(1-u*u)**3);
        }
      }
    }
    position.needsUpdate=color.needsUpdate=true;
  };
}
