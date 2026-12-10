/**
 * CSV voor Nederlandse Excel: puntkomma als scheidingsteken, UTF-8 met BOM, CRLF-regeleinden.
 */
import type { FormulierDetail } from "@/lib/formulieren";
import { datumTijd, jaNee } from "@/lib/format";
import { AANTAL_CELLEN, celCode, DAGEN, UREN, celIndex, type Rooster } from "@/lib/rooster";
import { STATUS_LABEL } from "@/lib/status";
import { formatFte } from "@/lib/wtf";

export const BOM = "﻿";
export const SCHEIDING = ";";
const EOL = "\r\n";

export type CsvWaarde = string | number | null | undefined;

/**
 * Eén veld: tekst die met =, +, -, @, tab of CR begint krijgt een apostrof (tegen formule-injectie);
 * velden met puntkomma, aanhalingsteken of regeleinde komen tussen aanhalingstekens,
 * waarbij aanhalingstekens worden verdubbeld.
 */
export function csvVeld(waarde: CsvWaarde): string {
  if (waarde == null) return "";
  let s = typeof waarde === "number" ? String(waarde).replace(".", ",") : waarde;
  if (typeof waarde === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[";\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function csvRegel(velden: CsvWaarde[]): string {
  return velden.map(csvVeld).join(SCHEIDING);
}

export function maakCsv(regels: CsvWaarde[][]): string {
  return BOM + regels.map(csvRegel).join(EOL) + EOL;
}

function cel(p: number): CsvWaarde {
  return p === 0 ? "" : p;
}

function roosterTabel(titel: string, r: Rooster): CsvWaarde[][] {
  return [
    [titel, ...UREN.map(String)],
    ...DAGEN.map((dag, d) => [dag, ...UREN.map((u) => cel(r[celIndex(d + 1, u)]))]),
  ];
}

function laatsteFeedback(f: FormulierDetail) {
  return f.beoordelingen[0];
}

/** Export van één medewerker: gegevens, origineel rooster en (indien aanwezig) het aangepaste rooster. */
export function exportPerMedewerker(f: FormulierDetail): string {
  const fb = laatsteFeedback(f);
  const regels: CsvWaarde[][] = [
    ["Veld", "Waarde"],
    ["Naam", f.naam],
    ["Afkorting", f.afkorting],
    ["E-mail", f.email],
    ["Schooljaar", f.schooljaar],
    ["Status", STATUS_LABEL[f.status]],
    ["Ingediend op", datumTijd(f.ingediendOp)],
    ["Huidige WTF (FTE)", formatFte(f.huidigeWtf)],
    ["Gewenste WTF (FTE)", formatFte(f.gewensteWtf)],
    ["Verlof (FTE)", formatFte(f.verlof)],
    ["Inzetbaarheid (FTE)", formatFte(f.inzetbaarheid)],
    ["Beschikbare dagdelen", f.wtfRij?.dagdelen],
    ["Beschikbare dagen", f.wtfRij?.dagen],
    ["Vakjes toegestaan", f.wtfRij?.vakjes],
    ["Leeftijd kind(eren)", f.leeftijdKinderen],
    ["Kind(eren) op Cals", jaNee(f.kinderenOpCals)],
    ["Klas(sen)", f.klassenKinderen],
    ["Toelichting", f.toelichting],
    ["Beoordeling", fb ? STATUS_LABEL[fb.besluit] : ""],
    ["Feedback schoolleider", fb?.feedback],
    ["Feedback door", fb ? `${fb.auteur} (${datumTijd(fb.op)})` : ""],
    ["Verwerkt door", f.verwerktDoor ? `${f.verwerktDoor} (${datumTijd(f.verwerktOp)})` : ""],
    [],
    ...roosterTabel("Origineel", f.origineel),
  ];
  if (f.aangepast) {
    regels.push([], ...roosterTabel("Aangepast", f.aangepast));
    regels.push(["Aangepast door", `${f.aangepastDoor ?? ""} (${datumTijd(f.aangepastOp)})`]);
  }
  return maakCsv(regels);
}

export const TOTAAL_KOPPEN: string[] = [
  "Naam",
  "Afkorting",
  "E-mail",
  "Schooljaar",
  "Status",
  "Ingediend op",
  "Huidige WTF",
  "Gewenste WTF",
  "Verlof",
  "Inzetbaarheid",
  "Dagdelen",
  "Dagen",
  "Vakjes toegestaan",
  "Vakjes ingevuld",
  "Prio 1",
  "Prio 2",
  "Prio 3",
  "Leeftijd kind(eren)",
  "Kind(eren) op Cals",
  "Klas(sen)",
  "Toelichting",
  "Beoordeling",
  "Feedback schoolleider",
  "Feedback door",
  "Aangepast",
  "Aangepast door",
  "Aangepast op",
  "Verwerkt door",
  "Verwerkt op",
  ...Array.from({ length: AANTAL_CELLEN }, (_, i) => celCode(i)),
  ...Array.from({ length: AANTAL_CELLEN }, (_, i) => `A${celCode(i)}`),
];

export function totaalRij(f: FormulierDetail): CsvWaarde[] {
  const fb = laatsteFeedback(f);
  const per = { 1: 0, 2: 0, 3: 0 } as Record<number, number>;
  for (const p of f.origineel) if (p) per[p]++;
  return [
    f.naam,
    f.afkorting,
    f.email,
    f.schooljaar,
    STATUS_LABEL[f.status],
    datumTijd(f.ingediendOp),
    formatFte(f.huidigeWtf),
    formatFte(f.gewensteWtf),
    formatFte(f.verlof),
    formatFte(f.inzetbaarheid),
    f.wtfRij?.dagdelen,
    f.wtfRij?.dagen,
    f.wtfRij?.vakjes,
    per[1] + per[2] + per[3],
    per[1],
    per[2],
    per[3],
    f.leeftijdKinderen,
    jaNee(f.kinderenOpCals),
    f.klassenKinderen,
    f.toelichting,
    fb ? STATUS_LABEL[fb.besluit] : "",
    fb?.feedback,
    fb?.auteur,
    f.aangepast ? "Ja" : "Nee",
    f.aangepastDoor,
    datumTijd(f.aangepastOp),
    f.verwerktDoor,
    datumTijd(f.verwerktOp),
    ...f.origineel.map(cel),
    ...(f.aangepast ? f.aangepast.map(cel) : Array.from({ length: AANTAL_CELLEN }, () => "")),
  ];
}

/** Totaalexport: één rij per medewerker, plus 30 kolommen origineel (Ma1..Vr6) en 30 aangepast (AMa1..AVr6). */
export function exportTotaal(lijst: FormulierDetail[]): string {
  return maakCsv([TOTAAL_KOPPEN, ...lijst.map(totaalRij)]);
}

/** Veilige bestandsnaam (alleen letters, cijfers, - en _). */
export function bestandsnaam(...delen: string[]): string {
  return delen.map((d) => d.normalize("NFKD").replace(/[^\w-]+/g, "_")).join("_");
}
