import type { CompanionSpecies } from "@/lib/companions";
import { BIOMES } from "@/lib/biomes";

function Bush({ x, y, scale = 1, color }: { x: number; y: number; scale?: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="-10" cy="0" r="12" fill={color} />
      <circle cx="8" cy="-4" r="15" fill={color} />
      <circle cx="22" cy="2" r="10" fill={color} />
    </g>
  );
}

// Precomputed (cos, sin) * 4 for angles 0/72/144/216/288° — a static, rounded
// lookup avoids re-running Math.cos/sin at render time, which can differ in
// the last bit between Node's and the browser's V8 build and trip up
// hydration for values baked straight into SSR'd SVG attributes.
const PETAL_OFFSETS: [number, number][] = [
  [4, 0],
  [1.24, 3.8],
  [-3.24, 2.35],
  [-3.24, -2.35],
  [1.24, -3.8],
];

function Flower({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <line x1="0" y1="0" x2="0" y2="14" stroke="#7a9d6c" strokeWidth="2" />
      {PETAL_OFFSETS.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r="3.4" fill={color} />
      ))}
      <circle cx="0" cy="0" r="2.4" fill="#f5e6b8" />
    </g>
  );
}

function Reed({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M ${x} ${y} Q ${x + 4} ${y - 20} ${x - 2} ${y - 36}`}
      stroke="#6b9d76"
      strokeWidth="2.5"
      fill="none"
      strokeLinecap="round"
    />
  );
}

function Fence({ x, y, count }: { x: number; y: number; count: number }) {
  return (
    <g>
      <line x1={x} y1={y - 4} x2={x + count * 16} y2={y - 4} stroke="#e0d0ae" strokeWidth="3" />
      {Array.from({ length: count }).map((_, i) => (
        <rect key={i} x={x + i * 16} y={y - 22} width="8" height="26" rx="2" fill="#ecdfc2" stroke="#d4bf95" strokeWidth="1.5" />
      ))}
    </g>
  );
}

function AcaciaTree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-3" y="-6" width="6" height="34" fill="#8a6b4f" />
      <ellipse cx="0" cy="-18" rx="34" ry="10" fill="#a3af73" />
      <ellipse cx="-14" cy="-10" rx="18" ry="7" fill="#94a468" />
    </g>
  );
}

function Fern({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[-28, 0, 28].map((angle, i) => (
        <path
          key={i}
          d="M 0 0 Q 6 -22 2 -46"
          stroke="#6b9d6b"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          transform={`rotate(${angle})`}
          opacity={i === 1 ? 1 : 0.85}
        />
      ))}
    </g>
  );
}

function Volcano({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <polygon points="0,-46 -38,4 38,4" fill="#95876f" />
      <polygon points="0,-46 -14,-30 14,-30" fill="#e59470" />
      <circle cx="0" cy="-50" r="8" fill="#f5c9a0" opacity="0.7" />
    </g>
  );
}

function decorations(species: CompanionSpecies) {
  switch (species) {
    case "dino":
      return (
        <>
          <circle cx="340" cy="34" r="22" fill="#fff8d6" opacity="0.85" />
          <Volcano x={335} y={130} scale={0.9} />
          <Fern x={30} y={168} scale={1.1} />
          <Fern x={70} y={172} scale={0.85} />
          <Fern x={250} y={170} scale={0.9} />
        </>
      );
    case "corgi":
      return (
        <>
          <circle cx="345" cy="32" r="20" fill="#fff3d1" opacity="0.85" />
          <Fence x={20} y={128} count={7} />
          <Fence x={270} y={128} count={7} />
          <Bush x={230} y={142} scale={0.8} color="#8bbd7a" />
          <Flower x={60} y={155} color="#e8a0b8" />
          <Flower x={200} y={158} color="#f0cf85" />
        </>
      );
    case "rhino":
      return (
        <>
          <circle cx="335" cy="38" r="24" fill="#fff2cf" opacity="0.8" />
          <AcaciaTree x={55} y={130} scale={1.1} />
          <AcaciaTree x={355} y={122} scale={0.85} />
          <Reed x={140} y={158} />
          <Reed x={150} y={160} />
          <Reed x={260} y={162} />
        </>
      );
  }
}

export function BiomeScene({ species, className = "" }: { species: CompanionSpecies; className?: string }) {
  const biome = BIOMES[species];
  const gradientId = `sky-${species}`;

  return (
    <svg
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMax slice"
      className={`absolute inset-0 h-full w-full ${className}`}
      aria-hidden
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={biome.skyTop} />
          <stop offset="100%" stopColor={biome.skyBottom} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="400" height="200" fill={`url(#${gradientId})`} />
      {decorations(species)}
      <path d="M 0 150 Q 100 130 200 148 T 400 145 L 400 200 L 0 200 Z" fill={biome.groundShadow} />
      <path d="M 0 158 Q 100 140 200 156 T 400 154 L 400 200 L 0 200 Z" fill={biome.ground} />
    </svg>
  );
}
