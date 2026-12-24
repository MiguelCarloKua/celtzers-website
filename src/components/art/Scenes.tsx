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
        <Limb d="M122 240C160 236 188 240 190 258V338" color="var(--art-leg)" w={29} />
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
      <circle cx="205" cy="128" r="108" className="fill-[var(--art-back)]" />
      <path d="M154 206V146C154 116 174 106 200 106S246 116 246 146V206Z" fill="#ef7d63" />
      <Head x={200} y={70} who={isko} look={finished ? 0 : done < 2 ? -8 : 8} down={finished ? 0 : 7} mouth={finished ? "open" : "smile"} />
      <rect x="18" y="200" width="364" height="13" rx="6" className="fill-[var(--art-desk)]" />
      <path d="M48 213v23M352 213v23" className="stroke-[var(--art-desk)]" strokeWidth="12" />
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
      <circle cx="146" cy="216" r="124" className="fill-[var(--art-back)]" />
      <Books x={62} y={360} colors={["#ef7d63", "#8f7ae0", "#cfc7ea", "#d9654b"]} />
      <Limb d="M122 240C160 236 188 240 190 258V338" color="#1f1438" w={29} />
      <Limb d="M116 242C150 244 162 250 162 268V338" color="var(--art-suit)" w={29} />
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
      <circle cx="150" cy="136" r="110" className="fill-[var(--art-deep)]" />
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
      <path d="M40 300C20 120 130 40 280 40S540 120 520 300Z" className="fill-[var(--art-back)]" />
      <path d="M96 240V172C96 142 116 132 142 132S188 142 188 172V240Z" fill="#ef7d63" />
      <Head x={142} y={92} who={tala} look={8} down={4} tilt={5} />
      <path d="M232 240V160C232 128 254 118 282 118S332 128 332 160V240Z" fill="#8f7ae0" />
      <Head x={282} y={78} who={amira} look={0} mouth="open" />
      <path d="M374 240V172C374 142 394 132 420 132S466 142 466 172V240Z" className="fill-[var(--art-suit)]" />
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

/** A student answers while the professor listens. */
export function Recite({ className = "w-full" }: { className?: string }) {
  const { tala, dean } = CAST;
  return (
    <svg viewBox="0 0 460 300" className={className} aria-hidden="true">
      <path d="M20 300C6 130 96 46 230 46S454 130 440 300Z" className="fill-[var(--art-back)]" />
      {/* The student stands with the digest in one hand */}
      <Limb d="M116 222V276M148 222V276" color="var(--art-leg)" w={26} />
      <Shoe x={110} y={298} flip color="#ef7d63" />
      <Shoe x={150} y={298} color="#ef7d63" />
      <path d="M92 236C86 186 88 156 100 142C112 130 152 130 164 142C176 156 178 186 172 236Z" fill="#8f7ae0" />
      <Head x={132} y={98} who={tala} look={8} mouth="open" />
      <Limb d="M104 158C82 186 86 208 104 214" color="#7c66d3" w={21} />
      <g className="float">
        <path d="M94 192h52v40H94z" fill="#fff" stroke="#cfc7ea" strokeWidth="2" />
        <path d="M94 192h52v7H94z" fill="#ef7d63" />
        <path d="M102 209h34M102 218h24" stroke="#bdb3dd" strokeWidth="4" strokeLinecap="round" />
        <Hand x={108} y={216} skin={tala.skin} r={10} />
      </g>
      <Limb d="M160 158C182 170 192 158 202 138" color="#a08ce9" w={21} />
      <Hand x={205} y={132} skin={tala.skin} />
      {/* What she says */}
      <g className="float">
        <path d="M196 52h86a13 13 0 0 1 13 13v34a13 13 0 0 1-13 13h-58l-24 15 5-15h-9a13 13 0 0 1-13-13V65a13 13 0 0 1 13-13z" fill="#fff" />
        <path d="M202 72h72M202 85h50" stroke="#f6a48f" strokeWidth="6" strokeLinecap="round" />
      </g>
      {/* The professor */}
      <path d="M302 240V176C302 146 322 136 350 136S398 146 398 176V240Z" className="fill-[var(--art-suit)]" />
      <path d="M338 137L350 158L362 137Z" fill="#fff" />
      <Head x={350} y={94} who={{ ...dean, tone: "#8d8299" }} look={-9} down={2} tilt={-4} />
      <rect x="276" y="222" width="152" height="13" rx="6" fill="#d9654b" />
      <path d="M288 235h128v65H288z" fill="#ef7d63" />
      <Limb d="M318 172C306 194 312 206 326 212" color="var(--art-suit)" w={21} />
      <Hand x={331} y={213} skin={dean.skin} />
      <Limb d="M384 172C396 190 388 176 374 134" color="#523f9e" w={21} />
      <Hand x={371} y={127} skin={dean.skin} />
    </svg>
  );
}

/** Two friends test each other with cards. */
export function CardTable({ className = "w-full" }: { className?: string }) {
  const { isko, amira } = CAST;
  return (
    <svg viewBox="0 0 440 270" className={className} aria-hidden="true">
      <path d="M16 270C4 110 92 34 220 34S436 110 424 270Z" className="fill-[var(--art-back)]" />
      <path d="M72 224V158C72 128 92 118 118 118S164 128 164 158V224Z" fill="#ef7d63" />
      <Head x={118} y={78} who={isko} look={8} down={3} tilt={5} />
      <path d="M278 224V152C278 120 300 110 328 110S378 120 378 152V224Z" fill="#8f7ae0" />
      <Head x={328} y={72} who={amira} look={-8} mouth="open" />
      <Limb d="M84 154C70 188 84 204 108 206" color="#d9654b" w={21} />
      <Hand x={114} y={206} skin={isko.skin} />
      <Limb d="M154 154C176 166 180 156 190 144" color="#d9654b" w={21} />
      <Limb d="M292 150C268 168 262 160 250 146" color="#7c66d3" w={21} />
      <g className="float">
        <g transform="rotate(-6 220 118)">
          <rect x="188" y="84" width="66" height="84" rx="7" fill="#1a1030" opacity=".2" />
          <rect x="185" y="80" width="66" height="84" rx="7" fill="#fff" />
          <rect x="185" y="80" width="66" height="8" rx="4" fill="#ef7d63" />
          <path d="M197 104h42M197 117h30M197 130h38" stroke="#bdb3dd" strokeWidth="5" strokeLinecap="round" />
        </g>
        <Hand x={191} y={140} skin={isko.skin} />
      </g>
      <Hand x={248} y={143} skin={amira.skin} />
      <Limb d="M366 150C384 186 370 202 348 206" color="#a08ce9" w={21} />
      <Hand x={342} y={206} skin={amira.skin} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={266 - i * 2} y={203 - i * 5} width="52" height="8" rx="2" fill={i === 1 ? "#f6a48f" : "#fff"} stroke="#bdb3dd" strokeWidth="1.500" />
      ))}
      <rect x="24" y="211" width="392" height="14" rx="7" fill="#523f9e" />
      <path d="M62 225v45M378 225v45" stroke="#523f9e" strokeWidth="13" />
    </svg>
  );
}

/** Nothing left to do. */
export function Rested({ className = "w-full" }: { className?: string }) {
  const { isko } = CAST;
  return (
    <svg viewBox="0 0 340 260" className={className} aria-hidden="true">
      <circle cx="168" cy="140" r="116" className="fill-[var(--art-back)]" />
      <path d="M92 118C80 118 74 130 76 146L88 236H222L212 214H112L104 142C102 126 100 118 92 118Z" fill="#8f7ae0" />
      <path d="M112 216C104 172 106 146 122 136C136 128 164 132 172 146C180 164 180 190 178 216Z" fill="#ef7d63" />
      <Head x={142} y={94} who={isko} look={5} tilt={-7} />
      <Limb d="M150 212C190 200 214 204 224 214V240" color="var(--art-suit)" w={27} />
      <Limb d="M160 216C206 206 250 206 266 212" color="var(--art-leg)" w={27} />
      <path d="M276 196l14 2l-3 28h-14z" fill="#fff" />
      <Shoe x={226} y={256} color="#1a1030" />
      <Limb d="M168 152C190 168 196 168 206 152" color="#d9654b" w={21} />
      <g className="float">
        <path d="M200 122h30v24a9 9 0 0 1-9 9h-12a9 9 0 0 1-9-9z" fill="#fff" stroke="#8b7dbd" strokeWidth="2.500" />
        <path d="M230 129h6a6 6 0 0 1 0 13h-6" fill="none" stroke="#8b7dbd" strokeWidth="3.500" />
        <path d="M208 114q-4 -6 1 -12M221 114q-4 -6 1 -12" fill="none" stroke="#b9a8f5" strokeWidth="3" strokeLinecap="round" />
      </g>
      <Hand x={206} y={149} skin={isko.skin} />
      <Books x={20} y={256} w={64} colors={["#523f9e", "#ef7d63"]} />
    </svg>
  );
}

/** Loose digests become one bound reviewer. */
export function Binder({ className = "w-full" }: { className?: string }) {
  const { amira } = CAST;
  return (
    <svg viewBox="0 0 400 260" className={className} aria-hidden="true">
      <path d="M22 260C8 116 84 34 200 34S392 116 378 260Z" className="fill-[var(--art-back)]" />
      <path d="M150 222V146C150 114 172 104 200 104S250 114 250 146V222Z" fill="#8f7ae0" />
      <Head x={200} y={66} who={amira} look={6} down={6} tilt={4} />
      {/* Loose pages on the left */}
      {[-14, 6, -4].map((turn, i) => (
        <g key={i} transform={`translate(${52 + i * 14} ${140 + i * 10}) rotate(${turn})`}>
          <rect width="50" height="62" rx="4" fill="#fff" stroke="#bdb3dd" strokeWidth="1.500" />
          <rect width="50" height="6" rx="3" fill="#ef7d63" />
          <path d="M9 20h30M9 30h22M9 40h28" stroke="#cfc7ea" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      {/* The bound one on the right */}
      <g className="float">
        <path d="M262 118h78a6 6 0 0 1 6 6v84a6 6 0 0 1-6 6h-78z" fill="#d9654b" />
        <path d="M268 124h70v84h-70z" fill="#fff" />
        <path d="M256 114h72a6 6 0 0 1 6 6v84a6 6 0 0 1-6 6h-72z" fill="#ef7d63" />
        <path d="M256 114h11v96h-11z" fill="#d9654b" />
        <path d="M280 140h40M280 154h28" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      </g>
      <Limb d="M162 146C140 172 138 190 126 194" color="#7c66d3" w={21} />
      <Hand x={121} y={194} skin={amira.skin} />
      <Limb d="M238 146C250 172 254 180 262 184" color="#a08ce9" w={21} />
      <Hand x={267} y={186} skin={amira.skin} />
      <rect x="30" y="214" width="340" height="14" rx="7" className="fill-[var(--art-desk)]" />
      <path d="M62 228v32M338 228v32" className="stroke-[var(--art-desk)]" strokeWidth="13" />
    </svg>
  );
}

/** A cart of long decisions waits its turn. */
export function Cart({ className = "w-full" }: { className?: string }) {
  const { attorney } = CAST;
  return (
    <svg viewBox="0 0 420 270" className={className} aria-hidden="true">
      <path d="M14 262C4 116 88 40 210 40S416 116 406 262Z" className="fill-[var(--art-back)]" />
      <Limb d="M104 182C104 210 88 226 80 244" color="var(--art-leg)" w={27} />
      <Limb d="M124 182C130 210 140 224 142 244" color="var(--art-suit)" w={27} />
      <Shoe x={74} y={260} color="#ef7d63" />
      <Shoe x={140} y={260} color="#ef7d63" />
      <path d="M86 196C80 156 84 130 96 118C108 106 140 108 148 122C154 142 148 172 146 196Z" fill="#fff" stroke="#d6cdf0" strokeWidth="2" />
      <Head x={126} y={76} who={attorney} look={9} tilt={6} />
      <Limb d="M122 134C146 158 166 160 184 156" color="#e6e0f6" w={22} />
      <path d="M190 140v84h170" fill="none" className="stroke-[var(--art-desk)]" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <Hand x={189} y={155} skin={attorney.skin} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} transform={`translate(${208 + [0, 8, 3, 10, 2, 7][i]} ${200 - i * 19})`}>
          <rect width={[132, 120, 128, 116, 126, 112][i]} height="18" rx="4" fill={["#8f7ae0", "#fff", "#ef7d63", "#fff", "#cfc7ea", "#fff"][i]} stroke="#8b7dbd" strokeWidth="1.500" />
          <path d="M14 9h52" stroke={i % 2 ? "#cfc7ea" : "#fff"} strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      {[222, 334].map((x) => (
        <g key={x}>
          <circle cx={x} cy="246" r="15" fill="#1a1030" />
          <circle cx={x} cy="246" r="5" fill="#fff" />
        </g>
      ))}
    </svg>
  );
}
