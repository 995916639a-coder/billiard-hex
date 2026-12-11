import "./home.css";

type HomeViewProps = {
  version: string;
  onCity: () => void;
  onPlay: () => void;
};

export function HomeView({ version, onCity, onPlay }: HomeViewProps) {
  return (
    <main className="screen home">
      <div className="home-content">
        <h1>海克斯台球</h1>
        <p>为台球对局抽取增强效果。</p>
        <div className="home-actions">
          <button className="action action-primary" type="button" onClick={onPlay}>直接开始</button>
          <button className="action" type="button" onClick={onCity}>城邦选择</button>
        </div>
      </div>
      <p className="home-version">版本 {version}</p>
    </main>
  );
}
