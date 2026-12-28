/* Coverage sampling and quantity-based order evaluation adapted from Jianbing at Dawn.
 * Copyright (c) 2026 Jianbing at Dawn contributors. MIT; full license: licenses.json. */
import {actionTargets, moveSpecialty, endSpecialty} from './specialty-gestures.js';

(function(){'use strict';
 var spots=[[115,112],[180,94],[245,112],[245,175],[180,194],[115,175]];
 function order(city,index){var a=city.addons,pairs=[[0,1],[0,2],[1,2],[0,2]],needs=pairs[index].map(function(i){return a[i];}),wants={};needs.forEach(function(n,i){wants[n]=index===3&&i===0?2:1;});return {index:index,needs:needs,wants:wants,avoid:a.filter(function(v){return !wants[v];}),limit:index===0?null:(index===3?125000:145000)};}
 function freshFood(){return {actions:{},corners:[],wrap:[],traces:[],drops:[],fillings:[],cuts:[],folds:[],cooked:false,heat:0,rolled:false,mixed:0,delivered:false};}
 function session(city){return {city:city,index:0,order:order(city,0),step:0,marks:[],amounts:{},elapsed:0,history:[],food:freshFood(),completed:false};}
 function stepState(kind){return {kind:kind,count:0,strokes:[],cuts:0,portions:0,folds:[],angle:0,lastAngle:null,direction:0,rolled:false,delivered:false,heatElapsed:0,heating:false,heatStopped:false,heatScore:null,heatPoint:0,load:0,active:null,fresh:false,sprinkleDistance:0,coverage:0,gesture:null,message:''};}
 function inFood(x,y){return Math.pow((x-180)/100,2)+Math.pow((y-145)/65,2)<=1;}
 // Upstream normalized circular sample grid adapted to an elliptical city-food surface.
 function coverage(points){if(!points.length)return 0;var total=0,hit=0;for(var y=.12;y<=.88;y+=.04)for(var x=.12;x<=.88;x+=.04){if(Math.hypot(x-.5,y-.5)>.39)continue;total++;if(points.some(function(p){return Math.hypot(x-(p.x-80)/200,y-(p.y-80)/130)<.09;}))hit++;}return hit/total;}
 function heatScore(point){if(point>=.62&&point<=.82)return 100;return Math.max(0,Math.round(100-Math.min(Math.abs(point-.62),Math.abs(point-.82))*250));}
 function ready(st){
  if(actionTargets[st.kind])return st.count>=actionTargets[st.kind];
  switch(st.kind){case'spread':return st.coverage>=.38;case'chop':return st.cuts>=6;case'fill':return st.portions>=3;case'fold':return st.folds.length>=6;case'stir':return st.angle>=Math.PI*4;case'roll':return st.rolled;case'heat':return st.heatStopped;case'season':return true;case'serve':return st.delivered;default:return false;}}
 function progress(st){
  if(st.kind==='drizzle')return st.count || st.angle/(2*Math.PI);
  if(actionTargets[st.kind])return st.count/actionTargets[st.kind];
  switch(st.kind){case'spread':return st.coverage;case'chop':return st.cuts/6;case'fill':return st.portions/3;case'fold':return st.folds.length/6;case'stir':return Math.min(1,st.angle/(Math.PI*4));case'roll':return st.rolled?1:0;case'heat':return Math.min(1,st.heatPoint);case'serve':return st.delivered?1:0;case'season':return 1;default:return 0;}}
 function load(st,ingredient){if(st.kind==='spread'){st.load=1;st.message='已取料，按住食物刷开；余量会随轨迹消耗';}else if(st.kind==='season'){st.active=ingredient;st.load=12;st.fresh=true;st.sprinkleDistance=0;st.message='已抓起'+ingredient+'，在食物上拖动撒开';}}
 function begin(s,st,p){st.gesture={start:p,prev:p};st.lastAngle=null;st.direction=0;st.message='';
  if(actionTargets[st.kind])moveSpecialty(s.food,st,p);
 }
 function move(s,st,p){if(!st.gesture)return;var prev=st.gesture.prev,dx=p.x-prev.x,dy=p.y-prev.y,len=Math.hypot(dx,dy);if(len<1)return;
  if(st.kind==='spread'&&st.load>0){var count=Math.ceil(len/5);for(var i=1;i<=count&&st.load>0;i++){var q={x:prev.x+dx*i/count,y:prev.y+dy*i/count,strength:st.load,angle:Math.atan2(dy,dx)};if(inFood(q.x,q.y)){st.load=Math.max(0,st.load-(len/count)/430);if(st.strokes.length<900){st.strokes.push(q);s.food.traces.push(q);}}}st.coverage=coverage(st.strokes);if(!st.load)st.message='工具没料了，点击「重新取料」继续';}
  if(st.kind==='season'&&st.active&&st.load>0&&inFood(p.x,p.y)){st.sprinkleDistance+=len;if(st.sprinkleDistance>=8){st.sprinkleDistance=0;if(st.fresh){s.amounts[st.active]=(s.amounts[st.active]||0)+1;st.fresh=false;}if(s.food.drops.length<360){s.food.drops.push({x:p.x,y:p.y,ingredient:st.active,index:s.food.drops.length});}st.load--;if(!st.load)st.message='这一份已撒完，可再抓一份或继续';}}
  if(st.kind==='stir'){var x=p.x-180,y=p.y-145,r=Math.hypot(x,y),a=Math.atan2(y,x);if(r>25&&r<90){if(st.lastAngle!==null){var d=a-st.lastAngle;if(d>Math.PI)d-=Math.PI*2;if(d< -Math.PI)d+=Math.PI*2;if(Math.abs(d)<.7){if(!st.direction&&Math.abs(d)>.02)st.direction=d>0?1:-1;st.angle=Math.max(0,st.angle+d*st.direction);s.food.mixed=st.angle;}}st.lastAngle=a;}else st.lastAngle=null;}
  if(actionTargets[st.kind])moveSpecialty(s.food,st,p);
  st.gesture.prev=p;
 }
 function end(s,st,p){if(!st.gesture)return;var start=st.gesture.start;
  if(st.kind==='fill'&&start.x<70&&start.y>90&&start.y<195&&inFood(p.x,p.y)&&st.portions<3){st.portions++;s.food.fillings.push({x:p.x,y:p.y});}
  if(st.kind==='chop'&&start.y<125&&p.y>170&&Math.abs(p.x-start.x)<55&&start.x>85&&start.x<275&&st.cuts<6){st.cuts++;s.food.cuts.push(start.x);}
  if(st.kind==='fold')spots.forEach(function(q,i){if(Math.hypot(p.x-q[0],p.y-q[1])<22&&Math.hypot(p.x-start.x,p.y-start.y)<20&&st.folds.indexOf(i)<0){st.folds.push(i);s.food.folds.push(i);}});
  if(st.kind==='roll'&&start.x<120&&p.x>245&&Math.abs(start.y-145)<40&&Math.abs(p.y-145)<40){st.rolled=true;s.food.rolled=true;}
  if(st.kind==='serve'&&inFood(start.x,start.y)&&p.x>273&&p.y>213){st.delivered=true;s.food.delivered=true;}
  if(actionTargets[st.kind])endSpecialty(s.food,st,p);
  st.gesture=null;
 }
 function stopHeat(s,st){st.heating=false;st.heatStopped=true;st.heatScore=heatScore(st.heatPoint);s.food.cooked=true;s.food.heat=st.heatPoint;}
 function stageScore(st){return st.kind==='heat'?st.heatScore:st.kind==='spread'?Math.round(Math.min(1,st.coverage/.85)*100):100;}
 function evaluate(s){var mismatches=[],accuracy=100;s.city.addons.forEach(function(n){var want=s.order.wants[n]||0,got=s.amounts[n]||0;if(want!==got){accuracy-=Math.min(2,Math.abs(got-want))*25;mismatches.push((got<want?'少放':'多放')+n+'（要'+want+'份，放'+got+'份）');}});accuracy=Math.max(0,accuracy);var craft=s.marks.length?s.marks.reduce(function(a,b){return a+b;},0)/s.marks.length:0,speed=s.order.limit?Math.max(0,100*(1-s.elapsed/s.order.limit)):100,score=Math.round(craft*.5+accuracy*.4+speed*.1),cost=Object.keys(s.amounts).reduce(function(n,k){return n+s.amounts[k];},0),payment=Math.max(0,Math.round(score/5)*(mismatches.length?.6:1));payment=Math.round(payment);return {score:score,earned:payment-cost,payment:payment,cost:cost,accuracy:accuracy,mismatches:mismatches,elapsed:Math.round(s.elapsed/1000),craft:Math.round(craft)};}
 function feedback(city,result,index){var v=city.voice;if(result.timeout)return v.late;if(result.mismatches.length)return v.wrong;if(result.score>=85)return v.great[index%v.great.length];return v.okay;}
 function advance(s){s.index++;if(s.index>=4){s.completed=true;return;}s.order=order(s.city,s.index);s.step=0;s.marks=[];s.amounts={};s.elapsed=0;s.food=freshFood();}
 window.KitchenCore={order:order,session:session,stepState:stepState,heatScore:heatScore,ready:ready,progress:progress,inFood:inFood,coverage:coverage,evaluate:evaluate,advance:advance,load:load,begin:begin,move:move,end:end,stopHeat:stopHeat,stageScore:stageScore,feedback:feedback,spots:spots};
}());
