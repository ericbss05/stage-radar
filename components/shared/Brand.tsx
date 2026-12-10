import { SITE } from "@/lib/constants/site";

/** Pastille orange + nom du produit. À placer dans un lien ou un conteneur flex. */
export function Brand() {
  return (
    <>
      <span className="size-2 rounded-full bg-orange-500" aria-hidden="true" />
      <span>{SITE.name}</span>
    </>
  );
}
