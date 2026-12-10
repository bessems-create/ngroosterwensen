"use server";

import { revalidatePath } from "next/cache";
import { voerUit, type ActieResultaat } from "@/lib/actie-resultaat";
import { huidigeGebruiker } from "@/lib/auth";
import { beoordeel, passRoosterAan, zetAanpassingTerug } from "@/lib/formulieren";

const MELDING = { IN_BEHANDELING: "Opgeslagen als in behandeling.", GOEDGEKEURD: "Formulier goedgekeurd.", AFGEWEZEN: "Formulier afgewezen." } as const;

export async function beoordeelActie(id: string, invoer: { besluit: keyof typeof MELDING; feedback: string }): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => beoordeel(g, String(id), invoer), MELDING[invoer?.besluit] ?? "Opgeslagen.");
  revalidatePath("/schoolleider", "layout");
  return r;
}

export async function aanpassingActie(id: string, rooster: unknown): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => passRoosterAan(g, String(id), rooster), "De aanpassing is opgeslagen. Het origineel blijft bewaard.");
  revalidatePath(`/schoolleider/${id}`);
  return r;
}

export async function terugzettenActie(id: string): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => zetAanpassingTerug(g, String(id)), "Het rooster is teruggezet naar het origineel.");
  revalidatePath(`/schoolleider/${id}`);
  return r;
}
