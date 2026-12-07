import { z } from "zod";

export const subscribeSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(5, "Vérifie ton adresse email.")
    .max(254, "Vérifie ton adresse email.")
    .email("Vérifie ton adresse email."),
  kind: z.enum(["both", "stage", "alt"]).catch("both"),
  source: z.enum(["hero", "footer"]).catch("footer"),
  consent: z.literal("on", { errorMap: () => ({ message: "Coche la case pour continuer." }) }),
});
