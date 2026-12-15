const SESSION_KEY = "classynk-teacher-portal-session";

export { SESSION_KEY };

/** Whether the teacher is currently signed in. Defaults to signed in on a fresh browser. */
export function loadSession(): boolean {
  try {
    return window.localStorage.getItem(SESSION_KEY) !== "false";
  } catch {
    return true;
  }
}

export function saveSession(signedIn: boolean): void {
  try {
    window.localStorage.setItem(SESSION_KEY, signedIn ? "true" : "false");
  } catch {
    /* storage unavailable: the session stays in memory for this visit */
  }
}
