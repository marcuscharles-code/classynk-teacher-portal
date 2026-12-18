export function toISODate(d: Date): string {
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, "0"); const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export function addDays(d: Date, n: number): Date { const c = new Date(d); c.setDate(c.getDate() + n); return c; }
export function isSchoolDay(d: Date): boolean { const w = d.getDay(); return w !== 0 && w !== 6; }
export function attendanceKey(classId: string, date: string): string { return `${classId}|${date}`; }
export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
export function fmtDateTime(iso: string): string {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "Not scheduled";
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
export function naira(n: number): string {
  return "₦" + n.toLocaleString("en-NG", { maximumFractionDigits: 0 });
}
export function fmtTimeSpent(seconds?: number): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "Not available";
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${minutes} min${remainder ? ` ${remainder} sec` : ""}`;
}
export function toLocalInput(iso: string): string {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "";
  const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
