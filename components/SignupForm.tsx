"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribe, type SubscribeState } from "@/app/actions";
import { CONSENT_TEXT } from "@/lib/site";

const initial: SubscribeState = { status: "idle", message: "" };

/** Inscription à la liste d'attente : un email et une case de consentement. */
export default function SignupForm() {
  const [state, action, pending] = useActionState(subscribe, initial);
  const ok = state.status === "ok";

  return (
    <form action={action} className="mx-auto mt-10 grid max-w-[520px] gap-3 text-left motion-safe:animate-settle [animation-delay:300ms]" noValidate>
      <input type="hidden" name="source" value="hero" />
      <input type="hidden" name="kind" value="both" />
      {/* Champ piège anti-robots : invisible pour les humains. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Entreprise
          <input type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <div className="glass-dark flex flex-col gap-2 rounded-3xl p-2 sm:flex-row sm:items-center sm:rounded-full sm:p-1.5 sm:pl-5">
        <label className="block min-w-0 flex-1 px-3 pt-2 sm:p-0">
          <span className="sr-only">Adresse email</span>
          <input
            className="w-full bg-transparent text-[1rem] text-white outline-none placeholder:text-white/45"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="ton.adresse@exemple.fr"
            defaultValue={state.email ?? ""}
            required
            disabled={ok}
          />
        </label>
        <button className="btn btn-white shrink-0 max-sm:w-full" type="submit" disabled={pending || ok}>
          {pending ? "Envoi…" : "Réserver ma place"}
        </button>
      </div>
      <label className="flex cursor-pointer items-start gap-3 px-2 text-[0.8125rem] text-white/70">
        <input className="mt-0.5 size-4 shrink-0 accent-orange-500" type="checkbox" name="consent" required disabled={ok} />
        <span>
          {CONSENT_TEXT} Réservé aux majeurs.{" "}
          <Link className="underline underline-offset-4 hover:text-white" href="/politique-de-confidentialite">Politique de confidentialité</Link>
        </span>
      </label>
      <p className="px-2 text-center text-[0.8125rem] text-white/55">Gratuit. Un seul email quand Stage Radar ouvre.</p>
      <p
        className={`min-h-5 px-2 text-[0.875rem] font-medium ${state.status === "error" ? "text-orange-300" : "text-white"}`}
        role="status"
        aria-live="polite"
      >
        {state.message}
      </p>
    </form>
  );
}
