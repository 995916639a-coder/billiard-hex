# 架构

Android 应用和 Vite 预览共用 `index.html` 与 `src/main.tsx`。Gradle 调用 Vite 生成静态产物，在打包时将其放入 APK 的 `assets/web/`。`MainActivity` 管理 WebView、安全区和系统返回。`PackagedWebClient` 从 APK 读取页面和资源。

| 模块 | 入口 | 职责 |
| --- | --- | --- |
| 应用 | `src/app/App.tsx` | 控制启动页和大厅导航，持有本局城邦、选卡与计数状态，将更新回调交给页面。 |
| 启动页 | `src/views/splash/SplashView.tsx` | 显示产品标志，点按或计时结束时进入大厅。 |
| 大厅 | `src/views/home/HomeView.tsx` | 展示房间进度，提供双人对战、单机对局、更新和玩法说明。 |
| 更新 | `src/views/updates/UpdatesView.tsx` | 离线展示版本记录，`UpdateControls` 触发 Android 的更新检查、下载和覆盖安装。 |
| 玩法 | `src/views/rules/RulesView.tsx` | 说明开局、抽卡和计数流程。 |
| 城邦 | `src/views/city/CityView.tsx` | 预览三个阶段的等级顺序，确认后进入对局。 |
| 抽卡展示 | `src/views/draw/DrawHeader.tsx` | 城邦与对局抽卡共用的标题栏、等级样式、牌面资源和本地合成音效。 |
| 双人房间 | `src/views/room/RoomView.tsx` | 创建、加入和恢复房间，共享城邦、双人长按、选牌和放大查看。 |
| 单机对局 | `src/views/game/GameView.tsx` | 按城邦等级抽卡、选卡，管理已选卡片和回合计数。 |
| 规则 | `src/function/game/index.ts` | 提供卡池筛选、抽卡、选卡和计数操作。规则以纯 TypeScript 运行。 |

`#game` 和旧地址 `#city` 共用对局入口。`App` 根据 `game.order` 决定显示城邦选择或对局页。`confirmCity()` 锁定本局等级，`dealStage()` 按最早空缺阶段发牌并将整手候选保存在 `Game.hands` 中。后续发牌排除此前出现的所有卡牌 ID，移除重选时沿用原候选。返回大厅保留内存中的对局，清空本局后重新选择城邦。

Android 当前使用 `org.billiardhex.app`，最低 API 26，目标和编译 API 35。Android `versionName` 与大厅版本号都取自根目录 `package.json`。

## 双人房间

`#room` 由 `useRoom` 持有独立于单机对局的 `Session`。房主维护本局状态，按座位分别保存三轮候选，仅发送按座位过滤的快照。重入保留历史，双方同意再来一局时清空。两端只在开局、双方累计 5 球、累计 10 球分别选牌，球数由玩家在球桌旁核对。回到大厅不退出房间。

- Android 的 `RoomBridge` 连接内置 WebView 和 `LanRoom`。局域网模式仅使用 Wi-Fi 私网 IPv4，房主在手机上监听一位对手。六位房号前三位决定端口，后三位对应房主 IPv4 最后一段。默认按相同前三段推算地址，其他网段可手动指定房主地址。需要 Wi-Fi 允许设备互访。
- `RoomChannel` 用双方随机数、房号和六位数字密码派生本次连接的密钥，双向传输使用 AES-GCM。每条消息最多 2048 字节，空消息保持连接。密码不写入磁盘。仅在可信局域网使用，短密码不能提供强身份保证。
- 公网模式用 WebView 的 WebSocket 连接固定的免费 Nostr 中继。房主手机维护房间，节点转发加密的临时事件。协议与限制见[公网中继](../src/function/relay/relay.md)。
- 房主仍在房间时，持有原房号或公网邀请码和相应密码的玩家可重新占用断开的客席。断线取消长按，重新加入会同步已有城邦、牌面和未完成的候选。房主解散或结束进程后房间消失。
- 浏览器双机预览在同一个验收页内模拟局域网。公网模式与 Android 共用真实中继，需要支持 Web Crypto 的安全上下文。

## Android 应用内更新

`MainActivity` 为本地 WebView 注册 `BilliardUpdates`。只有前台应用的 `#updates` 页面可请求固定的更新操作。WebView 继续从应用内读取资源，更新检查和下载由原生端完成。发布说明以 JSON 数据传给页面，原生端不会执行发布内容。

- `UpdateReminder` 管理版本提醒。Android 启动时检查 GitHub 正式版，前台每小时复查，检查失败后约 5 分钟再试。进入后台暂停定时检查，回到前台补查到期任务。用户在更新页操作或有待安装的包时暂缓自动检查。
- 原生端仅缓存上次发现的新版本号，启动时与已安装版本比较，通过 `hasUpdate` 向大厅提供红点状态。成功检查后刷新记录，断网或取消时保留。自动检查不会触发下载和安装。
- `UpdateController` 管理后台任务、取消和状态通知。页面可读取快照，不能指定下载地址、文件路径或包名。
- `GitHubRelease` 请求 `995916639a-coder/billiard-hex` 的 `releases/latest`，筛选正式版和已上传的 APK。仅下载地址允许重定向到指定的 GitHub HTTPS 主机。
- `ReleaseAsset` 比较版本号的三个数字，要求固定文件名、地址、大小和 GitHub 提供的 SHA-256。安装包最多 128 MiB。没有可验证的附件时保留 GitHub 发布页入口。
- APK 下载到私有缓存的 `updates/`，核对应用 ID、版本名、递增的版本代码和当前签名后，通过只读的 `FileProvider` URI 交给系统。首次需要允许安装来源，最终由 Android 询问用户是否更新。应用不会请求卸载或静默安装。
