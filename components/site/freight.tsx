import { useId } from "react";

// Orthographic planes share a single origin so the locks meet at rest.
// Artwork is decorative. Controls and route descriptions are HTML siblings.
const finishes = [
  ["#739efb", "#285ed7", "#113da9", "#092977", "#e8f1ff"],
  ["#ffffff", "#e8eef7", "#b7c5dc", "#90a1be", "#183d88"],
  ["#54647c", "#28364e", "#132035", "#0c1423", "#ddeaff"],
];
export function Freight({ focus = 0 }: { focus?: number }) {
  const id = "cargo" + useId().replace(/[^a-z0-9]/gi, "");
  const fill = (name: string) => "url(#" + id + name + ")";
  return (
    <svg
      viewBox="0 0 720 680"
      className="cargo-model"
      data-focus={focus}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {finishes.map(([top, face, edge, door], n) => (
          <g key={n}>
            <linearGradient id={id + "roof" + n} x2=".3" y2="1">
              <stop stopColor={top} />
              <stop offset="1" stopColor={face} />
            </linearGradient>
            <linearGradient id={id + "face" + n} x2=".86" y2=".6">
              <stop stopColor={face} />
              <stop offset="1" stopColor={edge} />
            </linearGradient>
            <linearGradient id={id + "edge" + n} x2=".96" y2=".25">
              <stop stopColor={door} />
              <stop offset="1" stopColor={edge} />
            </linearGradient>
          </g>
        ))}
        <linearGradient id={id + "rib"}>
          <stop stopColor="#05122b" stopOpacity=".32" />
          <stop offset=".19" stopColor="#17243c" stopOpacity=".13" />
          <stop offset=".26" stopColor="#122339" stopOpacity=".02" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".035" />
          <stop offset="1" stopColor="#fff" stopOpacity=".31" />
        </linearGradient>
        <linearGradient id={id + "steel"}>
          <stop stopColor="#57657a" />
          <stop offset=".29" stopColor="#fff" />
          <stop offset=".62" stopColor="#ccd4df" />
          <stop offset="1" stopColor="#4f5e78" />
        </linearGradient>
        <pattern
          id={id + "wall"}
          width="15"
          height="124"
          patternUnits="userSpaceOnUse"
        >
          <rect y="1" width="10.5" height="122" rx="2.5" fill={fill("rib")} />
        </pattern>
        <pattern
          id={id + "ridged"}
          width="15"
          height="148"
          patternUnits="userSpaceOnUse"
        >
          <rect x="2" width="9" height="148" rx="2" fill={fill("rib")} />
        </pattern>
        <g id={id + "lock"}>
          <rect width="11" height="10" rx="1.1" fill="#000" opacity=".2" />
          <rect x="3" y="2" width="5" height="6" rx="2.4" fill="#071226" />
          <path d="M1 10h9" stroke="white" opacity=".36" />
        </g>
        <g id={id + "door"}>
          <rect
            x="3"
            y="5"
            width="82"
            height="134"
            rx="2"
            fill="none"
            stroke="#000"
            strokeOpacity=".45"
            strokeWidth="2.5"
          />
          {[12, 39, 66, 93, 119].map((y) => (
            <g key={y}>
              <rect
                x="8"
                y={y}
                width="71"
                height="15"
                rx="2"
                fill="#020917"
                opacity=".24"
              />
              <path
                d={"M9 " + (y + 15) + "h69"}
                stroke="#ffffff"
                strokeOpacity=".28"
              />
            </g>
          ))}
          {[20, 68].map((x) => (
            <g key={x}>
              <rect
                x={x + 2}
                y="5"
                width="6"
                height="135"
                fill="#000"
                opacity=".34"
              />
              <rect x={x} y="3" width="4.2" height="138" fill={fill("steel")} />
              {[9, 57, 97, 130].map((y) => (
                <rect
                  key={y}
                  x={x - 2}
                  y={y}
                  width="8"
                  height="6"
                  rx="1"
                  fill={fill("steel")}
                />
              ))}
              <path
                d={"M" + x + " 96h" + (x === 20 ? "21" : "-20")}
                stroke="#d5dce6"
                strokeWidth="3"
              />
            </g>
          ))}
        </g>
      </defs>
      {[2, 1, 0].map((n) => {
        const ink = finishes[n][4];
        return (
          <g key={n} transform={"translate(53 " + (131 + 148 * n) + ")"}>
            <g className={"cargo-layer cargo-" + n}>
              <g transform="matrix(1 .215 1 -.5 0 0)">
                <rect width="430" height="176" fill={fill("roof" + n)} />
                <rect
                  x="8"
                  y="8"
                  width="414"
                  height="160"
                  fill={fill("ridged")}
                  opacity=".76"
                />
                <rect
                  width="430"
                  height="176"
                  fill="none"
                  stroke="#fff"
                  strokeOpacity=".48"
                  strokeWidth="2"
                />
              </g>
              <g transform="matrix(1 .215 0 1 0 0)">
                <rect width="431" height="145" fill={fill("face" + n)} />
                <path
                  d="M0 1h430M0 135h430"
                  stroke="#fff"
                  strokeOpacity=".5"
                  strokeWidth="1.5"
                />
                <path
                  d="M0 9h430M0 143h430"
                  stroke="#09112a"
                  strokeOpacity=".33"
                  strokeWidth="3"
                />
                <rect
                  x="12"
                  y="10"
                  width="405"
                  height="124"
                  fill={fill("wall")}
                />
                {[
                  [0, 0],
                  [419, 0],
                  [0, 134],
                  [419, 134],
                ].map(([x, y]) => (
                  <use key={x + "-" + y} x={x} y={y} href={"#" + id + "lock"} />
                ))}
                <g fill={ink} fontFamily="Arial,sans-serif">
                  {n === 0 ? (
                    <>
                      <circle
                        cx="69"
                        cy="71"
                        r="22"
                        fill="none"
                        stroke={ink}
                        strokeWidth="13"
                      />
                      <text
                        x="109"
                        y="90"
                        fontSize="53"
                        letterSpacing="-2.6"
                        fontWeight="bold"
                      >
                        AURONIX
                      </text>
                    </>
                  ) : (
                    <>
                      <circle
                        cx="53"
                        cy="46"
                        r="14"
                        stroke={ink}
                        fill="none"
                        strokeWidth="8"
                      />
                      <text
                        x="79"
                        y="52"
                        fontWeight="bold"
                        fontSize="18"
                        letterSpacing="-.6"
                      >
                        AURONIX
                      </text>
                      <text
                        x="34"
                        y="117"
                        fontFamily="monospace"
                        fontSize="9"
                        letterSpacing="1.2"
                      >
                        {n === 1 ? "WHOLESALE SOURCING" : "DISTRIBUTION"}
                      </text>
                    </>
                  )}
                  <text
                    x="345"
                    y="32"
                    fontFamily="monospace"
                    fontSize="9"
                    letterSpacing=".5"
                  >
                    AXCU 00{n + 1}
                  </text>
                  <g transform="translate(355 101)">
                    {[0, 3, 6, 10, 12, 16, 21, 26, 29, 31, 34, 38, 42].map(
                      (x, i) => (
                        <rect
                          key={x}
                          x={x}
                          width={i % 3 === 0 ? 2.5 : 1.2}
                          height="16"
                        />
                      ),
                    )}
                  </g>
                </g>
                {[12, 392].map((x) => (
                  <path
                    key={x}
                    d={"M" + x + " 5h25"}
                    stroke="#ffe59a"
                    strokeDasharray="5 3"
                    strokeWidth="4"
                  />
                ))}
              </g>
              <g transform="matrix(1 -.5 0 1 430 92.45)">
                <rect width="176" height="145" fill={fill("edge" + n)} />
                <use href={"#" + id + "door"} />
                <use x="88" href={"#" + id + "door"} />
                <path
                  d="M1 0v144M175 0v144"
                  stroke="#fff"
                  strokeOpacity=".34"
                  strokeWidth="2"
                />
                <rect x="122" y="42" width="22" height="15" fill="#f3c85a" />
                <path
                  d="M124 47h17m-17 3h12"
                  stroke="#524127"
                  strokeWidth="1.5"
                />
                {[
                  [0, 0],
                  [165, 0],
                  [0, 134],
                  [165, 134],
                ].map(([x, y]) => (
                  <use key={x + "-" + y} x={x} y={y} href={"#" + id + "lock"} />
                ))}
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
