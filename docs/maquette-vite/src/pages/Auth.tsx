import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { Brand } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.900h5.600a4.800 4.800 0 0 1-2.100 3.200v2.600h3.400c2-1.800 3.100-4.500 3.100-7.700Z" /><path fill="#34A853" d="M12 22c2.800 0 5.200-.9 6.900-2.500l-3.400-2.600c-.9.600-2.100 1-3.500 1-2.700 0-5-1.800-5.800-4.300H2.700v2.700A10 10 0 0 0 12 22Z" /><path fill="#FBBC05" d="M6.200 13.600a6 6 0 0 1 0-3.800V7.100H2.700a10 10 0 0 0 0 9.200l3.500-2.700Z" /><path fill="#EA4335" d="M12 6c1.500 0 2.900.5 4 1.600l3-3A10 10 0 0 0 2.700 7.100l3.500 2.700C7 7.800 9.300 6 12 6Z" /></svg>
);

function Shell({ title, sub, children, footer }: { title: string; sub: string; children: React.ReactNode; footer: React.ReactNode }) {
  const { dark, toggle } = useTheme();
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] bg-panel text-ink dark:bg-[#0b0b0c] dark:text-white">
      <header className="mx-auto flex w-full max-w-[1100px] items-center justify-between px-5 py-6"><Link to="/"><Brand /></Link><button type="button" className="linkbtn" aria-pressed={dark} onClick={toggle}>{dark ? "Mode clair" : "Mode sombre"}</button></header>
      <main id="contenu" className="grid place-items-center px-4 py-6">
        <div className="card animate-rise w-full max-w-[440px] p-7 sm:p-9">
          <h1 className="text-[24px] font-semibold tracking-[-0.025em]">{title}</h1>
          <p className="muted mt-1.5 text-[15px]">{sub}</p>
          {children}
        </div>
        <p className="muted mt-6 text-[14px]">{footer}</p>
      </main>
      <p className="muted px-5 pb-6 text-center text-[12px]">Maquette : l’authentification réelle sera assurée par Clerk. Aucun compte n’est créé ici.</p>
    </div>
  );
}

function Social() {
  return (
    <>
      <Button type="button" variant="glass" className="mt-6 w-full gap-3 ring-1 ring-ink/10 dark:ring-white/10"><GoogleIcon />Continuer avec Google</Button>
      <div className="my-5 flex items-center gap-3 text-[13px] muted"><span className="h-px flex-1 bg-ink/10 dark:bg-white/10" />ou<span className="h-px flex-1 bg-ink/10 dark:bg-white/10" /></div>
    </>
  );
}
const Err = ({ children }: { children?: React.ReactNode }) => (children ? <p className="mt-1.5 text-[13px] font-medium text-[#b8430a] dark:text-accent-300" role="alert">{children}</p> : null);
const emailOk = (v: string) => /^\S+@\S+\.\S+$/.test(v);

function Password({ id, value, onChange, error, autoComplete }: { id: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={!!error || undefined} className="pr-11" />
      <button type="button" aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShow(!show)} className="muted absolute right-3 top-1/2 -translate-y-1/2">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
    </div>
  );
}

export function SignIn() {
  const nav = useNavigate();
  const { setAccountInfo } = useStore();
  const [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const [e, setE] = useState<{ email?: string; pw?: string }>({});
  const [busy, setBusy] = useState(false);
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const x: typeof e = {};
    if (!emailOk(email)) x.email = "Entre une adresse email valide.";
    if (!pw) x.pw = "Entre ton mot de passe.";
    setE(x);
    if (Object.keys(x).length) return;
    setBusy(true); setAccountInfo({ email });
    setTimeout(() => nav("/app/radar"), 700);
  };
  return (
    <Shell title="Se connecter" sub="Content de te revoir sur Stage Radar." footer={<>Pas encore de compte ? <Link to="/inscription" className="font-medium text-ink underline underline-offset-4 dark:text-white">S’inscrire</Link></>}>
      <Social />
      <form onSubmit={submit} noValidate className="space-y-4">
        <div><Label htmlFor="email">Adresse email</Label><Input id="email" type="email" value={email} onChange={(v) => setEmail(v.target.value)} autoComplete="email" aria-invalid={!!e.email || undefined} /><Err>{e.email}</Err></div>
        <div><div className="flex items-baseline justify-between"><Label htmlFor="pw">Mot de passe</Label><button type="button" className="linkbtn mb-2 text-[13px]">Mot de passe oublié ?</button></div><Password id="pw" value={pw} onChange={setPw} error={e.pw} autoComplete="current-password" /><Err>{e.pw}</Err></div>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</Button>
      </form>
    </Shell>
  );
}

export function SignUp() {
  const nav = useNavigate();
  const { setAccountInfo } = useStore();
  const [step, setStep] = useState<"form" | "code">("form");
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const [code, setCode] = useState("");
  const [e, setE] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const x: Record<string, string> = {};
    if (!name.trim()) x.name = "Indique ton prénom.";
    if (!emailOk(email)) x.email = "Entre une adresse email valide.";
    if (pw.length < 8) x.pw = "8 caractères minimum.";
    setE(x);
    if (!Object.keys(x).length) setStep("code");
  };
  const verify = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!/^\d{6}$/.test(code)) return setE({ code: "Entre le code à 6 chiffres reçu par email." });
    setBusy(true); setAccountInfo({ name: name.trim(), email });
    setTimeout(() => nav("/onboarding"), 700);
  };

  if (step === "code")
    return (
      <Shell title="Vérifie ton email" sub={`Un code à 6 chiffres a été envoyé à ${email}.`} footer={<button type="button" className="linkbtn" onClick={() => { setStep("form"); setCode(""); setE({}); }}>Modifier mon adresse</button>}>
        <form onSubmit={verify} noValidate className="mt-6 space-y-4">
          <div><Label htmlFor="code">Code de vérification</Label><Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(v) => { setCode(v.target.value.replace(/\D/g, "")); setE({}); }} className="text-center text-[22px] tracking-[.5em]" placeholder="······" aria-invalid={!!e.code || undefined} /><Err>{e.code}</Err>
            <p className="muted mt-2 text-[13px]">Maquette : n’importe quel code à 6 chiffres fonctionne.</p></div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Vérification…" : "Vérifier"}</Button>
          <button type="button" className="linkbtn">Renvoyer le code</button>
        </form>
      </Shell>
    );

  return (
    <Shell title="Créer mon compte" sub="Gratuit pendant la bêta. Ton profil se configure à l’étape suivante." footer={<>Déjà un compte ? <Link to="/connexion" className="font-medium text-ink underline underline-offset-4 dark:text-white">Se connecter</Link></>}>
      <Social />
      <form onSubmit={submit} noValidate className="space-y-4">
        <div><Label htmlFor="name">Prénom</Label><Input id="name" value={name} onChange={(v) => setName(v.target.value)} autoComplete="given-name" aria-invalid={!!e.name || undefined} /><Err>{e.name}</Err></div>
        <div><Label htmlFor="email">Adresse email</Label><Input id="email" type="email" value={email} onChange={(v) => setEmail(v.target.value)} autoComplete="email" aria-invalid={!!e.email || undefined} /><Err>{e.email}</Err>
          <p className="muted mt-1.5 text-[13px]">Les réponses des entreprises arriveront sur cette adresse.</p></div>
        <div><Label htmlFor="pw">Mot de passe</Label><Password id="pw" value={pw} onChange={setPw} error={e.pw} autoComplete="new-password" /><Err>{e.pw}</Err></div>
        <Button type="submit" className="w-full">Continuer</Button>
      </form>
    </Shell>
  );
}
