import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export const DialogTitle = React.forwardRef<HTMLHeadingElement, React.ComponentPropsWithoutRef<typeof D.Title>>(({ className, ...p }, ref) => (
  <D.Title ref={ref} className={cn("text-[22px] font-semibold tracking-[-0.025em]", className)} {...p} />
));
DialogTitle.displayName = "DialogTitle";
export const DialogDescription = D.Description;

export const DialogContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof D.Content>>(({ className, children, ...p }, ref) => (
  <D.Portal>
    <D.Overlay className="fixed inset-0 z-50 bg-black/40" />
    <D.Content
      ref={ref}
      aria-describedby={undefined}
      className={cn(
        "fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[560px] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-3xl bg-white text-ink shadow-[0_30px_80px_-20px_rgb(0_0_0/.45)] dark:bg-[#1c1c1f] dark:text-white",
        className
      )}
      {...p}
    >
      {children}
    </D.Content>
  </D.Portal>
));
DialogContent.displayName = "DialogContent";
