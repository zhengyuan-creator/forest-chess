# 森林斗兽棋 · Forest Chess

一款给孩子练习传统明棋斗兽棋的离线游戏。四位动物对手从入门到困难，支持走法提示、悔棋、自动续局、家长设置和黄钻积分。黄钻仅用于游戏内奖励，无充值、提现或广告。

![森林斗兽棋首页原型](prototype/home.png)

## 电脑开发

使用 Node.js 22.12+ 和 npm。在仓库根目录执行

~~~sh
npm ci
npm test
npm run dev
~~~

浏览器打开终端显示的本机地址。运行 npm run desktop 可生成可双击打开的「森林斗兽棋.html」。存档保存在当前浏览器或应用的 IndexedDB，不跨设备同步。清除应用数据会删除记录。

## Android 测试包

1.0.1 已在一台 Android 手机上验证可玩。平板和最低系统 Android 9 尚待实机验证。请使用新版 Android System WebView。手机验证使用 android-test 下的原生 WebView 容器，加载包内静态文件，无网络权限。android 目录为备选 Capacitor 工程，尚未验证构建。

Windows 环境准备 PowerShell 7、JDK（本机使用 25）、Android SDK Platform 35 及 Build Tools 35.0.0。设置 JAVA_HOME 和 ANDROID_HOME 后执行

~~~powershell
npm run build
./android-test/routes.ps1
./android-test/build.ps1
~~~

测试 APK 输出到 release。首次构建自动创建本地调试密钥，默认测试密码公开，仅限测试。请勿用于正式发布或提交密钥文件。自行构建的 APK 无法覆盖不同签名的安装包。

## 验证与贡献

- npm run check:ui 在 Edge 测试界面。生成离线文件后可执行 npm run check:offline。
- npm run league 执行四档棋力模拟。node tests/review.mjs 和 node tests/lifecycle.mjs 使用 Chrome，可追加 msedge 切换浏览器。
- [棋规](docs/01-requirements/game-rules.md) · [黄钻约定](docs/01-requirements/diamond-rules.md) · [验收记录](docs/04-testing/p6.md)
- 提交问题时请注明系统、浏览器或 WebView 版本和复现步骤。不要上传儿童个人信息、PIN、恢复码或签名密钥。

## 许可

本项目采用 [MIT](LICENSE)。插画由 AI 辅助生成。第三方依赖与工具保留各自许可，项目内的 Agent Skills 来自 [Addy Osmani](https://github.com/addyosmani/agent-skills)，见[上游许可](.agents/LICENSE)和[版本记录](SKILLS.md)。
