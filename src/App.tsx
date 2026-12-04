import { lazy, Suspense, useEffect, useState } from "react";
import ParticipantApp from "./pages/Participant";
import { useNewVersion } from "./lib/version";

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

/** Yeni sürüm çıkınca: katılımcı sessizce yenilenir, admin/sahne uyarı görür */
function UpdateWatcher({ auto }: { auto: boolean }) {
  const stale = useNewVersion();
  useEffect(() => { if (stale && auto) location.reload(); }, [stale, auto]);
  if (!stale || auto) return null;
  return (
    <button className="update-bar" onClick={() => location.reload()}>
      Yeni sürüm yayında — yenilemek için dokun
    </button>
  );
}

export default function App() {
  const route = useHash();
  if (route.startsWith("admin") || route.startsWith("sahne")) {
    return (
      <>
      <UpdateWatcher auto={false} />
      <Suspense fallback={<main className="shell"><p className="muted">Yükleniyor…</p></main>}>
        <AdminGate>{route.startsWith("sahne") ? <Stage /> : <Admin />}</AdminGate>
      </Suspense>
      </>
    );
  }
  return <><UpdateWatcher auto /><ParticipantApp /></>;
}
