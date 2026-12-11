import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-medium transition-transform hover:-translate-y-px disabled:pointer-events-none disabled:opacity-45 disabled:hover:translate-y-0",
  {
    variants: {
      variant: {
        default:
          "bg-ink text-white shadow-[inset_0_1px_0_rgb(255_255_255/.22),0_1px_2px_rgb(11_11_12/.3),0_10px_18px_-8px_rgb(11_11_12/.45)] dark:bg-white dark:text-ink",
        glass:
          "bg-white text-ink shadow-[0_1px_0_#fff_inset,0_0_0_1px_rgb(11_11_12/.06),0_1px_2px_rgb(11_11_12/.08),0_4px_10px_-4px_rgb(11_11_12/.12)] dark:bg-white/10 dark:text-white dark:shadow-none",
        window: "bg-[var(--btnbg)] text-[var(--btnfg)]",
        windowChip: "bg-[var(--chip)] text-inherit",
        ghost: "hover:bg-ink/5 dark:hover:bg-white/10",
        link: "rounded-none bg-transparent p-0 font-normal text-ink-soft underline underline-offset-4 hover:translate-y-0 hover:text-ink dark:text-white/65 dark:hover:text-white",
      },
      size: { default: "h-12 px-6 text-[15px]", sm: "h-10 px-4 text-[14px]", icon: "size-10" },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), variant === "link" && "h-auto px-0", className)} {...props} />;
});
Button.displayName = "Button";
export { Button, buttonVariants };
