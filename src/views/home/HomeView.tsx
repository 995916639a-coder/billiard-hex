import mark from "../../../docs/media/billiard-hex-mark-card-table.png";
import { MAX_PICKS, STAGE_GOALS, nextStage, type Game } from "../../function/game";
import { tierLabels } from "../tierLabels";
import wordmark from "./wordmark.png";
import "./home.css";

type HomeViewProps = {
  version: string;
  game: Game;
  onPlay: () => void;
  onRules: () => void;
  onUpdates: () => void;
};

export function HomeView({ version, game, onPlay, onRules, onUpdates }: HomeViewProps) {
  const picked = game.selected.filter(Boolean).length;
  const next = nextStage(game);
  let hint = "开球前先选城邦，确定三个阶段的等级";
  if (game.order) {
    hint = next
      ? `累计 ${next.goal} 球时抽取${tierLabels[next.tier]}海克斯`
      : "已完成三次选卡，可继续记录回合";
  }

  return (
    <main className="home">
      <header className="home-header">
        <div className="home-brand">
          <img src={mark} width="34" height="34" alt="" />
          HEX POOL
        </div>
        <nav className="home-info" aria-label="应用说明">
          <button type="button" onClick={onUpdates} aria-label="版本更新说明">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d="M3 4v5h5M3 9a9.25 9.25 0 1 1 .6 7M12 7v5l3 2" />
            </svg>
            更新
          </button>
          <button type="button" onClick={onRules} aria-label="玩法说明">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
            </svg>
            玩法
          </button>
        </nav>
      </header>
      <div className="home-overview">
        <div className="home-heading">
          <h1><img src={wordmark} width="871" height="149" alt="海克斯台球" /></h1>
          <p>{game.order ? `已选 ${picked}/${MAX_PICKS} 张海克斯` : "双方累计每进 5 球，各抽取一次海克斯"}</p>
        </div>
        <ol className="home-stages" aria-label="抽卡阶段">
          {STAGE_GOALS.map((goal, index) => {
            const tier = game.order?.[index];
            const card = game.selected[index];
            return (
              <li key={goal} aria-current={index === next?.index ? "step" : undefined}>
                <div className="home-art" aria-hidden="true" />
                <div className="home-goal"><span>{goal}</span> 球</div>
                <div className="home-stage-label">{tier ? tierLabels[tier] : `第${"一二三"[index]}阶段`}</div>
                {card && <div className="home-card-name">{card.name}</div>}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="home-actions">
        <p>{hint}</p>
        <button className="home-play" type="button" onClick={onPlay}>
          {game.order ? "继续对局" : "开始对局"}
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12h17m-6-6 6 6-6 6" />
          </svg>
        </button>
      </div>
      <footer className="home-version">v{version}</footer>
    </main>
  );
}
