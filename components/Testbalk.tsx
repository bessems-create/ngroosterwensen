import type { Rol } from "@/generated/prisma/enums";
import { wisselActie } from "@/app/testmodus/actions";
import type { Gebruiker } from "@/lib/auth";
import { testAccounts } from "@/lib/testmodus";
import { TESTACCOUNT_EMAIL } from "@/lib/testmodus-constanten";
import { NieuwTestAccount } from "./NieuwTestAccount";

const ROL_LABEL: Record<Rol, string> = { MEDEWERKER: "Medewerker", SCHOOLLEIDER: "Schoolleider", ROOSTERMAKER: "Roostermaker" };
const ROL_MEERVOUD: Record<Rol, string> = { MEDEWERKER: "Medewerkers", SCHOOLLEIDER: "Schoolleiders", ROOSTERMAKER: "Roostermakers" };
const ROLLEN: Rol[] = ["SCHOOLLEIDER", "ROOSTERMAKER", "MEDEWERKER"];

/** Gele balk boven de kop voor testaccounts: snel van rol of account wisselen en test-medewerkers aanmaken. */
export async function Testbalk({ gebruiker }: { gebruiker: Gebruiker }) {
  const accounts = await testAccounts();
  const snel = ROLLEN.map((rol) => ({
    rol,
    // Het algemene testaccount gaat voor, anders het eerste testaccount met die rol.
    account: accounts.find((a) => a.rol === rol && a.email === TESTACCOUNT_EMAIL) ?? accounts.find((a) => a.rol === rol),
  }));

  return (
    <div className="border-b border-amber-300 bg-amber-50 text-sm text-amber-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="rounded bg-amber-200 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">Testmodus</span>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Wissel van rol">
          <span className="mr-1">Rol:</span>
          {snel.map(({ rol, account }) =>
            gebruiker.rol === rol ? (
              <span key={rol} aria-current="true" className="rounded-md bg-amber-900 px-2 py-1 font-medium text-white">{ROL_LABEL[rol]}</span>
            ) : account ? (
              <form key={rol} action={wisselActie}>
                <input type="hidden" name="id" value={account.id} />
                <button type="submit" title={`Wissel naar ${account.naam}`}
                  className="rounded-md border border-amber-400 bg-white px-2 py-1 hover:bg-amber-100">{ROL_LABEL[rol]}</button>
              </form>
            ) : null,
          )}
        </div>

        <form action={wisselActie} className="flex items-center gap-1">
          <label htmlFor="testaccount" className="mr-1">Account:</label>
          <select id="testaccount" name="id" defaultValue={gebruiker.id}
            className="max-w-56 rounded-md border border-amber-400 bg-white px-2 py-1">
            {ROLLEN.map((rol) => {
              const lijst = accounts.filter((a) => a.rol === rol);
              return lijst.length === 0 ? null : (
                <optgroup key={rol} label={ROL_MEERVOUD[rol]}>
                  {lijst.map((a) => <option key={a.id} value={a.id}>{a.naam}</option>)}
                </optgroup>
              );
            })}
          </select>
          <button type="submit" className="rounded-md border border-amber-400 bg-white px-2 py-1 hover:bg-amber-100">Wissel</button>
        </form>

        <NieuwTestAccount />
      </div>
    </div>
  );
}
