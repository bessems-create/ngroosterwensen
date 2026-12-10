import { FormulierLijst } from "@/components/FormulierLijst";
import { Kop } from "@/components/Kop";
import { Tabs } from "@/components/Tabs";
import { vereisPagina } from "@/lib/auth";
import { lijstVoorSchoolleider } from "@/lib/formulieren";

export const dynamic = "force-dynamic";

export default async function SchoolleiderPagina({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const g = await vereisPagina("SCHOOLLEIDER");
  const { tab } = await searchParams;
  const actief = tab === "afgehandeld" ? "afgehandeld" : "te-beoordelen";
  const lijst = await lijstVoorSchoolleider(g);
  return (
    <>
      <Kop gebruiker={g} />
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">Roosterwensen beoordelen</h1>
          <div className="flex gap-2 text-sm">
            <a href="/export/totaal?formaat=csv" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">Export CSV</a>
            <a href="/export/totaal?formaat=xlsx" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">Export Excel</a>
          </div>
        </div>
        <Tabs actief={actief} tabs={[
          { sleutel: "te-beoordelen", label: "Te beoordelen", aantal: lijst.teBeoordelen.length, href: "/schoolleider" },
          { sleutel: "afgehandeld", label: "Afgehandeld", aantal: lijst.afgehandeld.length, href: "/schoolleider?tab=afgehandeld" },
        ]} />
        {actief === "te-beoordelen" ? (
          <FormulierLijst items={lijst.teBeoordelen} basis="/schoolleider" leeg="Er zijn geen formulieren om te beoordelen." />
        ) : (
          <FormulierLijst items={lijst.afgehandeld} basis="/schoolleider" leeg="Nog geen afgehandelde formulieren." />
        )}
      </main>
    </>
  );
}
