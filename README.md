# 森林棋乐园 · Forest Chess

**V3.0.0 新增中国围棋**，和森林斗兽棋、象棋翻翻棋一起，支持离线人机对战。三款棋分别使用绿钻、黄钻和蓝钻，积分独立，共用家长设置和休息提醒。无广告、充值或提现。

[下载 Android 测试版 APK](https://github.com/zhengyuan-creator/forest-chess/releases/download/V3.0.0/ForestChess-3.0.0-test.apk) · [V3.0.0 发布说明](https://github.com/zhengyuan-creator/forest-chess/releases/tag/V3.0.0)

## V3.0.0 新增功能 · 中国围棋

第一次学围棋？从 **围棋乐园 → 启蒙课堂** 开始。学完第 4 关「数整块气」和第 5 关「吃掉一子」，就可以选小兔兔，试试谁先吃到 1 颗子。

| 玩法 | 可以体验什么 |
| --- | --- |
| 启蒙课堂 | 14 关，从认识黑白、交叉点、数气和提子，到打劫、做眼和围地。第 14 关独立下一盘，输赢都能过关。 |
| 吃子挑战 | 先吃到 1、3、5 或 10 子即胜。练习不扣钻，提示和悔棋免费。 |
| 9 路正式围棋 | 默认执黑先行，也能执白。双方连续停手后确认死活，按中国数子法结算，黑贴 3¾ 子。有争议可回到原盘继续下。 |

- **四档离线对手**　小兔兔、小熊猫、小狐狸、狮子王，随时按孩子的水平选对手。
- **落子与数气**　默认点一次预览，再点同一位置落子。开启免费数气助手，点一颗棋就能看整块棋还有几口气。
- **独立绿钻**　初始 100 颗。开启赏罚时，每关首次通过奖励 2 颗，共 28 颗。正式对局按难度和家庭设置计算奖惩。
- **存档与升级**　课堂进度单独保存，挑战与正式棋共用一个围棋续局位。同签名旧版直接覆盖更新，可保留原有积分、棋局和家庭设置。请勿先卸载。

### 围棋界面预览（设计原型）

| 数气练习 | 终局数子 |
| :---: | :---: |
| <img src="prototype/v3-air390.jpg" width="260" alt="数气课堂，用编号标出整块棋的气"> | <img src="prototype/v3-score390.jpg" width="260" alt="终局数子，查看双方地盘和贴子结果"> |

[中国围棋规则](docs/01-requirements/v3/go-rules.md) · [集成测试记录](docs/04-testing/v3-p6.md) · [查看三款棋的大厅原型](prototype/v3-home1366.jpg)

## 电脑开发

使用 Node.js 22.12+ 和 npm。在仓库根目录执行

~~~sh
npm ci
npm test
npm run dev
~~~

浏览器打开终端显示的本机地址。运行 npm run desktop 可生成可双击打开的「森林斗兽棋.html」。存档保存在当前浏览器或应用的 IndexedDB，不跨设备同步。清除应用数据会删除记录。

V3 保留旧版 HTML 文件名。同一存储来源首次打开会原地升级 V1 或 V2 存档，旧版无法直接读取升级后的记录。隔离试用请使用新的浏览器配置。生成离线版后可运行 npm run check:v3、npm run check:v3-p6 和 npm run check:v2，详见 [P5 验证记录](docs/04-testing/v2-p5.md)。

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
