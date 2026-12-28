const gridWidth = 15;
const brushRadius = .225;

export function surfaceHeight(city, cooked, x, z) {
 if(city==='changsha')return .56;
 if(city==='hangzhou')return cooked?.72:.54;
 if(city==='zhangjiajie')return .24;
 if (city === 'xian' || city === 'beijing' && !cooked) return .24;
 if (city === 'shanghai' || city === 'guangzhou') return .25;
 const radius = Math.hypot(x,z-.65);
 if (cooked) return .68+.245*Math.max(0,1-radius*radius);
 const profile = [[0,.25],[.516,.25],[.78,.36],[1.092,.62],[1.14,.79]];
 for (let index=1; index<profile.length; index++) {
  const [end,height]=profile[index];
  if(radius<=end){
   const [start,previous]=profile[index-1];
   return previous+(height-previous)*(radius-start)/(end-start)+.018;
  }
 }
 return .808;
}

export function brushSegment(stage,food,city,start,end) {
 const sheet=city==='guangzhou'||city==='dali';
 const width=sheet?1.08:1.0, depth=sheet?.80:1.0;
 if(!stage.brush){
  const cells=[];
  for(let row=0;row<gridWidth;row++) for(let column=0;column<gridWidth;column++){
   const x=(2*(column+.5)/gridWidth-1)*width;
   const z=(2*(row+.5)/gridWidth-1)*depth;
   if(sheet || x*x+z*z<=1) cells.push({x,z:z+.65,painted:false});
  }
  stage.brush=cells;
 }
 const dx=end.x-start.x, dz=end.z-start.z, lengthSquared=dx*dx+dz*dz;
 for(const cell of stage.brush){
  if(cell.painted) continue;
  const along=lengthSquared?Math.max(0,Math.min(1,((cell.x-start.x)*dx+(cell.z-start.z)*dz)/lengthSquared)):0;
  const offsetX=cell.x-start.x-along*dx,offsetZ=cell.z-start.z-along*dz;
  if(offsetX*offsetX+offsetZ*offsetZ>brushRadius*brushRadius) continue;
  cell.painted=true;
  food.traces.push({x:180+cell.x/1.03*100,y:145+(cell.z-.65)/1.03*65,angle:Math.atan2(dz,dx)});
 }
 stage.coverage=food.traces.length/stage.brush.length;
}

export function knifeStroke(drag,event,onBoard,threshold) {
 const x=event.clientX,y=event.clientY;
 if(!onBoard || !drag.knife){
  drag.knife=onBoard?{x,y,direction:0}:null;
  return false;
 }
 const knife=drag.knife,dx=x-knife.x,dy=y-knife.y;
 const direction=Math.sign(dy);
 if(direction===knife.direction){
  knife.x=x;knife.y=y;
  return false;
 }
 if(Math.abs(dx)>threshold && Math.abs(dx)>1.6*Math.abs(dy)){
  knife.x=x;knife.y=y;
  return false;
 }
 if(Math.abs(dy)<threshold || Math.abs(dy)<.6*Math.abs(dx)) return false;
 knife.x=x;knife.y=y;knife.direction=direction;
 return true;
}
