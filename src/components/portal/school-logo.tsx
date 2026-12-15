import type { SchoolBrand } from "@/lib/schools";

export function SchoolLogo({ school, className = "size-16" }: { school: SchoolBrand; className?: string }) {
  return (
    <svg
      viewBox="0 0 96 108"
      className={className}
      role="img"
      aria-label={`${school.name} logo`}
    >
      <path
        d="M48 3 88 17v32c0 26-15 45-40 56C23 94 8 75 8 49V17L48 3Z"
        className="fill-school-primary"
      />
      <path
        d="M48 10 81 21v28c0 21-12 37-33 47-21-10-33-26-33-47V21l33-11Z"
        fill="none"
        className="stroke-school-accent"
        strokeWidth="2"
      />
      <path
        d="M25 32c8-2 16 1 23 6 7-5 15-8 23-6v29c-8-2-16 1-23 6-7-5-15-8-23-6V32Z"
        className="fill-school-primary-foreground"
      />
      <path
        d="M48 38v29M29 38c7-1 13 1 19 5m19-5c-7-1-13 1-19 5M29 46c7-1 13 1 19 5m19-5c-7-1-13 1-19 5"
        fill="none"
        className="stroke-school-primary"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <path
        d="m48 17 2.3 4.7 5.2.8-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.8L48 17Z"
        className="fill-school-accent"
      />
      <text
        x="48"
        y="83"
        textAnchor="middle"
        className="fill-school-accent font-sans text-[13px] font-bold tracking-[2px]"
      >
        {school.initials}
      </text>
    </svg>
  );
}
