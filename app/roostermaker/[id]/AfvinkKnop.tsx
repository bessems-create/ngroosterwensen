"use client";

import { useState, useTransition } from "react";
import { afvinkActie, ongedaanActie } from "../actions";

export function AfvinkKnop({ id, kanAfvinken, kanOngedaan }: { id: string; kanAfvinken: boolean; kanOngedaan: boolean }) {
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);
  const [bezig, start] = useTransition();
  const doe = (fn: (id: string) => ReturnType<typeof afvinkActie>) =>
    start(async () => {
      const r = await fn(id);
      setMelding({ ok: r.ok, tekst: r.ok ? (r.melding ?? "Opgeslagen.") : r.fout });
    });
  return (
    <div className="space-y-2">
      {kanAfvinken && (
        <button type="button" disabled={bezig} onClick={() => doe(afvinkActie)}
          className="rounded-md bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-60">
          ✓ Afvinken als verwerkt
        </button>
      )}
      {kanOngedaan && (
        <button type="button" disabled={bezig} onClick={() => doe(ongedaanActie)}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-60">
          Afvinken ongedaan maken
        </button>
      )}
      {melding && <p role={melding.ok ? "status" : "alert"} className={`text-sm ${melding.ok ? "text-emerald-800" : "text-red-700"}`}>{melding.tekst}</p>}
    </div>
  );
}
