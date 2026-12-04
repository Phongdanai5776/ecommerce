/** brand2 wordmark — monochrome, Apple-style (tight tracking, single solid glyph). */
export function Logo({ className = "", inverted = false }: { className?: string; inverted?: boolean }) {
  const fg = inverted ? "#fff" : "var(--ink)";
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label="brand2">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <rect x="1" y="1" width="24" height="24" rx="7.5" fill={fg} />
        {/* two stacked "pills" read as a 2 / a stack of work */}
        <rect x="7" y="7.5" width="12" height="4.2" rx="2.1" fill={inverted ? "var(--ink)" : "#fff"} />
        <rect x="7" y="14.3" width="7.5" height="4.2" rx="2.1" fill={inverted ? "var(--ink)" : "#fff"} opacity="0.85" />
      </svg>
      <span style={{ color: fg }} className="text-[21px] font-semibold tracking-[-0.035em]">
        brand2
      </span>
    </span>
  );
}
