const OFFICIAL_LOGO_SRC = '/assets/aistudio/IMG-20261230-WA0165_52350288.jpg';

export function BrandLogo({
  inverted = false,
  className = '',
}: {
  inverted?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <img
        src={OFFICIAL_LOGO_SRC}
        alt="Mind Grow Up Jr. logo"
        className={`w-10 h-10 rounded-full object-cover shrink-0 bg-white ${
          inverted ? 'ring-1 ring-white/25' : 'ring-1 ring-slate-200'
        }`}
      />
      <span
        className={`font-display text-lg font-extrabold tracking-tight leading-none ${
          inverted ? 'text-white' : 'text-[#0B3568]'
        }`}
      >
        Mind Grow Up Jr.
      </span>
    </span>
  );
}
