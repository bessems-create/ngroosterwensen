"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import type { Status } from "@/generated/prisma/enums";
import { STATUS_LABEL } from "@/lib/status";
import { formatFte } from "@/lib/wtf";

export interface TotaalRij {
  userId: string;
  formulierId: string | null;
  naam: string;
  afkorting: string;
  status: Status | null;
  huidigeWtf: number | null;
  gewensteWtf: number | null;
  verlof: number | null;
  inzetbaarheid: number | null;
  vakjes: number;
  per: { 1: number; 2: number; 3: number };
  aangepast: boolean;
}

type Kolom = "naam" | "afkorting" | "huidigeWtf" | "gewensteWtf" | "verlof" | "inzetbaarheid" | "vakjes" | "p1" | "p2" | "p3" | "aangepast" | "status";

const KOLOMMEN: { k: Kolom; label: string; getal?: boolean }[] = [
  { k: "naam", label: "Naam" },
  { k: "afkorting", label: "Afkorting" },
  { k: "huidigeWtf", label: "WTF nu", getal: true },
  { k: "gewensteWtf", label: "WTF wens", getal: true },
  { k: "verlof", label: "Verlof", getal: true },
  { k: "inzetbaarheid", label: "Inzetbaarheid", getal: true },
  { k: "vakjes", label: "Vakjes", getal: true },
  { k: "p1", label: "Prio 1", getal: true },
  { k: "p2", label: "Prio 2", getal: true },
  { k: "p3", label: "Prio 3", getal: true },
  { k: "aangepast", label: "Aangepast" },
  { k: "status", label: "Status" },
];

const STATUS_VOLGORDE: (Status | "GEEN")[] = ["GEEN", "CONCEPT", "INGEDIEND", "IN_BEHANDELING", "GOEDGEKEURD", "AFGEWEZEN", "VERWERKT"];

function waarde(r: TotaalRij, k: Kolom): string | number {
  switch (k) {
    case "p1": return r.per[1];
    case "p2": return r.per[2];
    case "p3": return r.per[3];
    case "aangepast": return r.aangepast ? 1 : 0;
    case "status": return STATUS_VOLGORDE.indexOf(r.status ?? "GEEN");
    default: return (r[k] as string | number | null) ?? -1;
  }
}

export function TotaalTabel({ rijen }: { rijen: (TotaalRij & { ingediendOp: string | null; verwerktOp: string | null })[] }) {
  const [sort, setSort] = useState<{ k: Kolom; op: boolean }>({ k: "naam", op: true });
  const [filter, setFilter] = useState<string>("ALLE");

  const zichtbaar = useMemo(() => {
    const gefilterd = rijen.filter((r) => filter === "ALLE" || (filter === "GEEN" ? r.status == null : r.status === filter));
    return [...gefilterd].sort((a, b) => {
      const x = waarde(a, sort.k), y = waarde(b, sort.k);
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "nl");
      return sort.op ? c : -c;
    });
  }, [rijen, sort, filter]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="statusfilter" className="text-sm font-medium">Filter op status</label>
        <select id="statusfilter" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm">
          <option value="ALLE">Alle ({rijen.length})</option>
          <option value="GEEN">Niet ingediend</option>
          {(Object.keys(STATUS_LABEL) as Status[]).filter((s) => s !== "CONCEPT").map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
        <span className="text-sm text-slate-500">{zichtbaar.length} rij(en)</span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr>
              {KOLOMMEN.map((c) => {
                const actief = sort.k === c.k;
                return (
                  <th key={c.k} scope="col" aria-sort={actief ? (sort.op ? "ascending" : "descending") : "none"} className={`whitespace-nowrap px-3 py-2 font-medium ${c.getal ? "text-right" : ""}`}>
                    <button type="button" onClick={() => setSort({ k: c.k, op: actief ? !sort.op : true })} className="inline-flex items-center gap-1 hover:underline">
                      {c.label}
                      <span aria-hidden="true" className="text-slate-400">{actief ? (sort.op ? "▲" : "▼") : "↕"}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {zichtbaar.map((r) => (
              <tr key={r.userId} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-3 py-2">
                  {r.formulierId ? <Link href={`/roostermaker/${r.formulierId}`} className="font-medium text-sky-800 hover:underline">{r.naam}</Link> : r.naam}
                </td>
                <td className="px-3 py-2">{r.afkorting}</td>
                <td className="px-3 py-2 text-right">{formatFte(r.huidigeWtf)}</td>
                <td className="px-3 py-2 text-right">{formatFte(r.gewensteWtf)}</td>
                <td className="px-3 py-2 text-right">{formatFte(r.verlof)}</td>
                <td className="px-3 py-2 text-right">{formatFte(r.inzetbaarheid)}</td>
                <td className="px-3 py-2 text-right">{r.status ? r.vakjes : ""}</td>
                <td className="px-3 py-2 text-right">{r.status ? r.per[1] : ""}</td>
                <td className="px-3 py-2 text-right">{r.status ? r.per[2] : ""}</td>
                <td className="px-3 py-2 text-right">{r.status ? r.per[3] : ""}</td>
                <td className="px-3 py-2">{r.status ? (r.aangepast ? "Ja" : "Nee") : ""}</td>
                <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
