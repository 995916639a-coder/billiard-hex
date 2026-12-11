import { useEffect, useState } from "react";
import { version } from "../../package.json";
import { createGame, removeCard, selectCard, updateRound } from "../function/game";
import { CityView } from "../views/city/CityView";
import { GameView } from "../views/game/GameView";
import { HomeView } from "../views/home/HomeView";
import "./app.css";

type Page = "home" | "city" | "game";

function currentPage(): Page {
  switch (window.location.hash) {
    case "#city": return "city";
    case "#game": return "game";
    default: return "home";
  }
}

export function App() {
  const [page, setPage] = useState(currentPage);
  const [game, setGame] = useState(createGame);

  useEffect(() => {
    const syncPage = () => setPage(currentPage());
    window.addEventListener("hashchange", syncPage);
    window.addEventListener("popstate", syncPage);
    return () => {
      window.removeEventListener("hashchange", syncPage);
      window.removeEventListener("popstate", syncPage);
    };
  }, []);

  function openPage(next: "city" | "game") {
    window.history.pushState({ fromHome: true }, "", `#${next}`);
    setPage(next);
  }

  function returnHome() {
    if (window.history.state?.fromHome) {
      window.history.back();
    } else {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setPage("home");
    }
  }

  switch (page) {
    case "city":
      return <CityView onBack={returnHome} />;
    case "game":
      return (
        <GameView
          game={game}
          onBack={returnHome}
          onSelect={(card) => setGame((current) => selectCard(current, card))}
          onRemove={(id) => setGame((current) => removeCard(current, id))}
          onClear={() => setGame(createGame())}
          onRoundChange={(index, action) => setGame((current) => updateRound(current, index, action))}
        />
      );
    default:
      return <HomeView version={version} onCity={() => openPage("city")} onPlay={() => openPage("game")} />;
  }
}
