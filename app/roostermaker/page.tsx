import { FormulierLijst } from "@/components/FormulierLijst";
import { Kop } from "@/components/Kop";
import { Tabs } from "@/components/Tabs";
import { vereisPagina } from "@/lib/auth";
import { lijstVoorRoostermaker, totaalOverzicht } from "@/lib/formulieren";
import { TotaalTabel } from "./TotaalTabel";

export const dynamic = "force-dynamic";

export default async function RoostermakerPagina({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const g = await vereisPagina("ROOSTERMAKER");
  const { tab } = await searchParams;
  const actief = tab === "verwerkt" || tab === "totaal" ? tab : "te-verwerken";
  const [lijst, totaal] = await Promise.all([lijstVoorRoostermaker(g), totaalOverzicht(g)]);
  return (
    <>
      <Kop gebruiker={g} />
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">Roosterwensen verwerken</h1>
          <div className="flex gap-2 text-sm">
            <a href="/export/totaal?formaat=csv" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">Export CSV</a>
            <a href="/export/totaal?formaat=xlsx" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">Export Excel</a>
          </div>
        </div>
        <Tabs actief={actief} tabs={[
          { sleutel: "te-verwerken", label: "Te verwerken", aantal: lijst.teVerwerken.length, href: "/roostermaker" },
          { sleutel: "verwerkt", label: "Verwerkt", aantal: lijst.verwerkt.length, href: "/roostermaker?tab=verwerkt" },
          { sleutel: "totaal", label: "Totaaloverzicht", aantal: totaal.length, href: "/roostermaker?tab=totaal" },
        ]} />
        {actief === "te-verwerken" && (
          <>
            <p className="text-sm text-slate-600">Formulieren die de schoolleider heeft goedgekeurd of afgewezen.</p>
            <FormulierLijst items={lijst.teVerwerken} basis="/roostermaker" leeg="Er zijn geen formulieren om te verwerken." />
          </>
        )}
        {actief === "verwerkt" && <FormulierLijst items={lijst.verwerkt} basis="/roostermaker" leeg="Nog geen verwerkte formulieren." />}
        {actief === "totaal" && (
          <TotaalTabel rijen={totaal.map((r) => ({ ...r, ingediendOp: r.ingediendOp?.toISOString() ?? null, verwerktOp: r.verwerktOp?.toISOString() ?? null }))} />
        )}
      </main>
    </>
  );
}
