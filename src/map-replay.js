import {createPaperScene,stopTimes,stopAt} from './paper-scene.js';
import {controlIcon} from './control-icon.js';
import {mapCities} from './map-cities.js';

let mapSoundPreference;
window.CanteenMapReplay={mount(host,cityId='xian',musicEnabled,createTrack){
 const I=window.CanteenI18n,tr=I.text;
 const config=mapCities[cityId]||mapCities.xian;
 let scene,raf=0,t=0,last=0,paint=0,playing=false,destroyed=false,slow=0,failed=false;
 host.innerHTML='<div class="paper-view">'+
  '<div class="paper-shell"><div class="paper-stage"><div class="paper-title">'+config.title+'</div></div>'+
  '<div class="paper-station"></div><p class="paper-loading" role="status"></p></div></div>'+
  '<div class="paper-panel">'+
  '<div class="paper-itinerary" id="paper-itinerary"><h3></h3><ol></ol></div>'+
  '<div class="paper-controls">'+
  '<button type="button" class="paper-play" disabled>'+controlIcon('play')+'</button>'+
  '<input class="paper-progress" type="range" min="0" max="55" step="0.1" value="0" disabled>'+
  '<span class="paper-time">0:00 / 0:55</span>'+
  '<button type="button" class="paper-sound" disabled>'+controlIcon('sound')+'</button>'+
  '<button type="button" class="paper-list" aria-controls="paper-itinerary" aria-expanded="false" disabled>'+
  '<svg class="control-icon" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="M3 5h1m3 0h10M3 10h1m3 0h10M3 15h1m3 0h10"/></svg></button></div></div>';
 const view=host.querySelector('.paper-view'),itinerary=host.querySelector('.paper-itinerary');
 const browse=host.querySelector('.paper-list');
 const shell=host.querySelector('.paper-shell'),stage=host.querySelector('.paper-stage'),status=host.querySelector('.paper-loading'),button=host.querySelector('.paper-play'),range=host.querySelector('.paper-progress'),clock=host.querySelector('.paper-time');
 const track=createTrack(mapCities[cityId]?cityId:'xian'),soundButton=host.querySelector('.paper-sound');
 let soundOn=mapSoundPreference===undefined?musicEnabled:mapSoundPreference;
 let audioAttempt=0,cue=-2,layoutFrame=0;
 function toggleItinerary(open){
  host.classList.toggle('show-stops',open);
  browse.setAttribute('aria-expanded',String(open));
 }
 const routes=config.stops.map((site,i)=>{
  const li=document.createElement('li');
  const mark=document.createElement('button');mark.type='button';mark.disabled=true;
  mark.innerHTML='<span class="stop-number">0'+(i+1)+'</span><span class="stop-label"></span>';
  mark.addEventListener('click',()=>{
   const mobile=browse.getAttribute('aria-expanded')==='true';
   toggleItinerary(false);
   seek(stopTimes[i]+1.7);
   if(mobile)browse.focus();
  });
  li.appendChild(mark);itinerary.querySelector('ol').appendChild(li);
  return mark;
 });
 browse.addEventListener('click',()=>{
  const show=browse.getAttribute('aria-expanded')!=='true';
  toggleItinerary(show);
  if(show)routes[Math.max(0,cue)].focus();
 });
 host.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&browse.getAttribute('aria-expanded')==='true'){
   event.stopPropagation();toggleItinerary(false);browse.focus();
  }
 });
 view.addEventListener('click',()=>toggleItinerary(false));
 function updateStops(){
  const now=t>=6&&t<46?stopAt(t):-1;
  if(now===cue)return;
  cue=now;
  routes.forEach((node,i)=>node.setAttribute('aria-current',String(i===cue)));
  if(cue>=0&&!browse.offsetWidth&&!itinerary.contains(document.activeElement)){
   const row=routes[cue].getBoundingClientRect(),area=itinerary.getBoundingClientRect();
   if(row.top<area.top)itinerary.scrollTop-=area.top-row.top;
   else if(row.bottom>area.bottom)itinerary.scrollTop+=row.bottom-area.bottom;
  }
 }
 function setControls(ready){
  button.disabled=range.disabled=browse.disabled=!ready;
  soundButton.disabled=!ready||!track.available;
  routes.forEach(node=>node.disabled=!ready);
 }

 if(!track.available)soundOn=false;
 function updateSoundButton(){
  soundButton.setAttribute('aria-pressed',String(soundOn));
  soundButton.title=tr(soundOn?'关闭地图音乐':'开启地图音乐');
  soundButton.setAttribute('aria-label',soundButton.title);
 }
 function startTrack(){
  if(!soundOn||!playing)return;
  const attempt=++audioAttempt;
  const result=track.play(()=>t);
  if(result)result.catch(()=>{
   if(!destroyed&&attempt===audioAttempt){soundOn=false;updateSoundButton();}
  });
 }
 soundButton.addEventListener('click',()=>{
  soundOn=!soundOn;mapSoundPreference=soundOn;updateSoundButton();
  if(soundOn)startTrack();else{audioAttempt++;track.pause();}
 });
 updateSoundButton();
 function updatePlayButton(){
  const icon=playing?'pause':t>=55?'replay':'play';
  if(button.dataset.icon===icon&&button.dataset.locale===I.locale)return;button.dataset.locale=I.locale;
  const label=tr(playing?'暂停':t>=55?'重播':'播放');
  button.dataset.icon=icon;button.innerHTML=controlIcon(icon);
  button.setAttribute('aria-label',label);button.title=label;
 }
 function stop(){playing=false;audioAttempt++;track.pause();cancelAnimationFrame(raf);raf=0;last=0;updatePlayButton();}
 function error(message){if(destroyed)return;failed=true;stop();status.hidden=false;status.textContent=message;setControls(false);}
 function draw(){if(!scene||destroyed||failed)return;const start=performance.now();scene.frame(t);updateStops();const seconds=Math.floor(t);
   const stamp='0:'+String(seconds).padStart(2,'0')+' / 0:55';
   if(clock.textContent!==stamp)clock.textContent=stamp;
   range.value=t;range.style.setProperty('--played',(t/55*100)+'%');
   range.setAttribute('aria-valuetext',I.format('map.time',{seconds}));updatePlayButton();
   if(performance.now()-start>45)slow++;else slow=Math.max(0,slow-1);if(slow>20){scene.downgrade();slow=0;}
 }
 function tick(now){raf=0;if(!playing||destroyed||document.hidden)return;const delta=last?Math.min(.15,(now-last)/1000):0;last=now;t=Math.min(55,soundOn&&!track.paused?track.currentTime:t+delta);if(now-paint>=1000/30){draw();paint=now;}if(t>=55){draw();stop();return;}raf=requestAnimationFrame(tick);}
 function play(){if(destroyed||failed||button.disabled)return;if(t>=55)t=0;playing=true;last=0;startTrack();updatePlayButton();if(!raf)raf=requestAnimationFrame(tick);}
 function resize(){
  if(destroyed)return;
  // Measure the actual usable region, including the SDK insets, text
  // wrapping and the playback controls. Keep the artwork at its native 9:16.
  const save=host.parentElement.querySelector('.map-save-status');
  if(save)host.style.setProperty('--save-height',(save.offsetHeight+6)+'px');
  const w=Math.floor(Math.min(view.clientWidth,view.clientHeight*9/16));
  if(w<1)return;
  const h=w*16/9;
  shell.style.width=w+'px';shell.style.height=h+'px';
  stage.style.transform='scale('+(w/1080)+')';
  if(scene){scene.resize(w,h);if(!button.disabled)draw();}
  if(!browse.offsetWidth)toggleItinerary(false);
 }
 function scheduleLayout(){
  cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(resize);
 }
 function seek(next){
  if(destroyed||failed||button.disabled)return;
  t=Math.max(0,Math.min(55,next));track.currentTime=t;last=0;draw();
  if(t>=55&&playing)stop();
 }
 button.addEventListener('click',()=>playing?stop():play());
 range.addEventListener('input',()=>seek(Number(range.value)));
 function visibility(){if(document.hidden)stop();}document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',scheduleLayout);
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(scheduleLayout):null;
 if(observer)observer.observe(view);
 const refreshLocale=()=>{
  browse.title=I.format('map.index');
  browse.setAttribute('aria-label',browse.title);
  itinerary.querySelector('h3').textContent=I.format('map.tour');
  config.stops.forEach((site,i)=>{
   const name=I.locale==='en'?site.en:site.cn;
   routes[i].querySelector('.stop-label').textContent=name;
   routes[i].setAttribute('aria-label',I.format('map.jump',{name,n:i+1}));
  });
  scheduleLayout();range.setAttribute('aria-label',tr('地图动画进度'));if(!failed)status.textContent=I.format('map.unfold',{city:tr(config.name)});updateSoundButton();updatePlayButton();if(scene)draw();};
 const unsubscribe=I.onChange(refreshLocale);refreshLocale();
 resize();try{scene=createPaperScene(stage,error,cityId);scene.ready.then(()=>{if(destroyed)return;status.hidden=true;setControls(true);resize();draw();if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden)play();}).catch(()=>error(tr('地图素材未能加载，请返回小食堂后重试。')));}catch{error(tr('当前设备无法显示立体地图，请返回小食堂。'));}
 return {destroy(){if(destroyed)return;destroyed=true;unsubscribe();stop();track.dispose();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',scheduleLayout);cancelAnimationFrame(layoutFrame);if(observer)observer.disconnect();if(scene)scene.dispose();host.innerHTML='';},inspect:()=>({time:t,playing,failed,music:track.inspect(),scene:scene&&scene.inspect()})};
}};
