export const TIERS = ["silver", "gold", "prismatic"] as const;
export type Tier = typeof TIERS[number];

export type HexCard = Readonly<{
  id: number;
  name: string;
  description: string;
  tier: Tier;
}>;

export const cards: readonly HexCard[] = [
  // 白银阶
  { id: 1, name: "重来一次", description: "本局可以重新击打一次失误的球", tier: "silver" },
  { id: 2, name: "快速思考", description: "选下后对方必须5s内打出，否则算犯规", tier: "silver" },
  { id: 3, name: "自由落位", description: "可以将白球移动到5cm距离内的点一次", tier: "silver" },
  { id: 5, name: "安全网", description: "本局第一次犯规不算", tier: "silver" },
  { id: 6, name: "黑八算你", description: "黑8算作你的球，打进后可继续击球", tier: "silver" },
  { id: 7, name: "利滚利", description: "3个回合后进行判定，若你的场上球比对方少，则你获得1次自由球", tier: "silver" },
  { id: 8, name: "摆烂", description: "3个回合后进行判定，若你的场上球比对方多，则你获得1次自由球", tier: "silver" },
  { id: 9, name: "双倍击球", description: "可以对同一个球连续两次击杆,限1次", tier: "silver" },
  { id: 10, name: "贴库高手", description: "若某次白球最终贴库停住，下一杆获得1次自由球", tier: "silver" },
  { id: 11, name: "小心地雷", description: "指定对手一颗球为地雷，对手白球触碰该球即算犯规（持续2回合）", tier: "silver" },
  { id: 12, name: "铁壁防守", description: "本局击打的白球进袋和黑球提前进袋不算犯规", tier: "silver" },
  { id: 14, name: "边角料", description: "若进的是贴库球，下一杆可获得1次额外击球机会", tier: "silver" },
  { id: 15, name: "弹幕射击", description: "（立刻使用）你的下一杆白球触碰到3颗或以上的球，获得自由球", tier: "silver" },
  { id: 16, name: "禁止专精", description: "本局禁止对方使用专精装和擦杆", tier: "silver" },
  { id: 17, name: "过河拆桥", description: "你的击球回合可以暂时移除对方的一个球，减少干扰，限一次", tier: "silver" },
  { id: 18, name: "事不过三", description: "立刻使用，下一次你击球时，可总共进行3次出杆（无论是否进球都是3次），但必须至少打进一颗球，否则对方获得1次自由球", tier: "silver" },
  { id: 19, name: "桃园结义", description: "每2个回合，若无人进球，则你和对手选择各自1颗球从场上移除", tier: "silver" },
  { id: 20, name: "五谷丰登", description: "你可以重新再刷新1次银色海克斯，本局你和对手海克斯选择提前，立刻改为每共进3球选择一个海克斯，", tier: "silver" },
  // 黄金阶
  { id: 21, name: "搅屎棍", description: "场上若有人打进黑八，则双方交换花色", tier: "gold" },
  { id: 22, name: "窃取", description: "（立刻使用）对手下一颗进的球可算作你的，选择场上的任意一球与其交换位置", tier: "gold" },
  { id: 23, name: "自由落位+", description: "获得1次自由球", tier: "gold" },
  { id: 24, name: "封印角袋", description: "指定一个袋口，对手5回合不能使用，若对手不小心打进，你获得1次自由球", tier: "gold" },
  { id: 25, name: "安全网+", description: "本局的下两次犯规不算", tier: "gold" },
  { id: 26, name: "镜像空间", description: "使用后，对手下2杆必须单手击球", tier: "gold" },
  { id: 27, name: "利滚利+", description: "进行判定：若此刻你的场上球比对方少，则获得1次自由球。3回合后可再判定一次", tier: "gold" },
  { id: 28, name: "摆烂+", description: "进行判定：若此刻你的场上球比对方多，则获得1次自由球。3回合后可再判定一次", tier: "gold" },
  { id: 29, name: "铁索连环", description: "选择对手一颗球绑定，本杆若你进球则该球你放在任意位置", tier: "gold" },
  { id: 30, name: "顺手牵羊", description: "对手的下一次进球算作你的，选择你场上的一颗球替换", tier: "gold" },
  { id: 31, name: "传送门", description: "（随时可用，对手回合也可）将白球与你的任意球交换位置", tier: "gold" },
  { id: 32, name: "接二连三", description: "（全局可用）只要宣布本次回合内你连进2球并成功，此回合你额外获得1次击球", tier: "gold" },
  { id: 33, name: "原始人", description: "对手的下2次击球，必须在白球附近用手滚出（不可高抛或弹跳）", tier: "gold" },
  { id: 34, name: "优柔寡断", description: "（立刻使用）接下来3个回合，你放弃击球，3回合后，获得2次自由球", tier: "gold" },
  { id: 35, name: "火麟飞", description: "对手的下一次击球必须瞄准后闭眼打出", tier: "gold" },
  { id: 36, name: "一板一眼", description: "（开局可选）你场上的球减半，但对手每回合结束后，还可以再击一次球", tier: "gold" },

  // 棱彩阶
  { id: 37, name: "你不准win", description: "（立刻使用）将场上对方的一颗球移除，3回合后，该球将被重新放置到黑8的初始位置，你获得1次自由球，在此移除期间对手不可获得胜利(若对方只剩8号，可以移除黑8）", tier: "prismatic" },
  { id: 38, name: "预见未来", description: "每2个回合，对手必须提前告知下回合碰到哪颗球，若没碰到，则你获得1次自由球", tier: "prismatic" },
  { id: 39, name: "片叶不沾身", description: "（全局可用）使用前说明自己本杆挑战“片叶不沾身”，若此球碰到四边库且没有碰到任何球，则获得2次自由球，（此球空杆不算犯规，但若过程中碰撞到对方球，则对方获得1次自由球）", tier: "prismatic" },
  { id: 40, name: "翻袋宣言", description: "本局只要宣布本杆打翻袋成功进球，成功获得2次自由球", tier: "prismatic" },
  { id: 41, name: "双倍封印", description: "指定任意两个不同排但可同列（比如两个中袋为同一排）的袋口，对手本局不能使用", tier: "prismatic" },
  { id: 42, name: "我有黑哨", description: "本局的下5次犯规不算", tier: "prismatic" },
  { id: 43, name: "轨道镭射", description: "每隔3回合，可以选择将摆球三角架放置在球台任意位置，放置持续双方各一杆", tier: "prismatic" },
  { id: 44, name: "利滚利++", description: "进行判定：若此刻你的场上球比对方少，则获得1次自由球，然后每4回合判定一次", tier: "prismatic" },
  { id: 45, name: "摆烂王++", description: "进行判定：若此刻你的场上球比对方多，则获得1次自由球，然后每3回合判定一次", tier: "prismatic" },
  { id: 46, name: "两级反转", description: "（立刻使用）与对方交换击球花色（不包括黑8）", tier: "prismatic" },
  { id: 47, name: "翻盘点", description: "（立刻使用）若此刻对手场上球领先你3颗或以上，你立即获得3次自由球", tier: "prismatic" },
  { id: 48, name: "集合，一波！", description: "当你只剩下最后一颗球时，该球进袋直接获胜，无需打黑8", tier: "prismatic" },
  { id: 49, name: "精准奇才", description: "（全局可用）当你打进了距离超过半场的球，则可获得1次自由球", tier: "prismatic" },
  { id: 50, name: "连拨击锤", description: "（全局可用）立刻获得1颗自由球，你击打的白球碰到3颗或以上球时，获得1次自由球", tier: "prismatic" },
  { id: 51, name: "混沌召唤", description: "（立刻使用）将对手的所有场上的球重新聚拢摆放在球台中央", tier: "prismatic" },
  { id: 52, name: "恶魔契约", description: "（仅开局可选）分球后移除你的所有球，只留黑8，但每打不进一次，对方便可移除一颗球并获一球自由", tier: "prismatic" },
  { id: 53, name: "重质不重量", description: "（立刻使用）选择你场上的一颗球变为对手的", tier: "prismatic" },
  { id: 54, name: "遥遥领先", description: "（你的回合可用）放弃击球回合，改为主动移除自己一颗球，对手也移除自己一颗球，可用3次，不可移除你的最后一颗球", tier: "prismatic" }
];
