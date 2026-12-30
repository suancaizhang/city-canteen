import * as T from 'three';
import {mapCities,mapBounds,mapExportBounds,mercator} from './map-cities.js';
import {paintTravelMap,paintTravelAtlas,paintCover} from './travel-map.js';

// The six entries correspond to the six existing pins. Palettes describe
// binding, middle distance and local accent. Each stop gets its own setting.
const places={
  changsha:  ['#274e4c','#73a48a','#d95635','maple','isle court gate pier hall lane'],
  zhangjiajie:['#224f56','#69a692','#db623e','fir','cliff cliff crag stream isle grotto'],
  hangzhou:  ['#155b60','#7eae96','#d55d49','willow','lake tower court lane gate stream'],
  xian:      ['#78392b','#d89159','#cb4026','cypress','gate bazaar wall tower lake ruins'],
  beijing:   ['#762c27','#c38352','#d74424','cypress','palace tower lane garden lake pier'],
  shanghai:  ['#203e58','#609b9e','#c74e3b','plane','hall quay skyline garden lane tower'],
  guangzhou: ['#145658','#52a18a','#e8543c','palm','gate court quay skyline hall crag'],
  chongqing: ['#633c37','#b37351','#ec4b2e','plane','hall cable quay pier metro bazaar'],
  wuhan:     ['#234e5c','#549e9d','#e65330','blossom','tower river garden quay hall lake'],
  chengdu:   ['#265443','#7d9e65','#cc4837','bamboo','hall bazaar garden court pier grove'],
  tianjin:   ['#215167','#5e9f9e','#df4227','plane','river gate bazaar quay church lake'],
  harbin:    ['#293958','#69a4c4','#da493a','snow','church lane ice grove frost glacier'],
  kashgar:   ['#14525e','#54a092','#d45836','poplar','tile bazaar wall terrace lake tile'],
  zibo:      ['#673831','#bf7650','#dc4526','maple','lane pier bazaar ruins court wall'],
  liuzhou:   ['#19524d','#68a688','#dc536a','blossom','crag garden pier court grotto stream'],
  shantou:   ['#164e60','#5aa6b0','#e05936','banyan','garden lane fort sea crag wall'],
  dali:      ['#27497b','#779cb4','#dd5438','fir','alpine lake lane grove pier sea'],
  haikou:    ['#0e5660','#55adb1','#f06334','palm','sea lane court quay garden beach']
};
const PI=Math.PI,TAU=PI*2;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const lerp=(a,b,t)=>a+(b-a)*t;
function grain(seed){return ()=>{seed=seed*16807%2147483647;return seed/2147483647;};}
function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function textureOf(c){
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

// Flat-shaded folded solids. All pieces that share a hinge are emitted into
// one buffer, including the tiny balusters, roof ridges and cut edges.
function paperBatch(){
  const pos=[],rgb=[],palette=new Map();
  function tri(color,a,b,c){
    let tint=palette.get(color);
    if(!tint){tint=new T.Color(color);palette.set(color,tint);}
    pos.push(...a,...b,...c);
    for(let i=0;i<3;i++)rgb.push(tint.r,tint.g,tint.b);
  }
  function quad(color,a,b,c,d){tri(color,a,b,c);tri(color,a,c,d);}
  function block(color,x,y,z,w,h,d){
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,t=y+h;
    const p=[l,t,f],q=[r,t,f],s=[r,t,b],v=[l,t,b];
    quad(color,p,q,s,v);
    quad(color,[l,y,f],[r,y,f],q,p);quad(color,[r,y,b],[l,y,b],v,s);
    quad(color,[r,y,f],[r,y,b],s,q);quad(color,[l,y,b],[l,y,f],p,v);
  }
  // Two paper rings joined by trapezoids. Different crown and foot widths
  // allow conical pines, pagoda roofs, boulders, folded pots and hulls.
  function tier(color,x,y,z,w,d,h,taper=0,n=7,lean=0){
    let last,tip;
    for(let i=0;i<=n;i++){
      const a=i*TAU/n,dx=Math.sin(a)*w,dz=Math.cos(a)*d;
      const b=[x+dx,y,z+dz],t=[x+dx*taper+lean,y+h,z+dz*taper];
      if(i){
        tri(color,last,b,t);
        if(taper){tri(color,last,t,tip);tri(color,tip,t,[x+lean,y+h,z]);}
      }
      last=b;tip=t;
    }
  }
  function mesh(parent,mat){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const m=new T.Mesh(geo,mat);parent.add(m);return m;
  }
  return {tri,quad,block,tier,mesh};
}

// Soft contact is drawn locally. No shadow-map pass and no texture readback
// during playback. The cutout, platform and moving detail share this shadow.
function shadowPatch(parent,material){
  const positions=[],colors=[];
  function lobe(x,z,w,d,alpha){
    const ink=new T.Color('#4c241c');
    for(let i=0;i<22;i++){
      const a=TAU*i/22,b=TAU*(i+1)/22;
      positions.push(x,0,z,x+w*Math.cos(a),0,z+d*Math.sin(a),x+w*Math.cos(b),0,z+d*Math.sin(b));
      for(const k of [alpha,0,0])colors.push(ink.r,ink.g,ink.b,k);
    }
  }
  lobe(.14,-.13,.88,.62,.52);lobe(.07,-.035,.79,.47,.68);
  lobe(0,.01,.69,.35,.81);lobe(.24,-.34,.53,.56,.24);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const mesh=new T.Mesh(g,material);parent.add(mesh);return mesh;
}

function buildStage(s,i,city,style,materials,low){
  const [deep,mid,accent,tree,kinds]=style,kind=kinds.split(' ')[i];
  const rng=grain(661+i*159+city.charCodeAt(0)*517);
  const cream='#ffefc1',paper='#ffefd3',gold='#f3ae43',ink='#263b45',wood='#855337';
  const wet=/^(lake|isle|stream|river|ice|sea|beach|pier|quay|fort|skyline|frost)$/.test(kind);
  const snow=tree==='snow',sea=kind==='sea'||kind==='beach',rocky=/^(cliff|alpine|grotto|crag|stream|wall|grove|isle)$/.test(kind);
  const front=paperBatch(),back=paperBatch(),land=paperBatch(),motion=paperBatch();
  const {block,tier,tri,quad}=front;
  const side=i%2?1:-1;
  const sand=city==='kashgar'||kind==='ruins',light= snow?'#dff3fb':sand?'#fac177':rocky?'#afc887':'#e6bf83';
  // In front of the hinge the folds are separated by visible steps. On
  // waterside stages a scalloped lap of paper forms the near shoreline.
  const rx=.585,rz=wet?.358:rocky?.311:.29;
  const shore=[];
  for(let j=0;j<24;j++){
    const a=j*TAU/24;
    const x=Math.sin(a),z=Math.cos(a);
    const scallop=wet?1+.057*Math.sin(a*5+i)+.039*Math.sin(a*8):rocky?1+.042*Math.sin(a*7+i):1;
    const power=wet?.9:rocky?.81:kind==='lane'||kind==='tile'?.4:.59;
    shore.push([rx*Math.sign(x)*Math.pow(Math.abs(x),power)*scallop,
      rz*Math.sign(z)*Math.pow(Math.abs(z),power)*scallop]);
  }
  function lamina(y,bottom,scale,top,edge){
    for(let j=0;j<shore.length;j++){
      const [u,v]=shore[j],[a,b]=shore[(j+1)%shore.length];
      const p=[u*scale,y,v*scale],q=[a*scale,y,b*scale];
      land.tri(top,p,q,[0,y,0]);land.quad(edge,[p[0],bottom,p[2]],[q[0],bottom,q[2]],q,p);
    }
  }
  const pool=snow?'#71b8cd':sea?'#219da6':city==='liuzhou'?'#42b5a1':'#429eab';
  lamina(.022,0,.978,deep,'#9e674b');
  lamina(.039,.022,1,cream,'#f7ddab');
  lamina(.055,.039,.96,wet?pool:light,wet?'#276c74':deep);
  if(wet){
    land.tier(snow?'#bde0ed':'#7cc9be',0,.055,0,.49,.266,.004,.99,19);
    land.tier(snow?'#a2cce1':'#459cac',.015,.06,-.01,.453,.21,.003,1,17);
    for(let j=0;j<(low?25:43);j++){
      const z=.036+rng()*.267,x=(rng()-.5)*.94*Math.sqrt(1-z*z/.1024);
      const a=.014+rng()*.067;
      land.tri(j%3?'#e7ffe2':'#f8cc71',[x-a,.065,z],[x+a,.065,z-.008],[x-a*.05,.065,z+.011]);
    }
  }else{
    land.block(snow?'#fff6e8':rocky?'#7aab77':sand?'#de8c51':'#bc7450',0,.055,0,.87,.011,.37);
    const terraced=kind!=='alpine'&&kind!=='grotto'&&kind!=='grove'&&kind!=='garden';
    if(terraced)for(let j=0;j<3;j++){
      land.block(snow?'#c5e2f0':cream,0,.056+j*.011,.235-j*.045,.42-.04*j,.012,.048);
    }
    if(terraced)for(let j=0;j<13;j++)land.block(j%2?'#f6d498':'#b6774a',(j-6)*.033,.0682,.238,.023,.001,.009);
  }
  land.block(wood,0,.064,-.007,.77,.028,.094);
  land.block(wet?'#e8d4a3':paper,0,.09,-.006,.81,.011,.105);
  land.block(wet?'#265e68':'#773e2e',0,.091,.048,.81,.007,.005);
  if(wet){
    // Slivers of reflected ink below the folded sill.
    for(let j=0;j<32;j++){
      const x=rng()*.65-.325,z=.047+.127*rng()*rng(),w=.015+rng()*.046;
      land.tri(j%4?mid:deep,[x-w,.066,z],[x+w,.066,z],[x-.012,.066,z+.016]);
    }
  }
  // Tangible hinges and narrow gold edging below the printed cutout.
  for(const sign of [-1,1]){
    land.block(gold,sign*.27,.098,.014,.069,.011,.087);
    land.tri(wood,[sign*.24,.095,-.11],[sign*.24,.095,.004],[sign*.24,.195,0]);
  }
  function foliage(x,y,z,r,col,lit) {
    tier(col,x,y-r*.55,z,r*.74,r*.59,r,.86,7);
    tier(lit,x-r*.08,y+r*.18,z,r*.71,r*.6,r*.62,.48,7,-r*.13);
  }
  function plant(x,z,h,species){
    const y=.061,stem=species==='palm'?.78:.64;
    const sign=x>0?1:-1;
    land.tier(wet?'#286f70':snow?'#87a8ae':'#987849',x+.012,.067,z-.006,.089,.058,.001,1,9);
    tier(wood,x,y,z,h*.051,h*.048,h*stem,.58,5,sign*h*.065);
    const u=x+sign*h*.065,v=y+h*stem;
    if(species==='palm'){
      for(let k=0;k<9;k++){
        const a=TAU*k/9,span=h*(.32+.13*Math.sin(k*2));
        const dx=Math.sin(a)*span,dz=Math.cos(a)*span;
        const tip=[u+dx,v+h*(k%2?-.07:.04),z+dz],base=[u,v,z];
        const ridge=[u+dx*.52,v+h*(k%2?.09:.19),z+dz*.52];
        for(const n of [-1,1]){
          const edge=[ridge[0]+n*dz*.22,ridge[1]-.046*h,ridge[2]-n*dx*.22];
          const c=n>0?'#76ae48':'#23775e';
          tri(c,base,ridge,edge);tri(c,edge,ridge,tip);
        }
      }
      for(let j=-1;j<=1;j++)tier(gold,u+j*h*.067,v-h*.08,z+h*.033,h*.047,h*.05,h*.09,.65,5);
    }else if(species==='fir'||species==='snow'||species==='cypress'){
      for(let l=0;l<3;l++){
        const r=h*(species==='cypress'?.16:.245)*(1-l*.17),top=y+h*(.16+l*.193);
        tier(l?'#3a8264':'#205d56',u,top,z,r,r*.74,h*.46,0,7);
        if(snow)tier('#e9f8fe',u,top+h*.077,z,r*.99,r*.73,h*.40,0,7);
      }
    }else if(species==='poplar'||species==='bamboo'){
      for(let k=-1;k<=1;k++){
        const px=u+k*h*.091;
        tier(k?'#6c973e':'#38855b',px,y+.25*h,z,h*.027,h*.03,h*.41,3.4,6,k*h*.034);
        tier(k?'#b9c953':'#88b753',px+k*h*.034,y+.66*h,z,h*.093,h*.09,h*(k?.24:.42),0,6);
      }
    }else{
      const pair=species==='maple'?['#b64328','#f19631']:species==='blossom'?['#c65366','#ffa6a6']:['#24705c','#86b343'];
      foliage(u,v,z,h*.32,pair[0],pair[1]);
      foliage(u-h*.17,v-h*.122,z+.022,h*.221,pair[0],pair[1]);
      foliage(u+h*.16,v-h*.078,z+.016,h*.202,pair[0],pair[1]);
      if(species==='willow'||species==='banyan')for(let j=0;j<8;j++){
        const ax=u+h*(j-3.5)*.085;
        tri(j%2?'#679e4e':'#2d7a4e',[ax,v,z+.04],[ax+h*.04,v,z+.04],[ax+h*.03,v-(.19+rng()*.23)*h,z+.058]);
      }
    }
  }
  function peak(x,z,w,h){
    const {tier,tri}=back;
    const light=snow||kind==='alpine'?'#86adbf':sand?'#e79a51':'#81a881';
    const dark=kind==='alpine'?'#446382':sand?'#a4613f':'#346c67';
    const off=w*(rng()-.5)*.62,top=[x+off,.06+h,z];
    const knee=[x-w*.13,.06+h*.36,z+w*.49],a=[x-w,.06,z],b=[x+w,.06,z],c=[x,.06,z+w*.61];
    tri(light,a,top,knee);tri(dark,knee,top,b);tri(dark,b,c,knee);tri('#639888',a,knee,c);
    if(snow||kind==='alpine'){
      tri(paper,top,[lerp(top[0],x-w,.43),.06+h*.57,z+.005],[lerp(top[0],x,.35),.06+h*.64,z+w*.33]);
      tri('#d1e4e8',top,[lerp(top[0],x,.35),.06+h*.64,z+w*.33],[lerp(top[0],x+w,.31),.06+h*.69,z+.008]);
    }else if(city==='liuzhou'||city==='zhangjiajie'){
      tier(dark,x,.06,z,w*.73,w*.46,h*.78,.55,7,off*.7);
      tier('#417759',x+off*.7,.048+h*.78,z,w*.53,w*.43,w*.33,.76,7);
      tier('#86b858',x+off*.7,.048+h*.78+w*.33,z,w*.49,w*.37,w*.23,.38,7);
    }
  }
  function house(x,z,w,h,style){
    const {tier,block}=back;
    const wall=style==='brick'?'#c96743':sand?'#d89153':'#ffe6ac';
    block(wall,x,.062,z,w,h,w*.69);
    const y=.062+h;
    block(deep,x,y,z,w*1.23,.012,w*.8);
    if(!sand)tier(style==='brick'?'#ad5134':deep,x,y+.011,z,w*.84,w*.58,w*.4,.38,4);
    block(snow?paper:gold,x,y+.01,z+.39*w,w*1.27,.008,.012);
    for(let j=0;j<3;j++)block(j===1?ink:deep,x+(j-1)*w*.263,y-h*.69,z+w*.35,.13*w,h*.48,.007);
  }
  function lamp(x,z,h){
    const y=.062;
    tier(ink,x,y,z,.016,.016,h,.59,6);
    tier(wood,x,y,z,.028,.028,.046,.8,6);
    tier(ink,x,y+h-.009,z,.033,.033,.024,.87,6);
    tier('#ffb739',x,y+h+.01,z,.025,.025,.052,1.27,6);
    tier('#fff5bb',x,y+h+.019,z,.026,.026,.029,1.16,6);
    tier(deep,x,y+h+.062,z,.044,.044,.041,0,6);
  }
  function pavilion(x,z,w){
    for(const n of [-1,1])block(accent,x+n*w*.33,.057,z,.013,w*.63,.018);
    block(accent,x,.06+w*.58,z,w,.013,w*.58);
    tier(deep,x,.06+w*.62,z,w*.82,w*.55,w*.31,.39,4);
    tier(gold,x,.06+w*.91,z,w*.37,w*.26,w*.38,0,4);
  }
  const h=Math.min(1.3,s.aspect);
  if(rocky||city==='dali'||city==='zhangjiajie'||city==='liuzhou'){
    for(let j=0;j<5;j++)peak((j-2)*.231,-.201,.105+rng()*.09,(.22+rng()*.31)*h);
  }else if(/^(skyline|quay|river|metro|hall)$/.test(kind)){
    const {block}=back;
    for(let j=0;j<8;j++){
      const x=(j-3.5)*.127,height=.16+rng()*.32*h;
      block(j%3===0?deep:mid,x,.063,-.17,.097,height,.108);
      for(let l=0;l<height-.019;l+=.043)block(j%3?cream:'#cbded6',x,.072+l,-.114,.069,.012,.005);
      if(j%3===2)block(ink,x,height,-.17,.011,.18,.01);
    }
  }else{
    for(let j=0;j<4;j++)house((j<2?-1:1)*(.355+j%2*.103),-.131,.113,.118+rng()*.149,city==='tianjin'||city==='harbin'?'brick':'');
  }
  plant(side*.468,-.042,Math.min(.53,(.32+.105*rng())*h),tree);
  plant(-side*.489,-.025,Math.min(.4,(.226+.109*rng())*h),tree);
  if(!low||kind==='grove')plant(side*.494,.059,.21*h,tree);
  for(const n of [-1,1]){
    for(let j=0;j<4;j++){
      const x=n*(.37+j*.037),z=.111-j*.013;
      const col=snow?'#e2f5ff':sand?'#d4a249':tree==='blossom'?'#fb9fa8':'#8db548';
      foliage(x,.075+rng()*.03,z,.036+rng()*.038,snow?'#6794a6':'#347855',col);
    }
  }

  // A foreground prop and a second independent hinge carry the local
  // movement. Small details sit outside the centre of the illustration.
  let motionType='birds';
  function lantern(x,y,z,r){
    tier('#963224',x,y-r,z,r*.58,r*.41,.79*r,1.67,8);
    tier('#e54321',x,y-.27*r,z,r,r*.7,1.04*r,.66,8);
    tier(gold,x,y+.77*r,z,r*.68,r*.45,.28*r,1,7);
    block(gold,x,y-1.74*r,z,.008,r*.84,.008);
    block('#ffad58',x-.33*r,y-r*.52,z+r*.62,.009,r*.94,.008);
  }
  function loom(x,z,width){
    for(const n of [-1,1])block(wood,x+n*width*.49,.059,z,.013,.199,.015);
    block(wood,x,.243,z,width*1.14,.012,.012);
    for(let j=0;j<11;j++){
      const a=x+width*(j/11-.5),b=a+width/11,ya=.116+.009*Math.cos(j*1.25),yb=.116+.009*Math.cos((j+1)*1.25);
      const za=z+.021*Math.cos(j*1.25),zb=z+.021*Math.cos((j+1)*1.25);
      const dye=city==='dali'?'#2b4f94':j%2?'#ab3826':'#db5525';
      quad(dye,[a,.25,z],[b,.25,z],[b,yb,zb],[a,ya,za]);
      quad(cream,[a,ya+.024,za+.004],[b,yb+.024,zb+.004],[b,yb+.033,zb+.004],[a,ya+.033,za+.004]);
      if(j%2)quad(cream,[a,.186,z+.016],[(a+b)/2,.201,z+.016],[b,.186,z+.016],[(a+b)/2,.171,z+.016]);
    }
  }
  function littleBridge(x,z,w,c){
    const n=11;
    for(let j=0;j<n;j++){
      const u=x+w*(j-n/2)/n,v=u+w/n;
      const a=.071+.056*Math.sin(j*PI/n),b=.071+.056*Math.sin((j+1)*PI/n);
      quad(c,[u,a,z-.042],[u,a,z+.042],[v,b,z+.042],[v,b,z-.042]);
      quad('#9b6041',[u,a,z+.042],[v,b,z+.042],[v,b-.015,z+.042],[u,a-.015,z+.042]);
      quad(c,[u,a+.023,z+.042],[v,b+.023,z+.042],[v,b+.032,z+.042],[u,a+.032,z+.042]);
      if(j%2===0)block(cream,u,a,z+.042,.009,.046,.01);
    }
  }
  function icedSpire(x,z,h,shade){
    block(shade,x,.071,z,.067,h,.051);
    tier('#bbf2ff',x,.071+h,z,.054,.044,.072,0,4);
    for(let j=.091;j<h+.07;j+=.043)block('#eaffff',x,j,z,.076,.012,.059);
  }

  // Set dressing is built into the foreground batch rather than pasted
  // over the landmark. Keep all identifying rooflines and gates clear.
  if(city==='dali'&&kind==='lane'){
    loom(-.319,.189,.226);
    for(let j=0;j<7;j++)tier(j%2?'#e7a330':gold,.197+j*.032,.068,.199,.014,.024,.076+rng()*.046,.33,5,.018);
  }else if(city==='kashgar'&&kind==='bazaar'){
    loom(.345,.162,.208);
    for(let j=0;j<3;j++){
      const x=-.39+j*.079;
      tier('#b96339',x,.066,.154,.038,.033,.066,.82,8);
      tier('#168b8e',x,.128,.154,.037,.034,.018,.89,8);
      tier('#e9ae62',x,.146,.154,.033,.031,.031,.52,8);
    }
  }else if(city==='harbin'&&kind==='lane'){
    lamp(-.323,.146,.26);lamp(.323,.146,.26);
    for(let j=0;j<5;j++)tier('#eaf8fd',-.395+j*.194,.061,.17,.059,.042,.029,.58,7);
  }else if(kind==='glacier'||kind==='frost'){
    for(let j=0;j<3;j++){
      icedSpire(-.406+j*.079,.129,.077+Math.sin(j*1.4)*.081,j%2?'#89bee5':'#8c96fa');
      icedSpire(.402-j*.078,.123,.061+Math.cos(j*.7)*.075,j%2?'#96e1ee':'#698bc1');
    }
  }else if(city==='zibo'&&kind==='bazaar'){
    block(ink,0,.089,.204,.328,.052,.083);
    for(let j=0;j<7;j++){
      const x=-.126+j*.041;
      block(cream,x,.134,.186,.011,.013,.189);
      for(let k=0;k<3;k++)block((k+j)%2?'#c74222':'#ffb432',x,.143,.142+.039*k,.034,.031,.036);
    }
    for(const x of [-.27,.27]){
      tier(wood,x,.066,.18,.054,.052,.061,1.12,8);
      tier('#f5c46b',x,.118,.18,.056,.049,.021,.92,8);
      for(let j=-1;j<=1;j++)tier('#78ac44',x+j*.026,.137,.18,.015,.016,.057,.31,5);
    }
  }else if((city==='zibo'&&kind==='lane')||((city==='tianjin'||city==='xian')&&kind==='bazaar')){
    for(const n of [-1,1]){
      block(wood,n*.433,.061,.139,.015,.266,.016);
      block(deep,n*.39,.315,.14,.141,.013,.018);
      lantern(n*.364,.255,.148,.048);
      block('#a34d2f',n*.321,.068,.17,.116,.053,.065);
      for(let j=0;j<3;j++)tier(j===2?gold:cream,n*(.277+j*.043),.119,.17,.019,.019,.024,.74,8);
    }
  }else if((kind==='grove'&&city==='dali')||(kind==='garden'&&(city==='liuzhou'||city==='shantou'))){
    land.tier('#31879c',0,.069,.19,.236,.087,.007,.97,15);
    land.tier('#72bfad',0,.076,.19,.196,.065,.004,.97,12);
    littleBridge(-.07,.15,.345,city==='dali'?cream:accent);
    for(let j=0;j<6;j++){
      const x=.122+j*.041,z=.194+rng()*.033;
      tier('#4b9666',x,.073,z,.031,.025,.011,1,6);
      if(j%2)tier('#ff91a2',x,.084,z,.014,.014,.026,1.25,6);
    }
  }else if(kind==='cliff'||kind==='crag'||kind==='grotto'||kind==='alpine'){
    for(let j=0;j<8;j++){
      const x=(j%2?1:-1)*(.214+Math.floor(j/2)*.068);
      tier('#678478',x,.062,.154,.047,.043,.043+rng()*.072,.61,6);
      if(city==='liuzhou'||city==='dali')for(let k=0;k<4;k++)tier(k%2?'#fc8893':'#f6bc75',x+rng()*.052-.026,.109,.206+rng()*.028,.012,.013,.023,.82,5);
    }
    if(kind==='alpine'||kind==='grotto'){
      land.tier('#35879b',0,.066,.192,.207,.081,.012,1,16);
      land.tier('#71c7c0',-.01,.078,.188,.157,.064,.005,1,13);
      for(let j=0;j<8;j++)land.block(cream,rng()*.19-.1,.085,.152+rng()*.073,.032+rng()*.04,.003,.007);
    }
  }else if(kind==='tile'||kind==='terrace'){
    for(const n of [-1,1]){
      for(let j=0;j<4;j++){
        block(deep,n*(.221+j*.044),.064,.178,.039,.039,.038);
        block(j%2?cream:gold,n*(.221+j*.044),.076,.199,.016,.016,.003);
      }
      tier('#a45534',n*.362,.111,.148,.029,.029,.071,1.4,8);
      tier('#f2bd6e',n*.362,.181,.148,.042,.042,.036,.58,8);
    }
    for(let j=0;j<5;j++){
      const x=-.104+j*.052;
      land.quad(j%2?deep:'#cc6036',[x-.022,.093,.21],[x,.093,.184],[x+.022,.093,.21],[x,.093,.236]);
    }
  }else if(kind==='fort'||kind==='wall'||kind==='ruins'){
    for(let j=-4;j<=4;j++){
      const x=j*.083,z=.17-Math.abs(j)*.009;
      if(Math.abs(j)<2)continue;
      block(sand?'#bf7d4c':'#94614b',x,.059,z,.086,.05,.052);
      block(cream,x,.107,z,.084,.009,.056);
      block(sand?'#e4a764':'#a47752',x,.115,z,.043,.028,.046);
    }
    if(kind==='wall')pavilion(.32,.123,.118);
  }else if(kind==='lane'||kind==='bazaar'){
    const x=side*.309;
    block('#8f4c32',x,.069,.131,.218,.072,.123);
    for(const n of [-1,1])block(wood,x+n*.089,.122,.139,.011,.113,.011);
    for(let j=0;j<7;j++){
      const a=x-.119+j*.034,b=a+.034,c=j%2?cream:accent;
      quad(c,[a,.233,.089],[b,.233,.089],[b,.187,.221],[a,.187,.221]);
      tri(c,[a,.187,.221],[b,.187,.221],[a+.017,.168,.221]);
      tier(j%3?gold:accent,a+.016,.139,.176,.016,.015,.026,.7,6);
    }
    lamp(-x,.136,.176);
  }else if(kind==='church'||kind==='hall'||kind==='gate'||kind==='palace'||kind==='tower'){
    for(const n of [-1,1]){
      lamp(.285*n,.15,.121);
      block(paper,.299*n,.067,.143,.203,.021,.025);
      for(let j=0;j<4;j++)block(cream,n*(.208+j*.058),.086,.143,.016,.039,.018);
      block(accent,.3*n,.118,.143,.205,.012,.022);
    }
  }else if(kind==='grove'||kind==='garden'||kind==='court'||kind==='isle'){
    if(city!=='haikou')pavilion(-side*.33,.123,.153);
    else plant(-side*.33,.13,.27,'palm');
    for(let j=0;j<9;j++){
      const a=(j-4)*.029;
      tier(j%3?'#448773':'#f79d92',side*(.288+a),.064,.165-.5*a,.024,.021,.049+rng()*.04,.75,6);
    }
  }else if(kind==='pier'||kind==='stream'||kind==='quay'||sea){
    for(let j=0;j<6;j++)block(j%2?'#bc7148':'#dda16a',-.33,.071,.066+j*.033,.162,.014,.029);
    for(const n of [-1,1])for(const z of [.078,.238])tier(wood,-.33+n*.073,.058,z,.014,.014,.075,1,5);
    if(!sea)lamp(-.397,.104,.105);
    if(kind==='beach'){
      tier('#f9d493',-.315,.066,.136,.192,.106,.012,.97,12);
      tier(wood,-.283,.076,.169,.007,.007,.135,1,6);
      for(let j=0;j<10;j++){
        const a=j*TAU/10,b=(j+1)*TAU/10;
        tri(j%2?accent:cream,[-.283,.272,.169],[-.283+.111*Math.cos(a),.209,.169+.111*Math.sin(a)],[-.283+.111*Math.cos(b),.209,.169+.111*Math.sin(b)]);
      }
    }
  }
  if(wet&&!snow){
    motionType='boat';
    const m=motion;
    m.tier(wood,0,0,0,.087,.022,.043,1.38,8);
    m.tier(cream,0,.038,0,.121,.031,.009,.95,8);
    for(let j=0;j<6;j++){
      const x=.067*Math.cos(j*1.5),z=.029+j*.009;
      m.tri(j%2?cream:'#26798a',[x-.045,-.004,z],[x+.029,-.004,z],[x+.007,-.004,z+.009]);
    }
    if(sea||kind==='lake'||kind==='skyline'){
      m.block(wood,0,.047,0,.008,.149,.008);
      m.tri(accent,[-.008,.194,0],[-.08,.055,0],[-.008,.055,.022]);
      m.tri(cream,[.009,.167,0],[.072,.057,0],[.009,.057,.015]);
    }else{
      m.block(deep,0,.042,0,.104,.039,.046);
      m.block(accent,0,.082,0,.122,.014,.056);
      for(let k=-1;k<=1;k++)m.block(gold,k*.034,.052,.024,.023,.02,.002);
    }
    for(const n of [-1,1])m.tri(cream,[.074,0,n*.016],[-.18,0,n*.053],[-.12,0,n*.052]);
  }else if(kind==='cable'||kind==='metro'){
    motionType='cable';
    for(const n of [-1,1])block(ink,.405*n,.055,.143,.009,.218,.012);
    block(ink,0,.271,.143,.819,.007,.005);
    motion.block(ink,0,.081,0,.013,.046,.011);
    motion.block(accent,0,0,0,.15,.098,.057);motion.block(ink,0,.094,0,.16,.009,.064);
    for(let j=-1;j<=1;j++)motion.block(cream,j*.045,.039,.03,.038,.043,.002);
  }else if(snow||tree==='blossom'||kind==='grove'){
    motionType='snow';
    for(let j=0;j<22;j++){
      const x=rng()*1.03-.515,y=rng()*.68*h,z=rng()*.22;
      const r=.009+rng()*.01;
      motion.quad(snow?'#fcffff':j%2?'#ffa4ae':'#ffdc95',[x-r,y,z],[x,y+r,z],[x+r,y,z],[x,y-r,z]);
    }
  }else if(kind==='bazaar'||kind==='gate'||kind==='tile'||kind==='garden'){
    motionType='kite';
    motion.tri(accent,[0,.097,0],[-.069,.029,0],[0,-.061,.013]);
    motion.tri(gold,[0,.097,0],[.069,.029,0],[0,-.061,.013]);
    motion.tri(accent,[0,-.052,0],[.012,-.067,0],[-.067,-.172,0]);
  }else{
    for(let j=0;j<3;j++){
      const x=(j-1)*.127,y=Math.sin(j*1.8)*.074;
      for(const n of [-1,1])motion.tri(deep,[x,y,0],[x+n*.060,y+.042,0],[x+n*.019,y+.036,.028]);
    }
  }
  const mount=s.mount;
  s.shadow=shadowPatch(mount,materials.shadow);
  s.deck=land.mesh(mount,materials.cardstock);
  s.front=front.mesh(mount,materials.cardstock);
  s.back=back.mesh(mount,materials.cardstock);
  s.moving=motion.mesh(mount,materials.cardstock);
  s.motion=motionType;s.side=side;
}

function animateProp(s,t,amount){
  const o=s.moving,age=t-s.t,phase=age*1.84;
  o.visible=amount>.12;
  if(!o.visible)return;
  o.scale.setScalar(amount);
  switch(s.motion){
    case 'boat':
      o.position.set(.073+.17*Math.sin(age*.78-1.63),.072+.006*Math.sin(phase*2),.205+.016*Math.cos(phase));
      o.rotation.z=.046*Math.sin(phase);break;
    case 'cable':
      o.position.set(.283*Math.sin(age*.89-1.6),.144,.145);break;
    case 'snow':
      o.position.set(.025*Math.sin(phase),s.aspect*.19+.07*Math.cos(age),.052);break;
    case 'kite':
      o.position.set(-s.side*(.449+.042*Math.sin(phase*.71)),s.aspect*1.08+.081+.038*Math.sin(phase),-.019);
      o.rotation.z=.2*Math.sin(phase)+.32*s.side;break;
    default:
      o.position.set(s.side*(.318+.092*Math.sin(age*.8)),s.aspect*1.08+.067+.035*Math.sin(phase),-.091);
      o.rotation.z=.12*Math.cos(phase);
  }
}

function makeDesk(scene,shadowMaterial){
  const c=canvas(1024,1024),ctx=c.getContext('2d'),rng=grain(72431);
  // An oblique patch of window light on walnut. Pores, plank joints and
  // knots share the same grain direction and stay put during the orbit.
  const light=ctx.createRadialGradient(463,462,22,520,495,349);
  light.addColorStop(0,'#c58854');light.addColorStop(.3,'#ad6741');
  light.addColorStop(.63,'#74402f');light.addColorStop(1,'#3c2425');
  ctx.fillStyle=light;ctx.fillRect(0,0,1024,1024);
  ctx.save();ctx.translate(512,512);ctx.rotate(-.41);
  for(let i=-8;i<9;i++){
    const y=i*64-20;
    ctx.fillStyle=i%3?'rgba(98,28,10,.09)':'rgba(251,208,126,.07)';
    ctx.fillRect(-580,y,1160,64);
    ctx.fillStyle='rgba(61,29,23,.38)';ctx.fillRect(-580,y,1160,1.2);
    ctx.fillStyle='rgba(255,215,150,.34)';ctx.fillRect(-580,y+1.2,1160,.68);
    for(let j=0;j<122;j++){
      const x=rng()*860-500,b=y+2+rng()*59,w=8+rng()*166,dy=Math.sin(b*.27)*4,thick=.4+rng()*rng()*2.9;
      ctx.fillStyle=j%3?'rgba(74,33,22,.14)':'rgba(255,209,149,.16)';
      ctx.beginPath();ctx.moveTo(x,b);
      ctx.bezierCurveTo(x+w*.33,b-dy,x+w*.79,b+dy,x+w,b);
      ctx.bezierCurveTo(x+w*.79,b+dy+thick,x+w*.33,b-dy+thick,x,b);ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();ctx.translate(511,511);ctx.rotate(.68);
  for(const offset of [-156,-38,91,219]){
    const penumbra=ctx.createLinearGradient(offset-21,0,offset+21,0);
    penumbra.addColorStop(0,'rgba(44,21,24,0)');penumbra.addColorStop(.56,'rgba(45,25,31,.19)');
    penumbra.addColorStop(1,'rgba(44,21,24,0)');
    ctx.fillStyle=penumbra;ctx.fillRect(offset-21,-550,42,1100);
  }
  ctx.restore();
  const desk=new T.Mesh(new T.PlaneGeometry(112,112),new T.MeshBasicMaterial({map:textureOf(c)}));
  desk.rotation.x=-PI/2;desk.position.y=-.071;scene.add(desk);
  // Project each folding leaf along the light direction. Only the 4 × 4
  // edge bands move; the large canvas never needs to be repainted.
  const g=new T.BufferGeometry(),index=[];
  const positions=new T.BufferAttribute(new Float32Array(4*16*3),3);
  const colors=new T.BufferAttribute(new Float32Array(4*16*4),4);
  g.setAttribute('position',positions);g.setAttribute('color',colors);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    const a=i*16+j*4+k;index.push(a,a+1,a+4,a+4,a+1,a+5);
  }
  g.setIndex(index);
  const cast=new T.Mesh(g,shadowMaterial);cast.frustumCulled=false;scene.add(cast);
  const ink=new T.Color('#351820');
  return function shadeDesk(panels,dx){
    for(let i=0;i<4;i++){
      const leaf=panels[i],a=leaf.rotation.z,co=Math.cos(a),si=Math.sin(a);
      const edge=co+si*.44>=0?1:-1;
      for(let j=0;j<16;j++){
        const col=j%4,row=Math.floor(j/4),x=col<2?0:6,z=row<2?-8:8;
        const y=leaf.position.y+x*si,blur=.36+.13*y,at=i*16+j;
        const front=col===0||col===3,side=row===0||row===3;
        positions.setXYZ(at,leaf.position.x+dx+x*co+y*.44+.055+(front?edge*(col?blur:-blur):0),
          -.067,z-y*.33-.04+(side?(row?blur:-blur):0));
        colors.setXYZW(at,ink.r,ink.g,ink.b,front||side?0:.75/(1+y*.42));
      }
    }
    positions.needsUpdate=colors.needsUpdate=true;
  };
}

function groundArt(ctx,stops) {
  const rng=grain(811);
  ctx.save();ctx.scale(ctx.canvas.width/960,ctx.canvas.height/640);
  const wash=ctx.createLinearGradient(30,0,930,640);
  wash.addColorStop(0,'rgba(255,237,177,.08)');wash.addColorStop(.46,'rgba(255,247,213,0)');
  wash.addColorStop(1,'rgba(140,79,39,.13)');ctx.fillStyle=wash;ctx.fillRect(0,0,960,640);
  ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();
  let x=0,y=0;
  stops.forEach((s,i)=>{
    const u=(s.x+12)*40,v=(s.z+8)*40;
    if(!i)ctx.moveTo(u,v);
    else{
      const length=Math.hypot(x-u,y-v),bend=(i%2?1:-1)*Math.min(.15,31/length);
      ctx.quadraticCurveTo((x+u)*.5+(y-v)*bend,(y+v)*.5+(u-x)*bend,u,v);
    }
    x=u;y=v;
  });
  ctx.lineWidth=6;ctx.strokeStyle='rgba(255,246,208,.88)';ctx.stroke();
  ctx.setLineDash([6,5]);ctx.lineWidth=3.1;ctx.strokeStyle='#ad3927';ctx.stroke();ctx.setLineDash([]);
  for(const s of stops){
    const x=(s.x+12)*40,y=(s.z+8)*40;
    for(const [r,c] of [[7,'#fff6d6'],[5,'#c8422c'],[2.1,'#ffdd82']]){
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=c;ctx.fill();
    }
  }
  ctx.strokeStyle='#fff1cf';ctx.lineWidth=12;ctx.strokeRect(0,0,960,640);
  for(let i=1;i<4;i++){
    const x=i*240,span=i===2?-17:17;
    const crease=ctx.createLinearGradient(x-span,0,x+span,0);
    crease.addColorStop(0,'rgba(92,51,25,0)');crease.addColorStop(.48,'rgba(92,51,25,.16)');
    crease.addColorStop(.52,'rgba(255,253,226,.5)');crease.addColorStop(1,'rgba(255,253,226,0)');
    ctx.fillStyle=crease;ctx.fillRect(x-17,0,34,640);
  }
  for(let i=0;i<6800;i++){
    ctx.fillStyle=i%2?'rgba(98,58,31,.11)':'rgba(255,255,241,.25)';
    ctx.fillRect(rng()*960,rng()*640,.5+rng()*2.3,.45+rng()*.75);
  }
  ctx.restore();
}

// Trace a small, shared alpha plate once at setup. Atlas padding never
// becomes a visible gap under a building. A strip along the silhouette
// samples the unprinted paper swatch in the same draw as the ink.
function cutCard(s,pixels,material){
  const column=[],row=s.asset%3*128,base=Math.floor(s.asset/3)*128;
  let xmin=128,xmax=0,ymin=128,ymax=0;
  for(let x=1;x<127;x++){
    let lo=128,hi=-1;
    for(let y=1;y<127;y++){
      if(pixels[((base+y)*384+row+x)*4+3]>125){lo=Math.min(lo,y);hi=y;}
    }
    if(hi<lo)continue;
    xmin=Math.min(xmin,x);xmax=x;ymin=Math.min(ymin,lo);ymax=Math.max(ymax,hi);
    column.push([x,lo,hi]);
  }
  if(xmax<=xmin||ymax<=ymin)throw Error('Empty city artwork');
  const w=xmax-xmin,h=ymax-ymin;
  s.aspect=Math.max(.57,Math.min(1.42,.925*h/w*s.h/s.w));
  const point=(x,y,z)=>[((x-xmin)/w-.5)*.925,(ymax-y)*s.aspect/h,z];
  const pos=[],uv=[],rgb=[];
  function add(x,y,z,side=false){
    pos.push(...point(x,y,z));
    if(side){
      uv.push(.003, .995);rgb.push(.93,.68,.41);
    }else{
      uv.push((x+row)/384,1-(y+base)/256);
      const k=1-y*.00135;
      rgb.push(k+.066,k+.034,k);
    }
  }
  const l=Math.max(3,xmin-2),r=Math.min(126,xmax+2),b=Math.min(126,ymax+2),t=Math.max(2,ymin-2);
  const outline=[[l,b],[r,b],[r,t],[r,t],[l,t],[l,b]];
  for(const [x,y] of outline)add(x,y,.008);
  // Reverse print catches the underside for the instant before the fold lifts.
  for(const [x,y] of outline)add(x,y,-.012);
  const boundary=column.map(c=>[c[0],c[2]]).concat(column.map(c=>[c[0],c[1]]).reverse());
  for(let j=0;j<boundary.length;j++){
    const a=boundary[j],b=boundary[(j+1)%boundary.length];
    if(Math.abs(b[0]-a[0])>2||Math.abs(b[1]-a[1])>13)continue;
    for(const [p,z] of [[a,.008],[b,.008],[b,-.012],[b,-.012],[a,-.012],[a,.008]])add(p[0],p[1],z,true);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const mesh=new T.Mesh(g,material);
  mesh.position.y=.102;
  return mesh;
}

// Separate the projected closing silhouettes in paper coordinates, once.
// Pins remain exact. Only very close stops open out on longer folding tabs.
function placeStops(stops,pitch){
  const sin=Math.sin(pitch),used=[];
  const group=stops.slice().sort((a,b)=>a.distance-b.distance);
  for(const s of group){
    const desired=Math.min(3.34,3.78/s.aspect);
    const ox=-s.z,oy=s.x*sin;
    let best=Infinity;
    for(const size of [desired,desired*.87,desired*.74]){
      const width=size*1.23,top=size*(s.aspect*.87+.19),bottom=size*.33;
      // Candidate positions touch a neighbour's edge or the preferred pin.
      const xs=[ox],ys=[oy];
      for(const other of used){
        xs.push(other.left-width*.5-.073,other.right+width*.5+.073);
        ys.push(other.top-bottom-.086,other.bottom+top+.086);
      }
      for(const u of xs)for(const v of ys){
        const x=Math.max(-7.83+width*.5,Math.min(7.83-width*.5,u));
        const y=Math.max(-11.7*sin+top,Math.min(11.7*sin-bottom,v));
        const rect={left:x-width*.5,right:x+width*.5,top:y-top,bottom:y+bottom};
        const cost=(x-ox)**2+(y-oy)**2+11*(desired-size)**2;
        if(cost>=best||used.some(b=>b.left<rect.right&&b.right>rect.left&&b.top<rect.bottom&&b.bottom>rect.top))continue;
        best=cost;s.extent=rect;s.endSize=size;
        s.dx=y/sin-s.x;s.dz=-x-s.z;
      }
    }
    if(!s.extent){
      s.endSize=1.47;s.dx=s.dz=0;
      s.extent={left:ox-.9,right:ox+.9,top:oy-1.7,bottom:oy+.45};
    }
    used.push(s.extent);
  }
}

function shrinkTexture(tex){
  if(tex.image.width<=1024&&tex.image.height<=1024)return;
  const small=canvas(1024,1024);
  small.getContext('2d').drawImage(tex.image,0,0,1024,1024);
  const old=tex.image;
  tex.dispose();tex.image=small;tex.needsUpdate=true;
  old.width=old.height=1;
}

export const stopTimes=[7,13,19,25,33,40];
export function stopAt(t){
 let index=0;
 for(let i=1;i<stopTimes.length;i++)if(t>=stopTimes[i]-2.2)index=i;
 return index;
}

export function createPaperScene(container,onError=()=>{},cityId='xian'){
  const I=window.CanteenI18n;
  const title=container.querySelector('.paper-title'),station=container.parentElement.querySelector('.paper-station');
  const config=mapCities[cityId]||mapCities.xian,style=places[cityId]||places.xian;
  const stops=config.stops.map((s,i)=>({...s,t:stopTimes[i]}));
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setSize(360,640,false);
  container.prepend(renderer.domElement);
  let initialized=false,disposed=false,low=!renderer.capabilities.isWebGL2,lastWidth=360,lastHeight=640;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,9/16,.195,156);
  scene.background=new T.Color('#43271f');
  const ambient=new T.HemisphereLight('#fff7eb','#efb888',1.98);
  const sun=new T.DirectionalLight('#ffe5bd',1.68);
  sun.position.set(-8,15,10);scene.add(ambient,sun);
  const root=new T.Group(),panels=[],pending=new Set(),textures=[],materials={
    cardstock:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    shadow:new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide}),
    binding:new T.MeshLambertMaterial({color:'#d1a373'}),
    tab:new T.MeshBasicMaterial({color:'#b34a35',side:T.DoubleSide})
  };
  materials.shadow.forceSinglePass=true;
  scene.add(root);
  const shadeDesk=makeDesk(scene,materials.shadow);
  const finalPitch=68*PI/180,halfFrame=Math.tan(camera.fov*PI/360)*camera.aspect*.947;
  const finalDistance=8/halfFrame+12*Math.cos(finalPitch);

  function loadImage(src){
    return new Promise((resolve,reject)=>{
      const image=new Image();
      const finish=(problem)=>{
        clearTimeout(timer);pending.delete(cancel);
        image.onload=image.onerror=null;
        if(problem)reject(Error(problem));else resolve(image);
      };
      const cancel=()=>{finish();image.removeAttribute('src');};
      const timer=setTimeout(()=>finish('地图素材读取超时'),12000);
      pending.add(cancel);
      image.onload=()=>finish();
      image.onerror=()=>finish('地图素材未能加载');
      image.src=typeof __BROWSER_PREVIEW__!=='undefined'&&__BROWSER_PREVIEW__&&window.CanteenMapAssets?
        (window.CanteenMapAssets[src]||src):src;
    });
  }
  function yieldDuringSetup(){
    return new Promise(resolve=>{
      const done=()=>{clearTimeout(timer);pending.delete(done);resolve();};
      const timer=setTimeout(done,0);pending.add(done);
    });
  }
  function sizeSheet(tex){
    textures.push(tex);
    if(low)shrinkTexture(tex);
    return tex;
  }
  function bindSheet(map){
    const print=new T.MeshLambertMaterial({map:sizeSheet(textureOf(map))});
    // Only the edge walls share a mesh with the cardboard back. Omitting
    // the two hidden faces prevents z-fighting even on 16-bit depth buffers.
    function backing(outside){
      const g=new T.BoxGeometry(6,.06,16),v=g.attributes.position,idx=g.index.array;
      const visible=[];
      for(let j=0;j<idx.length;j+=3){
        const a=idx[j],b=idx[j+1],c=idx[j+2];
        const flat=v.getY(a)===v.getY(b)&&v.getY(b)===v.getY(c);
        if(!flat||(!outside&&v.getY(a)<0))visible.push(a,b,c);
      }
      g.setIndex(visible);g.clearGroups();return g;
    }
    const board=backing(false);
    for(let i=0;i<4;i++){
      const leaf=new T.Group();panels.push(leaf);root.add(leaf);
      const base=new T.Mesh(i===3?backing(true):board,materials.binding);base.position.set(3,-.03,0);leaf.add(base);
      const g=new T.PlaneGeometry(6,16);
      const uv=g.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setX(k,(uv.getX(k)+i)*.25);
      const face=new T.Mesh(g,print);
      face.rotation.x=-PI/2;face.position.set(3,0,0);leaf.add(face);
    }
  }
  function bindCover(sample){
    const cover=canvas(512,1024);
    paintCover(cover.getContext('2d'),config,sample,style);
    const geo=new T.PlaneGeometry(6,16),uv=geo.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,1-uv.getX(j));
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:textureOf(cover),side:T.BackSide}));
    mesh.rotation.x=-PI/2;mesh.position.set(3,-.06,0);panels[3].add(mesh);
  }
  // The only dynamic geometry besides the small spark batch and the
  // opening shadow. Six ribbons share one draw and 24 vertices.
  let tabs,tabPositions,lastEnd=-1;
  function makeTabs(){
    const g=new T.BufferGeometry(),indices=[];
    tabPositions=new T.BufferAttribute(new Float32Array(6*4*3),3);
    g.setAttribute('position',tabPositions);
    for(let j=0;j<6;j++){
      const a=j*4;
      indices.push(a,a+1,a+2,a+2,a+1,a+3);
      const s=stops[j],length=Math.hypot(s.dx,s.dz);
      const w=length>.38?.032/length:0;
      s.tx=-s.dz*w;s.tz=s.dx*w;
      tabPositions.setXYZ(a,s.x+s.tx,.008,s.z+s.tz);
      tabPositions.setXYZ(a+1,s.x-s.tx,.008,s.z-s.tz);
    }
    g.setIndex(indices);
    tabs=new T.Mesh(g,materials.tab);tabs.frustumCulled=false;scene.add(tabs);
  }
  function pinToMap(){
    const geo=mapBounds(config);
    for(const s of stops){
      const [x,y]=mercator(s.lon,s.lat);
      s.x=(x-geo[0])/(geo[2]-geo[0])*24-12;
      s.z=(geo[3]-y)/(geo[3]-geo[1])*16-8;
    }
    for(const s of stops){
      s.distance=Math.min(...stops.filter(o=>o!==s).map(o=>Math.hypot(o.x-s.x,o.z-s.z)));
      s.size=Math.max(.63,Math.min(2.27,s.w*1.83,s.distance*.88));
    }
    for(let j=0;j<6;j++){
      const s=stops[j];
      for(let k=j+1;k<6;k++){
        const hero=stops[k],dz=s.z-hero.z;
        if(Math.abs(dz)<hero.size*3.81&&Math.abs(s.x-hero.x)<hero.size*.93+Math.abs(dz)*.34){
          s.tuckAt=hero.t;break;
        }
      }
    }
    return geo;
  }
  async function setup(){
    const geo=pinToMap();
    const assets=config.illustrated?[]:await Promise.all([
      loadImage('./assets/'+(config.map||cityId+'-map.jpg')),
      loadImage('./assets/'+(config.atlas||cityId+'-atlas.webp'))
    ]);
    if(disposed)return;
    await yieldDuringSetup();if(disposed)return;
    const map=canvas(low?1024:1536,1024),ctx=map.getContext('2d');
    if(!config.illustrated){
      const [a,b,d,e]=mapExportBounds(config),image=assets[0];
      const u=image.width/(d-a),v=image.height/(e-b);
      ctx.drawImage(image,(geo[0]-a)*u,(e-geo[3])*v,(geo[2]-geo[0])*u,(geo[3]-geo[1])*v,0,0,map.width,map.height);
      assets[0]=null;
    }
    paintTravelMap(ctx,cityId);
    groundArt(ctx,stops);
    bindSheet(map);
    await yieldDuringSetup();if(disposed)return;
    const sample=canvas(1536,1024),art=sample.getContext('2d');
    if(config.illustrated)paintTravelAtlas(art,cityId);
    else{
      // Match the hand-painted cards with a thin ivory keyline on the
      // original photographic cutouts. Keep the unaltered ink on top.
      const img=assets[1];
      for(let i=0;i<8;i++)art.drawImage(img,Math.round(Math.cos(i*PI/4)*7),Math.round(Math.sin(i*PI/4)*7),1536,1024);
      art.globalCompositeOperation='source-in';art.fillStyle='#fff3d7';art.fillRect(0,0,1536,1024);
      art.globalCompositeOperation='source-over';art.drawImage(img,0,0,1536,1024);
      assets[1]=null;
    }
    bindCover(sample);
    // Isolate the cells before mip generation. A bright pixel from the
    // adjoining cell used to leak into the sky over short silhouettes.
    for(let j=0;j<3;j++){
      art.clearRect(j*512,0,7,1024);art.clearRect(j*512+505,0,7,1024);
    }
    for(let j=0;j<2;j++){
      art.clearRect(0,j*512,1536,7);art.clearRect(0,j*512+505,1536,7);
    }
    const mask=canvas(384,256),m=mask.getContext('2d');
    m.drawImage(sample,0,0,384,256);
    const pixels=m.getImageData(0,0,384,256).data;
    mask.width=mask.height=1;
    art.fillStyle='#fffdf8';art.fillRect(0,0,11,11);
    materials.print=new T.MeshBasicMaterial({
      map:sizeSheet(textureOf(sample)),vertexColors:true,alphaTest:.44,side:T.DoubleSide
    });
    for(let i=0;i<6;i++){
      if(i%2===0){await yieldDuringSetup();if(disposed)return;}
      const s=stops[i],panel=Math.min(3,Math.floor((s.x+12)/6));
      s.pin=new T.Group();s.pin.position.set(s.x+12-panel*6,.012,s.z);panels[panel].add(s.pin);
      s.mount=new T.Group();s.pin.add(s.mount);
      s.card=cutCard(s,pixels,materials.print);s.mount.add(s.card);
      buildStage(s,i,cityId,style,materials,low);
    }
    placeStops(stops,finalPitch);makeTabs();
    if(!disposed){renderer.compile(scene,camera);initialized=true;}
  }

  // Draw the sparks as one batch. Their poses, like the folding mechanics,
  // are pure functions of the replay clock, including backwards seeks.
  const count=low?144:432,fire=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(count*3),3),color=new T.BufferAttribute(new Float32Array(count*3),3);
  fire.setAttribute('position',pos);fire.setAttribute('color',color);
  const sparks=new T.Points(fire,new T.PointsMaterial({size:.29,transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(sparks);sparks.frustumCulled=false;
  const glow=[new T.Color('#fecc78'),new T.Color('#ff8957'),new T.Color('#fff1b2')];
  const rays=[];
  for(let i=0;i<count;i++){
    const id=i%3,ray=Math.floor(i/9),a=ray*2.4+id;
    rays.push({id,tail:Math.floor(i/3)%3,x:Math.cos(a),y:Math.sin(a),speed:.92+(ray%4)*.19});
  }
  function finishLights(t){
    sparks.visible=t>50.4;
    if(!sparks.visible)return;
    const n=low?144:count;
    fire.setDrawRange(0,n);sparks.rotation.y=PI/2;
    sparks.material.opacity=.86*smooth((t-50.4)/1.4);
    for(let i=0;i<n;i++){
      const r=rays[i],age=t-50.4-r.id*.59,life=Math.max(0,age)%2.64;
      const dt=Math.max(0,life-r.tail*.064),reach=(1-Math.exp(-dt*1.47))*r.speed*2.04;
      const c=glow[r.id],k=(1-smooth((life-.6)/2))*(1-r.tail*.28)*smooth(age*16);
      pos.setXYZ(i,(r.id-1)*5.2+reach*r.x,3.4+reach*r.y*.45-dt*dt*.11,-13.63+(r.id%2? -1.7:0)-reach*r.y*.87+dt*dt*.35);
      color.setXYZ(i,c.r*k,c.g*k,c.b*k);
    }
    pos.needsUpdate=color.needsUpdate=true;
  }

  let lastFold=-1;
  function openBook(t){
    const fold=smooth((t-1.42)/4.31);
    if(fold===lastFold)return;
    lastFold=fold;
    const first=(PI-.019)*(1-smooth((t-1.42)/4.08));
    const last=(PI-.027)*(1-smooth((t-1.82)/3.91));
    let x=0,y=0,reach=0;
    for(let i=0;i<4;i++){
      const leaf=panels[i],a=i===1?first:i===3?last:0;
      leaf.position.set(x,y,0);leaf.rotation.z=a;
      x+=6*Math.cos(a);y+=6*Math.sin(a);
      if(i===1){
        // This hinge pivots on the *back* faces of two thicknesses.
        x+=.061*Math.sin(a);y+=.061*(1-Math.cos(a));
      }
      reach=Math.max(reach,x);
    }
    root.position.x=-reach/2;
    shadeDesk(panels,root.position.x);
  }

  const target=new T.Vector3(),prev=new T.Vector3(),eye=new T.Vector3();
  function aim(yaw,pitch,distance){
    const run=Math.cos(pitch)*distance;
    eye.set(run*Math.sin(yaw),distance*Math.sin(pitch),run*Math.cos(yaw)).add(target);
    camera.position.copy(eye);camera.lookAt(target);
  }
  function focus(point,s){
    point.set(s.x,(s.aspect*.48+.089)*s.size,s.z);
  }
  function stopYaw(q,j,t){return (j%2===0?1:-1)*(.41-.65*smooth((t-q.t-.63)/5.82));}
  function stopPitch(q,t){return .493+.081*Math.cos((t-q.t)*.68);}
  function stopDistance(q,t){return q.size*(3.79+Math.max(0,q.aspect-1)*.48+.32*(1-smooth((t-q.t)/4.1)));}
  function cameraShot(t,index,end,turn){
    const open=smooth((t-1.23)/4.39);
    let yaw=lerp(.094+.046*Math.sin(t),1.537,open),pitch=lerp(1.13,1.056,open)-.19*Math.sin(open*PI);
    let distance=lerp(28.1,51.76,open)+17*Math.sin(open*PI);
    target.set(0,.23*(1-open)+3.25*Math.sin(open*PI),0);
    if(t<5.94){aim(yaw,pitch,distance);return;}
    const s=stops[index],before=stops[Math.max(0,index-1)];

    const arrival=index?smooth((t-s.t+2.2)/3.22):smooth((t-5.94)/2.48);
    const arc=Math.sin(arrival*PI);
    if(index>0){
      focus(target,before);
      yaw=stopYaw(before,index-1,t);pitch=stopPitch(before,t);
      distance=stopDistance(before,t);
    }
    focus(prev,s);target.lerp(prev,arrival);
    const jump=Math.hypot(s.x-before.x,s.z-before.z);
    yaw=lerp(yaw,stopYaw(s,index,t),arrival);
    pitch=lerp(pitch,stopPitch(s,t),arrival)+arc*Math.min(.54,jump*.059);
    distance=lerp(distance,stopDistance(s,t),arrival)+arc*Math.min(9,jump*.77);
    if(end>0){
      const pull=smooth((t-46)/6.44);
      target.multiplyScalar(1-pull);
      yaw=lerp(yaw,PI/2,turn);pitch=lerp(pitch,finalPitch,end);
      distance=lerp(distance,finalDistance,pull)+Math.sin(pull*PI)*5;
    }
    aim(yaw,pitch,distance);
  }

  function lift(t,turn,end){
    tabs.visible=end>.035;
    for(let j=0;j<6;j++){
      const s=stops[j],next=stops[j+1],age=t-s.t;
      s.pin.visible=age>=0;s.raised=age>=2.06;
      if(!s.pin.visible)continue;
      const build=smooth(age/.86),raised=smooth((age-.19)/1.87);
      const advance=next?smooth((t-next.t+1.92)/2.68):0;
      // Fold the previous stops back towards their pins while travelling.
      // A stop directly behind the hero must retreat before its roof rises.
      const hide=s.tuckAt?smooth((t-s.tuckAt+1.89)/2.5):0;
      const recede=advance*(1-end);
      const scale=lerp(s.size*(1-.63*advance)*(1-.93*hide),s.endSize,end);
      s.mount.position.set(s.dx*end,0,s.dz*end);
      s.mount.rotation.y=turn*PI/2;
      s.mount.scale.setScalar(scale*(.002+.998*build));
      if(tabs.visible&&lastEnd!==end){
        const x=s.x+s.dx*end,z=s.z+s.dz*end;
        tabPositions.setXYZ(j*4+2,x+s.tx,.008,z+s.tz);
        tabPositions.setXYZ(j*4+3,x-s.tx,.008,z-s.tz);
      }
      // A paper spring accelerates slowly, straightens at the crest, then
      // settles. Re-open every tab together for the final top-down shot.
      const settle=.058*Math.sin(PI*smooth((age-1.65)/1.03));
      s.card.rotation.x=-PI/2*(1-raised)+settle-.81*end-.87*recede;
      s.front.scale.y=.005+.995*smooth((age-.61)/1.34);
      // The small buildings behind a card collapse before the hinge
      // sweeps through them. Their silhouettes cannot pierce the print.
      const background=smooth((age-1.52)/.69)*(1-smooth(advance*3))*(1-smooth(end*3));
      s.back.visible=background>.03;
      s.back.scale.y=.001+.999*background;
      s.shadow.scale.z=.72+.28*raised;
      animateProp(s,t,smooth((age-1.17)/1.14)*(1-.94*recede)*(1-.89*end));
    }
    if(tabs.visible&&lastEnd!==end)tabPositions.needsUpdate=true;
    lastEnd=end;
  }

  let captionIndex=-2,labelLocale=I.locale;
  function frame(t){
    if(disposed||!initialized)return;
    if(labelLocale!==I.locale){labelLocale=I.locale;captionIndex=-1;}
    const end=smooth((t-46)/7.75),turn=smooth((t-46.33)/7.45);
    const index=stopAt(t);
    openBook(t);lift(t,turn,end);cameraShot(t,index,end,turn);
    ambient.intensity=1.98-.18*end;sun.intensity=1.68-.29*end;
    sun.color.setRGB(1,.848-.16*end,.677-.119*end);
    finishLights(t);
    title.style.opacity=t<7?1-smooth((t-4)/2):smooth((t-51)/2);
    if(t>=6&&t<46){
      const s=stops[index];
      if(index!==captionIndex){
        station.innerHTML=I.locale==='en'?s.en:s.cn+'<small lang="en">'+s.en+'</small>';
        captionIndex=index;
      }
      station.style.opacity=String(Math.min(smooth(t-s.t+.5),1-smooth(t-45)));
    }else station.style.opacity='0';
    renderer.render(scene,camera);
  }
  function resize(w,h){
    lastWidth=w;lastHeight=h;
    const dpr=low?1:Math.min(window.devicePixelRatio||1,1.5);
    renderer.setSize(Math.max(1,Math.min(540,Math.round(w*dpr))),Math.max(1,Math.min(960,Math.round(h*dpr))),false);
  }
  function downgrade(){
    if(low||disposed)return;
    low=true;resize(lastWidth,lastHeight);
    textures.forEach(shrinkTexture);
  }
  function release(){
    const gs=new Set(),ms=new Set(Object.values(materials)),ts=new Set(textures);
    scene.traverse(o=>{
      if(o.geometry)gs.add(o.geometry);
      if(o.material)ms.add(o.material);
    });
    for(const m of ms)if(m.map)ts.add(m.map);
    for(const tex of ts){
      tex.dispose();
      if(tex.image&&tex.image.tagName==='CANVAS')tex.image.width=tex.image.height=1;
    }
    gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
    renderer.dispose();
    if(!renderer.getContext().isContextLost())renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    pending.forEach(cancel=>cancel());
    ready.then(release,release);
  }
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();if(!disposed)onError(I.text('地图画面已中断，请返回后重试。'));
  });
  renderer.debug.onShaderError=()=>onError(I.text('当前设备无法绘制地图，可返回小食堂。'));
  const ready=setup();
  return {ready,frame,resize,downgrade,dispose,inspect:()=>({
    city:cityId,cards:stops.filter(s=>s.card).length,raised:stops.filter(s=>s.raised).length,
    sheetCorners:[[-12,-8],[-12,8],[12,-8],[12,8]].map(([x,z])=>{
      const v=new T.Vector3(x,0,z).project(camera);return{x:v.x,y:v.y};
    }),
    low,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    memory:{...renderer.info.memory},buffer:{width:renderer.domElement.width,height:renderer.domElement.height}
  })};
}
