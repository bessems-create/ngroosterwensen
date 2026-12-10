"use server";

import { revalidatePath } from "next/cache";
import { voerUit, type ActieResultaat } from "@/lib/actie-resultaat";
import { huidigeGebruiker } from "@/lib/auth";
import { dienIn, slaConceptOp, trekIn } from "@/lib/formulieren";

export async function opslaanActie(invoer: unknown): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => slaConceptOp(g, invoer), "Je concept is opgeslagen.");
  revalidatePath("/formulier");
  return r;
}

export async function indienActie(invoer: unknown): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => dienIn(g, invoer), "Je formulier is ingediend.");
  revalidatePath("/formulier");
  return r;
}

export async function intrekActie(): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => trekIn(g), "Je formulier is ingetrokken. Je kunt het nu aanpassen en opnieuw indienen.");
  revalidatePath("/formulier");
  return r;
}
