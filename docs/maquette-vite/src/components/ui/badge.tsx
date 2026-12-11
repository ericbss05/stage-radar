import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-full text-[13px] font-medium", {
  variants: {
    variant: {
      pill: "h-7 bg-ink/[.06] px-3 dark:bg-white/10",
      status: "h-7 bg-[var(--chip,rgb(11_11_12/.07))] px-3",
      accent: "bg-accent-500 px-3 py-1 text-ink",
    },
  },
  defaultVariants: { variant: "pill" },
});

export function Badge({ className, variant, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...p} />;
}
