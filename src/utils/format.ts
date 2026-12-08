import { format, parseISO } from "date-fns";

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export const toISODate = (d: Date) => format(d, "yyyy-MM-dd");
export const fmtDate = (iso: string, f = "d MMM yyyy") => format(parseISO(iso), f);
export const fmtTime = (iso: string) => format(parseISO(iso), "h:mm a");
export const fmtDateTime = (iso: string) => format(parseISO(iso), "d MMM, h:mm a");

export function datesBetween(start: string, end: string): string[] {
  const out: string[] = [];
  const s = parseISO(start);
  const e = parseISO(end);
  for (let d = s; d <= e; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))
    out.push(toISODate(d));
  return out;
}

let counter = 0;
/** Client-side id for optimistic/mock records; the API assigns real ids. */
export const tempId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}`;
