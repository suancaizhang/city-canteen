// Pure input checks stay in npm test. See specialty-touch.cjs for the UI,
// capture, routing, perspective and button-to-bowl regressions.
import assert from 'node:assert/strict';
import {corners,releaseTarget} from '../src/shared/specialty-gestures.js';

globalThis.window = {};
await import('../src/shared/core.js');
const K = window.KitchenCore;
const session = K.session({addons:['a','b','c']});
const point = ([x,z]) => ({x:180+x*100/1.03,y:145+z*65/1.03});
function drag(step, ...trail) {
  K.begin(session,step,point(trail[0]));
  trail.slice(1,-1).forEach(p=>K.move(session,step,point(p)));
  K.end(session,step,point(trail[trail.length-1]));
  return step.count;
}

const wrap = K.stepState('wrap');
assert.equal(drag(wrap,[0,-.75]),0);
assert.equal(drag(wrap,[0,-.7],[0,-1.4]),0);
assert.equal(drag(wrap,[0,-.7],[1,-.7]),0);
assert.equal(drag(wrap,[.69,.85],[.65,-.7]),0,'missed center');
assert.equal(drag(wrap,[.27,1.17],[.17,-.78]),1,'sparse swipe across the center');
assert.equal(drag(wrap,[.04,.7],[0,0]),1,'cannot fold the same side twice');
assert.equal(drag(wrap,[0,-1],[.1,.01],[.62,.32]),2,'drift after reaching center');
assert.deepEqual(session.food.wrap,[1,0]);

const folds = K.stepState('corners');
const outside = [-1,-.94];
K.begin(session,folds,point(corners[0]));
K.move(session,folds,point([0,0]));
assert.equal(releaseTarget(session.food,folds,point([.51,.37])),1,'overshoot through the centre');
assert.equal(releaseTarget(session.food,folds,point(outside)),0,'retreat past the start cancels the cue');
K.end(session,folds,point(outside));
assert.deepEqual(session.food.corners,[]);
assert.equal(drag(folds,corners[0],[0,0],[-.22,-.78]),0,'long sideways return, too little inward travel');
for(const corner of corners){
  const before = folds.count;
  assert.equal(drag(folds,corner,corner.map(v=>-v*.8)),before+1,'sparse overshoot');
  assert.equal(drag(folds,corner,[0,0]),before+1);
}
assert.equal(K.ready(folds),true);
const pour = K.stepState('pour');
assert.equal(drag(pour,[0,.9],[0,-.45]),0);
assert.equal(drag(pour,[0,-.35],[.9,.22]),0);
assert.equal(drag(pour,[0,-.6],[0,-.53]),0);
assert.equal(drag(pour,[.2,-.53],[.1,.11]),1);
const circle = a => [.7*Math.cos(a),.7*Math.sin(a)];
const turn = 2*Math.PI;
const arc = (from,span,n) => Array.from({length:n+1},(_,i)=>circle(from+span*i/n));
for(const direction of [1,-1]){
  const oil = K.stepState('drizzle');
  assert.equal(drag(oil,...[0,1,0,1,0,1,0,1,0].map(circle)),0);
  assert.equal(drag(oil,[.8,0],[-.8,0],[.8,0],[-.8,0],[.8,0]),0);
  const points = Array.from({length:9},(_,i)=>circle(direction*i*.765));
  assert.equal(drag(oil,circle(.08*direction),...points),1);
  assert.equal(K.progress(oil),1);

  const stir = K.stepState('stir');
  const start = .69;
  const two = arc(start,2*turn*direction,74);
  drag(stir,circle(start),circle(start-.13*direction),circle(start-.19*direction),...two);
  assert.equal(K.ready(stir),true,'two turns after a small reverse start');
  assert.equal(K.progress(stir),1);
  assert.equal(session.food.mixed,stir.angle);

  const split = K.stepState('stir');
  const guide = arc(start,direction*(turn-.15),39);
  drag(split,...guide);
  assert.ok(K.progress(split)>.45 && K.progress(split)<=.5,'one guide is only one turn');
  drag(split,...guide);
  assert.equal(K.ready(split),true,'two separate passes of the guide');

  const resumed = K.stepState('stir');
  drag(resumed,...arc(start,direction*2.7,12));
  const beforeLift = {...resumed};
  const beforeArcs = resumed.stirArcs.slice();
  drag(resumed,...arc(start+direction*2.85,direction*(2*turn-2.85),44));
  assert.equal(K.ready(resumed),true,'a small gap mid-lap must not block the next turn');
  assert.deepEqual(beforeLift.stirArcs,beforeArcs,'a shallow stir checkpoint is enough to cancel');
  assert.equal(K.ready(beforeLift),false);

  const partial = K.stepState('drizzle');
  const short = arc(direction*2.8,direction*.9093,6);
  session.food.oilTrail.length=0;
  drag(partial,...short);
  const first = partial.angle, drops = session.food.oilTrail.length;
  assert.ok(Math.abs(first-.9093)<.02,'52 degree arc across the angle seam');
  const repeated = K.stepState('stir');
  drag(repeated,...short);
  const firstStir = repeated.angle;
  for(let i=0;i<20;i++){
    const path = i<10 || i%2 ? short : short.slice().reverse();
    assert.equal(drag(partial,...path),0);
    assert.equal(partial.angle,first,'lifting and retracing the same arc adds nothing');
    drag(repeated,...path);
    assert.equal(repeated.angle,firstStir,'lifting to stir the same short arc cannot earn a lap');
  }
  assert.equal(session.food.oilTrail.length,drops,'repeated strokes cannot exhaust the oil trail');
  drag(partial,...arc(direction*3.3,direction*.9,7));
  assert.ok(Math.abs(partial.angle-1.4)<.02,'only the new part of an overlapping arc counts');
  assert.equal(drag(partial,...arc(direction*4.25,direction*(turn-1.6),28)),1,'resume with small gaps');
  assert.ok(session.food.oilTrail.length>drops,'new areas are still visible after repeated strokes');
  assert.equal(drag(K.stepState('drizzle'),...guide),1,'one guide finishes drizzle');
}
const rock = K.stepState('stir');
const swing = arc(2.9,.88,6);
for(let i=0;i<18;i++)drag(rock,...swing,...swing.slice().reverse());
assert.ok(rock.angle<.01,'repeated rocking must not add turns');
for(const radius of [26,27,60,89]){
  const legacy = K.stepState('stir');
  const points = Array.from({length:129},(_,i)=>{
    const a=i*Math.PI/32;
    return [radius*Math.cos(a)*1.03/100,radius*Math.sin(a)*1.03/65];
  });
  drag(legacy,...points);
  assert.equal(K.ready(legacy),true,'legacy stir radius '+radius);
}
for(const kind of ['stir','drizzle']){
  const interrupted = K.stepState(kind);
  drag(interrupted,circle(0),[0,0],circle(1),[2,0],circle(2),circle(2+Math.PI));
  assert.equal(interrupted.angle,0,'do not connect through the centre, outside the bowl or across a jump');
  drag(interrupted,...arc(1.9,(kind==='stir'?2:1)*turn-.75,30));
  assert.equal(K.ready(interrupted),false,'a large missing arc must still be filled');
  drag(interrupted,...arc(1.9,-.75,3));
  assert.equal(K.ready(interrupted),true,'the missing arc can be filled from the other end');
}

const savedOil = K.stepState('drizzle');
drag(savedOil,...arc(0,1.5,10));
const saved = {...savedOil};
const previous = saved.oilArcs.slice();
drag(savedOil,...arc(1.5,2,10));
assert.deepEqual(saved.oilArcs,previous,'a later stroke must leave the checkpoint untouched');
drag(saved,...arc(3.5,turn-3.5,13));
assert.equal(K.ready(saved),false,'a cancelled arc is missing');
assert.equal(drag(saved,...arc(3.5,-2,10)),1,'redraw the cancelled arc backwards');
console.log('PASS folds, broth, two-way stirring, oil coverage and stroke checkpoints');
