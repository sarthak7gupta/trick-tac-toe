import { ArrowLeft, RotateCcw } from "lucide-react";
import { useCallback, useState } from "react";
import type { ArcadeGame } from "./arcade";
import type { Copy } from "./copy";
import { NextGames } from "./NextGames";
import "./arcade.css";

export function ArcadeRoom({
  c,
  game,
  id,
  home,
}: {
  c: Copy;
  game: ArcadeGame;
  id: string;
  home: () => void;
}) {
  const i = { en: 0, es: 1, fr: 2 }[c.lang];
  const [round, setRound] = useState(0);
  const [done, end] = useState(false);
  const finish = useCallback(() => end(true), []);
  const { Play, icon: Icon } = game;
  return (
    <section className="arcade-room">
      <div className="row">
        <button className="plain" onClick={home}>
          <ArrowLeft />
          {c.t("home")}
        </button>
        <span>
          {game.players === 1 ? "Solo" : `${game.players} · ${c.t("local")}`} ·
          ~{game.minutes} min
        </span>
      </div>
      <h1>
        <Icon aria-hidden />
        {game.name[i]}
      </h1>
      <p>{game.rule[i]}</p>
      <Play key={round} c={c} home={home} finish={finish} />
      {done && (
        <div className="actions">
          <button
            className="primary"
            onClick={() => {
              end(false);
              setRound(round + 1);
            }}
          >
            <RotateCcw />
            {c.t("rematch")}
          </button>
        </div>
      )}
      {done && <NextGames c={c} id={id} />}
    </section>
  );
}
