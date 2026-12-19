import "./demos.css";
import {
  ArrowDownToDot,
  ArrowLeftRight,
  Biohazard,
  Bomb,
  BookOpenText,
  Boxes,
  Calculator,
  Castle,
  CircleHelp,
  Coins,
  CopyPlus,
  Crosshair,
  Crown,
  Dices,
  Dna,
  Donut,
  Eclipse,
  Expand,
  FlipHorizontal2,
  Footprints,
  Ghost,
  Grid3X3,
  Handshake,
  Hourglass,
  Infinity as InfinityIcon,
  Layers2,
  ListChecks,
  type LucideIcon,
  Magnet,
  MoveRight,
  Orbit,
  PanelsTopLeft,
  RotateCw,
  Scale,
  Scaling,
  Scan,
  Shapes,
  ShieldHalf,
  Shrink,
  Skull,
  SlidersHorizontal,
  Snowflake,
  Star,
  Swords,
  Timer,
  Triangle,
  Trophy,
  Undo2,
  UsersRound,
  Waves,
  Waypoints,
  Zap,
} from "lucide-react";
import { type CSSProperties, memo, useContext } from "react";
import { arcade } from "./arcade";
import { Design, type Style } from "./design";

type Sample = [number, string, string, LucideIcon?];
const samples: Record<string, Sample> = {
  trio: [3, "X.X ... OOX", "#9de1cd", Triangle],
  push: [3, "X.. O.X .O.", "#ffc088", MoveRight],
  morris: [3, ".X. X.O O.X", "#b4d8fa", Waypoints],
  terni: [3, "XXO ..O O.X", "#e8c2fa", Footprints],
  order: [3, "OXO X.X OXO", "#ffe389", Scale],
  pente: [5, "X.OOX OOX.. ...X. .XO.. X..O.", "#f1c68b", Crosshair],
  rotate: [3, ".OX X.O O.X", "#9de3ee", RotateCw],
  revenge: [3, "XOO ... XXO", "#ff9986", Swords],
  qubic: [3, "XO. ..X O.X", "#b6afff", Boxes],
  checklines: [3, "XX. O.O .OX", "#b2eaaa", ListChecks],
  pick15: [3, "1.3 4.6 7.9", "#ffd989", Calculator],
  words: [3, ".AB C.. DE.", "#b9e6f5", BookOpenText],
  quick: [3, ".OX ... X.O", "#ffc490", Zap],
  randomturn: [3, "O.X X.O ..X", "#f7e396", Coins],
  multina: [3, "XX. X.. .XX", "#bdcafa", PanelsTopLeft],
  suddenna: [3, "XX. ..X X.X", "#ffa998", Skull],
  scoring: [3, "SOS ..O SO.", "#ffe193", Star],
  double: [3, "XX. ... .OO", "#a6dfd2", CopyPlus],
  wildmisere: [3, "?XO X.? O.X", "#f3b4d6", CircleHelp],
  orbit: [3, "X.O O.X .XO", "#bdb3ff", Orbit],
  blackhole: [3, "x.O ... X.o", "#b4bfe8", Eclipse],
  bomb: [3, "XO. ... OXX", "#ff9e80", Bomb],
  magnetic: [3, "O.X O.X .X.", "#92d9fa", Magnet],
  mirror: [3, "X.X O.O .X.", "#b0f1de", FlipHorizontal2],
  freeze: [3, "OXX ... X.O", "#a6eafe", Snowflake],
  tide: [3, "... X.O OXX", "#87d7ee", Waves],
  fortress: [3, "X.O X.O X.O", "#f6c08e", Castle],
  swap: [3, "XO. O.X .XO", "#a1e4cc", ArrowLeftRight],
  dice: [3, ".OX X.. ..O", "#fcc1d4", Dices],
  infection: [3, "XXO X.O .X.", "#b3e984", Biohazard],
  torus: [3, "X.O ... O.X", "#f5aedc", Donut],
  decay: [3, "x.O X.o O.X", "#e6d69f", Hourglass],
  shapes: [3, ".X. X.X .XO", "#ffae87", Shapes],
  freeultimate: [3, "X.. ..O ..X", "#9fdfca", Expand],
  reverseultimate: [3, "O.. ..X ..O", "#ffb2a8", Undo2],
  recursive: [3, "..X ... O.X", "#c4b3fa", Scaling],
  uncover: [3, "x.O O.o X.x", "#ffd484", Layers2],
  collapse: [3, "X.O ... O.X", "#caaff7", Shrink],
  cubegravity: [3, "... X.O OXX", "#91d1f8", ArrowDownToDot],
  gomoku9: [5, "....O O..X. OX..O X.XX. X..OO", "#ffcb99", Grid3X3],
  triple: [3, "X.O ... O.X", "#98e4d2", UsersRound],
  corners: [3, "X.X ..O X.X", "#f7ce87", Scan],
  teams: [3, "XX. ... OO.", "#9ad4ff", Handshake],
  royale: [3, "o.O ... O.o", "#cda9ff", Crown],
  battle: [3, "XO. X.O .OX", "#ff9f88", ShieldHalf],
  tournament: [3, "O.X ... X.O", "#ffd469", Trophy],
  custom: [3, "X.. ..O ..X", "#a6e8d9", SlidersHorizontal],
  infinite: [3, "O.X X.O O.X", "#a6ccfa", InfinityIcon],
  amoeba: [3, ".XO ..X X.O", "#bfea9b", Dna],
  phantom: [3, "o.X ... X.o", "#d7c4f9", Ghost],
  sudden: [3, "O.X ... X.O", "#ffad91", Timer],
  cube: [3, "X.. .O. ... ... .X. O.. ... ..O ..X", "#b3e4fa"],
  numerical: [3, "8.3 .5. 7.2", "#ffe194"],
  wild: [3, "XO. O?X .XO", "#ffa994"],
  quantum: [3, "X.O ... O.X", "#cfbaff"],
  classic: [3, "XO. .XO O.X", "#bce7d9"],
  coverup: [3, "Ox. XoO .Xo", "#ffcf97"],
  misere: [3, "OXO XX. .O.", "#fac7bf"],
  notakto: [3, "XX. .XX X..", "#e3d1fa"],
  ultimate: [3, "X.O .X. O.X", "#bedefa"],
  sos: [4, "SO.. .OSO .OS. S..O", "#ffc4ab"],
  treblecross: [3, "... XXX ...", "#f8e497"],
  four: [5, "XO..O .XOO. ..X.. O.OX. .XO..", "#cbeab0"],
  gravity: [4, ".... .X.. .XO. XXOO", "#aee1ed"],
  vanish: [3, "x.O .Xo O.X", "#dccdfd"],
  gomoku: [5, "..O.X .OOXO O.X.. .XO.. X...O", "#f9d399"],
};
const palette = {
  adventure: "#ffcf76",
  reality: "#cfbbfa",
  physics: "#9ddcec",
  social: "#ffaf99",
  spatial: "#aacdfb",
  mind: "#ffc3d9",
  tactics: "#a6e4c5",
};
const diagrams = [
  "X.. .OX O.X",
  ".OX X.. O.O",
  "O.X ... .XO",
  "OX. X.X O..",
  "..O X.O XO.",
  "X.O O.X .X.",
];
for (const [id, g] of Object.entries(arcade)) {
  const index = Array.from(id).reduce((n, x) => n + x.charCodeAt(0), 0);
  samples[id] = [
    3,
    diagrams[index % diagrams.length],
    palette[g.group],
    g.icon,
  ];
}
export function tint(mode: string) {
  return (samples[mode] ?? samples.classic)[2];
}
export const Artwork = memo(function Artwork({
  mode,
  preview,
}: {
  mode: string;
  preview?: Style;
}) {
  const design = useContext(Design);
  const [n, layout, color, Emblem] = samples[mode] ?? samples.classic;
  const step = 282 / n;
  function motion(index: number) {
    return {
      "--dx": `${((n - 1) / 2 - (index % n)) * step * 0.54}px`,
      "--dy": `${((n - 1) / 2 - Math.floor(index / n)) * step * 0.54}px`,
      "--delay": `${(index % 9) * 0.105}s`,
    } as CSSProperties;
  }
  const cells = layout.replace(/ /g, "").split("");
  // SVG paints later elements in front. Keep each plane in row order.
  const layers = mode === "cube" ? [2, 1, 0] : [0];
  if ((preview ?? design) === "tiles")
    return (
      <svg
        aria-hidden="true"
        className="artwork"
        data-demo={mode}
        viewBox="0 0 460 400"
      >
        <g transform="translate(89 57)" strokeLinecap="round">
          {mode === "cube" && (
            <path d="M0 35v208M292 62v208" stroke="#89b6bf" strokeWidth="8" />
          )}
          {layers.map((layer) => (
            <g
              key={layer}
              data-plane={layer}
              transform={
                mode === "cube"
                  ? `translate(-17 ${layer * 103 + 9}) matrix(.76 -.15 .36 .38 0 0)`
                  : undefined
              }
            >
              <g
                transform={
                  mode === "treblecross" ? "translate(0 94)" : undefined
                }
              >
                <rect
                  x="-12"
                  y="-14"
                  width="306"
                  height={mode === "treblecross" ? 119 : 307}
                  rx="20"
                  fill="#afcfd0"
                />
                <rect
                  x="-12"
                  y="-7"
                  width="306"
                  height={mode === "treblecross" ? 115 : 303}
                  rx="20"
                  fill="#cee5df"
                />
              </g>
              {cells
                .slice(layer * n * n, (layer + 1) * n * n)
                .map((letter, index) => {
                  const x = (index % n) * step,
                    y = (Math.floor(index / n) % n) * step;
                  const mini =
                    [
                      "ultimate",
                      "freeultimate",
                      "reverseultimate",
                      "recursive",
                    ].includes(mode) && letter === ".";
                  if (mode === "treblecross" && Math.floor(index / n) !== 1)
                    return null;
                  const mark = letter.toUpperCase();
                  const blue =
                    mark === "O" ||
                    (mode === "numerical" && Number(letter) % 2 === 0);
                  const empty = letter === ".";
                  const edge = empty ? "#ffcc66" : blue ? "#499fe5" : "#d9486b";
                  return (
                    <g
                      key={index}
                      transform={`translate(${x} ${y}) scale(${step / 100})`}
                    >
                      <g data-piece={letter} style={motion(index)}>
                        <rect
                          x="1"
                          y="9"
                          width="98"
                          height="93"
                          rx="14"
                          fill="#b7d7d6"
                        />
                        <rect
                          x="4"
                          y="12"
                          width="92"
                          height="87"
                          rx="11"
                          fill={edge}
                        />
                        <rect
                          x="4"
                          y="2"
                          width="92"
                          height="87"
                          rx="11"
                          fill={empty ? "#fff" : blue ? "#62caff" : "#ff657f"}
                        />
                        {mini && (
                          <path
                            d="M39 15v60M61 15v60M20 34h60M20 55h60"
                            stroke="#9bbebf"
                            strokeWidth="4"
                          />
                        )}
                        {empty && n === 3 && !mini && (
                          <g fill="#38384d">
                            <circle cx="30" cy="94" r="2.8" />
                            <circle cx="70" cy="94" r="2.8" />
                            {index % 2 ? (
                              <circle cx="50" cy="94" r="3.6" />
                            ) : (
                              <path
                                d="M44 93q6 6 12 0"
                                stroke="#38384d"
                                strokeWidth="3"
                                fill="none"
                              />
                            )}
                          </g>
                        )}
                        {!empty && (
                          <g
                            fill="none"
                            stroke="white"
                            strokeWidth="13"
                            transform={
                              letter === "x" || letter === "o"
                                ? "translate(20 18) scale(.6)"
                                : undefined
                            }
                            opacity={
                              mode === "vanish" && letter !== mark ? 0.5 : 1
                            }
                          >
                            {mark === "X" ? (
                              <path d="M30 23l40 45M70 23L30 68" />
                            ) : mark === "O" ? (
                              <circle cx="50" cy="46" r="24" />
                            ) : (
                              <text
                                x="50"
                                y="69"
                                textAnchor="middle"
                                stroke="none"
                                fill="white"
                                fontFamily="var(--display)"
                                fontWeight="700"
                                fontSize="69"
                              >
                                {letter}
                              </text>
                            )}
                          </g>
                        )}
                      </g>
                    </g>
                  );
                })}
            </g>
          ))}
          {Emblem && (
            <g transform="translate(141 141) scale(1.12) translate(-49 -49)">
              <g className="demo-emblem">
                <circle cx="49" cy="55" r="55" fill="#474961" strokeWidth="4" />
                <circle cx="49" cy="49" r="55" fill={color} strokeWidth="4" />
                <circle cx="49" cy="49" r="46" fill="#ffffff" strokeWidth="2" />
                <Emblem
                  x="16"
                  y="16"
                  size={66}
                  color="#474961"
                  strokeWidth={2.4}
                />
              </g>
            </g>
          )}
          {mode === "quantum" && (
            <g
              className="demo-links"
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
            >
              <path
                d="M47 47Q47 232 235 235"
                stroke="#993453"
                strokeDasharray="4 16"
              />
              <path
                d="M235 47Q235 232 47 235"
                stroke="#256395"
                strokeDasharray="4 16"
              />
            </g>
          )}
        </g>
      </svg>
    );
  return (
    <svg
      aria-hidden="true"
      className="artwork"
      data-demo={mode}
      viewBox="0 0 460 400"
    >
      <g stroke="#243c3e" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M68 99l-22-6m33-8L67 66m32 10-1-20M379 314l20 6m-32 9 12 19m-31-13-1 21" />
        <path
          d="M384 57q0 22-21 22 21 0 21 22 0-22 21-22-21 0-21-22ZM52 275q0 17-17 17 17 0 17 17 0-17 17-17-17 0-17-17Z"
          fill="#ffcc50"
          strokeLinejoin="round"
        />
        <circle cx="416" cy="163" r="6" fill="#ff826a" />
        <circle cx="76" cy="345" r="5" fill="#fff" />
      </g>
      <g
        transform="rotate(-9 230 200) translate(89 54)"
        stroke="#233334"
        strokeLinejoin="round"
      >
        {mode === "cube" && (
          <g transform="translate(-12 14)" strokeLinecap="round">
            <ellipse
              cx="158"
              cy="263"
              rx="126"
              ry="32"
              opacity=".12"
              fill="#24423c"
              stroke="none"
            />
            <path d="M12 6v208M303 60v208" stroke="#284955" strokeWidth="7" />
            <path d="M13 6v208M304 60v208" stroke="#84ccdf" strokeWidth="3" />
          </g>
        )}
        {layers.map((layer) => (
          <g
            key={layer}
            data-plane={layer}
            transform={
              mode === "cube"
                ? `translate(-12 ${layer * 104 + 14}) matrix(.76 -.15 .36 .38 0 0)`
                : undefined
            }
          >
            {mode === "cube" && (
              <>
                <rect
                  x="-5"
                  y="6"
                  width="290"
                  height="290"
                  rx="25"
                  strokeWidth="4"
                  fill="#448397"
                />
                <rect
                  x="-5"
                  y="-5"
                  width="290"
                  height="290"
                  rx="25"
                  strokeWidth="4"
                  fill="#89d4e8"
                />
              </>
            )}
            {cells
              .slice(layer * n * n, (layer + 1) * n * n)
              .map((letter, index) => {
                const x = (index % n) * step,
                  y = (Math.floor(index / n) % n) * step;
                const mini =
                  [
                    "ultimate",
                    "freeultimate",
                    "reverseultimate",
                    "recursive",
                  ].includes(mode) && letter === ".";
                if (mode === "treblecross" && Math.floor(index / n) !== 1)
                  return null;
                return (
                  <g
                    key={index}
                    transform={`translate(${x} ${y}) scale(${step / 100})`}
                  >
                    <g data-piece={letter} style={motion(index)}>
                      <rect
                        x="7"
                        y="15"
                        width="89"
                        height="89"
                        rx="17"
                        fill="#24423c"
                        opacity=".19"
                        stroke="none"
                      />
                      <rect
                        x="4"
                        y="11"
                        width="89"
                        height="89"
                        rx="17"
                        fill="#d9b897"
                        strokeWidth="3.3"
                      />
                      <rect
                        x="4"
                        y="4"
                        width="89"
                        height="89"
                        rx="17"
                        fill="#fffae9"
                        strokeWidth="3.3"
                      />
                      <path
                        d="M12 37V23Q12 12 24 12h35"
                        fill="none"
                        stroke="white"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      {mini && (
                        <path
                          d="M38 15v67M60 15v67M15 38h67M15 60h67"
                          opacity=".45"
                          fill="none"
                          strokeWidth="3"
                        />
                      )}
                      {letter !== "." && (
                        <g
                          transform={
                            letter === "x" || letter === "o"
                              ? "translate(19 19) scale(.6)"
                              : ""
                          }
                          opacity={
                            mode === "vanish" && letter === letter.toLowerCase()
                              ? 0.35
                              : 1
                          }
                        >
                          {letter.toUpperCase() === "X" ? (
                            [
                              ["#872f25", 6],
                              ["#ff674b", 0],
                            ].map(([color, offset]) => (
                              <path
                                key={offset}
                                transform={`translate(0 ${offset})`}
                                d="M23 32Q17 25 25 20Q31 16 37 23L49 36 63 21Q70 15 76 22Q81 28 74 35L61 48 74 61Q80 68 73 74Q67 79 60 72L48 60 35 74Q28 80 22 73Q17 67 24 60L36 47Z"
                                fill={String(color)}
                                strokeWidth="3"
                              />
                            ))
                          ) : letter.toUpperCase() !== "O" ? (
                            <text
                              x="49"
                              y="73"
                              textAnchor="middle"
                              fill={
                                mode === "numerical" && Number(letter) % 2 === 0
                                  ? "#30c4b1"
                                  : "#ff674b"
                              }
                              fontWeight="900"
                              fontSize="74"
                              strokeWidth="2"
                            >
                              {letter}
                            </text>
                          ) : (
                            [54, 48].map((cy) => (
                              <g key={cy}>
                                <circle
                                  cx="49"
                                  cy={cy}
                                  r="29"
                                  fill={cy === 54 ? "#126258" : "#30c4b1"}
                                  strokeWidth="3"
                                />
                                <circle
                                  cx="49"
                                  cy={cy}
                                  r="13"
                                  fill="#fffae9"
                                  strokeWidth="3"
                                />
                              </g>
                            ))
                          )}
                        </g>
                      )}
                    </g>
                  </g>
                );
              })}
          </g>
        ))}
        {Emblem && (
          <g transform="translate(141 141) rotate(9) scale(1.12) translate(-49 -49)">
            <g className="demo-emblem">
              <circle cx="49" cy="55" r="55" fill="#233334" strokeWidth="4" />
              <circle cx="49" cy="49" r="55" fill={color} strokeWidth="4" />
              <circle cx="49" cy="49" r="46" fill="#fffae9" strokeWidth="2" />
              <Emblem
                x="16"
                y="16"
                size={66}
                color="#233334"
                strokeWidth={2.4}
              />
            </g>
          </g>
        )}
        {mode === "quantum" && (
          <g
            className="demo-links"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
          >
            <path
              d="M47 47Q47 232 235 235"
              stroke="#872f25"
              strokeDasharray="4 16"
            />
            <path
              d="M235 47Q235 232 47 235"
              stroke="#126258"
              strokeDasharray="4 16"
            />
          </g>
        )}
      </g>
    </svg>
  );
});
