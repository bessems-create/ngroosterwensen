import type { Status } from "@/generated/prisma/enums";
import { STATUS_LABEL } from "@/lib/status";

const KLEUR: Record<Status, string> = {
  CONCEPT: "bg-slate-100 text-slate-700 border-slate-300",
  INGEDIEND: "bg-sky-50 text-sky-800 border-sky-200",
  IN_BEHANDELING: "bg-amber-50 text-amber-900 border-amber-200",
  GOEDGEKEURD: "bg-emerald-50 text-emerald-800 border-emerald-200",
  AFGEWEZEN: "bg-red-50 text-red-800 border-red-200",
  VERWERKT: "bg-violet-50 text-violet-800 border-violet-200",
};

export function StatusBadge({ status }: { status: Status | null }) {
  if (!status) return <span className="inline-block rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-500">Niet ingediend</span>;
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${KLEUR[status]}`}>{STATUS_LABEL[status]}</span>;
}
