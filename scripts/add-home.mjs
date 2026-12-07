import fs from 'node:fs';
const cities=[['beijing','北京','BEIJING','炸酱面','胡同里的酱香','面'],['shanghai','上海','SHANGHAI','生煎包','弄堂口的滋啦声','包'],['guangzhou','广州','GUANGZHOU','肠粉','骑楼下的热辣辣','粉'],['chengdu','成都','CHENGDU','担担面','玉林巷口，巴适得很','担'],['chongqing','重庆','CHONGQING','重庆小面','山城醒在一碗麻辣里','辣'],['xian','西安','XI’AN','肉夹馍','城墙根下，趁热咥','馍'],['wuhan','武汉','WUHAN','热干面','江城过早，拌出酱香','拌']];
const cards=cities.map(([id,name,en,dish,line,glyph],i)=>`<article class="lobby-card city-${id}"><button class="city-enter" data-city="${id}" aria-label="进入${name} · ${dish}" disabled><span class="card-top"><span class="city-en">${en}</span><span class="city-index">0${i+1}</span></span><span class="card-main"><span><strong>${name}</strong><span class="city-dish">${dish}</span></span><span class="food-seal" aria-hidden="true">${glyph}</span></span><span class="city-line">${line}</span><span class="card-bottom"><span class="city-lock">地图动画待解锁</span><b>开灶 ↗</b></span></button><button class="city-replay" data-replay="${id}" hidden>重看${name}城市地图动画</button></article>`).join('\n');
const lobby=`<section id="lobby" class="lobby" aria-labelledby="lobby-title">
<div class="lobby-masthead"><div class="lobby-brand"><span class="seal">食</span><span>城市小食堂<small>中国胃 · 一城一味</small></span></div><span class="lobby-edition">七城营业<br><b>VOL. 01</b></span></div>
<div class="lobby-hero"><span class="hero-caption">跟着一口好味道，走进一座城</span><h1 id="lobby-title" tabindex="-1">今天，<br>从哪儿开灶？</h1><p>亲手做一道招牌菜，<br>收藏一段城市地图动画。</p><div class="hero-journey" aria-hidden="true"><svg viewBox="0 0 260 110" fill="none"><path d="M4 87H256M12 87V57L40 39L68 57V87M25 87V65H54V87M80 87V41H113V87M76 41L96 22L117 41M84 58H108M126 87L144 60L161 87M168 87V34H181V87M163 34H185L174 13L163 34M196 87V50H224V87M190 50L210 31L230 50M233 87V67L253 58M4 101C54 88 74 113 126 100S204 91 256 100" stroke="currentColor" stroke-width="2"/><path d="M95 22V12M174 13V3M210 31V22" stroke="currentColor" stroke-width="2"/></svg><span>一城一味 · 烟火相逢</span></div><div class="lobby-collection"><span>我的城市旅程</span><strong id="lobby-progress">0 <small>/ 7 已收藏</small></strong></div></div>
<button id="lobby-resume" class="lobby-resume" hidden>继续刚才这一单 <span>→</span></button>
<div class="lobby-menu-heading"><h2>选一座城，尝一口鲜</h2><span>七道招牌 · 亲手制作</span></div>
<p id="lobby-status" class="lobby-status" role="status">正在准备菜单，请稍候…</p><div class="lobby-grid">${cards}</div>
<div class="lobby-rule"><span>收藏城市地图动画</span><p>任意一单达到 <b>80 分</b>，且<b>配料全对</b>，<br>就能看见这座城市在纸上慢慢立起。</p></div>
<div class="lobby-coming"><span>下一站，敬请期待</span><p>长沙 · 杭州 · 苏州 · 南京 · 厦门</p></div><div class="lobby-signoff">慢慢做，好好吃。<span>城市小食堂</span></div>
</section>`;
let html=fs.readFileSync('src/index.html','utf8');html=html.replace('<body>','<body data-screen="home">\n'+lobby);html=html.replace('<button id="pause">暂停</button>','<button id="home-nav">首页</button><button id="pause">暂停</button>');fs.writeFileSync('src/index.html',html);
let s=fs.readFileSync('src/main.js','utf8');
s=s.replace("mapRewards.ready.then(()=>{if(homeOpen&&$('modal-kicker').textContent==='城市小食堂')showHome();});","mapRewards.ready.then(refreshLobby);");
s=s.replace('homeOpen=false,lost=false','homeOpen=true,lost=false');
s=s.replace('let renderer,scene,camera,','let hasSession=false,booting=false;\nlet renderer,scene,camera,');
s=s.replace("function resize(){if(!renderer)return;","function resize(){if(!renderer||document.body.dataset.screen==='home')return;");
const start=s.indexOf('function showHome()'),end=s.indexOf('function togglePause()',start);
s=s.slice(0,start)+`function refreshLobby(){
 let count=0;for(const c of playable){const card=document.querySelector('.city-'+c.id),unlocked=mapRewards.has(c.id);if(unlocked)count++;card.classList.toggle('collected',unlocked);card.querySelector('.city-lock').textContent=unlocked?'✦ 地图动画已收藏':'地图动画待解锁';card.querySelector('.city-replay').hidden=!unlocked;}
 $('lobby-progress').innerHTML=count+' <small>/ 7 已收藏</small>';
 $('lobby-resume').hidden=!hasSession||resultOpen||s.completed||lost;
 if(!$('lobby-resume').hidden)$('lobby-resume').innerHTML='继续刚才这一单 · '+city.name+'<span>→</span>';
}
function kitchenScreen(){document.body.dataset.screen='kitchen';$('lobby').hidden=true;homeOpen=false;}
function showHome(){
 if(drag){st.gesture=null;drag=null;tool.visible=false;bowl.position.copy(bowlPos);}
 homeOpen=true;stopMap();$('modal').hidden=true;document.body.dataset.screen='home';$('lobby').hidden=false;cancelAnimationFrame(raf);raf=0;last=0;refreshLobby();document.title='城市小食堂 · 选一座城，开一间食堂';window.scrollTo(0,0);$('lobby-title').focus();
}
async function enterCity(id){
 if(booting||!playable.some(c=>c.id===id))return;
 kitchenScreen();window.scrollTo(0,0);
 if(hasSession&&!lost){switchCity(id);resize();return;}
 if(lost){$('loading').hidden=false;return;}
 booting=true;city=playable.find(c=>c.id===id);s=K.session(city);st=K.stepState(city.steps[0].kind);$('loading').hidden=false;$('loading').textContent='正在准备'+city.name+'灶台…';await boot();booting=false;
}
function resumeKitchen(){if(!hasSession||lost)return;kitchenScreen();paused=false;resize();closeModal();window.scrollTo(0,0);}
`+s.slice(end);
s=s.replace('function wake(){if(!raf','function wake(){if(!renderer||!readyAt)return;if(!raf');
s=s.replace("$('next').addEventListener('click',next);$('home').addEventListener('click',e=>{e.preventDefault();showHome();});","$('next').addEventListener('click',next);");
s=s.replace(' bindTouchButtons();',' hasSession=true;');
s=s.replace('boot();\n',`$('home').addEventListener('click',e=>{e.preventDefault();showHome();});$('home-nav').addEventListener('click',showHome);
document.querySelectorAll('[data-city]').forEach(b=>{b.disabled=false;b.addEventListener('click',()=>enterCity(b.dataset.city));});
document.querySelectorAll('[data-replay]').forEach(b=>b.addEventListener('click',()=>showMap(b.dataset.replay,showHome)));
$('lobby-resume').addEventListener('click',resumeKitchen);bindTouchButtons();refreshLobby();$('lobby-status').textContent='第一单不限时，跟着提示慢慢来。';
if(window.CanteenStartup)window.CanteenStartup.ready();
const directCity=new URLSearchParams(location.search).get('city');
if(playable.some(c=>c.id===directCity))enterCity(directCity);else showHome();
`);
fs.writeFileSync('src/main.js',s);
