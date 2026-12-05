/*
 * YÜK TESTİ — gerçek Firebase üzerinde N sanal telefon:
 * anonim giriş → katılım → state/main dinleme → 20+20 seçim yazma.
 * Kullanım: npx tsx scripts/load-test.ts 60
 * Sonra admin panelinden "Her şeyi sıfırla" ile temizlenir.
 */
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { doc, initializeFirestore, memoryLocalCache, onSnapshot, setDoc, updateDoc, serverTimestamp, terminate } from "firebase/firestore";
import { firebaseConfig } from "../src/lib/firebaseConfig.ts";
import { ARTIST_ITEMS, SONG_ITEMS, ROUNDS, buildProfile, nextDuel, type Pick } from "../src/lib/music.ts";

const N = Number(process.argv[2] ?? 60);
// --wait: oyun bitince yönetici "Yayınla"ya basana kadar bekle, eşleşmenin kaç ms'de geldiğini ölç
const WAIT = process.argv.includes("--wait");
const received: number[] = [];
let groupReadOk = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lat: number[] = [];
const meetLat: number[] = [];
let errors = 0, stateEvents = 0;
const errMsgs = new Set<string>();

async function bot(i: number) {
  const app = initializeApp(firebaseConfig, `bot${i}`);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { localCache: memoryLocalCache(), ignoreUndefinedProperties: true });
  const t0 = Date.now();
  const cred = await signInAnonymously(auth);
  const uid = cred.user.uid;
  const ref = doc(db, "participants", uid);
  await setDoc(ref, { uid, name: `Yük Testi ${String(i + 1).padStart(3, "0")}`, avatar: i % 8, seed: i * 7919, joinedAt: serverTimestamp() });
  const joinMs = Date.now() - t0;
  const unsub = onSnapshot(doc(db, "state", "main"), () => stateEvents++, () => errors++);
  const all: Pick[] = [];
  for (const [key, pool] of [["g1", ARTIST_ITEMS], ["g2", SONG_ITEMS]] as const) {
    const picks: Pick[] = [];
    for (let r = 0; r < ROUNDS; r++) {
      const d = nextDuel(pool, picks, [], i * 31 + (key === "g2" ? 7 : 0));
      if (!d) break;
      picks.push({ w: d[Math.random() < 0.5 ? 0 : 1].id, l: d[0].id });
      picks[picks.length - 1].l = picks[picks.length - 1].w === d[0].id ? d[1].id : d[0].id;
      await sleep(400 + Math.random() * 900); // insan hızına yakın, biraz daha hızlı
      const done = r === ROUNDS - 1;
      const s = Date.now();
      try {
        await updateDoc(ref, { [key]: { picks, skipped: [], done }, ...(done ? { profile: buildProfile([...all, ...picks]) } : {}) });
        lat.push(Date.now() - s);
      } catch (e) { errors++; errMsgs.add((e as Error).message.slice(0, 80)); }
    }
    all.push(...picks);
  }
  // Buluşma kodu yazımı (kurallar kabul ediyor mu + hız)
  const ms = Date.now();
  try { await updateDoc(ref, { meet: { gid: "yuk-testi", code: "000000" } }); meetLat.push(Date.now() - ms); }
  catch (e) { errors++; errMsgs.add("meet: " + (e as Error).message.slice(0, 80)); }
  unsub();
  if (WAIT) {
    console.log(`bot ${i + 1} oyunu bitirdi, eşleşme bekleniyor…`);
    await new Promise<void>((resolve) => {
      let prev: string | undefined;
      const off = onSnapshot(doc(db, "state", "main"), async (d) => {
        const data = d.data() as { assign?: Record<string, string>; updatedAt?: { toMillis(): number } } | undefined;
        const gid = data?.assign?.[uid];
        if (gid && gid !== prev) {
          prev = gid;
          const pub = data?.updatedAt?.toMillis?.() ?? Date.now();
          received.push(Date.now() - pub);
          const { getDoc } = await import("firebase/firestore");
          const g = await getDoc(doc(db, "groups", gid));
          if (g.exists() && (g.data().members as { uid: string }[]).some((m) => m.uid === uid)) groupReadOk++;
          off(); resolve();
        }
      });
      setTimeout(() => { off(); resolve(); }, 20 * 60 * 1000);
    });
  }
  await terminate(db);
  return joinMs;
}

const start = Date.now();
const joins = await Promise.all(Array.from({ length: N }, (_, i) => sleep(Math.random() * 3000).then(() => bot(i)).catch((e) => { errors++; errMsgs.add(String(e).slice(0, 100)); return -1; })));
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) * p)] ?? 0; };
const ok = joins.filter((j) => j >= 0);
console.log(`Sanal telefon: ${N}  |  başarıyla katılan: ${ok.length}  |  süre: ${((Date.now() - start) / 1000).toFixed(1)} sn`);
console.log(`Katılım süresi (giriş+kayıt): ort ${Math.round(ok.reduce((s, x) => s + x, 0) / (ok.length || 1))} ms, en kötü ${Math.max(...ok)} ms`);
console.log(`Seçim yazma: ${lat.length} işlem  |  p50 ${q(lat, 0.5)} ms  p95 ${q(lat, 0.95)} ms  en kötü ${Math.max(...lat)} ms`);
console.log(`Buluşma kodu yazma: ${meetLat.length}/${ok.length}  |  p50 ${q(meetLat, 0.5)} ms  en kötü ${Math.max(0, ...meetLat)} ms`);
console.log(`Hata: ${errors}  ${[...errMsgs].join(" | ")}`);
console.log(`state/main dinleme olayı: ${stateEvents}`);
if (WAIT) console.log(`Eşleşmesi gelen: ${received.length}/${ok.length}  |  grup kartı okunabilen: ${groupReadOk}  |  yayından ekrana gecikme: en kötü ${Math.max(0, ...received)} ms`);
process.exit(0);
