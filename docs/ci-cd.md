# 开发、构建和发布

## 本地验证

使用 Node.js 24、JDK 17，以及 Android SDK Platform 35 和 Build-Tools 35.0.0。设置 `JAVA_HOME` 与 `ANDROID_HOME`，或用 Android Studio 打开 `android/` 并配置 SDK。从项目根目录运行以下命令。

```sh
npm ci
npm run typecheck
npm test
npm run android:debug
```

Gradle 构建时会生成界面产物并打入 `android/app/build/outputs/apk/debug/app-debug.apk`。连接调试设备或启动模拟器后，可以执行 `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` 安装。

运行 `npm run dev` 后打开 `/phone-preview.html`。应用以 390 × 844 CSS 像素的视口显示，桌面窗口较小时整块预览会等比缩小。「重播启动页」重新加载预览并重置当局。检查启动页自动进入大厅和轻触跳过，选卡或计数后返回大厅验证「继续对局」。安装 APK 后，在飞行模式重复这些操作，并用系统返回从城邦选择和对局回到大厅。

## GitHub Actions

检查和发布任务均在配置 JDK 17 后使用 `android-actions/setup-android` 准备 Android 命令行工具、SDK Platform 35 和 Build Tools 35.0.0。发布任务从 `ANDROID_HOME` 下的同一版本构建工具目录调用 `zipalign` 和 `apksigner`。

| 触发条件 | 操作 |
| --- | --- |
| 面向 `main` 的 Pull Request | 安装锁定依赖，检查类型和规则测试，构建调试 APK。 |
| 推送到 `main` | 执行同样的检查，并在 Actions 的 Artifacts 上传 `billiard-hex-debug`。 |
| 推送 `vX.Y.Z` 标签 | 检查标签和版本记录，通过构建验证后签名 APK，发布到 GitHub Releases。 |

正式包使用相同的应用 ID 和签名密钥，Android 据此识别升级。仓库需要配置 `ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS` 和 `ANDROID_KEY_PASSWORD` 四个 Actions Secrets。`ANDROID_KEYSTORE_BASE64` 是发布密钥库的 Base64 文本。签名完成后，工作流验证 APK 签名。

发布前同步更新 `package.json`、`package-lock.json` 和 `update.md`，递增 `versionCode`。从验收通过的提交建立同版本标签，例如 `v1.0.0`。发布资产名形如 `billiard-hex_1.0.0.apk`，说明取自 `update.md` 的同版本小节。[工作流](../.github/workflows/ci.yml)
