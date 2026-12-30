import * as T from 'three';

// Fixtures occupy the same footprint under every camera. The top of a trivet
// is the zero plane of the moving saucepan, so there is no floating cookware.
const turn = Math.PI * 2;
function turned(h,points,x,y,z,segments=32,metal=0) {
  const curve = points.map(([r,v])=>new T.Vector2(r,v));
  const g = new T.LatheGeometry(curve,segments);
  const colors=[];
  points = points.map(([,,paint])=>new T.Color(paint));
  for(let i=0;i<g.attributes.position.count;i++){
    const a=turn*Math.floor(i/points.length)/segments;
    const shade=.96+.032*Math.cos(6*a)+.035*Math.sin(11*a);
    const tone=points[i%points.length];
    colors.push(tone.r*shade,tone.g*shade,tone.b*shade);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return h.mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:metal?.39:.74,metalness:metal}),x,y,z);
}

function trivet(h,level) {
  const {box,mat}=h;
  const iron=mat('#343536',.44,.43);
  turned(h,[
    [.033,0,'#191819'],[.868,0,'#333438'],[.897,.034,'#8c8573'],[.824,.05,'#4d514c'],
    [.774,.018,'#252525'],[.501,.015,'#181716'],[.49,.042,'#655d50'],
    [.42,.054,'#9b8050'],[.349,.046,'#333536'],[0,.04,'#1d2020']
  ],-3,.247,-.7,36,.42);
  for(let i=0;i<6;i++){
    const a=(i+.5)*turn/6;
    const thick=level-.278;
    box(.067,thick,.413,iron,-3+.673*Math.sin(a),level-.5*thick,-.7+.673*Math.cos(a)).rotation.y=a;
    box(.074,.013,.298,'#56514a',-3+.722*Math.sin(a),level-.007,-.7+.722*Math.cos(a)).rotation.y=a;
  }
  for(let i=0;i<24;i++){
    const a=i*turn/24;
    box(.036,.02,.085,'#272523',-3+.43*Math.sin(a),.297,-.7+.43*Math.cos(a)).rotation.y=a;
  }
}

function brazier(h,square) {
  const {box,mesh,mat}=h;
  const iron=mat('#493c33',.47,.37);
  if(square){
    box(2.086,.077,1.694,'#382421',-3,.273,-.7);
    for(const sign of [-1,1]){
      box(.074,.142,1.719,iron,-3+sign*1.013,.329,-.7);
      box(2.04,.115,.05,iron,-3,.316,-.7+sign*.835);
    }
  }else{
    turned(h,[
      [0,0,'#33241a'],[.79,.003,'#532e23'],[.933,.127,'#8c5032'],[.92,.145,'#cc965e'],
      [.84,.14,'#743e25'],[.813,.05,'#39261e'],[0,.033,'#241a19']
    ],-3,.25,-.7);
  }
  for(let i=-5;i<=5;i++){
    const x=i*.157;
    const span=square?1.623:Math.sqrt(.874*.874-x*x)*2;
    box(.023,.02,span,iron,-3+x,.39,-.7);
    for(let j=-2;j<=2;j++){
      const z=j*.279+.035*Math.sin(i*7+j);
      if(Math.abs(z)>span/2-.1)continue;
      const tone=['#423b36','#4f4038','#713c28','#2b2421','#8e5633'][(i*3+j*4+25)%5];
      const coal=mesh(new T.DodecahedronGeometry(1),mat(tone),-3+x+.04*Math.sin(j+i),.338,z-.7);
      coal.scale.set(.113,.05,.14);
      coal.rotation.y=i*1.42+j*.89;
    }
  }
}

// The enamel and bamboo on the two unheated counters replace the gas ring.
function basket(h,fruit) {
  const {mat,mesh}=h;
  const x=fruit?-3:-3.435, z=fruit?-.684:-.494;
  const size=fruit?1.05:.711;
  const basket=turned(h,[
    [0,0,'#674023'],[.761,0,'#603113'],[.932,.21,'#b57a39'],
    [1,.322,'#dba761'],[1,.374,'#f0c074'],[.953,.398,'#e9b768'],
    [.92,.36,'#a26432'],[.858,.23,'#ac702e'],[.715,.09,'#855124'],[0,.09,'#86502a']
  ],x,0,z,40);
  basket.scale.setScalar(size);
  for(let i=0;i<36;i++){
    const a=i*turn/36;
    const lath=mesh(new T.BoxGeometry(.046,.322,.014),mat('#efd098'),0,.205,.899,basket);
    lath.position.set(.905*Math.sin(a),.22,.905*Math.cos(a));
    lath.rotation.order='YXZ'; lath.rotation.set(.588,a,0);
  }
  for(const [y,r] of [[.19,.935],[.27,.985],[.36,1]]){
    mesh(new T.TorusGeometry(r,.013,4,36),mat('#8d5929'),0,y,0,basket).rotation.x=Math.PI/2;
  }
  if(fruit){
    // The seed, the pale copra ring and the fibrous inner shell sit at
    // different elevations. The cut face inclines towards the player.
    const shell=turned(h,[
      [0,0,'#52301b'],[.25,.024,'#653a1b'],[.431,.133,'#916031'],[.551,.399,'#764123'],
      [.537,.486,'#60301d'],[.498,.502,'#b97f45'],[.48,.51,'#fbebc7'],
      [.372,.509,'#fffbeb'],[.35,.455,'#f0e5c5'],[.286,.291,'#d6bc92'],[.24,.27,'#c69764'],
      [.21,.287,'#e3e1bc'],[0,.286,'#c3cdaa']
    ],-2.681,.181,-.365);
    shell.rotation.set(.441,.32,.141);
    for(let i=0;i<40;i++){
      const a=i*turn/40, shade=['#643a21','#a56b41','#875531','#542d18'][i%4];
      const fibre=mesh(new T.BoxGeometry(.017,.26,.013),mat(shade),.501*Math.sin(a),.271,.501*Math.cos(a),shell);
      fibre.rotation.order='YXZ';fibre.rotation.set(.405,a,.09*Math.sin(i*3));
    }
    for(let i=0;i<2;i++){
      const coconut=turned(h,[
        [0,0,'#66501b'],[.355,.124,'#839238'],[.51,.457,'#899a32'],[.407,.798,'#b0b744'],
        [.267,.938,'#d9cd62'],[.162,.935,'#76611c'],[.07,.967,'#626121'],[0,.961,'#715c25']
      ],i?-3.481:-2.946,.131,i?-.704:-1.112,14);
      coconut.rotation.set(i?.246:-.321,.786*i,i?.24:-.216);
    }
  }else{
    const geometry=new T.SphereGeometry(1,14,9);
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const squeeze=1-p.getY(i)*.088;
      p.setXYZ(i,p.getX(i)*squeeze,p.getY(i),p.getZ(i)*squeeze);
    }
    geometry.computeVertexNormals();
    for(let i=0;i<7;i++){
      const a=i*turn/6;
      const r=i===6?0:.389;
      const egg=mesh(geometry,mat(['#d69758','#efc593','#cc8750','#efc18c'][i%4],.6),
        x+r*Math.sin(a),.306+(i===6?.114:0),z+r*Math.cos(a));
      egg.scale.set(.197,.256,.195);egg.rotation.set(.45*Math.cos(i*2),a,.24+.429*Math.sin(i*4));
    }
    const crock=turned(h,[
      [0,0,'#40291b'],[.377,0,'#6e3821'],[.531,.111,'#ad5323'],[.524,.536,'#7c2e1d'],
      [.553,.554,'#daaf62'],[.542,.621,'#c89753'],[.48,.625,'#8b4b27'],[.449,.503,'#79361c'],
      [.434,.446,'#e4b96b'],[.391,.442,'#edd88a'],[0,.434,'#ddbb67']
    ],-2.474,0,-1.182);
    const spoon=mesh(new T.CylinderGeometry(.043,.024,.816,10),mat('#96542c'),.031,.724,-.058,crock);
    spoon.rotation.z=.53;
  }
}

export function equipment(city,h) {
  if(city==='tianjin'||city==='haikou')basket(h,city==='haikou');
  else if(city==='zibo'||city==='dali')brazier(h,city==='zibo');
  else if(city==='kashgar'){
    turned(h,[[0,0,'#2c1c19'],[1.07,0,'#422826'],[1.059,.145,'#a6653d'],[0,.145,'#673122']],-3,.255,-.7);
  }else if(/harbin|liuzhou|shantou|hangzhou|changsha/.test(city)){
    trivet(h,/hangzhou|changsha/.test(city)?.33:.4);
  }
}

// Wipe marks in a seasoned pan are drawn into the iron. The centre takes a
// thinner layer of oil and the lip retains dark, irregular baked-on specks.
export function seasonIron(h,r,y,flat=false){
 const cv=document.createElement('canvas');cv.width=cv.height=256;
 const pen=cv.getContext('2d');
 const g=pen.createRadialGradient(109,74,13,128,128,129);
 for(const [stop,color] of [[0,'#655844'],[.4,'#453e34'],[.84,'#37312b'],[1,'#221b18']])g.addColorStop(stop,color);
 pen.fillStyle=g;pen.fillRect(0,0,256,256);
 for(let j=0;j<128;j++){
   const a=j*2.39;
   pen.strokeStyle=j%3?'rgba(232,203,143,.133)':'rgba(17,11,9,.17)';
   pen.lineWidth=.5+(j%5)*.25;
   pen.beginPath();pen.arc(121+Math.sin(j)*13,127+Math.sin(j*.16)*8,3+j,a,a+.36+.96*Math.cos(j)**2);pen.stroke();
   const x=128+Math.cos(a)*(107+j%21),z=128+Math.sin(a)*(107+j%21);
   pen.fillStyle=j%3?'rgba(35,19,6,.72)':'rgba(207,155,63,.49)';
   pen.beginPath();pen.ellipse(x,z,1+j%3,.61,a*.28,0,Math.PI*2);pen.fill();
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshStandardMaterial({map,roughness:flat?.56:.36,metalness:.22});
 const oil=h.mesh(new T.CircleGeometry(r,48),mat,-3,y,-.7);
 oil.rotation.x=-Math.PI/2;oil.castShadow=false;
}
