import { createContext, useContext } from "react";
import { Artwork, tint } from "./Artwork";
import { related } from "./catalogue";
import { localized } from "./collections";
import type { Copy } from "./copy";
import "./next-games.css";

export const NextGame = createContext<((id: string) => void) | null>(null);

export function NextGames({
  c,
  id,
  standardOnly,
}: {
  c: Copy;
  id: string;
  standardOnly?: boolean;
}) {
  const choose = useContext(NextGame);
  if (!choose) return null;
  const title = localized(c.lang, [
    "Try next",
    "Prueba después",
    "À essayer ensuite",
  ]);
  return (
    <aside className="next-games" aria-label={title}>
      <h3>{title}</h3>
      {related(c, id, standardOnly).map((item) => (
        <button
          type="button"
          className="next-game"
          key={item.id}
          onClick={() => choose(item.id)}
          title={item.rule}
        >
          <span style={{ backgroundColor: tint(item.id) }}>
            <Artwork mode={item.id} />
          </span>
          <strong>{item.title}</strong>
          <small>{item.rule}</small>
        </button>
      ))}
    </aside>
  );
}
