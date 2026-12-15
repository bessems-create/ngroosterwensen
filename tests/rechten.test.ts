/**
 * Integratietests tegen een echte (test)database: rechten per rol en de statusflow
 * zoals de server ze afdwingt.
 */
import { beforeEach, describe, expect, it } from "vitest";
import type { Rol } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { Geweigerd, NietGevonden, ValidatieFout } from "@/lib/fouten";
import {
  alleDetails, beoordeel, dienIn, exportDetail, haalEigenFormulier, haalFormulier, lijstVoorRoostermaker,
  lijstVoorSchoolleider, maakAfvinkenOngedaan, passRoosterAan, slaConceptOp, totaalOverzicht, trekIn, vinkAf,
  zetAanpassingTerug, type Actor,
} from "@/lib/formulieren";
import { leegRooster, type Rooster } from "@/lib/rooster";

let mw: Actor, mw2: Actor, sl: Actor, rm: Actor;

async function gebruiker(email: string, rol: Rol): Promise<Actor> {
  const u = await prisma.user.create({ data: { email, naam: email, afkorting: email.slice(0, 3).toUpperCase(), rol, wachtwoordHash: "x" } });
  return { id: u.id, rol: u.rol };
}

function rooster(n: number): Rooster {
  const r = leegRooster();
  for (let i = 0; i < n; i++) r[i] = 1;
  return r;
}

const invoer = (n = 3) => ({
  huidigeWtf: 80, gewensteWtf: 80, verlof: 0, leeftijdKinderen: "", kinderenOpCals: false,
  klassenKinderen: "", toelichting: "Test", rooster: rooster(n),
});

async function ingediend(actor = mw) {
  await haalEigenFormulier(actor);
  await dienIn(actor, invoer());
  return (await haalEigenFormulier(actor)).id;
}

beforeEach(async () => {
  await prisma.roosterCel.deleteMany();
  await prisma.beoordeling.deleteMany();
  await prisma.statusWijziging.deleteMany();
  await prisma.indiening.deleteMany();
  await prisma.formulier.deleteMany();
  await prisma.sessie.deleteMany();
  await prisma.user.deleteMany();
  mw = await gebruiker("mw@test.nl", "MEDEWERKER");
  mw2 = await gebruiker("mw2@test.nl", "MEDEWERKER");
  sl = await gebruiker("sl@test.nl", "SCHOOLLEIDER");
  rm = await gebruiker("rm@test.nl", "ROOSTERMAKER");
});

describe("niet ingelogd", () => {
  it("wordt overal geweigerd", async () => {
    await expect(haalEigenFormulier(null)).rejects.toThrow(Geweigerd);
    await expect(lijstVoorSchoolleider(null)).rejects.toThrow(Geweigerd);
    await expect(alleDetails(null)).rejects.toThrow(Geweigerd);
    await expect(vinkAf(null, "x")).rejects.toThrow(Geweigerd);
  });
});

describe("medewerker", () => {
  it("kan het eigen formulier opslaan, indienen en intrekken", async () => {
    await haalEigenFormulier(mw);
    await slaConceptOp(mw, invoer());
    await dienIn(mw, invoer());
    expect((await haalEigenFormulier(mw)).status).toBe("INGEDIEND");
    await trekIn(mw);
    const f = await haalEigenFormulier(mw);
    expect(f.status).toBe("CONCEPT");
    const indieningen = await prisma.indiening.findMany({ where: { formulierId: f.id } });
    expect(indieningen).toHaveLength(1);
    expect(indieningen[0].ingetrokkenOp).not.toBeNull();
    await dienIn(mw, invoer(4));
    expect(await prisma.indiening.count({ where: { formulierId: f.id } })).toBe(2);
  });

  it("kan na indienen niet meer wijzigen zonder intrekken", async () => {
    await ingediend();
    await expect(slaConceptOp(mw, invoer())).rejects.toThrow(Geweigerd);
  });

  it("kan geen formulier van een ander inzien", async () => {
    const id = await ingediend(mw2);
    await expect(haalFormulier(mw, id)).rejects.toThrow(Geweigerd);
  });

  it("mag niet beoordelen, aanpassen, afvinken of exporteren", async () => {
    const id = await ingediend();
    await expect(beoordeel(mw, id, { besluit: "GOEDGEKEURD", feedback: "" })).rejects.toThrow(Geweigerd);
    await expect(passRoosterAan(mw, id, rooster(1))).rejects.toThrow(Geweigerd);
    await expect(vinkAf(mw, id)).rejects.toThrow(Geweigerd);
    await expect(exportDetail(mw, id)).rejects.toThrow(Geweigerd);
    await expect(alleDetails(mw)).rejects.toThrow(Geweigerd);
    await expect(totaalOverzicht(mw)).rejects.toThrow(Geweigerd);
  });

  it("kan niet meer vakjes indienen dan toegestaan (0,8 FTE = 6)", async () => {
    await haalEigenFormulier(mw);
    await expect(dienIn(mw, invoer(7))).rejects.toThrow(ValidatieFout);
  });

  it("kan niet intrekken na verwerking", async () => {
    const id = await ingediend();
    await beoordeel(sl, id, { besluit: "GOEDGEKEURD", feedback: "" });
    await vinkAf(rm, id);
    await expect(trekIn(mw)).rejects.toThrow(Geweigerd);
  });
});

describe("schoolleider", () => {
  it("ziet geen concepten", async () => {
    await haalEigenFormulier(mw);
    const f = await haalEigenFormulier(mw);
    await expect(haalFormulier(sl, f.id)).rejects.toThrow(NietGevonden);
    expect((await lijstVoorSchoolleider(sl)).teBeoordelen).toHaveLength(0);
  });

  it("beoordeelt met feedback en historie", async () => {
    const id = await ingediend();
    await beoordeel(sl, id, { besluit: "IN_BEHANDELING", feedback: "Even kijken" });
    await beoordeel(sl, id, { besluit: "AFGEWEZEN", feedback: "Niet haalbaar" });
    const f = await haalFormulier(sl, id);
    expect(f.status).toBe("AFGEWEZEN");
    expect(f.beoordelingen.map((b) => b.besluit)).toEqual(["AFGEWEZEN", "IN_BEHANDELING"]);
    expect(f.beoordelingen[0].auteur).toBe("sl@test.nl");
    expect((await lijstVoorSchoolleider(sl)).afgehandeld).toHaveLength(1);
  });

  it("geeft terug waarover de medewerker een mail krijgt", async () => {
    const id = await ingediend();
    const m = await beoordeel(sl, id, { besluit: "IN_BEHANDELING", feedback: "" });
    expect(m).toMatchObject({
      aan: { naam: "mw@test.nl", email: "mw@test.nl" }, schoolleider: "sl@test.nl",
      schooljaar: "2026-2027", van: "INGEDIEND", besluit: "IN_BEHANDELING",
    });
    // Nog een keer opslaan zonder feedback: niets nieuws, dus geen mail.
    expect(await beoordeel(sl, id, { besluit: "IN_BEHANDELING", feedback: "" })).toBeNull();
    expect(await beoordeel(sl, id, { besluit: "IN_BEHANDELING", feedback: " Bijna klaar " })).toMatchObject({ feedback: "Bijna klaar" });
    expect(await beoordeel(sl, id, { besluit: "GOEDGEKEURD", feedback: "" })).toMatchObject({ van: "IN_BEHANDELING", besluit: "GOEDGEKEURD" });
  });

  it("moet feedback geven bij afwijzen", async () => {
    const id = await ingediend();
    await expect(beoordeel(sl, id, { besluit: "AFGEWEZEN", feedback: " " })).rejects.toThrow(ValidatieFout);
  });

  it("past het rooster aan zonder het origineel te overschrijven, en kan terugzetten", async () => {
    const id = await ingediend();
    const aangepast = rooster(3); aangepast[0] = 2; aangepast[10] = 3;
    await passRoosterAan(sl, id, aangepast);
    let f = await haalFormulier(mw, id);
    expect(f.origineel).toEqual(rooster(3));
    expect(f.aangepast).toEqual(aangepast);
    expect(f.aangepastDoor).toBe("sl@test.nl");
    await zetAanpassingTerug(sl, id);
    f = await haalFormulier(mw, id);
    expect(f.aangepast).toBeNull();
    expect(f.origineel).toEqual(rooster(3));
  });

  it("houdt zich aan dezelfde vakjeslimiet", async () => {
    const id = await ingediend();
    await expect(passRoosterAan(sl, id, rooster(7))).rejects.toThrow(ValidatieFout);
    await expect(passRoosterAan(sl, id, [9])).rejects.toThrow(ValidatieFout);
  });

  it("mag niet afvinken en niet aanpassen na verwerking", async () => {
    const id = await ingediend();
    await expect(vinkAf(sl, id)).rejects.toThrow(Geweigerd);
    await beoordeel(sl, id, { besluit: "GOEDGEKEURD", feedback: "" });
    await vinkAf(rm, id);
    await expect(passRoosterAan(sl, id, rooster(1))).rejects.toThrow(Geweigerd);
    await expect(beoordeel(sl, id, { besluit: "AFGEWEZEN", feedback: "x" })).rejects.toThrow(Geweigerd);
  });
});

describe("roostermaker", () => {
  it("vinkt af en maakt dat ongedaan, met wie en wanneer", async () => {
    const id = await ingediend();
    await expect(vinkAf(rm, id)).rejects.toThrow(Geweigerd); // nog niet beoordeeld
    await beoordeel(sl, id, { besluit: "GOEDGEKEURD", feedback: "" });
    await vinkAf(rm, id);
    let f = await haalFormulier(rm, id);
    expect(f.status).toBe("VERWERKT");
    expect(f.verwerktDoor).toBe("rm@test.nl");
    expect(f.verwerktOp).toBeInstanceOf(Date);
    expect((await lijstVoorRoostermaker(rm)).verwerkt).toHaveLength(1);
    await maakAfvinkenOngedaan(rm, id);
    f = await haalFormulier(rm, id);
    expect(f.status).toBe("GOEDGEKEURD");
    expect(f.verwerktOp).toBeNull();
  });

  it("is alleen-lezen: geen beoordeling of aanpassing", async () => {
    const id = await ingediend();
    await expect(beoordeel(rm, id, { besluit: "GOEDGEKEURD", feedback: "" })).rejects.toThrow(Geweigerd);
    await expect(passRoosterAan(rm, id, rooster(1))).rejects.toThrow(Geweigerd);
    await expect(zetAanpassingTerug(rm, id)).rejects.toThrow(Geweigerd);
    await expect(haalEigenFormulier(rm)).rejects.toThrow(Geweigerd);
  });

  it("ziet in het totaaloverzicht één rij per medewerker", async () => {
    await ingediend();
    const rijen = await totaalOverzicht(rm);
    expect(rijen).toHaveLength(2);
    expect(rijen.find((r) => r.userId === mw.id)?.vakjes).toBe(3);
    expect(rijen.find((r) => r.userId === mw2.id)?.status).toBeNull();
    expect((await alleDetails(rm))).toHaveLength(1);
  });
});
