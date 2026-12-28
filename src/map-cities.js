// WGS84 anchor positions, illustrated walking/transit journey (not navigation).
// Raster cities use the bundled map sources credited in licenses.json.
// Illustrated cities use original paper artwork for both sheet and cutouts.
// Approximate sites checked against municipal guides, Wikivoyage, Wikidata
// and OpenStreetMap contributors' POI locations via Mapcarta.
const stop=(cn,en,lon,lat,asset,w=1.15,h=1.25)=>({cn,en,lon,lat,asset,w,h});
export const mapCities={
 changsha:{name:'长沙',title:'CHANGSHA',stops:[
  stop('橘子洲 · 青年毛泽东雕塑','Orange Isle · Young Mao Sculpture',112.957,28.163,0,1.2,1.1),stop('岳麓书院','Yuelu Academy',112.9385,28.1816,1),stop('天心阁','Tianxin Pavilion',112.977,28.186,2),stop('杜甫江阁','Du Fu Riverside Pavilion',112.967,28.184,3),stop('湖南博物院','Hunan Museum',112.987,28.219,4),stop('火宫殿','Huogongdian',112.969,28.193,5)]},
 zhangjiajie:{name:'张家界',title:'ZHANGJIAJIE',stops:[
  stop('天门山 · 天门洞','Tianmen Mountain · Heaven’s Gate',110.478,29.052,0,1.15,1.5),stop('袁家界','Yuanjiajie',110.447,29.319,1),stop('天子山 · 御笔峰','Tianzi Mountain · Imperial Brush Peaks',110.43,29.4,2,1.1,1.5),stop('金鞭溪','Golden Whip Stream',110.419,29.316,3),stop('宝峰湖','Baofeng Lake',110.545,29.323,4),stop('黄龙洞','Huanglong Cave',110.609,29.389,5)]},
 hangzhou:{name:'杭州',title:'HANGZHOU',stops:[
  stop('西湖 · 三潭印月','West Lake · Three Pools Mirroring the Moon',120.135,30.232,0),stop('雷峰塔','Leifeng Pagoda',120.149,30.231,1,.9,1.4),stop('灵隐寺','Lingyin Temple',120.1,30.24,2),stop('河坊街','Hefang Street',120.173,30.245,3,1.4,1.1),stop('六和塔','Liuhe Pagoda',120.131,30.197,4,.85,1.5),stop('西溪湿地','Xixi Wetland',120.061,30.275,5)]},
 xian:{name:'西安',title:'XI’AN',map:'map-mobile.jpg',atlas:'xian-atlas.webp',geo:{z:11,x:1643,y:815,cols:3,rows:2},stops:[
  stop('钟楼','Bell Tower',108.9423,34.261,0,.85,.85),stop('洒金桥 · 回坊风味','Sajinqiao · Old City',108.927893,34.265483,3,.85,.85),stop('永宁门 · 西安城墙','Yongning Gate · City Wall',108.94232,34.2531,1,1.05,.8),stop('大雁塔','Giant Wild Goose Pagoda',108.95943,34.2198,2,.75,1.2),stop('华清宫 · 骊山','Huaqing Palace · Mount Li',109.20722,34.365,4,1.6,1.35),stop('秦始皇兵马俑','Terracotta Army',109.2785,34.384,5,1.3,1.3)]},
 beijing:{name:'北京',title:'BEIJING',stops:[
  stop('故宫 · 太和殿','Forbidden City',116.3908,39.9163,0),stop('天坛 · 祈年殿','Temple of Heaven',116.4066,39.8822,1),stop('南锣鼓巷 · 胡同','Nanluoguxiang Hutongs',116.3965,39.9368,4),stop('景山 · 万春亭','Jingshan Park',116.39056,39.92361,2),stop('北海 · 白塔','Beihai White Pagoda',116.38306,39.92444,3),stop('颐和园 · 万寿山','Summer Palace',116.2689,39.9975,5)]},
 shanghai:{name:'上海',title:'SHANGHAI',stops:[
  stop('上海博物馆 · 人民广场','Shanghai Museum',121.470556,31.230278,3),stop('外滩 · 海关大楼','The Bund · Customs House',121.4842,31.2381,0),stop('东方明珠','Oriental Pearl Tower',121.4947167,31.2416694,1,.85,1.6),stop('豫园','Yu Garden',121.4879,31.2272,2),stop('新天地 · 石库门','Xintiandi · Shikumen',121.4706,31.2185,4),stop('龙华寺','Longhua Temple',121.4513,31.1718,5)]},
 guangzhou:{name:'广州',title:'GUANGZHOU',stops:[
  stop('越秀山 · 镇海楼','Yuexiu · Zhenhai Tower',113.2604639,23.1406583,0),stop('陈家祠','Chen Clan Ancestral Hall',113.2405,23.1297583,1),stop('沙面','Shamian Island',113.2389,23.109,2),stop('广州塔','Canton Tower',113.31889,23.10889,3,.85,1.65),stop('广州大剧院','Guangzhou Opera House',113.3174,23.1178,5),stop('白云山 · 摩星岭','Baiyun Mountain',113.2945,23.1819,4)]},
 chongqing:{name:'重庆',title:'CHONGQING',stops:[
  stop('解放碑','Jiefangbei Monument',106.5771,29.5577,0,.8,1.35),stop('长江索道 · 渝中站','Yangtze River Cableway',106.5824,29.5567,3),stop('朝天门 · 两江交汇','Chaotianmen',106.5887,29.568,2),stop('洪崖洞','Hongyadong',106.5769,29.5623,1),stop('李子坝 · 轨道穿楼','Liziba Monorail',106.53528,29.55083,4),stop('磁器口','Ciqikou Ancient Town',106.4497,29.5812,5)]},
 wuhan:{name:'武汉',title:'WUHAN',stops:[
  stop('黄鹤楼','Yellow Crane Tower',114.29694,30.54694,0,.95,1.5),stop('武汉长江大桥','Wuhan Yangtze River Bridge',114.285,30.5506,1,1.65,.95),stop('晴川阁','Qingchuan Pavilion',114.2815,30.5558,2),stop('江汉路 · 江汉关','Jianghan Road · Customs House',114.298,30.5765,3),stop('湖北省博物馆','Hubei Provincial Museum',114.35889,30.56389,4),stop('东湖 · 听涛','East Lake · Tingtao',114.3676,30.5715,5)]},
 chengdu:{name:'成都',title:'CHENGDU',stops:[
  stop('天府广场','Tianfu Square',104.06334,30.65997,0),stop('宽窄巷子','Kuanzhai Alley',104.0518,30.6635,1),stop('杜甫草堂','Du Fu Thatched Cottage',104.02611,30.66278,3),stop('武侯祠','Wuhou Shrine',104.0481,30.646,2),stop('望江楼','Wangjiang Pavilion',104.0913,30.6265,4),stop('成都大熊猫繁育研究基地','Chengdu Panda Base',104.1453,30.7334,5)]},
 tianjin:{name:'天津',title:'TIANJIN',illustrated:true,stops:[
  stop('天津之眼','Tianjin Eye',117.1803,39.1534,0),
  stop('天津鼓楼','Tianjin Drum Tower',117.1747,39.1406,1),
  stop('古文化街','Ancient Culture Street',117.1867,39.1421,2),
  stop('海河 · 解放桥','Hai River · Jiefang Bridge',117.1999,39.1317,3,1.45,1.1),
  stop('西开教堂','St. Joseph’s Cathedral',117.1942,39.1177,4),
  stop('天塔湖 · 天津广播电视塔','Tianjin Radio and TV Tower',117.1753,39.0919,5,1.05,1.55)
 ]},
 harbin:{name:'哈尔滨',title:'HARBIN',illustrated:true,stops:[
  stop('圣索菲亚教堂','St. Sophia Cathedral',126.6215,45.7681,0),
  stop('中央大街','Central Street',126.614,45.771,1),
  stop('松花江 · 滨洲铁路桥','Songhua River · Binzhou Railway Bridge',126.6193,45.7838,2,1.5,1.12),
  stop('太阳岛','Sun Island',126.594,45.7905,3),
  stop('哈尔滨大剧院','Harbin Opera House',126.5782,45.8067,4,1.5,1.13),
  stop('冰雪大世界','Ice and Snow World',126.5574,45.7756,5,1.23,1.4)
 ]},
 kashgar:{name:'喀什',title:'KASHGAR',illustrated:true,stops:[
  stop('艾提尕尔清真寺','Id Kah Mosque',75.9841,39.4723,0,1.4,1.16),
  stop('古城 · 百年老茶馆','Old City · Century-Old Teahouse',75.9824,39.471,1),
  stop('喀什古城 · 东门','Kashgar Old City · East Gate',75.9958,39.4708,2,1.38,1.1),
  stop('高台民居','Gaotai Old Houses',76.0000,39.4702,3),
  stop('东湖公园','East Lake Park',76.002,39.4635,4,1.38,1.16),
  stop('香妃园 · 香妃墓','Afaq Khoja Mausoleum',76.023,39.4908,5)
 ]},
 zibo:{name:'淄博',title:'ZIBO',illustrated:true,stops:[
  stop('周村古商城','Zhoucun Ancient Commercial Town',117.8353,36.7979,0),
  stop('齐盛湖 · 海岱楼','Qisheng Lake · Haidai Tower',117.9834,36.8414,1,1.15,1.45),
  stop('八大局便民市场','Badaju Market',118.0589,36.807,2),
  stop('临淄 · 齐文化博物馆','Linzi · Qi Culture Museum',118.355,36.812,3,1.4,1.17),
  stop('蒲松龄故居','Pu Songling’s Former Residence',118.0056,36.63,4),
  stop('原山 · 齐长城','Yuanshan · Great Wall of Qi',117.8425,36.4872,5,1.4,1.24)
 ]},
 liuzhou:{name:'柳州',title:'LIUZHOU',illustrated:true,stops:[
  stop('马鹿山奇石博览园','Malushan Stone Garden',109.4378,24.3435,0),
  stop('柳侯公园','Liuhou Park',109.4111,24.3205,1),
  stop('柳江 · 窑埠古镇','Liu River · Yaobu Old Town',109.4236,24.3188,2,1.4,1.2),
  stop('柳州文庙','Liuzhou Confucian Temple',109.418,24.3113,3,1.36,1.13),
  stop('鱼峰山','Yufeng Hill',109.4084,24.3034,4),
  stop('龙潭公园 · 风雨桥','Longtan Park · Wind and Rain Bridge',109.4105,24.2795,5,1.5,1.2)
 ]},
 shantou:{name:'汕头',title:'SHANTOU',illustrated:true,stops:[
  stop('中山公园','Zhongshan Park',116.6793,23.3648,0),
  stop('小公园 · 中山纪念亭','Little Park · Zhongshan Pavilion',116.6695,23.3579,1),
  stop('石炮台公园','Stone Fort Park',116.6946,23.3543,2,1.37,1.1),
  stop('汕头海湾大桥','Shantou Bay Bridge',116.7468,23.3365,3,1.52,1.16),
  stop('礐石风景区','Queshi Scenic Area',116.6823,23.3334,4),
  stop('达濠古城','Dahao Walled Town',116.7211,23.2818,5,1.4,1.18)
 ]},
 dali:{name:'大理',title:'DALI',illustrated:true,stops:[
  stop('苍山 · 洗马潭','Cangshan · Xima Pool',100.0999,25.66,0,1.4,1.25),
  stop('崇圣寺三塔','Three Pagodas of Chongsheng Temple',100.146,25.7084,1,1.22,1.44),
  stop('喜洲古镇','Xizhou Old Town',100.1303,25.8559,2),
  stop('蝴蝶泉','Butterfly Spring',100.0961,25.9092,3),
  stop('双廊古镇','Shuanglang Fishing Village',100.1925,25.9127,4,1.42,1.17),
  stop('洱海公园','Erhai Park',100.245,25.6068,5,1.36,1.2)
 ]},
 haikou:{name:'海口',title:'HAIKOU',illustrated:true,stops:[
  stop('白沙门灯塔','Baishamen Lighthouse',110.314,20.0714,0,1.08,1.46),
  stop('骑楼老街','Qilou Old Street',110.338,20.0443,1),
  stop('五公祠','Temple of the Five Lords',110.3556,20.0094,2,1.36,1.23),
  stop('海口湾 · 云洞图书馆','Haikou Bay · Wormhole Library',110.3121,20.0487,3,1.49,1.14),
  stop('万绿园','Evergreen Park',110.3094,20.0359,4),
  stop('假日海滩','Holiday Beach',110.2329,20.039,5,1.38,1.2)
 ]}
};
const R=20037508.342789244;
export function mercator(lon,lat){return [lon/180*R,Math.log(Math.tan((90+lat)*Math.PI/360))*R/Math.PI];}
export function mapBounds(config){
 if(config.geo){const g=config.geo,n=2**g.z,unit=R*2/n;return [-R+g.x*unit,R-(g.y+g.rows)*unit,-R+(g.x+g.cols)*unit,R-g.y*unit];}
 const points=config.stops.map(s=>mercator(s.lon,s.lat)),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
 let w=(Math.max(...xs)-Math.min(...xs))*1.35,h=(Math.max(...ys)-Math.min(...ys))*1.35;if(w/h<1.5)w=h*1.5;else h=w/1.5;
 return [cx-w/2,cy-h/2,cx+w/2,cy+h/2];
}
const exportedBounds={"beijing":[12932714.74978056,4845368.663080482,12968714.74978056,4869368.663080482],"shanghai":[13504590.803858306,3647499.4170651156,13540590.803858306,3671499.4170651156],"guangzhou":[12592155.031596698,2637467.170044113,12628155.031596698,2661467.170044113],"chongqing":[11839629.70785963,3435897.2428378416,11875629.70785963,3459897.2428378416],"wuhan":[12708550.691170145,3563795.9865758484,12744550.691170145,3587795.9865758484],"chengdu":[11568689.19921788,3579255.8550151866,11604689.19921788,3603255.8550151866]};
export function mapExportBounds(config){
 if(config.illustrated)return mapBounds(config);
 const stored=exportedBounds[config.title.toLowerCase()];
 if(stored)return stored;
 const b=mapBounds(config);
 if(config.geo||b[2]-b[0]>=36000)return b;
 const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
 return[cx-18000,cy-12000,cx+18000,cy+12000];
}
