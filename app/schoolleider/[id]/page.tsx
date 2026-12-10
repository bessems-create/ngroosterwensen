import Link from "next/link";
import { notFound } from "next/navigation";
import { FeedbackLijst, Gegevens, Kaart } from "@/components/Gegevens";
import { Kop } from "@/components/Kop";
import { StatusBadge } from "@/components/StatusBadge";
import { vereisPagina } from "@/lib/auth";
import { Geweigerd, NietGevonden } from "@/lib/fouten";
import { haalFormulier } from "@/lib/formulieren";
import { schoolleiderMagAanpassen } from "@/lib/status";
import { BeoordelingPaneel } from "./BeoordelingPaneel";
import { RoosterAanpasser } from "./RoosterAanpasser";

export const dynamic = "force-dynamic";

export default async function SchoolleiderDetail({ params }: { params: Promise<{ id: string }> }) {
  const g = await vereisPagina("SCHOOLLEIDER");
  const { id } = await params;
  const f = await haalFormulier(g, id).catch((e) => {
    if (e instanceof NietGevonden || e instanceof Geweigerd) notFound();
    throw e;
  });
  const bewerkbaar = schoolleiderMagAanpassen(f.status);
  return (
    <>
      <Kop gebruiker={g} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <Link href="/schoolleider" className="text-sm text-slate-600 hover:underline">← Terug naar overzicht</Link>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">{f.naam} <span className="text-slate-500">({f.afkorting})</span></h1>
          <div className="flex items-center gap-3">
            <a href={`/export/formulier/${f.id}`} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">Download CSV</a>
            <StatusBadge status={f.status} />
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-6">
            <Kaart titel="Rooster">
              <RoosterAanpasser
                id={f.id}
                origineel={f.origineel}
                aangepast={f.aangepast}
                max={f.wtfRij?.vakjes ?? null}
                bewerkbaar={bewerkbaar}
                aangepastInfo={f.aangepastOp ? { door: f.aangepastDoor, op: f.aangepastOp.toISOString() } : null}
              />
            </Kaart>
            <Kaart titel="Gegevens">
              <Gegevens f={f} />
            </Kaart>
          </div>
          <div className="space-y-6">
            <Kaart titel="Beoordeling">
              {f.status === "VERWERKT" ? (
                <p className="text-sm text-slate-600">Dit formulier is verwerkt door de roostermaker en kan niet meer worden beoordeeld.</p>
              ) : (
                <BeoordelingPaneel id={f.id} status={f.status} />
              )}
            </Kaart>
            <Kaart titel="Feedbackhistorie">
              <FeedbackLijst f={f} />
            </Kaart>
          </div>
        </div>
      </main>
    </>
  );
}
