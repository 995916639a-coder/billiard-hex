import mark from "../../../docs/media/billiard-hex-mark-card-table.png";
import { MAX_PICKS, type Game } from "../../function/game";
import illustration from "./lobby.webp";
import title from "./title.png";
import "./home.css";

type HomeViewProps = {
  version: string;
  game: Game;
  onCity: () => void;
  onPlay: () => void;
  onRules: () => void;
  onUpdates: () => void;
};

function Arrow() {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

export function HomeView({ version, game, onCity, onPlay, onRules, onUpdates }: HomeViewProps) {
  const continuing = game.selected.length > 0 || game.rounds.some((value) => value > 0);
  return (
    <main className="home">
      <header className="home-header">
        <div className="home-brand">
          <img src={mark} width="40" height="40" alt="" />
          HEX POOL
        </div>
        <nav className="home-info" aria-label="应用说明">
          <button type="button" onClick={onUpdates} aria-label="版本更新说明">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d="M3 4v5h5M3 9a9.25 9.25 0 1 1 .6 7M12 7v5l3 2" />
            </svg>
            更新
          </button>
          <button type="button" onClick={onRules} aria-label="玩法说明">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
            </svg>
            玩法
          </button>
        </nav>
      </header>
      <div className="home-content">
        <h1><img src={title} width="1121" height="250" alt="海克斯台球" /></h1>
        <img className="home-illustration" src={illustration} alt="" width="390" height="358" />
      </div>
      <nav className="home-actions" aria-label="大厅">
        <button className="mode mode-play" type="button" onClick={onPlay}>
          <svg width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="currentColor"
            strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 32 4 14a3 3 0 0 1 2-4l5-2" />
            <g transform="rotate(12 24 20)">
              <rect x="13" y="5" width="21" height="30" rx="3" />
              <path d="M23.5 12Q25 18 30 20 25 22 23.5 28 22 22 17 20 22 18 23.5 12" fill="currentColor" stroke="none" />
            </g>
          </svg>
          <span>
            <strong>{continuing ? "继续对局" : "直接开始"}</strong>
            <small>{continuing ? `已选 ${game.selected.length}/${MAX_PICKS} 张海克斯` : "自选等级，三选一"}</small>
          </span>
          <Arrow />
        </button>
        <button className="mode mode-city" type="button" onClick={onCity}>
          <svg width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="currentColor"
            strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
            <path d="M4 34h32M6 34V21l-2-3v-6h4v3h4v-3h4v6l-2 3v13m12 0V21l-2-3v-6h4v3h4v-3h4v6l-2 3v13M14 21h12M18 34v-5a2 2 0 0 1 4 0v5M20 14V4l6 2.5-6 2.5" />
          </svg>
          <span>
            <strong>城邦选择</strong>
            <small>随机决定三阶段等级</small>
          </span>
          <Arrow />
        </button>
      </nav>
      <footer className="home-version">v{version}</footer>
    </main>
  );
}
