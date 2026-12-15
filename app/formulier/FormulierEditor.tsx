"use client";

import { useState, useTransition } from "react";
import { Legenda, RoosterRaster } from "@/components/RoosterRaster";
import { magKlikken, telVakjes, volgendePrioriteit, type Rooster } from "@/lib/rooster";
import { controleerIndienen, heeftFouten, MAX_KORT, MAX_TOELICHTING, type Fouten } from "@/lib/validatie";
import { berekenInzetbaarheid, formatFte, VERLOF_OPTIES, WTF_OPTIES, zoekWtfRij } from "@/lib/wtf";
import { indienActie, opslaanActie } from "./actions";

interface Begin {
  huidigeWtf: number | null;
  gewensteWtf: number | null;
  verlof: number | null;
  leeftijdKinderen: string;
  kinderenOpCals: boolean | null;
  klassenKinderen: string;
  toelichting: string;
  rooster: Rooster;
}

const invoerKlasse = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 aria-[invalid=true]:border-red-500";

function Fout({ id, tekst }: { id: string; tekst?: string }) {
  if (!tekst) return null;
  return <p id={id} className="mt-1 text-sm text-red-700">{tekst}</p>;
}

export function FormulierEditor({ persoon, begin }: { persoon: { naam: string; afkorting: string; email: string }; begin: Begin }) {
  const [v, setV] = useState(begin);
  const [fouten, setFouten] = useState<Fouten>({});
  const [melding, setMelding] = useState<{ soort: "ok" | "fout"; tekst: string } | null>(null);
  const [limietMelding, setLimietMelding] = useState<string | null>(null);
  const [bezig, start] = useTransition();

  const inzet = berekenInzetbaarheid(v.huidigeWtf, v.verlof);
  const rij = zoekWtfRij(inzet);
  const max = rij?.vakjes ?? null;
  const telling = telVakjes(v.rooster);
  const over = max == null ? null : max - telling.totaal;

  function zet<K extends keyof Begin>(k: K, waarde: Begin[K]) {
    setV((x) => ({ ...x, [k]: waarde }));
    setFouten((f) => ({ ...f, [k]: undefined }));
  }

  function klik(i: number) {
    if (!magKlikken(v.rooster, i, max)) {
      setLimietMelding(
        max == null
          ? "Kies eerst je huidige werktijdfactor (en eventueel verlof); daarmee wordt bepaald hoeveel vakjes je mag invullen."
          : `Je hebt al ${max} vakjes ingevuld; meer mag niet. Maak eerst een ander vakje leeg.`,
      );
      return;
    }
    setLimietMelding(null);
    const nieuw = [...v.rooster] as Rooster;
    nieuw[i] = volgendePrioriteit(nieuw[i]);
    zet("rooster", nieuw);
  }

  function invoer() {
    return {
      huidigeWtf: v.huidigeWtf,
      gewensteWtf: v.gewensteWtf,
      verlof: v.verlof,
      leeftijdKinderen: v.leeftijdKinderen,
      kinderenOpCals: v.kinderenOpCals,
      klassenKinderen: v.kinderenOpCals ? v.klassenKinderen : "",
      toelichting: v.toelichting,
      rooster: v.rooster,
    };
  }

  function verstuur(soort: "opslaan" | "indienen") {
    setMelding(null);
    if (soort === "indienen") {
      const lokaal = controleerIndienen({
        ...invoer(),
        leeftijdKinderen: v.leeftijdKinderen || null,
        klassenKinderen: v.klassenKinderen || null,
        toelichting: v.toelichting || null,
      });
      if (heeftFouten(lokaal)) {
        setFouten(lokaal);
        setMelding({ soort: "fout", tekst: "Het formulier is nog niet compleet. Bekijk de rood gemarkeerde velden." });
        return;
      }
    }
    start(async () => {
      const r = soort === "opslaan" ? await opslaanActie(invoer()) : await indienActie(invoer());
      if (r.ok) {
        setFouten({});
        setMelding({ soort: "ok", tekst: r.melding ?? "Opgeslagen." });
      } else {
        setFouten(r.fouten ?? {});
        setMelding({ soort: "fout", tekst: r.fout });
      }
    });
  }

  const wtfSelect = (
    veld: "huidigeWtf" | "gewensteWtf" | "verlof",
    label: string,
    opties: readonly number[],
    optioneel = false,
  ) => (
    <div>
      <label htmlFor={veld} className="block text-sm font-medium">
        {label}
        {optioneel && <span className="font-normal text-slate-500"> (optioneel)</span>}
      </label>
      <div className="flex items-center gap-2">
        <select
          id={veld}
          value={v[veld] ?? ""}
          onChange={(e) => zet(veld, e.target.value === "" ? null : Number(e.target.value))}
          aria-invalid={!!fouten[veld]}
          aria-describedby={fouten[veld] ? `${veld}-fout` : undefined}
          className={invoerKlasse}
        >
          <option value="">{optioneel ? "Niet ingevuld" : "Kies…"}</option>
          {opties.map((o) => (
            <option key={o} value={o}>{formatFte(o)}</option>
          ))}
        </select>
        <span className="mt-1 text-sm text-slate-500">FTE</span>
      </div>
      <Fout id={`${veld}-fout`} tekst={fouten[veld]} />
    </div>
  );

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        verstuur("indienen");
      }}
      noValidate
    >
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold">Persoonsgegevens</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div><dt className="text-slate-500">Naam</dt><dd className="font-medium">{persoon.naam}</dd></div>
          <div><dt className="text-slate-500">Afkorting</dt><dd className="font-medium">{persoon.afkorting}</dd></div>
          <div><dt className="text-slate-500">E-mail</dt><dd className="break-all font-medium">{persoon.email}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-slate-500">Klopt er iets niet? Neem contact op met de roostermaker.</p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold">Werktijdfactor</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {wtfSelect("huidigeWtf", "Huidige werktijdfactor", WTF_OPTIES)}
          {wtfSelect("gewensteWtf", "Gewenste werktijdfactor", WTF_OPTIES, true)}
          {wtfSelect("verlof", "Hoeveel verlof neem je op?", VERLOF_OPTIES, true)}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-live="polite">
          <Stat label="Inzetbaarheid" waarde={inzet == null ? "–" : `${formatFte(inzet)} FTE`} />
          <Stat label="Beschikbare dagdelen" waarde={rij ? String(rij.dagdelen) : "–"} />
          <Stat label="Beschikbare dagen" waarde={rij ? String(rij.dagen) : "–"} />
          <Stat label="Vakjes invullen" waarde={rij ? String(rij.vakjes) : "–"} />
        </div>
        {inzet != null && !rij && (
          <p className="mt-3 text-sm text-red-700">
            Je inzetbaarheid is {formatFte(inzet)} FTE. Die moet minstens 0,1 FTE zijn; controleer je werktijdfactor en verlof.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-2 text-lg font-semibold">Rooster</h2>
        <p className="mb-4 text-sm text-slate-600">
          Vul in onderstaande tabel het aantal vakjes in dat je mag invullen. Klik op een vakje om de prioriteit te kiezen
          (1 → 2 → 3 → leeg). Geef de prioriteiten aan op basis van de toelichting in de brief.
        </p>
        <Legenda />

        <div className="my-4 flex flex-wrap gap-2 text-sm" aria-live="polite">
          <span className={`rounded-md px-3 py-1 font-medium ${over == null ? "bg-slate-100 text-slate-600" : over < 0 ? "bg-red-100 text-red-800" : over === 0 ? "bg-slate-100 text-slate-800" : "bg-emerald-100 text-emerald-900"}`}>
            Aantal over: {over == null ? "–" : over}
            {max != null && <span className="font-normal"> van {max}</span>}
          </span>
          <span className="rounded-md bg-slate-100 px-3 py-1">Prioriteit 1: {telling.per[1]}</span>
          <span className="rounded-md bg-slate-100 px-3 py-1">Prioriteit 2: {telling.per[2]}</span>
          <span className="rounded-md bg-slate-100 px-3 py-1">Prioriteit 3: {telling.per[3]}</span>
        </div>

        <RoosterRaster titel="Jouw voorkeuren" rooster={v.rooster} onKlik={klik} magVullen={over != null && over > 0} />
        {limietMelding && <p role="status" className="mt-2 text-sm text-amber-800">{limietMelding}</p>}
        <Fout id="rooster-fout" tekst={fouten.rooster} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold">Kinderen</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="leeftijdKinderen" className="block text-sm font-medium">Leeftijd kind(eren)</label>
            <input id="leeftijdKinderen" value={v.leeftijdKinderen} maxLength={MAX_KORT}
              onChange={(e) => zet("leeftijdKinderen", e.target.value)} className={invoerKlasse} placeholder="Bijvoorbeeld: 4, 7" />
            <p className="mt-1 text-xs text-slate-500">Bij meerdere kinderen de leeftijden scheiden met een komma. Laat leeg als dit niet van toepassing is.</p>
          </div>
          <fieldset aria-invalid={!!fouten.kinderenOpCals}>
            <legend className="block text-sm font-medium">Kind(eren) op het Cals College?</legend>
            <div className="mt-2 flex gap-6">
              {[{ w: true, l: "Ja" }, { w: false, l: "Nee" }].map(({ w, l }) => (
                <label key={l} className="flex items-center gap-2">
                  <input type="radio" name="kinderenOpCals" checked={v.kinderenOpCals === w} onChange={() => zet("kinderenOpCals", w)} />
                  {l}
                </label>
              ))}
            </div>
            <Fout id="kinderenOpCals-fout" tekst={fouten.kinderenOpCals} />
            {v.kinderenOpCals && (
              <div className="mt-3">
                <label htmlFor="klassenKinderen" className="block text-sm font-medium">Klas(sen) <span className="font-normal text-slate-500">(optioneel)</span></label>
                <input id="klassenKinderen" value={v.klassenKinderen} maxLength={MAX_KORT}
                  onChange={(e) => zet("klassenKinderen", e.target.value)} className={invoerKlasse} placeholder="Bijvoorbeeld: 2B" />
                <p className="mt-1 text-xs text-slate-500">Alleen de klas, geen namen.</p>
              </div>
            )}
          </fieldset>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <label htmlFor="toelichting" className="mb-2 block text-lg font-semibold">Toelichting</label>
        <textarea id="toelichting" rows={6} maxLength={MAX_TOELICHTING} value={v.toelichting}
          onChange={(e) => zet("toelichting", e.target.value)} className={invoerKlasse} />
        <p className="mt-1 text-xs text-slate-500">
          {v.toelichting.length}/{MAX_TOELICHTING} tekens. Deel alleen wat nodig is voor je roosterwensen; medische details zijn niet nodig.
        </p>
        <Fout id="toelichting-fout" tekst={fouten.toelichting} />
      </section>

      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        {melding && (
          <p role={melding.soort === "fout" ? "alert" : "status"}
            className={`mb-3 rounded-md px-3 py-2 text-sm ${melding.soort === "fout" ? "border border-red-200 bg-red-50 text-red-800" : "border border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
            {melding.tekst}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={bezig} onClick={() => verstuur("opslaan")}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-50 disabled:opacity-60">
            Opslaan als concept
          </button>
          <button type="submit" disabled={bezig}
            className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-60">
            {bezig ? "Bezig…" : "Indienen"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Stat({ label, waarde }: { label: string; waarde: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-lg font-semibold">{waarde}</div>
    </div>
  );
}
