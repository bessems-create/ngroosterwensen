/**
 * WTF-tabel en berekeningen, overgenomen uit het Excel-formulier
 * (verborgen blad "Lijsten", B2:E11, en de formules in Formulier!D18:D22).
 *
 * Alle FTE-waarden worden intern als honderdsten opgeslagen (0,8 FTE = 80),
 * zodat 0,3 - 0,1 exact 0,2 is (in Excel geeft dat 0,19999… en dus de verkeerde rij).
 */

export interface WtfRij {
  /** Ondergrens in honderdsten FTE ("t/m"-kolom in Excel). */
  werktijdfactor: number;
  dagdelen: number;
  dagen: number;
  /** Aantal vakjes dat de medewerker mag invullen ("Kruisjes" in Excel). */
  vakjes: number;
}

/** Lijsten!B2:E11 */
export const WTF_TABEL: readonly WtfRij[] = [
  { werktijdfactor: 10, dagdelen: 2, dagen: 1, vakjes: 24 },
  { werktijdfactor: 20, dagdelen: 2, dagen: 2, vakjes: 24 },
  { werktijdfactor: 30, dagdelen: 3, dagen: 3, vakjes: 21 },
  { werktijdfactor: 40, dagdelen: 4, dagen: 3, vakjes: 18 },
  { werktijdfactor: 50, dagdelen: 5, dagen: 3, vakjes: 15 },
  { werktijdfactor: 60, dagdelen: 6, dagen: 3, vakjes: 12 },
  { werktijdfactor: 70, dagdelen: 7, dagen: 4, vakjes: 9 },
  { werktijdfactor: 80, dagdelen: 8, dagen: 4, vakjes: 6 },
  { werktijdfactor: 90, dagdelen: 9, dagen: 5, vakjes: 3 },
  { werktijdfactor: 100, dagdelen: 9, dagen: 5, vakjes: 3 },
] as const;

/** Keuzelijst WTF (Excel: Lijsten!B2:B11 = 0,1 t/m 1,0). */
export const WTF_OPTIES: readonly number[] = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
/** Keuzelijst verlof: als WTF, plus 0 (in Excel mag het veld leeg blijven en telt dan als 0). */
export const VERLOF_OPTIES: readonly number[] = [0, ...WTF_OPTIES];

/** Inzetbaarheid = huidige WTF - verlof (Formulier!D18). Leeg verlof telt als 0. */
export function berekenInzetbaarheid(huidigeWtf: number | null | undefined, verlof: number | null | undefined): number | null {
  if (huidigeWtf == null) return null;
  return huidigeWtf - (verlof ?? 0);
}

/**
 * Zoekt de rij op zoals VLOOKUP(…;TRUE) in Excel: de laatste rij waarvan de
 * werktijdfactor kleiner dan of gelijk is aan de inzetbaarheid.
 * Geeft null bij een inzetbaarheid onder 0,1 (Excel: #N/A).
 */
export function zoekWtfRij(inzetbaarheid: number | null | undefined): WtfRij | null {
  if (inzetbaarheid == null || !Number.isFinite(inzetbaarheid)) return null;
  let gevonden: WtfRij | null = null;
  for (const rij of WTF_TABEL) {
    if (rij.werktijdfactor <= inzetbaarheid) gevonden = rij;
  }
  return gevonden;
}

/** Maximaal aantal vakjes voor een formulier, of null als dat niet te bepalen is. */
export function maxVakjes(huidigeWtf: number | null | undefined, verlof: number | null | undefined): number | null {
  return zoekWtfRij(berekenInzetbaarheid(huidigeWtf, verlof))?.vakjes ?? null;
}

/** 80 -> "0,8"; 75 -> "0,75". */
export function formatFte(honderdsten: number | null | undefined): string {
  if (honderdsten == null) return "";
  const waarde = honderdsten / 100;
  return waarde.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}
