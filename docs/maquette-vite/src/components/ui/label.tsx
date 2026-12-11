import * as React from "react";
import { cn } from "@/lib/utils";

export const Label = ({ className, ...p }: React.LabelHTMLAttributes<HTMLLabelElement>) => <label className={cn("mb-2 block text-[14px] font-medium", className)} {...p} />;
