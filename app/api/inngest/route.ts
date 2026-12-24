import { serve } from "inngest/next";
import { inngest } from "@/lib/engine/inngest/client";
import { functions } from "@/lib/engine/inngest/functions";

export const runtime = "nodejs";
export const maxDuration = 60;

export const { GET, POST, PUT } = serve({ client: inngest, functions });
