import * as React from "react";
import * as T from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export const Tabs = T.Root;
export const TabsContent = T.Content;
export const TabsList = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof T.List>>(({ className, ...p }, ref) => (
  <T.List ref={ref} className={cn("flex gap-1", className)} {...p} />
));
TabsList.displayName = "TabsList";
export const TabsTrigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof T.Trigger>>(({ className, ...p }, ref) => (
  <T.Trigger
    ref={ref}
    className={cn(
      "flex h-9 items-center gap-2.5 whitespace-nowrap rounded-[10px] px-3 text-left text-[14px] text-ink-soft hover:bg-ink/5 data-[state=active]:bg-ink/[.07] data-[state=active]:font-semibold data-[state=active]:text-ink dark:text-white/65 dark:hover:bg-white/[.07] dark:data-[state=active]:bg-white/10 dark:data-[state=active]:text-white",
      className
    )}
    {...p}
  />
));
TabsTrigger.displayName = "TabsTrigger";
