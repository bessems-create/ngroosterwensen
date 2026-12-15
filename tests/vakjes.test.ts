import { describe, expect, it } from "vitest";
import { binnenLimiet, celCode, celIndex, leegRooster, magKlikken, telVakjes, vakjesOver, verschillen, volgendePrioriteit, wijzigingenTekst, type Rooster } from "@/lib/rooster";
import { controleerConcept, controleerIndienen, parseInvoer, type FormulierInvoer } from "@/lib/validatie";

function rooster(n: number, p: 1 | 2 | 3 = 1): Rooster {
  const r = leegRooster();
  for (let i = 0; i < n; i++) r[i] = p;
  return r;
}

const basis: FormulierInvoer = {
  huidigeWtf: 80, gewensteWtf: 80, verlof: 0, leeftijdKinderen: null,
  kinderenOpCals: false, klassenKinderen: null, toelichting: null, rooster: rooster(1),
};

describe("rooster", () => {
  it("heeft 30 vakjes, Ma1 t/m Vr6", () => {
    expect(leegRooster()).toHaveLength(30);
    expect(celCode(0)).toBe("Ma1");
    expect(celCode(29)).toBe("Vr6");
    expect(celIndex(2, 4)).toBe(9);
  });
  it("klikken wisselt 1 -> 2 -> 3 -> leeg", () => {
    expect([volgendePrioriteit(0), volgendePrioriteit(1), volgendePrioriteit(2), volgendePrioriteit(3)]).toEqual([1, 2, 3, 0]);
  });
  it("telt per prioriteit", () => {
    const r = leegRooster(); r[0] = 1; r[1] = 2; r[2] = 2; r[3] = 3;
    expect(telVakjes(r)).toEqual({ totaal: 4, per: { 1: 1, 2: 2, 3: 1 } });
  });
});

describe("vakjeslimiet", () => {
  it("toont hoeveel er over zijn, negatief bij te veel", () => {
    expect(vakjesOver(rooster(4), 6)).toBe(2);
    expect(vakjesOver(rooster(8), 6)).toBe(-2);
  });
  it("laat een leeg vakje niet vullen als de limiet bereikt is", () => {
    const r = rooster(6);
    expect(magKlikken(r, 10, 6)).toBe(false);
    expect(magKlikken(r, 0, 6)).toBe(true); // gevuld vakje doorklikken mag altijd
    expect(magKlikken(rooster(5), 10, 6)).toBe(true);
    expect(magKlikken(leegRooster(), 0, null)).toBe(false); // zonder WTF geen ruimte
  });
  it("binnenLimiet", () => {
    expect(binnenLimiet(rooster(6), 6)).toBe(true);
    expect(binnenLimiet(rooster(7), 6)).toBe(false);
  });
  it("indienen weigert meer vakjes dan de WTF-tabel toestaat", () => {
    expect(controleerIndienen({ ...basis, rooster: rooster(6) }).rooster).toBeUndefined();
    expect(controleerIndienen({ ...basis, rooster: rooster(7) }).rooster).toMatch(/maximaal 6/);
    // 0,4 FTE met 0,1 verlof -> inzet 0,3 -> 21 vakjes
    expect(controleerIndienen({ ...basis, huidigeWtf: 40, verlof: 10, rooster: rooster(21) }).rooster).toBeUndefined();
    expect(controleerIndienen({ ...basis, huidigeWtf: 40, verlof: 10, rooster: rooster(22) }).rooster).toBeDefined();
  });
  it("ook een concept mag de limiet niet overschrijden", () => {
    expect(controleerConcept({ ...basis, rooster: rooster(7) }).rooster).toBeDefined();
  });
  it("vraagt minstens één vakje", () => {
    expect(controleerIndienen({ ...basis, rooster: leegRooster() }).rooster).toMatch(/minstens één/);
  });
});

describe("validatie bij indienen", () => {
  it("meldt verplichte velden", () => {
    const f = controleerIndienen({ ...basis, huidigeWtf: null, gewensteWtf: null, verlof: null, kinderenOpCals: null });
    expect(Object.keys(f).sort()).toEqual(["huidigeWtf", "kinderenOpCals"]);
  });
  it("accepteert lege gewenste WTF en leeg verlof (verlof telt dan als 0)", () => {
    const f = controleerIndienen({ ...basis, gewensteWtf: null, verlof: null, rooster: rooster(6) });
    expect(f).toEqual({});
    expect(controleerIndienen({ ...basis, verlof: null, rooster: rooster(7) }).rooster).toMatch(/maximaal 6/);
  });
  it("weigert verlof gelijk aan of groter dan de WTF", () => {
    expect(controleerIndienen({ ...basis, huidigeWtf: 50, verlof: 50 }).verlof).toMatch(/hoger zijn dan 0/);
  });
  it("accepteert alleen numerieke WTF-waarden uit de lijst", () => {
    expect(parseInvoer({ ...basis, huidigeWtf: "0,8" }).ok).toBe(false);
    expect(parseInvoer({ ...basis, huidigeWtf: 85 }).ok).toBe(false);
    expect(parseInvoer({ ...basis, verlof: 0 }).ok).toBe(true);
  });
  it("weigert een ongeldig rooster", () => {
    expect(parseInvoer({ ...basis, rooster: [4, ...leegRooster().slice(1)] }).ok).toBe(false);
    expect(parseInvoer({ ...basis, rooster: [1, 2] }).ok).toBe(false);
  });
  it("zet lege tekst om naar null en knipt te lange tekst af met een fout", () => {
    const r = parseInvoer({ ...basis, toelichting: "   " });
    expect(r.ok && r.data.toelichting).toBeNull();
    expect(parseInvoer({ ...basis, toelichting: "x".repeat(2001) }).ok).toBe(false);
  });
});

describe("verschillen origineel/aangepast", () => {
  it("markeert gewijzigde vakjes", () => {
    const o = rooster(2); const a = [...o] as Rooster; a[1] = 3; a[5] = 1;
    expect([...verschillen(o, a)]).toEqual([1, 5]);
    expect(wijzigingenTekst(o, a)).toEqual(["Ma2: 1 → 3", "Ma6: leeg → 1"]);
    expect(verschillen(o, null).size).toBe(0);
  });
});
