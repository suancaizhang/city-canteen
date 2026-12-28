import {getPlatformStorage} from './platform.js';
import {mapCities} from './map-cities.js';

const films = {};
for (const [id, {name, title}] of Object.entries(mapCities)) {
  films[id] = {name, title};
}
films.xian.src = typeof __BROWSER_PREVIEW__ === 'undefined' || __BROWSER_PREVIEW__ ? './media/xian-map.mp4' : null;
export const mapFilms = Object.freeze(films);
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
  function readProgress(saved){
    if(saved.version!==1 || typeof saved.unlocked!=='boolean')throw Error('Invalid city save');
    if(saved.unlocked && saved.nextOrder===undefined){
      // Legacy saves only recorded that a scored order unlocked this city.
      return {version:1,unlocked:true,nextOrder:1,roundEarned:0};
    }
    if(!Number.isInteger(saved.nextOrder)||saved.nextOrder<0||saved.nextOrder>3||!Number.isSafeInteger(saved.roundEarned))throw Error('Invalid order progress');
    return saved;
  }
  const ready=(async()=>{
    try {
      if(host.xhs) {
        adapter=await getPlatformStorage(host.xhs,4000);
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
