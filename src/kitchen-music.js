import {prepareMusic} from './instrumental.js';
export function kitchenMusic(track, button, homeButton) {
 let active=false, enabled=true, generation=0, pending=false, shown=false;
 const buttons=[button,homeButton].filter(Boolean);buttons.forEach(b=>b.disabled=!track.available);

 function label() {
  const action=window.CanteenI18n.text(shown?'关闭音乐':'开启音乐');
  buttons.forEach(b=>{b.setAttribute('aria-label',action);b.title=action;b.setAttribute('aria-pressed',String(shown));});
 }

 function play() {
  if(!active||!enabled||document.hidden||pending||!track.paused)return;
  if(!track.available)return;
  pending=true;
  const attempt=++generation;
  const settled=()=>{
   if(attempt!==generation)return;
   pending=false;
   shown=!track.paused;
   label();
  };
  try{
   const result=track.play();
   if(result)result.then(settled,settled);
   else settled();
  }catch{settled();}
 }

 function stop() {
  generation++;
  pending=false;
  track.pause();
  label();
 }

 function setActive(value) {
  active=value;
  if(value)play();
  else stop();
 }

 function retry(event) {
  if(active && enabled && track.available && track.paused && !buttons.some(b=>b.contains(event.target))){
   if(pending)prepareMusic().catch(()=>{});
   else play();
  }
 }
 window.CanteenI18n.onChange(label);
 label();
 buttons.forEach(button=>button.addEventListener('click',()=>{
  shown=!shown;
  label();
  if(shown){enabled=true;if(pending)prepareMusic().catch(()=>{});else play();}
  else{enabled=false;stop();}
 }));
 document.addEventListener('pointerup',retry);
 document.addEventListener('keydown',retry);
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',play);
 return {setActive,isEnabled:()=>enabled,inspect:track.inspect};
}
