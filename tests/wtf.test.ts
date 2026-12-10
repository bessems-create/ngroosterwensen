import { describe, expect, it } from "vitest";
import { berekenInzetbaarheid, formatFte, maxVakjes, WTF_TABEL, zoekWtfRij } from "@/lib/wtf";

describe("WTF-tabel (uit Lijsten!B2:E11)", () => {
  it("bevat exact de tien rijen uit het Excel-bestand", () => {
    expect(WTF_TABEL.map((r) => [r.werktijdfactor / 100, r.dagdelen, r.dagen, r.vakjes])).toEqual([
      [0.1, 2, 1, 24], [0.2, 2, 2, 24], [0.3, 3, 3, 21], [0.4, 4, 3, 18], [0.5, 5, 3, 15],
      [0.6, 6, 3, 12], [0.7, 7, 4, 9], [0.8, 8, 4, 6], [0.9, 9, 5, 3], [1, 9, 5, 3],
    ]);
  });
});

describe("inzetbaarheid = huidige WTF - verlof", () => {
  it("rekent in honderdsten zonder afrondingsfouten", () => {
    expect(berekenInzetbaarheid(30, 10)).toBe(20); // in Excel 0,19999…
    expect(berekenInzetbaarheid(100, 20)).toBe(80);
  });
  it("telt leeg verlof als 0", () => {
    expect(berekenInzetbaarheid(80, null)).toBe(80);
  });
  it("is leeg zonder huidige WTF", () => {
    expect(berekenInzetbaarheid(null, 10)).toBeNull();
  });
});

describe("opzoeken zoals VLOOKUP(…;WAAR)", () => {
  it.each([
    [10, 24], [20, 24], [30, 21], [40, 18], [50, 15], [60, 12], [70, 9], [80, 6], [90, 3], [100, 3],
  ])("inzetbaarheid %i -> %i vakjes", (inzet, vakjes) => {
    expect(zoekWtfRij(inzet)?.vakjes).toBe(vakjes);
  });
  it("pakt bij tussenwaarden de lagere rij (zoals Excel)", () => {
    expect(zoekWtfRij(25)?.werktijdfactor).toBe(20);
    expect(zoekWtfRij(99)?.vakjes).toBe(3);
  });
  it("valt boven 1,0 in de laatste rij", () => {
    expect(zoekWtfRij(120)?.dagdelen).toBe(9);
  });
  it("geeft niets onder 0,1 (Excel: #N/A)", () => {
    expect(zoekWtfRij(0)).toBeNull();
    expect(zoekWtfRij(-10)).toBeNull();
    expect(zoekWtfRij(null)).toBeNull();
  });
  it("maxVakjes combineert beide", () => {
    expect(maxVakjes(100, 20)).toBe(6);
    expect(maxVakjes(50, 50)).toBeNull();
  });
  it("formatteert met decimale komma", () => {
    expect(formatFte(80)).toBe("0,8");
    expect(formatFte(100)).toBe("1,0");
    expect(formatFte(75)).toBe("0,75");
  });
});
