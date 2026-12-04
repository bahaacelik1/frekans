import { lazy, Suspense, useEffect, useState } from "react";
import ParticipantApp from "./pages/Participant";

const Admin = lazy(() => import("./pages/Admin"));
const AdminGate = lazy(() => import("./pages/Admin").then((m) => ({ default: m.AdminGate })));
const Stage = lazy(() => import("./pages/Stage"));

function useHash() {
  const [h, setH] = useState(location.hash);
  useEffect(() => {
    const on = () => setH(location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return h.replace(/^#\/?/, "");
}

export default function App() {
  const route = useHash();
  if (route.startsWith("admin") || route.startsWith("sahne")) {
    return (
      <Suspense fallback={<main className="shell"><p className="muted">Yükleniyor…</p></main>}>
        <AdminGate>{route.startsWith("sahne") ? <Stage /> : <Admin />}</AdminGate>
      </Suspense>
    );
  }
  return <ParticipantApp />;
}
