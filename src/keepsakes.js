import * as T from 'three';

// A handful of objects one might leave on a neighbourhood serving hatch.
// The fixed surfaces are collected into the same batches as the window frame.
export function memories(town,h){
  const {scene,mat,mesh}=h;
  const ledge=new T.Group();
  ledge.position.set(3.133,.758,-2.946);scene.add(ledge);
  const earthen='#874327',bamboo='#cd8e44',tea='#5a836c',porcelain='#fff0cc';
  function turn(x,y,z,profile,paint){
    return mesh(new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),18),mat(paint,.417),x,y,z,ledge);
  }
  function bead(x,y,z,a,b,c,paint){
    const t=mesh(new T.SphereGeometry(1,10,5),mat(paint,.429),x,y,z,ledge);
    t.scale.set(a,b,c);return t;
  }
  function band(x,y,z,r,s,paint){
    const t=mesh(new T.TorusGeometry(r,s,4,18),mat(paint,.41),x,y,z,ledge);
    t.rotation.x=Math.PI/2;return t;
  }
  function rod(a,b,r,paint){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from);
    const mid=from.add(to).multiplyScalar(.5);
    const bar=mesh(new T.CylinderGeometry(r*.89,r,dir.length(),7),mat(paint),mid.x,mid.y,mid.z,ledge);
    bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
    return bar;
  }
  function cup(x){
    turn(x,0,.017,[[0,0],[.077,0],[.09,.04],[.127,.14],[.125,.15],[.108,.145],[.072,.041],[0,.04]],porcelain);
    band(x,.117,.017,.12,.009,tea);
    bead(x,.116,.017,.11,.006,.11,'#ad601e');
  }
  function jar(x,color){
    turn(x,0,0,[[0,0],[.135,0],[.14,.05],[.197,.156],[.18,.29],[.117,.318],[.118,.417],[.136,.435],[.12,.445],[.103,.423],[.093,.33],[0,.289]],color);
    band(x,.392,0,.119,.012,'#c9a264');
    band(x,.081,0,.155,.007,'#deb681');
  }
  function steamer(x,n){
    for(let i=0;i<n;i++){
      const y=i*.162;
      turn(x,y,0,[[0,0],[.24,.01],[.25,.018],[.25,.15],[.238,.16],[0,.16]],i%2?'#c99050':'#dfa95e');
      for(const v of [.027,.132])band(x,y+v,0,.249,.008,'#9c5b2f');
      for(let j=-1;j<2;j++)bead(x+j*.052,y+.082,.24,.01,.01,.009,'#916838');
    }
    const y=n*.162;
    band(x,y,0,.245,.013,bamboo);
    for(let i=-3;i<=3;i++){
      const a=i*.062,len=Math.sqrt(.24*.24-a*a);
      rod([x+a,y-.01,len],[x+a,y-.01,-len],.018,i%2?'#dfb169':'#c08039');
    }
    band(x,y+.014,0,.068,.014,earthen).rotation.x=0;
  }
  function fruit(x,y,z,c,apple){
    bead(x,y,z,.144,apple?.144:.105,.136,c);
    const stem=y+(apple?.134:.101);
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+.13;
      bead(x+Math.sin(a)*.039,stem,z+Math.cos(a)*.039,.024,.012,.045,'#637239').rotation.y=a;
    }
    rod([x,stem-.012,z],[x-.018,stem+.052,z],.012,'#55351d');
  }
  if(town==='beijing'){
    // Late autumn persimmons on a shallow enamel plate.
    turn(0,0,0,[[0,0],[.19,0],[.36,.106],[.34,.116],[0,.047]],porcelain).scale.z=.78;
    band(0,.104,0,.349,.012,'#315477').scale.y=.78;
    fruit(-.132,.18,.017,'#dc5821');fruit(.14,.178,-.001,'#f77b1c');
    fruit(.015,.354,-.014,'#ed6815');
  }else if(town==='shanghai'){
    // An enamel mantel clock from a shikumen home.
    const brass='#c28e55',brown='#5b3424';
    const tint='#204d50';
    const shell=bead(0,.36,0,.363,.356,.173,tint);
    shell.scale.z=.137;
    bead(0,.361,.117,.295,.295,.04,'#fae8b5');
    band(0,.36,.12,.295,.023,brass).rotation.x=0;
    for(let j=0;j<12;j++){
      const a=Math.PI*j/6;
      const mark=bead(Math.sin(a)*.233,.36+Math.cos(a)*.233,.153,.013,.027,.013,brown);
      mark.rotation.z=-a;
    }
    rod([0,.36,.163],[-.13,.472,.163],.016,brown);
    rod([0,.36,.16],[.17,.476,.16],.013,brown);
    bead(0,.36,.174,.031,.031,.021,brass);
    for(const dx of [-.166,.166])bead(dx,.069,.012,.068,.076,.058,brown);
  }else if(town==='guangzhou'){
    steamer(-.16,3);cup(.282);
  }else if(town==='chongqing'||town==='changsha'){
    const long=town==='chongqing';
    jar(-.098,long?'#473d2f':'#476349');
    if(long)for(let i=0;i<11;i++){
      const x=-.105+.12*Math.sin(i*2.399),h=.637+.19*Math.cos(i*4.12);
      rod([-.10,.28,.023],[x,h,-.05+.013*i],.014,i%2?bamboo:'#772b1f');
    }
    for(let i=0;i<7;i++){
      const y=1.42-i*.152+(i%2)*.06,x=.446+.103*Math.cos(Math.PI*i);
      const p=bead(x,y,.103,.068,.194,.061,i%2?'#ab2714':'#da4320');
      p.rotation.z=i%2?.54:-.54;
      rod([.446,y+.19,.108],[x,y+.092,.108],.021,'#6b8134');
    }
    rod([.446,.73,.103],[.446,2.77,.103],.012,'#61412c');
  }else if(town==='wuhan'){
    // Green enamel vacuum flask, a handle and a cup for breakfast tea.
    turn(-.1,0,0,[[0,0],[.17,0],[.188,.083],[.188,.64],[.169,.686],[.116,.713],[.113,.83],[0,.83]],'#417769');
    for(const y of [.081,.637])band(-.1,y,0,.182,.018,'#dbc37a');
    turn(-.1,.712,0,[[0,0],[.121,0],[.128,.12],[.115,.143],[0,.147]],'#eadfbb');
    band(-.3,.488,0,.129,.024,'#674832').rotation.x=0;
    cup(.254);
  }else if(town==='xian'){
    jar(.211,'#486662');
    for(const side of [-1,1]){
      rod([.211,.322,0],[.22+side*.188,.845,0],.012,'#705531');
      for(let j=0;j<3;j++){
        const twig=bead(.24+side*.052*(j+1),.684+.094*j,.014,.095,.038,.032,j%2?'#a9a249':'#778235');
        twig.rotation.z=side*(.71+j*.52);
      }
    }
    fruit(-.145,.137,0,'#ce3b26',true);fruit(-.402,.129,-.022,'#e88742',true);
  }else if(town==='zhangjiajie'){
    steamer(.195,2);
    jar(-.289,earthen);
  }else if(town==='hangzhou'){
    turn(-.06,0,0,[[0,0],[.17,0],[.254,.15],[.268,.18],[.252,.18],[.206,.086],[0,.052]],tea);
    for(let i=0;i<4;i++){
      const x=-.06+Math.sin(i)*.32,y=.3+i*.103;
      rod([-.05,.145,0],[x,y,0],.01,'#537341');
      bead(x,y,.006,.157,.018,.14,i%2?'#578c50':'#87a855').rotation.z=.23*Math.sin(2*i);
    }
    rod([-.057,.15,0],[-.147,.7,0],.016,'#52804c');
    for(let j=0;j<7;j++){
      const a=j*2.4;
      const petal=bead(-.147+.083*Math.sin(a),.76,.082*Math.cos(a),.048,.141,.041,j%2?'#ea8391':'#f3b4ac');
      petal.rotation.z=-Math.sin(a)*.65;petal.rotation.x=Math.cos(a)*.65;
    }
  }
}
