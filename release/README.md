# P7 手机和平板测试包
ForestChess-1.0.0-test.apk 是唯一需传到设备的文件。Android 9+，建议使用更新的 Android System WebView。测试签名，仅供本地测试，未发布。浏览器存档不与应用同步。保留 .tools/test.jks 用于同签名升级；不要用测试密钥签正式包。
本次 Gradle 与 JDK21 下载失败，使用 android-test 原生离线 WebView 容器与 Android SDK 35 直接构建。Capacitor 工程保留但未构建验证。清单无网络权限。升级更换签名时不能直接覆盖，卸载会清空本地记录。
P6 已获批准。验证通过 APK v3 签名、4 字节对齐、包名与启动入口、dist 全文件逐项核对；Edge 模拟 https://localhost 从解包内容启动、人机回应、重载续局。没有授权的 ADB 设备，尚未实机安装。
真机检查：飞行模式冷启动，选择对手，落子后转屏，退出并重新启动续局，认输检查扣钻一次。另需平板横竖屏、系统返回键及覆盖升级测试。
复建：npm run build 后设置 JAVA_HOME，运行 android-test/build.ps1，依赖 .tools/b35/android-15 与 .tools/android-35。资源通过 jar 加入，避免 Windows 反斜杠。

1.0.1 (2) 修复根路径被误拒绝导致的启动 404。请使用 ForestChess-1.0.1-test.apk 同签名覆盖安装。

用户已确认 1.0.1 手机可玩。公开仓库仅包含源码与测试记录，原签名密钥和本地 APK 未纳入版本管理。

1.0.2 (3) 增加离线游戏音乐及分项音量。ForestChess-1.0.2-test.apk 与 1.0.1 同签名。
