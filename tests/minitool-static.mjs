import {parse} from 'acorn';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root='minitool-dist',all=fs.readdirSync(root,{withFileTypes:true}).flatMap(d=>d.isDirectory()?fs.readdirSync(path.join(root,d.name)).map(n=>d.name+'/'+n):[d.name]);
const allowed=new Set(['.html','.css','.js','.png','.jpg','.jpeg','.gif','.webp','.svg','.woff','.woff2','.json']);
for(const f of all)assert.ok(allowed.has(path.extname(f)),'Unexpected file: '+f);
assert.deepEqual(all.filter(f=>f.endsWith('.html')),['index.html']);
const jsFiles=all.filter(f=>f.endsWith('.js'));
for(const f of jsFiles){const source=fs.readFileSync(path.join(root,f),'utf8');parse(source,{ecmaVersion:2017,sourceType:'script'});assert.ok(!/\bfetch\s*\(|XMLHttpRequest|new\s+Worker\b|new\s+Function\b|\beval\s*\(|localStorage|sessionStorage|indexedDB|\.finally\s*\(|findLastIndex|replaceAll|\.fromEntries\s*\(/.test(source),'Forbidden/baseline API in '+f);assert.ok(!/\.mp[34]|\.wasm|data:audio/.test(source),'Unexpected media/decoder dependency');}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.ok(!/<(?:iframe|object)\b|\son\w+\s*=|type=["']module/i.test(html));
for(const script of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){assert.ok(/src=/.test(script[1]));assert.equal(script[2].trim(),'');}
for(const match of html.matchAll(/(?:src|href)=["'](\.\/[^"']+)["']/g))assert.ok(fs.existsSync(path.join(root,match[1])),'Missing reference '+match[1]);
assert.ok(!/#[a-f\d]{8}\b|#[a-f\d]{4}\b/i.test(fs.readFileSync(path.join(root,'style.css'),'utf8')));
const result={files:all,ecmaVersion:2017,externalClassicScripts:true,platformStorageOnly:true,noNetworkCode:true,noMp4OrIframe:true,bytes:all.reduce((n,f)=>n+fs.statSync(path.join(root,f)).size,0)};
fs.writeFileSync('artifacts/minitool-static-qa.json',JSON.stringify(result,null,2));console.log('PASS file whitelist, ES2017 parse, classic scripts, references, storage, network and CSS colour baseline');
