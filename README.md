# 城市小食堂

十八座城市的 3D 美食 H5 小工具，含 72 个订单和 108 个地图地标。当前版本保留暖色卡片主题、中英文、整卡进入、城市地图收藏、食堂 BGM，以及双指拖动视角；单指继续操作食材。

## 本地开发

需要 Node.js 22 和 npm。打 ZIP 另需 Python 3。所有运行素材已入库，正常构建不需要重新下载或生成图片。

```sh
npm ci
npm run build
npm test
node serve.mjs
```

打开 http://127.0.0.1:58353/ 。默认服务 dist，且仅监听本机。也可直接打开 artifacts/城市小食堂-十八城烟火-中英双语.html。

```sh
python tests/verify-release.py --pack
```

产物：artifacts/城市小食堂-十八城烟火-中英双语-小红书小工具.zip。根入口 index.html，离线资源、外置经典脚本、目标 ES2017 / Chrome 61。

## 目录

- src/：游戏、主题、语言、音频、交互与地图播放器。
- src/shared/：从原 game-v2 拷入的游戏规则、数据及原始许可证；不再依赖仓库外文件。
- `paper-map/assets/` 保存原十城的地图与图集。`src/travel-map.js` 在打开新增八城的地图时绘制底图和地标。
- tests/：单元、静态及浏览器测试；部分旧浏览器用例保留历史场景，仅 npm test 是默认验证入口。
- scripts/：素材制作和历史迁移脚本，常规构建无需运行。
- docs/：功能说明、来源及验收边界。

npm test 覆盖存档、地图解锁、语言偏好、消息占位符和产物静态规范。
浏览器完整流程使用 tests/i18n-flow.cjs，需要 Playwright/Chromium，CANTEEN_PLAYWRIGHT 指向 Playwright 包、CANTEEN_CHROMIUM 指向浏览器；先设置 CANTEEN_PORT=58357、CANTEEN_SERVE_DIR=minitool-dist 并运行 node serve.mjs。可用 CANTEEN_CITIES 选择城市、CANTEEN_LOW=1 检查低画质。

## Git 维护

main 为主分支。修改前 git pull --ff-only；建议用 git switch -c feat/描述 创建功能分支，完成 npm test 后提交推送。
源码、依赖锁和必要图片进入版本库；node_modules、构建目录、ZIP、截图和本机缓存不入库。请勿提交密钥或 .env。

第三方许可证由构建写入 licenses.json。地图来源及生成插画说明见 paper-map 中的清单。BGM 使用本地合成，不需要在线音频服务。

本地测试不等于小红书容器验收；每次待发布 ZIP 仍需创服平台模拟器、Android 和 iOS 真机验证。仓库更新不会自动上传或送审小工具。

## 其他 Agent 开发入口

请先阅读 [AGENTS.md](AGENTS.md)，再读仓库内 [.codex/skills/minitool-zip-builder/SKILL.md](.codex/skills/minitool-zip-builder/SKILL.md)。每次开发须核对在线规范并执行验证，不能把历史 PASS 当成当前提交的验收。
本次校验及待验证项见 [规范核验记录](docs/minitool-compliance-2026-12-07.md)。Windows 可用 `./package-minitool.ps1` 执行打包和 Skill 审计。
GitHub Actions 尚未启用；模板保存在 docs/github-actions-template.yml，当前凭据缺少 workflow 权限。
