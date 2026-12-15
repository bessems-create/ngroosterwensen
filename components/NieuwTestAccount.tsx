"use client";

import { useActionState } from "react";
import { nieuwTestAccountActie, type TestStaat } from "@/app/testmodus/actions";

export function NieuwTestAccount() {
  const [staat, actie, bezig] = useActionState<TestStaat, FormData>(nieuwTestAccountActie, {});
  return (
    <details className="relative">
      <summary className="cursor-pointer rounded-md border border-amber-400 bg-white px-2 py-1 hover:bg-amber-100">
        + Nieuwe testmedewerker
      </summary>
      <form action={actie}
        className="absolute left-0 z-10 mt-2 w-72 space-y-3 rounded-lg border border-amber-300 bg-white p-4 text-slate-900 shadow-lg sm:left-auto sm:right-0">
        {staat.fout && <p role="alert" className="rounded-md bg-red-50 px-2 py-1 text-red-800">{staat.fout}</p>}
        {staat.melding && <p role="status" className="rounded-md bg-green-50 px-2 py-1 text-green-800">{staat.melding}</p>}
        <div>
          <label htmlFor="test-naam" className="block font-medium">Naam</label>
          <input id="test-naam" name="naam" maxLength={80} placeholder="Leeg = Testmedewerker 1, 2, …"
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1" />
        </div>
        <div>
          <label htmlFor="test-rol" className="block font-medium">Rol</label>
          <select id="test-rol" name="rol" defaultValue="MEDEWERKER" className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1">
            <option value="MEDEWERKER">Medewerker</option>
            <option value="SCHOOLLEIDER">Schoolleider</option>
            <option value="ROOSTERMAKER">Roostermaker</option>
          </select>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="wissel" value="ja" defaultChecked /> Meteen inloggen als dit account
        </label>
        <button type="submit" disabled={bezig}
          className="w-full rounded-md bg-amber-900 px-3 py-1.5 font-medium text-white hover:bg-amber-800 disabled:opacity-60">
          {bezig ? "Bezig…" : "Aanmaken"}
        </button>
      </form>
    </details>
  );
}
