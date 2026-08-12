type Props = {
  className?: string;
  /** compact renders just the "mk" monogram */
  compact?: boolean;
};

/**
 * Typography logo — "mood" in light weight, "kreek" in display weight with a
 * primary underline that reads as a creek line.
 */
export function Wordmark({ className, compact = false }: Props) {
  if (compact) {
    return (
      <span
        aria-hidden
        className={`font-display text-[0.95em] leading-none font-extrabold tracking-[-0.06em] ${className ?? ""}`}
      >
        m<span className="text-primary">k</span>
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex items-baseline font-display leading-none tracking-[-0.045em] whitespace-nowrap ${className ?? ""}`}
    >
      <span className="font-medium opacity-80">mood</span>
      <span className="font-extrabold">kreek</span>
      <span
        aria-hidden
        className="absolute -bottom-[0.14em] left-0 h-[0.075em] w-full rounded-full bg-primary"
      />
    </span>
  );
}
