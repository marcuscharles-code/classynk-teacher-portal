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
import type { SchoolBrand } from "./schools";
import { clearAuthSession, loadAuthSession, loadLastSchool, saveAuthSession } from "./session";
import type { LoginResponse } from "@/types/auth";

const STORAGE_KEY = "classynk-teacher-portal-v3";

interface MutateOptions {
  success?: string;
  delay?: number;
}

interface PortalContextValue {
  data: PortalData;
  hydrated: boolean;
  signedIn: boolean;
  auth: LoginResponse | null;
  school: SchoolBrand | null;

  mutate: (fn: (d: PortalData) => PortalData, opts?: MutateOptions) => Promise<boolean>;

  resetDemo: () => void;
  signOut: () => void;
  signIn: (session: LoginResponse, school: SchoolBrand) => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortalData>(() => createSeed(new Date()));

  const [auth, setAuth] = useState<LoginResponse | null>(null);
  const [school, setSchool] = useState<SchoolBrand | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const dataRef = useRef(data);
  dataRef.current = data;

  // Load saved portal data and authentication session after hydration.
  useEffect(() => {
    try {
      const rawData = window.localStorage.getItem(STORAGE_KEY);
      if (rawData) setData(JSON.parse(rawData) as PortalData);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }

    const storedSession = loadAuthSession();
    if (storedSession) {
      setAuth(storedSession.response);
      setSchool(storedSession.school);
    } else {
      setSchool(loadLastSchool());
    }
    setHydrated(true);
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

  const signOut = useCallback(() => {
    setAuth(null);
    clearAuthSession();
    toast.success("You have been signed out");
  }, []);

  const signIn = useCallback((session: LoginResponse, school: SchoolBrand) => {
    setAuth(session);
    setSchool(school);
    saveAuthSession({ response: session, school });
  }, []);

  const signedIn = Boolean(auth?.token);

  const value = useMemo(
    () => ({
      data: teacherView(data),
      hydrated,
      signedIn,
      auth,
      school,
      mutate,
      resetDemo,
      signOut,
      signIn,
    }),
    [data, hydrated, signedIn, auth, school, mutate, resetDemo, signOut, signIn],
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
