import { describe, expect, it } from "vitest";
import { BOM, bestandsnaam, csvRegel, csvVeld, exportPerMedewerker, exportTotaal, TOTAAL_KOPPEN } from "@/lib/csv";
import type { FormulierDetail } from "@/lib/formulieren";
import { leegRooster, type Rooster } from "@/lib/rooster";
import { zoekWtfRij } from "@/lib/wtf";

function detail(over: Partial<FormulierDetail> = {}): FormulierDetail {
  const o = leegRooster(); o[0] = 1; o[7] = 2; o[29] = 3;
  return {
    id: "f1", userId: "u1", naam: "Anna de Vries", afkorting: "VRA", email: "anna@test.cals.nl", schooljaar: "2026-2027",
    huidigeWtf: 80, gewensteWtf: 70, verlof: 0, inzetbaarheid: 80, wtfRij: zoekWtfRij(80),
    leeftijdKinderen: "4, 7", kinderenOpCals: true, klassenKinderen: "2B",
    toelichting: 'Woensdag; liever "niet" laat\nTweede regel', status: "GOEDGEKEURD", vorigeStatus: null,
    ingediendOp: new Date("2026-12-01T10:00:00Z"), origineel: o, aangepast: null, aangepastDoor: null, aangepastOp: null,
    verwerktDoor: null, verwerktOp: null,
    beoordelingen: [{ besluit: "GOEDGEKEURD", feedback: "Akkoord; zie aanpassing", auteur: "Sanne", op: new Date("2026-12-02T10:00:00Z") }],
    historie: [], ...over,
  };
}

/** Eenvoudige CSV-parser (puntkomma, aanhalingstekens) om de export terug te lezen. */
function parse(csv: string): string[][] {
  const rijen: string[][] = []; let rij: string[] = []; let veld = ""; let q = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (q) {
      if (c === '"' && csv[i + 1] === '"') { veld += '"'; i++; }
      else if (c === '"') q = false;
      else veld += c;
    } else if (c === '"') q = true;
    else if (c === ";") { rij.push(veld); veld = ""; }
    else if (c === "\r" && csv[i + 1] === "\n") { rij.push(veld); rijen.push(rij); rij = []; veld = ""; i++; }
    else veld += c;
  }
  return rijen;
}

describe("csvVeld", () => {
  it("laat gewone tekst ongemoeid", () => expect(csvVeld("Anna")).toBe("Anna"));
  it("zet velden met een puntkomma tussen aanhalingstekens", () => expect(csvVeld("a;b")).toBe('"a;b"'));
  it("verdubbelt aanhalingstekens", () => expect(csvVeld('zeg "hoi"')).toBe('"zeg ""hoi"""'));
  it("ondersteunt regeleinden binnen een veld", () => expect(csvVeld("a\nb")).toBe('"a\nb"'));
  it("gebruikt een decimale komma voor getallen", () => expect(csvVeld(0.8)).toBe("0,8"));
  it("leeg voor null/undefined", () => { expect(csvVeld(null)).toBe(""); expect(csvVeld(undefined)).toBe(""); });
  it("neutraliseert formules (CSV-injectie)", () => {
    expect(csvVeld("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvVeld("+31")).toBe("'+31");
    expect(csvVeld("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvVeld("-1")).toBe("'-1");
  });
  it("csvRegel scheidt met puntkomma", () => expect(csvRegel(["a", 1, null, "b;c"])).toBe('a;1;;"b;c"'));
});

describe("export per medewerker", () => {
  it("begint met BOM, gebruikt CRLF en bevat het rooster als dag-bij-uur-tabel", () => {
    const csv = exportPerMedewerker(detail());
    expect(csv.startsWith(BOM)).toBe(true);
    const rijen = parse(csv.slice(1));
    expect(rijen).toContainEqual(["Toelichting", 'Woensdag; liever "niet" laat\nTweede regel']);
    expect(rijen).toContainEqual(["Feedback schoolleider", "Akkoord; zie aanpassing"]);
    const start = rijen.findIndex((r) => r[0] === "Origineel");
    expect(rijen[start]).toEqual(["Origineel", "1", "2", "3", "4", "5", "6"]);
    expect(rijen[start + 1]).toEqual(["Maandag", "1", "", "", "", "", ""]);
    expect(rijen[start + 2]).toEqual(["Dinsdag", "", "2", "", "", "", ""]);
    expect(rijen[start + 5]).toEqual(["Vrijdag", "", "", "", "", "", "3"]);
    expect(rijen.some((r) => r[0] === "Aangepast")).toBe(false);
  });
  it("zet het aangepaste rooster eronder als dat er is", () => {
    const a = leegRooster() as Rooster; a[1] = 1;
    const rijen = parse(exportPerMedewerker(detail({ aangepast: a, aangepastDoor: "Sanne", aangepastOp: new Date() })).slice(1));
    const start = rijen.findIndex((r) => r[0] === "Aangepast");
    expect(start).toBeGreaterThan(rijen.findIndex((r) => r[0] === "Origineel"));
    expect(rijen[start + 1]).toEqual(["Maandag", "", "1", "", "", "", ""]);
  });
});

describe("totaalexport", () => {
  it("heeft een kop met alle velden plus Ma1..Vr6 en AMa1..AVr6", () => {
    expect(TOTAAL_KOPPEN.filter((k) => /^(Ma|Di|Wo|Do|Vr)[1-6]$/.test(k))).toHaveLength(30);
    expect(TOTAAL_KOPPEN.filter((k) => /^A(Ma|Di|Wo|Do|Vr)[1-6]$/.test(k))).toHaveLength(30);
    expect(TOTAAL_KOPPEN.slice(-60)[0]).toBe("Ma1");
    expect(TOTAAL_KOPPEN.at(-1)).toBe("AVr6");
  });
  it("één rij per medewerker met evenveel kolommen als de kop, ook met lastige tekst", () => {
    const a = leegRooster() as Rooster; a[29] = 2;
    const csv = exportTotaal([detail(), detail({ naam: 'Bram "B" Jansen; jr.', toelichting: "=1+1", aangepast: a })]);
    const rijen = parse(csv.slice(1));
    expect(rijen).toHaveLength(3);
    for (const r of rijen) expect(r).toHaveLength(TOTAAL_KOPPEN.length);
    expect(rijen[2][0]).toBe('Bram "B" Jansen; jr.');
    expect(rijen[2][TOTAAL_KOPPEN.indexOf("Toelichting")]).toBe("'=1+1");
    expect(rijen[1][TOTAAL_KOPPEN.indexOf("Ma1")]).toBe("1");
    expect(rijen[1][TOTAAL_KOPPEN.indexOf("AVr6")]).toBe("");
    expect(rijen[2][TOTAAL_KOPPEN.indexOf("AVr6")]).toBe("2");
    expect(rijen[1][TOTAAL_KOPPEN.indexOf("Huidige WTF")]).toBe("0,8");
    expect(rijen[1][TOTAAL_KOPPEN.indexOf("Prio 2")]).toBe("1");
  });
  it("maakt veilige bestandsnamen", () => expect(bestandsnaam("rooster", "2026-2027", "V/R A")).toBe("rooster_2026-2027_V_R_A"));
});
