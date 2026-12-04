import { simulateBots } from "../src/lib/simulate.ts";
import { makeGroups, overallCompat, summarize } from "../src/lib/grouping.ts";
import { cosine } from "../src/lib/music.ts";

const N = Number(process.argv[2] ?? 90);
const bots = simulateBots(N);

// Profil, gerçek zevki ne kadar yakalıyor?
const fidelity = bots.reduce((s, b) => s + cosine(b.profile.vec, b.taste), 0) / bots.length;
console.log(`Katılımcı: ${N}  |  profil ↔ gerçek zevk benzerliği: ${(fidelity * 100).toFixed(1)}%`);

for (const k of [2, 3, 4, 5]) {
  const t0 = performance.now();
  const gs = makeGroups(bots, k);
  const ms = performance.now() - t0;
  // rastgele gruplamayla kıyas
  const sh = [...bots].sort(() => Math.random() - 0.5);
  const rnd = [];
  let p = 0;
  for (const g of gs) { rnd.push(summarize(sh.slice(p, p + g.members.length))); p += g.members.length; }
  // gerçek zevk üzerinden uyum (profil değil) — dürüst ölçüm
  const trueCompat = (groups: { members: { uid: string }[] }[]) => {
    let s = 0, c = 0;
    for (const g of groups) {
      const T = g.members.map((m) => bots.find((b) => b.uid === m.uid)!.taste);
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { s += cosine(T[i], T[j]); c++; }
    }
    return ((s / c) * 100).toFixed(1);
  };
  const sizes = gs.map((g) => g.members.length);
  console.log(
    `k=${k}: ${gs.length} grup [${Math.min(...sizes)}-${Math.max(...sizes)} kişi] | uyum ${overallCompat(gs)}% (rastgele ${overallCompat(rnd)}%) | gerçek zevk benzerliği ${trueCompat(gs)}% vs rastgele ${trueCompat(rnd)}% | ${ms.toFixed(0)} ms`,
  );
  if (k === 4) gs.slice(0, 5).forEach((g) => console.log(`   ${g.id} ${g.name} (${g.compat}%): ${g.members.map((m) => m.label).join(" · ")}`));
}
