# Code Review: PR #1 — Visual quality upgrade: lighting/camera/materials, ingredient fixes, per-city polish

- 仓库：`suancaizhang/city-canteen`
- 范围：`feat/visual-quality-upgrade` → `main`，提交 `3842001`，19 个文件，+495 / −199
- 审查方式：逐文件 diff 通读 + 关键交互路径运行时复现（headless Chromium + 无头几何/状态模拟）
- 基线：`main@9a6123b`

## Summary

本 PR 的目标是整体提升十八城厨房的视觉质量（灯光、相机、材质、砧板/桌面/陶瓷），并修复上海面团、西安白吉馍、北京黄瓜三处食材问题，同时为上海擀皮步骤加入方向性反馈（压痕、面粉微粒、擀面杖滚动、达标脉冲），附带一份改动追踪文档。

整体判断：材质与灯光参数改动克制、注释到位，追踪文档质量高；但本轮新增的「擀皮交互反馈」存在两个必须修复的问题——**擀面杖滚动特性实际未接线（死代码）**，以及**手势取消回滚被 `_full` 快照破坏（笔刷网格永久残留）**。建议 Request Changes，修复后再合并。

**Verdict: Request Changes**

---

## Critical Issues（合并前必须修复）

### 1. `src/city-scenes.js:863` / `:874` / `:892` + `src/main.js:492` — 擀面杖的朝向与滚动从未生效（特性为死代码）

- **现状**：`utensils()` 正确返回了 `{tool,select,rollPin,pin}`（`city-scenes.js:863`），但 `buildCityKitchen()` 只解构了 `{tool,select}`（`:874`），最终返回对象里没有 `rollPin`（`:892`）：

```js
// city-scenes.js:874
const {tool,select}=utensils(city,helpers,wood,metal);   // rollPin / pin 被丢弃
// city-scenes.js:892
return {bowl,tool,guide,flame,atmosphere,update,warm:food.warm};   // 无 rollPin
```

  而 `main.js:492` 的调用带静默守卫：

```js
if(kitchenVisual&&kitchenVisual.rollPin)kitchenVisual.rollPin(dx,dz);   // 永远不执行
```

- **运行时证据**（SwiftShader 无头 Chromium，实际拖动 1.23 世界单位斜向笔画后截图测量）：
  - 擀面杖在屏幕上的方向 ≈ **16–18°**，与「世界 X 轴在该点的投影」**16.4°** 完全一致，即擀面杖仍停在**未旋转的初始姿态**；
  - 同一笔画方向在屏幕上是 **38°**，「横置于行进方向」应为 **114°–145°** 区间（见 `pin-verify2-diagonal.png` 中蓝/绿参考线）；
  - 木纹条（`grainStrip`）始终停在桶身正上方，说明绕长轴的自转也没有发生；
  - 覆盖度正常增长到 0.232，说明拖动本身有效——只有擀面杖没动。
- **影响**：文档（`docs/visual-quality-upgrade-2027-01-01.md:32,48`）与本轮验收口径宣称的「拖动时横置于行进方向并按移动距离绕长轴滚动」在成品中**不成立**；玩家看到的是擀面杖沿着拖动方向平移、像一根木棍被拖着走。
- **建议**：把 `rollPin`（和 `pin`）从 `buildCityKitchen` 返回；同时给 `tests/` 增加一个极小的烟雾断言（例如对 bao 城市断言 `typeof kitchenVisual.rollPin === 'function'`），避免同类静默失效。

### 2. `src/main.js:456-460` + `:561-573` — 取消笔画会永久“烧掉”笔刷网格（回滚回归）

- **现状**：`beginDrag` 里 `saved.brush` 被正确深拷贝，但紧接着的 `_full` 快照把**活的** `brush` 数组又带了回来：

```js
const saved={...st};
if(st.brush)saved.brush=st.brush.map(cell=>({...cell}));   // 干净的深拷贝
saved._full={...st};                                        // _full.brush === 活的 st.brush
```

  `cancelStroke()` 随后执行 `Object.assign(st, st._full)`，把深拷贝覆盖回**已被本次笔画改写的活数组**：

```js
st=checkpoint.stage;
if(st._full)Object.assign(st,st._full);   // brush 被活数组覆盖 → 深拷贝失效
```

  而 `brushSegment()`（`src/prep-gestures.js:23`）是就地写 `cell.painted=true`，且**跳过已 painted 的格子**，`s.food.traces` 长度却会被回滚。结果：本次取消笔画“染过”的格子永远无法再产生轨迹。
- **模拟证据**（`brush-rollback.mjs`，逐行复刻本 PR 的快照/回滚代码）：

```
coverage restored to 0.05 (expected 0.05)
painted cells after cancel: 6 (expected 1)
BUG: cancelled stroke left cells painted
next stroke adds 5 cells; max reachable coverage now 0.55
```

- **触发路径**（都是真实操作，不是理论情况）：
  - 双指换角度时第二根手指落下：`src/view-gesture.js:12` → `cancel()` → `main.js` 的 cancel 回调 → `cancelStroke()`；
  - `pointercancel`（系统手势/来电）→ `endDrag(e, true)`；
  - 切后台 `visibilitychange`、暂停、结算超时 → 均调用 `cancelStroke()`。
- **影响**：影响所有含 `spread` 步骤的城市（北京/上海/广州/成都/重庆/武汉/长沙/大理…）。每次取消都永久减少可刷区域；反复取消可把可达覆盖度压到「补刷提示（≥0.70）」甚至「可继续（≥0.38）」阈值之下，玩家会感觉「这块面怎么刷都不动」。
- **建议修复**（已用脚本验证回滚恢复正确：painted 0 / expected 0）：

```js
const saved={...st};
if(st.brush)saved.brush=st.brush.map(cell=>({...cell}));
const full={...st};
full.brush=saved.brush;   // 不要让全量快照重新指向活数组
delete full._full;        // 避免每次取消嵌套一层快照
saved._full=full;
```

  若 `_full` 并非必要（`checkpoint.stage` 本身已是 begin() 之前的完整浅拷贝），也可直接去掉它，仅保留扩大的 kinds 列表——那才是本 PR 真正需要的修复。

---

## Major Issues（应修复）

### 3. `src/city-scenes.js:855-861` — 即使接线，擀面杖朝向也会随累计自转漂移（接线前必须一起修）

- **现状**：`rollPin` 把朝向写在 `pin.rotation.y` 上，又把自转累加到**同一个 Euler** 上：

```js
pin.rotation.y=-Math.atan2(dz,dx)+Math.PI/2;
pin.rotateOnAxis(new T.Vector3(1,0,0),len/.087);
```

  每次调用都用当前（含累计自转的）Euler 分量重新合成朝向，桶身轴线因此随自转量摆动/抬起。
- **模拟证据**（`rollpin-sim3.mjs` / `rollpin-sim4.mjs`，与源码逐行等价，使用仓库自带 three）：

| 笔画形态 | 与「横置」的最大偏差 | 抬离桌面最大角度 |
|---|---|---|
| 沿 ±X / ±Z 直线 | 0.0° | 0.0° |
| 斜向直线（1.2 单位） | 20.9° | 48.7° |
| 四分之一圆（方向扫 0→90°） | **90.0°** | 0.0° |

  即：只有恰好沿世界轴线的拖动是对的；斜拖会抬起近 50°，画弧拖到最后会变成**顺着笔画方向**——视觉上「擀面杖越滚越歪」。
- **建议修复**（模拟验证所有形态 0.0°）：朝向放在外层组、自转放在内层子组：

```js
function rollPin(dx,dz){
  if(!pin||!pin.visible)return false;
  const len=Math.hypot(dx,dz);
  if(len<.002)return false;
  pin.rotation.y=-Math.atan2(dz,dx)+Math.PI/2;   // 外层：只定朝向
  spin.rotateOnAxis(AXIS_X,len/.087);            // 内层：桶身+木纹条绕长轴自转
  return true;
}
```

### 4. `src/main.js:421` + `src/style.css:186` — `progress.ready` 类只加不减，泄漏到后续所有步骤/城市

- **现状**：`ready` 类只在 `st.kind==='spread'` 分支里 toggle；`ui()` 只维护 `heat` 类（`main.js:343`），全仓没有一处移除 `ready`。
- **运行时证据**（`ready-leak.mjs`）：

```
stroke 2: coverage 0.542 ready true progress="progress ready | spread"
after spread ready   -> progress ready | spread
on next step         -> progress ready | fill      ← 类未移除
```

- **影响**：上海擀皮达标后，进度条填充色（`.progress.ready i` → `--accent`）会一直保留到本轮所有后续步骤、乃至本次会话中进入的其它城市，替代原本的绿色语义色。属视觉回归。
- **建议**：把 toggle 移出 spread 分支、对所有 kind 生效：

```js
$('progress').parentElement.classList.toggle('ready',
  st.kind==='spread'&&city.id==='shanghai'&&K.ready(st));
```

### 5. `src/main.js:73-101`、`:939-953` — 面粉微粒精灵在换城市后失效，且可能在步骤切换时冻结在画面上

- **现状**：`flourPuff` 是模块级单例，创建后 `scene.add(flourPuff)`（`:84`）；`buildScene()`（`:126`）每次进城市都会 `new T.Scene()`，但**不重置** `flourPuff`。第二次进上海时 `flourPuffMesh()` 直接返回挂在旧场景上的孤儿精灵 → 微粒不再显示。
- **次要**：`tickFlourPuff(dt)` 只在 `shanghai && spread` 分支内被调用；若玩家在 0.55s 生命期内点「下一步」，精灵会以当时的半透明状态**冻结留在场景里**（直到重建场景）。
- **建议**：`buildScene()` 中重置（并 dispose 旧材质/贴图）；把 `tickFlourPuff` 的调用提到步骤判断之外，或换步骤时显式 `flourPuff.visible=false`。

---

## Minor Issues（可选）

### 6. `src/main.js:1001` + `:141` — 改用 `PCFSoftShadowMap` 后 `sun.shadow.radius=3.35` 变成无效参数

`three`（运行时为 `three-compat@0.160.1`）的 `SHADOWMAP_TYPE_PCF_SOFT` 分支**不使用** `shadowRadius`（源码中该分支出现 0 次），只有 `PCF`/`VSM` 分支使用。当前参数留着会误导后续调参；要么回退为 `PCFShadowMap`，要么删掉 `radius` 并接受软阴影的固定核。

### 7. 数组型阶段字段仍不会被回滚（与 PR 声称的“消除回滚问题”不完全相符）

`cancelStroke` 恢复了 `s.food` 的 `drops/traces/cuts/oilTrail` 长度，但 `st.folds` / `s.food.folds` 是浅拷贝共享的数组，取消 `fold` 手势后折痕计数仍会保留（本 PR 把 `fold` 纳入 checkpoint 列表，但共享数组导致回滚不完整）。建议在 checkpoint 中一并记录 `folds.length`（或对数组字段做 `slice()` 拷贝）。属既有行为，但与本 PR 的目标直接相关。

### 8. `src/food-models.js:361` — `rimRound` 以 `roll` 是否存在为开关，第一笔会出现“边缘突然起波浪”

`const rimRound=roll?1-spread*.72:0;`：首笔之前 `roll` 为 `null`，边缘完全圆滑；首笔落下瞬间波浪拉满。与注释「starts lumpy and rounds out」不符，建议只由 `spread` 驱动（`1-spread*.72`）。

### 9. 代码卫生（低风险）

- `main.js:73,490`：模块变量 `rollState` 只写不读，可直接写 `st.roll={...}`；
- `city-scenes.js:860`：`rollPin` 每次 pointermove `new T.Vector3(1,0,0)`，建议提为常量；
- `main.js:460,566`：`_full` 每次取消都会在阶段对象上嵌套一层（`_full._full…`），随取消次数线性增长，建议按第 2 条一并清理。

### 10. `docs/visual-quality-upgrade-2027-01-01.md:32,48` — 文档描述与成品行为不符

文档把擀面杖滚动写成已实现的行为。修复第 1/3 条后请同步更新文档；在合并前保留时，建议注明「已接线但待验证」。

---

## Positive Feedback

- **面团法线问题的修复是本 PR 最扎实的部分**：先反转索引缠绕、再保留 `flipNormals` 安全网，注释解释了「只翻法线会被 DoubleSide 再翻回去」的原因，属根因修复而非打补丁。
- 新增动画全部做了降级与可访问性处理：微粒仅 `quality===1 && motionEnabled`，CSS 动画有 `prefers-reduced-motion` 兜底；不新增包内资源、无新 Web API，符合 Chrome 61/ES2017 约束。
- 灯光/相机/材质改动都是小参数、带理由注释的 diff（半球光 `.58`、主光 `1.9 #ffe9c4`、底部反弹光、曝光 `1.03`），逐城参数调整（肉色/面径/粗糙度）方向一致、可回滚。
- `<link rel="icon" href="data:,">` 消除了每次加载的 favicon 404，改动一行、收益明确。
- 随 PR 附带的追踪文档结构完整（改动总览、逐城结论、验证记录、回滚方法），在本仓库工作流里非常实用。

## Questions for Author

1. `_full` 是为了修哪个具体场景？`checkpoint.stage` 已是 begin() 前的完整浅拷贝，如果原意是修数组字段（folds/oilArcs），当前实现并没有覆盖到——是否需要一起补上？
2. 擀皮的方向反馈是否只给上海（bao）？广州「摊匀米浆」、大理「摊皮」同为 `spread`，是否也应获得同类反馈（目前 `rollPin` 只对 bao 城市建组）。
3. `'heat'` 被加入 checkpoint kinds 列表，但 `beginDrag` 对 heat 提前 return，永远到不了快照代码——是预期内还是笔误？

## Test Coverage Assessment

- [x] 既有套件通过（PR 描述称 `npm test` 全 PASS）
- [ ] 新逻辑无测试：`cancelStroke`/checkpoint、`view-gesture` 阈值 6→14px、`rollPin` 均未被任何测试覆盖（`tests/specialty-gestures.mjs` 只覆盖 core 手势；它自身的 `saved.oilArcs.slice()` 正是“快照必须与被测对象解耦”的示范）。
- 建议：把快照/回滚抽成纯函数做单测（本次第 2 条 bug 用 20 行脚本即可捕获）；对 `rollPin` 加数学断言（斜拖/弧拖后桶身轴线与笔画夹角应恒为 90°）。

## 复现与证据（本目录）

- `brush-rollback.mjs` — 复刻快照/回滚，输出 `painted cells after cancel: 6 (expected 1)`
- `rollpin-sim3.mjs` / `rollpin-sim4.mjs` — 擀面杖朝向漂移（含修复方案对照，0.0°）
- `pin-verify2.mjs` — 无头浏览器实机拖动 + 投影参考线截图（需 `/tmp/shot/node_modules/playwright-core`，预览服务 `CANTEEN_PORT=58353 node serve.mjs`）
- `ready-leak.mjs` — `progress.ready` 类泄漏运行时复现
- `pin-verify2-diagonal.png` / `crop-end.png` — 实机截图（重截图，保留在本地审查目录未入库）：擀面杖停在初始姿态（屏幕 16–18°），蓝线为“接线后会漂到”的位置（114°）、绿线为“正确横置”位置（145°）
- `verify-brush.mjs` / `verify-pin.mjs` / `verify-puff.mjs` / `analyze-fixes.py` — 修复后的复测脚本（行为级覆盖度、截图差集 PCA 测轴、绘制调用计数）
- `pin-before-after.png` — 修复前后擀面杖姿态对照图（本目录）

## Checklist

- [x] 无安全类问题（无外部输入、无密钥、无网络请求）
- [ ] 功能完整性：第 1 条（特性未接线）需修复
- [ ] 状态回滚正确性：第 2、7 条需修复
- [x] 性能：新增开销可接受（微粒为单 Sprite、仅标准画质；`PCFSoft` 仅在 WebGL2 下启用，低画质仍关阴影）
- [x] 可读性与注释：总体良好
- [ ] 测试：新逻辑缺覆盖

**Verdict: Request Changes** — 第 1、2 条为合并前必须修复；第 3 条需与第 1 条一并处理（否则接线即引入可见错误动效）；第 4、5 条建议一并修掉。

---

## 修复状态（2027-01-02 更新）

报告中的五个问题已在 `feat/visual-quality-upgrade` 分支修复并复测（详见 `city-canteen/docs/visual-quality-upgrade-2027-01-01.md` 第 8 节）：

| # | 问题 | 修复前 → 修复后（运行时实测） |
| --- | --- | --- |
| 1 | 擀面杖未接线 | 屏幕轴线 16.0°（未旋转）→ 146.9°（横置于行进方向，偏差 2.1°） |
| 2 | 取消笔画烧毁刷涂格 | 取消后重画增益 0 → 0.1017（与首次一致，比率 1.0） |
| 3 | 朝向漂移（需与 1 一起修） | 同上测量；木纹条随自转可见 |
| 4 | `progress.ready` 泄漏 | 下一步类名 `progress ready` → `progress` |
| 5 | 面粉微粒跨场景失效 | 重建场景后微粒绘制调用 0 → 1（首次访问均为 1，关动效为 0） |

复测脚本：`verify-brush.mjs`、`verify-pin.mjs` + `analyze-fixes.py`、`verify-puff.mjs`、`ready-leak.mjs`；对照图 `pin-before-after.png`。第 6–10 条（次要项）未在本次提交中处理，仍建议后续跟进；第 7 条（fold 数组回滚）属既有问题，未扩大改动范围。

注（2027-01-02 更新）：PR #1 已于 2027-01-02 09:25（+08:00）被合并（`main` 合并提交 `6dff683`，合并内容即审查时的 `3842001`）。本次修复提交 `0011743` 位于 `feat/visual-quality-upgrade` 分支并已推送，需再合并（新建 PR 或直接合并该分支）才会进入 `main` 生效。
