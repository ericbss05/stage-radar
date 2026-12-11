import { HashRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useCallback } from "react";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";
import { LoadingPage } from "@/components/Loading";
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import Radar from "@/pages/Radar";
import Profile from "@/pages/Profile";
import { SignIn, SignUp } from "@/pages/Auth";

function Chargement() {
  const nav = useNavigate();
  const done = useCallback(() => nav("/app/radar", { replace: true }), [nav]);
  return <LoadingPage onDone={done} />;
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/connexion" element={<SignIn />} />
          <Route path="/inscription" element={<SignUp />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/chargement" element={<Chargement />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Navigate to="radar" replace />} />
            <Route path="radar" element={<Radar />} />
            <Route path="profil" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </StoreProvider>
  );
}
