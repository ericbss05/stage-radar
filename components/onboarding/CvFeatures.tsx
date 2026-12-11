"use client";

import { useState, useTransition } from "react";
import { addCvSkillAction, editCvItemAction, removeCvAction, removeCvItemAction } from "@/app/(onboarding)/onboarding/actions";
import type { CvView } from "@/db/queries/cv";
import type { CvItemKind } from "@/lib/cv/schemas";
import { FieldError } from "./ui";

// Affichage et correction des caractéristiques retenues du CV : voir, corriger, supprimer chacune, ou tout supprimer.

type Field = { key: string; label: string; type: "text" | "number" };
const FIELDS: Record<CvItemKind, Field[]> = {
  skill: [{ key: "label", label: "Libellé", type: "text" }],
  language: [{ key: "language", label: "Langue", type: "text" }, { key: "level", label: "Niveau", type: "text" }],
  education: [{ key: "degree", label: "Diplôme", type: "text" }, { key: "field", label: "Domaine", type: "text" }, { key: "endYear", label: "Année de fin", type: "number" }],
  experience: [{ key: "title", label: "Poste", type: "text" }, { key: "sector", label: "Secteur", type: "text" }, { key: "durationMonths", label: "Durée (mois)", type: "number" }, { key: "summary", label: "Résumé", type: "text" }],
};

type Row = { id: string; kind: CvItemKind; title: string; detail: string; values: Record<string, string | number | null> };

function rows(view: CvView, skillKind: string): Row[] {
  return view.skills.filter((s) => s.kind === skillKind).map((s) => ({ id: s.id, kind: "skill", title: s.label, detail: "", values: { label: s.label, kind: s.kind } }));
}

export function CvFeatures({ view, onChange, onAnnounce }: { view: CvView; onChange: (v: CvView) => void; onAnnounce: (m: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [newLabel, setNewLabel] = useState("");
  const [newKind, setNewKind] = useState("skill");

  const groups: { title: string; items: Row[] }[] = [
    { title: "Compétences", items: rows(view, "skill") },
    { title: "Outils", items: rows(view, "tool") },
    { title: "Domaines", items: rows(view, "domain") },
    { title: "Langues", items: view.languages.map((l) => ({ id: l.id, kind: "language" as const, title: l.language, detail: l.level ?? "", values: { language: l.language, level: l.level } })) },
    { title: "Études", items: view.education.map((e) => ({ id: e.id, kind: "education" as const, title: e.degree, detail: [e.field, e.endYear].filter(Boolean).join(" · "), values: { degree: e.degree, field: e.field, endYear: e.endYear } })) },
    { title: "Expériences", items: view.experiences.map((x) => ({ id: x.id, kind: "experience" as const, title: x.title, detail: [x.sector, x.durationMonths ? `${x.durationMonths} mois` : null].filter(Boolean).join(" · "), values: { title: x.title, sector: x.sector, durationMonths: x.durationMonths, summary: x.summary } })) },
  ];
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  const begin = (r: Row) => {
    setEditing(r.id);
    setErrors({});
    setDraft(Object.fromEntries(FIELDS[r.kind].map((f) => [f.key, String(r.values[f.key] ?? "")])));
  };
  const save = (r: Row) => {
    const payload: Record<string, unknown> = r.kind === "skill" ? { kind: r.values.kind } : {};
    for (const f of FIELDS[r.kind]) {
      const raw = (draft[f.key] ?? "").trim();
      payload[f.key] = f.type === "number" ? (raw === "" ? null : Number(raw)) : raw;
    }
    start(async () => {
      const res = await editCvItemAction(r.kind, r.id, payload);
      if (res.ok) { onChange(res.data); setEditing(null); onAnnounce("Modification enregistrée."); }
      else setErrors(res.errors);
    });
  };
  const remove = (r: Row) => start(async () => {
    const res = await removeCvItemAction(r.kind, r.id);
    if (res.ok) { onChange(res.data); onAnnounce(`« ${r.title} » supprimé.`); }
  });
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await addCvSkillAction({ label: newLabel, kind: newKind });
      if (res.ok) { onChange(res.data); setNewLabel(""); setErrors({}); onAnnounce("Élément ajouté."); }
      else setErrors({ add: res.errors.label ?? res.errors.form ?? "Ajout impossible." });
    });
  };
  const wipe = () => start(async () => {
    const res = await removeCvAction();
    if (res.ok) { onChange(res.data); onAnnounce("CV supprimé : toutes les informations extraites sont effacées."); }
  });

  return (
    <section aria-labelledby="cv-feat" className="space-y-5 rounded-[var(--radius-lg)] bg-panel p-5">
      <div>
        <h3 id="cv-feat" className="text-base font-semibold">Ce que Stage Radar a retenu de ton CV</h3>
        <p className="mt-1 text-sm text-ink-soft">{total ? "Corrige ou supprime ce qui est faux. Ton identité a été retirée avant l’analyse, et le fichier n’est pas conservé." : "Rien n’a pu être retenu automatiquement. Tu peux ajouter des éléments à la main ou continuer sans."}</p>
      </div>
      {groups.filter((g) => g.items.length).map((g) => (
        <div key={g.title}>
          <h4 className="mb-2 text-sm font-medium">{g.title}</h4>
          <ul className="space-y-2">
            {g.items.map((r) => (
              <li key={r.id} className="rounded-xl bg-paper p-3 text-sm shadow-[0_0_0_1px_rgb(11_11_12/.06)]">
                {editing === r.id ? (
                  <div className="space-y-2">
                    {FIELDS[r.kind].map((f) => (
                      <label key={f.key} className="block">
                        <span className="text-xs text-ink-soft">{f.label}</span>
                        <input className="input mt-1 !h-10" type={f.type} value={draft[f.key] ?? ""} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} aria-invalid={!!errors[f.key] || undefined} />
                        <FieldError>{errors[f.key]}</FieldError>
                      </label>
                    ))}
                    <FieldError>{errors.form}</FieldError>
                    <div className="flex gap-2">
                      <button type="button" className="btn btn-ink btn-sm" disabled={pending} onClick={() => save(r)}>Enregistrer</button>
                      <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditing(null)}>Annuler</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0"><b className="font-medium">{r.title}</b>{r.detail && <span className="text-ink-soft"> · {r.detail}</span>}</span>
                    <span className="flex shrink-0 gap-3">
                      <button type="button" className="underline underline-offset-2" onClick={() => begin(r)} aria-label={`Modifier : ${r.title}`}>Modifier</button>
                      <button type="button" className="underline underline-offset-2" disabled={pending} onClick={() => remove(r)} aria-label={`Supprimer : ${r.title}`}>Supprimer</button>
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <form onSubmit={add} className="flex flex-wrap items-end gap-2" aria-label="Ajouter un élément">
        <label className="min-w-40 flex-1"><span className="text-xs text-ink-soft">Ajouter</span>
          <input className="input mt-1 !h-10" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Ex. : Négociation" aria-invalid={!!errors.add || undefined} /></label>
        <label><span className="sr-only">Nature</span>
          <select className="input !h-10" value={newKind} onChange={(e) => setNewKind(e.target.value)}><option value="skill">Compétence</option><option value="tool">Outil</option><option value="domain">Domaine</option></select></label>
        <button type="submit" className="btn btn-soft btn-sm" disabled={pending || !newLabel.trim()}>Ajouter</button>
        <div className="basis-full"><FieldError>{errors.add}</FieldError></div>
      </form>
      <button type="button" className="text-sm underline underline-offset-2" disabled={pending} onClick={wipe}>Supprimer mon CV et tout ce qui en a été extrait</button>
    </section>
  );
}
