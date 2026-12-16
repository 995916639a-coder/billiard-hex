import { messages, useUpdateState } from "./useUpdateState";

export function UpdateControls({ version }: { version: string }) {
  const { phase, version: latest, notes, bytes, percent, hasUpdate } = useUpdateState();
  const bridge = window.BilliardUpdates;
  const status = phase === "idle" && hasUpdate ? "上次检查发现新版，联网后可重新检查。" : messages[phase];
  const busy = phase === "checking" || phase === "downloading" || phase === "verifying";
  const download = phase === "available" || phase === "downloadFailed";
  const install = phase === "ready" || phase === "permission" || phase === "installFailed";

  return (
    <section className="update-check" aria-label="版本检查">
      <div className="update-heading">
        <h2>{latest ? `新版 v${latest}` : `当前版本 v${version}`}</h2>
        {bytes && <span>{(bytes / 1048576).toFixed(1)} MB</span>}
      </div>
      <p role="status">{bridge ? status : "请在 Android 应用内检查更新和覆盖安装。"}</p>
      {phase === "downloading" && (
        <label className="update-progress">
          <progress aria-label="下载进度" value={percent} max={100} />
          {percent}%
        </label>
      )}
      {notes && <p className="update-notes">{notes}</p>}
      {(download || install) && <p className="update-warning">覆盖安装会重启应用，当前对局将丢失。请在本局结束后更新。</p>}
      {bridge ? (
        <div className="update-actions">
          {busy ? (
            <button type="button" onClick={() => bridge.request("cancel")}>
              {phase === "checking" ? "取消检查" : "取消下载"}
            </button>
          ) : (
            <>
              {download ? (
                <button type="button" onClick={() => bridge.request("download")}>
                  {phase === "downloadFailed" ? "重新下载并安装" : "下载并安装"}
                </button>
              ) : install ? (
                <button type="button" onClick={() => bridge.request("install")}>
                  {phase === "permission" ? "授权并继续安装" : "继续安装"}
                </button>
              ) : (
                <button type="button" onClick={() => bridge.request("check")}>检查更新</button>
              )}
              {(download || install) && (
                <button type="button" className="update-link" onClick={() => bridge.request("check")}>重新检查</button>
              )}
              <button type="button" className="update-link" onClick={() => bridge.request("github")}>GitHub 发布页 ↗</button>
            </>
          )}
        </div>
      ) : (
        <a href="https://github.com/995916639a-coder/billiard-hex/releases" target="_blank" rel="noreferrer">
          查看 GitHub 发布页 ↗
        </a>
      )}
    </section>
  );
}
