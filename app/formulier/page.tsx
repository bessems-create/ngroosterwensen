import { Kop } from "@/components/Kop";
import { FeedbackLijst, Gegevens, Kaart } from "@/components/Gegevens";
import { RoosterVergelijking } from "@/components/RoosterVergelijking";
import { StatusBadge } from "@/components/StatusBadge";
import { vereisPagina } from "@/lib/auth";
import { SCHOOLJAAR } from "@/lib/config";
import { haalEigenFormulier } from "@/lib/formulieren";
import { FormulierEditor } from "./FormulierEditor";
import { IntrekKnop } from "./IntrekKnop";

export const dynamic = "force-dynamic";

export default async function FormulierPagina() {
  const g = await vereisPagina("MEDEWERKER");
  const f = await haalEigenFormulier(g);

  return (
    <>
      <Kop gebruiker={g} />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">Roosterwensen formulier {SCHOOLJAAR}</h1>
          <StatusBadge status={f.status} />
        </div>

        {f.status === "CONCEPT" ? (
          <>
            {f.beoordelingen.length > 0 && (
              <Kaart titel="Eerdere feedback van de schoolleider">
                <FeedbackLijst f={f} />
              </Kaart>
            )}
            <FormulierEditor
              persoon={{ naam: f.naam, afkorting: f.afkorting, email: f.email }}
              begin={{
                huidigeWtf: f.huidigeWtf,
                gewensteWtf: f.gewensteWtf,
                verlof: f.verlof,
                leeftijdKinderen: f.leeftijdKinderen ?? "",
                kinderenOpCals: f.kinderenOpCals,
                klassenKinderen: f.klassenKinderen ?? "",
                toelichting: f.toelichting ?? "",
                rooster: f.origineel,
              }}
            />
          </>
        ) : (
          <>
            <Kaart>
              <p className="text-sm text-slate-700">
                {f.status === "VERWERKT"
                  ? "Je formulier is verwerkt door de roostermaker. Wijzigen is niet meer mogelijk."
                  : "Je formulier is ingediend. Wil je nog iets wijzigen? Trek het dan in, pas het aan en dien het opnieuw in."}
              </p>
              {f.status !== "VERWERKT" && <div className="mt-4"><IntrekKnop /></div>}
            </Kaart>
            <Kaart titel="Feedback van de schoolleider">
              <FeedbackLijst f={f} />
            </Kaart>
            <Kaart titel="Rooster">
              <RoosterVergelijking origineel={f.origineel} aangepast={f.aangepast} aangepastDoor={f.aangepastDoor} aangepastOp={f.aangepastOp} />
            </Kaart>
            <Kaart titel="Jouw gegevens">
              <Gegevens f={f} />
            </Kaart>
          </>
        )}
      </main>
    </>
  );
}
