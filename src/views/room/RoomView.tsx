import { useState } from "react";
import type { Room, Session } from "../../function/room/session";
import { CityView } from "../city/CityView";
import { playCue } from "../draw/sound";
import { Duel } from "./Duel";
import "./room.css";

type Props = { room: Room; session: Session; onBack: () => void };

function Entry({ session, room }: Pick<Props, "room" | "session">) {
  const [join, setJoin] = useState(room.seat === 1);
  const [code, setCode] = useState(room.code);
  const [password, setPassword] = useState("");
  const [ip, setIp] = useState("");
  const [show, setShow] = useState(false);
  const [problem, setProblem] = useState("");
  function enter() {
    if (!/^\d{6}$/.test(password) || (join && !/^\d{6}$/.test(code))) return;
    const bridge = window.BilliardRoom ?? window.parent.previewRoom?.(window);
    if (!bridge) {
      setProblem("请使用 Android 应用或双机验收预览进入房间");
      return;
    }
    playCue("ready", []);
    session.open(bridge, join ? code : "", password, join ? ip.trim() : "");
  }
  return (
    <form autoComplete="off" className="room-entry" onSubmit={e => { e.preventDefault(); enter(); }}>
      <div className="room-switch">
        <button type="button" aria-pressed={!join} onClick={() => setJoin(false)}>创建房间</button>
        <button type="button" aria-pressed={join} onClick={() => setJoin(true)}>加入房间</button>
      </div>
      <div className="room-fields" key={String(join)}>
        {join && <label>房间号
          <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} placeholder="输入 6 位房间号" />
        </label>}
        <label>{join ? "房间密码" : "设置房间密码"}
          <span className="room-password">
            <input type={show ? "text" : "password"} value={password}
              onChange={e => setPassword(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric" autoComplete="new-password" required pattern="[0-9]{6}" maxLength={6}
              placeholder={join ? "输入 6 位密码" : "设置 6 位数字密码"} />
            <button type="button" onClick={() => setShow(!show)}>{show ? "隐藏" : "显示"}</button>
          </span>
        </label>
        {join && window.BilliardRoom && <details>
          <summary>找不到房间？手动指定房主地址</summary>
          <input aria-label="房主地址" placeholder="房主页面显示的 IPv4 地址" value={ip}
            onChange={e => setIp(e.target.value)} maxLength={15} autoComplete="off" />
        </details>}
      </div>
      {(room.error || problem) && <p role="alert">{room.error || problem}</p>}
      <button className="room-primary" disabled={password.length !== 6 || (join && code.length !== 6)}>
        {join ? "进入房间" : "创建双人房间"}
      </button>
    </form>
  );
}

export function RoomView({ room, session, onBack }: Props) {
  const { state, seat, code, address } = room;
  const [exit, setExit] = useState(false);
  const online = state === "online";
  const host = seat === 0;
  const waiting = state === "waiting" || state === "lost";
  const leave = () => {
    session.leave();
    setExit(false);
  };
  if (online && room.board.order && !exit) {
    return <Duel room={room} session={session} onBack={onBack} onExit={() => setExit(true)} />;
  }
  if (online && host && !exit) {
    return <CityView shared onBack={onBack} onExit={() => setExit(true)} onConfirm={order => session.confirm(order)} />;
  }

  return (
    <main className="room foyer">
      <header className="room-nav">
        <button onClick={onBack}>‹　返回大厅</button>
        <span>HEX POOL</span>
      </header>
      <section className="room-center" key={exit ? "exit" : state}>
        <div className="room-orbit" aria-hidden="true"><i /><i /><b>✦</b></div>
        {exit ? <>
          <h1>{host ? "解散房间？" : "离开房间？"}</h1>
          <p>{host ? "双方的城邦和选牌记录将被清空" : "房主保留房间时，可凭原房号和密码重新加入"}</p>
          <button className="room-primary" onClick={() => setExit(false)}>回到房间</button>
          <button className="room-link" onClick={leave}>{host ? "确认解散" : "确认离开"}</button>
        </> : state === "idle" ? <>
          <h1>双人对战</h1>
          <p>{window.BilliardRoom ? "两台手机连接同一 Wi-Fi，房主抽取共享城邦" : "双机预览 · 在另一侧输入相同的房号和密码"}</p>
          <Entry session={session} room={room} />
        </> : <>
          <h1>{state === "connecting" ? "正在连接" : online ? "等待房主选择城邦"
            : state === "lost" ? "连接已断开" : "等待对手加入"}</h1>
          {code && <div className="room-number"><small>房间号</small><strong>{code}</strong></div>}
          <p role="status">{waiting && host ? "请将房间号和你设置的密码告诉对手"
            : online ? "城邦确认后，双方将同时进入对战" : state === "lost" ? "请使用原房间号和密码重新加入" : "正在建立双人连接…"}</p>
          {address && <small>房主地址　{address}</small>}
          <button className="room-link" onClick={() => online || (host && state === "lost") ? setExit(true) : leave()}>
            {state === "connecting" ? "取消连接" : host ? "解散房间" : online ? "离开房间" : "返回房间入口"}
          </button>
        </>}
      </section>
    </main>
  );
}
