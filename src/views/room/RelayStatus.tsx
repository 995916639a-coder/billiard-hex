import type { Room } from "../../function/room/session";

export function RelayStatus({ room, expanded }: { room: Room; expanded?: boolean }) {
  if (room.network !== "public" || !room.nodes.length) return null;
  const history = room.state === "idle";
  const usable = room.nodes.filter(n => n.connected && n.rtt !== null);
  return (
    <details className="relay-status" open={expanded}>
      <summary>{history ? "上次连接" : "公网中继"} · {usable.length} / {room.nodes.length} 个节点有回声</summary>
      <p>显示本机往返时间、回声数 / 发送数和断线次数。能否入房以对手回应为准。</p>
      {room.nodes.map(node => (
        <div key={node.name}>
          <span>{node.name}</span>
          <span>{!node.connected ? (node.rejected ? "拒绝" : "未连接") : node.rtt === null ? (history ? "无回声" : "等待回声") : node.rtt + " ms"}</span>
          <span>{node.echoes}/{node.sent} · 断 {node.drops} 次</span>
        </div>
      ))}
    </details>
  );
}
