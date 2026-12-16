import { useEffect, useRef, useState, type CSSProperties } from "react";
import { STAGE_GOALS, type HexCard } from "../../function/game";
import { byId, HOLD_MS } from "../../function/room";
import type { Room, Session } from "../../function/room/session";
import { tierLabels } from "../tierLabels";
import { playCue, setSound, soundEnabled } from "../draw/sound";
import { CardMedal } from "../game/CardMedal";
import { Draft } from "../game/GameView";
import { RoundCounters } from "../game/RoundCounters";
import { RelayStatus } from "./RelayStatus";
import { Chain } from "./Chain";

type Props = { room: Room; session: Session; onBack: () => void; onExit: () => void };
type Detail = { card: HexCard; owner: string };
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Hold({ room, session }: Pick<Props, "room" | "session">) {
  const { held, stage } = room.board;
  const pressing = useRef(false);
  const both = held.every(Boolean);
  function press(down: boolean) {
    if (pressing.current === down) return;
    pressing.current = down;
    if (down) playCue("ready", []);
    session.act({ type: "hold", stage, down });
  }

  useEffect(() => {
    function reset() {
      if (!pressing.current) return;
      pressing.current = false;
      session.act({ type: "hold", stage, down: false });
    }
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      reset();
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [session, stage]);

  return (
    <button className="room-primary hold" data-charging={both} style={{ "--duration": HOLD_MS + "ms" } as CSSProperties}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press(true);
      }}
      onPointerUp={e => { if (e.isPrimary) press(false); }}
      onPointerCancel={() => press(false)} onLostPointerCapture={() => press(false)}
      onContextMenu={e => e.preventDefault()}
      onKeyDown={e => { if (!e.repeat && (e.key === " " || e.key === "Enter")) { e.preventDefault(); press(true); } }}
      onKeyUp={e => { if (e.key === " " || e.key === "Enter") press(false); }} onBlur={() => press(false)}>
      <span>{both ? room.network === "public" ? "请按住，等待双方确认" : "保持按住 · 正在解锁" : held[room.seat] ? "保持按住 · 等待对手" :
        held[1 - room.seat] ? "对手已按住 · 长按回应" : "双方同时长按 1 秒"}</span>
    </button>
  );
}

export function Duel({ room, session, onBack, onExit }: Props) {
  const { stage, mine, theirs, held, offer, opponentPicked, again } = room.board;
  const order = room.board.order!;
  const [detail, setDetail] = useState<Detail>();
  const [audible, setAudible] = useState(soundEnabled);
  const [prompt, setPrompt] = useState(false);
  const [counters, setCounters] = useState(false);
  const [draft, setDraft] = useState(false);
  const [pick, setPick] = useState<{ card: HexCard; hand: number[]; index: number }>();
  const entered = useRef(false);
  const canDraw = offer.length === 3;
  const complete = stage === 3;
  const waiting = mine.length > stage;
  const goal = STAGE_GOALS[stage];
  const ready = !complete && !waiting && !canDraw;
  const condition = goal ? `双方累计进 ${goal} 球` : "开局 · 第一杆前";
  const [status, setStatus] = useState(false);
  const overlay = detail || counters || status;
  function closeOverlay() {
    setStatus(false);
    setCounters(false);
    setDetail(undefined);
  }

  useEffect(() => {
    if (!canDraw) return;
    setPrompt(false);
    closeOverlay();
    playCue("deal", offer.map(id => byId(id).tier));
    const id = window.setTimeout(() => setDraft(true), reduced() ? 0 : 760);
    return () => window.clearTimeout(id);
  }, [canDraw]);

  useEffect(() => {
    if (!pick) return;
    const id = window.setTimeout(() => {
      setPick(undefined);
      setDraft(false);
    }, reduced() ? 0 : 650);
    return () => window.clearTimeout(id);
  }, [pick]);

  useEffect(() => {
    if (entered.current && stage) playCue("pick", [order[stage - 1]]);
    else if (!entered.current && !canDraw) playCue("deal", order);
    entered.current = true;
  }, [stage]);

  useEffect(() => { window.scrollTo(0, 0); }, [draft]);

  if (draft && (canDraw || pick)) {
    const index = pick?.index ?? stage;
    return <Draft cards={(pick?.hand ?? offer).map(byId)} chosen={pick?.card} backLabel="查看对战" onBack={() => setDraft(false)}
      stage={{ index, goal: STAGE_GOALS[index], tier: order[index] }} choose={card => {
        if (pick) return;
        playCue("pick", [card.tier]);
        setPick({ card, hand: offer, index });
        session.act({ type: "pick", stage, id: card.id });
      }} />;
  }

  function hand(own: boolean) {
    const ids = own ? mine : theirs;
    const label = own ? "我的海克斯" : "对手的海克斯";
    const down = held[own ? room.seat : 1 - room.seat];
    return (
      <section className="duel-hand">
        <h2>{label}<small data-lit={down}>{down ? "按住中" : !own && opponentPicked ? "已选定 · 待亮牌" :
          own && waiting ? "已选定 · 等待对手" : ids.length + " / 3"}</small></h2>
        <div className="duel-three">
          {order.map((tier, i) => {
            const card = ids[i] && byId(ids[i]);
            return card ? (
              <button className="duel-pick" key={card.id} data-tier={tier}
                aria-label={`查看${label} · ${card.name}`} onClick={() => {
                  playCue("ready", []);
                  setDetail({ card, owner: label });
                }}>
                <CardMedal id={card.id} />
                <span>{card.name}</span>
              </button>
            ) : (
              <div className="duel-empty" key={"empty" + i}>
                {stage === i && (canDraw || waiting) ? (!own && opponentPicked ? "已锁定" : "选牌中") : "ⅠⅡⅢ"[i]}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <main className="room duel">
      <header className="room-nav">
        <button onClick={onBack}>‹　大厅</button>
        {room.network === "public"
          ? <button className="room-live" aria-label="查看公网中继状态" onClick={() => setStatus(true)}>公网 {room.code} ﹀</button>
          : <span className="room-live">房间 {room.code}</span>}
        <button onClick={() => { setSound(!audible); setAudible(!audible); }} aria-pressed={audible}>音效{audible ? "开" : "关"}</button>
      </header>
      {hand(false)}
      <section className="duel-city">
        <h2>共享城邦</h2>
        <div className="duel-three">
          {order.map((tier, i) => {
            const now = stage === i;
            const open = i < stage || (now && !ready);
            const label = STAGE_GOALS[i] ? STAGE_GOALS[i] + " 球" : "开局";
            return (
              <button key={i} className="duel-stage" data-tier={tier} data-open={open}
                aria-label={`${label} · ${tierLabels[tier]} · ${open ? "已解锁" : now ? "查看解锁条件" : "未解锁"}`}
                disabled={!now || waiting} aria-current={now ? "step" : undefined}
                onClick={() => {
                  if (canDraw) setDraft(true);
                  else { setPrompt(true); playCue("ready", []); }
                }}>
                <span className="duel-plate">
                  <Chain />
                  <strong>{tierLabels[tier]}</strong>
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>
      {hand(true)}
      <section className="duel-control" aria-live="polite">
        {complete ? <>
          <p>{again[1 - room.seat] ? "对手邀请你再来一局" : "三轮已完成 · 点任意已选牌查看效果"}</p>
          <button className="room-primary" disabled={again[room.seat]} onClick={() => session.act({ type: "again", stage })}>
            {again[room.seat] ? "等待对手同意" : "再来一局"}
          </button>
        </> : waiting ? <p>已锁定选择，双方选好后同时亮牌</p> : canDraw ? (
          <button className="room-primary" onClick={() => setDraft(true)}>查看我的三张候选牌</button>
        ) : <>
          <p key={String(prompt)} className={prompt ? "condition" : ""}>
            {prompt ? `${condition}，双方同时长按下方按钮解锁` : `第${"一二三"[stage]}阶段 · ${condition}`}
          </p>
          {!overlay && <Hold room={room} session={session} />}
        </>}
      </section>
      <footer className="room-nav">
        <button onClick={() => setCounters(true)}>回合计数</button>
        <button onClick={onExit}>{room.seat ? "离开房间" : "解散房间"}</button>
      </footer>
      {overlay && <div className="room-overlay" onClick={closeOverlay}>
        <section className="room-zoom" role="dialog" aria-modal="true" aria-label={status ? "公网中继状态" : detail?.card.name ?? "回合计数"}
          onClick={e => e.stopPropagation()} data-tier={detail?.card.tier}>
          {status ? <RelayStatus room={room} expanded /> : detail ? <>
            <small>{detail.owner}　·　{tierLabels[detail.card.tier]}</small>
            <CardMedal id={detail.card.id} />
            <h2>{detail.card.name}</h2>
            <p>{detail.card.description}</p>
          </> : <RoundCounters values={session.counters.rounds} onChange={(i, action) => session.count(i, action)} />}
          <button className="room-link" onClick={closeOverlay}>关闭</button>
        </section>
      </div>}
    </main>
  );
}
