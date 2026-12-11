"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { prepareProfileAction } from "@/app/(onboarding)/chargement/actions";
import { Loading, LoadingPage } from "@/components/shared/Loading";

const MIN_VISIBLE_MS = 900; // le temps de lire l'écran : sans cela, il clignoterait quand la base répond vite

/**
 * Écran de transition onboarding → radar. Les deux étapes affichées sont réelles :
 * le profil est déjà enregistré, puis le serveur le relit et le vérifie. Pas de pourcentage inventé.
 */
export function LoadingFlow() {
  const router = useRouter();
  const [state, setState] = useState<"working" | "failed">("working");

  useEffect(() => {
    let cancelled = false;
    const started = Date.now();
    prepareProfileAction()
      .then(async (res) => {
        if (!res.ok) throw new Error("incomplete");
        await new Promise((r) => setTimeout(r, Math.max(0, MIN_VISIBLE_MS - (Date.now() - started))));
        if (!cancelled) router.replace("/radar");
      })
      .catch(() => !cancelled && setState("failed"));
    return () => { cancelled = true; };
  }, [router]);

  return (
    <LoadingPage>
      {state === "working" ? (
        <Loading
          label="On prépare ton profil"
          steps={[{ text: "Profil enregistré", state: "done" }, { text: "Vérification de ton profil", state: "active" }]}
        />
      ) : (
        <div role="alert" className="max-w-md text-center">
          <h1 className="h3">La préparation n’a pas abouti.</h1>
          <p className="mt-3 text-ink-soft">Ton profil est enregistré. Tu peux réessayer ou aller directement à ton radar.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" className="btn btn-soft" onClick={() => location.reload()}>Réessayer</button>
            <Link href="/radar" className="btn btn-ink">Aller au radar</Link>
          </div>
        </div>
      )}
    </LoadingPage>
  );
}
