import Image from "next/image";
import type { CompanionSpecies } from "@/lib/companions";

export type CompanionMood = "happy" | "neutral" | "sleepy" | "excited" | "hungry";

/** Hand-illustrated pose per companion. `aspect` = source height / width, used to size without distortion. */
const ILLUSTRATED: Record<CompanionSpecies, { src: string; aspect: number }> = {
  dino: { src: "/companions/dino-stand.png", aspect: 570 / 554 },
  corgi: { src: "/companions/corgi-stand.png", aspect: 1184 / 1411 },
  rhino: { src: "/companions/rhino-run.png", aspect: 1391 / 2182 },
};

export function CompanionMascot({
  species = "corgi",
  mood = "neutral",
  size = 120,
  animated = true,
  className = "",
  fill = false,
}: {
  species?: CompanionSpecies;
  mood?: CompanionMood;
  size?: number;
  animated?: boolean;
  className?: string;
  /** Fill the parent container (width/height 100%) instead of sizing from `size`. For hero-scale display. */
  fill?: boolean;
}) {
  const illustrated = ILLUSTRATED[species];

  if (fill) {
    return (
      <div className={`relative h-full w-full ${animated ? "animate-bob" : ""} ${className}`}>
        <Image
          src={illustrated.src}
          alt={`${species} companion, ${mood}`}
          fill
          className="object-contain object-bottom drop-shadow-xl"
          unoptimized
          priority
        />
      </div>
    );
  }

  return (
    <div
      className={`${animated ? "animate-bob" : ""} ${className}`}
      style={{ width: size, height: size * illustrated.aspect }}
    >
      <Image
        src={illustrated.src}
        alt={`${species} companion, ${mood}`}
        width={Math.round(size)}
        height={Math.round(size * illustrated.aspect)}
        className="h-full w-full object-contain"
        unoptimized
      />
    </div>
  );
}
