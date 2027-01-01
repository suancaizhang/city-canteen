import {seasonIron} from './range.js';
import * as T from 'three';
import {swipeFraction} from './food-models.js';
import {Skin,TAU,unit,seed,radius,paint,grain,plate,butcherBlock,contact,utensils,seasonings} from './pan-craft.js';

// Baiji mo is pressed against the griddle twice. The outer iron ring is
// darker than the floury shoulder, with a broken second print in the middle.
function griddlePrint() {
  const random=seed(1963);
  return paint(256,(ctx,n)=>{
    const image=ctx.createImageData(n,n), data=image.data;
    const field=new Float32Array(n*n);
    for(let size=4;size<=128;size*=2){
      const noise=new Float32Array((size+1)**2);
      for(let i=0;i<noise.length;i++) noise[i]=random()-.5;
      for(let y=0;y<n;y++) {
        const v=y*size/n,b=Math.floor(v),fy=v-b;
        for(let x=0;x<n;x++) {
          const u=x*size/n,a=Math.floor(u),fx=u-a,k=a+b*(size+1);
          field[y*n+x]+=((1-fy)*(noise[k]*(1-fx)+noise[k+1]*fx)+
            fy*(noise[k+size+1]*(1-fx)+noise[k+size+2]*fx))*(size<64?.49:.28);
        }
      }
    }
    const tones=[[255,244,205],[240,198,134],[214,142,64],[164,79,24],[93,39,13],[54,23,7]];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const k=y*n+x, dx=(x-128)/121, dz=(y-128)/121, a=Math.atan2(dz,dx);
      const f=field[k], r=Math.sqrt(dx*dx+dz*dz)+.03*f+.008*Math.sin(7*a);
      const sear=unit(1-Math.abs(r-.824)/.074);
      const lip=unit(1-Math.abs(r-.715)/.024);
      const folds=Math.sin(31*r-a*2+.65*Math.sin(5*a)+f*4);
      const bloom=unit((.71-r)*7)*(.36+.12*Math.cos(9*a+3*r+f)+.125*folds+.91*f);
      const heat=unit(.085+sear*(.95+f*.5)+lip*.21+bloom+.23*f+.17*(random()-.5));
      const t=heat*4.98, l=Math.floor(t);
      for(let i=0;i<3;i++) data[4*k+i]=tones[l][i]*(1-t+l)+tones[l+1][i]*(t-l);
      data[4*k+3]=255;
    }
    ctx.putImageData(image,0,0);
    for(let i=0;i<1250;i++){
      const a=random()*TAU, r=113*Math.sqrt(random());
      const x=128+r*Math.cos(a),y=128+r*Math.sin(a);
      ctx.beginPath();
      ctx.ellipse(x,y,.3+random()**3*2.7,.26+random()*.62,a+1.15+random(),0,TAU);
      ctx.fillStyle=i%4 ? 'rgba(255,247,209,.48)' : 'rgba(89,31,5,.62)';
      ctx.fill();
    }
    // Thin lamination cracks echo the spiral in the rolled dough.
    for(let i=0;i<49;i++){
      const a=random()*TAU,r=28+random()*87,len=4+random()*13;
      for(let p=0;p<2;p++){
        ctx.beginPath();
        for(let j=0;j<len;j++){
          const b=a+j*.021, d=r+j*.18+p+.5*Math.cos(j*.8+i);
          ctx.lineTo(128+d*Math.cos(b),128+d*Math.sin(b));
        }
        ctx.lineWidth=p?.93:.75;
        ctx.strokeStyle=p?'rgba(255,243,210,.67)':'rgba(112,50,13,.57)';
        ctx.stroke();
      }
    }
  });
}

function whiteMo(bowl) {
  const flour=grain(), ivory=0xffebbd;
  const hinge=new T.Group();
  bowl.add(hinge);
  const cut=.35;
  hinge.position.set(0,cut,-.98);
  const lower=[[0,.146,0x8a461f],[.77,.146,0x9a4919],[.89,.155,0xb3672c],
    [.97,.186,0xca8033],[1,.216,0xe5a858],[1.018,.261,0xffda8e],
    [1.022,.302,0xffeaba],[1.015,.33,0xe9b265],[1.007,.35,ivory],
    [.965,.365,0xfff0c2],[.91,.353,0xf0c577],[.8,.346,ivory],[.45,.339,0xffdfa4],[0,.336,ivory]];
  const upper=[[0,0,ivory],[.74,0,ivory],[.93,.004,0xffdc9a],[1.01,.002,0xe3b46e],
    [1.024,.016,0xffedc1],[1.005,.032,0xd8a15a],[1.028,.046,0xffe5a9],
    [1.038,.073,ivory],[1.024,.09,0xeec079],[1.042,.104,0xffda92],
    [1.035,.14,0xfff4c8],[1.022,.169,0xfff7e7],[.99,.206,0xffffff],
    [.929,.235,0xffffff],[.88,.24,0xfff9f3],[.855,.236,0xfffcf8],
    [.829,.225,0xf7e8d1],[.801,.226,0xfff3e5],[.768,.235,0xffffff],
    [.717,.255,0xffffff],[.63,.272,0xffffff],[.53,.288,0xffffff],
    [.42,.292,0xffffff],[.29,.287,0xffffff],[.15,.282,0xffffff],[0,.269,0xffffff]];
  function contour(sections,top) {
    return new Skin().rings(68,sections.length,(a,j)=>{
      const [r,y,color]=sections[j];
      const fleck=Math.sin(a*27-j*1.7)+.72*Math.cos(a*13+3*j);
      const edge=r*(1+.009*Math.cos(a*3)+.007*Math.sin(a*7)+.004*fleck);
      const x=edge*Math.cos(a),z=edge*Math.sin(a);
      const crown=r*(.007*Math.cos(a*7+r*6)+.004*Math.sin(a*17)+.005*fleck);
      const height=y+(!top && j<3 ? 0 : crown);
      let tone=1+.058*fleck+(r>.93?.09*Math.cos(7*a-j):0);
      if(top){const spot=Math.sin(a*23+j*7)*Math.sin(a*11-j*3+1.3);if(spot>.55)tone*=1-.16*(spot-.55);tone*=.97+.05*Math.sin(a*31+r*9);}
      // The freshly cut surface has crumb, never the iron print outside.
      if(top&&j<4)return [x,height,z,color,tone,.5+.30*x,.5-.30*z];
      return [x,height,z,color,tone,.5+.46*x,.5-.46*z];
    });
  }
  const base=contour(lower,false).mesh(bowl,.9,flour);
  const cap=contour(upper,true).mesh(hinge,.88,griddlePrint());
  cap.position.z=.98;
  // Small crumbs pick up rim light along both faces of the cut.
  const random=seed(1203), crumbSkin=new Skin();
  for(let i=0;i<108;i++){
    const a=i*2.399, r=.84+.17*random(), x=r*Math.cos(a),z=r*Math.sin(a),w=.009+random()*.032;
    crumbSkin.rings(5,3,(b,j)=>[x+(j===1)*w*Math.cos(b),.35+(j-1)*w*.6,
      z+(j===1)*w*Math.sin(b),i%3?0xffe2a6:0xe2ad5d]);
  }
  const crumbs=crumbSkin.mesh(bowl,.83);
  const raw=new T.Color('#efd7ae');
  function warm(amount){
    const t=unit(amount*1.35);
    cap.material.color.setScalar(.38+.62*t);
    cap.material.emissive.copy(raw).multiplyScalar((1-t)*.32);
    base.material.color.setRGB(1,.92+.08*t,.84+.16*t);
    base.material.emissive.copy(raw).multiplyScalar((1-t)*.18);
  }
  return {warm,hinge,crumbs};
}

// Fine bundles separate lengthwise where the pork has been chopped.
function meatFibres() {
  const random=seed(7491);
  return paint(256,(ctx,n)=>{
    ctx.fillStyle='#ffe7ce';
    ctx.fillRect(0,0,n,n);
    for(let i=0;i<1400;i++){
      const x=random()*282-38,y=random()*n;
      ctx.beginPath();
      const len=7+random()**2*110;
      for(let t=0;t<=len;t+=3){
        const h=y+2.1*Math.sin(.095*(t+x)+.034*y)+.066*t*Math.cos(i);
        ctx.lineTo(x+t,h+random()*.84);
      }
      ctx.strokeStyle=i%3 ? 'rgba(255,248,221,.43)' : 'rgba(99,37,14,.31)';
      ctx.lineWidth=.6+random()**2*2.4;
      ctx.stroke();
    }
  });
}

// Against the grain a slice has a dark braised rim. Along the grain the
// softer lean breaks into strips with pale unrendered fat along one edge.
function slice(skin,random,x,y,z,width,depth,height,angle,shade,thick=false) {
  const c=Math.cos(angle),s=Math.sin(angle),bow=(random()-.5)*1.15;
  const rind=random(), tilt=random()-.5;
  const rows=thick?12:5, sides=thick?16:6;
  const palette=[0x843917,0xb96b41,0xd4915e,0x96431e,0xe1a373,0x914425];
  skin.rings(sides,rows,(a,j,i)=>{
    const t=Math.sin((j/(rows-1)-.5)*Math.PI), end=Math.abs(t);
    const d=radius(a,thick?3.8:2.95)*(j===0||j===rows-1?0:(1+(thick?.235:.47)*(random()-.5))*(1-.17*end));
    const u=width*(t*(1-.06*end)+(thick?.042:.075)*d*Math.cos(a+1.1));
    const v=depth*(-d*Math.sin(a)+bow*(t*t-.3));
    const fat=thick ? i===2||i===13||i===14 && j<7 : (rind>.72&&i===1 || rind<.09&&i===5);
    const color=fat ? 0xffc68a : j===0||j===rows-1 ? 0x913b15 :
      thick ? [0x852d11,0x63301b,0xe38c42,0x72301c,0xc7743a][i%5] :
      i===0 && j===2 && rind>.38 ? 0xd5834b : palette[shade];
    return [x+u*c-v*s,y+height*(d*Math.cos(a)+tilt*t*(thick?.48:1.03)),z+u*s+v*c,
      color,(.67+.31*Math.cos(a)+random()*.53)*(.96-.19*end),.28*rind+.72*j/(rows-1),
      .26+.25*rind+.22*Math.sin(a)+.16*Math.cos(a)];
  });
}

function chops(h,board,grainMap) {
  const random=seed(4157), whole=new Skin(), minced=new Skin();
  const shade=contact(board,h,6);
  shade.count=6;
  for(let i=0;i<6;i++){
    const x=(i%2-.5)*.92+.1*Math.sin(3.4*i),z=(Math.floor(i/2)-1)*.423+.045*Math.cos(i*3);
    const angle=.15*Math.sin(i*4)-.155;
    slice(whole,random,x,.256,z,.43+.037*Math.cos(i+1),.18,.123,angle,i%3,true);
    h.setInstance(shade,i,x,.148,z+.018,.53,1,.269,-angle);
    for(let k=0;k<19;k++){
      const a=k*2.4,r=Math.sqrt(k/19);
      slice(minced,random,x+.37*Math.cos(a)*r,.207+.071*(1-r),z+.135*Math.sin(a)*r,
        .09+random()*.095,.044+random()*.036,.064+random()*.034,a+.3,
        [0,1,2,3,4,5,1,0,3,1][k%10]);
    }
  }
  shade.instanceMatrix.needsUpdate=true;
  const meat=whole.mesh(board,.4,grainMap), pieces=minced.mesh(board,.41,grainMap);
  const step=meat.geometry.index.count/6, bits=pieces.geometry.index.count/6;
  return n=>{
    meat.geometry.setDrawRange(n*step,(6-n)*step);
    pieces.geometry.setDrawRange(0,n*bits);
  };
}

// A continuous moist core supports two staggered rows of chopped pieces
// along the open edge. The three spoonfuls build up to the sloping lid.
function filling(parent,map,source=false) {
  const random=seed(source?385:877), skin=new Skin();
  const roof=(x,z)=>source ? .15+.23*(1-x*x-z*z) : .304*(.97+z)+.035*(1-x*x-z*z);
  const section=[[0,0],[.71,0],[.86,.13],[.91,.57],[.86,.92],[.63,1],[.31,1],[0,1]];
  skin.rings(34,section.length,(a,j)=>{
    const [r,t]=section[j], x=r*Math.cos(a),z=r*Math.sin(a);
    return [x,roof(x,z)*t,z,j<3?0x5f210d:0x772611,.8+random()*.4];
  });
  const base=skin.mesh(parent,.41,map), meat=new Skin();
  const count=source?72:138;
  for(let i=0;i<count;i++){
    const a=i*2.39996,r=.89*Math.sqrt(i/count), x=r*Math.cos(a),z=r*Math.sin(a);
    const size=source?1.3:1;
    slice(meat,random,x,roof(x,z)-.012,z,size*(.119+random()*.112),size*(.023+random()*.043),
      size*(.035+random()*.041)*unit(1.6+z),random()*3,
      [0,1,3,1,5,2,3,5,4,0,1,2][i%12]);
  }
  if(!source)for(let j=0;j<4;j++){
    for(let i=0;i<34;i++){
      const a=-.54+(i+.31*j)*.126, r=.895+random()*.081;
      const x=r*Math.cos(a),z=r*Math.sin(a);
      const top=roof(x,z);
      slice(meat,random,x,top*(.118+.241*j+random()*.154),z,.089+random()*.129,.046+random()*.036,
        Math.max(.028,top*(.07+random()*.075)),a+1.05+random()*.96,[1,5,2,3,0,1,3,4,1,0,5][(i+3*j)%11]);
    }
  }
  const shreds=meat.mesh(parent,.345,map);
  return [base,shreds];
}

export function buildXian(h) {
  const {scene,cylinder,torus,mat}=h;
  cylinder(.93,.93,.12,'#242d2a',-3,.3,-.7);
  const flame=torus(.83,.035,mat('#efac54'),-3,.25,-.7,scene,false);
  flame.visible=false;
  const iron=new Skin().lathe(48,[[0,0,0x202021],[1.08,0,0x272526],[1.11,.055,0x4b453c],
    [1.11,.075,0x88806b],[1.09,.084,0x534f48],[1.06,.072,0x322f2c],[0,.072,0x383430]]).mesh(scene,.48);
  iron.position.set(-3,.352,-.7);
  seasonIron(h,1.061,.427,true);
  const board=new T.Group(), cutting=new T.Group();
  board.position.z=.65;scene.add(board); board.add(cutting);
  butcherBlock(board,true);
  const porkGrain=meatFibres();
  const chop=chops(h,cutting,porkGrain);
  const source=new T.Group(), supply=new T.Group();
  source.position.set(-3,0,1.5); scene.add(source); source.add(supply);
  plate(source);
  filling(supply,porkGrain,true);
  supply.position.y=.12;

  const bowl=new T.Group();
  bowl.position.set(0,0,.65); scene.add(bowl);
  const {hinge,warm,crumbs}=whiteMo(bowl);
  const shade=contact(board,h,1);
  h.setInstance(shade,0,.015,.149,.034,1.22,1,1.2);
  shade.instanceMatrix.needsUpdate=true;
  const fillingGroup=new T.Group();
  bowl.add(fillingGroup);
  fillingGroup.position.y=.346;
  const meat=filling(fillingGroup,porkGrain);
  const scatter=(name,i,d,part)=>{
    const x=Math.max(-.82,Math.min(.82,(d.x-180)*.012+.139*Math.sin(2.4*i+part)));
    const front=Math.sqrt(.95*.95-x*x);
    const z=front*(.92+.099*Math.sin(i*1.7+(name==='青椒'?0:2)))+(d.y-145)*.0014;
    return [x,z];
  };
  const sprinkle=seasonings(h,bowl,['青椒','香菜','卤汁'],meat,scatter);
  const tool=utensils(h);
  const guide=torus(1.27,.025,mat('#e2b566'),0,.83,.65,scene,false);
  guide.castShadow=false;
  let time=0;
  const atmosphere={
    update(dt,{boiling}){
      time+=dt;
      flame.scale.setScalar(boiling ? 1+.033*Math.sin(time*.012) : 1);
    },
    inspect:()=>({time,steamParticles:0,lanternAngle:0,flames:1})
  };

  function update(s,st) {
    const food=s.food, heating=st.kind==='heat', serve=st.kind==='serve';
    const portions=food.fillings.length;
    cutting.visible=st.kind==='chop';
    if(cutting.visible) chop(st.cuts);
    bowl.visible=!cutting.visible;
    if(heating)bowl.position.set(-3,.278,-.7);
    else if(!serve)bowl.position.set(0,0,.65);
    const opening=food.rolled ? 1 : st.kind==='roll' ? swipeFraction(st) : 0;
    hinge.rotation.x=-(serve?.365:.655)*opening;
    crumbs.visible=opening>0;
    shade.count=heating||serve||cutting.visible?0:1;
    warm(food.cooked?1:st.heatPoint);
    supply.visible=portions<3;
    supply.scale.set(.59,.87-portions*.23,.59);
    fillingGroup.visible=portions>0;
    fillingGroup.scale.set(.67+.11*portions,.22+.26*portions,.67+.11*portions);
    sprinkle(food.drops);
  }
  return {bowl,tool,guide,flame,atmosphere,update,warm};
}
