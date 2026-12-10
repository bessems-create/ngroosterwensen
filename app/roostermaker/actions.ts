"use server";

import { revalidatePath } from "next/cache";
import { voerUit, type ActieResultaat } from "@/lib/actie-resultaat";
import { huidigeGebruiker } from "@/lib/auth";
import { maakAfvinkenOngedaan, vinkAf } from "@/lib/formulieren";

export async function afvinkActie(id: string): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => vinkAf(g, String(id)), "Afgevinkt als verwerkt.");
  revalidatePath("/roostermaker", "layout");
  return r;
}

export async function ongedaanActie(id: string): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  const r = await voerUit(() => maakAfvinkenOngedaan(g, String(id)), "Afvinken is ongedaan gemaakt.");
  revalidatePath("/roostermaker", "layout");
  return r;
}
