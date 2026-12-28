// Extend this H5 without changing the shared seven-city game's ingredient/save keys.
const step=(kind,title,hint,tool)=>({kind,title,hint,tool});
const season=step('season','照小票加料','照小票选择配料，再按住食物拖动撒开。','配料碟');
const serve=step('serve','出餐啦','把做好的食物从台面拖到右侧出餐区。','餐盘');
export function addNewCities(data){
 const additions=[
  {id:'zhangjiajie',name:'张家界',dish:'土家三下锅',sign:'山间土家灶',color:'#855238',glyph:'锅',art:'hotpot',intro:'焯料、切配、合锅，山里的一锅热乎。',addons:['青椒','蒜苗','辣椒'],steps:[step('heat','焯好食材','点左侧灶台开火，在绿色区间捞出食材。','漏勺'),step('chop','切配锅中料','在中央砧板上竖向短划六刀，把熟料切好。','菜刀'),step('fill','合入一锅香','从左侧料碟拖三份切配好的食材到中央铁锅。','夹子'),step('stir','翻拌出锅气','按住锅里的食材，沿锅画两圈，让香味融合。','锅铲'),season,serve],voice:{great:['这一锅热乎，土家风味足！','山里这一口，越吃越香！'],okay:'先吃这一锅，下回火候再稳些。',wrong:'老板，锅里的配料和小票不一样。',late:'赶路先走啦，下次再来吃这一锅。'}},
  {id:'hangzhou',name:'杭州',dish:'东坡肉',sign:'湖畔东坡小馆',color:'#986143',glyph:'酥',art:'pork',intro:'肉切成方，酱汁慢收，留一口软糯。',addons:['葱花','姜丝','酱汁'],steps:[step('chop','把五花肉切方','在中央砧板上竖向短划六刀，把五花肉切成方块。','菜刀'),step('spread','刷上红亮酱汁','按住肉块来回刷，让酱汁均匀裹住表面。','酱勺'),step('fill','码入砂锅','从左侧肉碟拖三份酱好的肉到中央砂锅。','夹子'),step('heat','慢炖收浓汁','点左侧灶台开火，绿色区间起锅，收出红亮浓汁。','锅铲'),season,serve],voice:{great:['酥糯不腻，这口东坡肉好！','酱汁红亮，配一碗饭正好。'],okay:'先尝这一份，下回收汁再讲究些。',wrong:'老板，这份配料和我点的不一样。',late:'赶时间先走啦，下回再来湖边吃。'}},
  {
   id:'tianjin', name:'天津', dish:'煎饼果子', sign:'海河煎饼摊',
   color:'#ad6938', glyph:'脆', art:'jianbing',
   intro:'绿豆面糊摊得薄，夹片馃箅儿，咬一口咔嚓响。',
   addons:['葱花','芝麻','辣酱'],
   steps:[
    step('spread','摊开绿豆面糊','在中央鏊子上按住来回拖，把绿豆面糊摊到边上。','竹耙'),
    step('egg','磕个鸡蛋','点一下煎饼正中心，打上一个鸡蛋。','鸡蛋'),
    step('flip','给煎饼翻面','从煎饼下沿向上划到上沿，翻一次面。','刮板'),
    step('glaze','刷上甜面酱','从饼的任一侧起，左右往返一次，共两划。可连划或分开划。','酱刷'),
    season,
    step('wrap','折饼夹馃箅儿','从饼的上沿正中、下沿正中各往饼心拖一次，裹住馃箅儿。','刮板'),
    serve
   ],
   voice:{
    great:['嚯，这馃箅儿咬着真脆！','绿豆面儿真香，再来一套！'],
    okay:'下回把面糊摊薄点儿就更好了。',
    wrong:'师傅，这套煎饼的料跟小票对不上呀。',
    late:'我先赶车去，明儿早上再来一套！'
   }
  },
  {
   id:'harbin', name:'哈尔滨', dish:'锅包肉', sign:'老道外小馆',
   color:'#a65634', glyph:'炸', art:'guobaorou',
   intro:'里脊挂糊炸得金黄，薄薄一层糖醋汁裹住脆壳。',
   addons:['葱丝','姜丝','胡萝卜丝'],
   steps:[
    step('chop','切里脊片','在中央砧板的里脊肉上竖向短划六刀。','菜刀'),
    step('spread','给肉片挂糊','按住中央肉片来回拖，把土豆淀粉糊抹匀。','料勺'),
    step('heat','炸出金黄脆壳','点左侧油锅开火，指针进入绿色区间再点一下捞肉。','漏勺'),
    step('toss','颠锅三次','从中央锅的下沿向上划到上沿，共划三次。','炒锅'),
    step('pour','淋上糖醋汁','沿锅中线从上往下划一次，让肉片挂上糖醋汁。','汤勺'),
    season, serve
   ],
   voice:{
    great:['外皮嘎嘣脆，里脊还嫩着呢！','这一口酸甜，真带劲儿！'],
    okay:'味儿挺好，下回再炸脆点儿。',
    wrong:'师傅，肉上撒的料跟我点的不一样啊。',
    late:'赶不上车啦，下回再来吃锅包肉！'
   }
  },
  {
   id:'kashgar', name:'喀什', dish:'烤包子', sign:'古城烤包子铺',
   color:'#a26a39', glyph:'烤', art:'samsa',
   intro:'羊肉拌上洋葱，四角折成方，贴着馕坑烤出酥壳。',
   addons:['芝麻','孜然','黑胡椒'],
   steps:[
    step('flatten','擀出方皮','从面团上端或下端起，上下往返两次，共四划。可连划或分开划。','擀面杖'),
    step('stir','拌匀羊肉馅','按住羊肉馅，绕着馅心朝同一方向画两整圈。','馅勺'),
    step('corners','四角包馅','把面皮的四个角各拖到中心一次，先折哪一角都行。','手指'),
    step('heat','馕坑烤包子','点左侧馕坑生火，指针进入绿色区间再点一下取包子。','烤钳'),
    season, serve
   ],
   voice:{
    great:['皮一掰就酥，肉汁全在里头！','洋葱的甜味都烤进羊肉里了！'],
    okay:'馅儿不错，四角再捏紧些就好。',
    wrong:'老板，包子上的调料和小票不一样。',
    late:'还得去赶巴扎，包子明天再买啦。'
   }
  },
  {
   id:'zibo', name:'淄博', dish:'淄博烧烤', sign:'八大局烤串摊',
   color:'#a55739', glyph:'串', art:'skewers',
   intro:'小饼压住烤串，一抽一卷，肉香全裹进饼里。',
   addons:['孜然','辣椒面','小葱'],
   steps:[
    step('skewer','穿好三串肉','在中央肉块上从下往上划三次，一次穿一串。','竹签'),
    step('heat','控好炭火','点左侧炭炉生火，指针进入绿色区间再点一下稳住火候。','炭炉'),
    step('flip','给肉串翻面','从肉串下端向上划到顶端，翻烤一次。','烤钳'),
    step('season','照小票撒料','照小票点配料，每次取一份，在肉串上拖动撒开。','配料碟'),
    step('pull','压饼抽签','从小饼左边向右横划一次，抽出竹签。','竹签'),
    step('roll','卷起烤肉饼','沿小饼中线从左向右划一次，把烤肉卷紧。','手指'),
    serve
   ],
   voice:{
    great:['小饼一卷，炭火香全在里头！','这串儿烤得滋滋冒油，真解馋！'],
    okay:'小饼挺软乎，下回把肉烤嫩点儿。',
    wrong:'老板，这卷饼里撒的料跟单子不一样。',
    late:'朋友催我了，改天再来撸串！'
   }
  },
  {
   id:'liuzhou', name:'柳州', dish:'螺蛳粉', sign:'柳江螺蛳粉店',
   color:'#a44c31', glyph:'粉', art:'luosifen',
   intro:'螺汤里卧着滑米粉，酸笋脆，腐竹吸足了红油。',
   addons:['花生','酸豆角','葱花'],
   steps:[
    step('heat','烫好米粉','点左侧烫粉锅开火，指针进入绿色区间再点一下捞粉。','漏勺'),
    step('pour','浇上螺汤','沿粉碗中线从上往下划一次，浇上热螺汤。','汤勺'),
    step('fill','添三样配菜','从左盘往中央碗里拖三次，酸笋、腐竹、木耳各一份。','夹子'),
    step('drizzle','淋一圈辣油','按住碗里的米粉，沿碗内侧画一整圈，淋上辣油。','油勺'),
    season, serve
   ],
   voice:{
    great:['酸笋够脆，这碗粉嗦得过瘾！','腐竹泡足了螺汤，咬一口真香！'],
    okay:'米粉挺滑，下回辣油淋匀点就好。',
    wrong:'老板，粉里的配料和我点的对不上。',
    late:'赶着过江呢，下回再来嗦粉！'
   }
  },
  {
   id:'shantou', name:'汕头', dish:'手打牛肉丸', sign:'小公园牛丸档',
   color:'#906043', glyph:'丸', art:'beefballs',
   intro:'双锤把牛肉打上劲，挤成圆丸，清汤里一汆就弹牙。',
   addons:['芹菜珠','蒜酥','白胡椒'],
   steps:[
    step('pound','双锤打牛肉','先点牛肉左侧，再点右侧，左右交替共敲八下。','双锤'),
    step('squeeze','挤出牛肉丸','每次用一根手指从肉泥左侧或右侧拖到中心，共三次。','手指'),
    step('heat','清汤汆丸','点左侧汤锅开火，指针进入绿色区间再点一下捞丸子。','漏勺'),
    step('pour','盛入牛肉汤','沿碗中线从上往下划一次，给牛肉丸添汤。','汤勺'),
    season, serve
   ],
   voice:{
    great:['这丸子一咬就弹，手打的功夫到家了！','汤清味鲜，牛肉丸越嚼越香！'],
    okay:'牛肉味够足，再多打点劲儿就更弹了。',
    wrong:'劳烦看下小票，牛丸汤里的配料放错啦。',
    late:'等不及喝汤了，下次再来吃丸子。'
   }
  },
  {
   id:'dali', name:'大理', dish:'玫瑰烤乳扇', sign:'洱海乳扇摊',
   color:'#a36058', glyph:'扇', art:'rushan',
   intro:'乳扇烤到微微起泡，抹一层玫瑰酱，趁软卷起来。',
   addons:['花生碎','芝麻','核桃碎'],
   steps:[
    step('lay','铺开乳扇','在中央烤架上从左向右横划一次，铺平乳扇。','竹筷'),
    step('heat','小火烤乳扇','点左侧烤炉开火，指针进入绿色区间再点一下取下乳扇。','烤钳'),
    step('flip','翻烤另一面','从乳扇下沿向上划到上沿，翻一次面。','竹筷'),
    step('spread','抹开玫瑰酱','按住中央乳扇来回拖，把玫瑰酱抹到边上。','酱勺'),
    season,
    step('roll','卷起乳扇','沿乳扇中线从左向右划一次，把玫瑰酱卷在里面。','竹筷'),
    serve
   ],
   voice:{
    great:['先是奶香，嚼着嚼着玫瑰味就出来了！','这乳扇烤得刚好，卷起来还软着呢！'],
    okay:'烤得挺香，下回玫瑰酱抹匀些。',
    wrong:'这卷乳扇加的料跟小票上写的不一样。',
    late:'得去洱海边会朋友了，回头再买一卷！'
   }
  },
  {
   id:'haikou', name:'海口', dish:'椰奶清补凉', sign:'骑楼清补凉摊',
   color:'#6d8060', glyph:'椰', art:'qingbuliang',
   intro:'鲜果切丁，豆子和西米铺底，碎冰上浇一勺鲜椰奶。',
   addons:['椰丝','花生碎','葡萄干'],
   steps:[
    step('split','剖开椰子','从中央椰子的顶部向下划到底，一次剖开椰壳。','椰刀'),
    step('chop','切水果丁','在中央砧板上竖向短划六刀，把水果切丁。','菜刀'),
    step('fill','铺好三样甜料','从左盘往中央碗里拖三次，红豆、绿豆、西米各一份。','料勺'),
    step('ice','加三勺碎冰','点碗的正中心三次，每次加一勺碎冰。','冰勺'),
    step('pour','浇上鲜椰奶','沿碗中线从上往下划一次，把椰奶浇在碎冰上。','汤勺'),
    season, serve
   ],
   voice:{
    great:['椰奶又香又凉，暑气一下就散了！','西米滑溜溜的，这碗吃到最后还有椰香！'],
    okay:'水果够甜，下回碎冰再细点儿。',
    wrong:'老板，这碗清补凉的配料和小票不一样。',
    late:'末班车要来了，明晚再来吃一碗！'
   }
  }
 ];
 for(const city of additions)if(!data.cities.some(c=>c.id===city.id))data.cities.push(city);
 data.coming=data.coming.filter(name=>!additions.some(c=>c.name===name));
}
export const newCityDetails={
 changsha:{en:'CHANGSHA',heading:'夜市亮灯，外酥里嫩。',note:'豆腐炸酥，六孔灌汁。<br>一口鲜辣，接住长沙的夜。',wall:'#8a806b',accent:'#854631',source:'黑豆腐 · 三份',heat:['开火炸豆腐','捞出豆腐','已炸好'],load:'取一勺热汤汁',fillControl:'按住拖入三份豆腐',foldHint:'依次点六个金色标记，给豆腐戳孔灌汁。'},
 zhangjiajie:{en:'ZHANGJIAJIE',heading:'山间小灶，一锅热乎。',note:'焯料、切配，再合锅翻拌。<br>三下锅，一锅盛下土家烟火。',wall:'#8f9076',accent:'#79513a',source:'切配熟料 · 三份',heat:['开火焯料','捞出食材','已焯好'],fillControl:'按住拖入三份锅中料'},
 hangzhou:{en:'HANGZHOU',heading:'湖边慢炖，酱香红亮。',note:'五花肉切方，酱汁慢慢收。<br>一块软糯，尝一口湖畔滋味。',wall:'#a7a58c',accent:'#795940',source:'酱好五花肉 · 三份',heat:['开火慢炖','收汁起锅','已收汁'],load:'取一勺红烧酱汁',fillControl:'按住拖入三份五花肉'},
 tianjin:{
  en:'TIANJIN', heading:'海河边，早起摊一套。',
  note:'绿豆面糊在热鏊子上摊薄。<br>馃箅儿最后才夹，咬着脆。',
  wall:'#b5a482', accent:'#81422e',
  source:'馃箅儿', load:'取一勺绿豆面糊', stove:'煎饼炉'
 },
 harbin:{
  en:'HARBIN', heading:'老道外，糖醋香飘出锅。',
  note:'里脊挂一层土豆淀粉糊。<br>炸脆再淋糖醋汁，趁热吃。',
  wall:'#9a9484', accent:'#7c4031',
  source:'猪里脊', load:'取一勺淀粉糊',
  stove:'炸肉锅', heat:['开火炸肉','捞出肉片','已炸好']
 },
 kashgar:{
  en:'KASHGAR', heading:'古城巷口，馕坑开炉。',
  note:'羊肉和洋葱拌匀，四角封牢。<br>馕坑烤酥面皮，肉汁留在里头。',
  wall:'#c29e73', accent:'#385c53',
  source:'洋葱羊肉馅',
  stove:'馕坑', heat:['生火烤包子','取出包子','已烤好']
 },
 zibo:{
  en:'ZIBO', heading:'围着小炉，趁热卷一饼。',
  note:'让肉串在炭火上烤出油花。<br>小饼压紧，抽出竹签再卷。',
  wall:'#aa896d', accent:'#783d30',
  source:'五花肉块',
  stove:'炭烤炉', heat:['点燃炭火','稳住火候','火候已定']
 },
 liuzhou:{
  en:'LIUZHOU', heading:'柳江边，酸笋香满巷。',
  note:'米粉烫好先浇螺汤，再添酸笋。<br>腐竹浸进汤里，辣油浮在面上。',
  wall:'#989973', accent:'#84402c',
  source:'酸笋、腐竹、木耳', fillControl:'按住拖入三份配菜',
  stove:'烫粉锅', heat:['开火烫粉','捞出米粉','已捞粉']
 },
 shantou:{
  en:'SHANTOU', heading:'骑楼下，双锤咚咚响。',
  note:'两锤交替，把牛肉打出黏性。<br>虎口挤丸，落进一锅清汤。',
  wall:'#ae9d83', accent:'#685039',
  source:'鲜牛肉',
  stove:'汆丸锅', heat:['开火汆丸','捞出牛肉丸','已汆好']
 },
 dali:{
  en:'DALI', heading:'洱海风里，奶香裹着花香。',
  note:'乳扇铺平，两面烤出小泡。<br>抹匀玫瑰酱，趁软卷起来。',
  wall:'#a7aa99', accent:'#853f45',
  source:'鲜乳扇', load:'取一勺玫瑰酱',
  stove:'乳扇烤炉', heat:['开火烤乳扇','取下乳扇','已烤好']
 },
 haikou:{
  en:'HAIKOU', heading:'骑楼晚风，一碗椰香。',
  note:'豆子绵，西米滑，鲜果脆。<br>先铺碎冰，最后才浇鲜椰奶。',
  wall:'#adb48c', accent:'#395f4c',
  source:'红豆、绿豆、西米', fillControl:'按住拖入三份甜料'
 }
};
