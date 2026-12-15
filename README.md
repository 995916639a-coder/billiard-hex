<p align="center">
  <a href="https://github.com/995916639a-coder/billiard-hex/releases/latest">
    <img src="docs/media/poster.webp" width="100%" alt="海克斯台球 · HEX POOL — 开局、五球、十球，三次选择。点击前往最新版发布页" />
  </a>
</p>

<p align="center">
  <strong>海克斯台球</strong> · 线下台球对局助手 · Android 8.0 及以上 · Wi-Fi 双人对战 · 离线单机
</p>

<p align="center">
  <a href="https://github.com/995916639a-coder/billiard-hex/releases/latest"><strong>下载最新版 APK</strong></a> ·
  <a href="#设计初衷">设计初衷</a> ·
  <a href="#界面预览">界面预览</a> ·
  <a href="#使用说明">使用说明</a> ·
  <a href="#安装与更新">安装与更新</a> ·
  <a href="update.md">版本记录</a> ·
  <a href="#协议">署名协议</a>
</p>

## 设计初衷

本人并非台球的专业玩家，很少时间会和朋友瞎打打着玩，平衡性因人而异，但我已经在平衡性上尽力做了些设计了，欢迎在Issue里提改进建议。

做海克斯台球的灵感来自《英雄联盟》里的海克斯强化。我喜欢三选一时的那点运气与策略混杂的刺激，有时能让你力挽狂澜，有时能让你捧腹大笑，所以也想把这种取舍带到和朋友的每一局台球里。**卡池里的 52 张海克斯，从创意到具体效果，都是我和朋友自己想的。**

## 界面预览

<p align="center">
  <a href="docs/media/preview-home.webp"><img src="docs/media/preview-home.webp" width="32%" alt="大厅，查看开局、累计 5 球和累计 10 球三个抽卡阶段" /></a>
  <a href="docs/media/preview-city.webp"><img src="docs/media/preview-city.webp" width="32%" alt="城邦选择，确认本局各阶段的海克斯等级" /></a>
  <a href="docs/media/preview-draft.webp"><img src="docs/media/preview-draft.webp" width="32%" alt="选择海克斯，查看三张候选牌并选一张" /></a>
</p>

<p align="center"><sub>大厅　·　共享城邦　·　海克斯三选一　｜　手机界面示意图，点击可放大</sub></p>

### 双人房间

对手手里有什么牌？双方都选好才会亮牌。点对手的徽记，就能放大看这张海克斯怎么用。

<p align="center">
  <a href="docs/media/preview-duel.webp"><img src="docs/media/preview-duel.webp" width="32%" alt="对战房间，双方已亮出两张牌，累计 10 球的阶段仍上锁" /></a>
  <a href="docs/media/preview-orbit.webp"><img src="docs/media/preview-orbit.webp" width="32%" alt="轨道镭射，每隔三回合可以把摆球三角架放在球台上，持续双方各一杆" /></a>
  <a href="docs/media/preview-swap.webp"><img src="docs/media/preview-swap.webp" width="32%" alt="搅屎棍，场上有人打进黑八时双方交换花色" /></a>
</p>

<p align="center"><sub>对战总览　·　轨道镭射　·　搅屎棍　｜　手机界面示意图，点击可放大</sub></p>

## 使用说明

1. **进入同一个房间。** 两台手机连接同一 Wi-Fi，点大厅的「双人对战」。房主设置 6 位数字密码创建房间，对手输入房间号和密码加入。若找不到房间，可以手动填写房主页面显示的地址。
2. **共用一套城邦。** 房主抽取城邦，确认前可以重抽。确认后，两人共用三个阶段的等级，各自拿到自己的候选牌。
3. **核对球数，一起解锁。** 第一杆前选第一张，双方累计进 **5 球** 时选第二张，累计进 **10 球** 时选最后一张。比如你进 3 球、对手进 2 球，就该选第二张了。
4. **各自三选一。** 点亮起的锁链查看条件。两人在各自手机上同时长按 1 秒解锁，提前松开就会取消。选好后等待对手，双方亮牌后按牌面说明打球。点「回合计数」记录效果持续时间。

返回大厅可点「回到房间」。断线后请房主保留房间，对手可凭原房号和密码重新加入。三轮选完后，双方都点「再来一局」即可重抽城邦。

只有一台手机时，点「单机对局」按相同时机抽牌。点「移除」可重选对应阶段，点「清空本局」重置城邦、卡牌和计数。

## 安装与更新

- **首次安装**　打开[最新版发布页](https://github.com/995916639a-coder/billiard-hex/releases/latest)，在 **Assets** 中下载以 `.apk` 结尾的文件，在 Android 手机上打开并按提示安装。
- **应用内更新**　从 1.1.0 起，在大厅右上角点「更新」→「检查更新」→「下载并安装」。首次更新时，系统可能会提示允许海克斯台球安装应用。更早的版本需要先手动安装一次新版。
- **更新前请留意**　当前进度只保存在运行中的应用里，重启后会丢失。请打完本局再更新。检查和下载更新需要联网，覆盖安装需要新旧安装包签名一致。

[全部发布版本](https://github.com/995916639a-coder/billiard-hex/releases) · [更新记录](update.md) · [本地构建与手机尺寸预览](docs/ci-cd.md)

## 协议

我不将海克斯台球用于商业用途。其他人可按[海克斯台球署名许可协议](LICENSE)使用、修改和分发本项目，**允许商用，无需另行申请**。

向他人提供包含本项目全部或实质部分的产品或服务时，**必须在产品中清晰署名**，可放在「关于」「致谢」等用户容易找到的页面。

> 海克斯台球原作者：995916639a-coder

无界面产品可在随附文档或产品说明中署名。分发时须保留版权声明和协议全文。第三方内容遵循各自的许可条款。
