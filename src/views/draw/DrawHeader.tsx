import { useState } from "react";
import { setSound, soundEnabled } from "./sound";
import "./draw.css";

type DrawHeaderProps = {
  title: string;
  subtitle: string;
  backLabel: string;
  onBack: () => void;
  locked?: boolean;
};

export function DrawHeader({ title, subtitle, backLabel, onBack, locked }: DrawHeaderProps) {
  const [audible, setAudible] = useState(soundEnabled);

  function toggleSound() {
    setSound(!audible);
    setAudible(!audible);
  }

  return (
    <header className="draw-header">
      <div className="draw-tools">
        <button type="button" onClick={onBack} disabled={locked}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5-7 7 7 7" /></svg>
          {backLabel}
        </button>
        <button type="button" aria-label="抽卡音效" aria-pressed={audible} onClick={toggleSound}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9h4l6-5v16l-6-5H3z" />
            <path d={audible ? "M16 8q4 4 0 8m3-11q6 7 0 14" : "m17 10 5 5m0-5-5 5"} />
          </svg>
        </button>
      </div>
      <h1>{title}</h1>
      <p aria-live="polite">{subtitle}</p>
    </header>
  );
}
