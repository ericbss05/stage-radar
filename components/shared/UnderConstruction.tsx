type UnderConstructionProps = {
  title: string;
  phase: number;
};

/** Coquille temporaire des écrans pas encore développés. */
export function UnderConstruction({ title, phase }: UnderConstructionProps) {
  return (
    <section className="grid gap-3">
      <h1 className="h3">{title}</h1>
      <p className="text-ink-soft">En construction · phase {phase}</p>
    </section>
  );
}
