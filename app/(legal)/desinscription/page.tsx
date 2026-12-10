import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { unsubscribe } from "@/app/actions";

export const metadata: Metadata = {
  title: "Désinscription",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ token?: string; done?: string }> };

export default async function Page({ searchParams }: Props) {
  const { token = "", done } = await searchParams;
  const valid = /^[0-9a-f-]{36}$/i.test(token);

  async function action(formData: FormData) {
    "use server";
    await unsubscribe(formData);
    redirect("/desinscription?done=1");
  }

  return (
    <main className="mx-auto grid max-w-[560px] gap-6 px-5 py-28 text-center">
      <h1 className="h2">Désinscription</h1>
      {done ? (
        <p className="lede">C’est fait : ton adresse a été supprimée de la liste. Tu ne recevras plus d’email.</p>
      ) : valid ? (
        <form action={action} className="grid justify-items-center gap-4">
          <p className="lede">Confirme pour supprimer ton adresse de la liste d’attente.</p>
          <input type="hidden" name="token" value={token} />
          <button className="btn btn-ink" type="submit">Me désinscrire</button>
        </form>
      ) : (
        <p className="lede">Ce lien n’est pas valide. Écris-nous pour qu’on supprime ton adresse.</p>
      )}
      <Link className="text-[0.875rem] text-ink-soft hover:underline" href="/">← Retour à l’accueil</Link>
    </main>
  );
}
