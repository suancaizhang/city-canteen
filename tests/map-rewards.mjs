import assert from 'node:assert/strict';
import {qualifiesForMap,createMapRewards,mapFilms} from '../src/map-rewards.js';
import {mapCities} from '../src/map-cities.js';
assert.equal(Object.keys(mapFilms).length,18);
assert.deepEqual(Object.keys(mapCities).sort(),Object.keys(mapFilms).sort());
globalThis.__BROWSER_PREVIEW__=true;
const good={score:80,accuracy:100,mismatches:[],timeout:false,earned:15};
assert.equal(qualifiesForMap(good),true);
for(const changes of [{score:79},{accuracy:90},{mismatches:['青椒多放']},{timeout:true},{score:NaN}])assert.equal(qualifiesForMap({...good,...changes}),false);
const data=new Map(),host={localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}};
let store=createMapRewards({browserPreview:true,host});await store.ready;store.recordOrder('xian',0,good);await store.whenSettled();assert.equal(store.has('xian'),true);assert.equal(store.has('chengdu'),false);assert.equal(store.status('xian'),'saved');
store=createMapRewards({browserPreview:true,host});await store.ready;assert.equal(store.has('xian'),true);
const forbidden={get localStorage(){throw Error('Browser storage must not be touched');},xhs:{miniTool:{}}};
store=createMapRewards({browserPreview:true,host:forbidden});await store.ready;store.recordOrder('xian',0,good);await store.whenSettled();assert.equal(store.status('xian'),'session');
let platformData='',writes=0;const platform={xhs:{launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{getStorage:async()=>({errMsg:'getStorage:ok',data:platformData}),setStorage:async({data})=>{writes++;platformData=data;return{errMsg:'setStorage:ok'};}}}};
store=createMapRewards({host:platform});await store.ready;store.recordOrder('xian',0,good);await store.whenSettled();assert.equal(writes,1);assert.equal(store.status('xian'),'saved');
platform.xhs.miniTool.getStorage=async()=>{throw Error('Read failed');};store=createMapRewards({host:platform});await store.ready;store.recordOrder('xian',0,good);await store.whenSettled();assert.equal(writes,1);assert.equal(store.status('xian'),'read-error');
console.log('PASS 80-point boundary, wrong ingredients, timeout, city isolation, reload, platform storage and failure preservation');

for(const invalid of [undefined, false, 0, {}, 'bad json']){
  platform.xhs.miniTool.getStorage=async()=>({errMsg:'getStorage:ok',data:invalid});
  store=createMapRewards({host:platform});
  await store.ready;
  store.recordOrder('xian',0,good);
  await store.whenSettled();
  assert.equal(store.status('xian'),'read-error');
  assert.equal(writes,1,'a malformed response must not allow overwriting an old save');
}
platform.xhs.launchOptions.miniToolEnv.buildVersion=[9550001];
platform.xhs.miniTool.getStorage=async()=>({errMsg:'getStorage:ok',data:null});
store=createMapRewards({host:platform});
await store.ready;
assert.equal(store.status('xian'),'session');
platform.xhs.miniTool.getLaunchOptions=async()=>({miniToolEnv:{buildVersion:'9460000'}});
platform.xhs.miniTool.setStorage=async()=>({errMsg:'setStorage:fail'});
store=createMapRewards({host:platform});
await store.ready;
store.recordOrder('xian',0,good);
await store.whenSettled();
assert.equal(store.status('xian'),'save-error');
assert.equal(store.has('xian'),true);
console.log('PASS invalid storage responses, async client version and unconfirmed writes');

// A settled practice order advances the city even when its ingredients do not unlock the map.
const legacyKey='city-canteen.map.wuhan.v1';
data.set(legacyKey,JSON.stringify({version:1,unlocked:true}));
store=createMapRewards({browserPreview:true,host});await store.ready;
assert.equal(store.orders('wuhan').nextOrder,1);
assert.equal(store.orders('beijing'),undefined);
const wrong={...good,score:70,accuracy:75,mismatches:['少放葱花'],earned:4};
store.recordOrder('beijing',0,wrong);
store.recordOrder('beijing',0,wrong);
assert.deepEqual(store.orders('beijing'),{version:1,unlocked:false,nextOrder:1,roundEarned:4});
store.recordOrder('beijing',1,good);
store.recordOrder('beijing',2,good);
await store.whenSettled();
store=createMapRewards({browserPreview:true,host});await store.ready;
assert.equal(store.orders('beijing').nextOrder,3);
assert.equal(store.orders('beijing').roundEarned,34);
store.recordOrder('beijing',3,good);await store.whenSettled();
store=createMapRewards({browserPreview:true,host});await store.ready;
assert.deepEqual(store.orders('beijing'),{version:1,unlocked:true,nextOrder:0,roundEarned:0});
assert.equal(store.orders('wuhan').nextOrder,1);
console.log('PASS legacy map migration, per-city settlement, duplicate result, scores carried across re-entry, subsequent rounds');
for(const id of ['changsha','zhangjiajie','hangzhou']){
 assert.equal(mapCities[id].stops.length,6);
 store.recordOrder(id,0,good);
}
await store.whenSettled();store=createMapRewards({browserPreview:true,host});await store.ready;
for(const id of ['changsha','zhangjiajie','hangzhou']){assert.equal(store.has(id),true);assert.equal(store.orders(id).nextOrder,1);}
assert.equal(store.orders('wuhan').nextOrder,1);
console.log('PASS three new city map unlocks and save reload alongside legacy progress');
const existing = ['beijing','shanghai','guangzhou','chengdu','chongqing','xian','wuhan','changsha','zhangjiajie','hangzhou'];
const additions = ['tianjin','harbin','kashgar','zibo','liuzhou','shantou','dali','haikou'];
const saved = new Map();
existing.forEach((id, index) => {
  const progress = {version:1, unlocked:index%2===0, nextOrder:index%4, roundEarned:(index%4)*18};
  saved.set('city-canteen.map.'+id+'.v1', JSON.stringify(progress));
});
const original = new Map(saved);
const upgradeHost = {xhs:{launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{
  getStorage: async ({key}) => ({errMsg:'getStorage:ok', data:saved.get(key)||''}),
  setStorage: async ({key,data}) => {
    saved.set(key,data);
    return {errMsg:'setStorage:ok'};
  }
}}};
const upgraded = createMapRewards({host:upgradeHost});
await upgraded.ready;
for (const id of additions) {
  assert.equal(upgraded.has(id), false);
  assert.equal(upgraded.orders(id), undefined);
  upgraded.recordOrder(id,0,good);
}
await upgraded.whenSettled();
const restored = createMapRewards({host:upgradeHost});
await restored.ready;
for (const id of existing) {
  const key = 'city-canteen.map.'+id+'.v1';
  assert.equal(saved.get(key), original.get(key));
  assert.deepEqual(restored.orders(id), JSON.parse(original.get(key)));
}
for (const id of additions) {
  assert.deepEqual(restored.orders(id), {version:1, unlocked:true, nextOrder:1, roundEarned:15});
}
for (const config of Object.values(mapCities)) {
  assert.equal(config.stops.length, 6);
  assert.equal(new Set(config.stops.map(stop => stop.cn)).size, 6);
  assert.ok(config.stops.every(stop => stop.en && Number.isFinite(stop.lon) && Number.isFinite(stop.lat)));
}
console.log('PASS ten-city saves survive eight independent unlocks and reload, 108 bilingual stops');
