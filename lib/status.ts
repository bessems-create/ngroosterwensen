import type { Rol, Status } from "@/generated/prisma/enums";

export const STATUS_LABEL: Record<Status, string> = {
  CONCEPT: "Concept",
  INGEDIEND: "Ingediend",
  IN_BEHANDELING: "In behandeling",
  GOEDGEKEURD: "Goedgekeurd",
  AFGEWEZEN: "Afgewezen",
  VERWERKT: "Verwerkt",
};

export type Actie =
  | "indienen"
  | "intrekken"
  | "inBehandeling"
  | "goedkeuren"
  | "afwijzen"
  | "afvinken"
  | "afvinkenOngedaan";

interface Overgang {
  actie: Actie;
  rol: Rol;
  van: readonly Status[];
  /** Doelstatus; "VORIGE" = terug naar de status van voor het afvinken. */
  naar: Status | "VORIGE";
}

/** Alle toegestane overgangen. Alles wat hier niet staat, weigert de server. */
export const OVERGANGEN: readonly Overgang[] = [
  { actie: "indienen", rol: "MEDEWERKER", van: ["CONCEPT"], naar: "INGEDIEND" },
  { actie: "intrekken", rol: "MEDEWERKER", van: ["INGEDIEND", "IN_BEHANDELING", "GOEDGEKEURD", "AFGEWEZEN"], naar: "CONCEPT" },
  { actie: "inBehandeling", rol: "SCHOOLLEIDER", van: ["INGEDIEND", "IN_BEHANDELING", "GOEDGEKEURD", "AFGEWEZEN"], naar: "IN_BEHANDELING" },
  { actie: "goedkeuren", rol: "SCHOOLLEIDER", van: ["INGEDIEND", "IN_BEHANDELING", "AFGEWEZEN", "GOEDGEKEURD"], naar: "GOEDGEKEURD" },
  { actie: "afwijzen", rol: "SCHOOLLEIDER", van: ["INGEDIEND", "IN_BEHANDELING", "GOEDGEKEURD", "AFGEWEZEN"], naar: "AFGEWEZEN" },
  { actie: "afvinken", rol: "ROOSTERMAKER", van: ["GOEDGEKEURD", "AFGEWEZEN"], naar: "VERWERKT" },
  { actie: "afvinkenOngedaan", rol: "ROOSTERMAKER", van: ["VERWERKT"], naar: "VORIGE" },
];

export class StatusFout extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StatusFout";
  }
}

/**
 * Bepaalt de nieuwe status, of gooit een StatusFout als de overgang niet mag.
 * `vorigeStatus` is nodig bij het ongedaan maken van afvinken.
 */
export function bepaalOvergang(actie: Actie, rol: Rol, huidig: Status, vorigeStatus?: Status | null): Status {
  const o = OVERGANGEN.find((x) => x.actie === actie);
  if (!o) throw new StatusFout("Onbekende actie.");
  if (o.rol !== rol) throw new StatusFout("Je hebt geen rechten voor deze actie.");
  if (!o.van.includes(huidig)) {
    throw new StatusFout(`Dit kan niet bij een formulier met status "${STATUS_LABEL[huidig]}".`);
  }
  if (o.naar === "VORIGE") {
    if (vorigeStatus !== "GOEDGEKEURD" && vorigeStatus !== "AFGEWEZEN") {
      throw new StatusFout("De vorige status is onbekend; afvinken kan niet ongedaan worden gemaakt.");
    }
    return vorigeStatus;
  }
  return o.naar;
}

export function magOvergang(actie: Actie, rol: Rol, huidig: Status, vorigeStatus?: Status | null): boolean {
  try {
    bepaalOvergang(actie, rol, huidig, vorigeStatus);
    return true;
  } catch {
    return false;
  }
}

/** Groepen voor de tabbladen. */
export const TE_BEOORDELEN: readonly Status[] = ["INGEDIEND", "IN_BEHANDELING"];
export const AFGEHANDELD: readonly Status[] = ["GOEDGEKEURD", "AFGEWEZEN", "VERWERKT"];
export const TE_VERWERKEN: readonly Status[] = ["GOEDGEKEURD", "AFGEWEZEN"];

/** Mag de medewerker het formulier bewerken? */
export function medewerkerMagBewerken(status: Status): boolean {
  return status === "CONCEPT";
}

/** Mag de schoolleider het rooster aanpassen? Niet bij concept of verwerkt. */
export function schoolleiderMagAanpassen(status: Status): boolean {
  return status !== "CONCEPT" && status !== "VERWERKT";
}
