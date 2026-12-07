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
 async function refresh(){try{let options=xhs&&xhs.launchOptions;let value=options&&options.miniToolEnv&&options.miniToolEnv.buildVersion;
   if(!/^[1-9]\d{6,}$/.test(String(value))&&sdk&&typeof sdk.getLaunchOptions==='function'){options=await sdk.getLaunchOptions();value=options&&options.miniToolEnv&&options.miniToolEnv.buildVersion;}
   if(/^[1-9]\d{6,}$/.test(String(value))&&Math.floor(Number(value)/1000)>=9490&&sdk&&typeof sdk.getWindowInfo==='function')apply(await sdk.getWindowInfo());
 }catch{/* CSS safe areas remain usable if the optional measurement is unavailable. */}}
 refresh();let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(refresh,150);});
 // Flex-gap support requires a layout test; Chrome 61 keeps margin spacing.
 const probe=document.createElement('div');probe.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';probe.appendChild(document.createElement('div'));probe.appendChild(document.createElement('div'));document.body.appendChild(probe);if(probe.scrollHeight===1)document.documentElement.classList.add('flex-gap');probe.remove();
}
