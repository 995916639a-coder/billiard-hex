export function RulesView({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen">
      <header className="screen-header">
        <button className="action" type="button" onClick={onBack}>返回大厅</button>
        <h1>玩法说明</h1>
      </header>
      <section className="panel">
        <h2>先入房，共用一套城邦</h2>
        <p>在大厅点「双人对战」，双方选择相同的连接方式。房主设置 6 位数字密码。连同一 Wi-Fi 时选「局域网」，对手输入房号和密码。</p>
        <p>使用不同网络时选「公网中继」。房主将完整邀请码和密码分别发给对手。对手粘贴邀请码，输入密码加入。6 位房号只用于核对。</p>
        <p>房主抽取城邦，确认前可以重抽，确认后两人共用三个阶段的等级。</p>
      </section>
      <section className="panel">
        <h2>开局、累计 5 球、累计 10 球</h2>
        <p>开球前先选第一张。之后把双方的进球合起来算。比如你进 3 球，对手进 2 球，就选第二张。全场累计到 10 球时选最后一张。</p>
        <p>点亮起的锁链查看条件。两人核对球数，同时按住各自手机上的按钮至少 1 秒。公网同步需要时间，请按到锁链打开。任何一方提前松开都会取消本次解锁。</p>
      </section>
      <section className="panel">
        <h2>各自三选一，同时亮牌</h2>
        <p>双方都选好后才会互相亮牌。点任意已选牌可放大查看效果，用「回合计数」记录持续时间。双方同意「再来一局」后重新抽城邦。</p>
      </section>
      <section className="panel">
        <h2>继续对局</h2>
        <p>返回大厅不会离开房间。断线时请房主保留房间，对手用原房号或公网邀请码，配合密码重新加入。请勿关闭房主的应用。</p>
        <p>「单机对局」也按开局、累计 5 球、累计 10 球抽卡。选错可移除重选，「清空本局」重置城邦、选牌和计数。</p>
      </section>
    </main>
  );
}
