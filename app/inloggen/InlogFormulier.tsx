"use client";

import { useActionState } from "react";
import { inlogActie, type InlogStaat } from "./actions";

export function InlogFormulier() {
  const [staat, actie, bezig] = useActionState<InlogStaat, FormData>(inlogActie, {});
  return (
    <form action={actie} className="space-y-4" noValidate>
      {staat.fout && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {staat.fout}
        </p>
      )}
      <div>
        <label htmlFor="email" className="block text-sm font-medium">E-mailadres</label>
        <input id="email" name="email" type="email" autoComplete="username" required defaultValue={staat.email}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
      </div>
      <div>
        <label htmlFor="wachtwoord" className="block text-sm font-medium">Wachtwoord</label>
        <input id="wachtwoord" name="wachtwoord" type="password" autoComplete="current-password" required
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
      </div>
      <button type="submit" disabled={bezig}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 disabled:opacity-60">
        {bezig ? "Bezig met inloggen…" : "Inloggen"}
      </button>
    </form>
  );
}
