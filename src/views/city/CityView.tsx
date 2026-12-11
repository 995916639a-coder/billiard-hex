import { useState } from "react";
import { drawTierOrder } from "../../function/game";
import type { Tier } from "../../function/game";
import { tierLabels } from "../tierLabels";
import "./city.css";

export function CityView({ onBack }: { onBack: () => void }) {
  const [tiers, setTiers] = useState<readonly Tier[]>([]);

  return (
    <main className="screen">
      <header className="screen-header">
        <button className="action" type="button" onClick={onBack}>返回首页</button>
        <h1>城邦选择</h1>
      </header>
      <section className="panel">
        <h2>本局等级顺序</h2>
        <div aria-live="polite">
          {tiers.length > 0 && (
            <ol className="city-results">
              {tiers.map((tier, index) => <li key={index} data-tier={tier}>{tierLabels[tier]}</li>)}
            </ol>
          )}
        </div>
        <button className="action action-primary" type="button" onClick={() => setTiers(drawTierOrder())}>
          {tiers.length > 0 ? "再抽一次" : "开始抽取"}
        </button>
      </section>
    </main>
  );
}
