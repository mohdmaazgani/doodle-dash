import { createRoot } from "react-dom/client";
import { useGame } from "./useGame.js";
import Home from "./Home.jsx";
import Game from "./Game.jsx";
import "./style.css";

function App() {
  const game = useGame();
  const banner = game.offline && (
    <p className="banner" role="status">
      Reconnecting… a sleeping server can take about a minute.
    </p>
  );
  if (!game.g)
    return (
      <>
        {banner}
        <Home error={game.error} setError={game.setError} />
      </>
    );
  return (
    <main className="game">
      {banner}
      <Game {...game} />
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
