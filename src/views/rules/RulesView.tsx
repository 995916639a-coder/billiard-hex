export function RulesView({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen">
      <header className="screen-header">
        <button className="action" type="button" onClick={onBack}>返回大厅</button>
        <h1>玩法说明</h1>
      </header>
      <section className="panel">
        <h2>开球前，先选城邦</h2>
        <p>点「开始对局」，再点「抽取城邦」。确认前可以重新抽取。确认城邦后，本局三个阶段的海克斯等级就固定了。</p>
      </section>
      <section className="panel">
        <h2>每进 5 球，双方各抽一次</h2>
        <p>从开球开始，双方的进球数合并计算。全场累计进球达到 5 球、10 球和 15 球时，双方各自抽取一次海克斯。</p>
      </section>
      <section className="panel">
        <h2>每次抽卡，三选一</h2>
        <p>到达对应阶段后，点抽卡按钮，系统会按城邦确定的等级发牌。双方各从自己抽到的三张牌中选一张，按牌面说明使用效果。</p>
      </section>
      <section className="panel">
        <h2>记回合，继续对局</h2>
        <p>用三个计数器分别记录效果持续的回合。返回大厅后点「继续对局」即可接着玩。点「清空本局」会重置城邦、选卡和计数，新一局需重新选择城邦。</p>
      </section>
    </main>
  );
}
