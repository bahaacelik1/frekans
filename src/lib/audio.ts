/*
 * Önizleme oynatıcı — tüm cihazlarda çalışması için:
 *  1) Dokunuşun içinde doğrudan çalmayı dener (iOS bunu şart koşar).
 *  2) iTunes dosyaları "audio/x-m4p" türüyle gelir; bazı Android/Firefox tarayıcıları
 *     bu yüzden reddeder. O durumda dosyayı indirip "audio/mp4" olarak yeniden çalar.
 *  3) iOS'ta sessiz modda da duyulsun diye ses oturumunu "playback" yapar (destekleniyorsa).
 */
import { useEffect, useState } from "react";

export type PlayStatus = "idle" | "loading" | "playing" | "error";
type State = { id: string | null; status: PlayStatus; error?: string };

const el: HTMLAudioElement | null = typeof Audio !== "undefined" ? new Audio() : null;
if (el) {
  el.preload = "none";
  el.setAttribute("playsinline", "");
  el.setAttribute("webkit-playsinline", "");
}
try {
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession) nav.audioSession.type = "playback";
} catch { /* desteklenmiyor */ }

let state: State = { id: null, status: "idle" };
const subs = new Set<(s: State) => void>();
const set = (s: State) => { state = s; subs.forEach((f) => f(s)); };
const blobCache = new Map<string, string>();
let token = 0;

if (el) {
  el.addEventListener("ended", () => set({ id: null, status: "idle" }));
  el.addEventListener("pause", () => { if (state.status === "playing") set({ id: null, status: "idle" }); });
}

async function viaBlob(url: string): Promise<string> {
  const hit = blobCache.get(url);
  if (hit) return hit;
  const r = await fetch(url, { mode: "cors" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = await r.arrayBuffer();
  const obj = URL.createObjectURL(new Blob([buf], { type: "audio/mp4" }));
  blobCache.set(url, obj);
  return obj;
}

export async function playPreview(id: string, url?: string, start = 0) {
  if (!el || !url) return;
  if (state.id === id && (state.status === "playing" || state.status === "loading")) { stopPreview(); return; }
  const my = ++token;
  set({ id, status: "loading" });
  el.pause();
  const tryPlay = async (src: string) => {
    el.src = src;
    el.load();
    await el.play();
    // nakarata denk gelsin diye önizlemenin içinde ileri sar
    if (start > 0 && el.currentTime < start) { try { el.currentTime = start; } catch { /* yok say */ } }
  };
  try {
    // dokunuşun içinde, beklemeden çağrılmalı
    await tryPlay(blobCache.get(url) ?? url);
    if (my === token) set({ id, status: "playing" });
  } catch (e) {
    if (my !== token) return;
    const name = (e as DOMException)?.name;
    if (name === "AbortError") return;
    try {
      const obj = await viaBlob(url);
      if (my !== token) return;
      await tryPlay(obj);
      if (my === token) set({ id, status: "playing" });
    } catch {
      if (my !== token) return;
      set({
        id,
        status: "error",
        error: name === "NotAllowedError" ? "Ses başlatılamadı, tekrar dokun." : "Bu cihazda önizleme açılamadı.",
      });
    }
  }
}

export function stopPreview() {
  token++;
  el?.pause();
  set({ id: null, status: "idle" });
}

export function usePreviewState() {
  const [s, setS] = useState(state);
  useEffect(() => { subs.add(setS); return () => { subs.delete(setS); }; }, []);
  return s;
}

/** Tanı amaçlı: anlık oynatıcı durumu */
export const previewState = () => state;
