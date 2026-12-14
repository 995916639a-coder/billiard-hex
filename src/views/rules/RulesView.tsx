export function RulesView({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen">
      <header className="screen-header">
        <button className="action" type="button" onClick={onBack}>返回大厅</button>
        <h1>玩法说明</h1>
      </header>
      <section className="panel">
        <h2>每进 5 球，双方各抽一次</h2>
        <p>从开球开始，双方的进球数合并计算。全场累计进球达到 5 球、10 球和 15 球时，双方各自抽取一次海克斯。</p>
      </section>
      <section className="panel">
        <h2>每次抽卡，三选一</h2>
        <p>点「直接开始」或「继续对局」，选择本阶段的等级。双方各从自己抽到的三张牌中选一张，按牌面说明使用效果。</p>
        <p>想随机决定等级，可以在开球前点「城邦选择」，记下三个阶段的等级顺序。</p>
      </section>
      <section className="panel">
        <h2>记回合，继续对局</h2>
        <p>用三个计数器分别记录效果持续的回合。返回大厅后点「继续对局」即可接着玩。换局时点「清空本局」，选卡和计数会一起重置。</p>
      </section>
    </main>
  );
}
