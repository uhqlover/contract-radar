// Marque minimale : deux cercles concentriques et un point, une seule couleur + l'accent.
export function LogoMark({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <circle cx="12" cy="12" r="10.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
      <circle cx="17.6" cy="7.4" r="2" fill="#64d2ff" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-text">
      <LogoMark />
      <span className="text-[0.95rem] font-semibold leading-none">Contract Radar</span>
    </span>
  );
}
