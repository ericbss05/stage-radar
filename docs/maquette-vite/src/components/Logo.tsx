import { cn } from "@/lib/utils";

export function RadarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className={cn("size-[18px]", className)}>
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><circle cx="18" cy="6" r="2.4" fill="#ff6b1a" stroke="none" />
    </svg>
  );
}
export function Brand() {
  return (
    <div className="flex items-center gap-2.5 text-[15px] font-medium">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-500" />Stage Radar
    </div>
  );
}
