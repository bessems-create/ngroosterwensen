"use client";

import { useState, useTransition } from "react";
import { intrekActie } from "./actions";

export function IntrekKnop() {
  const [bevestigen, setBevestigen] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, start] = useTransition();

  if (!bevestigen) {
    return (
      <button type="button" onClick={() => setBevestigen(true)} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
        Formulier intrekken
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
      <p>Weet je het zeker? Je formulier gaat terug naar concept. Een eventuele aanpassing van de schoolleider vervalt; de feedback blijft zichtbaar.</p>
      <div className="flex gap-2">
        <button type="button" disabled={bezig}
          onClick={() => start(async () => { const r = await intrekActie(); if (!r.ok) setFout(r.fout); })}
          className="rounded-md bg-amber-700 px-3 py-1.5 font-medium text-white hover:bg-amber-800 disabled:opacity-60">
          {bezig ? "Bezig…" : "Ja, intrekken"}
        </button>
        <button type="button" onClick={() => setBevestigen(false)} className="rounded-md border border-slate-300 bg-white px-3 py-1.5">Annuleren</button>
      </div>
      {fout && <p role="alert" className="text-red-700">{fout}</p>}
    </div>
  );
}
