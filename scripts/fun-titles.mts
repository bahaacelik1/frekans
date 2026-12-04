import { simulateBots } from "../src/lib/simulate.ts";
import { funTitle } from "../src/lib/music.ts";
const c: Record<string, number> = {};
simulateBots(300).forEach((m) => { const t = funTitle(m.profile).title; c[t] = (c[t] ?? 0) + 1; });
console.log(Object.entries(c).sort((a, b) => b[1] - a[1]));
