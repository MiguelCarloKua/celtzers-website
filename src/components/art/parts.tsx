// The drawing kit: a small cast built from the same heads, arms and legs, so everyone looks like they belong together.
type Hair = "long" | "bun" | "short" | "curly" | "hijab" | "side";
export interface Look {
  skin: string;
  hair: Hair;
  tone: string;
  glasses?: boolean;
}

// Made-up people. None of them is drawn after anyone real.
export const CAST = {
  tala: { skin: "#d99a6c", hair: "long", tone: "#2a1a3d" },
  isko: { skin: "#b9764a", hair: "curly", tone: "#221433", glasses: true },
  amira: { skin: "#e0a77b", hair: "hijab", tone: "#f3b6a2" },
  attorney: { skin: "#c78655", hair: "side", tone: "#231536" },
  dean: { skin: "#d49a70", hair: "bun", tone: "#cfc7ea" },
} satisfies Record<string, Look>;

/** An arm or a leg: one thick round line. */
export const Limb = ({ d, color, w = 24 }: { d: string; color: string; w?: number }) => (
  <path d={d} fill="none" style={{ stroke: color }} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

/** `look` moves the face left or right, `down` makes them look down. */
export function Head({ x, y, who, look = 0, down = 0, tilt = 0, mouth = "smile", scale = 1 }: { x: number; y: number; who: Look; look?: number; down?: number; tilt?: number; mouth?: "smile" | "open" | "flat"; scale?: number }) {
  const { skin, hair, tone, glasses } = who;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale})`}>
      <g className="nod">
        {hair === "long" && <path d="M-31 -6C-33 -44 33 -44 31 -6C31 14 37 30 33 44C18 52 -18 52 -33 44C-37 30 -31 14 -31 -6Z" fill={tone} />}
        {hair === "bun" && <circle cx={-look * 0.4} cy="-40" r="14" fill={tone} />}
        {hair === "hijab" && <path d="M-33 -4C-35 -46 35 -46 33 -4C33 14 40 32 40 46C22 60 -22 60 -40 46C-40 32 -33 14 -33 -4Z" fill={tone} />}
        <path d="M-11 18h22v26h-22z" fill={skin} />
        <path d="M-11 27C-4 34 6 33 11 27V21H-11Z" fill="#000" opacity=".14" />
        {hair !== "hijab" && hair !== "long" && <circle cx={look > 0 ? -26 : 26} cy="3" r="6.500" fill={skin} />}
        <path d="M-26 -6C-26 -36 26 -36 26 -6C26 18 14 31 0 31C-14 31 -26 18 -26 -6Z" fill={skin} />
        <g transform={`translate(${look} ${down})`}>
          <g className="blink">
            <circle cx="-9.500" cy="1" r="2.900" fill="#1a1030" />
            <circle cx="9.500" cy="1" r="2.900" fill="#1a1030" />
          </g>
          <path d="M-14 -8q4.500 -3.500 9 -1M5 -9q4.500 -2.500 9 1" fill="none" stroke="#1a1030" strokeWidth="2.200" strokeLinecap="round" opacity=".8" />
          <path d={look < 0 ? "M0 3q-4 6 1 7" : "M0 3q4 6 -1 7"} fill="none" stroke="#1a1030" strokeWidth="1.900" strokeLinecap="round" opacity=".45" />
          <circle cx="-15" cy="11" r="4.500" fill="#e8674f" opacity=".32" />
          <circle cx="15" cy="11" r="4.500" fill="#e8674f" opacity=".32" />
          {mouth === "smile" && <path d="M-7 15.500q7 7 14 0" fill="none" stroke="#1a1030" strokeWidth="2.300" strokeLinecap="round" />}
          {mouth === "flat" && <path d="M-5 18q5 -3 10 0" fill="none" stroke="#1a1030" strokeWidth="2.300" strokeLinecap="round" />}
          {mouth === "open" && <path d="M-7 14h14q-1 9 -7 9t-7 -9Z" fill="#7a1f35" />}
          {glasses && (
            <g fill="#fff" fillOpacity=".18" stroke="#1a1030" strokeWidth="2.200">
              <circle cx="-10" cy="1" r="8" />
              <circle cx="10" cy="1" r="8" />
              <path d="M-2 0q2 -2 4 0" fill="none" />
            </g>
          )}
        </g>
        {hair === "long" && <path d="M-30 6C-34 -42 34 -46 30 6C25 -8 17 -17 4 -19C-4 -11 -22 -10 -30 6Z" fill={tone} />}
        {hair === "bun" && <path d="M-28 -2C-33 -40 33 -40 28 -2C22 -15 12 -20 0 -20C-12 -20 -22 -15 -28 -2Z" fill={tone} />}
        {hair === "short" && <path d="M-28 -2C-34 -42 34 -42 28 -2C25 -12 20 -17 14 -19H-14C-20 -17 -25 -12 -28 -2Z" fill={tone} />}
        {hair === "side" && <path d="M-28 -1C-36 -40 12 -50 25 -28C31 -22 30 -10 28 -1C26 -10 22 -16 16 -18C2 -14 -12 -16 -18 -20C-23 -15 -26 -9 -28 -1Z" fill={tone} />}
        {hair === "curly" && <path d="M-27 -2C-39 -8 -35 -24 -26 -25C-27 -38 -11 -44 -4 -37C4 -46 21 -41 22 -30C35 -29 37 -9 27 -2C27 -10 22 -17 15 -16C8 -12 1 -18 -3 -16C-11 -12 -22 -16 -27 -2Z" fill={tone} />}
        {hair === "hijab" && <path fillRule="evenodd" d="M-33 -4C-35 -46 35 -46 33 -4C33 22 18 40 0 40C-18 40 -33 22 -33 -4ZM-23 -3C-23 17 -12 28 0 28C12 28 23 17 23 -3C23 -27 -23 -27 -23 -3Z" fill={tone} />}
      </g>
    </g>
  );
}

export const Hand = ({ x, y, skin, r = 11 }: { x: number; y: number; skin: string; r?: number }) => <circle cx={x} cy={y} r={r} fill={skin} />;

export const Shoe = ({ x, y, flip = false, color = "#1a1030" }: { x: number; y: number; flip?: boolean; color?: string }) => (
  <path transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} d="M-13 0V-13H9C12 -6 24 -7 26 0Z" style={{ fill: color }} />
);

/** The three lines a digest starts with. `shown` is how many are filled in. */
export function DigestCard({ x, y, w = 150, tilt = 0, shown = 3, tick = true }: { x: number; y: number; w?: number; tilt?: number; shown?: number; tick?: boolean }) {
  const k = w / 150;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${k})`}>
      <rect x="4" y="6" width="150" height="152" rx="9" fill="#1a1030" opacity=".22" />
      <rect width="150" height="152" rx="9" fill="#fff" />
      <rect width="150" height="9" rx="4" fill="#ef7d63" />
      {["Issue", "Ruling", "Reason"].map((name, i) => (
        <g key={name} transform={`translate(16 ${34 + i * 42})`} opacity={i < shown ? 1 : 0.22} style={{ transition: "opacity .5s" }}>
          <text fontSize="14" fontWeight="700" fill="#31255e" fontFamily="var(--font-public), Arial, sans-serif">{name}</text>
          <path d={`M2 11h${[112, 96, 116][i]}M2 21h${[70, 104, 52][i]}`} stroke={i === 1 ? "#f6a48f" : "#cfc7ea"} strokeWidth="5" strokeLinecap="round" />
        </g>
      ))}
      {tick && (
        <g className="stamp">
          <circle cx="146" cy="146" r="19" fill="#ef7d63" />
          <path d="M137 146l6.500 6.500 12 -13" fill="none" stroke="#1a1030" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

export const Books = ({ x, y, colors, w = 130 }: { x: number; y: number; colors: string[]; w?: number }) => (
  <g>
    {colors.map((c, i) => {
      const dx = [0, 9, -5, 5][i % 4], width = w - [0, 14, 4, 20][i % 4];
      return (
        <g key={i} transform={`translate(${x + dx} ${y - (i + 1) * 27})`}>
          <rect width={width} height="26" rx="4" fill={c} />
          <path d={`M${width - 9} 5h9v16h-9z`} fill="#fff" opacity=".85" />
          <path d="M16 0v26M24 0v26" stroke="#fff" strokeWidth="3" opacity=".35" />
        </g>
      );
    })}
  </g>
);

export const Lens = ({ x, y, skin }: { x: number; y: number; skin: string }) => (
  <g>
    <path d={`M${x - 22} ${y + 25}l-26 30`} stroke="#1a1030" strokeWidth="11" strokeLinecap="round" />
    <Hand x={x - 41} y={y + 47} skin={skin} r={12} />
    <circle cx={x} cy={y} r="35" fill="#fff" />
    <path d={`M${x - 21} ${y - 9}h42M${x - 26} ${y + 6}h48`} stroke="#f6a48f" strokeWidth="9" strokeLinecap="round" />
    <path d={`M${x - 14} ${y + 20}h26`} stroke="#8b7dbd" strokeWidth="7" strokeLinecap="round" />
    <circle cx={x} cy={y} r="35" fill="none" stroke="#1a1030" strokeWidth="7" />
    <path d={`M${x - 20} ${y - 19}q8 -10 20 -10`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".9" />
  </g>
);
