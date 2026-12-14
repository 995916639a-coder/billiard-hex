import { ROUND_INDICES } from "../../function/game";
import type { Game, RoundAction, RoundIndex } from "../../function/game";

type RoundCountersProps = {
  values: Game["rounds"];
  onChange: (index: RoundIndex, action: RoundAction) => void;
};

export function RoundCounters({ values, onChange }: RoundCountersProps) {
  return (
    <section className="panel">
      <h2>回合计数</h2>
      {ROUND_INDICES.map((index) => (
        <div className="round-counter" key={index}>
          <span>计数器 {index + 1}</span>
          <div className="round-controls">
            <button className="action" type="button" aria-label={`计数器 ${index + 1} 减一`} disabled={values[index] === 0}
              onClick={() => onChange(index, "decrease")}>−</button>
            <output aria-label={`计数器 ${index + 1} 当前值`}>{values[index]}</output>
            <button className="action" type="button" aria-label={`计数器 ${index + 1} 加一`}
              onClick={() => onChange(index, "increase")}>+</button>
            <button className="action" type="button" aria-label={`重置计数器 ${index + 1}`} disabled={values[index] === 0}
              onClick={() => onChange(index, "reset")}>重置</button>
          </div>
        </div>
      ))}
    </section>
  );
}
