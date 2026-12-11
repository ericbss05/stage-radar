import { useMemo, useRef, useState } from "react";
import { DOMAINES, POSTES, posteLabel, ascii } from "@/lib/data";
import { Select, fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MAX = 3;

/** Sélecteur de postes (1 à 3) : filtre par domaine + recherche + puces. */
export function PostePicker({ value, onChange, invalid, describedBy }: { value: string[]; onChange: (v: string[]) => void; invalid?: boolean; describedBy?: string }) {
  const [dom, setDom] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const full = value.length >= MAX;

  const items = useMemo(() => {
    const n = ascii(q.trim());
    return POSTES.filter((p) => (dom === "all" || p.d === dom) && (!n || ascii(p.label + " " + p.kw).includes(n)));
  }, [dom, q]);

  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else if (!full) { onChange([...value, id]); setQ(""); if (value.length + 1 >= MAX) setOpen(false); }
  };

  return (
    <div ref={root} className="relative grid gap-2 sm:grid-cols-[200px_minmax(0,1fr)]" onBlur={(e) => { if (!root.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <Select aria-label="Filtrer par domaine" value={dom} onChange={(e) => { setDom(e.target.value); setOpen(true); input.current?.focus(); }}>
        <option value="all">Tous les domaines</option>
        {DOMAINES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
      </Select>
      <div className={cn(fieldClass, "flex h-auto min-h-11 cursor-text flex-wrap items-center gap-1.5 px-2.5 py-1.5")} onClick={() => input.current?.focus()}>
        {value.map((id) => (
          <button key={id} type="button" aria-label={`Retirer ${posteLabel(id)}`} onClick={(e) => { e.stopPropagation(); toggle(id); }}
            className="inline-flex h-8 items-center gap-2 rounded-full bg-ink px-3 text-[13px] font-medium text-white dark:bg-white dark:text-ink">
            {posteLabel(id)}<span aria-hidden="true">✕</span>
          </button>
        ))}
        <input
          ref={input} role="combobox" aria-expanded={open} aria-controls="poste-list" aria-autocomplete="list" aria-invalid={invalid || undefined} aria-describedby={describedBy}
          autoComplete="off" spellCheck={false} value={q}
          placeholder={value.length ? (full ? "Maximum atteint" : "Ajouter un poste…") : "Tape pour chercher (ex. : contrôle de gestion)"}
          className="min-w-[9ch] flex-1 bg-transparent px-1.5 py-1.5 text-[15px] outline-none placeholder:text-ink-soft dark:placeholder:text-white/50"
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % Math.max(items.length, 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + items.length) % Math.max(items.length, 1)); }
            else if (e.key === "Enter") { e.preventDefault(); if (open && items[active]) toggle(items[active].id); }
            else if (e.key === "Escape") { if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); } }
            else if (e.key === "Backspace" && !q && value.length) onChange(value.slice(0, -1));
          }}
        />
        <span aria-hidden="true" className="muted shrink-0 pr-1.5 text-[13px] tabular-nums">{value.length}/{MAX}</span>
      </div>
      {open && (
        <ul id="poste-list" role="listbox" aria-label="Postes" tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-auto rounded-2xl bg-white p-1.5 text-[15px] shadow-[0_0_0_1px_rgb(11_11_12/.08),0_16px_40px_-12px_rgb(11_11_12/.3)] dark:bg-[#1c1c1f] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/.1)] sm:left-[208px]">
          {items.length === 0 && <li role="presentation" className="muted px-3 py-2.5 text-[14px]">Aucun poste ne correspond. Essaie un autre mot.</li>}
          {items.map((p, i) => {
            const sel = value.includes(p.id);
            return (
              <li key={p.id} role="option" aria-selected={sel} aria-disabled={full && !sel} onClick={() => toggle(p.id)}
                className={cn("flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 hover:bg-ink/5 dark:hover:bg-white/[.07]", i === active && "bg-ink/5 dark:bg-white/[.07]", full && !sel && "cursor-not-allowed opacity-45")}>
                <span>{p.label}</span>{sel && <span aria-hidden="true">✓</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
