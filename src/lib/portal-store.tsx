import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { toast } from "sonner";
import { createSeed } from "./mock-data";
import { teacherView } from "./class-access";
import type { PortalData } from "./types";
import type { LoginResponse } from "@/types/auth";

const STORAGE_KEY = "classynk-teacher-portal-v3";
const AUTH_STORAGE_KEY = "classynk-teacher-auth";

interface MutateOptions {
  success?: string;
  delay?: number;
}

interface PortalContextValue {
  data: PortalData;
  hydrated: boolean;
  signedIn: boolean;
  auth: LoginResponse | null;

  mutate: (fn: (d: PortalData) => PortalData, opts?: MutateOptions) => Promise<boolean>;

  resetDemo: () => void;
  signOut: () => void;
  signIn: (session: LoginResponse) => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortalData>(() => createSeed(new Date()));

  const [auth, setAuth] = useState<LoginResponse | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const dataRef = useRef(data);
  dataRef.current = data;

  // Load saved portal data and authentication session
  useEffect(() => {
    try {
      const rawData = window.localStorage.getItem(STORAGE_KEY);

      if (rawData) {
        setData(JSON.parse(rawData) as PortalData);
      }

      const rawAuth = window.localStorage.getItem(AUTH_STORAGE_KEY);

      if (rawAuth) {
        setAuth(JSON.parse(rawAuth) as LoginResponse);
      }
    } catch (error) {
      console.error("Session hydration error:", error);
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist portal data
  useEffect(() => {
    if (!hydrated) return;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage unavailable
    }
  }, [data, hydrated]);

  // Mock dashboard mutations (to be replaced with APIs)
  const mutate = useCallback(async (fn: (d: PortalData) => PortalData, opts?: MutateOptions) => {
    await new Promise((resolve) => setTimeout(resolve, opts?.delay ?? 600));

    try {
      const next = fn(structuredClone(dataRef.current));

      dataRef.current = next;
      setData(next);

      if (opts?.success) {
        toast.success(opts.success);
      }

      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong. Please try again.",
      );

      return false;
    }
  }, []);

  const resetDemo = useCallback(() => {
    const seed = createSeed(new Date());

    setData(seed);
    toast.success("Demo data has been reset");
  }, []);

  // Clear authentication
  const signOut = useCallback(() => {
    setAuth(null);

    window.localStorage.removeItem(AUTH_STORAGE_KEY);

    toast.success("You have been signed out");
  }, []);

  // Save real backend authentication
  const signIn = useCallback((session: LoginResponse) => {
    setAuth(session);

    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  }, []);

  const signedIn = Boolean(auth?.token);

  const value = useMemo(
    () => ({
      data: teacherView(data),
      hydrated,
      signedIn,
      auth,
      mutate,
      resetDemo,
      signOut,
      signIn,
    }),
    [data, hydrated, signedIn, auth, mutate, resetDemo, signOut, signIn],
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);

  if (!ctx) {
    throw new Error("usePortal must be used inside PortalProvider");
  }

  return ctx;
}

export function useLookups() {
  const { data } = usePortal();

  return useMemo(() => {
    const classById = new Map(data.classes.map((c) => [c._id, c]));

    const studentById = new Map(data.students.map((s) => [s._id, s]));

    return {
      className: (id: string) => classById.get(id)?.displayName ?? "Unknown class",

      classById,
      studentById,

      studentName: (id: string) => {
        const student = studentById.get(id);

        return student ? `${student.firstName} ${student.lastName}` : "Unknown student";
      },

      studentsIn: (classId: string) =>
        data.students
          .filter((s) => s.currentClassId === classId)
          .sort((a, b) => a.lastName.localeCompare(b.lastName)),

      subjectsFor: (classId: string) =>
        data.assignments.filter((a) => a.classId === classId).map((a) => a.subject),
    };
  }, [data]);
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}
