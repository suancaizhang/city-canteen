import * as T from 'three';
import {seasonIron} from './range.js';
import {butcherBlock} from './pan-craft.js';
import {surfaceHeight} from './prep-gestures.js';
import {foodGrid,foodMesh,foodSurface,marbledMeat,meatMaterial,pastry,swipeFraction} from './food-models.js';

export const cityDetails={
 beijing:{en:'BEIJING',heading:'胡同深处，酱香刚好。',note:'菜码切细，炸酱拌匀。<br>一碗面，吃出胡同里的踏实。',wall:'#8e8a7b',accent:'#803f31',source:'炸酱 · 菜码',heat:['开火煮面','捞面出锅','已捞面'],load:'取一勺炸酱'},
 shanghai:{en:'SHANGHAI',heading:'弄堂口，等一声滋啦。',note:'薄皮包住鲜汁，六褶收好口。<br>底子煎金黄，撒点芝麻香。',wall:'#817d70',accent:'#3c6251',source:'鲜肉馅',heat:['开火煎包','起锅装盘','已起锅'],load:'取一份面团'},
 guangzhou:{en:'GUANGZHOU',heading:'骑楼下，一碟热辣辣。',note:'米浆摊薄，馅料铺匀。<br>蒸透再卷，肠粉要滑。',wall:'#a7ae8f',accent:'#476955',source:'鲜肉馅',heat:['开火蒸粉','揭盖取粉','已蒸好'],load:'取一勺米浆'},
 chongqing:{en:'CHONGQING',heading:'山城早晨，一碗麻辣鲜香。',note:'底料调匀，三束面挑入碗。<br>麻辣看小票，拌匀才够味。',wall:'#8a7665',accent:'#913d2b',source:'漏勺里的面 · 三束',heat:['开火煮面','捞面出锅','已捞面'],load:'取一勺底料'},
 wuhan:{en:'WUHAN',heading:'江城过早，芝麻酱正香。',note:'面要筋道，芝麻酱要浓。<br>萝卜丁脆，趁热拌开。',wall:'#9b9b83',accent:'#75553b',source:'芝麻酱',heat:['开火掸面','捞面沥水','已捞面'],load:'取一勺芝麻酱'},
 chengdu:{en:'CHENGDU',heading:'玉林巷口，烟火正暖。',note:'碗底有味，面条有劲。<br>臊子要香，红油要亮。'},
 xian:{en:'XI’AN',heading:'城门口，咥一口长安。',note:'白吉馍要酥，腊汁肉要烂。<br>馍里夹满，趁热咥。'}
};

const tau=Math.PI*2;
const clamp=t=>Math.min(1,Math.max(0,t));
const noise=i=>{const x=Math.sin(i*47.213+5.371)*43758.545;return x-Math.floor(x);};
const tint=new T.Color();
const floor=.154;

// A slightly flared rim, recessed foot and painted glaze. The soft shadow
// under the batch stays visible even when the phone disables shadow maps.
function servingPlate(parent,bao){
 const shape=bao?1:.56;
 const rx=bao?1.316:1.285,rz=bao?1.316:1.105;
 const profile=[[0,.046],[.51,.046],[.52,.009],[.58,.009],[.6,.06],[.82,.084],
  [.945,.155],[.988,.19],[1,.223],[.986,.241],[.965,.242],[.956,.237],[.946,.229],
  [.923,.206],[.913,.199],[.902,.193],[.89,.187],[.822,floor],[0,floor]];
 const g=foodGrid(64,profile.length-1);
 const {position,color,uv}=g.attributes;
 const edge=new T.Color(bao?'#21535a':'#37679a'),celadon=new T.Color(bao?'#f4f3e6':'#e3edf4');
 const cv=document.createElement('canvas');cv.width=cv.height=256;
 const ctx=cv.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
 const shadow=(x,z,w,h)=>{
  ctx.save();ctx.translate(128+(x+.022)*128/rx,128+(z+.04)*128/rz);ctx.scale(w*128/rx,h*128/rz);
  const grad=ctx.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'rgba(84,39,13,.92)');grad.addColorStop(.63,'rgba(98,47,22,.51)');grad.addColorStop(1,'rgba(120,67,34,0)');
  ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
 };
 if(bao){
  for(const x of [-.46,.46])for(const z of [-.46,.46])shadow(x,z,.50,.50);
 }else{
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)shadow(.617*j,.485*i,.392,.552);
 }
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;
 function curve(x){return Math.sign(x)*Math.pow(Math.abs(x),shape);}
 for(let j=0;j<profile.length;j++)for(let i=0;i<=64;i++){
  const a=i/64*tau,idx=j*65+i,r=profile[j][0],x=r*curve(Math.cos(a)),z=r*curve(Math.sin(a));
  position.setXYZ(idx,x*rx,profile[j][1],z*rz);
  uv.setXY(idx,.5+x*.5,.5+z*.5);
  const ink=j===8||j===10?1:j===14?.88:j===12&&i%4===0?.86:0;
  tint.copy(celadon).lerp(edge,ink).multiplyScalar(j<6?.69:j===17?.83:1);
  color.setXYZ(idx,tint.r,tint.g,tint.b);
 }
 g.computeVertexNormals();
 return foodMesh(parent,g,.24,{map:tex});
}

// Smaller, irregular pieces with a muted lean/fat contrast. Shared braised
// meat geometry and pigments in the other cities keep their original API.
function porkBits(parent,helpers,count,raw,detail=0) {
 const g=raw||!detail?marbledMeat(1,raw,detail):new T.DodecahedronGeometry(1,0);
 if(!g.attributes.color)g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3));
 const {position,color}=g.attributes;
 const lean=new T.Color(raw?'#b75343':'#3a150b'),fat=new T.Color(raw?'#ed936e':'#985325');
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  const fleck=Math.sin(8*x+4*y+z)*Math.cos(y*8-z*6);
  const warp=.964+.18*fleck;
  // Flatten the cut faces instead of making round beads of mince.
  const norm=(Math.abs(x)**4+Math.abs(y)**4+Math.abs(z)**4)**-.25;
  position.setXYZ(i,x*warp*norm+.105*y,y*(.89+.25*x)*norm,z*(.95+.22*y)*norm+.15*x);
  tint.copy(lean).lerp(fat,clamp(.34+fleck*.87)).multiplyScalar(.84+.25*y);
  color.setXYZ(i,tint.r,tint.g,tint.b);
 }
 if(!raw){
  g.computeVertexNormals();
  if(detail){
   // Round the edges of the diced pork without extra bevel geometry.
   const n=g.attributes.normal,v=new T.Vector3(),r=new T.Vector3();
   for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(n,i).lerp(r.fromBufferAttribute(position,i).normalize(),.73).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
   }
  }
 }
 const bits=helpers.instances(g,meatMaterial(),count,parent);
 bits.material.roughness=raw?.48:detail?.316:.37;
 for(let i=0;i<count;i++){
  const shade=.59+.66*noise(i*3);
  bits.setColorAt(i,tint.setRGB(shade,shade*(.76+.39*noise(i)),shade*.92));
 }
 return bits;
}

function filling(parent,bao,helpers){
 const count=18;
 const pieces=porkBits(parent,helpers,count*3,true,1);
 const cooked=new T.Color('#bc9783');
 const rose=new T.Color('#b75343'),buff=new T.Color('#bc7950');
 const start=pieces.geometry.attributes.color.array.slice();
 let last=-1;
 function warm(t){
  const level=Math.round(clamp(t/.63)*20);
  if(level===last)return;
  last=level;
  const colors=pieces.geometry.attributes.color;
  for(let i=0;i<colors.count;i++){
   tint.fromArray(start,i*3);
   const pale=clamp((tint.r-rose.r)*1.67);
   tint.lerp(buff,level/20*.81).lerp(cooked,pale*.57*level/20);
   colors.setXYZ(i,tint.r,tint.g,tint.b);
  }
  colors.needsUpdate=true;
 }
 function update(f,st){
  const swipe=f.rolled?1:st.kind==='roll'?swipeFraction(st):0;
  pieces.visible=f.fillings.length>0&&f.folds.length!==6&&(!bao||st.kind!=='heat');
  if(!pieces.visible)return;
  warm(f.cooked?1:st.heatPoint);
  let n=0;
  for(let k=0;k<f.fillings.length;k++){
   const squeeze=bao?0:clamp((swipe*1.58-.29*k-.26)*2.4);
   if(squeeze===1){
    // Little paired cross sections are tucked *inside* the open ends.
    // The cooked pork remains visible where the two rice edges overlap.
    for(let end=-1;end<=1;end+=2)for(let i=0;i<5;i++){
     const x=(k-1)*.612+.047*(i-2)-end*.032+(end===1?.021:-.012);
     const z=end*(.777+.017*noise(i+2*k))+.052*Math.cos(k*3.1);
     helpers.setInstance(pieces,n++,x,.218+.021*noise(i+k),z,.058,.04,.052,2.7*i);
    }
    continue;
   }
   const p=f.fillings[k],alpha=k*2.094+.5;
   for(let i=0;i<count;i++){
    const idx=k*count+i,angle=idx*2.4,r=Math.sqrt((i+.5)/count);
    const size=(.63+.49*noise(idx*5))*(1-squeeze);
    const x=bao?.172*Math.cos(alpha)+.216*r*Math.cos(angle)+(p.x-180)*.00043:
     (k-1)*.701+.076*Math.sin(angle)+.027*Math.cos(i*.73)+squeeze*.05;
    const z=bao?.172*Math.sin(alpha)+.216*r*Math.sin(angle)+(p.y-145)*.0006:
     .076*(i-8.5)+.031*Math.cos(angle);
    const y=bao?.236+.118*(1-clamp((x*x+z*z)*6.2))+.042*noise(idx):
     .182+size*(.036+.031*noise(idx));
    helpers.setInstance(pieces,n++,x,y,z,(bao?.109:.079)*size,.061*size,(bao?.086:.099)*size,angle);
   }
  }
  pieces.count=n;pieces.instanceMatrix.needsUpdate=true;
 }
 return {update,warm};
}


// Chopped scallion tubes, tapered sesame, crisp julienne and folded leaves
// all have distinct silhouettes. Use one instanced mesh per actual ingredient.
function greensGeometry(lettuce){
 const g=foodGrid(6,9);
 const {position,color}=g.attributes;
 const stem=new T.Color('#cbe975'),rim=new T.Color(lettuce?'#3d942c':'#145526');
 for(let j=0;j<=9;j++)for(let i=0;i<=6;i++){
  const v=j/9,u=i/3-1,idx=j*7+i;
  const w=Math.sin(v*Math.PI*.99)*(.49+v)+.16;
  const frill=Math.sin(23*v+u*4);
  position.setXYZ(idx,u*w*(1+.114*frill),.31*u*u+.105*Math.cos(v*7)+v*(.47+.169*frill)+.14*(i===3),v*2-1);
  tint.copy(stem).lerp(rim,clamp((i===3?.115:.53)+v*.55+Math.abs(u)*.15)).multiplyScalar(.93+frill*.14);
  color.setXYZ(idx,tint.r,tint.g,tint.b);
 }
 g.computeVertexNormals();return g;
}

function julienne(cucumber) {
 const g=new T.BoxGeometry(2,2,2,1,1,4);
 const p=g.attributes.position;
 const col=new T.BufferAttribute(new Float32Array(p.count*3),3);
 const core=new T.Color(cucumber?'#bad85e':'#ffe5af'),skin=new T.Color(cucumber?'#266526':'#e65b25');
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i),x=p.getX(i);
  p.setXYZ(i,x*(1-.1*z*z)+.26*z*z,p.getY(i)-.73*z*z,z);
  tint.copy(core).lerp(skin,x>0?.97:.07);
  col.setXYZ(i,tint.r,tint.g,tint.b);
 }
 g.setAttribute('color',col);
 return g;
}

function garnishType(name){
 switch(name){
  case '芝麻':return {g:new T.IcosahedronGeometry(1,0),each:12,limit:68,tones:[0x23170f,0x43291e,0xf2b544,0x23190e]};
  case '葱花':{
   const profile=[[.73,-.44],[1,-.38],[1,.41],[.94,.49],[.54,.51],[.55,-.38],[.73,-.44]];
   const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(p[0],p[1])),7);
   const col=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
   for(let i=0;i<col.count;i++){
    const rim=i%7;
    col.setXYZ(i,rim===4?1:.58,rim===4?1:rim===5?.36:.75,rim===4?1:.65);
   }
   g.setAttribute('color',col);
   return {g,each:5,limit:30,tones:[0x84cb29,0x50a626,0x2e9328,0x98ce3c]};
  }
  case '黄瓜丝': case '萝卜丝':
   return {g:julienne(name==='黄瓜丝'),each:4,limit:24,tones:[0xfff7df,0xe2f5c7,0xfffffc]};
  case '青菜':case '生菜':
   return {g:greensGeometry(name==='生菜'),each:2,limit:9,tones:[0xfff8ce,0xd1f4ad,0xffffff]};
  case '萝卜丁':return {g:new T.BoxGeometry(2,2,2),each:6,limit:36,tones:[0xd57823,0xc05417,0xf3912c,0x9f3f0c]};
  case '辣椒':return {g:new T.IcosahedronGeometry(1,0),each:11,limit:63,tones:[0x9c1706,0xe41c05,0xd43d0b,0xf5a227,0xa50f04]};
 }
 return null;
}

// Draw the vinegar or soy only after the corresponding ingredient is used.
// No transparent planes: the dark centre gives way to a thin amber meniscus.
function dippingSauce(parent,bao) {
 if(bao){
  // The negative space between the four buns holds a small vinegar cup.
  const profile=[[0,0,0xcfc8b2],[.121,0,0x789893],[.171,.099,0xe8e2c9],[.173,.132,0x1b534d],
   [.164,.142,0x285c56],[.152,.14,0xfff4dc],[.142,.118,0xf5e6c4],[.137,.114,0xa45319],
   [.124,.11,0x572008],[.07,.109,0x3f1207],[0,.108,0x361208]];
  const g=foodGrid(32,profile.length-1);
  const {position,color}=g.attributes;
  for(let j=0;j<profile.length;j++)for(let i=0;i<=32;i++){
   const a=tau*i/32,idx=j*33+i,r=profile[j][0];
   position.setXYZ(idx,r*Math.cos(a),floor+profile[j][1],r*Math.sin(a));
   tint.setHex(profile[j][2]).multiplyScalar(j===8&&i>15&&i<21?1.97:1);
   color.setXYZ(idx,tint.r,tint.g,tint.b);
  }
  g.computeVertexNormals();
  const cup=foodMesh(parent,g,.22);
  cup.visible=false;
  return cup;
 }
 const g=foodGrid(48,4),{position,color}=g.attributes;
 const deep=new T.Color('#521906'),light=new T.Color('#91430c');
 for(let j=0;j<5;j++)for(let i=0;i<=48;i++){
  const a=-i/48*tau,idx=j*49+i;
  const radius=[0,.66,.92,.986,1][j]*(1+.045*Math.sin(a*5)+.029*Math.cos(a*7));
  const x=Math.cos(a),z=Math.sin(a);
  const w=.99*radius;
  position.setXYZ(idx,Math.sign(x)*Math.pow(Math.abs(x),.63)*w*1.057,
   floor+[.009,.011,.012,.009,.002][j],
   Math.sign(z)*Math.pow(Math.abs(z),.63)*w*.917);
  tint.copy(deep).lerp(light,j===4?1:j===3?.7:.17+.15*Math.sin(a*3+.3*j));
  color.setXYZ(idx,tint.r,tint.g,tint.b);
 }
 g.computeVertexNormals();
 const m=foodMesh(parent,g,.2);m.visible=m.castShadow=false;
 return m;
}

function toppings(parent,city,helpers,height) {
 const bao=city.art==='bao',roll=city.art==='roll';
 const sesame='芝麻',onion='葱花';
 const holder=new T.Object3D(),up=new T.Vector3(0,1,0),normal=new T.Vector3();
 const sets=city.addons.map(name=>{
  const type=garnishType(name);
  if(!type)return {name,pool:dippingSauce(parent,bao)};
  const material=new T.MeshStandardMaterial({roughness:.42,vertexColors:!!type.g.attributes.color,
   side:/生菜|青菜/.test(name)?T.DoubleSide:T.FrontSide});
  const m=helpers.instances(type.g,material,type.limit,parent);
  m.castShadow=false;
  m.name=name;
  for(let i=0;i<type.limit;i++)m.setColorAt(i,tint.setHex(type.tones[Math.floor(noise(i+8)*type.tones.length)]));
  return {name,m,...type};
 });
 let previous=-1,order;
 return f=>{
  if(f===order&&previous===f.drops.length)return;
  previous=f.drops.length;order=f;
  for(let slot=0;slot<sets.length;slot++){
   const entry=sets[slot],name=entry.name,m=entry.m;
   let count=0;
   for(let j=0;j<f.drops.length;j++)if(f.drops[j].ingredient===name)count++;
   if(entry.pool){
    entry.pool.visible=count>0;
    const scale=bao?1:Math.min(1,.59+.15*count);
    entry.pool.scale.set(scale,1,scale);
    continue;
   }
   const leaf=name==='生菜'||name==='青菜',strip=name==='黄瓜丝'||name==='萝卜丝';
   const target=Math.min(entry.limit,count*entry.each);
   m.visible=!!target;
   if(!target)continue;
   let n=0;
   for(let j=0;j<f.drops.length&&n<target;j++){
    const drop=f.drops[j];
    if(drop.ingredient!==name)continue;
    const dx=(drop.x-180)/100,dz=(drop.y-145)/65;
    for(let k=0;k<entry.each&&n<target;k++){
     const i=n+slot*31,a=i*2.39996,r=Math.sqrt(.125+.875*noise(i*3.7));
     const size=.8+.38*noise(i+17),spin=a*1.56;
     let x,z,sx,sy,sz,yaw=spin,burial=.63;
     if(bao){
      const bun=(n+slot)%4;
      const phi=2.67*Math.floor(n/4)+1.03*bun+slot*.78;
      x=(bun%2?.46:-.46)+.302*r*Math.cos(phi)+.079*dx;
      z=(bun<2?-.45:.45)+.273*r*Math.sin(phi)+.075*dz-(bun===3?.054:0);
     }else if(roll){
      const lane=n%3-1;
      x=lane*.613+.154*Math.cos(a)+dx*.074;
      z=.684*Math.sin(i*1.78+.67*lane)+dz*.121;
     }else{
      const spread=city.id==='beijing'?.61:.65;
      x=dx*.54+spread*r*Math.cos(a);
      z=dz*.55+spread*r*Math.sin(a);
      if(name==='萝卜丁'){x=dx*.46+.34*r*Math.cos(a)+.22;z=dz*.37+.35*r*Math.sin(a)-.18;}
      if(name==='辣椒'){x=dx*.48+.473*r*Math.cos(a)-.165;z=dz*.38+.41*r*Math.sin(a)+.12;}
      const shrink=Math.max(1,Math.sqrt(x*x+z*z)/.83);
      x/=shrink;z/=shrink;
     }
     if(strip){
      const side=name==='黄瓜丝'?1:-1;
      x=side*.45+.21*r*Math.cos(a)+.133*dx;z=-.27+.19*r*Math.sin(a)+.096*dz;
      sx=.027;sy=.025;sz=.26+.075*noise(i);yaw=.77*side+.39*(noise(i*3)-.5);burial=1+n*.116;
     }else if(leaf){
      if(roll){
       x=-.692+.176*Math.sin(i*1.24)+dx*.05;z=.185+.274*Math.cos(i*1.41)+dz*.07;
       yaw=.2+.84*Math.sin(i*1.24);
      }else{
       x=.43+.26*Math.cos(i*2)+dx*.08;z=-.32+.18*Math.sin(i*2.32)+dz*.08;
       yaw=.3+Math.sin(i*2.03);
      }
      sx=roll?.117:.151;sy=roll?.066:.093;sz=roll?.193:.26;burial=.014+n*.035;
     }else if(name===sesame){sx=.019;sy=.012;sz=.038;}
     else if(name===onion){sx=.043;sy=.047;sz=.036;burial=.47;}
     else if(name==='萝卜丁'){sx=.049;sy=.038;sz=.044;}
     else {sx=.049;sy=.023;sz=.036;}
     const span=strip||leaf?.083:.029,h=height(x,z);
     const maxSlope=leaf?.46:bao?1.64:roll?.97:.65;
     const gx=(height(x-span,z)-height(x+span,z))/(span*2);
     const gz=(height(x,z-span)-height(x,z+span))/(span*2);
     normal.set(gx,Math.max(1,Math.sqrt(gx*gx+gz*gz)/maxSlope),gz).normalize();
     holder.position.set(x,h+sy*burial*size,z);
     holder.quaternion.setFromUnitVectors(up,normal);
     holder.rotateY(yaw);
     if(name===onion||name==='萝卜丁')holder.rotateX((name===onion?.86:.37)*Math.sin(i*33));
     holder.scale.set(sx*size,sy*size,sz*size);
     holder.updateMatrix();m.setMatrixAt(n++,holder.matrix);
    }
   }
   m.count=n;m.instanceMatrix.needsUpdate=true;
  }
 };
}


// Sample the existing brush cells rather than drawing a sphere per hit.
// Both the colour of the strands and the depth of the sauce follow the hand.
function brushMask() {
 const cells=new Uint8Array(225);
 function paint(traces) {
  cells.fill(0);
  for(let i=0;i<traces.length;i++){
   const p=traces[i],x=Math.round((p.x-180)*.07725)+7,z=Math.round((p.y-145)*.118846)+7;
   cells[z*15+x]=1;
  }
 }
 function sample(x,z) {
  const u=Math.max(0,Math.min(13.999,7+7.5*x)),v=Math.max(0,Math.min(13.999,7+7.5*z));
  const i=u|0,j=v|0,k=j*15+i;
  return ((1-u+i)*cells[k]+(u-i)*cells[k+1])*(1-v+j)+
   ((1-u+i)*cells[k+15]+(u-i)*cells[k+16])*(v-j);
 }
 return {paint,sample};
}

// Tiny droplets are part of the liquid surface. Draw the emulsion once,
// not as geometry or translucent sprites over the noodles.
function oilFilm() {
 const cv=document.createElement('canvas');cv.width=cv.height=256;
 const c=cv.getContext('2d');
 c.fillStyle='#ffe7d2';c.fillRect(0,0,256,256);
 for(let i=0;i<1100;i++){
  const x=noise(i+42)*256,y=noise(i+673)*256;
  const r=.41+Math.pow(noise(i+113),5)*3.8;
  c.beginPath();c.arc(x,y,r,0,tau);
  c.fillStyle=i%3?'rgba(146,47,13,.39)':'rgba(255,232,151,.68)';c.fill();
  if(r>1.37){
   c.lineWidth=.79;
   c.strokeStyle='rgba(147,52,5,.53)';c.stroke();
   c.beginPath();c.arc(x,y,r*.85,3.29,4.74);c.strokeStyle='rgba(255,244,169,.88)';c.stroke();
  }
 }
 for(let i=0;i<360;i++){
  const t=noise(i+44),x=128+120*Math.sqrt(t)*Math.cos(i*2.4),y=128+120*Math.sqrt(t)*Math.sin(i*2.4);
  c.save();c.translate(x,y);c.rotate(i*.52);
  c.fillStyle=i%3?'#913411':'#fff6c5';
  c.globalAlpha=.48+.47*noise(i+314);
  c.fillRect(-1,-.5,.7+1.9*noise(i+779),.64+noise(i));c.restore();
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 return map;
}

function soup(parent,id,brush) {
 const spicy=id==='chongqing';
 const cols=spicy?68:49,rows=spicy?18:26;
 const g=foodGrid(cols,rows);
 const {position,color,uv}=g.attributes;
 const broth=foodMesh(parent,g,spicy?.27:.48,spicy?{map:oilFilm()}:{});
 broth.castShadow=false;
 const dark=new T.Color(spicy?'#711206':'#72421f'),bright=new T.Color(spicy?'#ef560b':'#dfac65');
 const uncooked=new T.Color(id==='beijing'?'#f4cf81':'#eb9a36');
 let previous=-1;
 return (cooked,count)=>{
  const key=count+(cooked?1000:0);
  broth.visible=cooked||spicy&&!!count;
  if(previous===key||!broth.visible)return;
  previous=key;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const idx=j*(cols+1)+i,a=-tau*i/cols,t=j/rows;
   const r=spicy?t*(cooked?1.115:1.015):t*(.96+.024*Math.sin(4*a-t*3)+.016*Math.cos(6*a+t*4));
   const x=r*Math.cos(a),z=r*Math.sin(a),mask=brush.sample(x,z);
   const cloud=Math.sin(11*x-7*z+1.8*Math.sin(13*z))+Math.cos(24*z+2*Math.sin(10*x));
   const oil=.48+.202*cloud+.089*Math.sin(43*x+z*39);
   const base=surfaceHeight(id,false,x,z+.65);
   if(spicy){
    const h=cooked?.688+.0028*cloud+.008*clamp((r-1)*10):base-.07+.101*mask+.001*cloud;
    position.setXYZ(idx,x,h,z);
    uv.setXY(idx,.5+.438*x,.5+.438*z);
    tint.copy(dark).lerp(bright,clamp(oil)).multiplyScalar(j===rows?.67:1);
   }else{
    // Submerged folds continue the colour of the exposed strands, so
    // an unseasoned serving never has sauce showing through the gaps.
    const ridge=j%2;
    const y=.631+.21*(1-r*r)+.037*ridge+.009*cloud-.028*(j===rows);
    position.setXYZ(idx,x,y,z);
    tint.copy(uncooked).lerp(dark,.23+.34*mask).multiplyScalar(.47+.39*ridge+.06*cloud);
   }
   color.setXYZ(idx,tint.r,tint.g,tint.b);
  }
  g.computeVertexNormals();position.needsUpdate=color.needsUpdate=uv.needsUpdate=true;
 };
}

// A lathed or radial grid repeats the centre vertex and the seam. Welding
// the lighting directions suppresses the pinwheel highlights in thick sauces.
function sauceNormals(g,columns,rows){
 g.computeVertexNormals();
 const n=g.attributes.normal;
 const axis=new T.Vector3(),other=new T.Vector3();
 for(let i=0;i<=columns;i++)axis.add(other.fromBufferAttribute(n,i));
 axis.normalize();
 for(let i=0;i<=columns;i++)n.setXYZ(i,axis.x,axis.y,axis.z);
 for(let j=1;j<=rows;j++){
  const i=j*(columns+1);
  axis.fromBufferAttribute(n,i).add(other.fromBufferAttribute(n,i+columns)).normalize();
  n.setXYZ(i,axis.x,axis.y,axis.z);n.setXYZ(i+columns,axis.x,axis.y,axis.z);
 }
 n.needsUpdate=true;
}

function beanPaste(parent,helpers,height,brush) {
 const g=foodGrid(48,9),{position,color}=g.attributes;
 const paste=foodMesh(parent,g,.285);
 const qty=63;
 const bits=porkBits(parent,helpers,qty,false,1);
 const dark=new T.Color('#270e06'),light=new T.Color('#7d320f');
 function spot(a,r){
  return r*(.577+.052*Math.sin(3*a)+.079*Math.cos(7*a)+.035*Math.sin(12*a));
 }
 function update(mixed,painted){
  paste.visible=bits.visible=painted;
  if(!painted)return;
  for(let j=0;j<=9;j++)for(let i=0;i<=48;i++){
   const idx=j*49+i,a=-tau*i/48,r=spot(a,j/9)*(1-.08*mixed);
   const x=-.097+r*Math.cos(a)*1.08,z=.09+r*Math.sin(a);
   const noise=Math.sin(x*32)*Math.cos(z*28)+.45*Math.sin(z*61+x*29);
   const h=.11*(1-j/9)+.025*noise-.015*mixed+.018;
   const y=Math.max(height(x,z),.941-.22*(x*x+z*z))+h-.096*(j===9)-.33*(1-brush.sample(x,z));
   position.setXYZ(idx,x,y,z);
   tint.copy(dark).lerp(light,clamp(.46+.29*noise));
   color.setXYZ(idx,tint.r,tint.g,tint.b);
  }
  sauceNormals(g,48,9);position.needsUpdate=color.needsUpdate=true;
  let n=0;
  for(let i=0;i<qty;i++){
   const a=i*2.39996+noise(i+51)*.331,d=Math.sqrt((i+.4)/qty);
   const r=spot(a,d)*(i>qty-9?1+.19*mixed:1-.154*mixed);
   const x=-.097+1.08*r*Math.cos(a),z=.09+r*Math.sin(a);
   if(brush.sample(x,z)<.53)continue;
   const s=.24+.81*noise(i*9);
   helpers.setInstance(bits,n++,x,Math.max(height(x,z),.941-.22*(x*x+z*z))+.095*(1-d)+.033+.021*noise(i)-.016*mixed,
    z,.072*s,.054*s,.064*s,a);
  }
  bits.count=n;bits.instanceMatrix.needsUpdate=true;
 }
 return update;
}

function sesamePaste(parent,height,brush) {
 // Sesame dressing settles between hot strands. Cache the topography once
 // and only change the visible meniscus as the player mixes the bowl.
 const cols=52,rows=12;
 const g=foodGrid(cols,rows),{position,color}=g.attributes;
 const sauce=foodMesh(parent,g,.401,{side:T.DoubleSide});
 const base=new T.Color('#74390f'),rim=new T.Color('#ecab59');
 const rest=new Float32Array(position.count),glaze=new Float32Array(position.count);
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const k=j*(cols+1)+i,t=j/rows,a=-i*tau/cols;
  const r=t*(.55+.101*Math.cos(3*a)+.081*Math.sin(5*a-.97)+.046*Math.cos(9*a)*t);
  const x=-.076+Math.cos(a)*r-.22*r*Math.sin(a);
  const z=.048+r*Math.sin(a)*.903;
  const fold=Math.cos(z*24+Math.sin(6*x)+x*7)*Math.sin(x*17-z*5);
  const mound=.908-.206*(x*x+z*z);
  const surface=height(x,z)*.43+.1425*(height(x+.05,z)+height(x-.05,z)+height(x,z-.05)+height(x,z+.05));
  rest[k]=mound*.35+Math.max(mound,surface)*.65+.004*fold;
  glaze[k]=.044*(1-t*t)+.006*fold+.008*Math.sin(z*31+x*7);
  position.setXYZ(k,x,rest[k],z);
  tint.copy(base).lerp(rim,.43+.14*fold+.13*Math.sin(15*z+6*x)-.17*t);
  color.setXYZ(k,tint.r,tint.g,tint.b);
 }
 color.needsUpdate=true;
 return (mixed,painted)=>{
  sauce.visible=painted&&mixed<.91;
  if(!sauce.visible)return;
  for(let k=0;k<position.count;k++){
   const wet=brush.sample(position.getX(k),position.getZ(k));
   const t=Math.floor(k/(cols+1))/rows;
   position.setY(k,rest[k]+glaze[k]*(1-mixed)+.014-mixed*.085-.235*(1-wet)-.091*t**6);
  }
  sauceNormals(g,cols,rows);position.needsUpdate=true;
 };
}

function noodleBowl(bowl,city,helpers,pale,wood){
 const id=city.id,beijing=id==='beijing',spicy=id==='chongqing';
 const vessel=new T.Group(),meal=new T.Group();
 bowl.add(vessel);vessel.add(meal);
 helpers.dish(vessel,1.2,.8,pale,false);
 const strands=helpers.makeNoodles(meal,0,.65,0,.99,beijing?25:30,false);
 strands.material.roughness=spicy?.42:.48;
 const surface=foodSurface(strands);
 surface.refresh();
 const height=(x,z)=>Math.max(spicy?.688:.681+.199*(1-x*x-z*z),surface.height(x,z));
 const brush=brushMask();
 const broth=soup(meal,id,brush);
 const dressing=beijing?beanPaste(meal,helpers,height,brush):spicy?null:sesamePaste(meal,height,brush);
 const garnish=toppings(meal,city,helpers,(x,z)=>{
  const r=Math.sqrt((x+.097)*(x+.097)+(z-.09)*(z-.09));
  return height(x,z)+(beijing?.151*clamp(1.22-r*2.14):spicy?0:.011);
 });
 const board=beijing?choppingBoard(bowl,helpers,wood):null;
 const {position,color}=strands.geometry.attributes;
 const raw=color.array.slice();
 // Occlusion from higher strands is retained on the no-shadow tier.
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i),y=.65+position.getY(i);
  const gap=.5*(height(x+.047,z+.023)+height(x-.034,z-.041))-y;
  const occlusion=1-.49*clamp((gap+.008)*9.4);
  raw[i*3]*=occlusion;raw[i*3+1]*=occlusion;raw[i*3+2]*=occlusion;
 }
 const pasta=new T.Color(beijing?'#ffdf99':spicy?'#fed77a':'#f3bc51');
 const coating=new T.Color(beijing?'#893d16':spicy?'#d3400e':'#bf6a1f');
 const drizzle=new Float32Array(position.count);
 let previous=-1,previousMix=-1,priorFood;
 function update(f,st){
  const cut=st.kind==='chop';
  vessel.visible=!cut;
  if(board)board(f.cuts.length,cut);
  const ready=f.cooked&&(!spicy||f.fillings.length>0);
  const portions=spicy?f.fillings.length:3;
  strands.visible=ready;
  meal.rotation.y=f.mixed*.402;
  if(spicy){
   strands.scale.set(.46+.18*portions,.43+.19*portions,.46+.18*portions);
   const span=strands.geometry.index.count;
   const visible=span*portions/3;
   strands.geometry.setDrawRange(span-visible,visible);
   strands.position.y=.638+.004*portions;
  }
  const n=f.traces.length,mixed=clamp(f.mixed/12.566);
  const changed=priorFood!==f||previous!==n;
  if(changed){
   priorFood=f;previous=n;
   brush.paint(f.traces);
   for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    drizzle[i]=brush.sample(x,z)*(.75+.22*Math.sin(13*x+3*Math.sin(7*z)));
   }
  }
  broth(f.cooked,n);
  if(changed||previousMix!==mixed){
   previousMix=mixed;
   if(dressing)dressing(mixed,n>0);
   // Multiplication by vertex colours is also used by the Chengdu host.
   strands.material.color.copy(pasta);
   const strength=n?(spicy?.41:beijing?.65:.48):0;
   for(let i=0;i<position.count;i++){
    const cling=clamp((.235-position.getY(i))*3.6);
    const ratio=drizzle[i]*strength*(1-.41*mixed)+.47*mixed+
      (spicy?.24*cling:n?.14*cling:0)+.06*mixed*Math.sin(position.getZ(i)*17+i*.09);
    tint.copy(pasta).lerp(coating,clamp(ratio));
    color.setXYZ(i,raw[i*3]*tint.r/pasta.r,raw[i*3+1]*tint.g/pasta.g,raw[i*3+2]*tint.b/pasta.b);
   }
   color.needsUpdate=true;
  }
  garnish(f);
 }
 return {update};
}


function boardMaterial(){
 const cv=document.createElement('canvas');cv.width=cv.height=512;
 const ctx=cv.getContext('2d');
 // End-grain-ish board: long streaks, knife scoring and a darker worn centre.
 ctx.fillStyle='#b57f45';ctx.fillRect(0,0,512,512);
 // Faint broad wear only; no centred radial spot (read as a filter blob).
 const worn=ctx.createRadialGradient(256,256,120,256,256,300);
 worn.addColorStop(0,'rgba(84,42,14,.10)');worn.addColorStop(1,'rgba(90,46,16,0)');
 ctx.fillStyle=worn;ctx.fillRect(0,0,512,512);
 for(let i=0;i<820;i++){
  const y=noise(i*1.7)*512;
  ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(190,y+6*Math.sin(y*.11),300,y-9,512,y+2.6);
  ctx.strokeStyle=i%3?'rgba(96,45,13,.13)':'rgba(255,214,156,.24)';
  ctx.lineWidth=.3+noise(2*i)*2.1;ctx.stroke();
 }
 for(let i=0;i<26;i++){
  const x=120+noise(i*4)*272,y=130+noise(i*3)*252;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+18+noise(i)*64,y-52*noise(i+37));
  ctx.strokeStyle='rgba(70,28,8,.30)';ctx.lineWidth=.8;ctx.stroke();
  ctx.strokeStyle='rgba(255,220,165,.20)';ctx.lineWidth=.5;
  ctx.beginPath();ctx.moveTo(x,y+1.4);ctx.lineTo(x+18+noise(i)*64,y-52*noise(i+37)+1.4);ctx.stroke();
 }
 ctx.strokeStyle='rgba(64,27,7,.20)';ctx.lineWidth=2;
 for(const r of [238,244]){ctx.beginPath();ctx.arc(256,256,r,0,tau);ctx.stroke();}
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshStandardMaterial({map,roughness:.82});
}
function cucumberMaterial(){
 // Matte waxy skin with a slight sheen; the cut face reads wet, not plastic.
 return new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0});
}

// Taper towards the blossom end. Separate bands on the cut face form a thin
// skin, watery ring, three seed chambers and a paler central pith.
function cucumberSkin(){
 const profile=[[0,-.5],[.069,-.49],[.125,-.466],[.155,-.43]];
 for(let j=0;j<=21;j++)profile.push([.17+.006*Math.cos(j*.37),-.39+j*.042]);
 profile.push([.172,.5],[.159,.5],[.139,.5],[.11,.5],[.082,.5],[.047,.5],[0,.5]);
 const sides=48;
 const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides);
 const pos=g.attributes.position, colors=[];
 const deep=new T.Color('#1d4a22'), celadon=new T.Color('#5f8a2e');
 for(let i=0;i<pos.count;i++){
   const row=i%profile.length,k=Math.floor(i/profile.length)%sides;
   const [r,y]=profile[row],a=k*tau/sides;
   const ridge=.5+.5*Math.cos(8*a+.52*Math.sin(y*6)+.9*Math.sin(a*3+y*11)+.5*noise(k*31+row*3));
   const seed=noise(k*417+row*8);
   const wart=row>2&&row<25&&seed>.894;
   const curved=r*(.969+.045*ridge+.023*seed)+(wart?.011:0);
   pos.setXYZ(i,curved*Math.sin(a)+.072*(.25-y*y),y,curved*Math.cos(a));
   if(row<26){
     const factor=.066+.43*ridge**2+.16*(y+.5)+.056*seed;
     tint.copy(deep).lerp(celadon,factor*factor).multiplyScalar(wart?1.35:.88+.18*seed);
   }else{
     const chamber=.5+.5*Math.cos(a*3);
     tint.set(row===26?'#79a844':row<29?'#dff0ac':'#cfe59a');
     if(row===29||row===30)tint.lerp(celadon,.62*chamber);
     if(chamber>.35&&row===29&&k%4===0)tint.set('#fff9ca');
   }
   colors.push(tint.r,tint.g,tint.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();
 return g;
}

// A split cucumber is always a preparation prop. Only the ticket-driven
// seasoning action transfers julienne to the finished bowl.
function choppingBoard(parent,helpers,wood){
 const {cylinder,mesh,instances,setInstance}=helpers;
 const board=new T.Group();parent.add(board);
 cylinder(1.275,1.25,.14,wood,0,.055,0,board,false);
 cylinder(1.24,1.25,.016,boardMaterial(),0,.128,0,board,false);
 const g=cucumberSkin();
 const cucumber=mesh(g,cucumberMaterial(),0,.309,0,board,false);
 cucumber.rotation.order='YXZ';cucumber.rotation.set(1.571,.91,0);
 const strips=instances(julienne(true),meatMaterial(),36,board);
 for(let i=0;i<36;i++){
  const row=i%9,layer=Math.floor(i/9);
  setInstance(strips,i,-.72+row*.061+layer*.017,.181+layer*.049,.27+.196*noise(i),.031,.028,.356+.065*noise(3*i),.48+.28*noise(i+9));
 }
 strips.instanceMatrix.needsUpdate=true;
 return (cuts,active)=>{
  board.visible=active;
  if(!active)return;
  cucumber.visible=cuts<6;
  cucumber.scale.y=1.54-.207*cuts;
  cucumber.position.set(.071*cuts,.309,-.112+.053*cuts);
  strips.count=cuts*6;
  strips.visible=cuts>0;
 };
}

function ironStove(city,helpers,pale,metal,dark){
 const {scene,mat,box,cylinder,torus,makeNoodles,dish}=helpers;
 const bao=city.art==='bao',roll=city.art==='roll';
 cylinder(.94,.94,.13,dark,-3,.3,-.7);
 const flame=torus(.82,.035,mat('#efac54'),-3,.26,-.7,scene,false);
 flame.visible=false;
 const iron=mat('#5a615d',.32,.52);
 if(!roll){
  for(const side of [-1,1]){
   const grip=torus(.158,.041,iron,-3+side*.965,bao?.535:.83,-.7);
   grip.scale.set(1.23,1.46,1);
   for(const edge of [-1,1])box(.21,.063,.065,iron,-3+side*.893,bao?.538:.826,-.7+edge*.152);
  }
 }
 if(bao){
  cylinder(.972,.875,.14,mat('#393b36',.42,.28),-3,.43,-.7);
  seasonIron(helpers,.927,.504);
  torus(.933,.039,iron,-3,.538,-.7);
 }else if(roll){
  box(2.36,.22,1.85,iron,-3,.478,-.7);
  for(let i=0;i<7;i++)box(2.22,.014,.034,dark,-3,.585,-1.46+i*.25);
  for(let i=0;i<2;i++)box(.047,.049,.14,iron,-3.29+i*.58,.473,.29);
  box(.66,.068,.059,mat('#a27148'),-3,.478,.361);
 }else{
  const pot=new T.Group();pot.position.set(-3,.38,-.7);scene.add(pot);
  dish(pot,.9,.65,metal);
  const water=foodGrid(34,8);
  const {position,color}=water.attributes;
  for(let j=0;j<=8;j++)for(let i=0;i<=34;i++){
   const a=-i*tau/34,r=j*.099,idx=j*35+i;
   const bubble=.5+.45*Math.sin(6*a+j*3);
   position.setXYZ(idx,r*Math.cos(a),.006*bubble,r*Math.sin(a));
   color.setXYZ(idx,.33+.25*bubble,.302+.25*bubble,.16+.204*bubble);
  }
  water.computeVertexNormals();
  const simmer=foodMesh(scene,water,.225);
  simmer.position.set(-3,.951,-.7);
  simmer.castShadow=false;
  makeNoodles(scene,-3,.936,-.7,.644,12,true);
 }
 return flame;
}

function ingredients(city,helpers,wood,dark,pale){
 const {scene,box,mat,cylinder,dish,makeNoodles,setInstance}=helpers;
 const raw=city.art!=='noodle',spicy=city.id==='chongqing',sesame=city.id==='wuhan';
 const rest=butcherBlock(scene);
 rest.scale.set(.652,.61,.718);rest.position.set(-3,0,1.5);
 const source=new T.Group();source.position.set(-3,.09,1.5);scene.add(source);
 dish(source,.653,.317,spicy?'#96938b':pale);
 if(spicy){
  const handle=box(.12,.091,.866,mat('#775139'),-.761,.375,-.39,source);
  handle.rotation.y=1.1;
  const noodles=makeNoodles(source,0,.27,0,.531,9,false);
  return f=>{
   const scale=1-f.fillings.length*.206;
   noodles.visible=f.fillings.length<3;noodles.scale.setScalar(scale);
  };
 }
 if(sesame){
  const g=foodGrid(36,12);
  const {position,color}=g.attributes;
  for(let j=0;j<=12;j++)for(let i=0;i<=36;i++){
   const idx=j*37+i,a=-i*tau/36,r=.541*j/12;
   const streak=.5+.5*Math.cos(39*r+a*2);
   position.setXYZ(idx,r*Math.cos(a),.245+.022*streak+.038*(1-j/12),r*Math.sin(a));
   tint.setRGB(.41+.35*streak,.139+.137*streak,.024+.049*streak);
   color.setXYZ(idx,tint.r,tint.g,tint.b);
  }
  g.computeVertexNormals();foodMesh(source,g,.31);
 }else{
  cylinder(.517,.481,.085,mat(raw?'#ae5440':'#60240d',.44),0,.226,0,source);
  const minced=porkBits(source,helpers,48,raw);
  minced.count=48;
  for(let i=0;i<48;i++){
   const a=i*2.4,r=.461*Math.sqrt(i/48),s=.78+.46*noise(i);
   setInstance(minced,i,Math.cos(a)*r,.273+.158*(1-r/.465)+.032*noise(3*i),Math.sin(a)*r,.123*s,.082*s,.101*s,a);
  }
  minced.instanceMatrix.needsUpdate=true;
 }
 return null;
}

function dimSum(bowl,city,helpers){
 const bao=city.art==='bao';
 const plate=servingPlate(bowl,bao);
 const skin=pastry(bowl,bao);
 const mince=filling(bowl,bao,helpers);
 const garnish=toppings(bowl,city,helpers,skin.height);
 const prep=new T.Group();bowl.add(prep);
 const {cylinder,mat,box}=helpers;
 if(bao){
  cylinder(1.287,1.265,.136,mat('#b47f4e'),0,.06,0,prep,false);
  cylinder(1.256,1.273,.026,boardMaterial(),0,.141,0,prep,false);
 }else{
  const metal=mat('#8b9a96',.3,.37),edge=mat('#b8c1ba',.28,.38);
  box(2.35,.115,1.864,metal,0,.095,0,prep,false);
  for(const side of [-1,1]){
   box(.047,.098,1.864,edge,side*1.164,.169,0,prep,false);
   box(2.313,.098,.046,edge,0,.169,side*.919,prep,false);
  }
 }
 function update(f,st){
  const serving=st.kind==='season'||st.kind==='serve';
  plate.visible=serving;
  prep.visible=!serving&&(!bao||st.kind!=='heat');
  bowl.rotation.y=serving?(bao?-.105:.227):0;
  skin.update(f,st);mince.update(f,st);garnish(f);
 }
 function warm(t){skin.warm(t);if(!bao)mince.warm(t);}
 return {update,warm};
}

function utensils(city,helpers,wood,metal){
 const {scene,cylinder,mesh,box,mat}=helpers;
 const tool=new T.Group(),ladle=new T.Group(),sticks=new T.Group();
 scene.add(tool);tool.add(ladle,sticks);
 const blade=mat(metal,.32,.46);
 const spoon=new T.Group();ladle.add(spoon);
 cylinder(.033,.047,.716,wood,0,.452,0,spoon,false);
 const pin=city.art==='bao'?new T.Group():null;
 const pinSpin=pin?new T.Group():null;
 if(pin){
  tool.add(pin);pin.add(pinSpin);
  const barrel=cylinder(.087,.087,.79,mat('#cc9153'),0,0,0,pinSpin,false);
  barrel.rotation.z=Math.PI/2;
  // A thin darker grain line along the barrel so its roll reads on camera.
  // The heading lives on the outer group and the spin on the inner one, so
  // the barrel keeps lying across the stroke while it turns.
  const grainStrip=cylinder(.089,.089,.72,mat('#a8743f'),0,0,0,pinSpin,false);
  grainStrip.rotation.z=Math.PI/2;
  grainStrip.scale.set(1,1,.28);
  grainStrip.position.set(0,.062,0);
  const shaft=cylinder(.042,.042,1.21,wood,0,0,0,pinSpin,false);
  shaft.rotation.z=Math.PI/2;
  pin.userData.barrel=barrel;
 }
 const scoop=mesh(new T.SphereGeometry(.172,12,6),blade,0,.061,0,spoon,false);
 scoop.scale.set(.94,.269,1.32);
 ladle.rotation.z=-.514;
 const knife=new T.Group(),chopsticks=new T.Group();sticks.add(knife,chopsticks);
 box(.52,.278,.032,blade,0,.159,0,knife,false);
 box(.54,.024,.038,mat('#e4e8dc',.26,.54),0,.023,0,knife,false);
 box(.094,.322,.088,wood,.153,.422,0,knife,false);
 for(const side of [-1,1]){
  const stick=cylinder(.04,.021,.89,wood,.054*side,.427,0,chopsticks,false);
  stick.rotation.z=-side*.053;
 }
 chopsticks.rotation.z=-.49;
 tool.userData={ladle,sticks,pin};tool.visible=false;
 function select(kind){
  if(pin){pin.visible=kind==='spread';spoon.visible=!pin.visible;}
  knife.visible=kind==='chop'||kind==='roll';
  chopsticks.visible=!knife.visible;
  knife.position.y=kind==='roll'?-.67:0;
  ladle.position.y=kind==='fill'||kind==='season'?(city.art==='noodle'?0:-.361):0;
 }
 // Shanghai rolling: orient the pin across the stroke and spin the barrel
 // around its long axis by travelled distance. The heading is written on the
 // outer group and the accumulated spin on the inner group, so the barrel
 // never swings away from the stroke direction. Returns false when the stroke
 // is too short to register, so the pin keeps its last heading.
 const pinAxis=new T.Vector3(1,0,0);
 function rollPin(dx,dz){
  if(!pin||!pin.visible)return false;
  const len=Math.hypot(dx,dz);
  if(len<.002)return false;
  pin.rotation.y=-Math.atan2(dz,dx)+Math.PI/2;
  pinSpin.rotateOnAxis(pinAxis,len/.087);
  return true;
 }
 return {tool,select,rollPin,pin};
}

export function buildCityKitchen(city,helpers){
 const {scene,torus}=helpers;
 const pale='#f4ecd2',wood='#b48252',dark='#334238',metal='#909e9a';
 const flame=ironStove(city,helpers,pale,metal,dark);
 const source=ingredients(city,helpers,wood,dark,pale);
 const bowl=new T.Group();bowl.position.set(0,0,.65);scene.add(bowl);
 const noodle=city.art==='noodle';
 const food=noodle?noodleBowl(bowl,city,helpers,pale,wood):dimSum(bowl,city,helpers);
 const {tool,select,rollPin,pin}=utensils(city,helpers,wood,metal);
 const guide=torus(1.27,.02,'#e2b566',0,.83,.65,scene,false);
 guide.castShadow=false;
 let time=0;
 const atmosphere={
  update(dt,{boiling}){
   time+=dt;
   if(boiling)flame.scale.setScalar(1+.035*Math.sin(time*.012));
  },
  inspect:()=>({time,steamParticles:0,lanternAngle:0,flames:1})
 };
 function update(s,st){
  if(st.kind==='heat'&&!noodle)bowl.position.set(-3,city.art==='roll'?.553:.512,-.7);
  else if(st.kind!=='serve')bowl.position.set(0,0,.65);
  select(st.kind);
  if(source)source(s.food);
  food.update(s.food,st);
 }
 return {bowl,tool,guide,flame,atmosphere,update,warm:food.warm,rollPin,pin};
}
