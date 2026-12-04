/*
 * Katalogdaki her sanatçı/şarkı için iTunes Search API'den kapak görseli ve
 * 30 sn önizleme adresi çeker, src/data/media.json dosyasına yazar.
 * Etkinlikte 100 telefon aynı Wi-Fi'dan iTunes'a gitmesin diye önceden yapılır.
 * Çalıştır:  npm run artwork      (yalnızca eksikleri çeker)
 *            npm run artwork -- --all   (hepsini yeniden çeker)
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { ARTISTS, SONGS } from "../src/data/catalog.ts";

type Media = { art?: string; preview?: string; url?: string; matched?: string; ok: boolean };
const OUT = new URL("../src/data/media.json", import.meta.url);
const media: Record<string, Media> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const all = process.argv.includes("--all");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const norm = (s: string) =>
  s.replace(/İ/g, "i").replace(/ı/g, "i").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

async function search(term: string, entity = "song", limit = 10) {
  const u = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=${entity}&limit=${limit}&country=TR`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await fetch(u);
    if (r.ok) return (await r.json()).results as any[];
    await sleep(15000);
  }
  return [];
}

const big = (u?: string) => u?.replace(/\/\d+x\d+bb\./, "/600x600bb.");

async function main() {
  const artistName = Object.fromEntries(ARTISTS.map((x) => [x.id, x.name]));
  let n = 0;
  for (const ar of ARTISTS) {
    if (!all && media[ar.id]?.ok) continue;
    const res = await search(ar.name, "song", 15);
    const hit = res.find((r) => norm(r.artistName).includes(norm(ar.name))) ?? res[0];
    media[ar.id] = hit
      ? { art: big(hit.artworkUrl100), preview: hit.previewUrl, url: hit.trackViewUrl, matched: `${hit.artistName} — ${hit.trackName}`, ok: norm(hit.artistName).includes(norm(ar.name)) }
      : { ok: false };
    console.log(media[ar.id].ok ? "✓" : "✗", ar.name, "→", media[ar.id].matched ?? "bulunamadı");
    writeFileSync(OUT, JSON.stringify(media, null, 1));
    await sleep(3200); n++;
  }
  for (const s of SONGS) {
    if (!all && media[s.id]?.ok) continue;
    const an = artistName[s.artistId] ?? "";
    const res = await search(`${s.title} ${an}`, "song", 10);
    const want = norm(s.title);
    const hit =
      res.find((r) => norm(r.trackName).startsWith(want) && norm(r.artistName).includes(norm(an))) ??
      res.find((r) => norm(r.trackName).includes(want)) ??
      res[0];
    const ok = !!hit && norm(hit.trackName).includes(want);
    media[s.id] = hit
      ? { art: big(hit.artworkUrl100), preview: hit.previewUrl, url: hit.trackViewUrl, matched: `${hit.artistName} — ${hit.trackName}`, ok }
      : { ok: false };
    console.log(ok ? "✓" : "✗", s.title, "/", an, "→", media[s.id].matched ?? "bulunamadı");
    writeFileSync(OUT, JSON.stringify(media, null, 1));
    await sleep(3200); n++;
  }
  console.log(`\nBitti. ${n} kayıt işlendi.`);
}
main();
