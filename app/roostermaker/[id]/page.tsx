import Link from "next/link";
import { notFound } from "next/navigation";
import { FeedbackLijst, Gegevens, Kaart } from "@/components/Gegevens";
import { Kop } from "@/components/Kop";
import { RoosterVergelijking } from "@/components/RoosterVergelijking";
import { StatusBadge } from "@/components/StatusBadge";
import { vereisPagina } from "@/lib/auth";
import { datumTijd } from "@/lib/format";
import { Geweigerd, NietGevonden } from "@/lib/fouten";
import { haalFormulier } from "@/lib/formulieren";
import { magOvergang } from "@/lib/status";
import { AfvinkKnop } from "./AfvinkKnop";

export const dynamic = "force-dynamic";

export default async function RoostermakerDetail({ params }: { params: Promise<{ id: string }> }) {
  const g = await vereisPagina("ROOSTERMAKER");
  const { id } = await params;
  const f = await haalFormulier(g, id).catch((e) => {
    if (e instanceof NietGevonden || e instanceof Geweigerd) notFound();
    throw e;
  });
  const kanAfvinken = magOvergang("afvinken", g.rol, f.status);
  const kanOngedaan = magOvergang("afvinkenOngedaan", g.rol, f.status, f.vorigeStatus);
  return (
    <>
      <Kop gebruiker={g} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <Link href="/roostermaker" className="text-sm text-slate-600 hover:underline">← Terug naar overzicht</Link>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">{f.naam} <span className="text-slate-500">({f.afkorting})</span></h1>
          <div className="flex items-center gap-3">
            <a href={`/export/formulier/${f.id}`} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">Download CSV</a>
            <StatusBadge status={f.status} />
          </div>
        </div>
        <Kaart titel="Verwerking">
          {f.status === "VERWERKT" ? (
            <p className="mb-3 text-sm">Verwerkt door <strong>{f.verwerktDoor}</strong> op {datumTijd(f.verwerktOp)}.</p>
          ) : !kanAfvinken ? (
            <p className="mb-3 text-sm text-slate-600">De schoolleider heeft dit formulier nog niet goedgekeurd of afgewezen. Afvinken kan daarna.</p>
          ) : null}
          <AfvinkKnop id={f.id} kanAfvinken={kanAfvinken} kanOngedaan={kanOngedaan} />
        </Kaart>
        <Kaart titel="Rooster">
          <RoosterVergelijking origineel={f.origineel} aangepast={f.aangepast} aangepastDoor={f.aangepastDoor} aangepastOp={f.aangepastOp} />
        </Kaart>
        <div className="grid gap-6 lg:grid-cols-2">
          <Kaart titel="Gegevens"><Gegevens f={f} /></Kaart>
          <Kaart titel="Feedback van de schoolleider"><FeedbackLijst f={f} /></Kaart>
        </div>
      </main>
    </>
  );
}
