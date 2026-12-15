import "server-only";
import { randomBytes } from "node:crypto";
import type { Rol } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { Geweigerd, ValidatieFout } from "@/lib/fouten";
import { hashWachtwoord } from "@/lib/wachtwoord";
import { isTestEmail, TEST_DOMEIN, TEST_WACHTWOORD, testmodusAan } from "@/lib/testmodus-constanten";

export interface TestAccount {
  id: string;
  naam: string;
  email: string;
  rol: Rol;
}

interface MetEmail {
  email: string;
}

/** Mag deze gebruiker de testbalk gebruiken? Alleen testaccounts, en alleen als testmodus aan staat. */
export function magTesten(g: MetEmail | null): boolean {
  return !!g && testmodusAan() && isTestEmail(g.email);
}

export function vereisTester<T extends MetEmail>(g: T | null): T {
  if (!g || !magTesten(g)) throw new Geweigerd("Testmodus is niet beschikbaar.");
  return g;
}

const ROL_VOLGORDE: Record<Rol, number> = { SCHOOLLEIDER: 0, ROOSTERMAKER: 1, MEDEWERKER: 2 };

/** Alle actieve testaccounts: eerst schoolleider en roostermaker, dan medewerkers op naam. */
export async function testAccounts(): Promise<TestAccount[]> {
  const lijst = await prisma.user.findMany({
    where: { email: { endsWith: TEST_DOMEIN }, actief: true },
    select: { id: true, naam: true, email: true, rol: true },
    orderBy: { naam: "asc" },
  });
  return lijst.sort((a, b) => ROL_VOLGORDE[a.rol] - ROL_VOLGORDE[b.rol]);
}

/** Het testaccount waar naartoe gewisseld mag worden, of een weigering. */
export async function vindTestAccount(id: string): Promise<TestAccount> {
  const u = await prisma.user.findUnique({ where: { id }, select: { id: true, naam: true, email: true, rol: true, actief: true } });
  if (!u || !u.actief || !isTestEmail(u.email)) throw new Geweigerd("Je kunt alleen naar een testaccount wisselen.");
  return { id: u.id, naam: u.naam, email: u.email, rol: u.rol };
}

const ROLLEN: Rol[] = ["MEDEWERKER", "SCHOOLLEIDER", "ROOSTERMAKER"];
const ROL_NAAM: Record<Rol, string> = { MEDEWERKER: "Testmedewerker", SCHOOLLEIDER: "Testschoolleider", ROOSTERMAKER: "Testroostermaker" };

/** "Anna de Vries" -> "VRA", zoals de afkortingen in de testgegevens. */
export function maakAfkorting(naam: string): string {
  const woorden = naam.normalize("NFD").replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  if (woorden.length === 0) return "TST";
  const eerste = woorden[0], laatste = woorden[woorden.length - 1];
  const afk = woorden.length > 1 ? laatste.slice(0, 2) + eerste[0] : eerste.slice(0, 3);
  return afk.toUpperCase().padEnd(3, "X");
}

function slug(naam: string): string {
  return naam.normalize("NFD").replace(/[^A-Za-z0-9]+/g, ".").replace(/^\.|\.$/g, "").toLowerCase().slice(0, 30) || "test";
}

/** Maakt een nieuw testaccount met het vaste testwachtwoord. Alleen voor testers. */
export async function maakTestAccount(actor: MetEmail | null, invoer: { naam?: string; rol?: string }): Promise<TestAccount> {
  vereisTester(actor);
  const rol = (invoer.rol ?? "MEDEWERKER") as Rol;
  if (!ROLLEN.includes(rol)) throw new ValidatieFout({ algemeen: "Kies een geldige rol." });
  let naam = (invoer.naam ?? "").trim().replace(/\s+/g, " ");
  if (naam.length > 80) throw new ValidatieFout({ algemeen: "De naam mag hoogstens 80 tekens hebben." });
  if (!naam) {
    const aantal = await prisma.user.count({ where: { email: { endsWith: TEST_DOMEIN }, rol } });
    naam = `${ROL_NAAM[rol]} ${aantal + 1}`;
  }
  const email = `${slug(naam)}.${randomBytes(2).toString("hex")}${TEST_DOMEIN}`;
  const u = await prisma.user.create({
    data: { email, naam, afkorting: maakAfkorting(naam), rol, wachtwoordHash: await hashWachtwoord(TEST_WACHTWOORD) },
    select: { id: true, naam: true, email: true, rol: true },
  });
  return u;
}
