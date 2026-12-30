import * as T from 'three';
import {ingredientStyle} from './pantry.js';

// One top-down depth field per plated dish, rebuilt only when the supporting
// shape changes. Sampling the actual soup, fruit and fritter surfaces avoids
// levitating seasoning and avoids reading pixels back from the GPU.
function counterSurface(root,skip) {
  const side=97, mid=(side-1)/2, unit=mid/1.24;
  const heights=new Float32Array(side*side);
  const inv=new T.Matrix4(),base=new T.Matrix4(),instance=new T.Matrix4(),world=new T.Matrix4();
  const v=new T.Vector3();
  let vertices=new Float32Array(2048*3);
  function stamp(geometry,matrix){
    const points=geometry.attributes.position;
    if(!points)return;
    const id=geometry.index?geometry.index.array:null;
    const range=geometry.drawRange;
    const end=Math.min(range.start+range.count,id?id.length:points.count);
    if(vertices.length<points.count*3)vertices=new Float32Array(points.count*3);
    for(let i=0,j=0;i<points.count;i++,j+=3){
      v.fromBufferAttribute(points,i).applyMatrix4(matrix);
      vertices[j]=mid+v.x*unit;vertices[j+1]=v.y;vertices[j+2]=mid+v.z*unit;
    }
    for(let k=range.start;k+2<end;k+=3){
      const a=(id?id[k]:k)*3,b=(id?id[k+1]:k+1)*3,c=(id?id[k+2]:k+2)*3;
      const x=vertices[a],z=vertices[a+2],bx=vertices[b],bz=vertices[b+2],cx=vertices[c],cz=vertices[c+2];
      const ux=bx-x,uz=bz-z,vx=cx-x,vz=cz-z,det=ux*vz-uz*vx;
      if(Math.abs(det)<.0001)continue;
      const x0=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x1=Math.min(side-1,Math.max(x,bx,cx));
      const z0=Math.max(0,Math.ceil(Math.min(z,bz,cz))),z1=Math.min(side-1,Math.max(z,bz,cz));
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
        const du=((i-x)*vz-(j-z)*vx)/det, dv=((j-z)*ux-(i-x)*uz)/det;
        if(du<0||dv<0||du+dv>1)continue;
        const value=vertices[a+1]*(1-du-dv)+vertices[b+1]*du+vertices[c+1]*dv;
        const index=j*side+i;
        if(value>heights[index])heights[index]=value;
      }
    }
  }
  function refresh(){
    heights.fill(0);
    root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();
    root.traverseVisible(m=>{
      if(!m.isMesh||m.parent===skip||m.material.visible===false||m.material.opacity<.46)return;
      base.multiplyMatrices(inv,m.matrixWorld);
      if(m.isInstancedMesh){
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,instance);
          stamp(m.geometry,world.multiplyMatrices(base,instance));
        }
      }else stamp(m.geometry,base);
    });
  }
  function height(x,z){
    const index=Math.round(mid+x*unit)+side*Math.round(mid+z*unit);
    return Math.max(heights[index],heights[index-1]-.014,heights[index+1]-.014,
      heights[index-side]-.014,heights[index+side]-.014);
  }
  return {refresh,height};
}

const rand=n=>.5+.5*Math.sin(n*312.17+Math.sin(97.3*n)*8.11);
function shape(name) {
  const [kind,dark,pale]=ingredientStyle(name);
  // scatter count, geometry and local half extents
  const sizes={
    ring:[4,.044,.013,.044],stem:[3,.033,.022,.059],chop:[5,.041,.028,.034],
    seed:[8,.029,.013,.016],nut:[2,.072,.045,.042],powder:[9,.021,.012,.012],
    pool:[3,.065,.007,.041],julienne:[4,.108,.011,.015],stalk:[2,.18,.017,.023]
  };
  const [each,x,y,z]=sizes[kind]||sizes.chop;
  let geometry;
  if(kind==='ring')geometry=new T.TorusGeometry(.78,.24,4,8).rotateX(-Math.PI/2);
  else if(kind==='stem')geometry=new T.CylinderGeometry(.9,1,2,6).rotateX(-Math.PI/2);
  else if(kind==='pool'||kind==='nut')geometry=new T.SphereGeometry(1,7,4);
  else if(kind==='julienne'||kind==='stalk')geometry=new T.BoxGeometry(2,2,2);
  else if(kind==='powder')geometry=new T.OctahedronGeometry(1);
  else geometry=new T.IcosahedronGeometry(1);
  return {kind,dark:new T.Color(dark),pale:new T.Color(pale),geometry,each,x,y,z};
}

export function makeGarnish(city,h,root,existingSurface=null) {
  if(city.id==='harbin')return ()=>{};
  const garnish=new T.Group();root.add(garnish);
  const field=existingSurface||counterSurface(root,garnish);
  const kinds=city.addons.map(name=>{
    const style=shape(name);
    const material=new T.MeshStandardMaterial({roughness:style.kind==='pool'?.2:.46});
    const limit=Math.min(62,style.each*12);
    const mesh=h.instances(style.geometry,material,limit,garnish);
    mesh.castShadow=false;
    return {name,...style,mesh,limit};
  });
  const tmp=new T.Object3D(),color=new T.Color();
  let layout,order,previous=0;
  return function update(food,stage) {
    const id=city.id;
    const folded=id==='tianjin'&&food.wrap.length;
    // Once wrapped, the contents belong inside the pastry. The cut ends
    // and the remaining loose scallions are part of the folded model.
    garnish.visible=food.drops.length>0 && !folded && !(id==='zibo'&&food.rolled);
    if(!garnish.visible){previous=0;layout=null;return;}
    const key=stage.kind+'-'+food.rolled+'-'+food.actions?.pull;
    if(order!==food||key!==layout||previous>food.drops.length){
      if(!existingSurface)field.refresh();
      layout=key;order=food;previous=0;
      for(const type of kinds)type.mesh.count=0;
    }
    if(previous===food.drops.length)return;
    for(let i=previous;i<food.drops.length;i++){
      const drop=food.drops[i],type=kinds.find(t=>t.name===drop.ingredient);
      if(!type)continue;
      const {mesh,limit,each,x,y,z,dark,pale,kind}=type;
      for(let j=0;j<each&&mesh.count<limit;j++){
        const n=mesh.count;
        const a=n*2.39996+rand(i),r=.05+.174*rand(n+32);
        let px=(drop.x-180)*.0082+Math.sin(a)*r,pz=(drop.y-145)*.0124+Math.cos(a)*r;
        let direction=a*.83;
        if(id==='dali'&&food.rolled){
          const width=px*.24;
          px=.96*width-.276*pz;
          pz=.276*width+.96*pz;
        }
        if(id==='kashgar'){px*=.81;pz*=.74;}
        if(id==='zibo'&&!food.actions?.pull){
          pz=Math.round(pz/.365)*.365;
          direction=0;
        }
        const scale=.84+.34*rand(n+4);
        const py=field.height(px,pz);
        if(!(py>.12))continue;
        tmp.position.set(px,py+y*scale*.58,pz);
        tmp.scale.set(x*scale,y*scale,z*scale);
        const tilt=kind==='ring'?.52:kind==='pool'?.095:.28;
        tmp.rotation.set((rand(i+n+314)-.5)*tilt,direction,(rand(j-n+37)-.5)*tilt);
        tmp.updateMatrix();mesh.setMatrixAt(n,tmp.matrix);
        mesh.setColorAt(n,color.copy(dark).lerp(pale,.18+rand(n+7)*.82));
        mesh.count++;
      }
    }
    previous=food.drops.length;
    for(const {mesh} of kinds)if(mesh.count){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
    }
  };
}
