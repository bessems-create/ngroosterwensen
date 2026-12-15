import { redirect } from "next/navigation";
import { huidigeGebruiker, START_PAGINA } from "@/lib/auth";
import { SCHOOLJAAR } from "@/lib/config";
import { TEST_WACHTWOORD, TESTACCOUNT_EMAIL, testmodusAan } from "@/lib/testmodus-constanten";
import { InlogFormulier } from "./InlogFormulier";

export default async function InlogPagina() {
  const g = await huidigeGebruiker();
  if (g) redirect(START_PAGINA[g.rol]);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="text-2xl font-semibold">Roosterwensen {SCHOOLJAAR}</h1>
      <p className="mb-6 mt-1 text-slate-600">Cals College. Log in met je e-mailadres en wachtwoord.</p>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <InlogFormulier />
      </div>
      {testmodusAan() && (
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <strong>Testmodus.</strong> Log in met <code>{TESTACCOUNT_EMAIL}</code> en wachtwoord <code>{TEST_WACHTWOORD}</code>.
          Bovenin kun je daarna van rol wisselen en test-medewerkers aanmaken.
        </p>
      )}
    </main>
  );
}
