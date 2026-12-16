import { useSyncExternalStore } from "react";

declare global {
  interface Window {
    BilliardUpdates?: {
      state(): string;
      request(action: "check" | "download" | "cancel" | "install" | "github"): void;
    };
  }
}

export const messages = {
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
  hasUpdate?: boolean;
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

export function useUpdateState(): UpdateState {
  const snapshot = useSyncExternalStore(subscribe, readState);
  return JSON.parse(snapshot);
}
