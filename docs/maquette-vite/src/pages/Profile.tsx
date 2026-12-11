import { useEffect, useState } from "react";
import { useStore, initials } from "@/lib/store";
import { useUi } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { monthFr, posteLabel } from "@/lib/data";
import { useNavigate } from "react-router-dom";

function ProfileSkeleton() {
  return (
    <div className="mt-8 space-y-6" role="status" aria-label="Chargement du profil">
      <Card className="p-6"><div className="flex items-center gap-4"><Skeleton className="size-14 rounded-2xl" /><div className="space-y-2"><Skeleton className="h-5 w-40" /><Skeleton className="h-3.5 w-32" /></div></div><Skeleton className="mt-8 h-10 w-16" /><Skeleton className="mt-3 h-4 w-40" /></Card>
      {[0, 1, 2].map((i) => <Card key={i} className="space-y-3 p-6"><Skeleton className="h-5 w-32" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></Card>)}
    </div>
  );
}

export default function Profile() {
  const { account, kept, ignored, undecided, P, cv, restoreIgnored, setDeckDismissed } = useStore();
  const ui = useUi();
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 600); return () => clearTimeout(t); }, []);
  const sent = kept.filter((c) => c.lookup?.state === "sent").length;
  const d = cv.data;
  const row = (k: string, v: string) => <div key={k}><dt className="muted text-[13px]">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>;

  return (
    <main id="contenu" className="mx-auto max-w-[1040px] px-5 pb-28 pt-2 sm:px-8 lg:pb-14 lg:pt-10">
      <h1 className="h1">Mon profil</h1>
      <p className="muted mt-2 text-[15px]">Ta recherche, ton CV et ton activité.</p>
      {loading ? <ProfileSkeleton /> : (
        <div className="animate-rise">
          <Card className="mt-8 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ink/[.08] text-[18px] font-semibold dark:bg-white/10">{initials(account.name)}</span>
                <div className="min-w-0"><p className="text-[18px] font-semibold tracking-[-0.02em]">{account.name}</p><p className="muted text-[14px]">{account.email}</p></div>
              </div>
              <Button variant="glass" size="sm" onClick={() => ui.openSettings()}>Gérer mon compte</Button>
            </div>
            <div className="mt-6 border-t border-ink/10 pt-6 dark:border-white/10">
              <p className="stat" aria-live="polite">{kept.length}</p>
              <p className="mt-2 text-[15px] font-medium">entreprises acceptées</p>
              <p className="muted mt-0.5 text-[14px]">{kept.length ? `dont ${sent} candidature${sent > 1 ? "s" : ""} envoyée${sent > 1 ? "s" : ""}` : "Glisse à droite dans ton radar pour en accepter."}</p>
            </div>
          </Card>

          <Card className="mt-6">
            <CardHeader><CardTitle>Ma recherche</CardTitle><Button variant="glass" size="sm" onClick={ui.openSearch}>Modifier</Button></CardHeader>
            <dl className="grid gap-x-6 gap-y-4 p-6 text-[15px] sm:grid-cols-2">
              {row("Type", P.type)}{row("Durée", P.months)}{row("Début souhaité", monthFr(P.start.slice(0, 7)))}{row("Lieu", `${P.city} · ${P.radius} km`)}
              <div className="sm:col-span-2"><dt className="muted text-[13px]">Postes visés</dt><dd className="mt-1.5 flex flex-wrap gap-2">{P.jobs.map((j) => <Badge key={j}>{posteLabel(j)}</Badge>)}</dd></div>
              {P.secteurs.length > 0 && <div className="sm:col-span-2"><dt className="muted text-[13px]">Secteurs</dt><dd className="mt-1.5 flex flex-wrap gap-2">{P.secteurs.map((j) => <Badge key={j}>{j}</Badge>)}</dd></div>}
            </dl>
          </Card>

          <Card className="mt-6">
            <CardHeader><CardTitle>Mon CV</CardTitle><Button variant="glass" size="sm" onClick={ui.openCv}>{P.cv ? "Voir et gérer" : "Ajouter mon CV"}</Button></CardHeader>
            <div className="p-6 pt-3">
              {cv.state === "analyzing" ? <div className="space-y-2"><p className="text-[15px]">Analyse en cours…</p><Skeleton className="h-3.5 w-48" /></div> : <>
                <p className="text-[15px]">{!P.cv ? "Aucun CV pour l’instant." : `${P.cv} · analysé`}</p>
                <p className="muted mt-1 text-[13px]">{!P.cv ? "Ajoute-le pour que le classement tienne compte de ton parcours." : d ? `${d.skills.length} compétences · ${d.experiences.length} expériences · ${d.formation.length} formations retenues` : ""}</p>
              </>}
            </div>
          </Card>

          <Card className="mt-6 p-6">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em]">Mon activité</h2>
            <dl className="mt-4 grid grid-cols-3 gap-3">
              {[[undecided.length, "à trier"], [ignored.length, "ignorées"], [sent, "candidatures envoyées"]].map(([n, l]) => <div key={l as string}><dd className="text-[26px] font-semibold tracking-[-0.03em] tabular-nums">{n}</dd><dt className="muted text-[13px]">{l}</dt></div>)}
            </dl>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {undecided.length > 0 && <Button variant="glass" size="sm" onClick={() => { setDeckDismissed(false); nav("/app/radar"); }}>Trier les nouvelles</Button>}
              {ignored.length > 0 && <Button variant="glass" size="sm" onClick={() => { restoreIgnored(); nav("/app/radar"); }}>Revoir les ignorées</Button>}
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
