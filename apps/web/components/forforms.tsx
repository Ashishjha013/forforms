import Image from "next/image";
import mark from "../public/forforms-mark.svg";
import mascot from "../public/forforms-mascot.webp";

export function ForFormsBrand() {
  return (
    <span className="city-brand inline-flex items-center gap-2.5">
      <Image src={mark} alt="" width={32} height={32} unoptimized />
      ForForms
    </span>
  );
}

export function ForFormsMascot({ className }: { className?: string }) {
  return <Image src={mascot} alt="" className={className} unoptimized />;
}

export function WebThread({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 32 24" fill="none">
      <path
        className="cinema-thread"
        pathLength="1"
        d="M1 23V10L10 1h21M1 15l15-14M1 19l19-18"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ForFormsLoading({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="status"
      className="cinema-loading flex items-center gap-2 text-sm text-muted-foreground"
    >
      <WebThread className="pointer-events-none size-5 shrink-0" />
      {children}
    </p>
  );
}

export function ForFormsSpider({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={
        "cinema-spider pointer-events-none absolute hidden size-4 text-(--cinema-blue) md:block " +
        className
      }
      viewBox="0 0 20 20"
    >
      <path
        className="cinema-spider-legs"
        d="m9 9-4-1-3-4m6 6H3l-2-2m7 3-5 2-2 1m8-2-4 5-2 1m8-9 4-1 3-4m-6 6h5l2-2m-7 3 5 2 2 1m-8-2 4 5 2 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <ellipse cx="10" cy="11.5" rx="2.6" ry="3.25" fill="currentColor" />
      <circle cx="10" cy="7.8" r="1.65" fill="currentColor" />
    </svg>
  );
}
