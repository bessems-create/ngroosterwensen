import type { FormulierDetail } from "@/lib/formulieren";
import { datumTijd, jaNee } from "@/lib/format";
import { formatFte } from "@/lib/wtf";
import { StatusBadge } from "./StatusBadge";

/** Alle gegevens van een formulier als definitielijst (alleen-lezen). */
export function Gegevens({ f }: { f: FormulierDetail }) {
  const rijen: [string, React.ReactNode][] = [
    ["Naam", f.naam],
    ["Afkorting", f.afkorting],
    ["E-mail", f.email],
    ["Status", <StatusBadge key="s" status={f.status} />],
    ["Ingediend op", datumTijd(f.ingediendOp)],
    ["Huidige WTF", `${formatFte(f.huidigeWtf)} FTE`],
    ["Gewenste WTF", f.gewensteWtf == null ? "Niet ingevuld" : `${formatFte(f.gewensteWtf)} FTE`],
    ["Verlof", f.verlof == null ? "Niet ingevuld (telt als 0)" : `${formatFte(f.verlof)} FTE`],
    ["Inzetbaarheid", `${formatFte(f.inzetbaarheid)} FTE`],
    ["Dagdelen / dagen / vakjes", f.wtfRij ? `${f.wtfRij.dagdelen} / ${f.wtfRij.dagen} / ${f.wtfRij.vakjes}` : "Onbekend"],
    ["Leeftijd kind(eren)", f.leeftijdKinderen ?? "–"],
    ["Kind(eren) op Cals", jaNee(f.kinderenOpCals) + (f.kinderenOpCals && f.klassenKinderen ? ` (klas: ${f.klassenKinderen})` : "")],
  ];
  if (f.verwerktOp) rijen.push(["Verwerkt", `${datumTijd(f.verwerktOp)} door ${f.verwerktDoor ?? "onbekend"}`]);
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rijen.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-slate-100 py-1">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="text-sm font-medium text-slate-500">Toelichting</h3>
        <p className="mt-1 whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm">{f.toelichting || "Geen toelichting."}</p>
      </div>
    </div>
  );
}

export function FeedbackLijst({ f }: { f: FormulierDetail }) {
  if (f.beoordelingen.length === 0) return <p className="text-sm text-slate-500">Nog geen feedback.</p>;
  return (
    <ol className="space-y-3">
      {f.beoordelingen.map((b, i) => (
        <li key={i} className="rounded-md border border-slate-200 bg-white p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <StatusBadge status={b.besluit} />
            <span>{b.auteur}</span>
            <span>· {datumTijd(b.op)}</span>
            {i === 0 && <span className="font-medium text-slate-700">· meest recent</span>}
          </div>
          {b.feedback && <p className="mt-2 whitespace-pre-wrap">{b.feedback}</p>}
        </li>
      ))}
    </ol>
  );
}

export function Kaart({ titel, children, className = "" }: { titel?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 ${className}`}>
      {titel && <h2 className="mb-4 text-lg font-semibold">{titel}</h2>}
      {children}
    </section>
  );
}
