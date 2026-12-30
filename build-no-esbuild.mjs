import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const outputDirectory = path.resolve('minitool-dist');
const previewDirectory = path.resolve('dist');
const esbuild = path.resolve('node_modules/@esbuild/win32-x64/esbuild.exe');

function runEsbuild(entryPoint, outfile, browserPreview) {
  const result = spawnSync(esbuild, [
    entryPoint,
    '--bundle',
    '--minify',
    '--format=iife',
    '--target=chrome61,es2017',
    `--outfile=${outfile}`,
    '--legal-comments=eof',
    '--alias:three=three-compat',
    `--define:__BROWSER_PREVIEW__=${browserPreview}`
  ], {stdio: 'inherit'});
  if (result.status !== 0) throw new Error(`esbuild failed for ${entryPoint}`);
}

fs.mkdirSync(path.join(outputDirectory, 'assets'), {recursive: true});
fs.mkdirSync(path.join(previewDirectory, 'assets'), {recursive: true});
fs.mkdirSync('artifacts', {recursive: true});

for (const name of ['menu-cities.webp', 'menu-cover.webp', 'menu-airship.webp', 'menu-new-cities.webp', 'menu-eight.webp']) {
  fs.copyFileSync(`src/${name}`, path.join(outputDirectory, 'assets', name));
  fs.copyFileSync(`src/${name}`, path.join(previewDirectory, 'assets', name));
}

for (const entry of [
  ['src/i18n.js', 'i18n.js'],
  ['src/main.js', 'main.js'],
  ['src/map-replay.js', 'map-replay.js']
]) {
  runEsbuild(entry[0], path.join(outputDirectory, entry[1]), 'false');
  runEsbuild(entry[0], path.join(previewDirectory, entry[1]), 'true');
}

let html = fs.readFileSync('src/index.html', 'utf8');
html = html
  .replace('等待启动成都灶台…', '正在准备城市小食堂…')
  .replace('如果一直停在此处，脚本可能未执行。请用完整浏览器打开，文件预览可能仅展示静态内容。', '首次打开正在准备灶台。若长时间未完成，请退出后重新打开。')
  .replaceAll('<script src="', '<script defer src="');
fs.writeFileSync(path.join(outputDirectory, 'index.html'), html);

const rgba = css => css.replace(/#([a-f\d]{8}|[a-f\d]{4})(?![a-f\d])/gi, (_, hex) => {
  if (hex.length === 4) hex = hex.split('').map(character => character + character).join('');
  const alpha = (parseInt(hex.slice(6, 8), 16) / 255).toFixed(4);
  return `rgba(${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)},${alpha})`;
});
const css = rgba(fs.readFileSync('src/style.css', 'utf8') + fs.readFileSync('src/home.css', 'utf8') + fs.readFileSync('src/platform.css', 'utf8'));
fs.writeFileSync(path.join(outputDirectory, 'style.css'), css);
fs.writeFileSync(path.join(previewDirectory, 'style.css'), css);
fs.copyFileSync('src/startup.js', path.join(outputDirectory, 'startup.js'));
fs.copyFileSync('src/startup.js', path.join(previewDirectory, 'startup.js'));

for (const name of ['xian-atlas.webp', 'map-mobile.jpg', ...['beijing', 'shanghai', 'guangzhou', 'chongqing', 'wuhan', 'chengdu', 'changsha', 'zhangjiajie', 'hangzhou'].flatMap(id => [`${id}-atlas.webp`, `${id}-map.jpg`])]) {
  fs.copyFileSync(`paper-map/assets/${name}`, path.join(outputDirectory, 'assets', name));
  fs.copyFileSync(`paper-map/assets/${name}`, path.join(previewDirectory, 'assets', name));
}
for (const name of ['xian-atlas.png', 'map-hires.jpg', 'kitchen-music.mp3', ...['beijing', 'shanghai', 'guangzhou', 'chengdu', 'chongqing', 'xian', 'wuhan'].map(id => `map-${id}.mp3`)]) {
  const obsolete = path.join(outputDirectory, 'assets', name);
  if (fs.existsSync(obsolete)) fs.unlinkSync(obsolete);
}
fs.writeFileSync(path.join(outputDirectory, 'licenses.json'), JSON.stringify({
  three: fs.readFileSync('node_modules/three-compat/LICENSE', 'utf8'),
  gameplay: JSON.parse(fs.readFileSync('src/shared/licenses.json', 'utf8')),
  map: JSON.parse(fs.readFileSync('paper-map/assets/map-service.json', 'utf8')).copyrightText,
  landmarks: 'Offline artwork: illustrated map sheets and landmark cutouts, generated photo-style panels and menu illustrations.'
}, null, 2));
fs.copyFileSync(path.join(outputDirectory, 'licenses.json'), path.join(previewDirectory, 'licenses.json'));

const assets = {};
const menuImages = new Map();
for (const name of ['menu-cities.webp', 'menu-cover.webp', 'menu-airship.webp', 'menu-new-cities.webp', 'menu-eight.webp']) {
  const bytes = fs.readFileSync(`src/${name}`);
  menuImages.set(`./assets/${name}`, `data:image/webp;base64,${bytes.toString('base64')}`);
}
for (const name of ['map-mobile.jpg', 'xian-atlas.webp', ...['beijing', 'shanghai', 'guangzhou', 'chongqing', 'wuhan', 'chengdu', 'changsha', 'zhangjiajie', 'hangzhou'].flatMap(id => [`${id}-map.jpg`, `${id}-atlas.webp`])]) {
  const bytes = fs.readFileSync(`paper-map/assets/${name}`);
  assets[`./assets/${name}`] = `data:image/${name.endsWith('.jpg') ? 'jpeg' : 'webp'};base64,${bytes.toString('base64')}`;
}

let standaloneHtml = fs.readFileSync('src/index.html', 'utf8');
fs.writeFileSync(path.join(previewDirectory, 'index.html'), standaloneHtml);
const code = fs.readFileSync(`${previewDirectory}/i18n.js`, 'utf8') + fs.readFileSync('src/startup.js', 'utf8') + `window.CanteenMapAssets=${JSON.stringify(assets)};\n` + fs.readFileSync(`${previewDirectory}/map-replay.js`, 'utf8') + fs.readFileSync(`${previewDirectory}/main.js`, 'utf8');
let standaloneCss = css;
for (const [url, embedded] of menuImages) standaloneCss = standaloneCss.split(url).join(embedded);
standaloneHtml = standaloneHtml
  .replace('<link rel="stylesheet" href="./style.css">', () => `<style>${standaloneCss}</style>`)
  .replace('<script src="./i18n.js"></script><script src="./startup.js"></script><script src="./main.js"></script>', () => `<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace('</body>', () => `<script type="application/json" id="licenses">${fs.readFileSync(`${previewDirectory}/licenses.json`, 'utf8').replace(/</g, '\\u003c')}</script></body>`);
fs.writeFileSync('artifacts/城市小食堂-十八城烟火-中英双语.html', standaloneHtml);
console.log('Built mini-tool directory:', outputDirectory);
console.log('Standalone 18-city preview bytes', Buffer.byteLength(standaloneHtml));
