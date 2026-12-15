import { useSyncExternalStore } from "react";

declare global {
  interface Window {
    BilliardUpdates?: {
      state(): string;
      request(action: "check" | "download" | "cancel" | "install" | "github"): void;
    };
  }
}

const messages = {
  idle: "从 GitHub 获取最新正式版",
  checking: "正在检查更新…",
  current: "已是最新版本",
  available: "发现新版本",
  manual: "暂时没有可校验的安装包，请查看发布页。",
  downloading: "正在下载安装包",
  verifying: "正在校验安装包和签名…",
  ready: "校验通过，请在系统安装界面确认更新。",
  permission: "请在系统设置中开启「允许来自此来源的应用」，再返回继续安装。",
  checkFailed: "暂时无法检查更新，请检查网络或稍后重试。",
  downloadFailed: "下载或校验失败，请检查网络和存储空间后重试。",
  incompatible: "应用 ID、签名或版本不匹配，无法覆盖安装。请确认当前安装的是官方正式版。",
  installFailed: "无法打开系统安装界面，请检查安装权限。",
};

type UpdateState = {
  phase: keyof typeof messages;
  version?: string;
  notes?: string;
  bytes?: number;
  percent?: number;
};

function subscribe(notify: () => void) {
  window.addEventListener("billiard-update", notify);
  return () => window.removeEventListener("billiard-update", notify);
}

function readState() {
  return window.BilliardUpdates?.state() ?? '{"phase":"idle"}';
}

export function UpdateControls({ version }: { version: string }) {
  const snapshot = useSyncExternalStore(subscribe, readState);
  const { phase, version: latest, notes, bytes, percent }: UpdateState = JSON.parse(snapshot);
  const bridge = window.BilliardUpdates;
  const busy = phase === "checking" || phase === "downloading" || phase === "verifying";
  const download = phase === "available" || phase === "downloadFailed";
  const install = phase === "ready" || phase === "permission" || phase === "installFailed";

  return (
    <section className="update-check" aria-label="版本检查">
      <div className="update-heading">
        <h2>{latest ? `新版 v${latest}` : `当前版本 v${version}`}</h2>
        {bytes && <span>{(bytes / 1048576).toFixed(1)} MB</span>}
      </div>
      <p role="status">{bridge ? messages[phase] : "请在 Android 应用内检查更新和覆盖安装。"}</p>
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
