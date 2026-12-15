"use client";

import { useState, useTransition } from "react";
import type { Status } from "@/generated/prisma/enums";
import { MAX_TOELICHTING } from "@/lib/validatie";
import { beoordeelActie } from "../actions";

type Besluit = "IN_BEHANDELING" | "GOEDGEKEURD" | "AFGEWEZEN";

export function BeoordelingPaneel({ id, status }: { id: string; status: Status }) {
  const [feedback, setFeedback] = useState("");
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);
  const [bezig, start] = useTransition();

  function kies(besluit: Besluit) {
    setMelding(null);
    if (besluit === "AFGEWEZEN" && !feedback.trim()) {
      setMelding({ ok: false, tekst: "Geef bij een afwijzing feedback aan de medewerker." });
      return;
    }
    start(async () => {
      const r = await beoordeelActie(id, { besluit, feedback });
      setMelding({ ok: r.ok, tekst: r.ok ? (r.melding ?? "Opgeslagen.") : r.fout });
      if (r.ok) setFeedback("");
    });
  }

  return (
    <div className="space-y-3">
      <label htmlFor="feedback" className="block text-sm font-medium">Feedback aan de medewerker</label>
      <textarea id="feedback" rows={5} maxLength={MAX_TOELICHTING} value={feedback} onChange={(e) => setFeedback(e.target.value)}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      <p className="text-xs text-slate-500">De medewerker ziet deze feedback op het eigen formulier, met jouw naam en de datum, en krijgt een mail met de nieuwe status en de feedback.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={bezig} onClick={() => kies("IN_BEHANDELING")}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-60">
          {status === "IN_BEHANDELING" ? "Opslaan (in behandeling)" : "In behandeling"}
        </button>
        <button type="button" disabled={bezig} onClick={() => kies("GOEDGEKEURD")}
          className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60">
          Goedkeuren
        </button>
        <button type="button" disabled={bezig} onClick={() => kies("AFGEWEZEN")}
          className="rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60">
          Afwijzen
        </button>
      </div>
      {melding && (
        <p role={melding.ok ? "status" : "alert"} className={`text-sm ${melding.ok ? "text-emerald-800" : "text-red-700"}`}>{melding.tekst}</p>
      )}
    </div>
  );
}
