# 台球对局规则

`cards.ts` 保存卡片 ID、等级、名称和效果。`game.ts` 实现城邦、抽卡、阶段限制和计数，`index.ts` 是页面与测试共用的入口。

| 入口 | 调用方 | 输入和结果 |
| --- | --- | --- |
| `createGame()` | 应用 | 城邦未确认，三个选卡位置为空，三个计数器归零。 |
| `drawTierOrder(random?)` | 城邦选择 | 独立抽取三个等级，棱彩、黄金、白银的概率分别为 40%、35%、25%。 |
| `confirmCity(game, order)` | 应用 | 首次确认时保存等级顺序，同一局后续确认无效。 |
| `nextStage(game)` | 对局页、卡池 | 返回最早空缺的阶段下标、等级和进球数。未确认城邦或三张已满时返回 `null`。 |
| `getAvailableCards(game)` | 抽卡、确认选择 | 仅允许当前阶段的等级，应用阶段限制并排除已选卡片。无可抽阶段时返回空列表。 |
| `drawCards(game, random?)` | 对局页 | 从当前候选池随机返回最多三张不同的卡。可注入随机数函数复现测试结果。 |
| `selectCard(game, card)`、`removeCard(game, id)` | 应用 | 在当前阶段确认一张符合条件的卡，或仅清空指定 ID 对应的阶段，其他阶段保持不变。 |
| `updateRound(game, index, action)` | 应用 | 对指定计数器加一、减一或归零，计数最小为零。 |
