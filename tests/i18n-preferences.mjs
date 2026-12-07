import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync('minitool-dist/i18n.js','utf8');
function launch(sdk,version=9550001){
 const timers=new Set(),writes=[];let browserStorageReads=0;
 const document={body:{querySelectorAll:()=>[]},documentElement:{lang:'zh-CN',querySelectorAll:()=>[]},createTreeWalker:()=>({nextNode:()=>null}),querySelectorAll:()=>[],addEventListener(){}};
 const window={xhs:sdk===null?undefined:{launchOptions:{miniToolEnv:{buildVersion:version}},miniTool:sdk}};
 Object.defineProperty(window,'localStorage',{get(){browserStorageReads++;throw Error('Browser storage forbidden');}});
 const context=vm.createContext({window,document,NodeFilter:{SHOW_TEXT:4},setTimeout(fn,ms){const timer=setTimeout(fn,ms);timers.add(timer);return timer;},clearTimeout});vm.runInContext(code,context);
 return {api:window.CanteenI18n,writes,get browserStorageReads(){return browserStorageReads},close(){for(const timer of timers)clearTimeout(timer)}};
}
const fixtures=[];
try{
 let saved='';const writes=[];
 let app=launch({getStorage:async()=>({errMsg:'getStorage:ok',data:JSON.stringify({version:1,locale:'en'})}),setStorage:async({key,data})=>{writes.push({key,data});saved=data;return{errMsg:'setStorage:ok'}}});fixtures.push(app);await app.api.ready;assert.equal(app.api.locale,'en');assert.equal(app.api.text('葱花'),'Scallions');await app.api.setLocale('zh-CN');assert.equal(app.api.text('葱花'),'葱花');assert.equal(JSON.parse(saved).locale,'zh-CN');assert.equal(writes[0].key,'city-canteen.locale.v1');
 let release;const pending=new Promise(resolve=>{release=resolve});const lateWrites=[];
 app=launch({getStorage:()=>pending,setStorage:async({data})=>{lateWrites.push(JSON.parse(data).locale);return{errMsg:'setStorage:ok'}}});fixtures.push(app);
 const switching=app.api.setLocale('en');release({errMsg:'getStorage:ok',data:JSON.stringify({version:1,locale:'zh-CN'})});await switching;assert.equal(app.api.locale,'en');assert.deepEqual(lateWrites,['en']);
 await Promise.all([app.api.setLocale('zh-CN'),app.api.setLocale('en'),app.api.setLocale('zh-CN')]);assert.equal(app.api.locale,'zh-CN');assert.equal(lateWrites[lateWrites.length-1],'zh-CN');
 for(const value of ['',null,'bad json',JSON.stringify({version:1,locale:'fr'})]){let count=0;app=launch({getStorage:async()=>({errMsg:'getStorage:ok',data:value}),setStorage:async()=>{count++;return{errMsg:'setStorage:ok'}}});fixtures.push(app);await app.api.ready;assert.equal(app.api.locale,'zh-CN');assert.equal(count,0,'read must not automatically overwrite preferences');}
 for(const version of [null,9450001]){let calls=0;app=launch({getStorage:async()=>{calls++},setStorage:async()=>{calls++}},version);fixtures.push(app);await app.api.ready;await app.api.setLocale('en');assert.equal(calls,0);assert.equal(app.api.status,'session');}
 app=launch(null);fixtures.push(app);await app.api.ready;await app.api.setLocale('en');assert.equal(app.api.status,'session');assert.equal(app.browserStorageReads,0);
 app=launch({getStorage:async()=>{throw Error('read denied')},setStorage:async()=>{throw Error('save denied')}});fixtures.push(app);await app.api.ready;assert.equal(app.api.status,'readError');await app.api.setLocale('en');assert.equal(app.api.locale,'en');assert.equal(app.api.status,'session');assert.equal(app.browserStorageReads,0);
 const messages=JSON.parse(fs.readFileSync('src/i18n-messages.json','utf8'));
 for(const [key,pair] of Object.entries(messages)){const keys=s=>Array.from(s.matchAll(/\{(\w+)\}/g),m=>m[1]).sort();assert.deepEqual(keys(pair[0]),keys(pair[1]),key+' placeholder parity');}
 console.log('PASS preference restore, late reads, rapid writes, empty/corrupt/unsupported saves, SDK/version/storage failure, no platform browser fallback, message placeholders');
}finally{fixtures.forEach(app=>app.close());}

