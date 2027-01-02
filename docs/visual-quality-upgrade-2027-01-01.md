# 城市小食堂视觉质量升级追踪（2027-01-01）

本文档记录 `feat/visual-quality-upgrade` 分支上本会话全部改动，使每次修改可追踪、可回滚、可复核。代码基线为 `main@9a6123b`（`Polish eighteen-city visuals and touch gestures`）。本文档随本分支的提交一并入库。

## 1. 背景与目标

用户要求对《城市小食堂》进行一次全面视觉质量升级，并按优先级逐城进厨房打磨、截图验证。约束（见 `AGENTS.md`）：保留十八城玩法、中英双语、地图收藏、旧存档、暖色主题、BGM 与触摸视角；构建目标 Chrome/WebView 61、ES2017、经典脚本离线；平台存储走容器 API，失败不得偷偷退到浏览器存储；未经授权不得登录、上传、预览或送审小红书。

## 2. 改动总览

共 18 个源文件修改，合计约 +356 行 / −199 行（`git diff --stat`）。按轮次分为六个阶段，逐文件明细见第 3 节。

| 阶段 | 内容 | 主要文件 |
|---|---|---|
| 一 | 全局光照、相机、桌面/砧板/陶瓷材质、大厅卡片 | `main.js`、`worktop.js`、`city-scenes.js`、`stoneware.js`、`pan-craft.js`、`home.css`、`index.html` |
| 二 | 独立盲审后的优化（光照基准、手势竞态、材质收敛） | `main.js`、`view-gesture.js`、`stoneware.js`、`city-scenes.js`、`worktop.js`、`home.css` |
| 三 | 三处食材针对性修复：上海面团、西安白吉馍、北京黄瓜 | `food-models.js`、`xian.js`、`city-scenes.js` |
| 四 | 上海擀皮阶段视觉特效与交互反馈 | `city-scenes.js`、`food-models.js`、`main.js`、`style.css` |
| 五 | 修复 `main.js` 两处疑似笔误并还原 | `main.js`（搅拌圈数、浇淋提示条件，最终 diff 中无这两行残留） |
| 六 | 十八城逐城打磨（面类、肉菜、摊制类及其余城市） | `food-models.js`、`main.js`、`city-scenes.js`、`chengdu-kitchen.js`、`new-city-scenes.js`、`northern-kitchens.js`、`soup-kitchens.js`、`grill-kitchens.js`、`sweet-kitchens.js`、`specialty-kitchen.js` |

## 3. 逐文件改动明细

行数来自提交前 `git diff --numstat`（新增/删除）。

### `src/main.js`（+89/−15，含阶段五还原后净值）

- 相机：FOV 38→36；prep 取景 `span 3.52→3.9`、`height 3.02→3.35`；默认视角由正俯视改为斜俯视（pitch .50→.78、yaw 0→.38）。
- 光照：第一轮半球光 1.34→.88、太阳光 2.07→2.3、填充光改为暖色、新增暖反弹光、曝光 1.02→1.1、阴影 `PCF→PCFSoft`；盲审后第二轮校准为半球光 `.58`、主光 `1.9 #ffe9c4`、填充光偏冷 `#d9e7ee .18`、底部反弹光 `.10`、曝光 `1.03`（解决厨房光照基准失真）。
- 手势：checkpoint 覆盖扩大到全部动作类型并保存完整阶段快照 `_full`，消除双指手势竞态导致的进度回滚问题。
- 面条：`makeNoodles` 材质粗糙度 `.39→.52`、颜色 `#e5bf7d→#e2bd82`。
- 上海擀皮反馈：`prepMove` 上海分支写入 `st.roll{x,z,power}` 并调用 `kitchenVisual.rollPin(dx,dz)`；`endDrag` 松手后约 650ms 回弹（`rollRelax`）、达标后约 900ms 金色补刷脉冲（`rollPulse`）；拖动产生新覆盖时有短暂面粉微粒精灵（约 0.55 秒，仅标准画质）。原有玩法判定（`coverage ≥ .38` 可继续、guide 补刷提示、「下一步」可用性）未改动。
- 阶段五还原的两处笔误（最终不在 diff 中）：搅拌圈数显示 `st.angle/Math.PI*2` 还原为 `st.angle/Math.PI/2`；浇淋提示条件 `st.kind==='pour'&&st.count===1` 还原为 `st.kind==='pour'&&!st.count&&st.retry`。

### `src/food-models.js`（+107/−64）

- 上海面团根因修复：`foodGrid` 三角形缠绕使 `bunDough` 网格内外翻、法线朝内，只能靠半球光照明而长期发灰发绿。修法为反转每个三角形索引让法线自然朝外，并保留 `updateSkin` 中基于 `g.userData.flipNormals` 的法线安全网。注意：不要再单独翻转法线向量（曾试过，只翻法线反而更暗，已被缠绕反转方案取代）。同时增加发酵起泡低频明暗、气孔斑点、面皮下半部适度压暗；`flour` 色由 `#fff8e5` 调为 `#fdf0d2`/`#f9ead0`。
- 上海擀皮形变：基于 `st.roll` 的方向压痕（高度 −.075、颜色加深）、边缘波浪随覆盖率推进变圆（`rimWave`）、发酵气泡/气孔明暗随擀制衰减（`proofFade`），松手回弹期（`relaxing`）强制重算。
- 广州肠粉 `riceSheets`（与 `bunDough` 共用 `grain()`，改纹理须谨慎）：粗糙度 `.265→.42`；`rice #fffff6→#f6efe0`、`shadow #875437→#7d4f30`、`pork #cb6940→#b45f36`；`warm()` 粗糙度 `.43→.52` 起；初始展开 `.3+.70*spread → .46+.54*spread`、`.32+.5*spread → .46+.36*spread`；`flatY` 波浪减半。效果：米浆初始团明显摊大，不再像皱纸团。
- 面条共用模型 `noodleGeometry`：管径 `beijing .039→.0335`、`wuhan .0315→.0275`、`chongqing .028→.0245`、`chengdu .031→.027`、默认 `.034→.0295`；顶点色 `light 1.03→.985`、波动 `.108/.085→.058/.048`、coil 项 `.15→.08`；`shade` 由 `(.413+.65ny+.201ny²)` 改为 `(.56+.47ny+.11ny²)`，收敛粗绳感的明暗反差。
- 肉类共用：`marbledMeat` 的 `lean` 由 `#b76758/#844529` 改为 `#a55a4c/#7c3f26`，脂肪阈值 `(seam-.30)*1.6 → (seam-.42)*1.25`；`meatMaterial` 粗糙度 `.48→.62`。

### `src/city-scenes.js`（+58/−27）

- 砧板：`boardMaterial` 由 256px 升至 512px，增加磨损中心、刀痕（深+亮双线）、粗边框环，`roughness .82`、`anisotropy 4`；盲审后去掉中心径向暗斑、刀痕 90→26 条并集中、边框环弱化。
- 北京黄瓜：新增 `cucumberMaterial`，粗糙度 `.78→.86`；疣点亮度 `1.68→1.35`；切面色提亮为 `#79a844/#dff0ac/#cfe59a`；8 道肋纹相位加入噪声扰动；`deep #163f1c→#1d4a22`、`celadon #87ac36→#5f8a2e`。残留：表面仍偏光滑，细密刺瘤与纵向蜡质纹理未完全表现。
- 面碗：`noodleBowl` 面条粗糙度 `spicy?.271:.314 → .42/.48`。
- 上海擀面杖：`utensils` 中擀面杖加深色木纹条（`grainStrip`），新增 `rollPin(dx,dz)`，拖动时横置于行进方向并按移动距离绕长轴滚动；仅 bao 城市在 `spread` 步骤可见。

### `src/xian.js`（+10/−9）

西安白吉馍根因修复：运行时发现馍面上层只采样烙印纹理贴图左下角约 5% 空白区，焦斑参数不生效。修法：顶部采样由 `.056+.054*x` 改为 `.5+.30*x`（z 同理）；降低自发光罩（`warm()` color `.38` 起、emissive cap `.32`/base `.18`）；边缘焦带 `sear .72→.95`；底部馍体粗糙度 `.9`、顶部 cap 粗糙度 `.88`；增加顶部斑点对比、焦斑 alpha `.62`。残留不足：馍体仍偏大、边缘厚度与侧面焦色仍弱。

### `src/worktop.js`（+10/−10）

桌面木纹：四种木色压深去橙；第一轮木纹线 57→95 条（后经盲审收敛为 72 条）、深色占比提高、亮线减少；板缝高光 `.37→.20`；`daylight` 洗色减弱；桌面 `roughness .83→.92`。残留：前景木纹仍略均匀偏橙。

### `src/stoneware.js`（+1/−1）

陶瓷 `pottery` 釉面：第一轮 `roughness .335→.52`、颜色 `#f3e9d2`；盲审后改为中性白 `#f3eee2`、`roughness .34`，压碗内过曝。

### `src/pan-craft.js`（+2/−2）

`grain(crisp)` 酥皮纹理基色 `#dedacf→#f2e3c2`，孔洞色减弱（多城共用，改动会影响肠粉等，须谨慎）。

### `src/view-gesture.js`（+3/−1）

双指换角度手势：单指提交阈值 `6→14px`，与 `main.js` 的全量快照 checkpoint 配合，消除手势竞态。

### `src/home.css`（+1/−1）

大厅卡片：`.lobby-card` 增加 1px 边框与静置阴影；盲审后边框不透明度 `.16→.12`。

### `src/style.css`（+6/−0）

上海擀皮进度反馈：进度条完成态暖棕色（`.progress.ready i`）；补刷提示文案呼吸动画 `spreadHintPulse`，已适配 `prefers-reduced-motion`。

### `src/index.html`（+1/−1）

加入 `<link rel="icon" href="data:,">`，消除每次加载自动请求 `/favicon.ico` 的 404。

### `src/chengdu-kitchen.js`（+3/−3）

成都担担面：碗中面条粗糙度 `.292→.5`、颜色 `#ffd889→#f2cf8b`；汤面 `liquid` 粗糙度 `.24/.32→.38/.46`；肉臊 `mince` 粗糙度 `.376→.55`。

### `src/new-city-scenes.js`（+23/−23）

- 杭州东坡肉 `porkBelly`：fresh 色带加深（瘦肉带 `#962f22→#7e2a20`、`#a23f32→#8a352b`、`#ad443a→#93403a`、`#d67b70→#b4655c`、`#d26455→#b2544a`；脂肪带 `#f3bdab→#d8a08e`、`#ffead6→#e3c8b0`、`#f2cbb9→#d8ad9c`、`#ffdbbe→#e0bda0`、`#ffeee0→#e6d0b8`、`#ffead3→#dec3aa`）；粗糙度 `.35→.52`，熟制态 `.335→.42`，供应实例 `.34→.5`。效果：不再发白，脂肪层仍偏规整。
- 张家界三下锅 `ribbon`：raw 三套色板加深（`#ba7151→#9a5c44`、`#e3b985→#c09a72`、`#a44c2c→#8a4026` 等），fat 色 `#ffdfb2→#d9ba92`。残留：肉块仍偏红、浮在汤面上（汤面为焯水状态）。
- 长沙臭豆腐：`amber` 油色 `#603514/#b96c13/#f7ad27 → #4a2c12/#8f5514/#c98a2a`；`oil.material.color` 乘色 `.77+.23f → .68+.18f`；豆腐外壳粗糙度 `.76→.84` 起、供应实例 `.78→.85`。残留：油面仍偏橙平板、豆腐仍近黑褐。
- 共用 `liquor()` 汤面粗糙度 `.22/.27→.3/.38`。

### `src/northern-kitchens.js`（+8/−8）

- 哈尔滨里脊 `loinGeometry`：基色 `#ad3132→#8f2a2c`，`pink #f68a77→#d97768`，`fat #ffd5bd→#eec9b2`；`silk*.72`、`fascia*.82` 收敛脂肪亮度；明暗乘数 `.79+.39y → .82+.3y`。
- 里脊生肉批次粗糙度 `.49→.64`（`batch(h,loin,7,.64)`）。
- 天津煎饼 `batterBrush`：面糊渐变 `#f1d596/#d9b46f/#b48b4c → #e6c78a/#c39f5c/#9a743e`；材质粗糙度 `.53→.63`（淀粉层 `.45→.55`）。

### `src/soup-kitchens.js`（+3/−3）

汕头手打牛肉 `poundedBeef`：`paintedMaterial(.56→.68)`；`lean #962928→#7e2224`、`fat #dfaa8c→#c99a7f`；`material.roughness` 公式 `.53-.107*joined → .66-.12*joined`。效果：牛肉明显不那么鲜红发亮。

### `src/grill-kitchens.js`（+4/−4）

- 淄博烤肉 `porkBite` 生肉色：`lean #891e24→#762026`、`pink #ec7964→#c96655`、`fat #ffdfbe→#e8c39e`；raw 混合改为 `lerp(pink, light*.72).lerp(fat, marble*.62)`。
- 喀什烤包子 `doughBall`：`flour #f9e7c4→#efe0c2`、`shade #caa06e→#b08a5c`；纹理项增加 `.09*ripple + .05*sin(11x+7z)`。残留：仍偏白光滑。

### `src/sweet-kitchens.js`（+6/−6）

- 大理乳扇：`milkSkin` 材质 `painted(.65→.74)`；卷制乳扇 `curd painted(.56→.68)`；`curdMap` 底色 `#fffaed→#f3ead6`（烤制 `#ffdc91→#eecf92`）。
- 海口椰子：`coconutHusk` 的 `straw #d08b4b→#a87443`；混合系数 `.43+.21*ridge+.18*grain → .34+.11*ridge+.1*grain`；椰纤维 `coirMap` 的 alpha `.78/.43→.62/.3`。残留：条纹仍略规整。

### `src/specialty-kitchen.js`（+21/−21）

砧板肉块共用 `butcherCuts`（哈尔滨、淄博、汕头侧盘肉块）：`red`/`rose` 按城加深（牛肉 `#7e1924→#6d1720`、五花肉 `#b23326→#9c2d22`、通用 `#cd6052→#b45a4b`）；材质粗糙度 `.4→.62`；脂肪 `smoothstep` 区间收紧（belly `.02/.68→.18/.78`、上限 `.87/1.12→.92/1.18`）；`cream` 混合强度牛肉 `.66→.52`、其余 `.86→.68`。

## 4. 逐城结论（十八城）

此前做过针对性修改的城市：上海（面团根因修复 + 擀皮反馈）、西安（白吉馍采样修复）、北京（黄瓜）、喀什（面团球配色微调）。本轮逐城打磨后，其余城市均已进厨房截图并按问题定位修改（多为共用模型牵连，见第 3 节对应条目）。实际逐张截图检查过的城市：上海、北京、西安、成都、重庆、武汉、广州、长沙、张家界、杭州、天津、哈尔滨、喀什、淄博、柳州、汕头、大理、海口（默认首步视角）。柳州米粉仍偏粗（与面类共用模型同源，已收细管径但未单独复拍中间步骤）。

## 5. 验证记录

- 构建：`npm run build` 成功，生成正式包 `minitool-dist/` 与预览 `dist/`。
- 测试：`npm test` 全 PASS（specialty-gestures、map-rewards、i18n-preferences、minitool-static）。
- 审计：`node .codex/skills/minitool-zip-builder/scripts/audit_artifact.mjs minitool-dist` PASS（32 文件、0 警告）。
- 打包：`python3 tests/verify-release.py --pack` PASS，产物 `artifacts/城市小食堂-十八城烟火-中英双语-小红书小工具.zip`，9.32 MiB（9,773,859 字节），SHA256 `698b615b4f25138908ecf4c0868471fd1b043c7b7c232beba712f2f3a7c34939`，CRC 通过且与审计构建完全一致。
- 截图验证：15 城批量截图（`/tmp/cities1/`）与复拍（`/tmp/cities2/`）全部成功进入厨房、无页面错误；上海擀皮拖动验证 coverage 0%→25%→48%（达标点亮「下一步」）→61%，截图存于 `/tmp/shots-roll/`。截图为 SwiftShader 软渲染，与真机 GPU 有差异。
- 试玩单文件：`/home/ubuntu/城市小食堂-试玩.html`（约 3.58 MB，由 `minitool-dist` 内联 CSS、i18n/startup/main 三脚本、图片 data URI、Blob 拦截动态 `map-replay.js` 加载生成；脚本标签带 `defer`，生成时须按此匹配），无头 Chromium 验证：大厅显示 18 城、进上海厨房 `city=shanghai, step=spread, webgl=2, lost=false`，无控制台错误。此文件为试玩副本，不要把内联改动写回正式构建管线。

## 6. 仍存在的不足与未验证项

- 哈尔滨里脊最后一档粗糙度调整（`.49→.64`）后未复拍；杭州五花肉脂肪层仍偏规整；长沙油面仍偏橙平板、豆腐近黑褐；张家界肉块仍偏红并浮在汤面；喀什面团仍偏白光滑；柳州米粉仍偏粗；北京黄瓜表面仍偏光滑；西安白吉馍仍偏大、侧面厚度弱；成都/重庆首步空碗特写占画面偏大（本次未改相机）；桌面木纹前景仍略均匀偏橙；上海面团压痕效果偏克制，面粉微粒与补刷脉冲未被自动截图恰好抓到（补刷需 coverage≥.70，未单独验证视觉）。
- 本轮只拍了每座城市的默认首步，未逐步骤实测其余步骤；真实触摸手感、双指手势、18 城全步骤实测尚未完成；SwiftShader 软渲染与真机 GPU 有差异。
- 静态 PASS 不等于平台验收。创服平台模拟器、Android 真机、iOS 真机均未验证，标记为待验证。未登录、未上传、未送审小红书；本分支提交不等于发布授权。

## 7. 复现与回滚

- 复现：`git checkout feat/visual-quality-upgrade` 后依次运行 `npm run build`、`npm test`、上述审计与打包命令；预览服务 `CANTEEN_PORT=58353 node serve.mjs` 托管 `dist/`（改代码后须先构建再截图）。
- 回滚：本分支全部改动基于 `main@9a6123b` 的单个提交，回滚只需 `git revert <本提交>` 或直接放弃该分支（`main` 未受影响）。

## 8. 代码审查后的修复（2027-01-02）

PR #1 的代码审查（报告：`docs/review-pr1/CODE-REVIEW-PR1.md`）指出五处问题，本次提交逐项修复，并用运行时脚本做了修复前后对照：

| 问题 | 修复 | 验证（修复前 → 修复后） |
| --- | --- | --- |
| 擀面杖未接线：`utensils()` 返回的 `rollPin` 被 `buildCityKitchen()` 丢弃，`main.js` 的 `if(kitchenVisual.rollPin)` 永不执行 | 解构并返回 `rollPin`/`pin` | 斜向拖动后擀面杖屏幕轴线 16.0°（未旋转 = 世界 X 轴）→ 146.9°（横置于行进方向，与理论值偏差 2.1°） |
| 朝向与累计自转写在同一 Euler 上，斜拖/画弧会抬起或偏转 | 外层组只写朝向，内层组 `pinSpin.rotateOnAxis` 累计自转 | 同上测量；木纹条已随自转转到桶身侧面 |
| 取消笔画破坏刷涂回滚：`saved._full={...st}` 别名活的 `brush` 数组，覆盖了此前的深拷贝，取消过的区域永久无法再刷 | `full.brush` 固定指向深拷贝，并删除嵌套的旧快照 | 取消后重画同一路径的覆盖增益 0 → 0.1017（与首次笔画一致，比率 1.0） |
| `progress.ready` 类只加不减，泄漏到后续步骤/城市 | 对所有步骤统一 toggle，并在 `ui()` 中同步清理 | 进入下一步后类名 `progress ready \| fill` → `progress \| fill` |
| 面粉微粒跨场景失效（精灵挂在被丢弃的旧场景上）、切步骤时可能冻结在画面 | `buildScene()` 释放并重置精灵（含贴图），`tickFlourPuff` 移出步骤分支 | 第二次进入上海（中间经其它城市重建场景）微粒绘制调用 +1 → +1；修复前为 +1 → 0 |

附带清理：删除只写不读的 `rollState`；`rollPin` 轴向向量提为常量；`_full` 不再逐次嵌套。

验证脚本（修复前后各跑一遍，存于 `docs/review-pr1/`）：`verify-brush.mjs`（行为级覆盖度）、`verify-pin.mjs` + `analyze-fixes.py`（截图差集 PCA 测轴）、`verify-puff.mjs`（绘制调用计数）、`ready-leak.mjs`（类名）。

重新构建与交付检查（本节数据）：`npm run build` 成功；`npm test` 全 PASS；`audit_artifact.mjs minitool-dist` PASS（32 文件、0 警告）；`verify-release.py --pack` PASS，产物 `artifacts/城市小食堂-十八城烟火-中英双语-小红书小工具.zip`，9.32 MiB（9,773,951 字节），SHA256 `8d1c3c905be14e0f837bb0c37b63011722940fb6d6c0ce52a8e9801bd02240a7`，CRC 通过且与审计构建一致。试玩单文件（`/home/ubuntu/城市小食堂-试玩.html`）未随本次修复重新生成，仍为旧版本。未登录、未上传、未送审小红书。
