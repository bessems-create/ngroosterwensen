/** Rooster van 5 dagen x 6 lesuren. Waarde 0 = leeg, 1 = hoog, 2 = middel, 3 = laag. */

export const DAGEN = ["Maandag", "Dinsdag", "Woensdag", "Donderdag", "Vrijdag"] as const;
export const DAG_KORT = ["Ma", "Di", "Wo", "Do", "Vr"] as const;
export const UREN = [1, 2, 3, 4, 5, 6] as const;
export const AANTAL_CELLEN = DAGEN.length * UREN.length; // 30

export type Prioriteit = 0 | 1 | 2 | 3;
export type Rooster = Prioriteit[];

export const PRIORITEIT_LABEL: Record<1 | 2 | 3, string> = { 1: "Hoog", 2: "Middel", 3: "Laag" };

export function leegRooster(): Rooster {
  return Array.from({ length: AANTAL_CELLEN }, () => 0 as Prioriteit);
}

/** dag 1-5, uur 1-6 -> index 0-29 */
export function celIndex(dag: number, uur: number): number {
  return (dag - 1) * UREN.length + (uur - 1);
}

export function celPositie(index: number): { dag: number; uur: number } {
  return { dag: Math.floor(index / UREN.length) + 1, uur: (index % UREN.length) + 1 };
}

/** "Ma1" t/m "Vr6", in dezelfde volgorde als het blad "raw" in Excel. */
export function celCode(index: number): string {
  const { dag, uur } = celPositie(index);
  return `${DAG_KORT[dag - 1]}${uur}`;
}

/** Klikvolgorde: leeg -> 1 -> 2 -> 3 -> leeg. */
export function volgendePrioriteit(p: Prioriteit): Prioriteit {
  return ((p + 1) % 4) as Prioriteit;
}

export function isGeldigRooster(waarde: unknown): waarde is Rooster {
  return (
    Array.isArray(waarde) &&
    waarde.length === AANTAL_CELLEN &&
    waarde.every((v) => v === 0 || v === 1 || v === 2 || v === 3)
  );
}

export interface Telling {
  totaal: number;
  per: { 1: number; 2: number; 3: number };
}

export function telVakjes(rooster: Rooster): Telling {
  const per = { 1: 0, 2: 0, 3: 0 };
  for (const p of rooster) if (p !== 0) per[p]++;
  return { totaal: per[1] + per[2] + per[3], per };
}

/** Aantal vakjes dat nog over is (Excel: D21 - COUNTA(D27:I31)). Negatief = te veel. */
export function vakjesOver(rooster: Rooster, max: number | null): number | null {
  if (max == null) return null;
  return max - telVakjes(rooster).totaal;
}

export function binnenLimiet(rooster: Rooster, max: number | null): boolean {
  return max != null && telVakjes(rooster).totaal <= max;
}

/**
 * Mag deze klik worden uitgevoerd? Een leeg vakje vullen mag alleen als er nog ruimte is;
 * een gevuld vakje doorklikken of leegmaken mag altijd.
 */
export function magKlikken(rooster: Rooster, index: number, max: number | null): boolean {
  if (rooster[index] !== 0) return true;
  return max != null && telVakjes(rooster).totaal < max;
}

/** Indexen van vakjes die verschillen tussen origineel en aangepast. */
export function verschillen(origineel: Rooster, aangepast: Rooster | null): Set<number> {
  const set = new Set<number>();
  if (!aangepast) return set;
  for (let i = 0; i < AANTAL_CELLEN; i++) if (origineel[i] !== aangepast[i]) set.add(i);
  return set;
}

export function prioriteitTekst(p: Prioriteit): string {
  return p === 0 ? "leeg" : `${p} (${PRIORITEIT_LABEL[p].toLowerCase()})`;
}

/** Leesbare lijst van wijzigingen, bijvoorbeeld "Di4: 2 → leeg". */
export function wijzigingenTekst(origineel: Rooster, aangepast: Rooster | null): string[] {
  return [...verschillen(origineel, aangepast)].map(
    (i) => `${celCode(i)}: ${origineel[i] === 0 ? "leeg" : origineel[i]} → ${aangepast![i] === 0 ? "leeg" : aangepast![i]}`,
  );
}

export interface CelRij {
  dag: number;
  uur: number;
  prioriteit: number;
}

export function roosterUitCellen(cellen: CelRij[]): Rooster {
  const r = leegRooster();
  for (const c of cellen) {
    if (c.dag >= 1 && c.dag <= 5 && c.uur >= 1 && c.uur <= 6 && c.prioriteit >= 1 && c.prioriteit <= 3) {
      r[celIndex(c.dag, c.uur)] = c.prioriteit as Prioriteit;
    }
  }
  return r;
}

export function cellenUitRooster(rooster: Rooster): CelRij[] {
  const uit: CelRij[] = [];
  rooster.forEach((p, i) => {
    if (p !== 0) uit.push({ ...celPositie(i), prioriteit: p });
  });
  return uit;
}

export function zelfdeRooster(a: Rooster, b: Rooster): boolean {
  return a.every((v, i) => v === b[i]);
}
