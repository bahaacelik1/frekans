/*
 * CEVAP ANAHTARI — yalnızca yönetici panelinde görünür (projeksiyonda değil).
 * Telefonundan admin panelini açarak soruları yönetebilir, cevabı önceden görebilirsin.
 */
import { Check, ChevronRight, Eye, KeyRound, Lightbulb, Megaphone } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuizState } from "../lib/firebase";
import type { Group } from "../lib/grouping";
import { ARTIST_NAME } from "../lib/music";
import { getQuestion } from "../lib/quiz";
import { callGroup, currentQid, giveHint, isAwarded, markCorrect, nextQuestion, revealAnswer, timeLeft } from "../lib/quizActions";

export function AnswerKey({ groups }: { groups: Group[] }) {
  const quiz = useQuizState(true);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const active = groups.find((g) => g.id === quiz?.groupId) ?? null;
  const qid = currentQid(quiz);

  return (
    <section className="card stack gap-12" style={{ borderColor: "#facc15" }}>
      <span className="eyebrow" style={{ color: "#facc15" }}><KeyRound size={12} /> Cevap anahtarı · yalnızca sende görünür</span>
      {!active || !quiz ? (
        <>
          <p className="muted" style={{ margin: 0 }}>Sahneye bir grup çağır:</p>
          <div className="row gap-8 wrap">
            {groups.map((g) => (
              <button key={g.id} className="btn ghost sm" style={{ borderColor: g.color }} onClick={() => callGroup(g, quiz)}>
                <Megaphone size={14} /> #{g.index} {g.members.map((m) => m.name).join(" & ")}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="row gap-12" style={{ justifyContent: "space-between" }}>
            <strong>#{active.index} {active.members.map((m) => m.name).join(" & ")}</strong>
            <span className="pill">{timeLeft(quiz, now)} sn · Soru {quiz.index + 1}/{quiz.questionIds.length}</span>
          </div>
          <ol className="stack gap-8" style={{ margin: 0, paddingLeft: 20 }}>
            {quiz.questionIds.map((id, i) => {
              const q = getQuestion(id);
              if (!q) return null;
              const cur = id === qid;
              return (
                <li key={id} style={{ opacity: i < quiz.index ? 0.45 : 1, fontWeight: cur ? 700 : 400, color: cur ? "#facc15" : undefined }}>
                  {q.type === "lyric"
                    ? <>“{q.line.replace("___", "____")}” → <b>{q.answer}</b> <span className="muted">({q.song.title})</span></>
                    : <>İntro → <b>{q.song.title}</b> — {ARTIST_NAME(q.song.artistId)}</>}
                  {(quiz.awarded ?? []).includes(id) && " ✓"}
                </li>
              );
            })}
          </ol>
          <div className="row gap-8 wrap">
            <button className="btn ghost sm" onClick={() => giveHint(quiz)}><Lightbulb size={16} /> İpucu</button>
            <button className="btn ghost sm" onClick={() => revealAnswer(quiz)}><Eye size={16} /> Göster</button>
            <button className="btn sm" disabled={isAwarded(quiz)} onClick={() => markCorrect(quiz, Date.now())}><Check size={16} /> Doğru</button>
            <button className="btn violet sm" onClick={() => nextQuestion(quiz)}>Sonraki <ChevronRight size={16} /></button>
          </div>
        </>
      )}
    </section>
  );
}
