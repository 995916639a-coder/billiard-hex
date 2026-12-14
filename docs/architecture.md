# 架构

Android 应用和 Vite 预览共用 `index.html` 与 `src/main.tsx`。Gradle 调用 Vite 生成静态产物，在打包时将其放入 APK 的 `assets/web/`。`MainActivity` 管理 WebView、安全区和系统返回。`PackagedWebClient` 从 APK 读取页面和资源。

| 模块 | 入口 | 职责 |
| --- | --- | --- |
| 应用 | `src/app/App.tsx` | 控制启动页和大厅导航，持有本局选卡与计数状态，将更新回调交给页面。 |
| 启动页 | `src/views/splash/SplashView.tsx` | 显示产品标志，点按或计时结束时进入大厅。 |
| 大厅 | `src/views/home/HomeView.tsx` | 根据对局进度展示开局或继续入口，提供城邦选择、版本更新和玩法说明。 |
| 更新 | `src/views/updates/UpdatesView.tsx` | 离线展示 `update.md` 中的版本记录并标记当前版本。 |
| 玩法 | `src/views/rules/RulesView.tsx` | 说明开局、抽卡和计数流程。 |
| 城邦 | `src/views/city/CityView.tsx` | 调用规则模块抽取并显示三个等级。 |
| 对局 | `src/views/game/GameView.tsx` | 选等级、抽卡、确认和清空选择，展示回合计数。 |
| 规则 | `src/function/game/index.ts` | 提供卡池筛选、抽卡、选卡和计数操作。规则以纯 TypeScript 运行。 |

例如选择白银阶时，`GameView` 将等级和当前对局交给 `drawCards()`，渲染返回的候选卡片。确认一张后，`App` 调用 `selectCard()` 更新对局，再将新状态传回界面。对局状态保存在当前运行的应用内存中。

Android 当前使用 `org.billiardhex.app`，最低 API 26，目标和编译 API 35。Android `versionName` 与大厅版本号都取自根目录 `package.json`。
