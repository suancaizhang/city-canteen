import * as T from 'three';

// An inward-facing pantry beyond the worktop, only visible from across the
// room. Unlike a solid box its near wall cannot get between a finger and the
// stove when the player orbits outside. Three walls share a single draw.
export function pantryWalls(scene,teal,dusk) {
  const sheet=document.createElement('canvas');
  sheet.width=1024;sheet.height=512;
  const pen=sheet.getContext('2d');
  const tau=Math.PI*2;
  const dark=dusk?'#251412':teal?'#252f27':'#442619';
  const wood=dusk?'#633425':teal?'#4d6152':'#78412a';
  const trim=dusk?'#955d3a':teal?'#79856d':'#b27644';
  const paint=(x,y,w,h,c)=>{
    pen.fillStyle=c;
    pen.fillRect(x,y,w,h);
  };
  const ellipse=(x,y,w,h,c)=>{
    pen.fillStyle=c;pen.beginPath();pen.ellipse(x,y,w,h,0,0,tau);pen.fill();
  };
  function shade(x,y,w,h,colors,across=false) {
    const g=pen.createLinearGradient(x,y,across?x+w:x,across?y:y+h);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    paint(x,y,w,h,g);
  }
  function spice(x,base,size,tone){
    pen.save();
    pen.translate(x,base);pen.scale(size,size);
    ellipse(2,0,28,3,'rgba(26,12,9,.62)');
    const g=pen.createLinearGradient(-24,0,25,0);
    for(const [t,c] of [[0,'#48372a'],[.22,tone],[.36,tone],[1,'#372b21']])g.addColorStop(t,c);
    pen.fillStyle=g;
    pen.beginPath();
    pen.moveTo(-14,0);pen.bezierCurveTo(-25,-8,-30,-33,-17,-38);
    pen.lineTo(-14,-40);pen.lineTo(-14,-45);pen.lineTo(14,-45);pen.lineTo(14,-40);
    pen.bezierCurveTo(31,-36,24,-11,14,0);pen.fill();
    paint(-16,-48,32,5,'#553726');paint(-14,-49,26,2,'#ae7142');
    paint(-5,-53,10,5,'#744832');paint(-16,-44,32,2,'#cb925c');
    ellipse(-14,-31,6,2,'rgba(255,241,207,.43)');
    pen.rotate(Math.PI/4);
    paint(-20,-20,11,11,'#a83928');
    paint(-18,-18,7,7,'#e3b671');
    pen.restore();
  }
  function china(x,base,count){
    ellipse(x+2,base,36,3,'rgba(26,12,9,.46)');
    for(let k=0;k<count;k++){
      const y=base-k*7;
      const g=pen.createLinearGradient(x-28,y,x+34,y);
      g.addColorStop(0,'#81735a');g.addColorStop(.28,'#fff1ce');
      g.addColorStop(.57,'#ded4b4');g.addColorStop(1,'#685c4c');
      pen.beginPath();pen.moveTo(x-32,y-16);
      pen.bezierCurveTo(x-18,y+6,x+18,y+6,x+32,y-16);
      pen.fillStyle=g;pen.fill();paint(x-31,y-15,62,2,'#47747b');
      paint(x-10,y-1,20,2,'#a79877');
    }
  }
  function bamboo(x,y,n) {
    ellipse(x,y-1,43,4,'rgba(34,21,14,.69)');
    for(let j=0;j<n;j++){
      const base=y-2-j*16;
      shade(x-40,base-16,80,16,['#97603b','#e4b16b','#916038','#724528'],true);
      paint(x-40,base-15,80,1,'#f3c479');paint(x-40,base-1,80,2,'#744629');
      for(let i=-1;i<2;i++)paint(x+i*26,base-12,1.7,9,'#90613a');
    }
    const top=y-16*n;
    paint(x-15,top-8,30,4,'#a56c3c');paint(x-40,top-5,80,4,'#c0894b');
  }
  paint(0,0,1024,512,dark);
  for(let i=0;i<5;i++){
    const x=8+202*i;
    shade(x,0,202,512,[wood,trim]);
    for(let j=0;j<7;j++){
      paint(x+27*j+10,0,1.4,512,'rgba(23,15,8,.28)');
      paint(x+27*j+12,0,1,512,'rgba(255,213,116,.12)');
    }
    paint(x+12,43,177,171,dark);
    shade(x+17,48,167,161,[trim,wood]);
    paint(x+24,52,153,149,wood);
    for(const base of [236,326,416,506]){
      paint(x,base-9,201,9,wood);
      paint(x,base-10,201,2,trim);
      shade(x,base,202,79,['rgba(21,10,9,.81)','rgba(32,19,14,.33)','rgba(49,24,15,.3)']);
    }
    const glazes=['#c78c47','#adb49e','#3c7268','#b15236','#e0c18b'];
    spice(x+43,316,.94,glazes[i]);spice(x+97,316,1.18,glazes[(i+3)%5]);
    spice(x+153,316,.8,glazes[(i+1)%5]);
    if(i%2){
      bamboo(x+61,406,3);china(x+148,406,6);
    }else{
      china(x+52,406,4);china(x+123,406,6);
    }
    for(let j=0;j<3;j++){
      const a=x+7+63*j;
      paint(a,426,58,64,dark);
      shade(a+2,428,54,60,[trim,wood]);
      paint(a+3,430,51,2,'rgba(255,198,126,.32)');
      ellipse(a+29,459,6,6,dark);
      ellipse(a+28,457,5,5,'#ad8448');
      ellipse(a+27,455,3,2,'#edc680');
    }
    paint(x-7,0,13,512,wood);paint(x-6,0,2,512,trim);
    paint(x+5,0,5,512,'rgba(31,18,17,.31)');
  }
  paint(0,494,1024,18,dark);
  shade(0,0,1024,512,['rgba(24,14,9,.86)','rgba(24,14,11,.07)','rgba(30,18,16,.38)']);
  const tex=new T.CanvasTexture(sheet);
  tex.colorSpace=T.SRGBColorSpace;
  const coords=[],uv=[],indices=[];
  const corners=[[7.98,-3.06],[7.98,7.9],[-7.98,7.9],[-7.98,-3.06]];
  for(let i=0;i<3;i++){
    const [x1,z1]=corners[i],[x2,z2]=corners[i+1],j=i*4;
    coords.push(x1,-.05,z1,x2,-.05,z2,x2,5.75,z2,x1,5.75,z1);
    const end=i===1?1:.77;
    uv.push(0,0,end,0,end,1,0,1);
    indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({map:tex,toneMapped:false})));
}
