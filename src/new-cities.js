// Extend this H5 without changing the shared seven-city game's ingredient/save keys.
const step=(kind,title,hint,tool)=>({kind,title,hint,tool});
const season=step('season','照小票加料','照小票选择配料，再按住食物拖动撒开。','配料碟');
const serve=step('serve','出餐啦','把做好的食物从台面拖到右侧出餐区。','餐盘');
export function addNewCities(data){
 const additions=[
  {id:'zhangjiajie',name:'张家界',dish:'土家三下锅',sign:'山间土家灶',color:'#855238',glyph:'锅',art:'hotpot',intro:'焯料、切配、合锅，山里的一锅热乎。',addons:['青椒','蒜苗','辣椒'],steps:[step('heat','焯好食材','点左侧灶台开火，在绿色区间捞出食材。','漏勺'),step('chop','切配锅中料','在中央砧板上竖向短划六刀，把熟料切好。','菜刀'),step('fill','合入一锅香','从左侧料碟拖三份切配好的食材到中央铁锅。','夹子'),step('stir','翻拌出锅气','按住锅里的食材，沿锅画两圈，让香味融合。','锅铲'),season,serve],voice:{great:['这一锅热乎，土家风味足！','山里这一口，越吃越香！'],okay:'先吃这一锅，下回火候再稳些。',wrong:'老板，锅里的配料和小票不一样。',late:'赶路先走啦，下次再来吃这一锅。'}},
  {id:'hangzhou',name:'杭州',dish:'东坡肉',sign:'湖畔东坡小馆',color:'#986143',glyph:'酥',art:'pork',intro:'肉切成方，酱汁慢收，留一口软糯。',addons:['葱花','姜丝','酱汁'],steps:[step('chop','把五花肉切方','在中央砧板上竖向短划六刀，把五花肉切成方块。','菜刀'),step('spread','刷上红亮酱汁','按住肉块来回刷，让酱汁均匀裹住表面。','酱勺'),step('fill','码入砂锅','从左侧肉碟拖三份酱好的肉到中央砂锅。','夹子'),step('heat','慢炖收浓汁','点左侧灶台开火，绿色区间起锅，收出红亮浓汁。','锅铲'),season,serve],voice:{great:['酥糯不腻，这口东坡肉好！','酱汁红亮，配一碗饭正好。'],okay:'先尝这一份，下回收汁再讲究些。',wrong:'老板，这份配料和我点的不一样。',late:'赶时间先走啦，下回再来湖边吃。'}}
 ];
 for(const city of additions)if(!data.cities.some(c=>c.id===city.id))data.cities.push(city);
 data.coming=data.coming.filter(name=>!additions.some(c=>c.name===name));
}
export const newCityDetails={
 changsha:{en:'CHANGSHA',heading:'夜市亮灯，外酥里嫩。',note:'豆腐炸酥，六孔灌汁。<br>一口鲜辣，接住长沙的夜。',wall:'#8a806b',accent:'#854631',source:'黑豆腐 · 三份',heat:['开火炸豆腐','捞出豆腐','已炸好'],load:'取一勺热汤汁',fillControl:'按住拖入三份豆腐',foldHint:'依次点六个金色标记，给豆腐戳孔灌汁。'},
 zhangjiajie:{en:'ZHANGJIAJIE',heading:'山间小灶，一锅热乎。',note:'焯料、切配，再合锅翻拌。<br>三下锅，一锅盛下土家烟火。',wall:'#8f9076',accent:'#79513a',source:'切配熟料 · 三份',heat:['开火焯料','捞出食材','已焯好'],fillControl:'按住拖入三份锅中料'},
 hangzhou:{en:'HANGZHOU',heading:'湖边慢炖，酱香红亮。',note:'五花肉切方，酱汁慢慢收。<br>一块软糯，尝一口湖畔滋味。',wall:'#a7a58c',accent:'#795940',source:'酱好五花肉 · 三份',heat:['开火慢炖','收汁起锅','已收汁'],load:'取一勺红烧酱汁',fillControl:'按住拖入三份五花肉'}
};
