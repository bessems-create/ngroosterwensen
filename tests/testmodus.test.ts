/** Testmodus: wie mag wisselen, naar wie, en het aanmaken van test-medewerkers. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { Geweigerd, ValidatieFout } from "@/lib/fouten";
import { maakAfkorting, maakTestAccount, magTesten, testAccounts, vindTestAccount } from "@/lib/testmodus";
import { testmodusAan } from "@/lib/testmodus-constanten";
import { controleerWachtwoord } from "@/lib/wachtwoord";

const tester = { email: "test@test.cals.nl" };
const echt = { email: "p.ubels@cals.nl" };

beforeEach(async () => {
  await prisma.formulier.deleteMany();
  await prisma.sessie.deleteMany();
  await prisma.user.deleteMany();
});
afterEach(() => vi.unstubAllEnvs());

describe("testmodus aan of uit", () => {
  it("staat lokaal aan en online alleen met DEMO_GEGEVENS=ja", () => {
    expect(testmodusAan({ NODE_ENV: "development" })).toBe(true);
    expect(testmodusAan({ NODE_ENV: "production" })).toBe(false);
    expect(testmodusAan({ NODE_ENV: "production", DEMO_GEGEVENS: "" })).toBe(false);
    expect(testmodusAan({ NODE_ENV: "production", DEMO_GEGEVENS: "ja" })).toBe(true);
    for (const w of ["Ja", " ja ", '"ja"', "true", "1"]) expect(testmodusAan({ NODE_ENV: "production", DEMO_GEGEVENS: w })).toBe(true);
    for (const w of ["nee", "false", "0"]) expect(testmodusAan({ NODE_ENV: "production", DEMO_GEGEVENS: w })).toBe(false);
  });

  it("is alleen voor testaccounts", () => {
    expect(magTesten(tester)).toBe(true);
    expect(magTesten({ email: "Anna@TEST.cals.nl" })).toBe(true);
    expect(magTesten(echt)).toBe(false);
    expect(magTesten({ email: "x@test.cals.nl.evil.nl" })).toBe(false);
    expect(magTesten(null)).toBe(false);
  });

  it("is online uit zonder DEMO_GEGEVENS", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DEMO_GEGEVENS", "");
    expect(magTesten(tester)).toBe(false);
  });
});

describe("wisselen", () => {
  it("kan alleen naar een actief testaccount", async () => {
    const t = await prisma.user.create({ data: { email: "anna@test.cals.nl", naam: "Anna", afkorting: "ANN", rol: "MEDEWERKER", wachtwoordHash: "x" } });
    const e = await prisma.user.create({ data: { email: "sl@cals.nl", naam: "Echte SL", afkorting: "SLE", rol: "SCHOOLLEIDER", wachtwoordHash: "x" } });
    const uit = await prisma.user.create({ data: { email: "oud@test.cals.nl", naam: "Oud", afkorting: "OUD", rol: "MEDEWERKER", wachtwoordHash: "x", actief: false } });
    await expect(vindTestAccount(t.id)).resolves.toMatchObject({ id: t.id, rol: "MEDEWERKER" });
    await expect(vindTestAccount(e.id)).rejects.toThrow(Geweigerd);
    await expect(vindTestAccount(uit.id)).rejects.toThrow(Geweigerd);
    await expect(vindTestAccount("bestaat-niet")).rejects.toThrow(Geweigerd);
    expect((await testAccounts()).map((a) => a.id)).toEqual([t.id]);
  });
});

describe("test-medewerker aanmaken", () => {
  it("maakt een testaccount met het testwachtwoord", async () => {
    const u = await maakTestAccount(tester, { naam: "Piet de Boer", rol: "MEDEWERKER" });
    expect(u.email).toMatch(/^piet\.de\.boer\.[0-9a-f]{4}@test\.cals\.nl$/);
    const db = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(db.afkorting).toBe("BOP");
    expect(await controleerWachtwoord(db.wachtwoordHash, "Roosterwens2026!")).toBe(true);
  });

  it("verzint een naam als die leeg is", async () => {
    const a = await maakTestAccount(tester, { naam: "  " });
    const b = await maakTestAccount(tester, {});
    const c = await maakTestAccount(tester, { rol: "ROOSTERMAKER" });
    expect([a.naam, b.naam, c.naam]).toEqual(["Testmedewerker 1", "Testmedewerker 2", "Testroostermaker 1"]);
    expect(c.rol).toBe("ROOSTERMAKER");
  });

  it("weigert echte gebruikers en ongeldige invoer", async () => {
    await expect(maakTestAccount(echt, { naam: "X" })).rejects.toThrow(Geweigerd);
    await expect(maakTestAccount(null, { naam: "X" })).rejects.toThrow(Geweigerd);
    await expect(maakTestAccount(tester, { naam: "X", rol: "BEHEERDER" })).rejects.toThrow(ValidatieFout);
    await expect(maakTestAccount(tester, { naam: "x".repeat(81) })).rejects.toThrow(ValidatieFout);
    expect(await prisma.user.count()).toBe(0);
  });
});

describe("afkorting", () => {
  it("volgt het patroon van de testgegevens", () => {
    expect(maakAfkorting("Anna de Vries")).toBe("VRA");
    expect(maakAfkorting("Fleur")).toBe("FLE");
    expect(maakAfkorting("Jo")).toBe("JOX");
    expect(maakAfkorting("Émile Zoë")).toBe("ZOE");
    expect(maakAfkorting("")).toBe("TST");
  });
});
