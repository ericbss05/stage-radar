import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import { Brand } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PostePicker } from "@/components/PostePicker";
import { chip } from "@/components/dialogs/SearchDialog";
import { useStore } from "@/lib/store";
import { DUREES, SECTEURS, posteLabel } from "@/lib/data";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const TOTAL = 5;
const BTN = ["", "Accepter et continuer", "Continuer", "Continuer", "Continuer", "Valider"];
const WIN_TITLE = ["", "Radar · exemple fictif", "Ta recherche", "Ta zone", "Ton CV", "Ton profil"];

function SwRow({ id, checked, onChange, title, desc, tag, invalid }: { id: string; checked: boolean; onChange: (v: boolean) => void; title: React.ReactNode; desc: React.ReactNode; tag: string; invalid?: boolean }) {
  return (
    <label htmlFor={id} className={cn("flex cursor-pointer items-start gap-3 rounded-2xl p-3 hover:bg-ink/[.03] dark:hover:bg-white/[.04]", invalid && "ring-2 ring-accent-500")}>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-invalid={invalid || undefined} />
      <span className="flex-1"><b className="block text-[15px] font-medium">{title}</b><span className="muted text-[14px]">{desc}</span></span>
      <span className="muted shrink-0 pt-0.5 text-[12px] font-medium">{tag}</span>
    </label>
  );
}
const Err = ({ children }: { children: React.ReactNode }) => <p className="mt-2 text-[14px] font-medium text-[#b8430a] dark:text-accent-300" role="alert">{children}</p>;
const Ico = ({ children }: { children: React.ReactNode }) => <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-ink/[.06] text-[13px] font-medium dark:bg-white/10">{children}</span>;

export default function Onboarding() {
  const nav = useNavigate();
  const { startOnboarded, P } = useStore();
  const { dark, toggle } = useTheme();
  const [step, setStep] = useState(1);
  const [cgu, setCgu] = useState(false), [profil, setProfil] = useState(false), [beta, setBeta] = useState(false);
  const [type, setType] = useState("Stage"), [duree, setDuree] = useState("4 à 6 mois"), [debut, setDebut] = useState("");
  const [postes, setPostes] = useState<string[]>([]);
  const [ville, setVille] = useState(""), [rayon, setRayon] = useState(30), [secteurs, setSecteurs] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null), [cvConsent, setCvConsent] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [doc, setDoc] = useState<null | "cgu" | "privacy">(null);
  const h = useRef<HTMLHeadingElement>(null);

  const go = (n: number) => { setStep(n); setErrs({}); setTimeout(() => { h.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, 0); };
  const validate = () => {
    const e: Record<string, string> = {};
    if (step === 1) { if (!cgu) e.cgu = "Pour continuer, accepte les conditions d’utilisation et la politique de confidentialité."; if (!profil) e.profil = "Sans cet accord, Stage Radar ne peut pas classer les entreprises pour toi."; }
    if (step === 2) { if (!debut) e.debut = "Choisis une date de début visée."; if (!postes.length) e.poste = "Choisis au moins un poste visé."; }
    if (step === 3 && !ville.trim()) e.ville = "Indique une ville ou un code postal pour centrer la recherche.";
    if (step === 4 && file) {
      if (file.type !== "application/pdf") e.cv = "Le fichier doit être un PDF.";
      else if (file.size > 5 * 1024 * 1024) e.cv = "Ton CV doit faire 5 Mo maximum.";
      else if (!cvConsent) e.cvc = "Pour analyser ton CV, accepte son traitement, ou retire le fichier.";
    }
    setErrs(e);
    return !Object.keys(e).length;
  };
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    if (step < TOTAL) return go(step + 1);
    startOnboarded({ ...P, type, months: duree, start: debut, jobs: postes, city: ville.trim(), radius: rayon, secteurs, cv: file ? file.name : null }, !!(file && cvConsent));
    nav("/chargement");
  };

  const recap: [string, string, number][] = [
    ["Recherche", `${type} · ${duree}`, 2],
    ["Début", debut ? new Date(debut + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—", 2],
    ["Poste visé", postes.map(posteLabel).join(", ") || "—", 2],
    ["Zone", ville ? `${ville} · ${rayon} km` : "—", 3],
    ["Secteurs", secteurs.join(", ") || "Tous les secteurs", 3],
    ["CV", file ? "Fichier reçu, analysé après retrait de l’identité" : "Pas de CV", 4],
  ];
  const ringR = 30 + ((rayon - 5) / 95) * 150;
  const solo = step === 1;

  return (
    <div className="min-h-dvh overflow-x-hidden bg-white text-ink dark:bg-win dark:text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 size-[520px] rounded-full bg-accent-500/10 blur-3xl" />
        <div className="absolute -bottom-40 right-0 size-[560px] rounded-full bg-ink/[.05] blur-3xl dark:bg-white/[.05]" />
      </div>
      <header className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 py-6 sm:px-8 lg:px-20 lg:py-7">
        <Brand />
        <div className="flex items-center gap-4 sm:gap-6">
          <ol className="flex gap-1.5" aria-hidden="true">{Array.from({ length: TOTAL }, (_, i) => <li key={i} className={cn("h-[3px] w-6 rounded-full transition-colors sm:w-10", i < step ? "bg-accent-500" : "bg-ink/15 dark:bg-white/20")} />)}</ol>
          <span className="muted whitespace-nowrap text-[14px] tabular-nums" aria-live="polite">Étape {step} sur {TOTAL}</span>
          <button type="button" className="linkbtn" aria-pressed={dark} onClick={toggle}>{dark ? "Mode clair" : "Mode sombre"}</button>
        </div>
      </header>

      <main id="contenu" className={cn("relative z-10 mx-auto grid max-w-[1440px] gap-12 px-5 pb-16 sm:px-8 lg:px-20", solo ? "lg:grid-cols-[minmax(0,560px)] lg:justify-center" : "lg:grid-cols-[minmax(0,560px)_minmax(0,578px)] lg:justify-between")}>
        <form onSubmit={submit} noValidate className="lg:pt-6" aria-labelledby="h-step">
          <div key={step} className="animate-rise space-y-7">
            {step === 1 && <>
              <div><h1 id="h-step" ref={h} tabIndex={-1} className="h2">Avant de commencer.</h1><p className="muted mt-2 text-[16px] leading-[1.5]">Voici ce que Stage Radar garde, ce qu’il ne garde pas, et ce que tu acceptes en continuant.</p></div>
              <ul className="space-y-2.5">
                <li><b className="block text-[15px] font-medium">Gardé</b><span className="muted text-[14px]">Ton profil de recherche : type, durée, zone, secteurs et poste visé. Si tu ajoutes un CV : les informations extraites, sans ton identité, et le fichier d’origine, chiffré, pour pouvoir le joindre à tes candidatures.</span></li>
                <li><b className="block text-[15px] font-medium">Non gardé</b><span className="muted text-[14px]">Ta position exacte : seule la ville est utilisée. Rien n’est vendu, et les entreprises ne voient que les candidatures que tu envoies.</span></li>
              </ul>
              <div className="space-y-1">
                <div>
                  <SwRow id="cgu" checked={cgu} onChange={(v) => { setCgu(v); setErrs((e) => ({ ...e, cgu: "" })); }} invalid={!!errs.cgu} tag={cgu ? "Accepté" : "Requis"}
                    title="J’accepte les conditions d’utilisation et la politique de confidentialité."
                    desc={<>À lire : <button type="button" className="linkbtn" onClick={(e) => { e.preventDefault(); setDoc("cgu"); }}>conditions d’utilisation</button> · <button type="button" className="linkbtn" onClick={(e) => { e.preventDefault(); setDoc("privacy"); }}>politique de confidentialité</button>.</>} />
                  {errs.cgu && <Err>{errs.cgu}</Err>}
                </div>
                <div>
                  <SwRow id="profil" checked={profil} onChange={(v) => { setProfil(v); setErrs((e) => ({ ...e, profil: "" })); }} invalid={!!errs.profil} tag={profil ? "Accepté" : "Requis"} title="J’accepte que mon profil serve à classer les entreprises." desc="Nécessaire au fonctionnement. Retirable à tout moment." />
                  {errs.profil && <Err>{errs.profil}</Err>}
                </div>
                <SwRow id="beta" checked={beta} onChange={setBeta} tag={beta ? "Activé" : "Facultatif"} title="Je veux être prévenu·e des nouveautés de la bêta." desc="Tu peux te désinscrire à tout moment." />
              </div>
              <p className="muted text-[12px]">Textes juridiques : version 0.2, brouillon à faire relire avant mise en ligne.</p>
            </>}

            {step === 2 && <>
              <div><h2 id="h-step" ref={h} tabIndex={-1} className="h2">Que cherches-tu ?</h2><p className="muted mt-3 text-[17px] leading-[1.5]">Toutes les réponses sont nécessaires pour classer les entreprises. Tu pourras tout modifier ensuite.</p></div>
              <fieldset><legend className="muted mb-2 text-[14px]">Type de recherche</legend>
                <div className="inline-flex rounded-full bg-panel p-1 shadow-[inset_0_1px_3px_rgb(11_11_12/.12)] dark:bg-white/10 dark:shadow-none">
                  {["Stage", "Alternance"].map((t) => <label key={t}><input className="peer sr-only" type="radio" name="type" checked={type === t} onChange={() => setType(t)} /><span className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[14px] font-medium peer-checked:bg-white peer-checked:shadow-[0_0_0_1px_rgb(11_11_12/.06),0_2px_6px_-2px_rgb(11_11_12/.2)] peer-focus-visible:outline peer-focus-visible:outline-2 dark:peer-checked:text-ink">{t}</span></label>)}
                </div></fieldset>
              <fieldset><legend className="muted mb-2 text-[14px]">Durée</legend>
                <div className="flex flex-wrap gap-2">{DUREES.map((d) => <label key={d}><input className="peer sr-only" type="radio" name="duree" checked={duree === d} onChange={() => setDuree(d)} /><span className={chip}>{d}</span></label>)}</div></fieldset>
              <div><Label htmlFor="debut" className="muted font-normal">Début visé</Label>
                <Input id="debut" type="date" min={new Date().toISOString().slice(0, 10)} value={debut} onChange={(e) => { setDebut(e.target.value); setErrs((x) => ({ ...x, debut: "" })); }} aria-invalid={!!errs.debut || undefined} />
                <p className="muted mt-2 text-[13px]">Une date approximative suffit.</p>{errs.debut && <Err>{errs.debut}</Err>}</div>
              <div className="relative z-20"><span className="muted mb-2 block text-[14px]">Poste visé <span className="font-normal">(1 à 3)</span></span>
                <PostePicker value={postes} onChange={(v) => { setPostes(v); setErrs((x) => ({ ...x, poste: "" })); }} invalid={!!errs.poste} />
                {errs.poste && <Err>{errs.poste}</Err>}</div>
            </>}

            {step === 3 && <>
              <div><h2 id="h-step" ref={h} tabIndex={-1} className="h2">Où veux-tu travailler ?</h2><p className="muted mt-3 text-[17px] leading-[1.5]">Stage Radar cherche dans le rayon que tu choisis autour de ta ville.</p></div>
              <div><Label htmlFor="ville" className="muted font-normal">Ville ou code postal</Label>
                <Input id="ville" value={ville} onChange={(e) => { setVille(e.target.value); setErrs((x) => ({ ...x, ville: "" })); }} autoComplete="address-level2" placeholder="Ex. : Dijon (21)" aria-invalid={!!errs.ville || undefined} />{errs.ville && <Err>{errs.ville}</Err>}</div>
              <div><div className="mb-2 flex items-baseline justify-between"><label htmlFor="rayon" className="muted text-[14px]">Rayon de recherche</label><output className="text-[14px] font-medium tabular-nums">{rayon} km</output></div>
                <input id="rayon" type="range" min={5} max={100} step={5} value={rayon} onChange={(e) => setRayon(+e.target.value)} className="h-2 w-full cursor-pointer accent-accent-500" /></div>
              <div><span className="muted mb-2 block text-[14px]">Secteurs <span className="font-normal">(facultatif)</span></span>
                <div className="flex flex-wrap gap-2">{SECTEURS.map((s) => <label key={s}><input className="peer sr-only" type="checkbox" checked={secteurs.includes(s)} onChange={() => setSecteurs(secteurs.includes(s) ? secteurs.filter((x) => x !== s) : [...secteurs, s])} /><span className={chip}>{s}</span></label>)}</div>
                <p className="muted mt-2 text-[13px]">Pas de préférence ? Ne choisis rien : tous les secteurs sont pris en compte.</p></div>
            </>}

            {step === 4 && <>
              <div><h2 id="h-step" ref={h} tabIndex={-1} className="h2">Ton CV, recommandé.</h2><p className="muted mt-3 text-[17px] leading-[1.5]">Avec ton CV, Stage Radar classe les entreprises selon ton parcours. Sans lui, le classement se fait sur ton poste et ta zone.</p></div>
              <div><Label htmlFor="cv" className="muted font-normal">Fichier PDF (5 Mo maximum)</Label>
                <input id="cv" type="file" accept="application/pdf,.pdf" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErrs({}); }} aria-invalid={!!errs.cv || undefined}
                  className="h-auto w-full rounded-xl bg-panel px-3.5 py-2.5 text-[15px] shadow-[inset_0_1px_3px_rgb(11_11_12/.12)] file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-[14px] file:text-white dark:bg-white/[.08] dark:shadow-none dark:file:bg-white dark:file:text-ink" />
                <p className="muted mt-2 text-[13px]" aria-live="polite">{file ? `${file.name} · ${Math.round(file.size / 1024)} Ko` : "Aucun fichier choisi."}</p>{errs.cv && <Err>{errs.cv}</Err>}</div>
              <div><SwRow id="cv-consent" checked={cvConsent} onChange={(v) => { setCvConsent(v); setErrs((e) => ({ ...e, cvc: "" })); }} invalid={!!errs.cvc} tag={file ? (cvConsent ? "Accepté" : "Requis") : "Facultatif"}
                  title="J’accepte que mon CV soit analysé automatiquement." desc="Stage Radar retire ton nom, ton email, ton téléphone et ton adresse avant tout envoi à une IA. Ton fichier d’origine reste chiffré pour être joint à tes candidatures, si tu l’autorises ; tu peux le supprimer à tout moment." />
                {errs.cvc && <Err>{errs.cvc}</Err>}</div>
            </>}

            {step === 5 && <>
              <div><h2 id="h-step" ref={h} tabIndex={-1} className="h2">Tout est prêt ?</h2><p className="muted mt-3 text-[17px] leading-[1.5]">Vérifie ton profil à droite. Tu peux modifier chaque ligne avec le crayon.</p></div>
              <p className="muted text-[15px]">Une fois validé, Stage Radar construit ton premier classement. Tu pourras tout changer, exporter ou supprimer depuis les réglages.</p>
            </>}
          </div>
          <div className="mt-6 flex items-center gap-3">
            {step > 1 && <Button type="button" variant="glass" onClick={() => go(step - 1)}>Retour</Button>}
            <Button type="submit">{BTN[step]}</Button>
          </div>
        </form>

        {!solo && (
          <aside aria-label="Aperçu" className="lg:sticky lg:top-8 lg:self-start">
            <div className="win min-h-[460px] lg:min-h-[690px]">
              <div className="flex items-center gap-2 px-5 pt-4" aria-hidden="true">
                <i className="size-2.5 rounded-full bg-[var(--line)]" /><i className="size-2.5 rounded-full bg-[var(--line)]" /><i className="size-2.5 rounded-full bg-[var(--line)]" />
                <span className="soft ml-3 text-[12px] font-medium tracking-[.02em]">{WIN_TITLE[step]}</span>
              </div>
              <div key={step} className="animate-rise p-6 sm:p-8">
                {step === 2 && <>
                  <h3 className="text-[22px] font-semibold tracking-[-0.022em]">Ce que Stage Radar fait de tes réponses</h3>
                  <ul className="mt-8 space-y-7">
                    {[["◎", "Il repère les entreprises", "Il filtre par zone, taille et secteur, y compris celles sans offre publiée."],
                      ["↗", "Il les classe par probabilité", "Chaque entreprise se place sur une échelle continue : plus elle est à droite, plus elle a de chances de recruter dans ta fenêtre."],
                      ["i", "Il explique chaque classement", "Tu vois les raisons derrière chaque position, pour décider en connaissance de cause."],
                      ["☺", "Il te donne un interlocuteur", "Tu sais à quel poste écrire, et Stage Radar envoie ta candidature une fois que tu l’as validée."]].map(([i, t, d]) => (
                      <li key={t} className="flex gap-4"><Ico>{i}</Ico><span><b className="block text-[15px] font-medium">{t}</b><span className="soft text-[14px]">{d}</span></span></li>))}
                  </ul>
                </>}
                {step === 3 && <>
                  <p className="soft text-[13px] font-medium">Ta zone · schéma illustratif</p>
                  <p className="mt-1 text-[15px]" aria-live="polite">Rayon de {rayon} km autour de {ville.trim() || "ta ville"}.</p>
                  <svg viewBox="0 0 400 400" role="img" aria-label="Schéma : cercles autour de ta ville représentant le rayon de recherche" className="mx-auto mt-4 w-full max-w-[400px]">
                    <g fill="none" stroke="currentColor" strokeOpacity=".14" strokeDasharray="3 5"><circle cx="200" cy="200" r="60" /><circle cx="200" cy="200" r="120" /><circle cx="200" cy="200" r="180" /></g>
                    <defs><linearGradient id="sweepg" gradientUnits="userSpaceOnUse" x1="200" y1="40" x2="295" y2="75"><stop offset="0" stopColor="currentColor" stopOpacity="0" /><stop offset="1" stopColor="currentColor" stopOpacity=".26" /></linearGradient></defs>
                    <g className="origin-center animate-sweep" style={{ transformOrigin: "200px 200px" }}><path d="M200 200 L200 20 A180 180 0 0 1 315.7 62.1 Z" fill="url(#sweepg)" /><line x1="200" y1="200" x2="315.7" y2="62.1" stroke="currentColor" strokeOpacity=".5" /></g>
                    <circle cx="200" cy="200" r={ringR} fill="currentColor" fillOpacity=".05" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.5" style={{ transition: "r .45s cubic-bezier(.2,.7,.2,1)" }} />
                    <g fill="#ff6b1a"><circle cx="228" cy="160" r="3.5" /><circle cx="150" cy="226" r="3.5" /><circle cx="262" cy="236" r="3.5" /></g>
                    <g fill="currentColor" fillOpacity=".45"><circle cx="120" cy="150" r="3" /><circle cx="300" cy="120" r="3" /><circle cx="90" cy="290" r="3" /><circle cx="320" cy="290" r="3" /><circle cx="200" cy="40" r="3" /></g>
                    <circle className="animate-pulse2" cx="200" cy="200" r="5" fill="currentColor" />
                    <text x="214" y="206" fontSize="13" fill="currentColor">{ville.trim() || "Ta ville"}</text>
                  </svg>
                  <div className="mx-auto mt-4 max-w-[320px]"><div className="h-1.5 rounded-full bg-gradient-to-r from-[var(--line)] to-accent-500" /><div className="soft mt-1.5 flex justify-between text-[12px]"><span>Moins probable</span><span>Plus probable</span></div></div>
                  <p className="soft mt-4 text-center text-[13px]">Chaque point est une entreprise d’exemple. Ce schéma n’est pas une carte.</p>
                </>}
                {step === 4 && <>
                  <h3 className="text-[22px] font-semibold tracking-[-0.022em]">Ce qui arrive à ton CV</h3>
                  <ol className="mt-8 space-y-7">
                    {[["Lecture du texte", "Le texte du PDF est extrait sans IA. Un scan sans texte est refusé."],
                      ["Retrait de l’identité", "Nom, téléphone, email et adresse sont retirés avant tout envoi à une IA. Postes, écoles et compétences restent ; les noms d’employeurs sont généralisés."],
                      ["Caractéristiques", "Tu vérifies et corriges ce qui a été retenu dans Mon profil. Le fichier d’origine reste chiffré pour tes candidatures et peut être supprimé."]].map(([t, d], i) => (
                      <li key={t} className="flex gap-4"><Ico>{i + 1}</Ico><span><b className="block text-[15px] font-medium">{t}</b><span className="soft text-[14px]">{d}</span></span></li>))}
                  </ol>
                </>}
                {step === 5 && <>
                  <h3 className="text-[22px] font-semibold tracking-[-0.022em]">Ton profil</h3>
                  <dl className="wline mt-6 divide-y divide-[var(--line)]">
                    {recap.map(([k, v, s]) => (
                      <div key={k} className="flex items-start gap-4 py-4 text-[15px]"><dt className="soft w-32 shrink-0">{k}</dt><dd className="min-w-0 flex-1 break-words font-medium">{v}</dd>
                        <button type="button" aria-label={`Modifier : ${k}`} onClick={() => go(s)} className="soft hover:text-[var(--fg)]"><Pencil className="size-4" aria-hidden="true" /></button></div>))}
                  </dl>
                  <p className="soft mt-6 text-[13px]">Tu pourras modifier ou supprimer ton profil à tout moment depuis tes réglages.</p>
                </>}
              </div>
            </div>
          </aside>
        )}
      </main>

      <Dialog open={doc !== null} onOpenChange={(o) => !o && setDoc(null)}>
        <DialogContent className="max-w-[640px]">
          <div className="p-6 sm:p-8">
            {doc === "cgu" ? <>
              <DialogTitle>Conditions d’utilisation</DialogTitle><p className="muted mt-1 text-[13px]">Version 0.2 · brouillon à faire relire avant mise en ligne</p>
              <div className="mt-5 space-y-4 text-[15px]">
                <p><b>1. Le service.</b> Stage Radar classe des entreprises selon leur probabilité de recruter et t’aide à leur envoyer une candidature. C’est un outil d’aide à la recherche.</p>
                <p><b>2. Aucune garantie.</b> Les classements sont des estimations fondées sur des données publiques. Ils ne garantissent ni un entretien, ni un stage, ni une alternance.</p>
                <p><b>3. Ton usage.</b> Le service est réservé à ton usage personnel. Tu t’engages à écrire de vrais messages, sans envoi massif ni relances automatiques.</p>
                <p><b>4. Ton compte.</b> Tu donnes des informations exactes et tu peux supprimer ton compte à tout moment.</p>
                <p><b>5. Évolution du service.</b> Le service est en bêta : il peut changer ou s’interrompre.</p>
                <p><b>6. Contact.</b> [adresse de contact à compléter] · Éditeur : [nom, statut, adresse à compléter]</p>
              </div>
              <div className="mt-6 flex justify-end gap-3"><Button variant="glass" onClick={() => setDoc(null)}>Fermer</Button><Button onClick={() => { setCgu(true); setErrs((e) => ({ ...e, cgu: "" })); setDoc(null); }}>J’ai lu et j’accepte</Button></div>
            </> : <>
              <DialogTitle>Politique de confidentialité</DialogTitle><p className="muted mt-1 text-[13px]">Version 0.2 · brouillon à faire relire avant mise en ligne</p>
              <div className="mt-5 space-y-4 text-[15px]">
                <p><b>Responsable du traitement.</b> [nom et contact à compléter]</p>
                <p><b>Données collectées.</b> Type de recherche, durée, début souhaité, postes visés, ville, rayon, secteurs. Si tu ajoutes un CV : les informations extraites (sans ton identité) et le fichier d’origine, chiffré, pour être joint à tes candidatures.</p>
                <p><b>Pourquoi.</b> Construire ton classement, trouver un interlocuteur et envoyer tes candidatures après ta validation. Si tu l’acceptes : t’envoyer les nouveautés de la bêta.</p>
                <p><b>Base légale.</b> Ton consentement (l’analyse du CV fait l’objet d’un consentement distinct), que tu peux retirer à tout moment.</p>
                <p><b>Durée de conservation.</b> [durée à compléter] après ta dernière activité, puis suppression.</p>
                <p><b>Destinataires et hébergeur.</b> Aucune vente ni cession. Le texte de ton CV, identité retirée, est envoyé à un fournisseur d’IA sous contrat [à confirmer]. Hébergeur : [à compléter].</p>
                <p><b>Tes droits.</b> Accès, rectification, effacement, limitation, opposition, portabilité : [adresse à compléter]. Tu peux aussi saisir la CNIL.</p>
              </div>
              <div className="mt-6 flex justify-end"><Button variant="glass" onClick={() => setDoc(null)}>Fermer</Button></div>
            </>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
