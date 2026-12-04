import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import {
  collection, deleteDoc, doc, getDocs, initializeFirestore, onSnapshot, persistentLocalCache,
  serverTimestamp, setDoc, updateDoc, writeBatch, increment,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { firebaseConfig } from "./firebaseConfig";
import { ADMIN_UID } from "./adminConfig";
import type { Pick, Profile } from "./music";
import type { Group } from "./grouping";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, { localCache: persistentLocalCache() });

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
}

export interface GameState {
  phase: Phase;
  quiz?: QuizState;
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

export function useGroups(enabled: boolean) {
  const [list, setList] = useState<Group[]>([]);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(collection(db, "groups"), (q) => setList(q.docs.map((d) => d.data() as Group).sort((a, b) => a.index - b.index)));
  }, [enabled]);
  return list;
}

// ─── Yazma işlemleri ───
export const joinGame = (uid: string, name: string, avatar: number) =>
  setDoc(doc(db, "participants", uid), { uid, name, avatar, seed: Math.floor(Math.random() * 1e9), joinedAt: serverTimestamp() }, { merge: true });

export const saveGame = (uid: string, key: "g1" | "g2", data: Participant["g1"], profile?: Profile, name?: string) =>
  updateDoc(doc(db, "participants", uid), { [key]: data, ...(profile ? { profile } : {}), ...(name ? { name } : {}) });

export const setPhase = (phase: Phase) => setDoc(stateRef, { phase, updatedAt: serverTimestamp() }, { merge: true });
export const setQuiz = (quiz: Partial<QuizState>) =>
  setDoc(stateRef, { quiz, updatedAt: serverTimestamp() }, { merge: true });

export async function publishGroups(groups: Group[]) {
  const old = await getDocs(collection(db, "groups"));
  const b = writeBatch(db);
  old.docs.forEach((d) => b.delete(d.ref));
  groups.forEach((g) => b.set(doc(db, "groups", g.id), g));
  await b.commit();
}
export async function clearGroups() {
  const old = await getDocs(collection(db, "groups"));
  const b = writeBatch(db);
  old.docs.forEach((d) => b.delete(d.ref));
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
  await setDoc(stateRef, { phase: "lobby", quiz: null, updatedAt: serverTimestamp() });
}
