import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "h-11 w-full rounded-xl border-0 bg-panel px-3.5 text-[15px] text-inherit shadow-[inset_0_1px_3px_rgb(11_11_12/.12)] placeholder:text-ink-soft dark:bg-white/[.08] dark:shadow-none dark:placeholder:text-white/50 disabled:opacity-60 read-only:opacity-70";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(fieldClass, className)} {...p} />
));
Input.displayName = "Input";
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(fieldClass, "h-56 resize-y py-3 leading-[1.45]", className)} {...p} />
));
Textarea.displayName = "Textarea";
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select ref={ref} className={cn(fieldClass, "appearance-none", className)} {...p} />
));
Select.displayName = "Select";
