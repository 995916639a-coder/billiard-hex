# 开发、构建和发布

## 本地验证

使用 Node.js 24、JDK 17，以及 Android SDK Platform 35 和 Build-Tools 35.0.0。设置 `JAVA_HOME` 与 `ANDROID_HOME`，或用 Android Studio 打开 `android/` 并配置 SDK。从项目根目录运行以下命令。

```sh
npm ci
npm run typecheck
npm test
npm run android:debug -- :app:testDebugUnitTest
```

Gradle 构建时会生成界面产物并打入 `android/app/build/outputs/apk/debug/app-debug.apk`。连接调试设备或启动模拟器后，可以执行 `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` 安装。

运行 `npm run dev` 后打开 `/phone-preview.html`。应用以 390 × 844 CSS 像素的视口显示，桌面窗口较小时整块预览会等比缩小。「重播启动页」重新加载预览并重置当局。检查启动页自动进入大厅和轻触跳过，点「开始对局」抽取并确认城邦，验证抽卡等级与当前阶段一致。返回大厅验证「继续对局」，清空本局后确认必须重新选择城邦。安装 APK 后，在飞行模式重复这些操作，并用系统返回从城邦选择和对局回到大厅。

## 应用内更新验收

1. 在 Android 设备上安装支持应用内更新的旧正式版。打开「更新」，断网检查失败时确认仍能阅读本地记录并返回对局。
2. 联网检查。GitHub 没有更高的正式版时应显示已是最新版本。有新版时核对版本、大小和发布说明，取消下载后可以重新下载。
3. 下载完成后测试拒绝安装来源授权、返回重新授权以及取消系统安装。允许安装后应能继续覆盖更新，无需卸载。更新后重新打开应用，检查版本与 Release 一致。
4. 使用不同签名的调试版时应阻止覆盖正式包。手动安装测试同样受 Android 签名限制。浏览器预览仅提供发布页链接。

## GitHub Actions

检查和发布任务均在配置 JDK 17 后使用 `android-actions/setup-android` 准备 Android 命令行工具、SDK Platform 35 和 Build Tools 35.0.0。发布任务从 `ANDROID_HOME` 下的同一版本构建工具目录调用 `zipalign` 和 `apksigner`。

| 触发条件 | 操作 |
| --- | --- |
| 面向 `main` 的 Pull Request | 安装锁定依赖，检查类型、运行规则测试和更新校验单元测试，构建调试 APK。 |
| 推送或合并到 `main` | 执行同样的检查，上传调试包 `billiard-hex-debug` 到 Actions 的 Artifacts。检查通过后，按 `package.json` 的版本号自动发布新版本。 |

正式包使用相同的应用 ID 和签名密钥，Android 据此识别升级。仓库需要配置 `ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS` 和 `ANDROID_KEY_PASSWORD` 四个 Actions Secrets。`ANDROID_KEYSTORE_BASE64` 是发布密钥库的 Base64 文本。签名完成后，工作流验证 APK 签名。

## 发布新版本

合并前同步更新 `package.json`、`package-lock.json` 和 `update.md`，递增 Android 的 `versionCode`。以 `1.0.0` 为例，工作流从 `update.md` 提取 `### 1.0.0 · Android 重构首版` 下的内容，构建并验证签名后，为本次提交创建 `v1.0.0` 标签，发布 GitHub Release 并附上 `billiard-hex_1.0.0.apk`。无需手动推送标签。

- 同版本已发布时跳过正式构建和发布，调试包仍可在 Actions 下载。
- 若已有同名草稿，先在 GitHub Releases 核查草稿。已有标签仅在指向本次提交时复用，工作流不会移动标签或覆盖已发布的安装包。
- 若缺少更新说明或签名配置，发布任务会失败。修改仓库 Secrets 后可重跑失败的任务。补充更新说明时，将改动合入 `main` 即可重新触发检查和发布。

[查看工作流](../.github/workflows/ci.yml)
