"use client";

/** Drawings for exam items: the house (task 10), the family tree (task 11), a clock, picture icons. */

const stroke = "var(--ink-3)";

export function HouseDrawing() {
  return (
    <svg viewBox="0 0 400 260" className="block h-auto w-full" aria-hidden>
      {/* ground + garden */}
      <rect x="0" y="230" width="400" height="30" rx="6" fill="var(--green)" opacity="0.18" />
      <rect x="352" y="186" width="9" height="46" rx="2" fill="#8b5a2b" />
      <circle cx="356" cy="176" r="18" fill="var(--green)" opacity="0.85" />
      <circle cx="342" cy="188" r="12" fill="var(--green)" opacity="0.7" />
      <circle cx="371" cy="188" r="12" fill="var(--green)" opacity="0.7" />
      <ellipse cx="322" cy="228" rx="12" ry="6" fill="var(--green)" opacity="0.6" />
      <circle cx="318" cy="226" r="2" fill="#ff5c8a" />
      <circle cx="326" cy="227" r="2" fill="var(--amber)" />

      {/* roof */}
      <polygon points="48,92 180,32 312,92" fill="var(--surface-2)" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      <line x1="100" y1="80" x2="260" y2="80" stroke={stroke} strokeWidth="0.8" opacity="0.5" />
      <path d="M120 58v-14M114 46h12M116 50h8" stroke={stroke} strokeWidth="1.5" />

      {/* walls */}
      <rect x="60" y="92" width="240" height="138" fill="var(--surface)" stroke={stroke} strokeWidth="2" />
      <line x1="60" y1="160" x2="300" y2="160" stroke={stroke} strokeWidth="2" />
      <line x1="200" y1="92" x2="200" y2="160" stroke={stroke} strokeWidth="2" />
      <line x1="180" y1="160" x2="180" y2="230" stroke={stroke} strokeWidth="2" />

      {/* bedroom: wardrobe, window, mirror, bed */}
      <rect x="68" y="102" width="30" height="54" rx="2" fill="var(--amber)" opacity="0.45" stroke={stroke} />
      <line x1="83" y1="102" x2="83" y2="156" stroke={stroke} />
      <rect x="111" y="102" width="30" height="22" fill="var(--blue)" opacity="0.25" stroke={stroke} />
      <path d="M126 102v22M111 113h30" stroke={stroke} />
      <ellipse cx="168" cy="118" rx="9" ry="15" fill="var(--blue)" opacity="0.15" stroke={stroke} />
      <rect x="104" y="141" width="56" height="13" rx="2" fill="var(--purple)" opacity="0.25" stroke={stroke} />
      <rect x="104" y="134" width="5" height="22" rx="1" fill={stroke} />
      <rect x="111" y="137" width="14" height="5" rx="2" fill="var(--surface)" stroke={stroke} strokeWidth="0.8" />

      {/* stairs */}
      <path d="M206 160v-10h15v-10h15v-10h15v-10h15v-10h15v-10h12" fill="none" stroke={stroke} strokeWidth="1.6" />
      <path d="M206 150L293 98" stroke={stroke} strokeWidth="0.8" opacity="0.6" />

      {/* balcony */}
      <rect x="300" y="150" width="50" height="4" fill={stroke} />
      <path d="M300 132h50M310 132v18M320 132v18M330 132v18M340 132v18M350 132v18" stroke={stroke} strokeWidth="1.2" />
      <rect x="293" y="122" width="7" height="28" fill="var(--blue)" opacity="0.25" stroke={stroke} strokeWidth="0.8" />

      {/* living room: lamp, sofa, tv */}
      <path d="M118 160v8" stroke={stroke} />
      <path d="M112 174l6-6 6 6z" fill="var(--amber)" opacity="0.7" />
      <rect x="76" y="203" width="62" height="18" rx="5" fill="var(--red)" opacity="0.45" stroke={stroke} />
      <rect x="80" y="194" width="54" height="12" rx="4" fill="var(--red)" opacity="0.3" stroke={stroke} />
      <path d="M82 221v8M132 221v8" stroke={stroke} />
      <rect x="148" y="188" width="22" height="15" rx="1.5" fill="var(--ink-2)" opacity="0.7" />
      <rect x="145" y="205" width="28" height="4" fill={stroke} />
      <path d="M150 209v20M168 209v20" stroke={stroke} />

      {/* dining room: lamp, table, chairs */}
      <path d="M240 160v10" stroke={stroke} />
      <path d="M231 176a9 6 0 0 1 18 0z" fill="var(--amber)" opacity="0.7" />
      <rect x="208" y="200" width="66" height="5" rx="1" fill="#b45309" opacity="0.8" />
      <path d="M214 205v24M268 205v24" stroke={stroke} strokeWidth="1.5" />
      <path d="M196 196v33M196 212h10M206 212v17M286 196v33M286 212h-10M276 212v17" stroke={stroke} strokeWidth="1.2" fill="none" />
    </svg>
  );
}

type Person = { name: string; emoji: string; x: number; y: number };
const PEOPLE: Person[] = [
  { name: "Jaime", emoji: "👴", x: 160, y: 16 },
  { name: "Paloma", emoji: "👵", x: 240, y: 16 },
  { name: "Pablo", emoji: "👨", x: 50, y: 92 },
  { name: "Laura", emoji: "👩", x: 130, y: 92 },
  { name: "Víctor", emoji: "👨‍🦱", x: 270, y: 92 },
  { name: "Marta", emoji: "👩‍🦰", x: 350, y: 92 },
  { name: "Patricia", emoji: "👧", x: 40, y: 164 },
  { name: "David", emoji: "👦", x: 90, y: 164 },
  { name: "Bárbara", emoji: "👧", x: 140, y: 164 },
  { name: "Óscar", emoji: "👦", x: 310, y: 164 },
];

export function FamilyTree() {
  const line = { stroke: "var(--ink-3)", strokeWidth: 1.6, fill: "none" };
  return (
    <svg viewBox="0 0 400 200" className="mx-auto block h-auto w-full max-w-lg" role="img" aria-label="Family tree">
      <path d="M174 18h52M200 18v36M130 54h140M130 54v20M270 54v20" {...line} />
      <path d="M64 88h52M90 88v52M40 140h100M40 140v8M90 140v8M140 140v8" {...line} />
      <path d="M284 88h52M310 88v60" {...line} />
      {PEOPLE.map((p) => (
        <g key={p.name}>
          <text x={p.x} y={p.y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="22">
            {p.emoji}
          </text>
          <text x={p.x} y={p.y + 24} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--ink)">
            {p.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function ClockFace({ time, size = 150 }: { time: string; size?: number }) {
  const [h, m] = time.split(":").map(Number);
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minuteAngle = m * 6;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="Clock">
      <circle cx="60" cy="60" r="56" fill="var(--surface)" stroke="var(--ink-2)" strokeWidth="3" />
      {Array.from({ length: 60 }, (_, i) => (
        <line
          key={i}
          x1="60"
          y1={i % 5 === 0 ? 9 : 7}
          x2="60"
          y2={i % 5 === 0 ? 15 : 10}
          stroke="var(--ink-3)"
          strokeWidth={i % 5 === 0 ? 2 : 0.8}
          transform={`rotate(${i * 6} 60 60)`}
        />
      ))}
      {[12, 3, 6, 9].map((n, i) => {
        const a = (i * 90 * Math.PI) / 180;
        return (
          <text key={n} x={60 + Math.sin(a) * 37} y={60 - Math.cos(a) * 37} textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="700" fill="var(--ink-2)">
            {n}
          </text>
        );
      })}
      <line x1="60" y1="60" x2="60" y2="32" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" transform={`rotate(${hourAngle} 60 60)`} />
      <line x1="60" y1="60" x2="60" y2="17" stroke="var(--purple)" strokeWidth="3" strokeLinecap="round" transform={`rotate(${minuteAngle} 60 60)`} />
      <circle cx="60" cy="60" r="3.5" fill="var(--ink)" />
    </svg>
  );
}

export function PictureIcon({ icon, className = "" }: { icon: string; className?: string }) {
  if (!icon.startsWith("svg:")) {
    return (
      <span className={`select-none text-7xl leading-none sm:text-8xl ${className}`} aria-hidden>
        {icon}
      </span>
    );
  }
  const name = icon.slice(4);
  return (
    <svg viewBox="0 0 64 64" className={`h-20 w-20 sm:h-24 sm:w-24 ${className}`} aria-hidden>
      {name === "skirt" && (
        <>
          <rect x="20" y="10" width="24" height="6" rx="1.5" fill="#be123c" />
          <path d="M20 16h24l8 38H12z" fill="#f43f5e" />
          <path d="M27 16l-4 38M37 16l4 38M32 16v38" stroke="#be123c" strokeWidth="1.2" opacity="0.6" />
        </>
      )}
      {name === "sink" && (
        <>
          <path d="M30 8h6v6h-6z" fill="#94a3b8" />
          <path d="M33 14v6" stroke="#94a3b8" strokeWidth="3" />
          <path d="M8 22h48c0 10-10 16-24 16S8 32 8 22z" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />
          <circle cx="22" cy="24" r="2" fill="#3b82f6" />
          <circle cx="42" cy="24" r="2" fill="#ef4444" />
          <rect x="27" y="38" width="10" height="20" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />
        </>
      )}
      {name === "washer" && (
        <>
          <rect x="10" y="6" width="44" height="52" rx="4" fill="#f1f5f9" stroke="#64748b" strokeWidth="2" />
          <path d="M10 16h44" stroke="#64748b" strokeWidth="1.5" />
          <rect x="14" y="9" width="12" height="4" rx="1" fill="#cbd5e1" />
          <circle cx="44" cy="11" r="2" fill="#64748b" />
          <circle cx="50" cy="11" r="2" fill="#3b82f6" />
          <circle cx="32" cy="37" r="14" fill="#e0f2fe" stroke="#64748b" strokeWidth="2" />
          <path d="M20 40c4-3 8 3 12 0s8-3 12 0v4a12 12 0 0 1-24 0z" fill="#38bdf8" />
        </>
      )}
    </svg>
  );
}
