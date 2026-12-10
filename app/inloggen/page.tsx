import { redirect } from "next/navigation";
import { huidigeGebruiker, START_PAGINA } from "@/lib/auth";
import { SCHOOLJAAR } from "@/lib/config";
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
    </main>
  );
}
