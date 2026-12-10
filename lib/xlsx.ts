import ExcelJS from "exceljs";
import { TOTAAL_KOPPEN, totaalRij } from "@/lib/csv";
import type { FormulierDetail } from "@/lib/formulieren";
import { celIndex, DAGEN, UREN, verschillen, type Rooster } from "@/lib/rooster";

const KLEUR: Record<number, { bg: string; fg: string }> = {
  1: { bg: "FF0F5E57", fg: "FFFFFFFF" },
  2: { bg: "FFF2B84B", fg: "FF3B2A00" },
  3: { bg: "FFC9DCF5", fg: "FF12305A" },
};

/** Tekst die met een formuleteken begint als tekst bewaren (ExcelJS schrijft strings al als tekst). */
function waarde(v: unknown) {
  return v == null ? null : (v as string | number);
}

function schrijfRooster(ws: ExcelJS.Worksheet, startRij: number, titel: string, r: Rooster, gewijzigd?: Set<number>) {
  ws.getCell(startRij, 1).value = titel;
  ws.getCell(startRij, 1).font = { bold: true };
  UREN.forEach((u) => {
    const c = ws.getCell(startRij, u + 1);
    c.value = u;
    c.alignment = { horizontal: "center" };
    c.font = { bold: true };
  });
  DAGEN.forEach((dag, d) => {
    ws.getCell(startRij + 1 + d, 1).value = dag;
    UREN.forEach((u) => {
      const i = celIndex(d + 1, u);
      const p = r[i];
      const c = ws.getCell(startRij + 1 + d, u + 1);
      c.alignment = { horizontal: "center" };
      c.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
      if (p) {
        c.value = p;
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: KLEUR[p].bg } };
        c.font = { bold: true, color: { argb: KLEUR[p].fg } };
      }
      if (gewijzigd?.has(i)) {
        c.border = { top: { style: "thick", color: { argb: "FFA21CAF" } }, left: { style: "thick", color: { argb: "FFA21CAF" } }, bottom: { style: "thick", color: { argb: "FFA21CAF" } }, right: { style: "thick", color: { argb: "FFA21CAF" } } };
        c.note = "Gewijzigd door schoolleider";
      }
    });
  });
}

export async function exportTotaalXlsx(lijst: FormulierDetail[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Roosterwensen";
  const totaal = wb.addWorksheet("Totaal", { views: [{ state: "frozen", ySplit: 1, xSplit: 2 }] });
  totaal.addRow(TOTAAL_KOPPEN);
  totaal.getRow(1).font = { bold: true };
  for (const f of lijst) totaal.addRow(totaalRij(f).map(waarde));
  totaal.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: TOTAAL_KOPPEN.length } };
  totaal.columns.forEach((c, i) => (c.width = i < 3 ? 22 : i === 20 || i === 22 ? 40 : 12));

  const gebruikt = new Set<string>(["Totaal"]);
  for (const f of lijst) {
    let naam = (f.afkorting || f.naam).replace(/[\\/?*[\]:]/g, "").slice(0, 28) || "Medewerker";
    let n = 2;
    const basis = naam;
    while (gebruikt.has(naam)) naam = `${basis}-${n++}`;
    gebruikt.add(naam);
    const ws = wb.addWorksheet(naam);
    ws.getColumn(1).width = 14;
    ws.getCell(1, 1).value = `${f.naam} (${f.afkorting})`;
    ws.getCell(1, 1).font = { bold: true, size: 13 };
    schrijfRooster(ws, 3, "Origineel", f.origineel);
    if (f.aangepast) schrijfRooster(ws, 10, "Aangepast", f.aangepast, verschillen(f.origineel, f.aangepast));
    const fb = f.beoordelingen[0];
    const r = f.aangepast ? 17 : 10;
    ws.getCell(r, 1).value = "Toelichting";
    ws.getCell(r, 2).value = f.toelichting ?? "";
    ws.getCell(r + 1, 1).value = "Feedback";
    ws.getCell(r + 1, 2).value = fb?.feedback ?? "";
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}
