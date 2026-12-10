import Link from "next/link";
import type { LijstItem } from "@/lib/formulieren";
import { datumTijd } from "@/lib/format";
import { StatusBadge } from "./StatusBadge";

export function FormulierLijst({ items, basis, leeg }: { items: LijstItem[]; basis: string; leeg: string }) {
  if (items.length === 0) return <p className="py-8 text-center text-sm text-slate-500">{leeg}</p>;
  return (
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
      {items.map((f) => (
        <li key={f.id}>
          <Link href={`${basis}/${f.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
            <span>
              <span className="font-medium">{f.naam}</span> <span className="text-slate-500">({f.afkorting})</span>
              {f.aangepast && <span className="ml-2 rounded bg-fuchsia-50 px-1.5 py-0.5 text-xs text-fuchsia-900">aangepast</span>}
            </span>
            <span className="flex items-center gap-3 text-sm text-slate-500">
              <span>Ingediend {datumTijd(f.ingediendOp)}</span>
              <StatusBadge status={f.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
