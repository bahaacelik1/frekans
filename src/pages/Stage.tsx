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
import { helalStats, liveStats } from "../lib/stats";
import { ARTIST_ITEMS, nextDuel, type Pick as MPick } from "../lib/music";
import { setPhase, useGameState, useGroups, useParticipants, useQuizState, type Participant, type QuizState } from "../lib/firebase";
import { QUESTION_TIME, callGroup as doCall, currentQid, giveHint, isAwarded, markCorrect, nextQuestion, revealAnswer, timeLeft } from "../lib/quizActions";
import type { Group } from "../lib/grouping";
import { ARTIST_NAME, GENRE_META, mainGenre } from "../lib/music";
import { getQuestion } from "../lib/quiz";
import { playPreview, stopPreview, usePreviewState } from "../lib/audio";
import { SafeScene } from "./Participant";

const Scene3D = lazy(() => import("../components/Scene3D"));

export const joinUrl = () => `${location.origin}${location.pathname}`;

export default function Stage() {
  const state = useGameState(true);
  const live = useParticipants(true);
  const groups = useGroups(true);
  // Yalnızca geliştirmede: ?phase=game1&demo=40 ile sahte katılımcılarla sahne önizlemesi
  const qs = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
  const demoN = Number(qs?.get("demo") ?? 0);
  const participants = useMemo(() => (demoN ? demoParticipants(demoN) : live), [demoN, live]);
  const phase = (qs?.get("phase") ?? state?.phase ?? "lobby") as NonNullable<typeof state>["phase"];
  const quiz = useQuizState(phase === "quiz");

  return (
    <>
      <div className="bg-glow" />
      <SafeScene>
        <Scene3D
          vinyl={phase !== "quiz"}
          vinylPos={phase === "groups" || phase === "end" ? [4.2, 2.2, -3] : [2.6, 0, 0]}
          vinylScale={phase === "groups" || phase === "end" ? 0.6 : 1.25}
          particles={900}
        />
      </SafeScene>
      <div className="stage">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Brand size={44} />
          <button className="icon-btn" aria-label="Tam ekran" onClick={() => document.documentElement.requestFullscreen?.()}><Maximize size={18} /></button>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={phase} className="stack grow" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5 }}>
            {(phase === "lobby" || phase === "game1" || phase === "game2") && <LobbyStage phase={phase} participants={participants} />}
            {phase === "groups" && <GroupsStage groups={groups} />}
            {phase === "quiz" && <QuizStage groups={groups} quiz={quiz} />}
            {phase === "end" && <Leaderboard groups={groups} big />}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

function demoParticipants(n: number): Participant[] {
  const out: Participant[] = [];
  for (let i = 0; i < n; i++) {
    const picks: MPick[] = [];
    for (let r = 0; r < 20; r++) {
      const d = nextDuel(ARTIST_ITEMS, picks, [], 77 + i * 13);
      if (!d) break;
      picks.push(Math.random() < 0.6 ? { w: d[0].id, l: d[1].id } : { w: d[1].id, l: d[0].id });
    }
    out.push({ uid: "d" + i, name: "Demo " + i, avatar: i % 8, seed: i, g1: { picks, skipped: [], done: i % 3 === 0 } });
  }
  return out;
}

function LobbyStage({ phase, participants }: { phase: string; participants: ReturnType<typeof useParticipants> }) {
  const [qr, setQr] = useState("");
  useEffect(() => { QRCode.toDataURL(joinUrl(), { width: 520, margin: 1, color: { dark: "#07070f", light: "#ffffff" } }).then(setQr); }, []);
  const done = participants.filter((p) => (phase === "game1" ? p.g1?.done : phase === "game2" ? p.g2?.done : false)).length;
  const title = phase === "lobby" ? "Aynı frekansta kimler var?" : phase === "game1" ? "1. Oyun: Sanatçı Düellosu" : "2. Oyun: Şarkı & Tür Düellosu";
  const recent = [...participants].slice(-14);
  const game = phase === "game1" ? "g1" : phase === "game2" ? "g2" : null;
  const stats = useMemo(() => (game ? liveStats(participants, game) : []), [participants, game]);
  const helal = useMemo(() => helalStats(participants), [participants]);
  const [si, setSi] = useState(0);
  useEffect(() => { const t = setInterval(() => setSi((i) => i + 1), 6000); return () => clearInterval(t); }, []);
  const stat = stats.length ? stats[si % stats.length] : null;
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
      {game && (stat || helal.yes + helal.no > 0) && (
          <div className="stack gap-12" style={{ flex: 1, alignSelf: "flex-end", marginBottom: 24 }}>
            {phase === "game1" && helal.yes + helal.no > 0 && (
              <motion.div key={helal.yes} className="helal-chip" initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
                🧕 Helalfest: <span style={{ color: "#4ade80" }}>{helal.yes} cesur seçim</span> · <span style={{ color: "#f472b6" }}>{helal.no} ret</span>
              </motion.div>
            )}
            <AnimatePresence mode="wait">
              {stat && (
                <motion.div key={stat.k + stat.v} className="live-stat" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.45 }}>
                  <div className="k"><span className="pulse-dot" /> Canlı · {stat.k}</div>
                  <div className="v">{stat.v}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
    </div>
  );
}

function GroupsStage({ groups }: { groups: Group[] }) {
  // 40+ ikili eşleşme tek ekrana sığsın diye kalabalıkta kompakt görünüm
  const compact = groups.length > 18;
  return (
    <div className="stack gap-16" style={{ marginTop: 16 }}>
      <h1 className="display" style={compact ? { fontSize: "clamp(36px, 4vw, 64px)" } : undefined}>Frekans eşleri bulundu!</h1>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${compact ? 210 : 290}px, 1fr))`, gap: compact ? 8 : 14 }}>
        {groups.map((g, i) => (
          <motion.div key={g.id} className="gcard" style={{ borderColor: g.color, background: `linear-gradient(160deg, ${g.color}22, rgba(21,21,42,.9))`, padding: compact ? "8px 12px" : 14, gap: compact ? 2 : 8 }}
            initial={{ opacity: 0, rotateY: 80, y: 30 }} animate={{ opacity: 1, rotateY: 0, y: 0 }} transition={{ delay: Math.min(i * 0.04, 1.6), type: "spring", stiffness: 120, damping: 16 }}>
            <div className="row gap-8" style={{ justifyContent: "space-between" }}>
              <span className="display" style={{ fontSize: compact ? 22 : 40, color: g.color }}>#{g.index}</span>
              {!compact && <strong style={{ fontSize: 18 }} className="grow">{g.name}</strong>}
              <span className="display" style={{ fontSize: compact ? 18 : 26 }}>%{g.compat}</span>
            </div>
            <span style={{ fontSize: compact ? 14 : 16, fontWeight: 600 }}>{g.members.map((m) => m.name).join(" & ")}</span>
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

function QuizStage({ groups, quiz }: { groups: Group[]; quiz?: QuizState | null }) {
  const active = groups.find((g) => g.id === quiz?.groupId) ?? null;
  const qid = currentQid(quiz);
  const q = useMemo(() => (qid ? getQuestion(qid) : null), [qid]);
  const [now, setNow] = useState(Date.now());
  const audio = usePreviewState();
  const playing = audio.status === "playing" && audio.id === qid;

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  useEffect(() => { stopPreview(); }, [qid]);

  const left = timeLeft(quiz, now);
  const awardedNow = isAwarded(quiz);
  const callGroup = (g: Group) => doCall(g, quiz);
  const next = () => quiz && nextQuestion(quiz);
  const reveal = () => quiz && revealAnswer(quiz);
  const hint = () => quiz && giveHint(quiz);
  const correct = () => quiz && markCorrect(quiz, Date.now());
  const togglePlay = () => { if (q && qid) playPreview(qid, q.song.media.preview, q.song.start); };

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
              <button className="btn" onClick={correct} disabled={awardedNow}><Check size={18} /> Doğru <span className="kbd">D</span></button>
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
