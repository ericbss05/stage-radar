import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BASE, EXTRA, POSTES, QUOTA, scoreOf, slug, ascii, titleFor, demoCv, type Company, type CvData, type Famille } from "./data";

export interface Contact { kind: "person" | "generic"; title: string }
export interface Lookup { state: "waiting" | "running" | "queued" | "ready" | "sent" | "not_found" | "no_site"; contact?: Contact; sentAt?: string }
export interface RC extends Company {
  site: { status: "pending" | "found" | "not_found" | "ambiguous"; url?: string };
  rstatus: "new" | "ignored";
  kept: boolean;
  lookup?: Lookup;
}
export interface Profile { type: string; months: string; start: string; city: string; radius: number; jobs: string[]; secteurs: string[]; cv: string | null }
export interface Perms { send: boolean; cv: boolean; nightly: boolean }
export interface Consents { cv: boolean; stats: boolean }
export interface CvState { state: "none" | "analyzing" | "done"; step: number; at: string; data: CvData | null }
export type Stage = "idle" | "discovery" | "qualified" | "ready";

const DEFAULT_PROFILE: Profile = {
  type: "Stage", months: "4 à 6 mois", start: "2027-03-01", city: "Dijon", radius: 30,
  jobs: ["business-development", "marketing-digital"], secteurs: [], cv: "cv-demo.pdf",
};
const today = () => new Date().toLocaleDateString("fr-FR");

interface Ctx {
  companies: RC[]; stage: Stage; undecided: RC[]; kept: RC[]; ignored: RC[];
  P: Profile; setProfile: (p: Profile) => void;
  A: Perms; setA: (a: Partial<Perms>) => void;
  C: Consents; setConsent: (k: keyof Consents, v: boolean) => void;
  account: { name: string; email: string }; setName: (n: string) => void;
  dayUsed: number; histLen: number;
  deckDismissed: boolean; setDeckDismissed: (b: boolean) => void;
  selected: string | null; setSelected: (id: string | null) => void;
  cv: CvState; startAnalysis: (name: string) => void; removeCvItem: (k: keyof CvData, i: number) => void; resetCv: () => void;
  buildRadar: () => void; decide: (dir: "left" | "right") => void; undo: () => void;
  toggleKeep: (id: string) => void; ignore: (id: string) => void; restoreIgnored: () => void;
  send: (id: string) => void; famFor: (c: Company) => Famille; byId: (id: string) => RC | undefined;
  startOnboarded: (p: Profile, cvConsent: boolean) => void;
  setAccountInfo: (a: { name?: string; email: string }) => void;
}
const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("StoreProvider manquant");
  return c;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [companies, setCompanies] = useState<RC[]>([]);
  const cRef = useRef<RC[]>([]);
  const [stage, setStage] = useState<Stage>("idle");
  const stageRef = useRef<Stage>("idle");
  const [P, setP] = useState<Profile>(DEFAULT_PROFILE);
  const pRef = useRef(P);
  const [A, setAState] = useState<Perms>({ send: true, cv: true, nightly: true });
  const aRef = useRef(A);
  const [C, setC] = useState<Consents>({ cv: true, stats: true });
  const [account, setAccount] = useState({ name: "Étudiant·e démo", email: "demo@etudiant.fr" });
  const [dayUsed, setDayUsed] = useState(0);
  const dayRef = useRef(0);
  const hist = useRef<{ id: string; dir: "left" | "right" }[]>([]);
  const [histLen, setHistLen] = useState(0);
  const [deckDismissed, setDeckDismissed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [cv, setCv] = useState<CvState>({ state: "done", step: 0, at: today(), data: demoCv() });
  const cvRun = useRef(0);
  const token = useRef(0);
  const timers = useRef<number[]>([]);
  const cache = useRef(new Map<string, { status: "found" | "not_found"; contact?: Contact }>());
  const queueTimer = useRef(false);
  const cronPlanned = useRef(false);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const setStageBoth = (s: Stage) => { stageRef.current = s; setStage(s); };
  const set = useCallback((fn: (l: RC[]) => RC[]) => { cRef.current = fn(cRef.current); setCompanies(cRef.current); }, []);
  const patch = useCallback((id: string, p: Partial<RC>) => set((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c))), [set]);
  const byId = useCallback((id: string) => cRef.current.find((c) => c.id === id), []);
  const setDay = (n: number) => { dayRef.current = n; setDayUsed(n); };

  const famFor = useCallback((c: Company): Famille => {
    const av = [...new Set(pRef.current.jobs.map((j) => POSTES.find((x) => x.id === j)?.d).map((d) => (d === "marketing" ? "Marketing" : d === "vente" ? "Vente" : null)).filter(Boolean))] as Famille[];
    if (!av.length) return "Vente";
    const pref: Famille = /publicit|numérique|programmation|systèmes|formation/i.test(c.naf + " " + c.name) ? "Marketing" : "Vente";
    return av.includes(pref) ? pref : av[0];
  }, []);

  const startLookup = useCallback((id: string) => {
    const c = byId(id);
    if (!c || !c.kept) return;
    const L = c.lookup;
    if (L && ["running", "ready", "not_found", "sent", "no_site"].includes(L.state)) return;
    const fam = famFor(c), key = c.siren + "|" + fam, tk = token.current;
    if (c.site.status === "pending") return patch(id, { lookup: { state: "waiting" } });
    if (c.site.status !== "found") return patch(id, { lookup: { state: "no_site" } });
    const hit = cache.current.get(key);
    if (hit) return patch(id, { lookup: hit.status === "found" ? { state: "ready", contact: hit.contact } : { state: "not_found" } });
    if (dayRef.current >= QUOTA) {
      patch(id, { lookup: { state: "queued" } });
      if (!queueTimer.current) {
        queueTimer.current = true;
        // « demain » simulé : le quota se remet à zéro au bout de 20 s
        later(() => {
          queueTimer.current = false; setDay(0);
          cRef.current.filter((x) => x.kept && x.lookup?.state === "queued").sort((a, b) => scoreOf(b) - scoreOf(a)).forEach((x) => { patch(x.id, { lookup: undefined }); startLookup(x.id); });
        }, 20000);
      }
      return;
    }
    patch(id, { lookup: { state: "running" } });
    setDay(dayRef.current + 1);
    later(() => {
      if (tk !== token.current) return;
      if (c.contactable) {
        const contact: Contact = { kind: "person", title: titleFor(c, fam) };
        cache.current.set(key, { status: "found", contact }); patch(id, { lookup: { state: "ready", contact } });
      } else if (c.generic) {
        const contact: Contact = { kind: "generic", title: "Adresse générale" };
        cache.current.set(key, { status: "found", contact }); patch(id, { lookup: { state: "ready", contact } });
      } else {
        cache.current.set(key, { status: "not_found" }); patch(id, { lookup: { state: "not_found" } });
      }
    }, 2800);
  }, [byId, famFor, patch]);

  const resolveSite = useCallback((c: RC, tk: number, delay: number) => {
    later(() => {
      if (tk !== token.current) return;
      const st = c.siteOutcome;
      patch(c.id, { site: st === "found" ? { status: "found", url: `www.${slug(c.name)}.example` } : { status: st } });
      if (cRef.current.every((x) => x.site.status !== "pending")) setStageBoth("ready");
      const cur = byId(c.id);
      if (cur?.kept && cur.lookup?.state === "waiting") { patch(c.id, { lookup: undefined }); startLookup(c.id); }
    }, delay);
  }, [patch, byId, startLookup]);

  const wrap = (c: Company): RC => ({ ...c, site: { status: "pending" }, rstatus: "new", kept: false });

  const buildRadar = useCallback(() => {
    timers.current.forEach(clearTimeout); timers.current = []; token.current++;
    const tk = token.current;
    hist.current = []; setHistLen(0); setDeckDismissed(false); cronPlanned.current = false;
    set(() => []); setSelected(null); setStageBoth("discovery");
    later(() => {
      if (tk !== token.current) return;
      set(() => BASE.map(wrap)); setStageBoth("qualified");
      cRef.current.forEach((c, i) => resolveSite(c, tk, 700 + i * 450));
    }, 1600);
  }, [set, resolveSite]);

  // Rafraîchissement nocturne simulé : de nouvelles entreprises arrivent ~45 s après le premier classement
  useEffect(() => {
    if (stage !== "ready" || cronPlanned.current) return;
    cronPlanned.current = true;
    const tk = token.current;
    later(() => {
      if (tk !== token.current || !aRef.current.nightly) return;
      set((l) => [...l, ...EXTRA.map(wrap)]); setStageBoth("qualified"); setDeckDismissed(false);
      cRef.current.filter((c) => c.fresh).forEach((c, i) => resolveSite(c, tk, 600 + i * 600));
    }, 45000);
  }, [stage, set, resolveSite]);

  const ranked = useMemo(() => companies.slice().sort((a, b) => scoreOf(b) - scoreOf(a)), [companies]);
  const undecided = useMemo(() => ranked.filter((c) => !c.kept && c.rstatus !== "ignored"), [ranked]);
  const kept = useMemo(() => companies.filter((c) => c.kept), [companies]);
  const ignored = useMemo(() => companies.filter((c) => c.rstatus === "ignored" && !c.kept), [companies]);

  const decide = useCallback((dir: "left" | "right") => {
    const c = cRef.current.filter((x) => !x.kept && x.rstatus !== "ignored").sort((a, b) => scoreOf(b) - scoreOf(a))[0];
    if (!c) return;
    if (dir === "right") { patch(c.id, { kept: true }); startLookup(c.id); } else patch(c.id, { rstatus: "ignored" });
    hist.current.push({ id: c.id, dir }); setHistLen(hist.current.length);
  }, [patch, startLookup]);
  const undo = useCallback(() => {
    const h = hist.current.pop(); setHistLen(hist.current.length);
    if (!h) return;
    patch(h.id, h.dir === "right" ? { kept: false } : { rstatus: "new" });
  }, [patch]);
  const toggleKeep = (id: string) => {
    const c = byId(id); if (!c) return;
    patch(id, { kept: !c.kept, rstatus: c.kept ? "ignored" : "new" });
    if (!c.kept) startLookup(id);
  };
  const ignore = (id: string) => {
    const c = byId(id); if (!c) return;
    patch(id, { rstatus: c.rstatus === "ignored" ? "new" : "ignored" });
  };
  const restoreIgnored = () => { set((l) => l.map((c) => (c.rstatus === "ignored" && !c.kept ? { ...c, rstatus: "new" } : c))); hist.current = []; setHistLen(0); setDeckDismissed(false); };
  const send = (id: string) => { const c = byId(id); if (c?.lookup) patch(id, { lookup: { ...c.lookup, state: "sent", sentAt: today() } }); };

  const setProfile = (p: Profile) => { pRef.current = p; setP(p); };
  const setA = (a: Partial<Perms>) => { aRef.current = { ...aRef.current, ...a }; setAState(aRef.current); };
  const setConsent = (k: keyof Consents, v: boolean) => setC((c) => ({ ...c, [k]: v }));

  const resetCv = () => { cvRun.current++; setCv({ state: "none", step: 0, at: "", data: null }); setProfile({ ...pRef.current, cv: null }); };
  const startAnalysis = (name: string) => {
    const run = ++cvRun.current;
    setProfile({ ...pRef.current, cv: name });
    setCv({ state: "analyzing", step: 0, at: "", data: null });
    [800, 1700, 2600].forEach((ms, i) => window.setTimeout(() => {
      if (run !== cvRun.current) return;
      if (i < 2) setCv((s) => ({ ...s, step: i + 1 }));
      else setCv({ state: "done", step: 2, at: today(), data: demoCv() });
    }, ms));
  };
  const removeCvItem = (k: keyof CvData, i: number) => setCv((s) => (s.data ? { ...s, data: { ...s.data, [k]: (s.data[k] as unknown[]).filter((_, j) => j !== i) } as CvData } : s));

  const startOnboarded = (p: Profile, cvConsent: boolean) => {
    setProfile({ ...p, cv: cvConsent ? p.cv : null });
    setConsent("cv", cvConsent);
    if (cvConsent && p.cv) startAnalysis(p.cv); else { cvRun.current++; setCv({ state: "none", step: 0, at: "", data: null }); }
    buildRadar();
  };

  const value: Ctx = {
    companies, stage, undecided, kept, ignored, P, setProfile, A, setA, C, setConsent, account,
    setName: (name) => setAccount((a) => ({ ...a, name })), dayUsed, histLen, deckDismissed, setDeckDismissed, selected, setSelected,
    cv, startAnalysis, removeCvItem, resetCv, buildRadar, decide, undo, toggleKeep, ignore, restoreIgnored, send, famFor, byId, startOnboarded,
    setAccountInfo: (a) => setAccount((x) => ({ name: a.name || x.name, email: a.email })),
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const initials = (n: string) => n.split(/\s+/).slice(0, 2).map((w) => (w[0] ?? "").toUpperCase()).join("");
export { ascii };
