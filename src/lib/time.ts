// Every date shown or compared is in Manila time, whatever the device says.
const zone = "Asia/Manila";

export const formatWhen = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", { timeZone: zone, weekday: "short", month: "short", day: "numeric" }).format(new Date(iso));

export const weekday = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "long" }).format(new Date(iso));

/** yyyy-mm-dd in Manila. */
export const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(iso));

/** The given Manila day at the given hour, as an ISO string. */
export const atHour = (day: string, hour: number) => `${day}T${String(hour).padStart(2, "0")}:00:00+08:00`;
