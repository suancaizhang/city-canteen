export const mapFilms=Object.freeze({changsha:{name:'长沙',title:'CHANGSHA'},zhangjiajie:{name:'张家界',title:'ZHANGJIAJIE'},hangzhou:{name:'杭州',title:'HANGZHOU'},beijing:{name:'北京',title:'BEIJING'},shanghai:{name:'上海',title:'SHANGHAI'},guangzhou:{name:'广州',title:'GUANGZHOU'},chongqing:{name:'重庆',title:'CHONGQING'},wuhan:{name:'武汉',title:'WUHAN'},chengdu:{name:'成都',title:'CHENGDU'},xian:{name:'西安',title:'XI’AN',src:typeof __BROWSER_PREVIEW__==='undefined'||__BROWSER_PREVIEW__?'./media/xian-map.mp4':null}});
export function qualifiesForMap(result) {
  return !!result && Number.isFinite(result.score) && result.score >= 80 &&
    result.accuracy === 100 && Array.isArray(result.mismatches) &&
    result.mismatches.length === 0 && !result.timeout;
}

// Browser preview and platform builds use explicit, separate storage policies.
// A missing/failed platform SDK never falls back to browser storage.
export function createMapRewards({browserPreview=false,host=window}={}) {
  const cities=Object.keys(mapFilms), progress={}, states={}, readable={};
  let adapter=null,pending=Promise.resolve();
  const key=id=>'city-canteen.map.'+id+'.v1';
  // A stalled native read must not hold the city menu on its loading screen.
  function readBeforeOpening(request){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Storage read timed out')),4000);
      Promise.resolve(request).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});
    });
  }
  function readProgress(saved){
    if(saved.version!==1 || typeof saved.unlocked!=='boolean')throw Error('Invalid city save');
    if(saved.unlocked && saved.nextOrder===undefined){
      // Legacy saves only recorded that a scored order unlocked this city.
      return {version:1,unlocked:true,nextOrder:1,roundEarned:0};
    }
    if(!Number.isInteger(saved.nextOrder)||saved.nextOrder<0||saved.nextOrder>3||!Number.isSafeInteger(saved.roundEarned))throw Error('Invalid order progress');
    return saved;
  }
  function version(options){const value=options&&options.miniToolEnv&&options.miniToolEnv.buildVersion;return /^[1-9]\d{6,}$/.test(String(value))&&Number.isSafeInteger(Number(value))?Math.floor(Number(value)/1000):null;}
  const ready=(async()=>{
    try {
      if(host.xhs) {
        const sdk=host.xhs.miniTool;let v=version(host.xhs.launchOptions);
        if(v===null&&sdk&&typeof sdk.getLaunchOptions==='function')v=version(await readBeforeOpening(sdk.getLaunchOptions()));
        if(v!==null&&v>=9460&&sdk&&typeof sdk.getStorage==='function'&&typeof sdk.setStorage==='function')adapter={
          read:async k=>{const r=await readBeforeOpening(sdk.getStorage({key:k}));if(!r||r.errMsg!=='getStorage:ok')throw Error('Read not confirmed');return r.data;},
          write:async(k,data)=>{const r=await sdk.setStorage({key:k,data});if(!r||r.errMsg!=='setStorage:ok')throw Error('Save not confirmed');}
        };
      }else if(typeof __BROWSER_PREVIEW__!=='undefined'&&__BROWSER_PREVIEW__&&browserPreview){adapter={read:k=>host.localStorage.getItem(k),write:(k,v)=>host.localStorage.setItem(k,v)};}
    }catch{adapter=null;}
    await Promise.all(cities.map(async id=>{
      states[id]='session';if(!adapter)return;
      try{const raw=await adapter.read(key(id));if(raw)progress[id]=readProgress(JSON.parse(raw));readable[id]=true;states[id]='saved';}
      catch{states[id]='read-error';}
    }));
  })();
  return {
    ready,
    whenSettled:()=>Promise.all([ready,pending]),
    has:id=>!!(progress[id]&&progress[id].unlocked),
    orders:id=>progress[id],
    status:id=>states[id]||'loading',
    recordOrder(id,index,result){
      const previous=progress[id];
      if(!cities.includes(id)||index!==(previous?previous.nextOrder:0))return;
      const nextOrder=(index+1)%4;
      const saved={
        version:1,unlocked:qualifiesForMap(result)||!!(previous&&previous.unlocked),nextOrder,
        roundEarned:nextOrder===0?0:(previous?previous.roundEarned:0)+result.earned
      };
      progress[id]=saved;
      pending=pending.then(async()=>{
        if(!readable[id]||!adapter)return;
        states[id]='saving';
        try{await adapter.write(key(id),JSON.stringify(saved));states[id]='saved';}
        catch{states[id]='save-error';}
      });
    }
  };
}
