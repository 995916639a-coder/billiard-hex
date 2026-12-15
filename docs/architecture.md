# 架构

Android 应用和 Vite 预览共用 `index.html` 与 `src/main.tsx`。Gradle 调用 Vite 生成静态产物，在打包时将其放入 APK 的 `assets/web/`。`MainActivity` 管理 WebView、安全区和系统返回。`PackagedWebClient` 从 APK 读取页面和资源。

| 模块 | 入口 | 职责 |
| --- | --- | --- |
| 应用 | `src/app/App.tsx` | 控制启动页和大厅导航，持有本局城邦、选卡与计数状态，将更新回调交给页面。 |
| 启动页 | `src/views/splash/SplashView.tsx` | 显示产品标志，点按或计时结束时进入大厅。 |
| 大厅 | `src/views/home/HomeView.tsx` | 展示三个抽卡阶段、城邦等级与已选牌，提供开局或继续入口、版本更新和玩法说明。 |
| 更新 | `src/views/updates/UpdatesView.tsx` | 离线展示版本记录，`UpdateControls` 触发 Android 的更新检查、下载和覆盖安装。 |
| 玩法 | `src/views/rules/RulesView.tsx` | 说明开局、抽卡和计数流程。 |
| 城邦 | `src/views/city/CityView.tsx` | 预览三个阶段的等级顺序，确认后进入对局。 |
| 抽卡展示 | `src/views/draw/DrawHeader.tsx` | 城邦与对局抽卡共用的标题栏、等级样式、牌面资源和本地合成音效。 |
| 对局 | `src/views/game/GameView.tsx` | 按城邦等级抽卡、选卡，管理已选卡片和回合计数。 |
| 规则 | `src/function/game/index.ts` | 提供卡池筛选、抽卡、选卡和计数操作。规则以纯 TypeScript 运行。 |

`#game` 和旧地址 `#city` 共用对局入口。`App` 根据 `game.order` 决定显示城邦选择或对局页。`confirmCity()` 锁定本局等级，`drawCards()` 与 `selectCard()` 都按最早空缺阶段校验等级。返回大厅保留内存中的对局，清空本局后重新选择城邦。

Android 当前使用 `org.billiardhex.app`，最低 API 26，目标和编译 API 35。Android `versionName` 与大厅版本号都取自根目录 `package.json`。

## Android 应用内更新

`MainActivity` 为本地 WebView 注册 `BilliardUpdates`。只有前台应用的 `#updates` 页面可请求固定的更新操作。WebView 继续从应用内读取资源，联网由原生端完成。发布说明以 JSON 数据传给页面，原生端不会执行发布内容。

- `UpdateController` 管理后台任务、取消和状态通知。页面可读取快照，不能指定下载地址、文件路径或包名。
- `GitHubRelease` 请求 `995916639a-coder/billiard-hex` 的 `releases/latest`，筛选正式版和已上传的 APK。仅下载地址允许重定向到指定的 GitHub HTTPS 主机。
- `ReleaseAsset` 比较版本号的三个数字，要求固定文件名、地址、大小和 GitHub 提供的 SHA-256。安装包最多 128 MiB。没有可验证的附件时保留 GitHub 发布页入口。
- APK 下载到私有缓存的 `updates/`，核对应用 ID、版本名、递增的版本代码和当前签名后，通过只读的 `FileProvider` URI 交给系统。首次需要允许安装来源，最终由 Android 询问用户是否更新。应用不会请求卸载或静默安装。
