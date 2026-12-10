"use client";

import { useState, useTransition } from "react";
import { Legenda, RoosterRaster } from "@/components/RoosterRaster";
import { datumTijd } from "@/lib/format";
import { celCode, magKlikken, telVakjes, verschillen, volgendePrioriteit, zelfdeRooster, type Rooster } from "@/lib/rooster";
import { aanpassingActie, terugzettenActie } from "../actions";

interface Props {
  id: string;
  origineel: Rooster;
  aangepast: Rooster | null;
  max: number | null;
  bewerkbaar: boolean;
  aangepastInfo: { door: string | null; op: string } | null;
}

export function RoosterAanpasser({ id, origineel, aangepast, max, bewerkbaar, aangepastInfo }: Props) {
  const [werk, setWerk] = useState<Rooster>(aangepast ?? origineel);
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);
  const [bezig, start] = useTransition();

  const opgeslagen = aangepast ?? origineel;
  const nietOpgeslagen = !zelfdeRooster(werk, opgeslagen);
  const diff = verschillen(origineel, werk);
  const telling = telVakjes(werk);
  const over = max == null ? null : max - telling.totaal;

  function klik(i: number) {
    if (!magKlikken(werk, i, max)) {
      setMelding({ ok: false, tekst: `De limiet van ${max ?? 0} vakjes is bereikt. Maak eerst een ander vakje leeg.` });
      return;
    }
    setMelding(null);
    const n = [...werk] as Rooster;
    n[i] = volgendePrioriteit(n[i]);
    setWerk(n);
  }

  function celTerug(i: number) {
    const n = [...werk] as Rooster;
    n[i] = origineel[i];
    if (telVakjes(n).totaal > (max ?? 0)) {
      setMelding({ ok: false, tekst: "Terugzetten zou de limiet overschrijden. Maak eerst een ander vakje leeg." });
      return;
    }
    setWerk(n);
  }

  function opslaan() {
    start(async () => {
      const r = await aanpassingActie(id, werk);
      setMelding({ ok: r.ok, tekst: r.ok ? (r.melding ?? "Opgeslagen.") : r.fout });
    });
  }

  function allesTerug() {
    start(async () => {
      const r = await terugzettenActie(id);
      if (r.ok) setWerk(origineel);
      setMelding({ ok: r.ok, tekst: r.ok ? (r.melding ?? "Teruggezet.") : r.fout });
    });
  }

  return (
    <div className="space-y-4">
      <Legenda metGewijzigd />
      <div className="grid gap-6 xl:grid-cols-2">
        <RoosterRaster titel="Origineel (voorkeuren medewerker)" rooster={origineel} />
        <div>
          <RoosterRaster
            titel={bewerkbaar ? "Aangepaste versie (klik om te wijzigen)" : "Aangepaste versie"}
            rooster={werk}
            gewijzigd={diff}
            onKlik={bewerkbaar ? klik : undefined}
            magVullen={over != null && over > 0}
          />
          {aangepastInfo && (
            <p className="mt-1 text-xs text-slate-500">Laatst aangepast door {aangepastInfo.door ?? "onbekend"} op {datumTijd(aangepastInfo.op)}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-sm" aria-live="polite">
        <span className={`rounded-md px-3 py-1 font-medium ${over != null && over < 0 ? "bg-red-100 text-red-800" : "bg-slate-100"}`}>
          Aantal over: {over ?? "–"}{max != null && <span className="font-normal"> van {max}</span>}
        </span>
        <span className="rounded-md bg-slate-100 px-3 py-1">Prioriteit 1: {telling.per[1]}</span>
        <span className="rounded-md bg-slate-100 px-3 py-1">Prioriteit 2: {telling.per[2]}</span>
        <span className="rounded-md bg-slate-100 px-3 py-1">Prioriteit 3: {telling.per[3]}</span>
      </div>

      {diff.size > 0 && (
        <div className="text-sm">
          <h3 className="font-medium">Wijzigingen ten opzichte van het origineel ({diff.size})</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {[...diff].map((i) => (
              <li key={i} className="flex items-center gap-2 rounded bg-fuchsia-50 px-2 py-1 text-fuchsia-900">
                {celCode(i)}: {origineel[i] || "leeg"} → {werk[i] || "leeg"}
                {bewerkbaar && (
                  <button type="button" onClick={() => celTerug(i)} className="rounded border border-fuchsia-300 bg-white px-1.5 text-xs hover:bg-fuchsia-100"
                    aria-label={`${celCode(i)} terugzetten naar origineel`}>
                    terugzetten
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {bewerkbaar && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={bezig || !nietOpgeslagen} onClick={opslaan}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50">
            Aanpassing opslaan
          </button>
          <button type="button" disabled={bezig || (!aangepast && !nietOpgeslagen)} onClick={allesTerug}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">
            Alles terugzetten naar origineel
          </button>
          {nietOpgeslagen && <span className="text-sm text-amber-800">Er zijn niet-opgeslagen wijzigingen.</span>}
        </div>
      )}
      {melding && <p role={melding.ok ? "status" : "alert"} className={`text-sm ${melding.ok ? "text-emerald-800" : "text-red-700"}`}>{melding.tekst}</p>}
    </div>
  );
}
