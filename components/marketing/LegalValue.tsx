/** Affiche une valeur ; si elle est encore un « [à compléter] », elle est surlignée. */
export function LegalValue({ children }: { children: string }) {
  return children.startsWith("[") ? (
    <mark className="rounded bg-amber-100 px-1 text-amber-900">{children}</mark>
  ) : (
    <>{children}</>
  );
}
