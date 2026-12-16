import mark from "../../../docs/media/billiard-hex-mark-card-table.png";
import { STAGE_GOALS } from "../../function/game";
import type { Room } from "../../function/room/session";
import { byId } from "../../function/room";
import { tierLabels } from "../tierLabels";
import { useUpdateState } from "../updates/useUpdateState";
import wordmark from "./wordmark.png";
import "./home.css";

type HomeViewProps = {
  version: string;
  soloActive: boolean;
  room: Room;
  onRoom: () => void;
  onPlay: () => void;
  onRules: () => void;
  onUpdates: () => void;
};

export function HomeView({ version, soloActive, room, onRoom, onPlay, onRules, onUpdates }: HomeViewProps) {
  const { hasUpdate } = useUpdateState();
  const active = room.state !== "idle";
  const { order, mine, stage } = room.board;
  const hint = !active ? "局域网直连或公网中继，共用一套城邦"
    : room.state === "lost" ? "连接已断开，回到房间查看详情"
    : room.state === "connecting" ? "正在连接房间"
    : room.state === "waiting" ? "等待对手加入"
    : !order ? "等待房主确认城邦"
    : stage === 3 ? "双方已完成三轮选牌"
    : `第${"一二三"[stage]}阶段 · ${tierLabels[order[stage]]}`;

  return (
    <main className="home">
      <header className="home-header">
        <div className="home-brand">
          <img src={mark} width="34" height="34" alt="" />
          HEX POOL
        </div>
        <nav className="home-info" aria-label="应用说明">
          <button type="button" onClick={onUpdates} aria-label={hasUpdate ? "更新，有新版本可用" : "版本更新说明"}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d="M3 4v5h5M3 9a9.25 9.25 0 1 1 .6 7M12 7v5l3 2" />
            </svg>
            更新
            {hasUpdate && <span className="home-update-dot" aria-hidden="true" />}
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
          <p>{active && room.code ? `双人房间 · ${room.code}` : "开局、累计 5 球和 10 球时，双方各选一张"}</p>
        </div>
        <ol className="home-stages" aria-label="抽卡阶段">
          {STAGE_GOALS.map((goal, index) => {
            const tier = order?.[index];
            const card = mine[index] && byId(mine[index]);
            return (
              <li key={goal} aria-current={!!order && index === stage ? "step" : undefined}>
                <div className="home-art" aria-hidden="true" />
                <div className="home-goal">{goal ? <><span>{goal}</span> 球</> : <span className="break-label">开局</span>}</div>
                <div className="home-stage-label">{tier ? tierLabels[tier] : `第${"一二三"[index]}阶段`}</div>
                {card && <div className="home-card-name">{card.name}</div>}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="home-actions">
        <p>{hint}</p>
        <button className="home-play" type="button" onClick={onRoom}>
          {active ? "回到房间" : "双人对战"}
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12h17m-6-6 6 6-6 6" />
          </svg>
        </button>
        <button type="button" className="home-solo" onClick={onPlay}>{soloActive ? "继续单机对局" : "单机对局"}</button>
      </div>
      <footer className="home-version">v{version}</footer>
    </main>
  );
}
