import type { Mode } from "./engine";

const samples: Record<Mode, [number, string, string]> = {
  cube: [3, "X.. .O. ... ... .X. O.. .O. ... ..X", "#b3e4fa"],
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
export function tint(mode: Mode) {
  return samples[mode][2];
}
export function Artwork({ mode }: { mode: Mode }) {
  const [n, layout] = samples[mode];
  const step = 282 / n;
  return (
    <svg aria-hidden="true" className="artwork" viewBox="0 0 460 400">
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
        {layout
          .replace(/ /g, "")
          .split("")
          .map((letter, index) => {
            const x = (index % n) * step,
              y = (Math.floor(index / n) % n) * step;
            const mini = mode === "ultimate" && letter === ".";
            if (mode === "treblecross" && Math.floor(index / n) !== 1)
              return null;
            return (
              <g
                key={index}
                transform={`${mode === "cube" ? `translate(43 ${Math.floor(index / 9) * 104 - 28}) matrix(.76 -.15 .36 .38 -55 42)` : ""} translate(${x} ${y}) scale(${step / 100})`}
              >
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
                    ) : letter === "S" ||
                      letter === "?" ||
                      mode === "numerical" ? (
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
            );
          })}
        {mode === "quantum" && (
          <g fill="none" strokeWidth="8" strokeLinecap="round">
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
}
