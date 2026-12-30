# 小红书规范核验记录（2026-12-07）

范围：3.1.0 十城中英双语版本、独立仓库构建与离线 ZIP。此记录不代表未来提交自动符合规范。

## 规范来源

- 下载：https://fe-static.xhscdn.com/minitool/20261117152455/minitool-zip-builder-1.11.1.skill
- ZIP SHA256：b9e7ba8265963ed19301084e3f73d3a26ba21dcec0cea9e4dc127abc2b928ed7
- 解压位置：`.codex/skills/minitool-zip-builder/`，frontmatter 名称 minitool-zip-builder，版本 1.11.1；包含 references 与 scripts。
- 安全提取检查：拒绝绝对路径、父目录越界和驱动器路径，忽略隐藏文件、macOS 元数据及软链接。
- 在线契约：https://miniapp-sandbox.xiaohongshu.com/minitool/doc ，本次已访问，页面更新日期 2026-12-04。
- 对比随包旧快照：新增 AI 文本生成（内测）、窗口信息、单次定位、振动、陀螺仪、分享、屏幕常亮和统一媒体保存说明。赞赏及挽留开关标注内测；具体权限和版本以在线各节为准。
- 运行系统要求 Android 10+ / iOS 18.4+，Android 产物仍兼容 Chrome/WebView 61 与 ES2017。旧 AI 模型及关注弹窗接口有下线通知，本项目未使用这两个接口。

## 本次处理

- 将原仓库外 game-v2 的规则、数据和许可证移入 src/shared，修复构建引用，保证独立克隆可构建。
- 更新打包脚本，默认执行随仓库 Skill 审计；加入 AGENTS.md 和 README 开发入口。
- 保留现有暖色主题、十城玩法、语言、BGM、触摸视角及地图收藏。
- Actions 因当前凭据缺少 workflow 权限，仅保存 docs/github-actions-template.yml；未启用远端自动校验或分支保护。

## 验证结果

- 干净克隆：npm ci、npm run build、npm test、Python ZIP 校验通过。
- 最终工作区 npm test：存档迁移、地图解锁/结算、语言偏好及失败处理、静态规范检查通过。
- 静态检查：ES2017 解析、外置经典脚本、资源引用、文件白名单、受禁网络/存储 API 扫描及 CSS 颜色基线通过。扫描不能证明所有动态行为符合规范。
- Skill 目录审计：31 文件，0 警告。
- ZIP：9,159,691 字节，8.7354 MiB；CRC 通过，与审计后的构建内容逐文件一致。
- SHA256：768ca65e05b3b575865dc7c975649cd90f98435cd4ea8c32cc961eb4cbbb8be9
- Skill ZIP 审计：通过，1 条体积警告。低于 10 MiB 硬上限，但超过 2 MiB 建议值；保留十城离线插画与地图资源，未将大图改为联网加载。
- 产物：`artifacts/城市小食堂-十城中英双语-小红书小工具.zip`。ZIP 和构建目录不提交 Git，通过已跟踪脚本生成；哈希对应本次本地包。

## 待验证

创服平台模拟器、Android 真机扫码、iOS 真机扫码均待验证。需使用上述同一 ZIP，覆盖启动、十城玩法、语言与存档、音频、双指视角、前后台及 WebGL 异常/性能。未声明真实设备帧率或平台发布验收通过。

## 2026-12-29 触摸复测

12 月 26 日的触摸脚本曾在本机监听端口时遇到 `EACCES`。新版 `tests/specialty-touch.cjs` 在浏览器内映射离线文件，已实际重放天津折饼、柳州取料和淋油。详细复现步骤、视觉复核、包体与真机待验项见 [十八城触摸与画面复核](minitool-compliance-2026-12-29.md)。
