import { useState } from "react";
import { drawTierOrder, STAGE_GOALS, type TierOrder } from "../../function/game";
import { DrawHeader } from "../draw/DrawHeader";
import { playCue } from "../draw/sound";
import { tierLabels } from "../tierLabels";
import "./city.css";

type CityViewProps = {
  shared?: boolean;
  onExit?: () => void;
  onBack: () => void;
  onConfirm: (order: TierOrder) => void;
};

export function CityView({ shared, onExit, onBack, onConfirm }: CityViewProps) {
  const [order, setOrder] = useState<TierOrder | null>(null);
  const [deal, setDeal] = useState(0);

  function roll() {
    const next = drawTierOrder();
    setOrder(next);
    setDeal((value) => value + 1);
    playCue("deal", next);
  }

  return (
    <main className="draw city">
      <DrawHeader title={shared ? "共享城邦" : "城邦选择"} backLabel="返回大厅" onBack={onBack}
        subtitle={shared ? "由房主抽取，双方共用这三个阶段的等级" : "开球前抽取城邦，确定三个阶段的海克斯等级"} />
      <ol className="city-results" aria-live="polite" aria-atomic="true">
        {STAGE_GOALS.map((goal, index) => {
          const tier = order?.[index];
          return (
            <li key={goal} data-tier={tier}>
              <div className="city-card" key={deal}>
                <span aria-hidden="true">{"ⅠⅡⅢ"[index]}</span>
                <strong>{tier ? tierLabels[tier] : "待抽取"}</strong>
              </div>
              <div className="city-goal">{goal ? <><b>{goal}</b> 球</> : <b>开局</b>}</div>
            </li>
          );
        })}
      </ol>
      <div className="city-actions">
        {order ? (
          <button type="button" className="action action-primary" onClick={() => onConfirm(order)}>
            确认城邦，进入对局
          </button>
        ) : (
          <button type="button" className="action action-primary" onClick={roll}>抽取城邦</button>
        )}
        {order
          ? <button type="button" className="draw-secondary" onClick={roll}>重新抽取</button>
          : <p>确认前可以重新抽取</p>}
        {shared && <button className="draw-secondary" type="button" onClick={onExit}>解散房间</button>}
      </div>
    </main>
  );
}
