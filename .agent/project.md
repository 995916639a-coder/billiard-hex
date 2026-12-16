# 海克斯台球项目约定

## 项目和目录

海克斯台球是一款 Android 台球对局助手。安装包内置界面与规则，支持离线使用。Vite 运行同一套界面，供浏览器预览验收。

| 位置 | 职责 |
| --- | --- |
| `android/` | Android Studio 和 Gradle 工程，负责安装包、应用入口、系统返回、安全区和 Wi-Fi 房间连接。 |
| `index.html`、`src/main.tsx` | Android 应用内界面和浏览器预览共用的 React 入口。 |
| `phone-preview.html` | 单机和双人验收预览，提供双机模拟连接、双方长按和重播入口。 |
| `src/app/` | 应用导航、跨页面的对局状态和全局样式。 |
| `src/views/` | 按启动页、大厅、版本更新说明、玩法说明、城邦选择、双人房间和单机对局划分页面，处理展示和交互。 |
| `src/function/` | 卡池、抽卡、阶段解锁和回合计数使用纯 TypeScript。房间同步通过 `Transport` 分离局域网、预览和公网中继。 |
| `public/` | 随安装包分发的静态文件和第三方许可。 |
| `tests/` | 对局规则和模拟中继的回归测试。 |
| `.github/workflows/` | GitHub 的检查、APK 构建及发布。 |
| `docs/` | 架构、开发、验收和发布说明，产品标志保存在 `media/`。 |

`App` 组装页面，页面调用规则。独立规则模块通过 `index.ts` 导出页面使用的入口。页面和规则模块各有一份目录同名的 Markdown，记录用途、调用方、输入和输出。修改功能时同步更新相应说明。

## 开发和验收

- 每项功能从 `main` 建立独立分支。依赖尚未合并的功能时，从对应功能分支开始。
- 在功能分支运行 `npm ci`、`npm run typecheck`、`npm test` 和 `npm run android:debug`。使用 `npm run dev` 提供同一份界面的手机尺寸预览和验收步骤。项目所有者确认后合入 `main`。
- 面向 `main` 的 Pull Request 只做类型检查、规则测试和调试构建。推送到 `main` 后，GitHub Actions 重复这些检查，并将调试 APK 上传到 Actions 的 Artifacts，供验收使用。

## 版本和文档

- `package.json` 保存用户看到的版本号，Android `versionName` 由 Gradle 读取。升级时同步更新 `package-lock.json`、`android/app/build.gradle.kts` 中的 `versionCode` 和 `update.md`。正式包沿用同一应用 ID 和签名，`versionCode` 每次发布递增。
- 小修复增加补丁号，新增主要功能增加次版本号并归零补丁号。Android 重构从 `1.0.0` 开始，`0.1.0` 记录旧网页阶段。
- 应用内「更新」和 GitHub Release 共用 `update.md`。按版本倒序记录用户能感知的变化，保留形如 `### 1.0.0 · 标题` 的小节标题，每条说明用 `- ` 开头并独占一行。`README.md` 面向应用使用者，开发细节写入 `docs/`。

## 自动发布

1. `main` 构建通过后，工作流读取 `package.json` 的版本号。例如，版本 `1.0.0` 对应标签 `v1.0.0` 和安装包 `billiard-hex_1.0.0.apk`。
2. 同版本的 GitHub Release 已发布时跳过发布，保留原安装包和说明。若存在同名草稿，或未发布的标签指向其他提交，停止发布并提示核查。
3. 新版本从 `update.md` 提取对应小节作为发布说明。工作流构建正式 APK，使用 GitHub Actions Secrets 中的发布密钥签名并验签。说明为空、签名配置缺失或验签失败时停止发布。
4. 工作流为本次通过检查的提交创建或复用版本标签，创建 GitHub Release 并附上签名 APK。无需手动推送标签。

[架构](../docs/architecture.md) · [开发和 CI/CD](../docs/ci-cd.md)
