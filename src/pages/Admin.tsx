import { isOutdated } from "../lib/version";
import { Download, FlaskConical, LogOut, MonitorPlay, Shuffle, Trash2, Upload, Wand2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "../components/Avatar";
import { Brand } from "../components/Brand";
import {
  adminLogin, clearGroups, isAdminUser, logout, publishGroups, removeParticipant, resetAll, setPhase, syncFound,
  useAuthUser, useGameState, useGroups, useParticipants, type Phase,
} from "../lib/firebase";
import { makeGroups, overallCompat, summarize, type Group, type Member } from "../lib/grouping";
import { GENRE_META, buildProfile } from "../lib/music";
import { AnswerKey } from "./AnswerKey";
import { simulateBots } from "../lib/simulate";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const user = useAuthUser();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (user === undefined) return <main className="shell"><p className="muted">Yükleniyor…</p></main>;
  if (isAdminUser(user)) return <>{children}</>;
  // Yalnızca yerel geliştirmede arayüz önizlemesi için (canlı sitede devre dışı)
  if (import.meta.env.DEV && new URLSearchParams(location.search).has("ui")) return <>{children}</>;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      if (user) await logout();
      await adminLogin(email.trim(), pw);
    } catch { setErr("E-posta veya şifre hatalı."); }
    setBusy(false);
  };
  return (
    <>
      <div className="bg-glow" />
      <main className="shell" style={{ justifyContent: "center" }}>
        <form className="card stack gap-16" onSubmit={submit}>
          <Brand />
          <h1 className="display" style={{ fontSize: 28 }}>Yönetici girişi</h1>
          {user && !user.isAnonymous && <p className="error">Bu hesap yönetici değil.</p>}
          <div className="field">
            <label htmlFor="em">E-posta</label>
            <input id="em" className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="pw">Şifre</label>
            <input id="pw" className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </div>
          {err && <span className="error" role="alert">{err}</span>}
          <button className="btn block" disabled={busy || !email || !pw}>{busy ? "Giriş yapılıyor…" : "Giriş yap"}</button>
        </form>
      </main>
    </>
  );
}

const PHASES: { id: Phase; title: string; hint: string }[] = [
  { id: "lobby", title: "Lobi", hint: "Katılım açık" },
  { id: "game1", title: "1. Oyun", hint: "Sanatçı düellosu" },
  { id: "game2", title: "2. Oyun", hint: "Şarkı & tür düellosu" },
  { id: "groups", title: "Gruplar", hint: "Eşleşmeleri göster" },
  { id: "quiz", title: "Söz Düellosu", hint: "Yarışma" },
  { id: "end", title: "Final", hint: "Skor tablosu" },
];

export default function Admin() {
  const state = useGameState(true);
  const participants = useParticipants(true);
  const published = useGroups(true);
  const size = 2; // Etkinlik kararı: herkes tek bir kişiyle eşleşir (tek sayıda kişide bir grup 3 kişi olur)
  const [preview, setPreview] = useState<Group[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [sim, setSim] = useState(0);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const phase = state?.phase ?? "lobby";
  // Herkes eşleştirmeye dahil: oyunu yarım kalanın profili o ana kadarki seçimlerinden hesaplanır
  const ready = participants;
  const unfinished = participants.filter((p) => !p.g1?.done).length;
  const stats = {
    total: participants.length,
    g1: participants.filter((p) => p.g1?.done).length,
    g2: participants.filter((p) => p.g2?.done).length,
  };

  const assign = state?.assign ?? {};
  const unassigned = published.length ? participants.filter((p) => !assign[p.uid]) : [];

  const members: Member[] = useMemo(() => {
    const real = ready.map((p) => ({
      uid: p.uid, name: p.name, avatar: p.avatar, ...(p.looks ? { looks: p.looks } : {}),
      profile: p.g1?.done && p.g2?.done && p.profile ? p.profile : buildProfile([...(p.g1?.picks ?? []), ...(p.g2?.picks ?? [])]),
    }));
    return sim > 0 ? [...real, ...simulateBots(sim)] : real;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready.length, sim, participants]);

  const [err, setErr] = useState("");
  const run = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(label); setMsg(""); setErr("");
    try { await fn(); } catch (e) { setErr(`İşlem başarısız: ${(e as Error).message}. İnternet bağlantını kontrol edip tekrar dene.`); }
    setBusy("");
  };

  const doMatch = () => { setPreview(makeGroups(members, size)); setSelected(null); };
  const moveTo = (gid: string) => {
    if (!preview || !selected) return;
    const from = preview.find((g) => g.members.some((m) => m.uid === selected));
    if (!from || from.id === gid) { setSelected(null); return; }
    const all = Object.fromEntries(members.map((m) => [m.uid, m]));
    const next = preview.map((g) => {
      let uids = g.members.map((m) => m.uid);
      if (g.id === from.id) uids = uids.filter((u) => u !== selected);
      if (g.id === gid) uids = [...uids, selected];
      const s = summarize(uids.map((u) => all[u]).filter(Boolean), undefined, g.index - 1);
      return { ...s, id: g.id, index: g.index, color: g.color };
    });
    setPreview(next);
    setSelected(null);
  };

  const exportCsv = (gs: Group[]) => {
    const rows = [["Grup", "Grup adı", "Uyum", "Kişi", "Profil"]];
    gs.forEach((g) => g.members.forEach((m) => rows.push([String(g.index), g.name, `%${g.compat}`, m.name, m.label])));
    const blob = new Blob(["﻿" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "frekans-gruplar.csv";
    a.click();
  };

  const shown = preview ?? published;

  // Buluşma kodu: kodu doğru girenler (katılımcı kaydından) → tamamlanan takımlar
  const metOf = useMemo(() => {
    const pm = new Map(participants.map((p) => [p.uid, p]));
    const out: Record<string, string[]> = {};
    published.forEach((g) => {
      out[g.id] = g.code ? g.members.filter((m) => m.uid !== g.holder && pm.get(m.uid)?.meet?.gid === g.id && pm.get(m.uid)?.meet?.code === g.code).map((m) => m.uid) : [];
    });
    return out;
  }, [participants, published]);
  const withCode = published.filter((g) => g.code);
  const doneTeams = withCode.filter((g) => metOf[g.id].length >= g.members.length - 1).length;
  // Kod sahibinin telefonu diğerlerinin kaydını okuyamaz; durumu grup belgesine aktar
  useEffect(() => {
    published.forEach((g) => {
      if (!g.code) return;
      const met = metOf[g.id];
      const cur = g.found ?? [];
      if (met.length !== cur.length || met.some((u) => !cur.includes(u))) syncFound(g.id, met).catch(() => {});
    });
  }, [metOf, published]);

  return (
    <>
      <div className="bg-glow" />
      <main className="shell wide">
        <div className="topbar">
          <div className="row gap-12"><Brand /><span className="pill">Yönetici</span></div>
          <div className="row gap-8">
            <a className="btn violet sm" href="#/sahne" target="_blank" rel="noreferrer"><MonitorPlay size={18} /> Sahne ekranı</a>
            <button className="icon-btn" onClick={() => logout()} aria-label="Çıkış yap"><LogOut size={18} /></button>
          </div>
        </div>

        <div className="admin-grid" style={{ marginTop: 12 }}>
          {/* Sol sütun */}
          <div className="stack gap-16">
            <section className="card stack gap-12">
              <span className="eyebrow">Akış</span>
              <div className="phase-steps">
                {PHASES.map((ph, i) => (
                  <button key={ph.id} className={`phase-step ${phase === ph.id ? "active" : ""}`} onClick={() => run("phase", () => setPhase(ph.id))} disabled={!!busy}>
                    <strong>{i + 1}. {ph.title}</strong><small>{ph.hint}</small>
                  </button>
                ))}
              </div>
              <p className="helper" style={{ margin: 0 }}>Aşamayı değiştirdiğinde tüm telefonlar anında güncellenir. Geç katılanlar kaçırdıkları oyunları sırayla oynar.</p>
            </section>

            <section className="card row gap-16" style={{ justifyContent: "space-around" }}>
              <div className="stat center"><b>{stats.total}</b><span>katıldı</span></div>
              <div className="stat center"><b>{stats.g1}</b><span>1. oyun bitti</span></div>
              <div className="stat center"><b>{stats.g2}</b><span>2. oyun bitti</span></div>
            </section>

            <section className="card stack gap-12">
              <span className="eyebrow">Katılımcılar</span>
              <div style={{ maxHeight: 420, overflow: "auto" }}>
                <table className="table">
                  <thead><tr><th></th><th>Ad</th><th>Durum</th><th>Profil</th><th></th></tr></thead>
                  <tbody>
                    {participants.map((p) => (
                      <tr key={p.uid}>
                        <td><Avatar i={p.avatar} size={28} /></td>
                        <td>{p.name}</td>
                        <td className="muted">{p.g2?.done ? "2/2" : p.g1?.done ? "1/2" : `${p.g1?.picks?.length ?? 0} tur`}</td>
                        <td style={{ color: p.profile ? GENRE_META[p.profile.topGenre].color : undefined, fontSize: 13 }}>{p.profile?.label ?? "—"}</td>
                        <td><button className="icon-btn" style={{ width: 32, height: 32 }} aria-label={`${p.name} sil`} onClick={() => confirm(`${p.name} silinsin mi?`) && run("del", () => removeParticipant(p.uid))}><X size={14} /></button></td>
                      </tr>
                    ))}
                    {!participants.length && <tr><td colSpan={5} className="muted">Henüz kimse katılmadı.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card stack gap-8">
              <span className="eyebrow" style={{ color: "#fca5a5" }}>Tehlikeli bölge</span>
              <button className="btn danger sm" onClick={() => confirm("TÜM katılımcılar ve gruplar silinecek, oyun lobiye dönecek. Emin misin?") && run("reset", resetAll)}>
                <Trash2 size={16} /> Her şeyi sıfırla
              </button>
            </section>
          </div>

          {/* Sağ sütun: eşleştirme */}
          <div className="stack gap-16">
            {phase === "quiz" && <AnswerKey groups={published} />}
            <section className="card stack gap-16">
              <div className="row gap-16 wrap" style={{ justifyContent: "space-between" }}>
                <div className="stack gap-8">
                  <span className="eyebrow">Eşleştirme · ikili</span>
                  <span className="helper">Herkes bir kişiyle eşleşir. Kişi sayısı tekse bir grup 3 kişi olur.</span>
                </div>
                <div className="stack gap-8">
                  <span className="eyebrow" style={{ color: "#a78bfa" }}><FlaskConical size={12} /> Test: sanal katılımcı</span>
                  <div className="row gap-8">
                    {[0, 30, 90].map((n) => <button key={n} className={`btn sm ${sim === n ? "" : "ghost"}`} onClick={() => { setSim(n); setPreview(null); }}>{n === 0 ? "Kapalı" : `+${n}`}</button>)}
                  </div>
                </div>
              </div>
              <div className="row gap-8 wrap">
                <button className="btn" onClick={doMatch} disabled={members.length < 2}><Wand2 size={18} /> Eşleştir ({members.length} kişi)</button>
                {preview && (
                  <>
                    <button className="btn ghost" onClick={doMatch}><Shuffle size={18} /> Yeniden</button>
                    <button className="btn violet" disabled={sim > 0 || !!busy}
                      onClick={() => run("pub", async () => { if (await isOutdated()) { location.reload(); throw new Error("Bu sekme eski sürümdü, yenileniyor. Eşleştir → Yayınla'ya tekrar bas."); } const n = await publishGroups(preview); setPreview(null); setMsg(`Yayınlandı: ${n} kişiye eşleşmesi gönderildi.`); })}>
                      <Upload size={18} /> {busy === "pub" ? "Yayınlanıyor…" : "Yayınla"}
                    </button>
                  </>
                )}
                {!preview && published.length > 0 && (
                  <>
                    <button className="btn ghost" onClick={() => exportCsv(published)}><Download size={18} /> CSV</button>
                    <button className="btn danger" onClick={() => confirm("Yayındaki gruplar kaldırılsın mı?") && run("clr", clearGroups)}><Trash2 size={16} /> Grupları kaldır</button>
                  </>
                )}
              </div>
              {preview && sim > 0 && <p className="error" style={{ margin: 0 }}>Sanal katılımcılar açıkken yayınlanamaz. Yukarıdan “Kapalı”yı seçip tekrar Eşleştir.</p>}
              {msg && <p style={{ margin: 0, color: "#4ade80", fontWeight: 700 }}>{msg}</p>}
              {err && <p className="error" role="alert" style={{ margin: 0, fontWeight: 700 }}>{err}</p>}
              {unfinished > 0 && !preview && <p className="helper" style={{ margin: 0 }}>{unfinished} kişi 1. oyunu henüz bitirmedi; eşleştirmeye o ana kadarki seçimleriyle dahil edilir.</p>}
              {!preview && published.length > 0 && unassigned.length > 0 && (
                <p className="error" style={{ margin: 0 }}>
                  {unassigned.length} kişi sonradan katıldı ve eşleşmesi yok ({unassigned.map((p) => p.name).join(", ")}). Tekrar “Eşleştir” → “Yayınla” yap.
                </p>
              )}
              {members.length < 2 && <p className="helper" style={{ margin: 0 }}>Eşleştirme için en az bir oyunu bitirmiş 2 kişi gerekir. Denemek için sanal katılımcı ekleyebilirsin.</p>}
              {shown.length > 0 && (
                <div className="row gap-16 wrap">
                  <span className="pill">{preview ? "Önizleme" : "Yayında"} · {shown.length} grup</span>
                  <span className="pill">Ortalama uyum %{overallCompat(shown)}</span>
                  {!preview && withCode.length > 0 && <span className="pill" style={{ color: "#4ade80", fontWeight: 700 }}>🤝 Buluşan takım {doneTeams}/{withCode.length}</span>}
                  {preview && <span className="helper">Bir kişiyi taşımak için adına, sonra hedef gruba dokun.</span>}
                </div>
              )}
            </section>

            <div className="groups-grid">
              {shown.map((g) => (
                <div key={g.id} className={`gcard ${preview && selected ? "target" : ""}`} style={{ borderColor: `${g.color}66` }}
                  onClick={() => preview && selected && moveTo(g.id)}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <span className="display" style={{ fontSize: 26, color: g.color }}>#{g.index}</span>
                    <span className="display" style={{ fontSize: 20 }}>%{g.compat}</span>
                  </div>
                  <strong style={{ fontSize: 15 }}>{g.name}</strong>
                  <div className="row gap-4 wrap">
                    {g.members.map((m) => (
                      <button key={m.uid} className={`chip ${selected === m.uid ? "selected" : ""}`} title={m.label}
                        onClick={(e) => { if (!preview) return; e.stopPropagation(); setSelected(selected === m.uid ? null : m.uid); }}>
                        <Avatar i={m.avatar} size={22} /> {m.name}{!preview && g.holder === m.uid ? " 🔑" : ""}{!preview && metOf[g.id]?.includes(m.uid) ? " ✓" : ""}
                      </button>
                    ))}
                  </div>
                  {!preview && g.code && (() => {
                    const n = metOf[g.id].length, need = g.members.length - 1, ok = n >= need;
                    const holder = g.members.find((m) => m.uid === g.holder)?.name;
                    return (
                      <div className="stack gap-4">
                        <span style={{ fontSize: 14, fontWeight: 700, color: ok ? "#4ade80" : "#fbbf24" }}>{ok ? "🤝 Takım buluştu" : `⏳ Kod girildi ${n}/${need}`}</span>
                        <span className="muted" style={{ fontSize: 12 }}>Kod {g.code} · {holder}</span>
                      </div>
                    );
                  })()}
                  {!preview && <span className="muted" style={{ fontSize: 13 }}>Skor: {g.score}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
