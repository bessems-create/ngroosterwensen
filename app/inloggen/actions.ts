"use server";

import { redirect } from "next/navigation";
import { inloggen, START_PAGINA, uitloggen } from "@/lib/auth";

export interface InlogStaat {
  fout?: string;
  email?: string;
}

export async function inlogActie(_vorige: InlogStaat, formData: FormData): Promise<InlogStaat> {
  const email = String(formData.get("email") ?? "");
  const wachtwoord = String(formData.get("wachtwoord") ?? "");
  const r = await inloggen(email, wachtwoord);
  if (!r.ok) return { fout: r.fout, email };
  redirect(START_PAGINA[r.rol]);
}

export async function uitlogActie(): Promise<void> {
  await uitloggen();
  redirect("/inloggen");
}
