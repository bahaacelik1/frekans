import type { Participant } from "./firebase";
import type { Group } from "./grouping";

/** Her grup için buluşma kodunu doğru girmiş üyeler (kodu tutan hariç) */
export function meetStatus(groups: Group[], participants: Participant[]) {
  const pm = new Map(participants.map((p) => [p.uid, p]));
  const met: Record<string, string[]> = {};
  groups.forEach((g) => {
    met[g.id] = g.code
      ? g.members.filter((m) => m.uid !== g.holder && pm.get(m.uid)?.meet?.gid === g.id && pm.get(m.uid)?.meet?.code === g.code).map((m) => m.uid)
      : [];
  });
  const withCode = groups.filter((g) => g.code);
  const isDone = (g: Group) => !!g.code && met[g.id].length >= g.members.length - 1;
  return { met, isDone, total: withCode.length, done: withCode.filter(isDone).length };
}
