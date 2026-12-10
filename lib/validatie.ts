import { z } from "zod";
import { isGeldigRooster, telVakjes, type Rooster } from "@/lib/rooster";
import { berekenInzetbaarheid, maxVakjes, VERLOF_OPTIES, WTF_OPTIES, zoekWtfRij } from "@/lib/wtf";

export const MAX_TOELICHTING = 2000;
export const MAX_KORT = 200;

const wtfKeuze = z
  .number({ error: "Kies een waarde uit de lijst." })
  .int()
  .refine((v) => WTF_OPTIES.includes(v), "Kies een waarde uit de lijst.");

const verlofKeuze = z
  .number({ error: "Kies een waarde uit de lijst." })
  .int()
  .refine((v) => VERLOF_OPTIES.includes(v), "Kies een waarde uit de lijst.");

const tekst = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maximaal ${max} tekens.`)
    .transform((v) => (v === "" ? null : v));

/** Invoer van de medewerker. Bij een concept mag alles nog leeg zijn. */
export const formulierInvoerSchema = z.object({
  huidigeWtf: wtfKeuze.nullable(),
  gewensteWtf: wtfKeuze.nullable(),
  verlof: verlofKeuze.nullable(),
  leeftijdKinderen: tekst(MAX_KORT).nullable(),
  kinderenOpCals: z.boolean().nullable(),
  klassenKinderen: tekst(MAX_KORT).nullable(),
  toelichting: tekst(MAX_TOELICHTING).nullable(),
  rooster: z.custom<Rooster>(isGeldigRooster, "Het rooster is ongeldig."),
});

export type FormulierInvoer = z.infer<typeof formulierInvoerSchema>;

export type Fouten = Partial<Record<keyof FormulierInvoer | "algemeen", string>>;

/** Zet ruwe (bijvoorbeeld uit FormData of JSON) invoer om en controleert de vorm. */
export function parseInvoer(ruw: unknown): { ok: true; data: FormulierInvoer } | { ok: false; fouten: Fouten } {
  const r = formulierInvoerSchema.safeParse(ruw);
  if (r.success) return { ok: true, data: r.data };
  const fouten: Fouten = {};
  for (const issue of r.error.issues) {
    const veld = (issue.path[0] as keyof FormulierInvoer) ?? "algemeen";
    if (!fouten[veld]) fouten[veld] = issue.message;
  }
  return { ok: false, fouten };
}

/** Controles die altijd gelden, ook bij opslaan als concept. */
export function controleerConcept(d: FormulierInvoer): Fouten {
  const fouten: Fouten = {};
  const max = maxVakjes(d.huidigeWtf, d.verlof);
  const aantal = telVakjes(d.rooster).totaal;
  if (max != null && aantal > max) {
    fouten.rooster = `Je hebt ${aantal} vakjes ingevuld, maar je mag er maximaal ${max} invullen.`;
  }
  return fouten;
}

/** Controles bij indienen: verplichte velden, inzetbaarheid en vakjeslimiet. */
export function controleerIndienen(d: FormulierInvoer): Fouten {
  const fouten: Fouten = {};
  if (d.huidigeWtf == null) fouten.huidigeWtf = "Vul je huidige werktijdfactor in.";
  if (d.gewensteWtf == null) fouten.gewensteWtf = "Vul je gewenste werktijdfactor in.";
  if (d.verlof == null) fouten.verlof = "Vul in hoeveel verlof je opneemt (kies 0 als je geen verlof opneemt).";
  if (d.kinderenOpCals == null) fouten.kinderenOpCals = "Geef aan of je kinderen op het Cals College zitten.";

  if (d.huidigeWtf != null && d.verlof != null) {
    const inzet = berekenInzetbaarheid(d.huidigeWtf, d.verlof)!;
    if (inzet <= 0) {
      fouten.verlof = "Je verlof is even groot als of groter dan je werktijdfactor. Je inzetbaarheid moet hoger zijn dan 0.";
    } else if (!zoekWtfRij(inzet)) {
      fouten.verlof = "Bij deze inzetbaarheid kan het aantal vakjes niet worden bepaald.";
    }
  }

  const aantal = telVakjes(d.rooster).totaal;
  const max = maxVakjes(d.huidigeWtf, d.verlof);
  if (aantal === 0) {
    fouten.rooster = "Vul minstens één vakje in het rooster in.";
  } else if (max != null && aantal > max) {
    fouten.rooster = `Je hebt ${aantal} vakjes ingevuld, maar je mag er maximaal ${max} invullen.`;
  }
  return fouten;
}

export function heeftFouten(f: Fouten): boolean {
  return Object.values(f).some(Boolean);
}

export const beoordelingSchema = z.object({
  besluit: z.enum(["IN_BEHANDELING", "GOEDGEKEURD", "AFGEWEZEN"], { error: "Kies een beoordeling." }),
  feedback: z.string().trim().max(MAX_TOELICHTING, `Maximaal ${MAX_TOELICHTING} tekens.`),
});
