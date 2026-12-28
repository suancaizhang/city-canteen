function clientVersion(options) {
  const value = options?.miniToolEnv?.buildVersion;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (!/^[1-9]\d{6,}$/.test(String(value)) || !Number.isSafeInteger(Number(value))) return null;
  return Math.floor(Number(value) / 1000);
}

function bounded(request, timeout) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Platform request timed out')), timeout);
    Promise.resolve(request).then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

async function getClientVersion(xhs, timeout) {
  const version = clientVersion(xhs?.launchOptions);
  const sdk = xhs?.miniTool;
  if (version !== null || typeof sdk?.getLaunchOptions !== 'function') return version;
  return clientVersion(await bounded(sdk.getLaunchOptions(), timeout));
}

export async function getPlatformStorage(xhs, timeout) {
  const sdk = xhs?.miniTool;
  if (typeof sdk?.getStorage !== 'function' || typeof sdk.setStorage !== 'function') return null;
  const version = await getClientVersion(xhs, timeout);
  if (version === null || version < 9460) return null;
  return {
    async read(key) {
      const result = await bounded(sdk.getStorage({key}), timeout);
      if (result?.errMsg !== 'getStorage:ok') throw Error('Read not confirmed');
      // iOS reports a missing key as an empty string. A missing data field is an error.
      if (result.data === null || result.data === '') return null;
      if (typeof result.data !== 'string') throw Error('Invalid storage response');
      return result.data;
    },
    async write(key, data) {
      const result = await bounded(sdk.setStorage({key, data}), timeout);
      if (result?.errMsg !== 'setStorage:ok') throw Error('Save not confirmed');
    }
  };
}

export function initPlatformLayout(){
 const xhs=window.xhs,sdk=xhs&&xhs.miniTool;
 function apply(info){if(!info)return;const root=document.documentElement,area=info.safeArea||{},buttons=info.menuButtons||{};
   const valid=r=>r&&Number.isFinite(r.bottom)&&r.width>0&&r.height>0;
   const rectangles=valid(buttons.capsule)?[buttons.capsule]:[buttons.back,buttons.me,buttons.share].filter(valid);
   const top=rectangles.reduce((a,r)=>Math.max(a,r.bottom),Number.isFinite(area.top)?area.top:0);
   root.style.setProperty('--content-top',Math.max(0,top)+'px');
   if(Number.isFinite(info.windowHeight)&&Number.isFinite(area.bottom))root.style.setProperty('--safe-area-inset-bottom',Math.max(0,info.windowHeight-area.bottom)+'px');
 }
 apply(xhs&&xhs.launchOptions&&xhs.launchOptions.miniToolEnv&&xhs.launchOptions.miniToolEnv.windowInfo);
 async function refresh(){try{
   const version=await getClientVersion(xhs,4000);
   if(version!==null&&version>=9490&&typeof sdk?.getWindowInfo==='function')apply(await sdk.getWindowInfo());
 }catch{/* CSS safe areas remain usable if the optional measurement is unavailable. */}}
 refresh();let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(refresh,150);});
 // Flex-gap support requires a layout test; Chrome 61 keeps margin spacing.
 const probe=document.createElement('div');probe.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';probe.appendChild(document.createElement('div'));probe.appendChild(document.createElement('div'));document.body.appendChild(probe);if(probe.scrollHeight===1)document.documentElement.classList.add('flex-gap');probe.remove();
}
