export function RulesView({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen">
      <header className="screen-header">
        <button className="action" type="button" onClick={onBack}>返回大厅</button>
        <h1>玩法说明</h1>
      </header>
      <section className="panel">
        <h2>开局前，约定三个阶段</h2>
        <p>和对手约好每个阶段的抽卡时机。想随机决定等级，可以先点「城邦选择」，记下三个阶段的顺序。</p>
      </section>
      <section className="panel">
        <h2>每个阶段选一张牌</h2>
        <p>从大厅点「直接开始」，选择白银、黄金或棱彩阶，再从三张牌里选一张。按牌面说明在球桌上使用效果。</p>
      </section>
      <section className="panel">
        <h2>记回合，继续对局</h2>
        <p>用三个计数器分别记录效果持续的回合。返回大厅后点「继续对局」即可接着玩。换局时点「清空本局」，选卡和计数会一起重置。</p>
      </section>
    </main>
  );
}
