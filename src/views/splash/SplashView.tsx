import { useEffect } from "react";
import mark from "../../../docs/media/billiard-hex-mark-card-table.png";
import title from "../home/title.png";
import "./splash.css";

export function SplashView({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 1450);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <main>
      <button className="splash" onClick={onFinish} type="button" aria-label="海克斯台球，进入大厅">
        <span className="splash-emblem">
          <img src={mark} alt="" width="156" height="156" />
        </span>
        <img className="splash-title" src={title} alt="海克斯台球" />
      </button>
    </main>
  );
}
