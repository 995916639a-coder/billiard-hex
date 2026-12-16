import { useEffect, useState, useSyncExternalStore } from "react";
import { Session, type Transport } from "../function/room/session";

declare global {
  interface Window {
    BilliardRoom?: Transport;
    previewRoom?: (frame: Window) => Transport;
  }
}

export function useRoom() {
  const [session] = useState(() => new Session());
  const room = useSyncExternalStore(session.subscribe, () => session.room);
  useEffect(() => {
    const receive = (e: Event) => {
      const [type, data] = (e as CustomEvent<[string, string]>).detail;
      if (session.room.network === "lan") session.receive(type, data);
    };
    const leave = () => session.leave();
    window.addEventListener("billiard-room", receive);
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("billiard-room", receive);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [session]);
  return { session, room };
}
