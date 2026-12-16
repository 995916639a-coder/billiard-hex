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

## 双人对战验收

运行 `npm run dev` 后打开 `/phone-preview.html`。默认并排显示两个 390 × 844 的手机视口，默认的局域网模式使用本页内的模拟连接。切换预览或重播启动页会重置双方进度。

1. 两边均点「双人对战」。A 设置 6 位密码创建房间，B 用房号和错误密码尝试一次，再用正确密码加入。确认只有 A 能抽取和确认城邦。
2. 确认双方城邦等级一致，三把锁均可见，仅当前锁链可点。开球前先解锁第一轮，双方累计 5 球和 10 球时分别解锁第二、三轮。进球由双方核对，应用不自动计分。
3. 单侧按住不能解锁。桌面单鼠标可用「模拟双方长按」。对照两侧牌面验证三选一，返回查看对战再进入时手牌不变。一边先选，另一边应看不到选择。两边都选好再点对手的牌放大。第三轮后不再发牌，双方同意再来一局后重抽城邦。
4. 用两台安装相同版本 APK 的 Android 手机连接允许设备互访的同一 Wi-Fi，重复上述流程。按住不足一秒松手、切到后台或断开 Wi-Fi，确认不能提前解锁。恢复网络，用原房号和密码重入，核对牌面和城邦。检查第三台设备不能占用已有两人的房间。确认房主解散后对手收到断开提示。
5. 切到「单机预览」，或在 Android 飞行模式进入「单机对局」。确认开局、累计 5 球和累计 10 球三阶段可抽卡、移除重选、计数。系统返回大厅后可继续单机对局，清空后必须重选城邦。

## 公网中继验收

`npm test` 用内存模拟节点，覆盖加密、回声、拒绝、丢包、乱序、满员和重入。浏览器预览中的「公网中继」会连接真实第三方节点，需使用 localhost 或其他支持 Web Crypto 的安全上下文。

1. 安装同一版本 APK，A 连 Wi-Fi，B 用移动数据，两端都选「公网中继」。A 创建房间，等到有节点返回回声，复制完整邀请码。B 用邀请码和密码加入。两端核对房号，检查只允许房主确认城邦。
2. 在目标地区和运营商网络下分别验收。等待时展开节点列表，对战时点顶部公网房号。记录网络类型、节点名称、回声数、发送数、往返时间和断线次数，避免记录邀请码、密码或 IP。双方成功确认城邦并同步牌面，才能判定跨网对战可用。
3. 按上节检查三轮交互。短暂断网后检查同步，持续断网至断开后保留房主页面，客机恢复网络后点「重新加入」并重新输入密码。确认城邦和手牌没有改变。双方没有共同可用节点、密码错误或房主退出时，应提示连接失败，不能自动切换连接方式。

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
