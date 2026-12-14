import { useState } from "react";
import { MAX_PICKS, TIERS, drawCards } from "../../function/game";
import type { Game, HexCard, RoundAction, RoundIndex, Tier } from "../../function/game";
import { tierLabels } from "../tierLabels";
import { RoundCounters } from "./RoundCounters";
import "./game.css";

type GameViewProps = {
  game: Game;
  onBack: () => void;
  onSelect: (card: HexCard) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  onRoundChange: (index: RoundIndex, action: RoundAction) => void;
};

export function GameView({ game, onBack, onSelect, onRemove, onClear, onRoundChange }: GameViewProps) {
  const [offer, setOffer] = useState<readonly HexCard[] | null>(null);
  const canDraw = game.selected.length < MAX_PICKS;

  function draw(tier: Tier) {
    setOffer(drawCards(tier, game));
  }

  function choose(card: HexCard) {
    onSelect(card);
    setOffer(null);
  }

  function remove(id: number) {
    onRemove(id);
    setOffer(null);
  }

  function clear() {
    onClear();
    setOffer(null);
  }

  return (
    <main className="screen">
      <header className="screen-header">
        <button className="action" type="button" onClick={onBack}>返回大厅</button>
        <h1>本局海克斯</h1>
      </header>

      {canDraw && (
        <section className="panel">
          <h2>第 {game.selected.length + 1} 阶段 · {offer ? "选择一张海克斯" : "选择等级"}</h2>
          {offer ? (
            <>
              {offer.length === 0 && <p>当前阶段没有可抽取的卡片。</p>}
              {offer.map((card) => (
                <button className="action card-choice" key={card.id} type="button" data-tier={card.tier} onClick={() => choose(card)}>
                  <span className="card-tier">{tierLabels[card.tier]}</span>
                  <strong>{card.name}</strong>
                  <span>{card.description}</span>
                </button>
              ))}
              <button className="action" type="button" onClick={() => setOffer(null)}>返回选择等级</button>
            </>
          ) : (
            <div className="tier-choices">
              {TIERS.map((tier) => (
                <button className="action tier-choice" type="button" key={tier} data-tier={tier} onClick={() => draw(tier)}>
                  {tierLabels[tier]}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="panel">
        <h2>已选海克斯 ({game.selected.length}/{MAX_PICKS})</h2>
        {game.selected.length > 0 && (
          <ol className="selected-cards">
            {game.selected.map((card) => (
              <li key={card.id}>
                <div className="selected-card-title">
                  <div data-tier={card.tier}>
                    <span className="card-tier">{tierLabels[card.tier]}</span>
                    <strong>{card.name}</strong>
                  </div>
                  <button className="action" type="button" aria-label={`移除${card.name}`} onClick={() => remove(card.id)}>
                    移除
                  </button>
                </div>
                <p>{card.description}</p>
              </li>
            ))}
          </ol>
        )}
        {(game.selected.length > 0 || game.rounds.some((round) => round > 0)) && (
          <button className="action" type="button" onClick={clear}>清空本局</button>
        )}
      </section>

      <RoundCounters values={game.rounds} onChange={onRoundChange} />
    </main>
  );
}
