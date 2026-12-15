import { UpdateControls } from "./UpdateControls";
import markdown from "../../../update.md?raw";
import { parseUpdates } from "./parseUpdates";
import "./updates.css";

const releases = parseUpdates(markdown);

export function UpdatesView({ version, onBack }: { version: string; onBack: () => void }) {
  return (
    <main className="screen updates">
      <header className="screen-header">
        <button className="updates-back" type="button" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 12H4m7-7-7 7 7 7" />
          </svg>
          返回大厅
        </button>
        <h1>版本更新说明</h1>
      </header>
      <UpdateControls version={version} />
      <div className="updates-history">
        {releases.map((release) => (
          <section key={release.version} aria-current={release.version === version ? "true" : undefined}>
            <div className="updates-version">
              v{release.version}
              {release.version === version && <span>当前版本</span>}
            </div>
            <h2>{release.title}</h2>
            <ul>
              {release.changes.map((change, index) => <li key={index}>{change}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
