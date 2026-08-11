"use client";

interface CommitmentRingProps {
  /** 0–1, how much of a "full" day is scheduled (capped at 1). */
  timeRatio: number;
  /** 0–1, budget used vs allocated (capped at 1). Null when there's no budget yet. */
  budgetRatio: number | null;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function CommitmentRing({
  timeRatio,
  budgetRatio,
  size = 28,
  strokeWidth = 3,
  className,
}: CommitmentRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));

  const timeOffset = circumference * (1 - clamp(timeRatio));

  // Budget arc is drawn as a second, smaller concentric ring just inside the
  // time arc — its own radius/circumference/offset, not a reuse of the outer one.
  const budgetRadius = radius - strokeWidth - 1;
  const budgetCircumference = 2 * Math.PI * budgetRadius;
  const budgetOffset = budgetCircumference * (1 - clamp(budgetRatio ?? 0));

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      role="img"
      aria-label={`${Math.round(clamp(timeRatio) * 100)}% of day scheduled${
        budgetRatio !== null ? `, ${Math.round(clamp(budgetRatio) * 100)}% of budget used` : ""
      }`}
    >
      {/* track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.08}
        strokeWidth={strokeWidth}
      />
      {/* time arc (cobalt) */}
      {timeRatio > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--time))"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={timeOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 200ms ease" }}
        />
      )}
      {/* budget arc (gold) — a smaller concentric ring just inside the time arc */}
      {budgetRatio !== null && budgetRatio > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={budgetRadius}
          fill="none"
          stroke="hsl(var(--money))"
          strokeWidth={strokeWidth}
          strokeDasharray={budgetCircumference}
          strokeDashoffset={budgetOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 200ms ease" }}
        />
      )}
    </svg>
  );
}
