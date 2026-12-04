/*
 * Sürüm denetimi: GitHub Pages'e yeni sürüm çıkınca açık kalmış eski sekmeler
 * (özellikle saatlerdir açık admin sekmesi) bunu fark eder.
 */
import { useEffect, useState } from "react";

declare const __BUILD_ID__: string;
export const BUILD_ID = typeof __BUILD_ID__ !== "undefined" ? __BUILD_ID__ : "dev";

async function latest(): Promise<string | null> {
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) return null;
    return ((await r.json()) as { build?: string }).build ?? null;
  } catch { return null; }
}

/** Yeni sürüm yayındaysa true döner. Her 45 sn'de ve sekmeye dönüldüğünde kontrol eder. */
export function useNewVersion() {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (import.meta.env.DEV) return;
    let alive = true;
    const check = async () => { const b = await latest(); if (alive && b && b !== BUILD_ID) setStale(true); };
    check();
    const t = setInterval(check, 45_000);
    const vis = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", vis);
    return () => { alive = false; clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return stale;
}

/** Eski sürümle yayınlamayı engellemek için: eylemden hemen önce kontrol */
export async function isOutdated() {
  if (import.meta.env.DEV) return false;
  const b = await latest();
  return !!b && b !== BUILD_ID;
}
