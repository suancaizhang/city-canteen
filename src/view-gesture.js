// Reserve two fingers for the camera; one finger remains the cooking tool.
export function bindViewGesture(canvas,{enabled,start,move,end,cancel,rotate}){
 const fingers=new Map();let orbit=false,last=null,started=false;
 const center=()=>{const a=Array.from(fingers.values()).slice(0,2);return{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};};
 function reset(){fingers.clear();orbit=false;last=null;started=false;cancel();}
 canvas.addEventListener('pointerdown',event=>{
  if(event.pointerType!=='touch'){start(event);return;}
  if(!enabled())return;
  event.preventDefault();if(canvas.setPointerCapture)canvas.setPointerCapture(event.pointerId);
  const down={captured:true,pointerId:event.pointerId,button:event.button,clientX:event.clientX,clientY:event.clientY,currentTarget:canvas,preventDefault:()=>{}};
  fingers.set(event.pointerId,{x:event.clientX,y:event.clientY,event:down});
  if(fingers.size>=2){cancel();started=false;orbit=true;last=center();}
 },{passive:false});
 window.addEventListener('pointermove',event=>{
  if(event.pointerType!=='touch'){move(event);return;}
  // A drag can also start on the ingredient button. It owns its pointer
  // outside this canvas; the drag handlers filter all other pointer IDs.
  const finger=fingers.get(event.pointerId);if(!finger){move(event);return;}
  if(!enabled()){reset();return;}
  event.preventDefault();finger.x=event.clientX;finger.y=event.clientY;
  if(orbit){if(fingers.size>=2){const next=center();rotate(next.x-last.x,next.y-last.y);last=next;}return;}
  // Defer a one-finger commit until the pointer has clearly moved; a second
  // finger arriving first cancels the candidate instead of cooking.
  if(!started&&Math.hypot(event.clientX-finger.event.clientX,event.clientY-finger.event.clientY)>14){start(finger.event);started=true;}
  if(started)move(event);
 },{passive:false});
 function finish(event,aborted){
  if(event.pointerType!=='touch'){end(event,aborted);return;}
  const finger=fingers.get(event.pointerId);if(!finger){end(event,aborted);return;}
  event.preventDefault();
  if(!orbit){
   // A short or fast swipe may reach pointerup without any pointermove.
   if(!aborted&&!started&&enabled())start(finger.event);
   end(event,aborted);
  }
  fingers.delete(event.pointerId);
  if(canvas.hasPointerCapture&&canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
  if(!fingers.size){orbit=false;started=false;last=null;}else if(fingers.size>=2)last=center();
 }
 window.addEventListener('pointerup',e=>finish(e,false),{passive:false});
 window.addEventListener('pointercancel',e=>finish(e,true),{passive:false});
 window.addEventListener('blur',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 return reset;
}

