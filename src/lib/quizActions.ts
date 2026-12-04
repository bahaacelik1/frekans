/*
 * Söz/şarkı yarışması işlemleri — hem Sahne ekranı hem Admin panelindeki
 * cevap anahtarı aynı fonksiyonları kullanır (telefondan da yönetilebilir).
 */
import { addScore, setQuiz, type QuizState } from "./firebase";
import type { Group } from "./grouping";
import { pickQuestions } from "./quiz";

export const QUESTION_TIME = 30;
export const QUESTIONS_PER_GROUP = 4;

export const emptyQuiz = (used: string[] = []): QuizState => ({
  groupId: null, questionIds: [], index: 0, revealed: false, hint: 0, startedAt: null, used, awarded: [],
});

export const currentQid = (q?: QuizState | null) => q?.questionIds?.[q.index] ?? null;
export const timeLeft = (q: QuizState | null | undefined, now: number) =>
  q?.startedAt ? Math.max(0, QUESTION_TIME - Math.floor((now - q.startedAt) / 1000)) : QUESTION_TIME;

export function callGroup(g: Group, q?: QuizState | null) {
  const used = q?.used ?? [];
  const ids = pickQuestions(g, used, QUESTIONS_PER_GROUP);
  return setQuiz({ groupId: g.id, questionIds: ids, index: 0, revealed: false, hint: 0, startedAt: Date.now(), used: [...used, ...ids], awarded: q?.awarded ?? [] });
}
export function nextQuestion(q: QuizState) {
  if (q.index + 1 >= q.questionIds.length) return setQuiz({ ...emptyQuiz(q.used), awarded: q.awarded ?? [] });
  return setQuiz({ ...q, index: q.index + 1, revealed: false, hint: 0, startedAt: Date.now() });
}
export const revealAnswer = (q: QuizState) => setQuiz({ ...q, revealed: true });
export const giveHint = (q: QuizState) => setQuiz({ ...q, hint: (q.hint ?? 0) + 1 });
export async function markCorrect(q: QuizState, now: number) {
  const qid = currentQid(q);
  if (!q.groupId || !qid || (q.awarded ?? []).includes(qid)) return;
  const pts = Math.max(4, 10 - (q.hint ?? 0) * 3) + (timeLeft(q, now) > 15 ? 2 : 0);
  await setQuiz({ ...q, revealed: true, awarded: [...(q.awarded ?? []), qid] });
  await addScore(q.groupId, pts);
}
export const isAwarded = (q?: QuizState | null) => !!q && (q.awarded ?? []).includes(currentQid(q) ?? "");
