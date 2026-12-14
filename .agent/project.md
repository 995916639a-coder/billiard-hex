# 海克斯台球项目约定

## 项目和目录

海克斯台球是一款 Android 台球对局助手。安装包内置界面与规则，支持离线使用。Vite 运行同一套界面，供浏览器预览验收。

| 位置 | 职责 |
| --- | --- |
| `android/` | Android Studio 和 Gradle 工程，负责安装包、应用入口、系统返回和安全区。 |
| `index.html`、`src/main.tsx` | Android 应用内界面和浏览器预览共用的 React 入口。 |
| `phone-preview.html` | 浏览器验收用的手机尺寸预览，提供重播启动页的入口。 |
| `src/app/` | 应用导航、跨页面的对局状态和全局样式。 |
| `src/views/` | 按启动页、大厅、玩法说明、城邦选择和对局划分页面，处理展示和交互。 |
| `src/function/` | 按能力组织纯 TypeScript 规则，包含卡池、抽卡和回合计数。 |
| `tests/` | 对局规则的回归测试。 |
| `.github/workflows/` | GitHub 的检查、APK 构建及发布。 |
| `docs/` | 架构、开发、验收和发布说明，产品标志保存在 `media/`。 |

`App` 组装页面，页面调用规则。独立规则模块通过 `index.ts` 导出页面使用的入口。页面和规则模块各有一份目录同名的 Markdown，记录用途、调用方、输入和输出。修改功能时同步更新相应说明。

## 开发和验收

- 每项功能从 `main` 建立独立分支。依赖尚未合并的功能时，从对应功能分支开始。
- 在功能分支运行 `npm ci`、`npm run typecheck`、`npm test` 和 `npm run android:debug`。使用 `npm run dev` 提供同一份界面的手机尺寸预览和验收步骤。项目所有者确认后合入 `main`。
- GitHub Actions 检查 Pull Request，`main` 构建上传可安装的调试 APK。发布签名配置完成后，版本标签触发正式 APK 发布。

## 版本和文档

- `package.json` 保存用户看到的版本号，Android `versionName` 由 Gradle 读取。升级时同步更新 `package-lock.json`、`android/app/build.gradle.kts` 中的 `versionCode` 和 `update.md`。正式包沿用同一应用 ID 和签名，`versionCode` 每次发布递增。
- 小修复增加补丁号，新增主要功能增加次版本号并归零补丁号。Android 重构从 `1.0.0` 开始，`0.1.0` 记录旧网页阶段。
- `update.md` 按版本倒序记录用户能感知的变化。保留形如 `### 1.0.0 · 标题` 的小节标题，发布流程会提取相应小节。`README.md` 面向应用使用者，开发细节写入 `docs/`。

[架构](../docs/architecture.md) · [开发和 CI/CD](../docs/ci-cd.md)
