import { useEffect, useState } from "react";
import { version } from "../../package.json";
import { confirmCity, createGame, dealStage, removeCard, selectCard, updateRound } from "../function/game";
import { CityView } from "../views/city/CityView";
import { GameView } from "../views/game/GameView";
import { HomeView } from "../views/home/HomeView";
import { RulesView } from "../views/rules/RulesView";
import { SplashView } from "../views/splash/SplashView";
import { UpdatesView } from "../views/updates/UpdatesView";
import { useRoom } from "./useRoom";
import { RoomView } from "../views/room/RoomView";
import "./app.css";

type Page = "room" | "home" | "game" | "rules" | "updates";

function currentPage(): Page {
  switch (window.location.hash) {
    case "#room": return "room";
    case "#city":
    case "#game": return "game";
    case "#rules": return "rules";
    case "#updates": return "updates";
    default: return "home";
  }
}

export function App() {
  const { session, room } = useRoom();
  const [page, setPage] = useState(currentPage);
  const [game, setGame] = useState(createGame);
  const [launching, setLaunching] = useState(() =>
    page === "home" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const syncPage = () => {
      setLaunching(false);
      setPage(currentPage());
    };
    window.addEventListener("hashchange", syncPage);
    window.addEventListener("popstate", syncPage);
    return () => {
      window.removeEventListener("hashchange", syncPage);
      window.removeEventListener("popstate", syncPage);
    };
  }, []);

  // Iframes in the dual-phone preview share one browser history.
  const embedded = window.self !== window.top && !window.BilliardRoom;
  function openPage(next: Exclude<Page, "home">) {
    if (!embedded) window.history.pushState({ fromHome: true }, "", `#${next}`);
    setPage(next);
  }

  function returnHome() {
    if (embedded) {
      setPage("home");
    } else if (window.history.state?.fromHome) {
      window.history.back();
    } else {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setPage("home");
    }
  }

  if (launching) {
    return <SplashView onFinish={() => setLaunching(false)} />;
  }

  switch (page) {
    case "room":
      return <RoomView session={session} room={room} onBack={returnHome} />;
    case "updates":
      return <UpdatesView version={version} onBack={returnHome} />;
    case "rules":
      return <RulesView onBack={returnHome} />;
    case "game":
      if (!game.order) {
        return (
          <CityView
            onBack={returnHome}
            onConfirm={(order) => setGame((current) => confirmCity(current, order))}
          />
        );
      }
      return (
        <GameView
          game={game}
          onBack={returnHome}
          onDeal={() => {
            const dealt = dealStage(game);
            setGame(dealt);
            return dealt;
          }}
          onSelect={(card) => setGame((current) => selectCard(current, card))}
          onRemove={(id) => setGame((current) => removeCard(current, id))}
          onClear={() => setGame(createGame())}
          onRoundChange={(index, action) => setGame((current) => updateRound(current, index, action))}
        />
      );
    default:
      return (
        <HomeView
          version={version}
          soloActive={!!game.order}
          room={room}
          onRoom={() => openPage("room")}
          onPlay={() => openPage("game")}
          onRules={() => openPage("rules")}
          onUpdates={() => openPage("updates")}
        />
      );
  }
}
