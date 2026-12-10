const DT = new Intl.DateTimeFormat("nl-NL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Amsterdam",
});

export function datumTijd(d: Date | string | null | undefined): string {
  if (!d) return "";
  return DT.format(typeof d === "string" ? new Date(d) : d);
}

export function jaNee(b: boolean | null | undefined): string {
  return b == null ? "" : b ? "Ja" : "Nee";
}
