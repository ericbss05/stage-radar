import { createContext, useContext, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Moon, Sun, User, SlidersHorizontal, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore, initials } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { RadarMark } from "@/components/Logo";
import { SettingsDialog } from "@/components/dialogs/SettingsDialog";
import { SearchDialog } from "@/components/dialogs/SearchDialog";
import { CvDialog } from "@/components/dialogs/CvDialog";
import { SendDialog } from "@/components/dialogs/SendDialog";
import { Loading } from "@/components/Loading";
import { useEffect } from "react";

interface Ui { openSettings: (tab?: string, msg?: string) => void; openSearch: () => void; openCv: () => void; openSend: (id: string) => void }
const UiCtx = createContext<Ui | null>(null);
export const useUi = () => useContext(UiCtx)!;

const navCls = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex flex-col items-center gap-[3px] rounded-xl px-1.5 py-2 text-[12px] font-medium text-ink-soft hover:bg-ink/5 hover:text-ink dark:text-white/65 dark:hover:bg-white/[.07] dark:hover:text-white",
    "min-w-[62px] lg:h-9 lg:w-full lg:min-w-0 lg:flex-row lg:gap-2.5 lg:rounded-[10px] lg:px-2.5 lg:py-0 lg:text-[14px]",
    isActive && "bg-ink/[.07] font-semibold text-ink dark:bg-white/10 dark:text-white"
  );
const ico = "size-5 shrink-0 lg:size-4";

export function AppShell() {
  const { account, stage, buildRadar } = useStore();
  const { dark, toggle } = useTheme();
  const nav = useNavigate();
  const [settings, setSettings] = useState<{ open: boolean; tab: string; msg?: string }>({ open: false, tab: "compte" });
  const [search, setSearch] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  const [sendId, setSendId] = useState<string | null>(null);

  useEffect(() => { if (stage === "idle") buildRadar(); }, [stage, buildRadar]);

  const ui: Ui = {
    openSettings: (tab = "compte", msg) => setSettings({ open: true, tab, msg }),
    openSearch: () => setSearch(true), openCv: () => setCvOpen(true), openSend: setSendId,
  };

  if (stage === "idle") return <div className="grid min-h-dvh place-items-center"><Loading label="Chargement de ton radar…" /></div>;

  return (
    <UiCtx.Provider value={ui}>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Aller au contenu</a>
      <div className="lg:grid lg:grid-cols-[256px_minmax(0,1fr)] lg:bg-panel lg:dark:bg-[#0b0b0c]">
        <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-ink/[.08] bg-white px-2 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 dark:border-white/10 dark:bg-win lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:gap-2 lg:border-0 lg:bg-transparent lg:p-2 lg:dark:bg-transparent">
          <div className="hidden items-center gap-2.5 p-2 lg:flex">
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink text-white dark:bg-white dark:text-ink"><RadarMark /></div>
            <div className="min-w-0 leading-tight"><p className="text-[14px] font-semibold">Stage Radar</p><p className="muted text-[12px]">Recherche de stage</p></div>
          </div>
          <div className="flex flex-[2] lg:flex-none lg:flex-col">
            <p className="muted hidden px-2.5 py-2 text-[12px] font-medium lg:block">Menu</p>
            <ul className="flex w-full justify-around gap-1 lg:flex-col lg:justify-start lg:gap-0.5">
              <li><NavLink to="/app/radar" className={navCls}><RadarMark className={ico} /><span className="lg:hidden">Radar</span><span className="hidden lg:inline">Mon radar</span></NavLink></li>
              <li><NavLink to="/app/profil" className={navCls}><User className={ico} /><span className="lg:hidden">Profil</span><span className="hidden lg:inline">Mon profil</span></NavLink></li>
            </ul>
          </div>
          <div className="flex flex-1 lg:mt-auto lg:flex-none">
            <ul className="flex w-full justify-around gap-1 lg:flex-col lg:gap-0.5">
              <li className="hidden lg:block"><button type="button" onClick={toggle} aria-pressed={dark} className={navCls({ isActive: false })}>{dark ? <Sun className={ico} /> : <Moon className={ico} />}<span>{dark ? "Mode clair" : "Mode sombre"}</span></button></li>
              <li><button type="button" onClick={() => ui.openSettings()} aria-haspopup="dialog" className={navCls({ isActive: false })}><SlidersHorizontal className={ico} /><span className="lg:hidden">Réglages</span><span className="hidden lg:inline">Paramètres</span></button></li>
            </ul>
          </div>
          <div className="hidden border-t border-ink/[.08] pt-2 dark:border-white/10 lg:block">
            <button type="button" onClick={() => ui.openSettings()} className="flex w-full items-center gap-2.5 rounded-[10px] p-2 text-left hover:bg-ink/5 dark:hover:bg-white/[.07]">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink/[.08] text-[12px] font-semibold dark:bg-white/10">{initials(account.name)}</span>
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[14px] font-semibold">{account.name}</span><span className="muted block truncate text-[12px]">{account.email}</span></span>
              <ChevronsUpDown className="muted size-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </nav>

        <div className="min-w-0 lg:m-2 lg:ml-0 lg:min-h-[calc(100dvh-16px)] lg:rounded-[20px] lg:bg-white lg:shadow-[0_0_0_1px_rgb(11_11_12/.05),0_1px_2px_rgb(11_11_12/.06),0_8px_20px_-10px_rgb(11_11_12/.14)] lg:dark:bg-win lg:dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/.07)]">
          <div className="flex items-center justify-between px-5 py-4 sm:px-8 lg:hidden">
            <div className="flex items-center gap-2.5 text-[15px] font-medium"><span aria-hidden="true" className="size-1.5 rounded-full bg-accent-500" />Stage Radar</div>
            <button type="button" className="linkbtn" onClick={toggle} aria-pressed={dark}>{dark ? "Mode clair" : "Mode sombre"}</button>
          </div>
          <Outlet />
        </div>
      </div>

      <SettingsDialog open={settings.open} tab={settings.tab} msg={settings.msg} onOpenChange={(o) => setSettings((s) => ({ ...s, open: o, msg: o ? s.msg : undefined }))} onTab={(t) => setSettings((s) => ({ ...s, tab: t }))} onLogout={() => nav("/connexion")} />
      <SearchDialog open={search} onOpenChange={setSearch} />
      <CvDialog open={cvOpen} onOpenChange={setCvOpen} />
      <SendDialog id={sendId} onClose={() => setSendId(null)} onNeedPermission={() => { setSendId(null); ui.openSettings("confidentialite", "Active l’envoi de candidatures pour continuer."); }} />
    </UiCtx.Provider>
  );
}
