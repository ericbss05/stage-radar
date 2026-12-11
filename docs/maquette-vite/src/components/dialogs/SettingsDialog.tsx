import { useEffect, useState } from "react";
import { ShieldCheck, User } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useStore } from "@/lib/store";

function Row({ id, checked, onChange, title, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; title: string; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 py-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <span className="text-[15px]"><b className="block font-medium">{title}</b><span className="muted text-[14px]">{children}</span></span>
    </label>
  );
}

export function SettingsDialog({ open, tab, msg, onOpenChange, onTab, onLogout }: { open: boolean; tab: string; msg?: string; onOpenChange: (o: boolean) => void; onTab: (t: string) => void; onLogout: () => void }) {
  const { account, setName, A, setA, C, setConsent, resetCv } = useStore();
  const [name, setNameV] = useState(account.name);
  const [accMsg, setAccMsg] = useState("");
  const [dataMsg, setDataMsg] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [perm, setPerm] = useState("");
  const [priv, setPriv] = useState("");
  useEffect(() => { if (open) { setNameV(account.name); setAccMsg(""); setDataMsg(""); setConfirmDel(false); setPriv(""); } }, [open, account.name]);
  useEffect(() => { setPerm(msg ?? ""); }, [msg, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(620px,calc(100dvh-24px))] max-w-[900px] overflow-hidden p-0">
        <Tabs value={tab} onValueChange={onTab} orientation="vertical" className="grid h-full grid-rows-[auto_1fr] md:grid-cols-[230px_1fr] md:grid-rows-1">
          <TabsList className="flex-row overflow-x-auto bg-[#f6f6f7] p-3 dark:bg-[#17171a] md:flex-col md:overflow-visible md:p-4" aria-label="Sections des paramètres">
            <p className="hidden px-3 pb-3 pt-2 text-[14px] font-semibold md:block">Paramètres</p>
            <TabsTrigger value="compte"><User className="size-4" aria-hidden="true" />Compte</TabsTrigger>
            <TabsTrigger value="confidentialite"><ShieldCheck className="size-4" aria-hidden="true" />Confidentialité</TabsTrigger>
          </TabsList>
          <div className="overflow-auto px-5 pb-7 pt-5 md:px-8 md:pt-6">
            <div className="flex items-center justify-between gap-3">
              <p className="muted text-[13px]">Paramètres › <b className="font-medium text-ink dark:text-white">{tab === "compte" ? "Compte" : "Confidentialité"}</b></p>
              <button type="button" className="linkbtn" onClick={() => onOpenChange(false)}>Fermer</button>
            </div>
            <TabsContent value="compte" className="mt-4">
              <DialogTitle>Compte</DialogTitle>
              <section className="set-sec">
                <Label htmlFor="acc-input">Nom affiché</Label>
                <Input id="acc-input" value={name} onChange={(e) => setNameV(e.target.value)} autoComplete="off" />
                <Label className="mt-4" htmlFor="acc-mail">Adresse email</Label>
                <Input id="acc-mail" type="email" value={account.email} readOnly />
                <p className="muted mt-2 text-[13px]">Les réponses des entreprises arrivent sur cette adresse.</p>
                <div className="mt-4 flex items-center gap-4">
                  <Button size="sm" onClick={() => { const v = name.trim(); if (!v) return setAccMsg("Le nom ne peut pas être vide."); setName(v); setAccMsg("Enregistré."); }}>Enregistrer</Button>
                  <p className="text-[14px]" role="status" aria-live="polite">{accMsg}</p>
                </div>
              </section>
              <section className="set-sec"><h3 className="text-[16px] font-medium">Session</h3><Button variant="glass" size="sm" className="mt-3" onClick={() => { onOpenChange(false); onLogout(); }}>Se déconnecter</Button></section>
              <section className="set-sec">
                <h3 className="text-[16px] font-medium">Tes données</h3>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button variant="glass" size="sm" onClick={() => setDataMsg("Export prêt (simulation) : profil, radar, sélection et historique des contacts demandés.")}>Télécharger mes données</Button>
                  <Button variant="glass" size="sm" onClick={() => setConfirmDel(true)}>Supprimer mon compte</Button>
                </div>
                {confirmDel && (
                  <div className="mt-4 rounded-xl bg-panel p-4 dark:bg-white/[.06]">
                    <p className="text-[14px] font-medium">Tout sera effacé : profil, CV, radar, sélection et contacts demandés. Cette action est définitive.</p>
                    <div className="mt-3 flex gap-3"><Button size="sm" onClick={() => { setConfirmDel(false); setDataMsg("Compte supprimé (simulation) : profil, CV, radar, sélection et contacts effacés."); }}>Oui, tout supprimer</Button><button type="button" className="linkbtn" onClick={() => setConfirmDel(false)}>Annuler</button></div>
                  </div>
                )}
                <p className="mt-3 text-[14px]" role="status" aria-live="polite">{dataMsg}</p>
              </section>
            </TabsContent>
            <TabsContent value="confidentialite" className="mt-4">
              <DialogTitle>Confidentialité</DialogTitle>
              <section className="set-sec">
                <h3 className="text-[16px] font-medium">Ce que Stage Radar peut faire pour toi</h3>
                <div className="mt-2">
                  <Row id="a-send" checked={A.send} title="Envoyer mes candidatures par email" onChange={(v) => { setA({ send: v }); setPerm(v ? "Envoi de candidatures autorisé." : "Envoi désactivé : le bouton d’envoi est bloqué."); }}>Les messages partent de Stage Radar, tes réponses arrivent sur ton adresse. Désactivé, le bouton « Envoyer ma candidature » est bloqué.</Row>
                  <Row id="a-cv" checked={A.cv} title="Joindre mon CV d’origine" onChange={(v) => { setA({ cv: v }); setPerm(v ? "Ton CV sera joint aux candidatures." : "Tes candidatures partiront sans pièce jointe."); }}>Ton CV, tel que tu l’as envoyé, est joint à chaque candidature. Désactivé, le message part sans pièce jointe.</Row>
                  <Row id="a-night" checked={A.nightly} title="Actualiser mon radar chaque nuit" onChange={(v) => { setA({ nightly: v }); setPerm(v ? "Le radar sera actualisé chaque nuit." : "Le radar ne sera plus actualisé automatiquement."); }}>De nouvelles entreprises arrivent dans tes cartes. Désactivé, le radar ne bouge plus.</Row>
                  <p className="mt-2 text-[14px]" role="status" aria-live="polite">{perm}</p>
                </div>
              </section>
              <section className="set-sec">
                <h3 className="text-[16px] font-medium">Tes consentements</h3>
                <div className="mt-2">
                  <Row id="c-cv" checked={C.cv} title="Analyse de mon CV par l’IA" onChange={(v) => { setConsent("cv", v); if (!v) { resetCv(); setPriv("Analyse désactivée : ton CV et son analyse ont été supprimés."); } else setPriv("Analyse activée. Ajoute un CV dans Mon profil pour en profiter."); }}>Après retrait de ton identité. Retirer ce consentement supprime ton CV.</Row>
                  <Row id="c-stats" checked={C.stats} title="Mesure d’audience anonyme" onChange={(v) => { setConsent("stats", v); setPriv(v ? "Mesure d’audience anonyme activée." : "Mesure d’audience désactivée."); }}>Pages vues, sans cookie et sans identifiant personnel.</Row>
                </div>
                <p className="mt-2 text-[14px]" role="status" aria-live="polite">{priv}</p>
              </section>
              <section className="set-sec">
                <h3 className="text-[16px] font-medium">Les contacts de décideurs</h3>
                <ul className="muted mt-3 space-y-2 text-[14px]">
                  <li>Ils viennent de sources professionnelles, uniquement pour proposer une candidature en lien avec leur fonction.</li>
                  <li>Si aucun décideur n’est trouvé, on utilise l’adresse générale de l’entreprise (contact@…), uniquement si elle est vérifiée.</li>
                  <li>Une adresse non utilisée est supprimée après 30 jours, une adresse utilisée sans réponse après 6 mois.</li>
                  <li>Un·e décideur·se peut demander à ne plus apparaître : une page d’information le permet, sans compte.</li>
                </ul>
              </section>
              <section className="set-sec"><p className="muted text-[13px]">Limite actuelle : 5 recherches de contact par jour. Chaque candidature est envoyée après ta validation dans l’aperçu.</p></section>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
