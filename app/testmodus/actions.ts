"use server";

import { redirect } from "next/navigation";
import { huidigeGebruiker, START_PAGINA, wisselNaarTestAccount } from "@/lib/auth";
import { Geweigerd, ValidatieFout } from "@/lib/fouten";
import { maakTestAccount } from "@/lib/testmodus";

export interface TestStaat {
  fout?: string;
  melding?: string;
}

export async function wisselActie(formData: FormData): Promise<void> {
  const rol = await wisselNaarTestAccount(String(formData.get("id") ?? ""));
  redirect(START_PAGINA[rol]);
}

export async function nieuwTestAccountActie(_vorige: TestStaat, formData: FormData): Promise<TestStaat> {
  let nieuw;
  try {
    nieuw = await maakTestAccount(await huidigeGebruiker(), {
      naam: String(formData.get("naam") ?? ""),
      rol: String(formData.get("rol") ?? "MEDEWERKER"),
    });
  } catch (e) {
    if (e instanceof ValidatieFout || e instanceof Geweigerd) return { fout: e.message };
    console.error(e);
    return { fout: "Aanmaken is niet gelukt. Probeer het opnieuw." };
  }
  if (formData.get("wissel") === "ja") {
    await wisselNaarTestAccount(nieuw.id);
    redirect(START_PAGINA[nieuw.rol]);
  }
  return { melding: `${nieuw.naam} is aangemaakt (${nieuw.email}).` };
}
