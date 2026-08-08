export function ProgressRing({
  value,
  target,
  size = 92,
  strokeWidth = 10,
  color = "var(--color-primary)",
  label,
  sublabel,
}: {
  value: number;
  target: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label: string;
  sublabel?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = target > 0 ? Math.min(value / target, 1) : 0;
  const offset = circumference * (1 - pct);
  const complete = target > 0 && pct >= 1;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative animate-pop-in" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-muted)" strokeWidth={strokeWidth} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.34, 1.56, 0.64, 1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-lg font-bold text-foreground">{Math.round(value)}</span>
          {sublabel && <span className="text-[10px] font-semibold text-muted-foreground">{sublabel}</span>}
        </div>
        {complete && <span className="absolute -right-1 -top-1 text-lg animate-wiggle">⭐</span>}
      </div>
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
    </div>
  );
}
