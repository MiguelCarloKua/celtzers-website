import { Books, CAST, DigestCard, Hand, Head, Lens, Limb, Shoe } from "./parts";

const WORDS = ["58 9 86 9 34 9 112 9 47 9", "92 9 40 9 71 9 26 9 88 9", "36 9 104 9 62 9 79 9 30 9", "74 9 51 9 95 9 42 9 63 9", "110 9 33 9 57 9 84 9 45 9", "49 9 90 9 28 9 66 9 99 9"];
/** A curve that runs the length of the long decision, `dy` below its top edge. */
const wave = (dy: number) => `M206 ${150 + dy}C320 ${126 + dy} 420 ${168 + dy} 540 ${152 + dy}S760 ${128 + dy} 862 ${150 + dy}`;

function Pillars() {
  return (
    <g fill="#47398a">
      <path d="M330 78L640 14L950 78V96H330Z" />
      {[356, 456, 556, 688, 788, 888].map((x) => (
        <rect key={x} x={x} y="104" width="36" height="226" />
      ))}
      <path d="M310 330h660v15H310zM290 345h700v15H290z" />
    </g>
  );
}

function Everyone() {
  const { tala, isko, amira, attorney } = CAST;
  return (
    <>
      <circle cx="140" cy="208" r="132" fill="#47398a" />
      <circle cx="1130" cy="196" r="146" fill="#47398a" />
      <Pillars />

      {/* Looks over the top of the paper with a magnifying glass */}
      <g>
        <Limb d="M505 262V340M555 262V340" color="#2b1d4e" w={28} />
        <Shoe x={500} y={358} flip color="#f3efff" />
        <Shoe x={560} y={358} color="#f3efff" />
        <path d="M488 270V152C488 122 508 112 530 112S572 122 572 152V270Z" fill="#ef7d63" />
        <Limb d="M498 138C470 156 462 160 458 172" color="#d9654b" w={23} />
        <Head x={530} y={76} who={isko} look={7} down={6} tilt={6} />
      </g>

      {/* The long decision. Its words keep moving, because it keeps going. */}
      <path d={`${wave(0)}L862 274C760 252 660 292 540 276S320 250 206 274Z`} fill="#fff" />
      <g fill="none" stroke="#bdb3dd" strokeWidth="6.500">
        {WORDS.map((dash, i) => (
          <path key={i} d={wave(20 + i * 17)} strokeDasharray={dash} className="words" style={{ animationDuration: `${52 + i * 5}s` }} />
        ))}
      </g>
      <path d="M206 150C200 190 200 236 206 274" stroke="#cfc7ea" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M862 150C868 190 868 236 862 274" stroke="#cfc7ea" strokeWidth="9" strokeLinecap="round" fill="none" />
      <Hand x={458} y={156} skin={isko.skin} />
      <g className="search">
        <Limb d="M562 140C592 150 596 176 610 224" color="#d9654b" w={23} />
        <Lens x={660} y={196} skin={isko.skin} />
      </g>

      {/* Reads from a pile of books */}
      <g>
        <Books x={62} y={360} colors={["#ef7d63", "#8f7ae0", "#f3efff", "#d9654b"]} />
        <Limb d="M122 240C160 236 188 240 190 258V338" color="#1f1438" w={29} />
        <Limb d="M116 242C150 244 162 250 162 268V338" color="#2b1d4e" w={29} />
        <Shoe x={162} y={360} color="#f3efff" />
        <Shoe x={194} y={358} color="#f3efff" />
        <path d="M84 254C80 214 80 178 92 160C102 146 142 146 152 160C160 178 156 220 154 254Z" fill="#f3efff" />
        <Head x={122} y={116} who={tala} look={8} down={4} tilt={4} />
        <Limb d="M106 172C112 206 140 214 198 208" color="#dcd3f5" w={22} />
        <Hand x={203} y={207} skin={tala.skin} />
      </g>

      {/* Holds the other end */}
      <g>
        <path d="M896 160C880 190 868 300 874 348H966C972 300 958 190 942 160Z" fill="#8f7ae0" />
        <path d="M920 210V348" stroke="#7c66d3" strokeWidth="4" />
        <Shoe x={898} y={360} flip color="#1a1030" />
        <Shoe x={936} y={360} color="#1a1030" />
        <Head x={919} y={112} who={amira} look={-7} down={2} tilt={-3} />
        <Limb d="M900 174C894 200 886 206 868 208" color="#7c66d3" w={22} />
        <Hand x={864} y={208} skin={amira.skin} />
        <Limb d="M940 174C952 206 960 216 974 220" color="#a08ce9" w={22} />
      </g>

      {/* Gets the short version */}
      <g>
        <Limb d="M1146 268V336M1180 268V336" color="#1a1030" w={30} />
        <Shoe x={1138} y={360} flip color="#ef7d63" />
        <Shoe x={1186} y={360} color="#ef7d63" />
        <path d="M1122 284C1116 226 1118 180 1130 162C1142 146 1184 146 1196 162C1208 180 1210 226 1204 284Z" fill="#f7f4ff" />
        <path d="M1150 151L1163 172L1176 151Z" fill={attorney.skin} />
        <path d="M1163 172V284M1146 190v72M1180 190v72" stroke="#d6cdf0" strokeWidth="3" />
        <path d="M1150 151l13 21l-11 8l-8 -26ZM1176 151l-13 21l11 8l8 -26Z" fill="#e6e0f6" />
        <Head x={1163} y={110} who={attorney} look={-7} down={2} mouth="open" />
        <Limb d="M1194 176C1218 214 1210 240 1190 254" color="#e6e0f6" w={23} />
        <Hand x={1186} y={257} skin={attorney.skin} />
      </g>
      <g className="float">
        <DigestCard x={972} y={152} w={132} tilt={-4} />
        <Hand x={977} y={222} skin={amira.skin} r={10} />
        <Limb d="M1134 178C1124 206 1116 214 1106 216" color="#e6e0f6" w={23} />
        <Hand x={1101} y={217} skin={attorney.skin} />
      </g>
    </>
  );
}

/** Four people work through a very long decision and come out with a short digest. */
export function LongRead() {
  return (
    <div aria-hidden="true" className="pointer-events-none -mx-5 select-none md:mx-0">
      <svg viewBox="0 0 1290 360" className="hidden w-full md:block"><Everyone /></svg>
      <svg viewBox="820 30 430 330" className="mx-auto block w-full max-w-lg md:hidden"><Everyone /></svg>
    </div>
  );
}

/** At the desk while a digest is made. `done` counts the finished steps, from 0 to 5. */
export function AtDesk({ done }: { done: number }) {
  const { isko } = CAST;
  const finished = done >= 5;
  return (
    <svg viewBox="0 0 400 236" className="w-full" aria-hidden="true">
      <circle cx="205" cy="128" r="108" fill="#e6e0f6" />
      <path d="M154 206V146C154 116 174 106 200 106S246 116 246 146V206Z" fill="#ef7d63" />
      <Head x={200} y={70} who={isko} look={finished ? 0 : done < 2 ? -8 : 8} down={finished ? 0 : 7} mouth={finished ? "open" : "smile"} />
      <rect x="18" y="200" width="364" height="13" rx="6" fill="#31255e" />
      <path d="M48 213v23M352 213v23" stroke="#31255e" strokeWidth="12" />
      {/* The decision gets smaller as it is read */}
      {Array.from({ length: Math.max(1, 6 - done) }, (_, i) => (
        <g key={i} transform={`translate(${44 + (i % 2) * 5} ${186 - i * 13})`}>
          <rect width="78" height="12" rx="2" fill={i % 2 ? "#fff" : "#f0edfa"} stroke="#bdb3dd" strokeWidth="1.500" />
          <path d="M9 6h42" stroke="#bdb3dd" strokeWidth="2.500" strokeLinecap="round" />
        </g>
      ))}
      <g style={{ transition: "transform .6s", transform: finished ? "translate(-8px,-34px)" : "none" }}>
        <DigestCard x={272} y={98} w={98} shown={Math.max(0, done - 2)} tick={finished} />
      </g>
      {finished ? (
        <>
          <Limb d="M166 138C138 126 128 104 124 84" color="#d9654b" w={21} />
          <Hand x={123} y={76} skin={isko.skin} />
          <Limb d="M236 138C250 146 256 140 264 128" color="#d9654b" w={21} />
          <Hand x={268} y={124} skin={isko.skin} />
        </>
      ) : (
        <>
          <Limb d="M166 142C146 164 142 180 128 186" color="#d9654b" w={21} />
          <Hand x={124} y={186} skin={isko.skin} />
          <g className={done >= 2 ? "write" : ""}>
            <Limb d="M236 142C254 164 260 172 276 168" color="#d9654b" w={21} />
            <Hand x={281} y={166} skin={isko.skin} />
            <path d="M277 176l19 -29" stroke="#1a1030" strokeWidth="6" strokeLinecap="round" />
          </g>
        </>
      )}
    </svg>
  );
}

/** For an empty shelf of digests. */
export function OpenBook() {
  const { tala } = CAST;
  return (
    <svg viewBox="20 40 260 322" className="w-full max-w-[230px]" aria-hidden="true">
      <circle cx="146" cy="216" r="124" fill="#f0edfa" />
      <Books x={62} y={360} colors={["#ef7d63", "#8f7ae0", "#cfc7ea", "#d9654b"]} />
      <Limb d="M122 240C160 236 188 240 190 258V338" color="#1f1438" w={29} />
      <Limb d="M116 242C150 244 162 250 162 268V338" color="#31255e" w={29} />
      <Shoe x={162} y={360} />
      <Shoe x={194} y={358} />
      <path d="M84 254C80 214 80 178 92 160C102 146 142 146 152 160C160 178 156 220 154 254Z" fill="#8f7ae0" />
      <Head x={122} y={116} who={tala} look={7} down={6} tilt={6} />
      <path d="M150 190L190 200L234 182V228L192 246L152 234Z" fill="#31255e" />
      <path d="M156 186L190 196V238L156 228ZM190 196L228 180V222L190 238Z" fill="#fff" />
      <path d="M163 198l20 6M163 208l20 6M163 218l14 4M198 204l22 -9M198 214l22 -9M198 224l14 -6" stroke="#cfc7ea" strokeWidth="3.500" strokeLinecap="round" />
      <Limb d="M106 172C112 206 130 218 152 216" color="#7c66d3" w={22} />
      <Hand x={157} y={215} skin={tala.skin} />
    </svg>
  );
}

/** For a link that leads nowhere. */
export function LostPage() {
  const { attorney } = CAST;
  return (
    <svg viewBox="0 0 320 250" className="mx-auto w-full max-w-[300px]" aria-hidden="true">
      <circle cx="150" cy="136" r="110" fill="#ded6f3" />
      <path d="M84 250V178C84 144 106 132 134 132S184 144 184 178V250Z" fill="#fff" />
      <path d="M121 133L134 156L147 133Z" fill={attorney.skin} />
      <path d="M134 156V250M115 172V250M153 172V250" stroke="#d6cdf0" strokeWidth="3" />
      <Head x={134} y={90} who={attorney} look={9} down={3} tilt={7} mouth="flat" />
      <g transform="rotate(5 240 150)">
        <path d="M194 86H284V196L268 188L254 200L238 189L222 201L208 190L194 198Z" fill="#fff" stroke="#8b7dbd" strokeWidth="2.500" />
        <text x="239" y="160" textAnchor="middle" fontSize="54" fontWeight="700" fill="#ef7d63" fontFamily="var(--font-public), Arial, sans-serif">?</text>
      </g>
      <Limb d="M174 172C186 200 192 196 198 178" color="#f0edfa" w={24} />
      <Hand x={200} y={172} skin={attorney.skin} />
      <Limb d="M96 172C70 158 76 130 100 118" color="#f0edfa" w={24} />
      <Hand x={105} y={113} skin={attorney.skin} />
    </svg>
  );
}

/** Three people studying at one table. */
export function StudyTable() {
  const { tala, amira, dean } = CAST;
  return (
    <svg viewBox="0 0 560 300" className="w-full" aria-hidden="true">
      <path d="M40 300C20 120 130 40 280 40S540 120 520 300Z" fill="#f0edfa" />
      <path d="M96 240V172C96 142 116 132 142 132S188 142 188 172V240Z" fill="#ef7d63" />
      <Head x={142} y={92} who={tala} look={8} down={4} tilt={5} />
      <path d="M232 240V160C232 128 254 118 282 118S332 128 332 160V240Z" fill="#8f7ae0" />
      <Head x={282} y={78} who={amira} look={0} mouth="open" />
      <path d="M374 240V172C374 142 394 132 420 132S466 142 466 172V240Z" fill="#31255e" />
      <Head x={420} y={92} who={{ ...dean, tone: "#6d5b52" }} look={-8} down={3} tilt={-5} />
      <Books x={40} y={226} w={72} colors={["#8f7ae0", "#31255e"]} />
      <g>
        <path d="M352 226l12 -66h96l-12 66z" fill="#cfc7ea" />
        <circle cx="406" cy="193" r="7" fill="#fff" />
      </g>
      <Limb d="M108 168C100 196 118 214 150 214" color="#d9654b" w={21} />
      <Limb d="M178 168C192 196 184 212 172 214" color="#d9654b" w={21} />
      <path d="M150 205l58 -6l6 24h-68z" fill="#fff" stroke="#cfc7ea" strokeWidth="2" />
      <path d="M161 211l36 -4M162 217l38 -3" stroke="#bdb3dd" strokeWidth="3" strokeLinecap="round" />
      <Hand x={155} y={213} skin={tala.skin} />
      <Limb d="M246 158C234 190 240 204 256 212" color="#7c66d3" w={21} />
      <Hand x={262} y={213} skin={amira.skin} />
      <Limb d="M320 156C342 146 344 128 340 110" color="#a08ce9" w={21} />
      <Hand x={339} y={103} skin={amira.skin} />
      <rect x="20" y="224" width="520" height="15" rx="7" fill="#523f9e" />
      <path d="M64 239v61M496 239v61" stroke="#523f9e" strokeWidth="14" />
    </svg>
  );
}
