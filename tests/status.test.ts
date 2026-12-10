import { describe, expect, it } from "vitest";
import type { Rol, Status } from "@/generated/prisma/enums";
import { bepaalOvergang, magOvergang, OVERGANGEN, StatusFout, type Actie } from "@/lib/status";

const STATUSSEN: Status[] = ["CONCEPT", "INGEDIEND", "IN_BEHANDELING", "GOEDGEKEURD", "AFGEWEZEN", "VERWERKT"];
const ROLLEN: Rol[] = ["MEDEWERKER", "SCHOOLLEIDER", "ROOSTERMAKER"];

describe("statusovergangen", () => {
  it("volgt de flow ingediend -> in behandeling -> goedgekeurd/afgewezen -> verwerkt", () => {
    expect(bepaalOvergang("indienen", "MEDEWERKER", "CONCEPT")).toBe("INGEDIEND");
    expect(bepaalOvergang("inBehandeling", "SCHOOLLEIDER", "INGEDIEND")).toBe("IN_BEHANDELING");
    expect(bepaalOvergang("goedkeuren", "SCHOOLLEIDER", "IN_BEHANDELING")).toBe("GOEDGEKEURD");
    expect(bepaalOvergang("afwijzen", "SCHOOLLEIDER", "IN_BEHANDELING")).toBe("AFGEWEZEN");
    expect(bepaalOvergang("afvinken", "ROOSTERMAKER", "GOEDGEKEURD")).toBe("VERWERKT");
    expect(bepaalOvergang("afvinken", "ROOSTERMAKER", "AFGEWEZEN")).toBe("VERWERKT");
  });

  it("afvinken ongedaan maken zet de vorige status terug", () => {
    expect(bepaalOvergang("afvinkenOngedaan", "ROOSTERMAKER", "VERWERKT", "AFGEWEZEN")).toBe("AFGEWEZEN");
    expect(() => bepaalOvergang("afvinkenOngedaan", "ROOSTERMAKER", "VERWERKT", null)).toThrow(StatusFout);
  });

  it("intrekken kan tot het formulier verwerkt is", () => {
    for (const s of ["INGEDIEND", "IN_BEHANDELING", "GOEDGEKEURD", "AFGEWEZEN"] as Status[]) {
      expect(bepaalOvergang("intrekken", "MEDEWERKER", s)).toBe("CONCEPT");
    }
    expect(magOvergang("intrekken", "MEDEWERKER", "VERWERKT")).toBe(false);
    expect(magOvergang("intrekken", "MEDEWERKER", "CONCEPT")).toBe(false);
  });

  it("weigert overgangen die niet in de tabel staan", () => {
    expect(magOvergang("afvinken", "ROOSTERMAKER", "INGEDIEND")).toBe(false);
    expect(magOvergang("afvinken", "ROOSTERMAKER", "IN_BEHANDELING")).toBe(false);
    expect(magOvergang("goedkeuren", "SCHOOLLEIDER", "CONCEPT")).toBe(false);
    expect(magOvergang("goedkeuren", "SCHOOLLEIDER", "VERWERKT")).toBe(false);
    expect(magOvergang("indienen", "MEDEWERKER", "INGEDIEND")).toBe(false);
  });

  it("elke actie mag alleen door de eigen rol, in elke status", () => {
    const acties = OVERGANGEN.map((o) => o.actie) as Actie[];
    for (const actie of acties) {
      const juisteRol = OVERGANGEN.find((o) => o.actie === actie)!.rol;
      for (const rol of ROLLEN.filter((r) => r !== juisteRol)) {
        for (const s of STATUSSEN) expect(magOvergang(actie, rol, s, "GOEDGEKEURD")).toBe(false);
      }
    }
  });

  it("niets leidt uit VERWERKT behalve ongedaan maken", () => {
    const uit = OVERGANGEN.filter((o) => o.van.includes("VERWERKT")).map((o) => o.actie);
    expect(uit).toEqual(["afvinkenOngedaan"]);
  });
});
