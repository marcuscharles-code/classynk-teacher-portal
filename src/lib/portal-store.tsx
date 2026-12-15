import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { createSeed } from "./mock-data";
import { teacherView } from "./class-access";
import { loadSession, saveSession } from "./session";
import type { PortalData } from "./types";

const STORAGE_KEY = "classynk-teacher-portal-v3";

interface MutateOptions { success?: string; delay?: number }
interface PortalContextValue {
  data: PortalData;
  hydrated: boolean;
  signedIn: boolean;
  /** Simulates a server round-trip against the mock data. Throw an Error inside fn to reject with a message. */
  mutate: (fn: (d: PortalData) => PortalData, opts?: MutateOptions) => Promise<boolean>;
  resetDemo: () => void;
  signOut: () => void;
  signIn: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortalData>(() => createSeed(new Date()));
  const [hydrated, setHydrated] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setData(JSON.parse(raw) as PortalData);
    } catch { /* corrupt demo data: keep seed */ }
    setSignedIn(loadSession());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* storage full */ }
  }, [data, hydrated]);

  const mutate = useCallback(async (fn: (d: PortalData) => PortalData, opts?: MutateOptions) => {
    await new Promise((r) => setTimeout(r, opts?.delay ?? 600));
    try {
      const next = fn(structuredClone(dataRef.current));
      dataRef.current = next;
      setData(next);
      if (opts?.success) toast.success(opts.success);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      return false;
    }
  }, []);

  const resetDemo = useCallback(() => {
    const seed = createSeed(new Date());
    setData(seed);
    toast.success("Demo data has been reset");
  }, []);

  const signOut = useCallback(() => {
    setSignedIn(false);
    saveSession(false);
    toast.success("You have been signed out");
  }, []);

  const signIn = useCallback(() => {
    setSignedIn(true);
    saveSession(true);
    toast.success("Welcome back");
  }, []);

  const value = useMemo(
    () => ({ data: teacherView(data), hydrated, signedIn, mutate, resetDemo, signOut, signIn }),
    [data, hydrated, signedIn, mutate, resetDemo, signOut, signIn],
  );
  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used inside PortalProvider");
  return ctx;
}

export function useLookups() {
  const { data } = usePortal();
  return useMemo(() => {
    const classById = new Map(data.classes.map((c) => [c._id, c]));
    const studentById = new Map(data.students.map((s) => [s._id, s]));
    return {
      className: (id: string) => classById.get(id)?.displayName ?? "Unknown class",
      classById, studentById,
      studentName: (id: string) => { const s = studentById.get(id); return s ? `${s.firstName} ${s.lastName}` : "Unknown student"; },
      studentsIn: (classId: string) => data.students.filter((s) => s.currentClassId === classId).sort((a, b) => a.lastName.localeCompare(b.lastName)),
      subjectsFor: (classId: string) => data.assignments.filter((a) => a.classId === classId).map((a) => a.subject),
    };
  }, [data]);
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}
