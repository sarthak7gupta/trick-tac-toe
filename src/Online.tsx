import { ConvexClient } from "convex/browser";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import { ArrowLeft, ArrowRight, Globe, Lock, Trophy } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api } from "../convex/_generated/api";
import type { Copy } from "./copy";
import type { Mode, Player } from "./engine";
import type { Match } from "./match";
import {
  identity,
  persistentIdentity,
  subscribeStorage,
  useSaved,
} from "./store";
import { Invite, Table } from "./Table";

import "./online.css";

const labels = {
  en: {
    live: "Ranked match in progress · The clock is running",
    storage: "Enable browser storage to reconnect to ranked games.",
    waiting: "Waiting for your opponent to confirm…",
    confirm: "Match found. Both players must confirm before the clock starts.",
    ready: "Ready to play",
    clock: "Time per turn",
    off: "No limit",
    ranked: "Find ranked match",
    resume: "Resume ranked match",
    search: "Finding an opponent…",
    rules:
      "Ranked Ultimate · One game · 30 s per turn. Once play begins, forfeiting or running out of time counts as a loss.",
    timeout: "Time expired",
    forfeit: "Forfeit",
    cancel: "Cancel search",
  },
  es: {
    live: "Partida clasificatoria en curso · El reloj sigue corriendo",
    storage:
      "Activa el almacenamiento del navegador para volver a partidas clasificatorias.",
    waiting: "Esperando la confirmación del rival…",
    confirm: "Partida encontrada. El reloj empieza cuando ambos confirmen.",
    ready: "Listo para jugar",
    clock: "Tiempo por turno",
    off: "Sin límite",
    ranked: "Buscar partida clasificatoria",
    resume: "Volver a la partida",
    search: "Buscando rival…",
    rules:
      "Supremo clasificatorio · Una partida · 30 s por turno. Una vez iniciada, abandonar o agotar el tiempo cuenta como derrota.",
    timeout: "Tiempo agotado",
    forfeit: "Abandono",
    cancel: "Cancelar búsqueda",
  },
  fr: {
    live: "Partie classée en cours · Le chrono tourne",
    storage:
      "Activez le stockage du navigateur pour reprendre les parties classées.",
    waiting: "En attente de la confirmation adverse…",
    confirm: "Partie trouvée. Le chrono démarre après les deux confirmations.",
    ready: "Prêt à jouer",
    clock: "Temps par tour",
    off: "Illimité",
    ranked: "Trouver une partie classée",
    resume: "Reprendre la partie classée",
    search: "Recherche d’un adversaire…",
    rules:
      "Ultime classé · Une manche · 30 s par tour. Une fois la partie lancée, un abandon ou un dépassement du temps entraîne une défaite.",
    timeout: "Temps écoulé",
    forfeit: "Abandon",
    cancel: "Annuler la recherche",
  },
};

function Countdown({ deadline }: { deadline: number }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  return (
    <span role="timer" className={seconds <= 5 ? "clock-low" : undefined}>
      {seconds} s
    </span>
  );
}

const rooms = api.rooms;
const token = identity();
const url = import.meta.env.VITE_CONVEX_URL;
let client: ConvexClient | undefined;
function useNetwork() {
  const [online, set] = useState(false);
  useEffect(() => {
    if (!url) return;
    client ??= new ConvexClient(url);
    set(client.connectionState().isWebSocketConnected);
    return client.subscribeToConnectionState((s) =>
      set(s.isWebSocketConnected),
    );
  }, []);
  const [failure, fail] = useState<
    "roomLimit" | "hourLimit" | "slowDown" | "error" | null
  >(null);
  const [pending, wait] = useState(false);
  async function run(fn: () => Promise<unknown>) {
    if (pending || !online) return;
    fail(null);
    wait(true);
    try {
      await fn();
    } catch (error) {
      const detail =
        error instanceof ConvexError && typeof error.data === "string"
          ? error.data
          : "";
      fail(
        detail.startsWith("Room limit")
          ? "roomLimit"
          : detail.startsWith("Hourly room")
            ? "hourLimit"
            : detail.startsWith("Too many requests") ||
                detail.startsWith("Rooms are busy")
              ? "slowDown"
              : "error",
      );
    } finally {
      wait(false);
    }
  }
  const [timeout, expire] = useState(false);
  useEffect(() => {
    if (online) {
      expire(false);
      return;
    }
    const timer = setTimeout(() => expire(true), 4000);
    return () => clearTimeout(timer);
  }, [online]);
  return {
    online,
    pending,
    run,
    error: !online
      ? !url || timeout
        ? ("offline" as const)
        : ("connecting" as const)
      : failure,
  };
}
function enter(id: string) {
  location.hash = `room=${encodeURIComponent(id)}`;
}
function Name({
  c,
  value,
  set,
}: {
  c: Copy;
  value: string;
  set: (name: string) => void;
}) {
  return (
    <input
      className="name"
      required
      maxLength={32}
      placeholder={c.t("name")}
      aria-label={c.t("name")}
      autoComplete="nickname"
      value={value}
      onChange={(e) => set(e.target.value)}
    />
  );
}
function useProfile() {
  const [profile, show] = useState<FunctionReturnType<typeof rooms.profile>>();
  useEffect(() => client?.onUpdate(rooms.profile, { token }, show), []);
  return profile;
}

export function RankedStatus({ c, room }: { c: Copy; room: string | null }) {
  const { online, pending, run, error } = useNetwork();
  const profile = useProfile();
  const id = profile?.active;
  if (!id || id === room) return null;
  const l = labels[c.lang];
  const playing = profile.status === "playing";
  return (
    <aside className="online-info">
      <strong role="status">
        {playing
          ? l.live
          : profile.status === "confirming"
            ? l.confirm
            : l.search}
      </strong>
      <button type="button" className="primary" onClick={() => enter(id)}>
        {l.resume}
      </button>
      {!playing && (
        <button
          type="button"
          className="plain"
          disabled={!online || pending}
          onClick={() =>
            void run(() => client!.mutation(rooms.cancelSearch, { id, token }))
          }
        >
          {l.cancel}
        </button>
      )}
      {error && <span role="status">{c.t(error)}</span>}
    </aside>
  );
}

export function Lobby({
  c,
  mode,
  bestOf,
}: {
  c: Copy;
  mode: Mode;
  bestOf: 1 | 3;
}) {
  const { t } = c;
  const { online, pending, run, error } = useNetwork();
  const [name, set] = useSaved("name", "");
  const [privateRoom, privacy] = useSaved("private", true);
  const l = labels[c.lang];
  const [clock, setClock] = useState<0 | 15 | 30 | 60 | 120>(0);
  const profile = useProfile();
  const persistent = useSyncExternalStore(subscribeStorage, () =>
    persistentIdentity(token),
  );
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function search() {
    if (profile?.active) return enter(profile.active);
    if (!persistentIdentity(token)) return;
    const origin = location.href;
    const id = await client!.mutation(rooms.findMatch, { token, name });
    if (mounted.current && !document.hidden && origin === location.href)
      enter(id);
    else await client!.mutation(rooms.cancelSearch, { id, token });
  }
  const [list, update] = useState<FunctionReturnType<typeof rooms.list>>([]);
  useEffect(() => client?.onUpdate(rooms.list, {}, update), []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () =>
          enter(
            await client!.mutation(rooms.create, {
              token,
              name,
              mode,
              privateRoom,
              turnSeconds: clock || undefined,
              bestOf,
            }),
          ),
        );
      }}
    >
      <div className="row">
        <Name c={c} value={name} set={set} />
        <button
          type="button"
          className="plain"
          aria-pressed={privateRoom}
          onClick={() => privacy(!privateRoom)}
        >
          {privateRoom ? <Lock /> : <Globe />}
          {t(privateRoom ? "private" : "public")}
        </button>
      </div>
      <label className="turn-setting">
        {l.clock}
        <select
          value={clock}
          onChange={(e) => setClock(Number(e.target.value) as typeof clock)}
        >
          <option value="0">{l.off}</option>
          {[15, 30, 60, 120].map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds} s
            </option>
          ))}
        </select>
      </label>
      <button
        className="primary full"
        disabled={!online || pending || !name.trim()}
      >
        {t("create")}
        <ArrowRight />
      </button>
      {mode === "ultimate" && (
        <div className="ranked-search">
          <button
            type="button"
            className="plain full"
            disabled={
              !online ||
              pending ||
              (!profile?.active && (!persistent || !name.trim()))
            }
            onClick={() => void run(search)}
          >
            <Trophy />
            {profile?.active ? l.resume : l.ranked}{" "}
            {profile && <span>Elo {profile.elo}</span>}
          </button>
          <small>{!persistent && !profile?.active ? l.storage : l.rules}</small>
        </div>
      )}
      {error && <p role="status">{t(error)}</p>}
      <details>
        <summary>
          {t("rooms")} ({list.length})
        </summary>
        {list.length === 0 && <p>{t("empty")}</p>}
        {list.map((room) => (
          <button
            type="button"
            className="list"
            key={room._id}
            onClick={() => enter(room._id)}
          >
            <span>
              {room.name} · {t(room.mode)}
              {room.turnSeconds && ` · ${room.turnSeconds} s`}
              {room.bestOf === 3 && ` · ${t("best")}`}
            </span>
            <ArrowRight />
          </button>
        ))}
      </details>
    </form>
  );
}
type Props = {
  c: Copy;
  id: string;
  sound: boolean;
  home: () => void;
  complete: (match: Match, seat: Player) => void;
};
export function Room({ c, id, sound, home, complete }: Props) {
  const { t } = c;
  const { online, pending, run, error } = useNetwork();
  const [name, set] = useSaved("name", "");
  const [room, update] = useState<FunctionReturnType<typeof rooms.get>>();

  useEffect(
    () =>
      client?.onUpdate(rooms.get, { id, token }, update, () => update(null)),
    [id],
  );
  const seat = room?.seat;
  const searching =
    room?.ranked && (room.status === "waiting" || room.status === "confirming");
  const loaded = room !== undefined;
  useEffect(() => {
    if (loaded && !searching) return;
    const cancel = () => {
      void client?.mutation(rooms.cancelSearch, { id, token }).catch(() => {});
    };
    const hide = () => {
      if (document.hidden) cancel();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", cancel);
    return () => {
      // React may unmount the room during Studio's hashchange handler.
      // Only cancel if we actually navigated away, not on a StrictMode remount.
      if (new URLSearchParams(location.hash.slice(1)).get("room") !== id)
        cancel();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", cancel);
    };
  }, [id, searching, loaded]);

  const [offset, syncClock] = useState(0);
  useEffect(() => {
    if (!seat || !online) return;
    const beat = () => {
      const sent = Date.now();
      void client!
        .mutation(rooms.heartbeat, { id, token })
        .then((server) => {
          const received = Date.now();
          if (received - sent < 3000) syncClock(server - (sent + received) / 2);
        })
        .catch(() => {});
    };
    beat();
    const timer = setInterval(beat, 10000);

    return () => {
      clearInterval(timer);
    };
  }, [id, seat, online]);
  const back = (
    <button type="button" className="plain" onClick={home}>
      <ArrowLeft />
      {t("home")}
    </button>
  );
  if (!room)
    return (
      <section className="notice">
        {back}
        <h2>{t(room === null ? "closed" : error || "connecting")}</h2>
      </section>
    );
  const { names, state, round, bestOf, score, ready } = room;
  const l = labels[c.lang];
  const credentials = { id, token };
  const delta =
    room.deltaX !== undefined && seat
      ? seat === "X"
        ? room.deltaX
        : -room.deltaX
      : undefined;
  const leave = () =>
    seat && online
      ? run(async () => {
          await client!.mutation(rooms.leave, {
            ...credentials,
            waitingOnly: searching,
          });
          home();
        })
      : home();
  const match: Match = {
    state,
    round,
    id,
    kind: "online",
    reason: room.reason,
    difficulty: "medium",
    bestOf,
    score,
  };
  return (
    <>
      {error && (
        <p className="warning" role="status">
          {t(error)} {!online && back}
        </p>
      )}
      {room.status === "confirming" && seat ? (
        <section className="notice">
          <h2>
            {names.X} · {names.O}
          </h2>
          <p>{l.rules}</p>
          <p role="status">{ready.includes(seat) ? l.waiting : l.confirm}</p>
          <div className="online-info">
            {room.confirmBy && <Countdown deadline={room.confirmBy - offset} />}
            {!ready.includes(seat) && (
              <button
                className="primary"
                disabled={!online || pending}
                onClick={() =>
                  void run(() => client!.mutation(rooms.ready, credentials))
                }
              >
                {l.ready}
              </button>
            )}
            <button
              className="plain"
              disabled={pending && online}
              onClick={leave}
            >
              {l.cancel}
            </button>
          </div>
        </section>
      ) : room.status === "waiting" ? (
        <section className="notice">
          <h2>
            {t(state.mode)} · {names.X}
          </h2>
          <p>
            {room.ranked ? l.rules : t(room.privateRoom ? "private" : "public")}
            {!room.ranked &&
              room.turnSeconds &&
              ` · ${l.clock} ${room.turnSeconds} s`}
            {bestOf === 3 ? ` · ${t("best")}` : ""}
          </p>
          {seat ? (
            <>
              <h3>{room.ranked ? l.search : t("waiting")}</h3>
              {!room.ranked && <Invite c={c} />}
              <button className="plain" onClick={leave}>
                {room.ranked ? l.cancel : t("leave")}
              </button>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(() =>
                  client!.mutation(rooms.join, { ...credentials, name }),
                );
              }}
            >
              <Name c={c} value={name} set={set} />
              <button
                disabled={!online || pending || !name.trim()}
                className="primary full"
              >
                {t("join")}
              </button>
              {back}
            </form>
          )}
        </section>
      ) : (
        <>
          {online &&
            seat &&
            room.lastActive &&
            room.lastActive[seat] - room.lastActive[seat === "X" ? "O" : "X"] >
              30000 && (
              <p role="status" className="warning">
                {t("absent")}
              </p>
            )}
          <Table
            key={round}
            ranked={room.ranked}
            onlineInfo={
              room.turnSeconds && (
                <div className="online-info">
                  {room.ratings && (
                    <span>
                      Elo · X {room.ratings.X} / O {room.ratings.O}
                    </span>
                  )}
                  {room.deadline && (
                    <>
                      <span>{l.clock}</span>
                      <Countdown deadline={room.deadline - offset} />
                    </>
                  )}
                  {room.reason && <strong>{l[room.reason]}</strong>}
                  {delta !== undefined && seat && room.ratings && (
                    <strong>
                      Elo {room.ratings[seat] + delta} ({delta > 0 ? "+" : ""}
                      {delta})
                    </strong>
                  )}
                </div>
              )
            }
            c={c}
            match={match}
            names={{ X: names.X, O: names.O! }}
            sound={sound}
            seat={seat ?? null}
            complete={complete}
            ready={ready}
            locked={pending || !online}
            disconnected={!online}
            leave={leave}
            move={(move) =>
              run(() =>
                client!.mutation(rooms.move, {
                  ...credentials,
                  move,
                  round,
                  ply: state.history.length,
                }),
              )
            }
            rematch={() =>
              run(() =>
                client!.mutation(rooms.rematch, { ...credentials, round }),
              )
            }
          />
        </>
      )}
    </>
  );
}
