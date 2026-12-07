import phrases from './i18n-phrases.json';
import messages from './i18n-messages.json';
(function(){
 'use strict';
 let locale='zh-CN',revision=0,status='session',adapter=null,writeQueue=Promise.resolve();
 let noticeTimer;
 const listeners=new Set(),missing=new Set(),bindings=[],key='city-canteen.locale.v1';
 const has=(object,name)=>Object.prototype.hasOwnProperty.call(object,name);
 function text(source){if(source==null)return '';source=String(source);if(locale==='zh-CN')return source;if(has(phrases,source))return phrases[source];if(/[\u3400-\u9fff]/.test(source))missing.add(source);return source;}
 function format(name,values={}){const pair=messages[name];if(!pair)throw Error('Missing i18n message: '+name);const template=name==='map.time'&&locale==='en'&&values.seconds===1?messages['map.timeOne'][1]:pair[locale==='en'?1:0];return template.replace(/\{(\w+)\}/g,(_,part)=>values[part]===undefined?'':String(values[part]));}
 function html(source){const box=document.createElement('div');box.innerHTML=source;const walk=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);let node;while((node=walk.nextNode())){const trimmed=node.nodeValue.trim();if(trimmed&&has(phrases,trimmed))node.nodeValue=node.nodeValue.replace(trimmed,text(trimmed));}return box.innerHTML;}
 function bindStatic(root){const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;while((node=walk.nextNode())){if(node.parentElement.closest('script,style,noscript,svg'))continue;const source=node.nodeValue.trim();if(has(phrases,source))bindings.push({node,source,original:node.nodeValue});}
  for(const element of root.querySelectorAll('[aria-label],[title]'))for(const attr of ['aria-label','title']){const source=element.getAttribute(attr);if(source&&has(phrases,source))bindings.push({node:element,attr,source});}
 }
 function updateStatus(){
  clearTimeout(noticeTimer);
  for(const node of document.querySelectorAll('[data-locale-status]')){
   const visible=revision>0||status==='readError';node.dataset.state=status;node.textContent=visible?format('pref.short.'+status):'';
   if(visible){node.setAttribute('title',format('pref.'+status));node.setAttribute('aria-label',format('pref.'+status));}else{node.removeAttribute('title');node.removeAttribute('aria-label');}
  }
  if(status!=='saving')noticeTimer=setTimeout(()=>{for(const node of document.querySelectorAll('[data-locale-status]')){node.textContent='';node.removeAttribute('title');node.removeAttribute('aria-label');}},status==='saved'?2200:4500);
 }

 function apply(){document.documentElement.lang=locale;for(const binding of bindings){if(!binding.node.isConnected)continue;if(binding.attr)binding.node.setAttribute(binding.attr,text(binding.source));else binding.node.nodeValue=binding.original.replace(binding.source,text(binding.source));}
  for(const button of document.querySelectorAll('[data-set-locale]')){button.setAttribute('aria-pressed',String(button.dataset.setLocale===locale));button.closest('.locale-controls').setAttribute('aria-label',format('locale.choose'));}
  updateStatus();listeners.forEach(fn=>fn(locale));
 }
 function bounded(promise,ms=1800){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Preference request timed out')),ms);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});});}
 const validVersion=value=>/^[1-9]\d{6,}$/.test(String(value))&&Number.isSafeInteger(Number(value))?Math.floor(Number(value)/1000):null;
 async function init(){const startingRevision=revision;try{
   const xhs=window.xhs,sdk=xhs&&xhs.miniTool;
   if(xhs){let options=xhs.launchOptions,v=validVersion(options&&options.miniToolEnv&&options.miniToolEnv.buildVersion);if(v===null&&sdk&&typeof sdk.getLaunchOptions==='function'){options=await bounded(sdk.getLaunchOptions());v=validVersion(options&&options.miniToolEnv&&options.miniToolEnv.buildVersion);}if(v!==null&&v>=9460&&sdk&&typeof sdk.getStorage==='function'&&typeof sdk.setStorage==='function')adapter={read:async()=>{const result=await bounded(sdk.getStorage({key}));if(!result||result.errMsg!=='getStorage:ok')throw Error('Read not confirmed');return result.data;},write:async value=>{const result=await bounded(sdk.setStorage({key,data:value}));if(!result||result.errMsg!=='setStorage:ok')throw Error('Write not confirmed');}};
   }else if(__BROWSER_PREVIEW__){adapter={read:()=>window.localStorage.getItem(key),write:value=>window.localStorage.setItem(key,value)};}
   if(!adapter)return;
   const raw=await adapter.read();if(raw!==null&&raw!==undefined&&raw!==''){const saved=JSON.parse(raw);if(saved.version!==1||!['zh-CN','en'].includes(saved.locale))throw Error('Invalid language preference');if(revision===startingRevision){locale=saved.locale;status='saved';apply();}}
  }catch{if(revision===startingRevision){status='readError';updateStatus();}}
 }
 function setLocale(next){if(!['zh-CN','en'].includes(next))return;if(next===locale&&(status==='saved'||status==='saving'))return writeQueue;locale=next;const current=++revision;status='saving';apply();writeQueue=writeQueue.then(async()=>{await ready;if(!adapter){if(current===revision){status='session';updateStatus();}return;}try{await adapter.write(JSON.stringify({version:1,locale:next}));if(current===revision)status='saved';}catch{if(current===revision)status='session';}updateStatus();});return writeQueue;}
 // Layout text is fitted only when created or when the language changes, never per frame.
 function paintLabel(context,source,width,height,size,bg,fg){const value=text(typeof source==='function'?source():source);context.fillStyle=bg;context.fillRect(0,0,width,height);context.fillStyle=fg;context.textAlign='center';context.textBaseline='middle';let lines=[];
  const words=locale==='en'?value.split(/\s+/):Array.from(value);let font=size;
  for(;font>=18;font-=2){context.font='bold '+font+'px Arial,"Microsoft YaHei",sans-serif';lines=[''];for(const word of words){const sep=locale==='en'&&lines[lines.length-1]?' ':'';const last=lines.length-1;if(context.measureText(lines[last]+sep+word).width>width-24&&lines[last])lines.push(word);else lines[last]+=sep+word;}if(lines.length<=2&&lines.every(line=>context.measureText(line).width<=width-24))break;}
  const lineHeight=font*1.15;lines.forEach((line,i)=>context.fillText(line,width/2,height/2+(i-(lines.length-1)/2)*lineHeight));return {text:value,lines:lines.length,font};
 }
 window.CanteenI18n={text,format,html,setLocale,paintLabel,onChange(fn){listeners.add(fn);return()=>listeners.delete(fn);},get locale(){return locale;},get status(){return status;},missing:()=>Array.from(missing)};
 bindStatic(document.documentElement);apply();document.addEventListener('click',event=>{const button=event.target.closest('[data-set-locale]');if(button)setLocale(button.dataset.setLocale);});
 const ready=init();window.CanteenI18n.ready=ready;
}());
