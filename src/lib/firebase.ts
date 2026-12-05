import type { Looks } from "./looks";
import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import {
  collection, deleteDoc, disableNetwork, doc, enableNetwork, getDocs, initializeFirestore, memoryLocalCache, onSnapshot,
  serverTimestamp, setDoc, updateDoc, writeBatch, increment,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { firebaseConfig } from "./firebaseConfig";
import { ADMIN_UID } from "./adminConfig";
import type { Pick, Profile } from "./music";
import type { Group } from "./grouping";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Bellek önbelleği: iOS Safari'de IndexedDB gecikmelerini önler, her açılışta sunucudan taze veri gelir.
// ignoreUndefinedProperties: tanımsız bir alan yüzünden yazma işleminin tamamen reddedilmesini önler.
export const db = initializeFirestore(app, { localCache: memoryLocalCache(), ignoreUndefinedProperties: true });

// Telefon kilitlenip/arka plana atılıp geri gelince bağlantıyı hemen tazele
if (typeof document !== "undefined") {
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 5000) {
      disableNetwork(db).then(() => enableNetwork(db)).catch(() => {});
    }
  });
}

// ─── Veri modelleri ───
export type Phase = "lobby" | "game1" | "game2" | "groups" | "quiz" | "end";
export const PHASE_ORDER: Phase[] = ["lobby", "game1", "game2", "groups", "quiz", "end"];
export const phaseAtLeast = (p: Phase | undefined, min: Phase) => PHASE_ORDER.indexOf(p ?? "lobby") >= PHASE_ORDER.indexOf(min);

export interface QuizState {
  groupId: string | null;
  questionIds: string[];
  index: number;
  revealed: boolean;
  hint: number;
  startedAt: number | null;
  used: string[];
  awarded?: string[]; // puan verilmiş soru id'leri (çift puanı önler)
}

/** Herkesin dinlediği tek küçük belge (state/main). Yarışma ayrıntıları ayrı belgede tutulur ki
 *  her soru değişiminde 100 telefon gereksiz yere güncellenmesin (okuma kotası). */
export interface GameState {
  phase: Phase;
  assign?: Record<string, string> | null; // uid → grup id (yayınlanan eşleşme)
  called?: string | null; // söz düellosuna çağrılan grup
  updatedAt?: unknown;
}

export interface Participant {
  uid: string;
  name: string;
  avatar: number;
  joinedAt?: unknown;
  g1?: { picks: Pick[]; skipped: string[]; done: boolean };
  g2?: { picks: Pick[]; skipped: string[]; done: boolean };
  seed: number;
  profile?: Profile;
  groupId?: string | null;
  looks?: Looks;
  /** Takım buluşma kodu girişi */
  meet?: { gid: string; code: string };
}

// ─── Auth ───
export function useAuthUser() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  return user;
}
export const ensureAnon = () => (auth.currentUser ? Promise.resolve(auth.currentUser) : signInAnonymously(auth).then((c) => c.user));
export const adminLogin = (email: string, pw: string) => signInWithEmailAndPassword(auth, email, pw);
export const logout = () => signOut(auth);
export const isAdminUser = (u?: User | null) => !!u && u.uid === ADMIN_UID;

// ─── Canlı abonelikler ───
const stateRef = doc(db, "state", "main");
const quizRef = doc(db, "state", "quiz");

export function useQuizState(enabled = true) {
  const [q, setQ] = useState<QuizState | null>(null);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(quizRef, (d) => setQ((d.data() as QuizState) ?? null), () => setQ(null));
  }, [enabled]);
  return q;
}

export function useGameState(enabled = true) {
  const [s, setS] = useState<GameState | null>(null);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(stateRef, (d) => setS((d.data() as GameState) ?? { phase: "lobby" }), () => setS({ phase: "lobby" }));
  }, [enabled]);
  return s;
}

export function useParticipant(uid?: string) {
  const [p, setP] = useState<Participant | null | undefined>(undefined);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, "participants", uid), (d) => setP(d.exists() ? (d.data() as Participant) : null), () => setP(null));
  }, [uid]);
  return p;
}

export function useParticipants(enabled: boolean) {
  const [list, setList] = useState<Participant[]>([]);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(collection(db, "participants"), (q) => setList(q.docs.map((d) => d.data() as Participant)));
  }, [enabled]);
  return list;
}

/** Katılımcı yalnızca kendi grubunu dinler (okuma kotasını korur, daha hızlı) */
export function useGroup(gid?: string | null) {
  const [g, setG] = useState<Group | null>(null);
  useEffect(() => {
    if (!gid) { setG(null); return; }
    return onSnapshot(doc(db, "groups", gid), (d) => setG(d.exists() ? (d.data() as Group) : null), () => setG(null));
  }, [gid]);
  return g;
}

/**
 * Yedek yol: state/main içinde eşleşme haritası yoksa (ör. eski sürüm admin sekmesiyle yayınlandıysa)
 * grup belgelerinin içinden kendi grubunu bulur. Yalnızca eşleşmesi bulunamayanlar dinler.
 */
export function useGroupByMember(uid: string | undefined, enabled: boolean) {
  const [g, setG] = useState<Group | null>(null);
  useEffect(() => {
    if (!enabled || !uid) { setG(null); return; }
    return onSnapshot(collection(db, "groups"), (q) => {
      const hit = q.docs.map((d) => d.data() as Group).find((x) => x.members?.some((m) => m.uid === uid));
      setG(hit ?? null);
    }, () => setG(null));
  }, [uid, enabled]);
  return g;
}

export function useGroups(enabled: boolean) {
  const [list, setList] = useState<Group[]>([]);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(collection(db, "groups"), (q) => setList(q.docs.map((d) => d.data() as Group).sort((a, b) => a.index - b.index)));
  }, [enabled]);
  return list;
}

// ─── Yazma işlemleri ───
export const joinGame = (uid: string, name: string, avatar: number, looks?: Looks) =>
  setDoc(doc(db, "participants", uid), { uid, name, avatar, seed: Math.floor(Math.random() * 1e9), joinedAt: serverTimestamp(), ...(looks ? { looks } : {}) }, { merge: true });

export const saveLooks = (uid: string, looks: Looks) => updateDoc(doc(db, "participants", uid), { looks });

export const saveGame = (uid: string, key: "g1" | "g2", data: Participant["g1"], profile?: Profile, name?: string) =>
  updateDoc(doc(db, "participants", uid), { [key]: data, ...(profile ? { profile } : {}), ...(name ? { name } : {}) });

export const setPhase = (phase: Phase) => setDoc(stateRef, { phase, updatedAt: serverTimestamp() }, { merge: true });
export async function setQuiz(quiz: QuizState) {
  await setDoc(quizRef, quiz);
  // katılımcılara yalnızca hangi grubun çağrıldığı gider
  await setDoc(stateRef, { called: quiz.groupId ?? null }, { merge: true });
}

/**
 * Eşleşmeleri TEK atomik işlemle yayınlar: grup belgeleri + herkesin dinlediği state/main
 * içindeki uid→grup haritası + aşama "groups". Ya hepsi yazılır ya hiçbiri.
 */
export async function publishGroups(groups: Group[]) {
  const clean = JSON.parse(JSON.stringify(groups)) as Group[]; // tanımsız/NaN alanları temizle
  const old = await getDocs(collection(db, "groups"));
  const newIds = new Set(clean.map((g) => g.id));
  const assign: Record<string, string> = {};
  clean.forEach((g) => g.members.forEach((m) => (assign[m.uid] = g.id)));
  // Buluşma kodu: üyeleri değişmeyen grubun kodu korunur, diğerlerine yeni kod üretilir
  const prev = new Map(old.docs.map((d) => [d.id, d.data() as Group]));
  const key = (g: Group) => g.members.map((m) => m.uid).sort().join(",");
  const used = new Set<string>();
  clean.forEach((g) => {
    const o = prev.get(g.id);
    if (o?.code && o.holder && key(o) === key(g) && !used.has(o.code)) { g.code = o.code; g.holder = o.holder; g.found = o.found ?? []; }
    else {
      let c = "";
      do c = String(Math.floor(100000 + Math.random() * 900000)); while (used.has(c));
      g.code = c;
      g.holder = g.members[Math.floor(Math.random() * g.members.length)]?.uid;
      g.found = [];
    }
    used.add(g.code);
  });
  const b = writeBatch(db);
  clean.forEach((g) => b.set(doc(db, "groups", g.id), g));
  old.docs.filter((d) => !newIds.has(d.id)).forEach((d) => b.delete(d.ref));
  b.set(stateRef, { phase: "groups", assign, called: null, updatedAt: serverTimestamp() }, { merge: true });
  await b.commit();
  return Object.keys(assign).length;
}
/** Katılımcı doğru kodu girince kendi kaydına yazar (mevcut kurallarla çalışır) */
export const saveMeet = (uid: string, gid: string, code: string) => updateDoc(doc(db, "participants", uid), { meet: { gid, code } });
/** Admin ekranı, kodu girenleri grup belgesine aktarır → kod sahibinin telefonunda ✓ görünür */
export const syncFound = (gid: string, found: string[]) => updateDoc(doc(db, "groups", gid), { found });
export async function clearGroups() {
  const old = await getDocs(collection(db, "groups"));
  const b = writeBatch(db);
  old.docs.forEach((d) => b.delete(d.ref));
  b.set(stateRef, { assign: null, called: null }, { merge: true });
  await b.commit();
}
export const addScore = (gid: string, pts: number) => updateDoc(doc(db, "groups", gid), { score: increment(pts) });
export const removeParticipant = (uid: string) => deleteDoc(doc(db, "participants", uid));
export async function resetAll() {
  const [ps, gs] = await Promise.all([getDocs(collection(db, "participants")), getDocs(collection(db, "groups"))]);
  const chunks = [...ps.docs, ...gs.docs];
  for (let i = 0; i < chunks.length; i += 400) {
    const b = writeBatch(db);
    chunks.slice(i, i + 400).forEach((d) => b.delete(d.ref));
    await b.commit();
  }
  await setDoc(stateRef, { phase: "lobby", assign: null, called: null, updatedAt: serverTimestamp() });
  await setDoc(quizRef, { groupId: null, questionIds: [], index: 0, revealed: false, hint: 0, startedAt: null, used: [], awarded: [] });
}
