import {createPaperScene} from './paper-scene.js';
import {controlIcon} from './control-icon.js';
import {mapCities} from './map-cities.js';

let mapSoundPreference;
window.CanteenMapReplay={mount(host,cityId='xian',musicEnabled,createTrack){
 const I=window.CanteenI18n,tr=I.text;
 const config=mapCities[cityId]||mapCities.xian;
 let scene,raf=0,t=0,last=0,paint=0,playing=false,destroyed=false,slow=0,failed=false;
 host.innerHTML='<div class="paper-shell"><div class="paper-stage"><div class="paper-title">'+config.title+'</div><div class="paper-station"></div></div><p class="paper-loading" role="status">正在展开'+config.name+'地图…</p></div><div class="paper-controls"><button type="button" class="paper-play" aria-label="播放" title="播放" disabled>'+controlIcon('play')+'</button><input class="paper-progress" type="range" min="0" max="55" step="0.1" value="0" aria-label="地图动画进度"><button type="button" class="paper-sound" disabled>'+controlIcon('sound')+'</button><span class="paper-time">0:00 / 0:55</span></div>';
 const shell=host.querySelector('.paper-shell'),stage=host.querySelector('.paper-stage'),status=host.querySelector('.paper-loading'),button=host.querySelector('.paper-play'),range=host.querySelector('.paper-progress'),clock=host.querySelector('.paper-time');
 const track=createTrack(mapCities[cityId]?cityId:'xian'),soundButton=host.querySelector('.paper-sound');
 let soundOn=mapSoundPreference===undefined?musicEnabled:mapSoundPreference;
 let audioAttempt=0;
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
 function error(message){if(destroyed)return;failed=true;stop();status.hidden=false;status.textContent=message;button.disabled=true;range.disabled=true;}
 function draw(){if(!scene||destroyed||failed)return;const start=performance.now();scene.frame(t);const seconds=Math.floor(t);
   const stamp='0:'+String(seconds).padStart(2,'0')+' / 0:55';
   if(clock.textContent!==stamp)clock.textContent=stamp;
   range.value=t;range.style.setProperty('--played',(t/55*100)+'%');
   range.setAttribute('aria-valuetext',I.format('map.time',{seconds}));updatePlayButton();
   if(performance.now()-start>45)slow++;else slow=Math.max(0,slow-1);if(slow>20){scene.downgrade();slow=0;}
 }
 function tick(now){raf=0;if(!playing||destroyed||document.hidden)return;const delta=last?Math.min(.15,(now-last)/1000):0;last=now;t=Math.min(55,soundOn&&!track.paused?track.currentTime:t+delta);if(now-paint>=1000/30){draw();paint=now;}if(t>=55){draw();stop();return;}raf=requestAnimationFrame(tick);}
 function play(){if(destroyed||failed||button.disabled)return;if(t>=55)t=0;playing=true;last=0;startTrack();updatePlayButton();if(!raf)raf=requestAnimationFrame(tick);}
 function resize(){if(destroyed)return;const css=getComputedStyle(document.documentElement),top=parseFloat(css.getPropertyValue('--content-top'))||0,bottom=parseFloat(css.getPropertyValue('--safe-area-inset-bottom'))||0;const maxH=Math.max(180,window.innerHeight-300-top-bottom),w=Math.min(host.clientWidth,maxH*9/16);shell.style.width=w+'px';shell.style.height=w*16/9+'px';stage.style.transform='scale('+(w/1080)+')';if(scene){scene.resize(w,w*16/9);if(!button.disabled)draw();}}
 button.addEventListener('click',()=>playing?stop():play());range.addEventListener('input',()=>{t=Number(range.value);track.currentTime=t;last=0;draw();});
 function visibility(){if(document.hidden)stop();}document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',resize);
 const refreshLocale=()=>{range.setAttribute('aria-label',tr('地图动画进度'));if(!failed)status.textContent=I.format('map.unfold',{city:tr(config.name)});updateSoundButton();updatePlayButton();if(scene)draw();};
 const unsubscribe=I.onChange(refreshLocale);refreshLocale();
 resize();try{scene=createPaperScene(stage,error,cityId);scene.ready.then(()=>{if(destroyed)return;status.hidden=true;button.disabled=false;soundButton.disabled=!track.available;resize();draw();if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden)play();}).catch(()=>error(tr('地图素材未能加载，请返回小食堂后重试。')));}catch{error(tr('当前设备无法显示立体地图，请返回小食堂。'));}
 return {destroy(){if(destroyed)return;destroyed=true;unsubscribe();stop();track.dispose();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',resize);if(scene)scene.dispose();host.innerHTML='';},inspect:()=>({time:t,playing,failed,music:track.inspect(),scene:scene&&scene.inspect()})};
}};
