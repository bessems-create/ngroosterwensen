import Link from "next/link";
import { uitlogActie } from "@/app/inloggen/actions";
import type { Gebruiker } from "@/lib/auth";
import { SCHOOLJAAR } from "@/lib/config";
import { magTesten } from "@/lib/testmodus";
import { isTestEmail } from "@/lib/testmodus-constanten";
import { Testbalk } from "./Testbalk";

const ROL_LABEL = { MEDEWERKER: "Medewerker", SCHOOLLEIDER: "Schoolleider", ROOSTERMAKER: "Roostermaker" } as const;

export function Kop({ gebruiker }: { gebruiker: Gebruiker }) {
  return (
    <>
      {magTesten(gebruiker) ? (
        <Testbalk gebruiker={gebruiker} />
      ) : isTestEmail(gebruiker.email) ? (
        <p className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950">
          Je bent ingelogd met een testaccount, maar de testmodus staat uit. Zet in Vercel <code>DEMO_GEGEVENS</code> op{" "}
          <code>ja</code> voor Production en deploy opnieuw om van rol te kunnen wisselen.
        </p>
      ) : null}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link href="/" className="font-semibold">Roosterwensen {SCHOOLJAAR}</Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {gebruiker.naam} <span className="text-slate-400">· {ROL_LABEL[gebruiker.rol]}</span>
            </span>
            <form action={uitlogActie}>
              <button type="submit" className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50">Uitloggen</button>
            </form>
          </div>
        </div>
      </header>
    </>
  );
}
