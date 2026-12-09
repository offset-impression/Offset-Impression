const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
});

/** 9 Dec 2026 (Karachi time). */
export function formatDate(value: string | null | undefined) {
  return value ? dateFmt.format(new Date(value)) : "—";
}

/** 9 Dec 2026, 14:05 (Karachi time). */
export function formatDateTime(value: string | null | undefined) {
  return value ? dateTimeFmt.format(new Date(value)) : "—";
}

/** "under_review" → "Under review" */
export function humanize(value: string) {
  const s = value.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Today's date in Karachi as YYYY-MM-DD. */
export function todayInKarachi() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
}
