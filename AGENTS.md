# 城市小食堂：Agent 开发约定

本仓库交付小红书离线 H5 小工具。源代码不是上传包；上传包由构建和审计生成。不能因存在本文件或 Skill 就宣称代码符合全部规范。

## 开发前

1. 阅读 `.codex/skills/minitool-zip-builder/SKILL.md`，按其流程读取引用文档。
2. 获取 https://miniapp-sandbox.xiaohongshu.com/minitool/doc ，与 Skill 的 js-api.md 基线比较。以当前在线规范为准；网络不可用时明确记录未完成在线核验，不编造能力。
3. 阅读 `docs/minitool-compliance-2026-12-07.md`，注意这是历史检查记录，不能代替当前提交的验证。

## 实现约束

- 保留十城玩法、中英文、地图收藏、旧存档、暖色主题、BGM 和触摸视角，除非用户明确要求变更。
- 上传资源全部在包内，根目录为 index.html；外置经典脚本，不引入运行时联网、模块脚本或受禁 API。
- 构建目标 Chrome/WebView 61、ES2017；新 Web API 做能力检测。源代码可以使用经现有构建链转译的语法。
- 平台存储使用容器 API；SDK、版本或存储失败不得偷偷退到浏览器存储。
- 保留静态首屏、安全区、低画质与 WebGL 异常兜底；性能结论需要实际设备证据。
- 更新现有语义 Token，不另建平行主题。不得提交密钥、缓存、node_modules 或构建目录。

## 每次交付

使用 Node.js 22、npm、Python 3，从仓库根目录运行：

```sh
npm ci
npm run build
npm test
node .codex/skills/minitool-zip-builder/scripts/audit_artifact.mjs minitool-dist
python tests/verify-release.py --pack
node .codex/skills/minitool-zip-builder/scripts/audit_artifact.mjs "artifacts/城市小食堂-十城中英双语-小红书小工具.zip"
```

Windows 打包可运行 `./package-minitool.ps1`，默认包含静态审计、ZIP 内容比对和 Skill 审计；此前仍须运行 npm test。

所有错误必须修复；每条警告说明原因。记录代码版本、产物路径、SHA256、大小、测试和未验证项。检查不覆盖所有运行行为，不得把静态 PASS 等同于平台验收。

同一个 ZIP 的创服平台模拟器、Android 真机、iOS 真机验证分别记录；未执行则标记待验证。没有用户授权不得登录、上传、预览或送审。GitHub 推送授权不等于小红书发布授权。

## 跨 Agent 使用

支持 AGENTS.md 的 Agent 应遵循本文件；其他工具请从 README 进入并显式读取本文件及 Skill。仓库内 Skill 不保证自动注册到每个 Agent 的技能系统。
GitHub Actions 模板位于 `docs/github-actions-template.yml`，当前不是已启用的 CI。只有将其启用后，才可声称远端自动运行检查；分支保护也需要另外配置。
