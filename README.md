# 海克斯台球

海克斯台球是一款 Android 对局助手。可以为线下台球对局随机抽取增强效果、查看已选卡片和记录回合。

## 安装和使用

支持 Android 8.0（API 26）及以上。正式版发布后，从 GitHub Releases 下载 APK 安装。[GitHub Releases](https://github.com/995916639a-coder/billiard-hex/releases)

- 轻触启动页进入大厅，点右上角「玩法」查看规则。
- 点「城邦选择」随机抽取本局三个阶段的等级顺序。
- 点「直接开始」，选定等级并从候选卡片中选一张。每局最多选三张。
- 在对局页移除已选卡片、调整回合计数或清空本局。
- 选卡或计数后，返回大厅可点「继续对局」。进度仅保存在当前运行的应用中。

## 浏览器验收预览

在项目目录运行以下命令，在终端给出的本地地址后加上 `phone-preview.html` 即可按手机尺寸预览。

```sh
npm ci
npm run dev
```

[本地构建与 APK 验收](docs/ci-cd.md) · [版本记录](update.md)
