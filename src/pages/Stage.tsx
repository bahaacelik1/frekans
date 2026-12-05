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
import { genreShare, helalStats, liveStats, pickCount, topItems, type TopItem } from "../lib/stats";
import { ARTIST_ITEMS, SONG_ITEMS, nextDuel, type Pick as MPick } from "../lib/music";
import { setPhase, useGameState, useGroups, useParticipants, useQuizState, type Participant, type QuizState } from "../lib/firebase";
import { QUESTION_TIME, callGroup as doCall, currentQid, giveHint, isAwarded, markCorrect, nextQuestion, revealAnswer, timeLeft } from "../lib/quizActions";
import { makeGroups, type Group } from "../lib/grouping";
import { meetStatus } from "../lib/meet";
import { buildProfile } from "../lib/music";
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
  // Geliştirme demosu: ?phase=groups&demo=100&met=60 → sahte gruplar, %60'ı buluşmuş
  const demoGroups = useMemo(() => {
    if (!demoN || phase !== "groups") return null;
    const gs = makeGroups(participants.map((p) => ({ uid: p.uid, name: p.name, avatar: p.avatar, profile: buildProfile(p.g1?.picks ?? []) })), 2);
    gs.forEach((g, i) => { g.code = String(100000 + i); g.holder = g.members[0].uid; });
    return gs;
  }, [demoN, phase, participants]);
  const demoMet = Number(qs?.get("met") ?? 0) / 100;
  const shownGroups = demoGroups ?? groups;
  const meetParts = useMemo(() => demoGroups
    ? demoGroups.flatMap((g, i) => (i < demoGroups.length * demoMet ? g.members.slice(1).map((m) => ({ uid: m.uid, meet: { gid: g.id, code: g.code! } } as Participant)) : []))
    : participants, [demoGroups, demoMet, participants]);
  const meet = useMemo(() => meetStatus(shownGroups, meetParts), [shownGroups, meetParts]);

  return (
    <>
      <div className="bg-glow" />
      <SafeScene>
        <Scene3D
          vinyl={phase === "lobby" || phase === "groups" || phase === "end"}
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
            {phase === "lobby" && <LobbyStage phase={phase} participants={participants} />}
            {(phase === "game1" || phase === "game2") && <GameStage phase={phase} participants={participants} />}
            {phase === "groups" && <GroupsStage groups={shownGroups} meet={meet} />}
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
    const p2: MPick[] = [];
    const g2n = Number(new URLSearchParams(location.search).get("g2") ?? 0);
    for (let r = 0; r < g2n; r++) {
      const d = nextDuel(SONG_ITEMS, p2, [], 99 + i * 17);
      if (!d) break;
      p2.push(Math.random() < 0.6 ? { w: d[0].id, l: d[1].id } : { w: d[1].id, l: d[0].id });
    }
    const fin = Number(new URLSearchParams(location.search).get("fin") ?? 0);
    out.push({ uid: "d" + i, name: "Demo " + i, avatar: i % 8, seed: i, g1: { picks, skipped: [], done: fin ? true : i % 3 === 0 }, g2: { picks: p2, skipped: [], done: fin ? p2.length >= 20 : false } });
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

function GroupsStage({ groups, meet }: { groups: Group[]; meet: ReturnType<typeof meetStatus> }) {
  // 40+ ikili eşleşme tek ekrana sığsın diye kalabalıkta kompakt görünüm
  const compact = groups.length > 18;
  const pct = meet.total ? Math.round((meet.done / meet.total) * 100) : 0;
  const all = meet.total > 0 && meet.done === meet.total;
  return (
    <div className="stack gap-16" style={{ marginTop: 16 }}>
      <div className="row gap-24 wrap" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1 className="display" style={compact ? { fontSize: "clamp(36px, 4vw, 64px)" } : undefined}>{all ? "Herkes eşini buldu! 🎉" : "Frekans eşleri bulundu!"}</h1>
        {meet.total > 0 && (
          <div className="meet-meter">
            <div className="row gap-12" style={{ alignItems: "baseline" }}>
              <span style={{ fontSize: 34 }}>🤝</span>
              <motion.span key={meet.done} className="display meet-num" initial={{ scale: 1.5, color: "#4ade80" }} animate={{ scale: 1, color: "#ffffff" }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>{meet.done}</motion.span>
              <span className="display" style={{ fontSize: 30, opacity: 0.6 }}>/ {meet.total}</span>
            </div>
            <span className="muted" style={{ fontWeight: 700 }}>takım buluştu</span>
            <div className="meet-bar"><motion.div className="meet-fill" animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 80, damping: 18 }} /></div>
          </div>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${compact ? 210 : 290}px, 1fr))`, gap: compact ? 8 : 14 }}>
        {groups.map((g, i) => (
          <motion.div key={g.id} className={`gcard ${meet.isDone(g) ? "met" : ""}`} style={{ borderColor: meet.isDone(g) ? "#4ade80" : g.color, background: meet.isDone(g) ? "linear-gradient(160deg, rgba(74,222,128,.28), rgba(21,21,42,.9))" : `linear-gradient(160deg, ${g.color}22, rgba(21,21,42,.9))`, padding: compact ? "8px 12px" : 14, gap: compact ? 2 : 8 }}
            initial={{ opacity: 0, rotateY: 80, y: 30 }} animate={{ opacity: 1, rotateY: 0, y: 0 }} transition={{ delay: Math.min(i * 0.04, 1.6), type: "spring", stiffness: 120, damping: 16 }}>
            <div className="row gap-8" style={{ justifyContent: "space-between" }}>
              <span className="display" style={{ fontSize: compact ? 22 : 40, color: g.color }}>#{g.index}</span>
              {!compact && <strong style={{ fontSize: 18 }} className="grow">{g.name}</strong>}
              <span className="display" style={{ fontSize: compact ? 18 : 26 }}>{meet.isDone(g) ? "🤝" : `%${g.compat}`}</span>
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

// ─── Oyun sırasında canlı pano / oyun bitince sonuç kürsüsü ───
function GameStage({ phase, participants }: { phase: "game1" | "game2"; participants: Participant[] }) {
  const [qr, setQr] = useState("");
  useEffect(() => { QRCode.toDataURL(joinUrl(), { width: 260, margin: 1, color: { dark: "#07070f", light: "#ffffff" } }).then(setQr); }, []);
  const game = phase === "game1" ? "g1" : "g2";
  const n = participants.length;
  const done = participants.filter((p) => p[game]?.done).length;
  const finished = n > 0 && done >= Math.max(1, Math.ceil(n * 0.9));
  // 2. oyun yeni başladıysa ekran boş kalmasın: 1. oyunun sonuçlarını göster
  const showPrev = phase === "game2" && pickCount(participants, "g2") < 12 && pickCount(participants, "g1") > 0;
  const view: "g1" | "g2" = showPrev ? "g1" : game;
  const top = useMemo(() => topItems(participants, view, 8), [participants, view]);
  const genres = useMemo(() => genreShare(participants, view), [participants, view]);
  const stats = useMemo(() => liveStats(participants, game), [participants, game]);
  const helal = useMemo(() => helalStats(participants), [participants]);
  const champ1 = useMemo(() => (phase === "game2" && !showPrev ? topItems(participants, "g1", 1)[0] : null), [participants, phase, showPrev]);
  const [si, setSi] = useState(0);
  useEffect(() => { const t = setInterval(() => setSi((i) => i + 1), 6000); return () => clearInterval(t); }, []);
  const stat = stats.length ? stats[si % stats.length] : null;
  const podium = finished || showPrev;
  const noun = view === "g1" ? "sanatçılar" : "şarkılar";
  const title = showPrev
    ? "1. Oyunun Sonuçları"
    : finished
      ? `${phase === "game1" ? "1" : "2"}. Oyun Sonuçları 🏆`
      : phase === "game1" ? "1. Oyun: Sanatçı Düellosu" : "2. Oyun: Şarkı & Tür Düellosu";

  return (
    <div className="gs">
      <div className="row gap-24" style={{ alignItems: "flex-end", justifyContent: "space-between" }}>
        <div className="stack gap-8">
          <span className="eyebrow" style={{ fontSize: 16 }}>
            {showPrev ? "2. oyun başladı · bu arada" : finished ? "Final" : <><span className="pulse-dot" /> Canlı</>}
          </span>
          <h1 className="display" style={{ fontSize: "clamp(40px, 4.6vw, 76px)" }}>{title}</h1>
        </div>
        <div className="row gap-16" style={{ alignItems: "center" }}>
          <div className="stack gap-8" style={{ minWidth: 230 }}>
            <div className="row" style={{ justifyContent: "space-between", fontSize: 18 }}>
              <span className="muted">{phase === "game1" ? "1." : "2."} oyunu bitiren</span><b>{done}/{n}</b>
            </div>
            <div className="bar" style={{ height: 12 }}><motion.div animate={{ width: `${n ? (done / n) * 100 : 0}%` }} style={{ background: "#22c55e" }} /></div>
            <span className="muted" style={{ fontSize: 14 }}>Geç kalan? Okut, katıl →</span>
          </div>
          {qr && <img src={qr} width={110} height={110} alt="Katılım QR kodu" style={{ borderRadius: 14, background: "#fff", padding: 6 }} />}
        </div>
      </div>

      <div className="gs-grid">
        <div className="gs-card stack gap-12">
          <span className="gs-label">{podium ? `En çok seçilen ${noun}` : `Canlı Top 8 · en çok seçilen ${noun}`}</span>
          {top.length === 0 && <div className="muted" style={{ fontSize: 22, padding: "40px 0" }}>İlk seçimler bekleniyor… 🎧</div>}
          {podium && top.length >= 3 && <Podium items={top.slice(0, 3)} />}
          <div className="stack gap-8">
            {(podium && top.length >= 3 ? top.slice(3, 7) : top).map((t, i) => (
              <motion.div key={t.id} layout transition={{ type: "spring", stiffness: 260, damping: 28 }} className="top-row">
                <span className="top-rank">{(podium && top.length >= 3 ? 4 : 1) + i}</span>
                <span className="top-art" style={{ backgroundImage: t.art ? `url(${t.art})` : undefined }} />
                <div className="stack grow" style={{ minWidth: 0 }}>
                  <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
                    <b className="top-title">{t.title} <small style={{ fontSize: 14, fontWeight: 500, opacity: 0.55 }}>{t.subtitle}</small></b>
                    <span className="top-num">{t.wins} <small>seçim · %{t.rate}</small></span>
                  </div>
                  <div className="bar" style={{ height: 8 }}>
                    <motion.div animate={{ width: `${(t.wins / top[0].wins) * 100}%` }} transition={{ duration: 0.8 }} style={{ background: "linear-gradient(90deg,#22c55e,#a78bfa)" }} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="stack gap-16">
          {phase === "game1" && helal.yes + helal.no > 0 && (
            <motion.div key={helal.yes} className="helal-chip" initial={{ scale: 1.2 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
              🧕 Helalfest: <span style={{ color: "#4ade80" }}>{helal.yes} cesur seçim</span> · <span style={{ color: "#f472b6" }}>{helal.no} ret</span>
            </motion.div>
          )}
          {champ1 && (
            <div className="gs-card row gap-16" style={{ alignItems: "center" }}>
              <span className="top-art" style={{ width: 64, height: 64, backgroundImage: champ1.art ? `url(${champ1.art})` : undefined }} />
              <div className="stack"><span className="gs-label">1. oyunun şampiyonu 👑</span><b style={{ fontSize: 26 }}>{champ1.title}</b></div>
            </div>
          )}
          <AnimatePresence mode="wait">
            {stat && !showPrev && (
              <motion.div key={stat.k + stat.v} className="live-stat" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.45 }}>
                <div className="k"><span className="pulse-dot" /> {stat.k}</div>
                <div className="v">{stat.v}</div>
              </motion.div>
            )}
          </AnimatePresence>
          {genres.length > 0 && (
            <div className="gs-card stack gap-12">
              <span className="gs-label">Salonun tür haritası</span>
              {genres.map((x) => (
                <div key={x.g} className="stack gap-4">
                  <div className="row" style={{ justifyContent: "space-between", fontSize: 18, fontWeight: 600 }}>
                    <span>{GENRE_META[x.g].label}</span><span className="muted">%{x.pct}</span>
                  </div>
                  <div className="bar" style={{ height: 10 }}><motion.div animate={{ width: `${x.pct}%` }} transition={{ duration: 0.8 }} style={{ background: GENRE_META[x.g].color }} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Podium({ items }: { items: TopItem[] }) {
  const order = [items[1], items[0], items[2]];
  const h = [70, 100, 50];
  const medal = ["🥈", "🥇", "🥉"];
  return (
    <div className="podium">
      {order.map((t, i) => (
        <motion.div key={t.id} className="podium-col" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: [0.5, 1.1, 0.2][i], type: "spring", stiffness: 120, damping: 14 }}>
          <span className="podium-art" style={{ backgroundImage: t.art ? `url(${t.art})` : undefined, width: i === 1 ? 100 : 76, height: i === 1 ? 100 : 76 }} />
          <b className="podium-name" style={{ fontSize: i === 1 ? 28 : 22 }}>{t.title}</b>
          <span className="muted" style={{ fontSize: 13 }}>{t.subtitle}</span>
          <span className="muted" style={{ fontSize: 15 }}>{t.wins} seçim · %{t.rate}</span>
          <div className="podium-step" style={{ height: h[i] }}><span>{medal[i]}</span></div>
        </motion.div>
      ))}
    </div>
  );
}
