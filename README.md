# 森林棋乐园 · Forest Chess

V3.0.0 包含森林斗兽棋、象棋翻翻棋和中国围棋。四位动物对手从入门到困难，支持提示、悔棋、独立续局和家长设置。斗兽棋使用黄钻，翻翻棋使用蓝钻，围棋使用绿钻，三种积分独立。无充值、提现或广告。

![森林棋乐园首页原型](prototype/v3-home1366.jpg)

## 中国围棋

从 14 关启蒙课堂开始，在 9 路棋盘上练习数气和提子。可选先吃 1、3、5、10 子，也能进行正式对局并确认死活、数子。参见[规则契约](docs/01-requirements/v3/go-rules.md)和[集成验证](docs/04-testing/v3-p6.md)。生成离线版后运行 npm run check:v3 和 npm run check:v3-p6。

## 电脑开发

使用 Node.js 22.12+ 和 npm。在仓库根目录执行

~~~sh
npm ci
npm test
npm run dev
~~~

浏览器打开终端显示的本机地址。运行 npm run desktop 可生成可双击打开的「森林斗兽棋.html」。存档保存在当前浏览器或应用的 IndexedDB，不跨设备同步。清除应用数据会删除记录。

V3 保留旧版 HTML 文件名。同一存储来源首次打开会原地升级 V1 或 V2 存档，旧版无法直接读取升级后的记录。隔离试用请使用新的浏览器配置。构建后可运行 npm run check:v2，详见 [P5 验证记录](docs/04-testing/v2-p5.md)。

## Android 测试包

[下载森林棋乐园 V3.0.0 APK](https://github.com/zhengyuan-creator/forest-chess/releases/download/V3.0.0/ForestChess-3.0.0-test.apk) · [校验值](release/SHA256SUMS.txt)

V3.0.0 已通过手机体验验证。同签名旧版请直接覆盖更新，勿卸载或清除数据。保留已有积分、棋局和家庭设置，新增 100 绿钻。

平板和最低系统 Android 9 尚待实机验证。请使用新版 Android System WebView。手机验证使用 android-test 下的原生 WebView 容器，加载包内静态文件，无网络权限。android 目录为备选 Capacitor 工程，尚未验证构建。

Windows 环境准备 PowerShell 7、JDK（本机使用 25）、Android SDK Platform 35 及 Build Tools 35.0.0。设置 JAVA_HOME 和 ANDROID_HOME 后执行

~~~powershell
npm run build
./android-test/routes.ps1
./android-test/build.ps1
~~~

测试 APK 输出到 release。构建脚本要求预先准备本地测试密钥 .tools/test.jks，默认测试密码公开，仅限测试。请勿用于正式发布或提交密钥文件。自行构建的 APK 无法覆盖不同签名的安装包。

## 验证与贡献

- npm run check:ui 在 Edge 测试界面。生成离线文件后可执行 npm run check:offline。
- npm run league 执行四档棋力模拟。node tests/review.mjs 和 node tests/lifecycle.mjs 使用 Chrome，可追加 msedge 切换浏览器。
- [棋规](docs/01-requirements/game-rules.md) · [黄钻约定](docs/01-requirements/diamond-rules.md) · [验收记录](docs/04-testing/p6.md)
- 提交问题时请注明系统、浏览器或 WebView 版本和复现步骤。不要上传儿童个人信息、PIN、恢复码或签名密钥。

## 许可

本项目采用 [MIT](LICENSE)。插画由 AI 辅助生成。第三方依赖与工具保留各自许可，项目内的 Agent Skills 来自 [Addy Osmani](https://github.com/addyosmani/agent-skills)，见[上游许可](.agents/LICENSE)和[版本记录](SKILLS.md)。
