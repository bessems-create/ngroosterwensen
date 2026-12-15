"use server";

import { revalidatePath } from "next/cache";
import { voerUit, type ActieResultaat } from "@/lib/actie-resultaat";
import { huidigeGebruiker } from "@/lib/auth";
import { beoordeel, passRoosterAan, zetAanpassingTerug } from "@/lib/formulieren";
import { meldBeoordeling, type MailUitkomst } from "@/lib/mail";

const MELDING = { IN_BEHANDELING: "Opgeslagen als in behandeling.", GOEDGEKEURD: "Formulier goedgekeurd.", AFGEWEZEN: "Formulier afgewezen." } as const;

const MAIL_MELDING: Record<MailUitkomst, string> = {
  verstuurd: "De medewerker heeft een mail gekregen.",
  uit: "Er is geen mail verstuurd: de mailserver is nog niet ingesteld.",
  overgeslagen: "Er is geen mail verstuurd: dit is een testaccount.",
  mislukt: "Let op: de mail aan de medewerker kon niet worden verstuurd.",
};

export async function beoordeelActie(id: string, invoer: { besluit: keyof typeof MELDING; feedback: string }): Promise<ActieResultaat> {
  const g = await huidigeGebruiker();
  let mail: MailUitkomst | null = null;
  const r = await voerUit(async () => {
    const melding = await beoordeel(g, String(id), invoer);
    if (melding) mail = await meldBeoordeling(melding);
  }, MELDING[invoer?.besluit] ?? "Opgeslagen.");
  revalidatePath("/schoolleider", "layout");
  if (r.ok && mail) return { ...r, melding: `${r.melding} ${MAIL_MELDING[mail]}` };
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
