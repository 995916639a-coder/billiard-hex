import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { MAX_PICKS, STAGE_GOALS, nextStage } from "../../function/game";
import type { Game, HexCard, RoundAction, RoundIndex } from "../../function/game";
import { DrawHeader } from "../draw/DrawHeader";
import { playCue } from "../draw/sound";
import { CardMedal } from "./CardMedal";
import { tierLabels } from "../tierLabels";
import { RoundCounters } from "./RoundCounters";
import "./game.css";

type GameViewProps = {
  game: Game;
  onDeal: () => Game;
  onBack: () => void;
  onSelect: (card: HexCard) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  onRoundChange: (index: RoundIndex, action: RoundAction) => void;
};

type Offer = {
  stage: NonNullable<ReturnType<typeof nextStage>>;
  cards: readonly HexCard[];
  chosen?: HexCard;
};

export function GameView({ game, onDeal, onBack, onSelect, onRemove, onClear, onRoundChange }: GameViewProps) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const stage = nextStage(game);
  const picked = game.selected.filter(Boolean).length;
  const drawing = !!offer;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [drawing]);

  useEffect(() => {
    if (!offer?.chosen) return;
    const timer = window.setTimeout(() => setOffer(null), 640);
    return () => window.clearTimeout(timer);
  }, [offer]);

  function deal() {
    if (!stage) return;
    const cards = onDeal().hands[stage.index];
    playCue("deal", cards.map((card) => card.tier));
    setOffer({ stage, cards });
  }

  function choose(card: HexCard) {
    if (!offer || offer.chosen) return;
    onSelect(card);
    playCue("pick", [card.tier]);
    setOffer(window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? null
      : { ...offer, chosen: card });
  }

  if (offer) {
    const { stage, chosen, cards } = offer;
    return <Draft stage={stage} cards={cards} chosen={chosen} choose={choose}
      backLabel="返回对局" onBack={() => setOffer(null)} />;
  }

  return (
    <main className="screen match">
      <header className="screen-header">
        <button className="action" type="button" onClick={onBack}>返回大厅</button>
        <h1>本局海克斯</h1>
      </header>

      <section className="panel">
        <h2>本局城邦</h2>
        <ol className="game-stages">
          {game.order?.map((tier, index) => (
            <li key={index} data-tier={tier} aria-current={index === stage?.index ? "step" : undefined}>
              <span>{STAGE_GOALS[index] ? STAGE_GOALS[index] + " 球" : "开局"}</span>
              <strong>{tierLabels[tier]}</strong>
              <small>{game.selected[index] ? "已选" : index === stage?.index ? "当前阶段" : "待抽取"}</small>
            </li>
          ))}
        </ol>
        {stage && (
          <button type="button" className="action action-primary" onClick={deal}>
            {stage.goal ? `满 ${stage.goal} 球` : "开局"} · {game.hands[stage.index] ? "查看本轮候选牌" : `抽取${tierLabels[stage.tier]}海克斯`}
          </button>
        )}
      </section>

      <section className="panel">
        <h2>已选海克斯 ({picked}/{MAX_PICKS})</h2>
        {picked > 0 && (
          <ol className="selected-cards">
            {game.selected.map((card, index) => card && (
              <li key={card.id} value={index + 1}>
                <div className="selected-card-title" data-tier={card.tier}>
                  <CardMedal id={card.id} />
                  <div>
                    <span className="card-tier">{tierLabels[card.tier]}</span>
                    <strong>{card.name}</strong>
                  </div>
                  <button className="action" type="button" aria-label={`移除${card.name}`} onClick={() => onRemove(card.id)}>
                    移除
                  </button>
                </div>
                <p>{card.description}</p>
              </li>
            ))}
          </ol>
        )}
        <button className="action" type="button" onClick={onClear}>清空本局</button>
      </section>

      <RoundCounters values={game.rounds} onChange={onRoundChange} />
    </main>
  );
}

export function Draft({ stage, cards, chosen, choose, backLabel, onBack }: Offer & {
  choose: (card: HexCard) => void;
  backLabel: string;
  onBack: () => void;
}) {
  return (
    <main className="draw draft">
      <DrawHeader title="选择海克斯" backLabel={backLabel} onBack={onBack} locked={!!chosen}
        subtitle={chosen ? `已选定 · ${chosen.name}` : `第${"一二三"[stage.index]}阶段 · ${stage.goal ? stage.goal + " 球" : "开局"} · ${tierLabels[stage.tier]}`} />
      <section className="draft-cards" aria-label="选择一张海克斯">
        {cards.length === 0 && <p>当前阶段没有可抽取的卡片。</p>}
        {cards.map((card) => (
          <button className="card-choice" key={card.id} type="button" data-tier={card.tier}
            disabled={!!chosen} data-picked={chosen && chosen.id === card.id} onClick={() => choose(card)}>
            <span className="card-face">
              <CardMedal id={card.id} />
              <span className="card-copy">
                <strong>{card.name}</strong>
                <span className="card-description">{card.description}</span>
              </span>
            </span>
            {chosen?.id === card.id && (
              <span className="pick-burst" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <i key={i} style={{ "--angle": `${i * 30}deg` } as CSSProperties} />
                ))}
              </span>
            )}
          </button>
        ))}
      </section>
      <p className="draft-hint">{chosen ? "强化已选定" : "轻触一张卡牌，获得强化"}</p>
    </main>
  );
}
