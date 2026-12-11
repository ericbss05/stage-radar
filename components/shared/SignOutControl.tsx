"use client";

import { SignOutButton } from "@clerk/nextjs";

/**
 * Bouton de déconnexion, prévu pour l'écran Paramètres (phase 5).
 * La redirection (/connexion) vient de `afterSignOutUrl` dans le layout racine.
 */
export function SignOutControl({ className }: { className?: string }) {
  return (
    <SignOutButton>
      <button type="button" className={className}>Se déconnecter</button>
    </SignOutButton>
  );
}
