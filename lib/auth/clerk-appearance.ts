import type { ComponentProps } from "react";
import type { SignIn } from "@clerk/nextjs";

type Appearance = NonNullable<ComponentProps<typeof SignIn>["appearance"]>;

/**
 * Habillage des écrans Clerk aux couleurs du design système Relief
 * (tokens de app/globals.css : encre #0b0b0c, accent #ff6b1a, boutons ronds noirs, carte blanche).
 * Le thème sombre n'existe pas encore dans le repo (colorScheme: "light") : à ajouter avec lui.
 */
export const clerkAppearance: Appearance = {
  variables: {
    colorPrimary: "#0b0b0c",
    colorBackground: "#ffffff",
    colorForeground: "#0b0b0c",
    colorMutedForeground: "#6e6e73",
    colorNeutral: "#0b0b0c",
    colorDanger: "#b8430a",
    colorRing: "#ff6b1a",
    fontFamily: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
    borderRadius: "12px",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-relief rounded-xl",
    card: "rounded-xl",
    formButtonPrimary:
      "rounded-full bg-ink hover:bg-ink/90 shadow-none text-[0.9375rem] font-medium normal-case",
    footerActionLink: "text-orange-700 hover:text-orange-500",
    formFieldInput: "rounded-md",
  },
};
