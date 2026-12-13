export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-highlight" />
      <path d="M21.5 10.2a8 8 0 1 0 0 11.6" fill="none" strokeWidth="3.4" strokeLinecap="round" className="stroke-primary" />
      <circle cx="22" cy="16" r="2.2" className="fill-primary" />
    </svg>
  );
}
