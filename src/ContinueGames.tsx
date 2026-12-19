import { Play, Trash2 } from "lucide-react";
import { useState } from "react";
import { extras } from "./catalogue";
import type { Copy } from "./copy";
import type { Match } from "./match";
import { hasSession } from "./session";
import { Dialog } from "./Table";

export function ContinueGames({
  c,
  games,
  open,
  resume,
  discard,
}: {
  c: Copy;
  games: Match[];
  open: (id: string) => void;
  resume: (game: Match) => void;
  discard: (game: Match) => void;
}) {
  const [remove, confirm] = useState<Match>();
  const [local] = useState(() =>
    Object.entries(extras).filter(([id]) => hasSession(id)),
  );
  const { t } = c;
  if (!local.length && !games.length) return null;
  return (
    <section className="continue-games" aria-label={t("resume")}>
      {games.map((game) => (
        <div className="continue-item" key={game.id}>
          <button className="plain" onClick={() => resume(game)}>
            <Play />
            {t("resume")} · {t(game.state.mode)} · {t(game.kind)} · {t("move")}{" "}
            {game.state.history.length}
          </button>
          <button
            className="icon"
            aria-label={`${t("discard")} · ${t(game.state.mode)} · ${t(game.kind)}`}
            onClick={() => confirm(game)}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {local.map(([id, names]) => (
        <div className="continue-item" key={id}>
          <button className="plain" onClick={() => open(id)}>
            <Play />
            {t("resume")} · {names[{ en: 0, es: 1, fr: 2 }[c.lang]]}
          </button>
        </div>
      ))}
      {remove && (
        <Dialog c={c} title={t("discardGame")} close={() => confirm(undefined)}>
          <p>
            {t(remove.state.mode)} · {t(remove.kind)}
          </p>
          <div className="row foot">
            <button className="plain" onClick={() => confirm(undefined)}>
              {t("cancel")}
            </button>
            <button
              className="primary"
              onClick={() => {
                discard(remove);
                confirm(undefined);
              }}
            >
              {t("discard")}
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
