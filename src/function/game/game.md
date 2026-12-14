# 台球对局规则

`cards.ts` 保存从 0.1.0 迁移的卡片 ID、等级、名称和效果。`game.ts` 实现抽取、阶段限制和计数，`index.ts` 是页面与测试共用的入口。

| 入口 | 调用方 | 输入和结果 |
| --- | --- | --- |
| `createGame()` | 应用 | 创建空选卡列表和三个归零的计数器。 |
| `drawTierOrder(random?)` | 城邦选择 | 独立抽取三个等级，棱彩、黄金、白银的概率分别为 40%、35%、25%。 |
| `getAvailableCards(tier, selected)` | 抽卡、确认选择 | 根据已选张数确定阶段，按等级和阶段限制筛选，排除已选卡片。满三张时返回空列表。 |
| `drawCards(tier, game, random?)` | 对局页 | 从候选池随机返回最多三张不同的卡。可注入随机数函数复现测试结果。 |
| `selectCard(game, card)`、`removeCard(game, id)` | 对局页 | 确认一张符合当前阶段条件的卡，或按 ID 移除已选卡。返回更新后的对局。 |
| `updateRound(game, index, action)` | 对局页 | 对指定计数器加一、减一或归零，计数最小为零。 |
