/*
 * SAHNE EKRANI — projeksiyona yansıtılır. Aşamaya göre:
 *   lobi/oyunlar → büyük QR + canlı sayaç
 *   gruplar     → tüm gruplar
 *   söz düellosu → soru ekranı + yönetici kontrolleri (klavye kısayollu)
 *   final       → skor tablosu
 */
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, Eye, Lightbulb, Maximize, Pause, Play, Trophy, X } from "lucide-react";
import QRCode from "qrcode";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "../components/Avatar";
import { Brand } from "../components/Brand";
import { addScore, setPhase, setQuiz, useGameState, useGroups, useParticipants, type QuizState } from "../lib/firebase";
import type { Group } from "../lib/grouping";
import { ARTIST_NAME, GENRE_META, mainGenre } from "../lib/music";
import { getQuestion, pickQuestions } from "../lib/quiz";

const Scene3D = lazy(() => import("../components/Scene3D"));
const QUESTION_TIME = 30;
const QUESTIONS_PER_GROUP = 4;

export const joinUrl = () => `${location.origin}${location.pathname}`;

export default function Stage() {
  const state = useGameState(true);
  const participants = useParticipants(true);
  const groups = useGroups(true);
  const phase = state?.phase ?? "lobby";

  return (
    <>
      <div className="bg-glow" />
      <Suspense fallback={null}>
        <Scene3D
          vinyl={phase !== "quiz"}
          vinylPos={phase === "groups" || phase === "end" ? [4.2, 2.2, -3] : [2.6, 0, 0]}
          vinylScale={phase === "groups" || phase === "end" ? 0.6 : 1.25}
          particles={900}
        />
      </Suspense>
      <div className="stage">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Brand size={44} />
          <button className="icon-btn" aria-label="Tam ekran" onClick={() => document.documentElement.requestFullscreen?.()}><Maximize size={18} /></button>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={phase} className="stack grow" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
            {(phase === "lobby" || phase === "game1" || phase === "game2") && <LobbyStage phase={phase} participants={participants} />}
            {phase === "groups" && <GroupsStage groups={groups} />}
            {phase === "quiz" && <QuizStage groups={groups} quiz={state?.quiz} />}
            {phase === "end" && <Leaderboard groups={groups} big />}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

function LobbyStage({ phase, participants }: { phase: string; participants: ReturnType<typeof useParticipants> }) {
  const [qr, setQr] = useState("");
  useEffect(() => { QRCode.toDataURL(joinUrl(), { width: 520, margin: 1, color: { dark: "#07070f", light: "#ffffff" } }).then(setQr); }, []);
  const done = participants.filter((p) => (phase === "game1" ? p.g1?.done : phase === "game2" ? p.g2?.done : false)).length;
  const title = phase === "lobby" ? "Aynı frekansta kimler var?" : phase === "game1" ? "1. Oyun: Sanatçı Düellosu" : "2. Oyun: Şarkı & Tür Düellosu";
  const recent = [...participants].slice(-14);
  return (
    <div className="row gap-24 grow" style={{ alignItems: "center" }}>
      <div className="stack gap-24" style={{ maxWidth: "58%" }}>
        <span className="eyebrow" style={{ fontSize: 18 }}>Müzik eşini bul</span>
        <h1 className="display">{title}</h1>
        <div className="row gap-24" style={{ alignItems: "center" }}>
          {qr && <div className="stage-qr"><img src={qr} width={240} height={240} alt="Katılım QR kodu" /></div>}
          <div className="stack gap-8">
            <span className="muted" style={{ fontSize: 22 }}>Telefonunla okut ya da gir:</span>
            <span className="display" style={{ fontSize: 30, color: "#4ade80", wordBreak: "break-all" }}>{joinUrl().replace(/^https?:\/\//, "")}</span>
            <div className="row gap-24" style={{ marginTop: 16 }}>
              <div className="stat"><b style={{ fontSize: 64 }}>{participants.length}</b><span style={{ fontSize: 18 }}>katılımcı</span></div>
              {phase !== "lobby" && <div className="stat"><b style={{ fontSize: 64, color: "#4ade80" }}>{done}</b><span style={{ fontSize: 18 }}>bitirdi</span></div>}
            </div>
          </div>
        </div>
        <div className="row gap-8 wrap">
          <AnimatePresence>
            {recent.map((p) => (
              <motion.span key={p.uid} className="chip" style={{ fontSize: 16 }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}>
                <Avatar i={p.avatar} size={28} /> {p.name}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function GroupsStage({ groups }: { groups: Group[] }) {
  return (
    <div className="stack gap-24" style={{ marginTop: 24 }}>
      <h1 className="display">Frekans eşleri bulundu!</h1>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${groups.length > 16 ? 230 : 290}px, 1fr))`, gap: 14 }}>
        {groups.map((g, i) => (
          <motion.div key={g.id} className="gcard" style={{ borderColor: g.color, background: `linear-gradient(160deg, ${g.color}22, rgba(21,21,42,.9))` }}
            initial={{ opacity: 0, rotateY: 80, y: 30 }} animate={{ opacity: 1, rotateY: 0, y: 0 }} transition={{ delay: i * 0.06, type: "spring", stiffness: 120, damping: 16 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="display" style={{ fontSize: 40, color: g.color }}>#{g.index}</span>
              <span className="display" style={{ fontSize: 26 }}>%{g.compat}</span>
            </div>
            <strong style={{ fontSize: 18 }}>{g.name}</strong>
            <span className="muted" style={{ fontSize: 15 }}>{g.members.map((m) => m.name).join(" · ")}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Leaderboard({ groups, big, highlight }: { groups: Group[]; big?: boolean; highlight?: string | null }) {
  const sorted = [...groups].sort((a, b) => b.score - a.score);
  const list = big ? sorted.slice(0, 10) : sorted.slice(0, 8);
  return (
    <div className="stack gap-12" style={big ? { marginTop: 24, maxWidth: 900, width: "100%", alignSelf: "center" } : undefined}>
      {big && <h1 className="display center"><Trophy size={56} color="#facc15" /> Skor Tablosu</h1>}
      {list.map((g, i) => (
        <motion.div layout key={g.id} className="row gap-12 card" style={{ padding: big ? "14px 22px" : "10px 14px", borderColor: g.id === highlight ? g.color : undefined }}>
          <span className="display" style={{ fontSize: big ? 30 : 18, width: big ? 48 : 28, color: i < 3 ? ["#facc15", "#cbd5e1", "#fb923c"][i] : "#94a3b8" }}>{i + 1}</span>
          <span className="display" style={{ fontSize: big ? 26 : 16, color: g.color }}>#{g.index}</span>
          <span className="grow" style={{ fontSize: big ? 20 : 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.name}</span>
          <span className="display" style={{ fontSize: big ? 32 : 18 }}>{g.score}</span>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Söz Düellosu ───
const stageAudio = typeof Audio !== "undefined" ? new Audio() : null;

function QuizStage({ groups, quiz }: { groups: Group[]; quiz?: QuizState | null }) {
  const active = groups.find((g) => g.id === quiz?.groupId) ?? null;
  const qid = quiz?.questionIds?.[quiz.index] ?? null;
  const q = useMemo(() => (qid ? getQuestion(qid) : null), [qid]);
  const [now, setNow] = useState(Date.now());
  const [playing, setPlaying] = useState(false);
  const awarded = useRef<string | null>(null);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  useEffect(() => { stageAudio?.pause(); setPlaying(false); }, [qid]);
  useEffect(() => {
    if (!stageAudio) return;
    const off = () => setPlaying(false);
    stageAudio.addEventListener("pause", off); stageAudio.addEventListener("ended", off);
    return () => { stageAudio.removeEventListener("pause", off); stageAudio.removeEventListener("ended", off); };
  }, []);

  const left = quiz?.startedAt ? Math.max(0, QUESTION_TIME - Math.floor((now - quiz.startedAt) / 1000)) : QUESTION_TIME;
  const used = quiz?.used ?? [];

  const callGroup = (g: Group) => {
    const ids = pickQuestions(g, used, QUESTIONS_PER_GROUP);
    awarded.current = null;
    setQuiz({ groupId: g.id, questionIds: ids, index: 0, revealed: false, hint: 0, startedAt: Date.now(), used: [...used, ...ids] });
  };
  const next = () => {
    if (!quiz) return;
    awarded.current = null;
    if (quiz.index + 1 >= quiz.questionIds.length) setQuiz({ ...quiz, groupId: null, questionIds: [], index: 0, revealed: false, hint: 0, startedAt: null });
    else setQuiz({ ...quiz, index: quiz.index + 1, revealed: false, hint: 0, startedAt: Date.now() });
  };
  const reveal = () => quiz && setQuiz({ ...quiz, revealed: true });
  const hint = () => quiz && setQuiz({ ...quiz, hint: (quiz.hint ?? 0) + 1 });
  const correct = async () => {
    if (!active || !quiz || awarded.current === qid) return;
    awarded.current = qid;
    const pts = Math.max(4, 10 - (quiz.hint ?? 0) * 3) + (left > 15 ? 2 : 0);
    await addScore(active.id, pts);
    setQuiz({ ...quiz, revealed: true });
  };
  const togglePlay = () => {
    if (!stageAudio || !q) return;
    if (playing) { stageAudio.pause(); return; }
    const url = q.song.media.preview;
    if (!url) return;
    if (stageAudio.src !== url) stageAudio.src = url;
    stageAudio.play().then(() => setPlaying(true)).catch(() => {});
  };

  // Klavye kısayolları
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!active) return;
      if (e.key === " ") { e.preventDefault(); togglePlay(); }
      else if (e.key.toLowerCase() === "h") hint();
      else if (e.key.toLowerCase() === "g") reveal();
      else if (e.key.toLowerCase() === "d") correct();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="row gap-24 grow" style={{ alignItems: "stretch", marginTop: 16 }}>
      <div className="stack gap-16 grow" style={{ minWidth: 0 }}>
        {!active || !q ? (
          <div className="stack gap-16 grow" style={{ justifyContent: "center" }}>
            <span className="eyebrow" style={{ fontSize: 18 }}>Söz Düellosu</span>
            <h1 className="display">Sıradaki grup kim?</h1>
            <p className="muted" style={{ fontSize: 20, margin: 0 }}>Bir grubu sahneye çağır. Sorular grubun ortak zevkine göre seçilir.</p>
            <div className="row gap-8 wrap">
              {groups.map((g) => (
                <button key={g.id} className="btn ghost" style={{ borderColor: g.color }} onClick={() => callGroup(g)}>
                  <span style={{ color: g.color }} className="display">#{g.index}</span> {g.name}
                </button>
              ))}
              {!groups.length && <p className="error">Önce yönetici panelinden grupları yayınla.</p>}
            </div>
            <button className="btn violet sm" style={{ alignSelf: "flex-start" }} onClick={() => setPhase("end")}><Trophy size={16} /> Finale geç</button>
          </div>
        ) : (
          <>
            <div className="row gap-16" style={{ alignItems: "center" }}>
              <span className="display" style={{ fontSize: 56, color: active.color }}>#{active.index}</span>
              <div className="stack grow">
                <strong style={{ fontSize: 26 }}>{active.name}</strong>
                <span className="muted" style={{ fontSize: 18 }}>{active.members.map((m) => m.name).join(" · ")}</span>
              </div>
              <Timer left={left} color={active.color} />
            </div>
            <span className="eyebrow" style={{ fontSize: 16 }}>
              Soru {quiz!.index + 1}/{quiz!.questionIds.length} · {q.type === "lyric" ? "Boşluğu doldur" : "İntro'dan tahmin et"} · {GENRE_META[mainGenre(q.song.genres)].label}
            </span>
            <div className="card stack grow gap-24" style={{ justifyContent: "center", alignItems: "center", padding: 40 }}>
              {q.type === "lyric" ? (
                <>
                  <div className="lyric-line">
                    {q.line.split("___").map((part, i, arr) => (
                      <span key={i}>{part}{i < arr.length - 1 && <span className="lyric-blank">{quiz!.revealed ? q.answer : hintText(q.answer, quiz!.hint)}</span>}</span>
                    ))}
                  </div>
                  <span className="muted" style={{ fontSize: 22 }}>{q.song.title} — {ARTIST_NAME(q.song.artistId)}</span>
                </>
              ) : (
                <>
                  <motion.button className="icon-btn" style={{ width: 140, height: 140, background: playing ? "#22c55e" : undefined, color: playing ? "#052e16" : undefined }}
                    onClick={togglePlay} animate={playing ? { scale: [1, 1.06, 1] } : { scale: 1 }} transition={{ repeat: playing ? Infinity : 0, duration: 0.8 }} aria-label="Çal / durdur">
                    {playing ? <Pause size={56} /> : <Play size={56} />}
                  </motion.button>
                  {quiz!.revealed ? (
                    <motion.div className="row gap-24" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} style={{ alignItems: "center" }}>
                      {q.song.media.art && <img src={q.song.media.art} width={180} height={180} style={{ borderRadius: 20 }} alt="" />}
                      <div className="stack">
                        <span className="stage-big" style={{ fontSize: 64 }}>{q.song.title}</span>
                        <span className="muted" style={{ fontSize: 28 }}>{ARTIST_NAME(q.song.artistId)}</span>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="stack center gap-8">
                      <span className="display" style={{ fontSize: 44 }}>Bu şarkı hangisi?</span>
                      {quiz!.hint > 0 && <span className="muted" style={{ fontSize: 24 }}>İpucu: {quiz!.hint === 1 ? `Sanatçının baş harfi “${ARTIST_NAME(q.song.artistId)[0]}”` : `Sanatçı: ${ARTIST_NAME(q.song.artistId)}`}</span>}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="row gap-8 wrap">
              <button className="btn ghost" onClick={hint}><Lightbulb size={18} /> İpucu <span className="kbd">H</span></button>
              <button className="btn ghost" onClick={reveal}><Eye size={18} /> Göster <span className="kbd">G</span></button>
              <button className="btn" onClick={correct} disabled={awarded.current === qid}><Check size={18} /> Doğru <span className="kbd">D</span></button>
              <button className="btn danger" onClick={() => { reveal(); }}><X size={18} /> Yanlış</button>
              <button className="btn violet" onClick={next}>Sonraki <ChevronRight size={18} /> <span className="kbd">→</span></button>
            </div>
          </>
        )}
      </div>
      <div style={{ width: 340, flex: "none" }}>
        <Leaderboard groups={groups} highlight={active?.id} />
      </div>
    </div>
  );
}

function hintText(answer: string, hint: number) {
  // her ipucunda her kelimenin bir harfi daha açılır
  return answer.split(" ").map((w) => w.split("").map((c, i) => (i < hint ? c : "_")).join("")).join(" ").replace(/_/g, "＿");
}

function Timer({ left, color }: { left: number; color: string }) {
  const r = 58, c = 2 * Math.PI * r;
  return (
    <svg className="timer-ring" viewBox="0 0 140 140" role="img" aria-label={`${left} saniye kaldı`}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#27273b" strokeWidth="10" />
      <circle cx="70" cy="70" r={r} fill="none" stroke={left <= 5 ? "#ef4444" : color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - left / QUESTION_TIME)} transform="rotate(-90 70 70)" style={{ transition: "stroke-dashoffset .25s linear" }} />
      <text x="70" y="82" textAnchor="middle" fill="#fff" fontFamily="Righteous" fontSize="40">{left}</text>
    </svg>
  );
}
