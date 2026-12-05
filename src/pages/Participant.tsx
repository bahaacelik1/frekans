import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Pause, Play, RotateCcw, SkipForward, Sparkles, Users } from "lucide-react";
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { playPreview, stopPreview, usePreviewState } from "../lib/audio";
import { Avatar, AVATARS } from "../components/Avatar";
import { Brand } from "../components/Brand";
import { Confetti } from "../components/Confetti";
import {
  ensureAnon, joinGame, phaseAtLeast, saveGame, saveLooks, saveMeet, useAuthUser, useGameState, useGroup, useGroupByMember, useParticipant,
  type Participant as P, type Phase,
} from "../lib/firebase";
import type { Group } from "../lib/grouping";
import { COLLECT_LOOKS, GENDERS, HAIRS, HEIGHTS, looksComplete, type Looks } from "../lib/looks";
import {
  ARTIST_ITEMS, ARTIST_NAME, GENRE_META, ITEM_BY_ID, ROUNDS, SONG_ITEMS, buildProfile, eraWord, funTitle, mainGenre, nextDuel,
  type Item, type Pick, type Profile,
} from "../lib/music";

const Scene3D = lazy(() => import("../components/Scene3D"));

export default function ParticipantApp() {
  const user = useAuthUser();
  const [authErr, setAuthErr] = useState("");
  useEffect(() => {
    if (user === null) ensureAnon().catch(() => setAuthErr("Bağlantı kurulamadı. İnternetini kontrol edip sayfayı yenile."));
  }, [user]);
  const p = useParticipant(user?.uid);
  const state = useGameState(!!user);
  // Yalnızca geliştirme ortamında: ?phase=game1 ile aşama simülasyonu (canlı sitede çalışmaz)
  const devPhase = import.meta.env.DEV ? (new URLSearchParams(location.search).get("phase") as Phase | null) : null;
  const phase = devPhase ?? state?.phase ?? "lobby";
  // Eşleşme, herkesin zaten dinlediği state/main içindeki haritadan gelir → yayınla dendiği an ekrana düşer
  const grouped = phaseAtLeast(phase, "groups");
  const mapGid = (user && grouped ? state?.assign?.[user.uid] : null) ?? null;
  const mapGroup = useGroup(mapGid);
  // Yedek: haritada yoksam grup belgelerinin içinden kendimi ararım
  const fallback = useGroupByMember(user?.uid, !!user && grouped && !mapGid);
  const gid = mapGid ?? fallback?.id ?? null;
  const myGroup = mapGid ? mapGroup : fallback;

  let view: React.ReactNode;
  let viewKey = "load";
  let showVinyl = true;
  const demo = import.meta.env.DEV && new URLSearchParams(location.search).has("demoGroup");
  if (demo) {
    const g = { id: "g07", index: 7, name: "Dengeli Popçular", color: "#22c55e", compat: 88, topGenres: ["pop", "rap"], favArtists: ["tarkan", "sezen"], score: 0,
      traits: { energy: 60, valence: 50, acoustic: 30, dance: 70, year: 2012, local: 90 },
      code: "482913", holder: new URLSearchParams(location.search).get("demoGroup") === "holder" ? "me" : "x", found: [],
      members: [{ uid: "me", name: "Baha Ç", avatar: 5, label: "Dengeli Popçular" },
        { uid: "x", name: "Elif K", avatar: 2, label: "Hareketli Popçular", fun: "🤫 Gizli Arabeskçi", looks: { gender: "Kadın", age: "26", height: "160–170", hair: "Kahverengi" } }] } as Group;
    view = <MyGroup g={g} uid="me" called={false} />; viewKey = "demo"; showVinyl = false;
  }
  else if (authErr) { view = <Center><p className="error">{authErr}</p></Center>; viewKey = "err"; }
  else if (!user || p === undefined || !state) view = <Center><div className="muted">Frekans ayarlanıyor…</div></Center>;
  else if (p === null) { view = <Join uid={user.uid} />; viewKey = "join"; }
  else if (COLLECT_LOOKS && !looksComplete(p.looks)) { view = <LooksForm p={p} />; viewKey = "looks"; }
  // 1) Eşleşmesi yayınlandıysa her şeyden önce grup kartı (oyunu yarım kalsa bile)
  else if (gid && myGroup) { view = <MyGroup g={myGroup} uid={p.uid} meet={p.meet} called={state.called === gid && phase === "quiz"} />; viewKey = "group-" + gid; showVinyl = false; }
  else if (gid) { view = <Center><div className="stack gap-12" style={{ alignItems: "center" }}><div className="spinner" /><span className="muted">Eşin yükleniyor…</span></div></Center>; viewKey = "group-load"; }
  // 2) Oyunlar — yalnızca ilgili aşama açıldıysa
  else if (phaseAtLeast(phase, "game1") && !p.g1?.done) { view = <Game key="g1" game="g1" p={p} />; viewKey = "g1"; showVinyl = false; }
  else if (phaseAtLeast(phase, "game2") && !p.g2?.done && !!p.g1?.done) { view = <Game key="g2" game="g2" p={p} />; viewKey = "g2"; showVinyl = false; }
  else if (p.profile) { view = <ProfileCard p={p} profile={p.profile} phase={phase} unassigned={phaseAtLeast(phase, "groups")} />; viewKey = "profile"; showVinyl = false; }
  else { view = <Lobby p={p} />; viewKey = "lobby"; }

  return (
    <>
      <div className="bg-glow" />
      <SafeScene>
        <Scene3D vinyl={showVinyl} vinylPos={[0, 2.2, -1.5]} vinylScale={0.62} particles={showVinyl ? 600 : 350} />
      </SafeScene>
      <main className="shell">
        <div className="topbar">
          <Brand size={30} />
          {p && <Avatar i={p.avatar} size={36} />}
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={viewKey}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="stack grow"
          >
            {view}
          </motion.div>
        </AnimatePresence>
      </main>
    </>
  );
}

/** WebGL desteklemeyen/zayıf cihazlarda 3D sahne çökerse sayfa yine çalışsın */
export class SafeScene extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { /* yoksay */ }
  render() {
    if (this.state.failed) return null;
    return <Suspense fallback={null}>{this.props.children}</Suspense>;
  }
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="stack grow" style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>{children}</div>;
}

// ─── Katılım ───
function Join({ uid }: { uid: string }) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(() => Math.floor(Math.random() * AVATARS.length));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [looks, setLooks] = useState<Partial<Looks>>({});
  const valid = name.trim().length >= 2;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) { setErr("Adın en az 2 harf olmalı."); return; }
    if (COLLECT_LOOKS && !looksComplete(looks)) { setErr("Eşinin seni bulabilmesi için aşağıdaki bilgileri doldur."); return; }
    setBusy(true);
    try { await joinGame(uid, name.trim().slice(0, 40), avatar, COLLECT_LOOKS ? (looks as Looks) : undefined); }
    catch { setErr("Katılırken bir sorun oldu, tekrar dene."); setBusy(false); }
  };
  return (
    <form className="stack grow gap-24" onSubmit={submit} style={{ justifyContent: "flex-end", paddingTop: COLLECT_LOOKS ? "16vh" : "34vh" }}>
      <div className="stack gap-8">
        <span className="eyebrow">Müzik eşini bul</span>
        <h1 className="display" style={{ fontSize: "clamp(34px, 10vw, 48px)" }}>Aynı frekansta kimler var?</h1>
        <p className="muted" style={{ margin: 0 }}>“O mu, Bu mu?” düellolarıyla müzik zevkini çıkaralım, seni aynı frekanstaki insanlarla eşleştirelim.</p>
      </div>
      <div className="card stack gap-16">
        <div className="field">
          <label htmlFor="name">Adın</label>
          <input id="name" className="input" value={name} maxLength={40} autoComplete="given-name"
            placeholder="Örn. Baha Ç" onChange={(e) => { setName(e.target.value); setErr(""); }} />
          <span className="helper">Eşleştiğin kişi seni bu adla görecek.</span>
        </div>
        <div className="field">
          <label id="av-l">Simgeni seç</label>
          <div className="avatar-grid" role="group" aria-labelledby="av-l">
            {AVATARS.map((a, i) => (
              <button type="button" key={i} className="avatar-opt" aria-pressed={avatar === i} aria-label={a.name} onClick={() => setAvatar(i)}>
                <Avatar i={i} size={44} />
              </button>
            ))}
          </div>
        </div>
        {COLLECT_LOOKS && <LooksFields value={looks} onChange={(f) => { setLooks(f); setErr(""); }} />}
        {err && <span className="error" role="alert">{err}</span>}
        <button className="btn block" disabled={busy}>
          {busy ? "Katılıyorsun…" : <>Katıl <ArrowRight size={20} /></>}
        </button>
      </div>
    </form>
  );
}

// ─── Görünüm bilgileri (eşini kalabalıkta bulmak için) ───
function Opts({ label, list, value, onPick }: { label: string; list: string[]; value?: string; onPick: (v: string) => void }) {
  const id = "l-" + label.replace(/\W/g, "");
  return (
    <div className="field">
      <label id={id}>{label}</label>
      <div className="opt-row" role="group" aria-labelledby={id}>
        {list.map((o) => <button type="button" key={o} className="opt" aria-pressed={value === o} onClick={() => onPick(o)}>{o}</button>)}
      </div>
    </div>
  );
}

function LooksFields({ value, onChange }: { value: Partial<Looks>; onChange: (f: (l: Partial<Looks>) => Partial<Looks>) => void }) {
  const set = (k: keyof Looks) => (v: string) => onChange((prev) => ({ ...prev, [k]: v }));
  return (
    <div className="stack gap-16">
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>Eşin seni kalabalıkta bu bilgilerle bulacak.</p>
      <Opts label="Cinsiyet" list={GENDERS} value={value.gender} onPick={set("gender")} />
      <div className="field">
        <label htmlFor="age">Yaş</label>
        <input id="age" className="input" inputMode="numeric" pattern="[0-9]*" maxLength={2} placeholder="Örn. 24"
          value={value.age ?? ""} onChange={(e) => set("age")(e.target.value.replace(/\D/g, "").slice(0, 2))} />
      </div>
      <Opts label="Yaklaşık boy (cm)" list={HEIGHTS} value={value.height} onPick={set("height")} />
      <Opts label="Saç rengi" list={HAIRS} value={value.hair} onPick={set("hair")} />
    </div>
  );
}

/** Daha önce katılmış ama bilgileri eksik olanlar için */
function LooksForm({ p }: { p: P }) {
  const [looks, setLooks] = useState<Partial<Looks>>(p.looks ?? {});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!looksComplete(looks)) { setErr("Lütfen hepsini doldur."); return; }
    setBusy(true);
    try { await saveLooks(p.uid, looks as Looks); } catch { setErr("Kaydedilemedi, tekrar dene."); setBusy(false); }
  };
  return (
    <form className="stack gap-16" onSubmit={submit} style={{ paddingTop: 16 }}>
      <span className="eyebrow">Bir adım kaldı</span>
      <h2 className="display" style={{ fontSize: 30 }}>{p.name}, eşin seni nasıl tanıyacak?</h2>
      <div className="card stack gap-16">
        <LooksFields value={looks} onChange={(f) => { setLooks(f); setErr(""); }} />
        {err && <span className="error" role="alert">{err}</span>}
        <button className="btn block" disabled={busy}>{busy ? "Kaydediliyor…" : <>Devam <ArrowRight size={20} /></>}</button>
      </div>
    </form>
  );
}

// ─── Lobi ───
function Lobby({ p }: { p: P }) {
  return (
    <div className="stack grow gap-16" style={{ justifyContent: "flex-end", paddingTop: "40vh" }}>
      <div className="card stack gap-12 center" style={{ alignItems: "center" }}>
        <Avatar i={p.avatar} size={64} />
        <h2 className="display" style={{ fontSize: 30 }}>Hoş geldin, {p.name}!</h2>
        <p className="muted" style={{ margin: 0 }}>Frekansın ayarlandı. Sunucu oyunu başlattığında düellolar burada otomatik açılacak.</p>
        <div className="pill"><span className="pulse-dot" /> Başlaması bekleniyor</div>
      </div>
    </div>
  );
}

// ─── Düello oyunu ───
function Game({ game, p }: { game: "g1" | "g2"; p: P }) {
  const pool = game === "g1" ? ARTIST_ITEMS : SONG_ITEMS;
  const saved = p[game];
  const [started, setStarted] = useState(!!saved?.picks?.length);
  const [picks, setPicks] = useState<Pick[]>(saved?.picks ?? []);
  const [skipped, setSkipped] = useState<string[]>(saved?.skipped ?? []);
  const [chosen, setChosen] = useState<string | null>(null);
  const [react, setReact] = useState<"win" | "lose" | null>(null);
  const seed = p.seed + (game === "g2" ? 7 : 0);
  const duel = useMemo(() => nextDuel(pool, picks, skipped, seed), [pool, picks, skipped, seed]);
  const audio = usePreviewState();
  const stop = stopPreview;
  useEffect(() => () => stopPreview(), []);
  const doneRef = useRef(false);
  const duelRef = useRef(duel);
  duelRef.current = duel;
  const lock = useRef(false);

  const finish = (fp: Pick[], fs: string[]) => {
    if (doneRef.current) return;
    doneRef.current = true;
    stop();
    const other = game === "g1" ? p.g2?.picks ?? [] : p.g1?.picks ?? [];
    const profile = buildProfile([...other, ...fp]);
    saveGame(p.uid, game, { picks: fp, skipped: fs, done: true }, profile, p.name).catch(() => { doneRef.current = false; });
  };

  useEffect(() => {
    if (started && (picks.length >= ROUNDS || !duel)) finish(picks, skipped);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, picks.length, duel]);

  const choose = (w: Item, l: Item) => {
    // Çıkış animasyonundaki eski kartlara gelen dokunuşları ve çift dokunuşu yok say
    const cur = duelRef.current;
    if (lock.current || !cur || !cur.some((c) => c.id === w.id)) return;
    lock.current = true;
    setChosen(w.id);
    // Helalfest şaka kartına özel tepki
    const r = w.id === "helalfest" ? "win" : l.id === "helalfest" ? "lose" : null;
    setReact(r);
    if (navigator.vibrate) navigator.vibrate(r === "win" ? [60, 40, 60, 40, 220] : 18);
    setTimeout(() => {
      setReact(null);
      const np = [...picks, { w: w.id, l: l.id }];
      setPicks(np);
      setChosen(null);
      lock.current = false;
      stop();
      if (np.length < ROUNDS) saveGame(p.uid, game, { picks: np, skipped, done: false }).catch(() => {});
    }, r === "win" ? 1900 : r === "lose" ? 1300 : 520);
  };
  const skip = () => {
    if (!duel || chosen || lock.current) return;
    const ns = [...skipped, duel[0].id, duel[1].id];
    setSkipped(ns);
    stop();
  };

  if (!started) {
    const isG1 = game === "g1";
    return (
      <div className="stack grow gap-16" style={{ justifyContent: "center" }}>
        <span className="eyebrow">{isG1 ? "1. Oyun" : "2. Oyun"}</span>
        <h1 className="display" style={{ fontSize: "clamp(36px, 11vw, 52px)" }}>
          {isG1 ? "Sanatçı Düellosu" : "Şarkı & Tür Düellosu"}
        </h1>
        <p className="muted" style={{ margin: 0 }}>
          {isG1
            ? `${ROUNDS} tur boyunca iki sanatçıdan birini seç. Düşünme, kalbin hangisini diyorsa ona dokun.`
            : `${ROUNDS} tur boyunca iki şarkıdan birini seç. Şarkıyı hatırlamıyorsan ▶ ile önizleyebilirsin.`}
        </p>
        <div className="card stack gap-8">
          <div className="row gap-12"><Sparkles size={18} color="#4ade80" /> <span>Seçimlerin zevk haritanı çıkaracak.</span></div>
          <div className="row gap-12"><SkipForward size={18} color="#a78bfa" /> <span>İkisini de tanımıyorsan “Geç” diyebilirsin.</span></div>
        </div>
        <button className="btn block" onClick={() => setStarted(true)}>Başla <ArrowRight size={20} /></button>
      </div>
    );
  }

  if (!duel || picks.length >= ROUNDS) {
    return <Center><div className="stack gap-12" style={{ alignItems: "center" }}><div className="spinner" /><span className="muted">Frekansın hesaplanıyor…</span></div></Center>;
  }

  const [x, y] = duel;
  return (
    <div className="duel">
      <AnimatePresence>
        {react && (
          <motion.div key={react} className="react-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {react === "win" && <Confetti count={60} emoji={["🧕", "✨", "🎉", "💚"]} />}
            <motion.div className={"react-bubble" + (react === "lose" ? " sad" : "")} initial={{ scale: 0.3, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
              <span className="react-emoji">{react === "win" ? "🧕✨" : "💔"}</span>
              <b>{react === "win" ? "Cesur seçim!" : "Helalfest'i reddettin…"}</b>
              <span>{react === "win" ? "Salonda bunu seçen nadir insanlardansın." : "Kızlar bunu duymasın."}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="row gap-12">
        <span className="eyebrow">{game === "g1" ? "Sanatçı" : "Şarkı"} · {picks.length + 1}/{ROUNDS}</span>
        <div className="duel-progress grow"><div style={{ width: `${(picks.length / ROUNDS) * 100}%` }} /></div>
      </div>
      <h2 className="display center" style={{ fontSize: 26 }}>O mu, Bu mu?</h2>
      <div className={"duel-cards" + (react === "win" ? " shake" : "")}>
        <AnimatePresence mode="popLayout">
          <DuelCard key={x.id} item={x} side={-1} chosen={chosen} onPick={() => choose(x, y)} status={audio.id === x.id ? audio.status : "idle"} onPlay={() => playPreview(x.id, x.media.preview, x.start)} />
        </AnimatePresence>
        <div className="vs" aria-hidden="true">VS</div>
        <AnimatePresence mode="popLayout">
          <DuelCard key={y.id} item={y} side={1} chosen={chosen} onPick={() => choose(y, x)} status={audio.id === y.id ? audio.status : "idle"} onPlay={() => playPreview(y.id, y.media.preview, y.start)} />
        </AnimatePresence>
      </div>
      {audio.status === "error" && <p className="error center" role="status" style={{ margin: 0, fontSize: 13 }}>{audio.error} Ses gelmiyorsa telefonun sessiz modunu kapatıp sesi aç.</p>}
      <button className="btn ghost sm" style={{ alignSelf: "center" }} onClick={skip} disabled={!!chosen}>
        <SkipForward size={16} /> İkisini de tanımıyorum, geç
      </button>
    </div>
  );
}

function DuelCard({ item, side, chosen, onPick, status, onPlay }: {
  item: Item; side: number; chosen: string | null; onPick: () => void; status: string; onPlay: () => void;
}) {
  const playing = status === "playing";
  const g = GENRE_META[mainGenre(item.genres)];
  const isChosen = chosen === item.id;
  const isLoser = !!chosen && !isChosen;
  const art = item.media.art;
  return (
    <motion.div
      style={{ position: "relative", display: "flex" }}
      initial={{ opacity: 0, rotateX: side * 35, y: side * 40, scale: 0.92 }}
      animate={{
        opacity: isLoser ? 0.25 : 1, rotateX: 0, y: 0,
        scale: isChosen ? 1.04 : isLoser ? 0.94 : 1,
      }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
    >
      <button
        className="duel-card grow"
        onClick={onPick}
        aria-label={`${item.title} seç`}
        style={isChosen ? { borderColor: "#22c55e", boxShadow: "0 0 0 3px #22c55e, 0 20px 60px -10px rgba(34,197,94,.7)" } : undefined}
      >
        <div className="duel-art" style={{ backgroundImage: art ? `url(${art})` : `linear-gradient(135deg, ${g.color}, #4338ca)` }} />
        <div className="duel-body">
          <div className="duel-tags">
            <span className="tag" style={{ color: g.color }}>{g.label}</span>
            <span className="tag">{item.sub}</span>
            <span className="tag">{item.local ? "Yerli" : "Yabancı"}</span>
          </div>
          <div className="duel-title">{item.title}</div>
          {item.kind === "song" && <div className="duel-sub">{item.subtitle}</div>}
        </div>
      </button>
      {item.media.preview && (
        <button className={`play-chip ${playing ? "on" : ""}`} onClick={(e) => { e.stopPropagation(); onPlay(); }} aria-label={playing ? "Durdur" : "Önizlemeyi dinle"}>
          {status === "loading" ? <span className="spinner sm" /> : playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
      )}
    </motion.div>
  );
}

// ─── Müzik DNA kartı ───
function FunBadge({ profile }: { profile: Profile }) {
  const f = funTitle(profile);
  return (
    <motion.div className="fun-badge" initial={{ scale: 0.6, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ delay: 0.5, type: "spring", stiffness: 200, damping: 12 }}>
      <span className="e">{f.emoji}</span>
      <div><small>Unvanın</small><b>{f.title}</b><small>{f.quip}</small></div>
    </motion.div>
  );
}

function ProfileCard({ p, profile, phase, unassigned }: { p: P; profile: Profile; phase: string; unassigned: boolean }) {
  const genres = Object.entries(profile.genres).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const waitingG2 = !p.g2?.done;
  return (
    <div className="stack gap-16" style={{ paddingTop: 12 }}>
      <div className="stack gap-4">
        <span className="eyebrow">Müzik DNA'n</span>
        <h1 className="display dna-title">{profile.label}</h1>
        <span className="muted">{eraWord(profile.year)} ruhu · %{profile.local} yerli, %{100 - profile.local} yabancı</span>
      </div>
      <FunBadge profile={profile} />
      <div className="card stack gap-12">
        {genres.map(([g, v], i) => (
          <div key={g} className="stack gap-4">
            <div className="row" style={{ justifyContent: "space-between", fontSize: 14, fontWeight: 600 }}>
              <span>{GENRE_META[g as keyof typeof GENRE_META].label}</span><span className="muted">%{v}</span>
            </div>
            <div className="bar"><motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ delay: 0.1 * i, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} style={{ background: GENRE_META[g as keyof typeof GENRE_META].color }} /></div>
          </div>
        ))}
      </div>
      <div className="card stack gap-12">
        <Axis l="Sakin" r="Hareketli" v={profile.energy} />
        <Axis l="Hüzünlü" r="Neşeli" v={profile.valence} />
        <Axis l="Elektronik" r="Akustik" v={profile.acoustic} />
        <Axis l="Dinlemelik" r="Dans" v={profile.dance} />
      </div>
      {profile.favArtists.length > 0 && (
        <div className="card stack gap-8">
          <span className="eyebrow">Favori frekansların</span>
          <div className="row gap-12 wrap">
            {profile.favArtists.map((a) => {
              const it = ITEM_BY_ID[a];
              return (
                <div key={a} className="row gap-8">
                  <span className="avatar" style={{ width: 36, height: 36, backgroundColor: "#27273b", backgroundImage: it?.media.art ? `url(${it.media.art})` : undefined, backgroundSize: "cover", backgroundPosition: "center" }} />
                  <span style={{ fontWeight: 600 }}>{ARTIST_NAME(a)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {unassigned ? (
        <div className="card center stack gap-4">
          <strong>Eşin aranıyor…</strong>
          <span className="muted" style={{ fontSize: 14 }}>Bu eşleştirme turuna yetişemedin. Sunucu bir sonraki eşleştirmede seni de ekleyecek, bu ekranı açık tut.</span>
        </div>
      ) : (
        <div className="pill" style={{ alignSelf: "center" }}>
          <Users size={14} /> {waitingG2 && phase !== "groups" ? "Sıradaki oyun birazdan…" : "Eşleştirme bekleniyor…"}
        </div>
      )}
    </div>
  );
}

function Axis({ l, r, v }: { l: string; r: string; v: number }) {
  return (
    <div className="axis-row">
      <span>{l}</span>
      <div className="axis-track"><motion.div className="axis-dot" initial={{ left: "50%" }} animate={{ left: `${Math.max(4, Math.min(96, v))}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} /></div>
      <span style={{ textAlign: "right" }}>{r}</span>
    </div>
  );
}

// ─── Buluşma kodu ───
/**
 * Takımda bir kişinin kartında 6 haneli kod görünür; diğer herkes o kişiyi bulup kodu girer.
 * Herkes girince takım buluşması tamamlanır (admin ekranında da görünür).
 */
function MeetCode({ g, uid, meet }: { g: Group; uid: string; meet?: P["meet"] }) {
  const isHolder = g.holder === uid;
  const holder = g.members.find((m) => m.uid === g.holder);
  const others = g.members.filter((m) => m.uid !== g.holder);
  const mineOk = isHolder || (meet?.gid === g.id && meet.code === g.code);
  const [val, setVal] = useState("");
  const [bad, setBad] = useState(false);
  const [localOk, setLocalOk] = useState(false);
  const found = new Set(g.found ?? []);
  if ((mineOk || localOk) && !isHolder) found.add(uid);
  const complete = others.every((m) => found.has(m.uid));
  const [netErr, setNetErr] = useState(false);
  const [saving, setSaving] = useState(false);
  const doneKey = `frekans-meet-${g.id}-${g.code}`;
  const [party, setParty] = useState(false);
  useEffect(() => {
    if (complete && !sessionStorage.getItem(doneKey)) {
      sessionStorage.setItem(doneKey, "1");
      setParty(true);
      if (navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 240]);
      const t = setTimeout(() => setParty(false), 2600);
      return () => clearTimeout(t);
    }
  }, [complete, doneKey]);

  const submit = async (code: string) => {
    if (code.length !== 6 || saving) return;
    if (code !== g.code) {
      setBad(true);
      if (navigator.vibrate) navigator.vibrate(200);
      setTimeout(() => { setBad(false); setVal(""); }, 900);
      return;
    }
    setSaving(true);
    setLocalOk(true);
    setNetErr(false);
    // geliştirme demosunda (?demoGroup) veritabanına yazılmaz
    const demo = import.meta.env.DEV && new URLSearchParams(location.search).has("demoGroup");
    try { if (!demo) await saveMeet(uid, g.id, code); } catch { setLocalOk(false); setNetErr(true); }
    setSaving(false);
  };

  const box = (children: ReactNode) => (
    <motion.div className="card meet-card stack gap-12" style={{ borderColor: complete ? "#4ade80" : g.color }}
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
      {party && <Confetti count={60} emoji={["🤝", "🎉", "🔓", "✨"]} />}
      {children}
    </motion.div>
  );

  const progress = g.members.length > 2 && (
    <div className="stack gap-4">
      {others.map((m) => (
        <div key={m.uid} className="row gap-8" style={{ alignItems: "center", fontSize: 15 }}>
          <span style={{ width: 22, textAlign: "center" }}>{found.has(m.uid) ? "✅" : "⏳"}</span>
          <span style={{ fontWeight: found.has(m.uid) ? 700 : 500, opacity: found.has(m.uid) ? 1 : 0.7 }}>{m.uid === uid ? "Sen" : m.name}</span>
        </div>
      ))}
    </div>
  );

  if (complete) {
    return box(
      <div className="stack gap-8 center" style={{ alignItems: "center" }}>
        <span style={{ fontSize: 44 }}>🤝</span>
        <strong className="display" style={{ fontSize: 26 }}>Takım tamam!</strong>
        <span className="muted">Hepiniz birbirinizi buldunuz. Frekansınız kilitlendi 🔒</span>
      </div>
    );
  }

  if (isHolder) {
    return box(
      <>
        <span className="eyebrow">🔑 Buluşma kodu sende</span>
        <div className="meet-code" style={{ color: g.color }}>{g.code!.slice(0, 3)} {g.code!.slice(3)}</div>
        <span className="muted" style={{ fontSize: 14 }}>
          {g.members.length === 2 ? "Eşin seni bulduğunda bu kodu kendi telefonuna girecek." : "Takım arkadaşların seni bulduğunda bu kodu kendi telefonlarına girecek."} Kimseye uzaktan söyleme, önce yüz yüze tanışın 😉
        </span>
        {g.members.length === 2
          ? <span style={{ fontWeight: 700 }}>⏳ {others[0]?.name} kodu bekliyor</span>
          : progress}
      </>
    );
  }

  if (mineOk || localOk) {
    return box(
      <>
        <span className="eyebrow" style={{ color: "#4ade80" }}>✅ Kod doğru</span>
        <strong style={{ fontSize: 18 }}>{holder?.name} ile buluştun!</strong>
        <span className="muted" style={{ fontSize: 14 }}>Takımın diğer üyeleri de kodu girince takım tamamlanacak.</span>
        {progress}
      </>
    );
  }

  return box(
    <>
      <span className="eyebrow">🔒 Buluşma kodu</span>
      <span style={{ fontSize: 15 }}>
        Kod <strong>{holder?.name}</strong> adlı takım arkadaşının telefonunda. Onu aşağıdaki bilgilerle bul, kodu iste ve buraya gir.
      </span>
      <motion.input className={`meet-input ${bad ? "bad" : ""}`} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••"
        value={val} aria-label="6 haneli buluşma kodu"
        animate={bad ? { x: [0, -10, 10, -8, 8, 0] } : { x: 0 }} transition={{ duration: 0.4 }}
        onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setVal(v); if (v.length === 6) submit(v); }} />
      {bad && <span className="error" style={{ margin: 0, fontWeight: 700 }}>Kod yanlış, tekrar dene.</span>}
      {netErr && <span className="error" style={{ margin: 0, fontWeight: 700 }}>Kod doğru ama kaydedilemedi. İnternetini kontrol edip tekrar gir.</span>}
      {progress}
    </>
  );
}

// ─── Grup kartı ───
function MyGroup({ g, uid, called, meet }: { g: Group; uid: string; called: boolean; meet?: P["meet"] }) {
  // İlk açılışta 3 sn "frekans taranıyor" draması, sonra konfetiyle eş açılır (her eşleşmede bir kez)
  const key = `frekans-reveal-${g.id}-${g.members.map((m) => m.uid).join(",")}`;
  const [phase, setPhase] = useState<"scan" | "boom" | "done">(() => (sessionStorage.getItem(key) ? "done" : "scan"));
  useEffect(() => {
    if (phase !== "scan") return;
    if (navigator.vibrate) navigator.vibrate([90, 160, 90, 520, 90, 160, 90, 520, 90, 160, 90]);
    const t = setTimeout(() => {
      sessionStorage.setItem(key, "1");
      setPhase("boom");
      if (navigator.vibrate) navigator.vibrate([40, 30, 300]);
    }, 3200);
    return () => clearTimeout(t);
  }, [phase, key]);
  useEffect(() => { if (phase === "boom") { const t = setTimeout(() => setPhase("done"), 2400); return () => clearTimeout(t); } }, [phase]);
  if (phase === "scan") {
    return (
      <div className="scan">
        <div className="stack" style={{ alignItems: "center" }}>
          <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="scan-ring" initial={{ scale: 1, opacity: 0.7 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ repeat: Infinity, duration: 1.8, delay: i * 0.6, ease: "easeOut" }} />
            ))}
            <motion.div className="scan-disc" animate={{ rotate: 360, scale: [1, 1.08, 1, 1.08, 1] }} transition={{ rotate: { repeat: Infinity, duration: 1.2, ease: "linear" }, scale: { repeat: Infinity, duration: 1.1 } }} />
          </div>
          <motion.div className="scan-text" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.1 }}>Frekans taranıyor…</motion.div>
          <span className="muted" style={{ marginTop: 8 }}>Salondaki {g.members.length === 2 ? "eşin" : "eşlerin"} aranıyor</span>
        </div>
      </div>
    );
  }
  return (
    <div className="stack gap-16" style={{ paddingTop: 12 }}>
      {phase === "boom" && <Confetti count={70} emoji={["🎵", "💚", "🎧", "✨"]} />}
      {called && (
        <motion.div className="card center" style={{ borderColor: g.color, background: `${g.color}22` }}
          animate={{ scale: [1, 1.03, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
          <strong className="display" style={{ fontSize: 24 }}>Grubun sahneye çağrıldı!</strong>
          <div className="muted">Söz düellosu başlıyor, ekrana bak.</div>
        </motion.div>
      )}
      <span className="eyebrow">{g.members.length === 2 ? "Frekans eşin bulundu" : "Frekans eşlerin bulundu"}</span>
      {g.code && g.holder && <MeetCode g={g} uid={uid} meet={meet} />}
      {g.members.filter((m) => m.uid !== uid).map((m, i) => (
        <motion.div key={m.uid} className="card partner-card stack gap-12" style={{ borderColor: g.color }}
          initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15 + i * 0.1, type: "spring", stiffness: 140, damping: 16 }}>
          <div className="row gap-12" style={{ alignItems: "center" }}>
            <Avatar i={m.avatar} size={56} />
            <div className="stack">
              <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{g.members.length === 2 ? "Eşin" : `Eşin ${i + 1}`}</span>
              <strong className="display partner-name">{m.name}</strong>
            </div>
          </div>
          {m.looks && (
            <div className="looks-list">
              {m.looks.gender && m.looks.gender !== "Belirtmek istemiyorum" && <div className="looks-item"><small>Cinsiyet</small><strong>{m.looks.gender}</strong></div>}
              {m.looks.age && <div className="looks-item"><small>Yaş</small><strong>{m.looks.age}</strong></div>}
              {m.looks.height && <div className="looks-item"><small>Boy</small><strong>{m.looks.height} cm</strong></div>}
              {m.looks.hair && <div className="looks-item"><small>Saç</small><strong>{m.looks.hair}</strong></div>}
            </div>
          )}
          {m.fun && <div className="fun-badge" style={{ alignSelf: "flex-start", padding: "8px 14px" }}><b style={{ fontSize: 17 }}>{m.fun}</b></div>}
          <span className="muted" style={{ fontSize: 14 }}>{m.label}</span>
        </motion.div>
      ))}
      <motion.div className="card group-hero stack gap-8" initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 16 }}
        style={{ borderColor: g.color, boxShadow: `0 30px 80px -30px ${g.color}` }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div className="stack">
            <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>GRUP</span>
            <span className="group-num" style={{ color: g.color }}>{g.index}</span>
          </div>
          <div className="stack center">
            <span className="display" style={{ fontSize: 40, color: g.color }}>%{g.compat}</span>
            <span className="muted" style={{ fontSize: 12 }}>uyum</span>
          </div>
        </div>
        <h2 className="display" style={{ fontSize: 28 }}>{g.name}</h2>
        <div className="row gap-8 wrap">
          {g.topGenres.map((x) => <span key={x} className="tag" style={{ color: GENRE_META[x].color }}>{GENRE_META[x].label}</span>)}
        </div>
      </motion.div>
      <div className="card">
        {g.members.map((m) => (
          <div key={m.uid} className="member">
            <Avatar i={m.avatar} size={40} />
            <div className="stack grow">
              <strong>{m.name}{m.uid === uid ? " (sen)" : ""}</strong>
              <span className="muted" style={{ fontSize: 13 }}>{m.label}</span>
            </div>
          </div>
        ))}
      </div>
      {g.favArtists[0] && (
        <div className="card row gap-12">
          <RotateCcw size={18} color={g.color} />
          <span>Ortak frekansınız: <strong>{g.favArtists.map(ARTIST_NAME).join(", ")}</strong></span>
        </div>
      )}
      <p className="muted center" style={{ margin: 0 }}>{g.members.length === 2 ? "Eşini bul ve tanış!" : "Grup numaranı ekranda ara ve eşlerini bul!"}</p>
    </div>
  );
}
