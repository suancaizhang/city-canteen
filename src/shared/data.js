(function(){
 'use strict';
 function s(kind,title,hint,tool){return {kind:kind,title:title,hint:hint,tool:tool};}
 var noodleHeat=s('heat','煮面出锅','点开火，指针进入绿色区间时捞面。','漏勺');
 var mix=s('stir','把面拌匀','按住碗里的面，顺时针沿着碗画两圈。','筷子');
 var season=s('season','照小票加料','看清客人的要求，配料可以点选或取消。','配料碟');
 var serve=s('serve','出餐啦','把做好的食物从台面拖到右侧出餐区。','餐盘');
 var cities=[
 {id:'beijing',name:'北京',dish:'炸酱面',sign:'胡同面馆',color:'#a46a3e',glyph:'面',art:'noodle',intro:'一碗酱香，盛下胡同里的烟火。',addons:['黄瓜丝','葱花','萝卜丝'],steps:[s('chop','切好菜码','在砧板上，从上往下划六刀。','菜刀'),noodleHeat,s('spread','拌入炸酱','按住面碗涂开酱汁，让酱香铺满面条。','酱勺'),season,mix,serve]},
 {id:'shanghai',name:'上海',dish:'生煎包',sign:'弄堂生煎铺',color:'#817348',glyph:'包',art:'bao',intro:'褶子慢慢捏，锅底等一声滋啦。',addons:['芝麻','葱花','香醋'],steps:[s('spread','擀开面皮','按住面团来回擀，铺开一张圆面皮。','擀面杖'),s('fill','包入肉馅','从左侧馅碟拖三份肉馅到面皮中央。','馅勺'),s('fold','捏出包子褶','依次点亮面皮边缘的六个折点。','手指'),s('heat','煎出金黄底','点开火，在绿色区间起锅，留住底部酥香。','锅铲'),season,serve]},
 {id:'guangzhou',name:'广州',dish:'肠粉',sign:'街坊肠粉档',color:'#7a8865',glyph:'粉',art:'roll',intro:'薄薄一层米浆，卷起街坊的早晨。',addons:['葱花','生菜','酱汁'],steps:[s('spread','摊匀米浆','在蒸盘内按住拖动，让米浆薄薄铺开。','米浆勺'),s('fill','铺好馅料','从左侧馅碟拖三份馅料进蒸盘。','馅勺'),s('heat','上屉蒸熟','点开火，在绿色区间揭盖取出。','蒸盘'),s('roll','卷起肠粉','从食物左侧向右划，把肠粉轻轻卷起来。','刮板'),season,serve]},
 {id:'chengdu',name:'成都',dish:'担担面',sign:'巷口担担面',color:'#ad6043',glyph:'担',art:'noodle',intro:'红油、臊子和面，一碗热热闹闹。',addons:['红油','葱花','芽菜'],steps:[s('spread','调好碗底','按住碗底刷开酱料，先备好这一口香。','调料勺'),noodleHeat,s('fill','舀上臊子','从左侧臊子碟拖三勺到面碗里。','臊子勺'),season,mix,serve]},
 {id:'chongqing',name:'重庆',dish:'重庆小面',sign:'山城小面馆',color:'#9e4d39',glyph:'辣',art:'noodle',intro:'锅里翻滚的面，配上山城的热辣。',addons:['辣椒','葱花','青菜'],steps:[s('spread','调一碗底料','在碗底按住拖动，把调料铺开。','调料勺'),noodleHeat,s('fill','挑面入碗','从左侧漏勺把三束面拖入面碗。','漏勺'),season,mix,serve]},
 {id:'xian',name:'西安',dish:'肉夹馍',sign:'城门口馍铺',color:'#a5793d',glyph:'馍',art:'mo',intro:'馍要香，肉要碎，夹满了才满足。',addons:['青椒','香菜','卤汁'],steps:[s('heat','烙好白吉馍','点开火，等指针进入绿色区间翻出烙馍。','锅铲'),s('chop','把肉剁碎','从上往下连续划六刀，肉会越剁越细。','菜刀'),s('roll','横切开馍','沿着馍的中线，从左向右划开。','小刀'),s('fill','把肉夹满','从左侧肉碟拖三份肉到馍的中间。','夹肉勺'),season,serve]},
 {id:'wuhan',name:'武汉',dish:'热干面',sign:'过早热干面',color:'#957643',glyph:'拌',art:'noodle',intro:'把芝麻酱拌开，让过早有滋有味。',addons:['葱花','萝卜丁','辣椒'],steps:[noodleHeat,s('spread','淋上芝麻酱','按住面碗拖动，让芝麻酱铺开。','酱勺'),season,mix,serve]},
 {id:'changsha',name:'长沙',dish:'臭豆腐',sign:'夜市豆腐摊',color:'#655d48',glyph:'香',art:'tofu',intro:'外皮酥起来，灌一勺鲜辣的热汤。',addons:['辣椒','香菜','蒜蓉'],steps:[s('fill','下锅炸豆腐','把左侧豆腐逐份拖入锅中，共三份。','夹子'),s('heat','炸到外酥','点开火，在绿色区间捞出豆腐。','漏勺'),s('fold','给豆腐戳孔','点一下六个标记处，给汤汁留好位置。','竹签'),s('spread','浇入热汤汁','按住豆腐拖动，让每一块都沾上汤汁。','汤勺'),season,serve]}
 ];
 var voices={
 beijing:{great:['嘿，这碗面够地道！','酱香足，吃着舒坦！'],okay:'这碗先收下，酱和面再拌匀点儿。',wrong:'老板，菜码儿跟我点的不一样呀。',late:'得嘞，我先赶路，回头再来吃面。'},
 shanghai:{great:['嗲！这生煎底子煎得香。','一口鲜，弄堂里的好味道。'],okay:'味道还可以，底子再煎讲究一点。',wrong:'老板，配料弄错啦，照小票再看看。',late:'来不及了呀，下一趟再来买。'},
 guangzhou:{great:['好食！呢碟肠粉够滑。','唔该晒，热辣辣正好食！'],okay:'收下啦，下次肠粉再整滑啲。',wrong:'唔该，配料唔啱，帮我睇下张单。',late:'赶时间，下次再嚟食啦。'},
 chengdu:{great:['巴适得板，这碗面安逸！','臊子香得很，老板手艺要得！'],okay:'要得，下回火候再拿稳点哈。',wrong:'老板，佐料整岔了，照单子再看哈。',late:'等不赢咯，我先走，下盘再来。'},
 chongqing:{great:['要得！这碗小面吃起巴适。','麻辣够味，老板整得好！'],okay:'这碗先吃起，下回火候再稳点。',wrong:'老板，佐料不对头，和我喊的不一样。',late:'赶时间，先走一步，下回来吃。'},
 xian:{great:['嘹咋咧！这馍夹得实在。','馍香肉烂，吃着就是美！'],okay:'还成，再把馍烙香些就更美了。',wrong:'老板，夹的料不对，看看咱这单。',late:'咱有事先走，下回再来咥馍。'},
 wuhan:{great:['蛮扎实！这碗热干面拌得香。','芝麻酱香得很，过早就要这一口！'],okay:'先吃着，下回再拌匀点就更好了。',wrong:'老板，佐料搞岔了，看哈小票咧。',late:'等不及了，赶着上班，明早再来。'},
 changsha:{great:['呷起来蛮有味，外酥里嫩！','这口够味！夜宵就认你这一摊。'],okay:'先呷着，下回再炸酥一点。',wrong:'老板，配料放错哒，照单子看一眼。',late:'等不及哒，下次路过再来呷。'}
 };
 cities.forEach(function(c){c.voice=voices[c.id];});
 window.KitchenData={version:'2.3.0',cities:cities,coming:['杭州','苏州','南京','天津','青岛','厦门','昆明','扬州','福州','南昌','贵阳','哈尔滨'],customers:['早起的街坊','熟客小林','路过的饭搭子','赶时间的邻居']};
}());
