import * as T from 'three';

const turn = Math.PI * 2;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = t => (t=clamp(t), t*t*(3-2*t));
const mix = (a,b,f) => a+(b-a)*f;

// A grid can hold several pieces of the same food. They share one draw and
// fixed-size buffers. Row and column seams remain separate for UVs.
export function foodGrid(cols,rows,pieces=1) {
 const g=new T.BufferGeometry(), size=(cols+1)*(rows+1)*pieces;
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(size*3),3));
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(size*3),3));
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(size*2),2));
 const faces=new Uint16Array(cols*rows*6*pieces);
 let n=0;
 for(let part=0;part<pieces;part++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const a=(part*(rows+1)+j)*(cols+1)+i;
  g.attributes.uv.setXY(a,i/cols,j/rows);
  if(i===cols||j===rows)continue;
  const b=a+cols+1;
  faces[n++]=a;faces[n++]=b;faces[n++]=a+1;
  faces[n++]=b;faces[n++]=b+1;faces[n++]=a+1;
 }
 g.setIndex(new T.BufferAttribute(faces,1));
 return g;
}

export function foodMesh(parent,geometry,roughness,options={}) {
 const material=new T.MeshStandardMaterial({roughness,vertexColors:true,...options});
 const m=new T.Mesh(geometry,material);
 m.castShadow=m.receiveShadow=true;
 parent.add(m);
 return m;
}

// Hand-shaped paths for successive handfuls. Keep a loose loop at each
// turn so even the inside strand of the group has a smooth radius.
const skeins=[
 [[-.78,.28],[-.54,.49],[-.16,.58],[.41,.56],[.72,.31],[.69,-.19],[.43,-.50],[-.02,-.58],[-.54,-.48],[-.7,-.18],[-.39,.14]],
 [[.18,-.81],[-.17,-.68],[-.6,-.46],[-.77,-.12],[-.6,.2],[-.16,.31],[.25,.38],[.49,.17],[.43,-.1],[.17,-.34],[.09,-.61]],
 [[-.55,-.5],[-.12,-.67],[.28,-.63],[.69,-.43],[.77,-.11],[.6,.17],[.19,.18],[-.07,-.025],[-.43,-.1],[-.61,.14],[-.52,.56]],
 [[-.31,.78],[-.51,.63],[-.67,.31],[-.44,.009],[-.09,-.081],[.11,-.396],[.47,-.56],[.69,-.33],[.53,.01],[.19,.27],[.02,.6]],
 [[-.78,.07],[-.43,.23],[-.11,.19],[.26,-.11],[.55,-.09],[.67,.17],[.5,.45],[.14,.616],[-.12,.63],[-.39,.48],[-.79,.29]],
 [[-.58,-.55],[-.22,-.56],[.087,-.38],[.45,-.36],[.64,-.079],[.41,.13],[.06,.08],[-.26,.23],[-.56,.42],[-.7,.29],[-.72,.04]],
 [[.72,.16],[.47,.25],[.18,.14],[-.24,.07],[-.49,.24],[-.48,.51],[-.18,.64],[.07,.57],[.12,.33],[.35,.035],[.58,-.29]]
];

function strandCourse(index,steps,rotation){
 const line=new Float32Array((steps+1)*2);
 const path=skeins[index%skeins.length];
 const ca=Math.cos(rotation),sa=Math.sin(rotation);
 for(let j=0;j<=steps;j++){
  const t=(path.length-1)*j/steps,seg=Math.min(t|0,path.length-2),u=t-seg;
  const a=path[Math.max(0,seg-1)],b=path[seg],c=path[seg+1],d=path[Math.min(path.length-1,seg+2)];
  for(let k=0;k<2;k++){
   // Uniform cubic interpolation through the control points.
   const m=(c[k]-a[k])*.5,n=(d[k]-b[k])*.5;
   line[j*2+k]=b[k]+u*(m+u*(3*(c[k]-b[k])-2*m-n+u*(2*(b[k]-c[k])+m+n)));
  }
  const x=line[j*2],z=line[j*2+1];
  line[j*2]=x*ca-z*sa;line[j*2+1]=x*sa+z*ca;
 }
 return line;
}

// Lay the strands down in small handfuls. This height field is local to
// construction; the runtime mesh still uses one draw and no simulation.
// A strand follows the mound and rides up over the last strand it meets.
// Bury the two ends, and cap the height so the garnish has a stable support.
function noodleBed(width,steps){
 const side=86, scale=36, mid=43;
 const bed=new Float32Array(side*side);
 const smoothY=new Float32Array(steps+1);
 const reach=2*width*scale;
 function stamp(x,y,z){
  const u=mid+x*scale,v=mid+z*scale;
  const xmax=Math.min(side-1,Math.floor(u+reach)),zmax=Math.min(side-1,Math.floor(v+reach));
  for(let b=Math.max(0,Math.ceil(v-reach));b<=zmax;b++){
   for(let a=Math.max(0,Math.ceil(u-reach));a<=xmax;a++){
    const d=(u-a)**2+(v-b)**2;
    if(d>=reach*reach)continue;
    const p=a+b*side;
    bed[p]=Math.max(bed[p],y+Math.sqrt(reach*reach-d)/scale*.91);
   }
  }
 }
 return line=>{
  for(let j=0;j<=steps;j++){
   const k=j*3;
   const p=mid+Math.round(line[k]*scale)+side*(mid+Math.round(line[k+2]*scale));
   const tail=clamp(Math.min(j,steps-j)/3);
   smoothY[j]=line[k+1]+Math.min(.070,Math.max(0,(bed[p]||0)-line[k+1]))*tail;
  }
  for(let j=0;j<=steps;j++){
   const k=j*3;
   const y=smoothY[j]*.64+.18*(smoothY[Math.max(0,j-1)]+smoothY[Math.min(steps,j+1)]);
   line[k+1]=y;
   stamp(line[k],y,line[k+2]);
   if(j)stamp((line[k]+line[k-3])/2,(y+line[k-2])/2,(line[k+2]+line[k-1])/2);
  }
 };
}

export function noodleGeometry(city,radius,count) {
 const small=count<=12,flatNoodles=city==='beijing',danDan=city==='chengdu';
 const sides=small?5:6,steps=small?28:danDan?32:37;
 const width=({beijing:.0335,wuhan:.0275,chongqing:.0245,chengdu:.027}[city]||.0295)*(small?1.28:1);
 const geom=foodGrid(sides,steps,count);
 const {position,color}=geom.attributes;
 const normals=new T.BufferAttribute(new Float32Array(position.count*3),3);
 const line=new Float32Array((steps+1)*3);
 const nest=small?3:5;
 const band=small||city==='chongqing'?2:3;
 const lay=small?null:noodleBed(width,steps);
 const style={wuhan:1,beijing:3,chongqing:5,chengdu:6}[city]||0;
 let course;
 for(let k=0;k<count;k++){
  const coil=k<nest,bunch=Math.floor((k-nest)/band);
  const offset=((k-nest)%band-(band-1)*.5)*width*1.84;
  const rot=coil?k*2.39996+style*.73:1.49*bunch+style*.813+.48*Math.cos(bunch+style);
  if(!coil&&(k-nest)%band===0)course=strandCourse(bunch+style,steps,rot);
  for(let j=0;j<=steps;j++){
   const t=j/steps,a=t*turn+rot;
   let x,z;
   if(coil){
    // Broad perimeter bends that dive under the next handful. These
    // are open curves: no two tight, concentric loops round the rim.
    const b=a+t*(.35*Math.sin(k+style)-.81);
    const r=.958-(k+t*.63)*(small?.16:.079)+.079*Math.sin(3*b+k*.42)+
     .085*Math.cos(2*b-k*1.81)+.042*Math.sin(5*b+style);
    x=r*Math.cos(b);z=r*Math.sin(b)*.969;
   }else{
    const next=Math.min(steps,j+1)*2,prev=Math.max(0,j-1)*2;
    const dx=course[next]-course[prev],dz=course[next+1]-course[prev+1];
    const step=offset*(.99+.22*Math.sin(9*t+rot))/Math.sqrt(dx*dx+dz*dz);
    const reach=1.013+.185*Math.cos(2*rot+t*5.1);
    x=course[j*2]*reach-dz*step+.068*Math.sin(t*17+bunch+.6*k)+.03*Math.sin(t*24+k);
    z=course[j*2+1]*reach+dx*step+.075*Math.cos(t*15+rot+.33*k)+.045*Math.sin(t*23-.72*k);
   }
   const d0=Math.sqrt(x*x+z*z);
   if(d0>.9){
    const r=.9+.111*(1-Math.exp(-8.6*(d0-.9)));
    x*=r/d0;z*=r/d0;
   }
   const d=x*x+z*z;
   const tuck=smooth((.108-Math.min(t,1-t))/.108);
   const ripple=.018*Math.sin(3*a+rot)+.013*Math.cos(5*a+k*.41)+.009*Math.sin(7*a+style);
   const depth=coil?-.004+.008*k:.002+.006*bunch;
   const y=.205*(1-d)+.014+depth+ripple-.11*tuck;
   // Chengdu's separate host uses a smaller bed and a lower broth plane.
   // Keep its footprint and bottom clearance in both the pan and the bowl.
   line[3*j]=danDan?x*.769:x;
   line[3*j+1]=danDan?Math.max(width*1.17,y+.029*clamp((y-.12)*5)):y;
   line[3*j+2]=danDan?z*.848:z;
  }
  if(lay)lay(line);
  for(let j=0;j<=steps;j++){
   const next=Math.min(steps,j+1)*3,prev=Math.max(0,j-1)*3;
   const dx=line[next]-line[prev],dy=line[next+1]-line[prev+1],dz=line[next+2]-line[prev+2];
   const len=Math.sqrt(dx*dx+dy*dy+dz*dz)||1,flat=Math.sqrt(dx*dx+dz*dz)||1;
   const px=-dz/flat,pz=dx/flat,up=flat/len,lean=dy/len;
   const r=radius*width*(1+.068*Math.sin(j*.45+k)+.047*Math.sin(k*23.6));
   const light=.985-.058*(1+Math.sin(3.42*k))-.048*(1+Math.cos(.52*j+rot))-(coil?.08:0);
   for(let i=0;i<=sides;i++){
    const angle=turn*i/sides, sn=-Math.sin(angle),cs=Math.cos(angle);
    const nx=sn*px-cs*pz*lean,ny=cs*up,nz=sn*pz+cs*px*lean;
    const index=(k*(steps+1)+j)*(sides+1)+i;
    const shade=light*(.56+.47*ny+.11*ny*ny);
    position.setXYZ(index,radius*line[j*3]+nx*r,radius*line[j*3+1]+ny*r*(city==='beijing'?.79:1),radius*line[j*3+2]+nz*r);
    normals.setXYZ(index,nx,ny,nz);
    color.setXYZ(index,shade,shade*(.91+.09*shade),shade*(.81+.19*shade));
   }
  }
 }
 geom.setAttribute('normal',normals);
 return geom;
}

export function marbledMeat(radius, raw = false, detail = 1) {
 const geo = new T.IcosahedronGeometry(radius, detail);
 const positions = geo.attributes.position;
 const colors = [];
 const lean = new T.Color(raw ? '#a55a4c' : '#7c3f26');
 const fat = new T.Color(raw ? '#f6cdc0' : '#d9a476');
 const shade = new T.Color();
 for (let index = 0; index < positions.count; index++) {
  const x = positions.getX(index)/radius, y = positions.getY(index)/radius, z = positions.getZ(index)/radius;
  const seam = Math.sin(6*x + 2*y + 3*z + Math.sin(4*y));
  const warp = 1 + .14 * Math.sin(3*x - 2*z) * Math.cos(4*y);
  positions.setXYZ(index, x*radius*warp, y*radius*warp, z*radius*warp);
  shade.copy(lean).lerp(fat, clamp((seam-.42)*1.25));
  colors.push(shade.r,shade.g,shade.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return geo;
}

export function meatMaterial() {
 return new T.MeshStandardMaterial({vertexColors:true,roughness:.62});
}

export function swipeFraction(stage) {
 const gesture = stage.gesture;
 if (!gesture || gesture.start.x >= 120 || Math.abs(gesture.start.y-145)>=40) return 0;
 return clamp((gesture.prev.x-gesture.start.x)/155);
}


// A top-down height sample of the *actual* triangles, including the knots,
// folded edges and noodle crossings. Only stamped when the portion changes.
// This lets a sliced scallion sit on the food with or without shadow maps.
export function foodSurface(mesh) {
 const cells=112, stride=cells+1, scale=cells/2.6, mid=cells/2;
 const field=new Float32Array(stride*stride);
 const pos=mesh.geometry.attributes.position;
 const idx=mesh.geometry.index.array;
 function refresh() {
  field.fill(0);
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j],b=idx[j+1],c=idx[j+2];
   const ax=mid+pos.getX(a)*scale,az=mid+pos.getZ(a)*scale;
   const bx=mid+pos.getX(b)*scale,bz=mid+pos.getZ(b)*scale;
   const cx=mid+pos.getX(c)*scale,cz=mid+pos.getZ(c)*scale;
   const det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
   if(Math.abs(det)<.00001)continue;
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(cells,Math.max(ax,bx,cx));
   const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz))),z1=Math.min(cells,Math.max(az,bz,cz));
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det;
    const v=((z-az)*(bx-ax)-(x-ax)*(bz-az))/det;
    if(u<0||v<0||u+v>1)continue;
    const h=pos.getY(a)*(1-u-v)+pos.getY(b)*u+pos.getY(c)*v;
    const index=z*stride+x;
    field[index]=Math.max(field[index],h);
   }
  }
 }
 function height(x,z){
  const i=Math.round(mid+x*scale)+Math.round(mid+z*scale)*stride;
  return mesh.position.y+field[i]*mesh.scale.y;
 }
 return {refresh,height};
}

// Small tile: toasted pinpricks on dough, fine translucent streaks on rice.
// It lives on the material so the normal kitchen cleanup releases it.
function grain(bao) {
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 const pixels=ctx.createImageData(128,128);
 let seed=17;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const i=(y*128+x)*4;
  seed=(seed*16807)%2147483647;
  const f=seed/2147483647;
  const band=Math.sin(x*.32+Math.sin(y*.16))+.5*Math.sin(x*.81+y*.13);
  const pore=bao&&f<.061?12:0;
  const v=bao?244+11*f-pore:242+7*f+band*5;
  pixels.data[i]=v;pixels.data[i+1]=v;pixels.data[i+2]=v;pixels.data[i+3]=255;
 }
 ctx.putImageData(pixels,0,0);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 return tex;
}

function updateSkin(g){
 g.attributes.position.needsUpdate=true;
 g.attributes.color.needsUpdate=true;
 g.computeVertexNormals();
 // bunDough winds its grid inside-out: computed normals point into the
 // dough, so it only ever saw hemisphere light and read grey-green.
 // Flip normals that face the piece centre back outward.
 if(g.userData.flipNormals){
  const nor=g.attributes.normal.array,pos=g.attributes.position.array;
  for(let i=0;i<nor.length;i+=3){
   const x=pos[i],y=pos[i+1],z=pos[i+2];
   const cx=x*.55,cy=y+.3,cz=z*.55;
   if(nor[i]*cx+nor[i+1]*cy+nor[i+2]*cz<0){nor[i]=-nor[i];nor[i+1]=-nor[i+1];nor[i+2]=-nor[i+2];}
  }
 }
 // All changes stay inside this local radius, including transfer to the pan.
 if(!g.boundingSphere)g.boundingSphere=new T.Sphere(new T.Vector3(0,.45,0),1.65);
}

// The rings run from the flat base over the shoulder, then back into the
// off-centre knot. The pinches twist only in the shoulder and lip.
const bunRadius=[0,.104,.209,.281,.327,.357,.405,.441,.455,.449,.426,.39,.333,.28,.213,.157,.108,.072,.039,0];
const bunY=[0,.001,.003,.008,.024,.062,.116,.188,.261,.336,.409,.465,.515,.55,.58,.597,.616,.628,.612,.579];
const bunPlaces=[[-.43,-.476,.98,.32],[.474,-.424,1,-.15],[-.493,.444,1.02,.81],[.466,.502,.966,1.37]];
const foldAngles=[[-65,-33],[0,-51],[65,-33],[65,30],[0,49],[-65,30]].map(([x,z])=>Math.atan2(z/65,x/100));

function bunDough(parent){
 const cols=72,rows=bunRadius.length-1;
 const g=foodGrid(cols,rows,4);
 g.userData.flipNormals=true;
 // foodGrid winds bunDough inside-out. Reversing each triangle makes the
 // computed normals point outward; merely flipping normals fights the
 // DoubleSide shader, which flips them again for back faces.
 const faceIdx=g.index.array;
 for(let i=0;i<faceIdx.length;i+=3){const t=faceIdx[i+1];faceIdx[i+1]=faceIdx[i+2];faceIdx[i+2]=t;}
 g.index.needsUpdate=true;
 const crust=foodMesh(parent,g,.6,{map:grain(true),side:T.DoubleSide,color:'#fff6e0'});
 const surface=foodSurface(crust);
 const {position,color,uv}=g.attributes;
 const toast=new Float32Array(color.count),dough=new Float32Array(color.count*3);
 const burnt=new T.Color('#7a2a06'),gold=new T.Color('#efa02f'),baked=new T.Color();
 const flour=new T.Color('#f9ead0'),fold=new T.Color('#b57a45'),shade=new T.Color();
 const last=new T.Color();
 let prev=-1,warmth=-1;
 function warm(heat){
  const level=Math.round(smooth(heat/.68)*36);
  if(level===warmth)return;
  warmth=level;
  for(let i=0;i<color.count;i++){
   const amount=level/36*toast[i];
   last.fromArray(dough,i*3);
   if(amount>0){
    baked.copy(gold).lerp(burnt,clamp((amount-.63)*1.75));
    last.lerp(baked,clamp(amount*1.62));
   }
   color.setXYZ(i,last.r,last.g,last.b);
  }
  color.needsUpdate=true;
 }
 function update(f,st){
  const serving=st.kind==='season'||st.kind==='serve';
  const batch=serving||st.kind==='heat';
  const spread=st.kind==='spread'?Math.sqrt(clamp(st.coverage)):1;
  // Rolling leaves a soft directional dent: the sheet is pressed down where
  // the pin last travelled and relaxes back as the stroke ends. Directional
  // input only exists for Shanghai's spread step; other cities keep the
  // plain coverage morph.
  const roll=st.kind==='spread'&&st.roll&&typeof st.roll.x==='number'&&typeof st.roll.z==='number'?st.roll:null;
  const rollAngle=roll?Math.atan2(roll.z,roll.x):0;
  const rollDepth=roll?clamp(roll.power||0):0;
  const relaxing=roll&&roll.power>0;
   let mask=0;
   for(let j=0;j<f.folds.length;j++)mask|=1<<f.folds[j];
  const key=mask*1000+Math.round(200*spread)+(batch?300:0)+(serving?300:0)+Math.round(rollDepth*24)*7+(roll?Math.round((rollAngle+Math.PI)*8):0);
  if(key!==prev||relaxing){
    prev=key;
    const closed=f.folds.length/6,parts=batch?4:1;
    const scale=batch?(serving?1:.773):1.53;
    g.setDrawRange(0,parts*cols*rows*6);
    for(let k=0;k<parts;k++){
     const place=bunPlaces[k],size=scale*(batch?place[2]:1);
     // One bun leans against its neighbour to show the crisp underside.
     const tilt=serving&&k===3?-1.40:0;
     const cs=Math.cos(tilt),sn=Math.sin(tilt);
     const x0=batch?place[0]*scale:0,z0=batch?place[1]*scale:0;
     let bottom=Infinity;
     const first=k*(rows+1)*(cols+1);
     for(let i=0;i<=cols;i++){
      const a=i/cols*turn,spun=a+place[3];
      let squeeze=0;
      for(let n=0;n<6;n++)if(mask&(1<<n))squeeze+=Math.exp(-5*(1-Math.cos(a-foldAngles[n])));
      const pinch=closed===1?1:smooth(squeeze*.89);
      // Shanghai only: the rim starts lumpy and rounds out as it is rolled.
      const rimRound=roll?1-spread*.72:0;
      const rimWave=rimRound*(.026*Math.cos(3*a+1.3)+.015*Math.sin(7*a+.4));
      for(let j=0;j<=rows;j++){
       const index=first+j*(cols+1)+i;
       const v=j/rows, neck=smooth((j-8)/8), taper=smooth((j-5)/9);
       const wave=spun*12+neck*(4.39+.65*Math.sin(2*spun))+.78*Math.sin(3*spun+.7)+.47*Math.cos(5*spun);
       const pleat=Math.sin(wave)+.34*Math.cos(2*wave+.91);
       const crease=Math.pow(.5+.5*Math.cos(wave+.92),3);
       const ridge=Math.min(1,bunRadius[j]*8)*taper*(.82+.19*Math.sin(4*spun)+.09*Math.cos(7*spun));
       const radius=bunRadius[j]*(1+.022*Math.cos(spun*3)+.014*Math.sin(7*spun)+rimWave*Math.pow(v,2.2))+
        ridge*(.028*pleat-.01*crease);
       const lift=bunY[j]+ridge*(.023*pleat+.012*Math.sin(5*spun)-.014*crease)+taper*.012*Math.cos(3*spun);
       const flat=(.435+.632*spread)*Math.pow(v,.78)*(1+.017*Math.cos(5*a)+rimWave*Math.pow(v,2.2)*.8);
       const pull=closed===1?1:pinch*smooth(v*1.8);
       const r=batch?radius*size:mix(flat,radius*size,pull);
       let h=batch?lift*size:mix(.059+.012*Math.cos(v*6)+(1-spread)*.29*(1-v*v),lift*1.27,pull);
       // Directional press: vertices under the pin's last path sit lower and
       // the surface there reads slightly darker, like compressed dough.
       let press=0;
       if(roll&&!batch){
        const along=Math.cos(a-rollAngle),across=Math.sin(a-rollAngle);
        press=rollDepth*Math.max(0,along)*Math.pow(v,1.4)*(.55+.45*Math.max(0,across));
        h-=press*.075;
       }
       const dx=r*Math.cos(a)+neck*pinch*.029*Math.cos(place[3]*4);
       const dz=r*Math.sin(a)+neck*pinch*.029*Math.sin(place[3]*4);
       const y=h*cs-dz*sn;
       const grainScale=batch?.91/size:.44;
       uv.setXY(index,.5+dx*grainScale,.5+dz*grainScale);
       bottom=Math.min(y,bottom);
       position.setXYZ(index,x0+dx,y,z0+dz*cs+h*sn+(tilt?.28:0));
       const toastNoise=.14*Math.cos(41*dx+26*dz)+.15*Math.sin(16*dz-32*dx)+.06*Math.sin(dx*55-dz*87);
       const proof=Math.sin(dx*23+1.7)*Math.cos(dz*19-1.2)*.5+Math.sin(dx*47-dz*31)*.28;
       const poreN=Math.sin(dx*131+dz*89)*Math.sin(dz*149-dx*61);
       toast[index]=batch?clamp(.817-5.64*bunY[j]+toastNoise+.17*Math.sin(j*.68)):0;
       const dark=pinch*(ridge*.55*crease+.05*neck+.30*smooth((j-17)/2)+.22*clamp(1-j/10))+.16*(1-v);
       // Fermentation bubbles are flattened away by rolling: their shading
       // fades with spread so the sheet visibly smooths out.
       const proofFade=roll?1-spread*.8:1;
       shade.copy(flour).lerp(fold,clamp(dark+press*.35)*.55)
        .multiplyScalar(1-.05*clamp((v-.93)*14)*(1-pinch)+proof*.035*proofFade+(poreN>.82?.028:0)*proofFade);
       shade.toArray(dough,index*3);
      }
     }
    const floor=batch&&!serving?0:.154;
    for(let i=first;i<first+(cols+1)*(rows+1);i++)position.setY(i,position.getY(i)+floor-(batch?bottom:0));
   }
   uv.needsUpdate=true;
   updateSkin(g);
   if(serving)surface.refresh();
   warmth=-1;
  }
  warm(f.cooked?1:st.heatPoint);
 }
 return {update,warm,height:surface.height};
}


// Three lanes are laid down flat on the steaming drawer. A left-to-right
// sweep curls each one in turn. The inner lap is compressed at both ends,
// the outer lap drapes over the individual pockets of mince.
function riceSheets(parent) {
 const cols=44,rows=40;
 const g=foodGrid(cols,rows,3);
 const sheet=foodMesh(parent,g,.42,{map:grain(false),side:T.DoubleSide});
 const {position,color}=g.attributes;
 const surface=foodSurface(sheet);
 const rice=new T.Color('#f6efe0'),shadow=new T.Color('#7d4f30'),pork=new T.Color('#b45f36');
 const soy=new T.Color('#813408'),tint=new T.Color();
 const dry=new Float32Array(color.count*3);
 let previous=-1,seasoning=-1,lastSauce=-1;
 function warm(t){
  const level=Math.round(clamp(t/.67)*16);
  if(level===seasoning)return;
  seasoning=level;
  sheet.material.color.setRGB(.95+.05*level/16,.886+.114*level/16,.78+.22*level/16);
  sheet.material.roughness=.52-.16*level/16;
 }
 function update(f,st){
  const spread=st.kind==='spread'?Math.sqrt(clamp(st.coverage)):1;
  const swipe=f.rolled?1:st.kind==='roll'?swipeFraction(st):0;
  let sauce=0;
  for(let i=0;i<f.drops.length;i++)if(f.drops[i].ingredient==='酱汁')sauce++;
  // Re-stamp the final surface even when the finger reached 100% before release.
  const key=Math.round(spread*130)+Math.round(swipe*160)*200+(f.rolled?40000:0);
  if(key!==previous){
   previous=key;
   for(let k=0;k<3;k++){
    const curl=smooth(swipe*1.58-.29*k),angle=k*1.63;
    const phase=k*.327+.28;
    for(let j=0;j<=rows;j++){
     const v=j/rows;
     const z=2*v-1;
     const edge=Math.pow(z,8);
     const t=(3.25+k*.13)*v+phase;
     const pocket=.5+.5*Math.cos(turn*t+.32*Math.cos(v*13+angle));
     const root=.025*Math.cos(v*7+angle)+.015*Math.sin(v*20+angle*2);
     const bulge=(.44+.56*pocket)*(1-.72*edge);
     for(let i=0;i<=cols;i++){
      const index=(k*(rows+1)+j)*(cols+1)+i;
      const u=i/cols,a=turn*(.176+1.646*u)+.21*Math.sin(15*v+angle+u*4)+.083*Math.cos(31*v-angle);
      const ridge=.51-.5*Math.cos(a);
      const lap=smooth(u*1.44),lip=smooth((u-.934)/.066);
      const wave=Math.sin(a*5+v*13+k)+.47*Math.cos(7*a-v*18+k);
      const ripple=.012*Math.cos(v*43+u*11)+.018*Math.sin(v*20+u*7+angle)+.009*wave;
      const progress=smooth((curl-.29*u)/.71);
      const skin=.978+.046*wave+.054*Math.sin(v*9+angle);
      const r=(.045+.232*lap-.006*edge+.023*pocket+.032*lip)*skin;
      const h=.029+.078*lap+.058*bulge+.012*lap*pocket;
      const rollX=(k-1)*.612+root-.032*z-r*Math.sin(a)-.032*lip;
      const rollY=.159+h*(1-Math.cos(a))+.048*(1-lap)+ripple*ridge-.038*edge*ridge-.014*lip;
      const rollZ=.841*z+.052*Math.cos(k*3.1)+.027*Math.sin(a+angle)*edge+.014*Math.sin(3*a+k);
      const flatX=(k-1.5+u)*.708*(.46+.54*spread)*(1-.22*(1-spread)*edge);
      const flatY=.182+.014*(1-spread)+.002*wave+.005*Math.cos(u*8+angle+v*11);
      const flatZ=z*(.46+.36*spread)*(1-.46*(1-spread)*Math.pow(Math.abs(k-1.5+u)/1.5,4));
      position.setXYZ(index,mix(flatX,rollX,progress),mix(flatY,Math.max(.155,rollY),progress),
       mix(flatZ+.01*Math.cos(6*u+k),rollZ,progress));
      // Opaque colour absorption avoids transparent sorting on WebGL 1.
      const under=clamp(.6+.4*Math.sin(phase+v*25)-Math.pow((Math.sin(a)-.31*Math.cos(v*15+k))*1.12,2));
      const show=clamp(.95*pocket+.21*under-.32*Math.pow(Math.sin(a)+.4*Math.cos(t*6),2));
      const seam=clamp((.88-lap)*.83+.45*(1-ridge)+.23*edge+.18*Math.max(0,-wave)+.09*Math.cos(24*v+k));
      tint.copy(rice).lerp(pork,progress*show*(.44+.56*under)*ridge)
       .lerp(shadow,progress*seam+(1-progress)*(.055+.03*wave))
       .multiplyScalar(1+.047*wave+progress*.1*lip);
      tint.toArray(dry,index*3);
      color.setXYZ(index,tint.r,tint.g,tint.b);
     }
    }
   }
   updateSkin(g);
   if(f.rolled)surface.refresh();
   lastSauce=-1;
  }
  if(f.rolled&&sauce!==lastSauce){
   lastSauce=sauce;
   const strength=clamp(sauce/3);
   for(let i=0;i<color.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const streak=.5+.5*Math.sin(12*z-4*x+1.14*Math.sin(6*x)+.41*Math.cos(16*z));
    const glaze=clamp(.49+.18*Math.cos(x*14+z*11)+.63*Math.pow(streak,4)-1.09*(y-.18));
    tint.fromArray(dry,i*3).lerp(soy,glaze*strength);
    color.setXYZ(i,tint.r,tint.g,tint.b);
   }
   color.needsUpdate=true;
  }
  warm(f.cooked?1:st.heatPoint);
 }
 return {update,warm,height:surface.height};
}

export function pastry(parent,bao){
 return bao?bunDough(parent):riceSheets(parent);
}
