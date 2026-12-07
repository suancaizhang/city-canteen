const fs=require('fs');let p='src/main.js',s=fs.readFileSync(p,'utf8');
s=s.replace('function syncFood(){renderer.shadowMap.needsUpdate=true;','function syncFood(){renderer.shadowMap.needsUpdate=true;if(xianVisual){xianVisual.update(s,st);dirty=true;return;}');
s=s.replaceAll("st=K.stepState('spread')","st=K.stepState(city.steps[0].kind)");
s=s.replace("st=K.stepState(city.steps[s.step].kind);ui();wake();","st=K.stepState(city.steps[s.step].kind);syncFood();ui();wake();");
s=s.replace("$('hint').textContent=hints[st.kind];$('scene-tip').textContent=tips[st.kind];","$('hint').textContent=city.id==='xian'?city.steps[s.step].hint:hints[st.kind];$('scene-tip').textContent=city.id==='xian'?city.steps[s.step].hint:tips[st.kind];");
s=s.replace("st.heatStopped?'已捞面':st.heating?'捞面出锅':'开火煮面'","st.heatStopped?(city.id==='xian'?'已起馍':'已捞面'):st.heating?(city.id==='xian'?'起馍出锅':'捞面出锅'):(city.id==='xian'?'开火烙馍':'开火煮面')");
s=s.replace("control('按住这里，也能拖臊子入碗'","control(city.id==='xian'?'按住拖入三份腊汁肉':'按住这里，也能拖臊子入碗'");
s=s.replace("st.kind==='serve'?'把面碗拖到出餐区'","st.kind==='serve'?(city.id==='xian'?'把肉夹馍拖到出餐区':'把面碗拖到出餐区')");
s=s.replace("$('feedback').textContent=message;","if(city.id==='xian'){if(st.kind==='chop')message='已剁 '+st.cuts+' / 6 刀';if(st.kind==='roll')message=st.rolled?'馍已切开，可以夹肉':'按住馍左侧，横向划到右侧';if(st.kind==='heat')message=st.heatStopped?'馍已起锅 · 火候 '+st.heatScore+' 分':st.heating?'绿色区间起馍，留住外酥里软':'点左边烙馍炉开火';if(st.kind==='serve')message='把夹好的馍拖到右边出餐托盘';} $('feedback').textContent=message;");
s=s.replace("'再开一轮成都小食堂'","'再开一轮'+city.name+'小食堂'");
const start=s.indexOf('function showHome()'),end=s.indexOf('function togglePause()',start);
s=s.slice(0,start)+`function switchCity(id){
 if(city.id===id){reset();return;}
 const geometries=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));if(o.shadow&&o.shadow.map)o.shadow.map.dispose();});materials.forEach(m=>{Object.values(m).forEach(v=>{if(v&&v.isTexture)textures.add(v);});if(m.uniforms)Object.values(m.uniforms).forEach(v=>{if(v.value&&v.value.isTexture)textures.add(v.value);});});textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());pickables.forEach(o=>{o.geometry.dispose();o.material.dispose();});pickables.length=0;staticMeshes.length=0;mats.clear();xianVisual=null;
 city=window.KitchenData.cities.find(c=>c.id===id);s=K.session(city);st=K.stepState(city.steps[0].kind);buildScene();resize();renderer.shadowMap.needsUpdate=true;reset();
}
function showHome(){if(drag){st.gesture=null;drag=null;tool.visible=false;}homeOpen=true;modal('一城一味，今天吃什么？','<p>成都担担面 · 西安肉夹馍<br>选一间小食堂，招呼四位街坊。</p><div class="cities">敬请期待：北京 · 上海 · 广州<br>重庆 · 武汉 · 长沙</div>',[['进入成都 · 重新开张',()=>switchCity('chengdu'),city.id==='chengdu'],['进入西安 · 重新开张',()=>switchCity('xian'),city.id==='xian'],...(!resultOpen&&!s.completed?[['继续刚才这一单',()=>{homeOpen=false;paused=false;closeModal();}]]:[])],'城市小食堂');dirty=true;}
`+s.slice(end);
s=s.replace('revision:T.REVISION,webgl:2','city:city.id,revision:T.REVISION,webgl:2');s=s.replace('coverage:st.coverage,portions:st.portions','coverage:st.coverage,cuts:st.cuts,rolled:st.rolled,portions:st.portions');
fs.writeFileSync(p,s);
