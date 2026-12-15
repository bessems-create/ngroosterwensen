import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Rol } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import {
  hashToken,
  isGeblokkeerd,
  nieuwToken,
  registreerMislukt,
  SESSIE_COOKIE,
  SESSIE_DUUR_MS,
  wisPogingen,
} from "@/lib/sessie-token";
import { vereisTester, vindTestAccount } from "@/lib/testmodus";
import { controleerWachtwoord } from "@/lib/wachtwoord";

export interface Gebruiker {
  id: string;
  rol: Rol;
  naam: string;
  afkorting: string;
  email: string;
}

// Vaste hash om bij een onbekend e-mailadres even lang te rekenen (geen verschil in reactietijd).
const DUMMY_HASH = "$argon2id$v=19$m=19456,t=2,p=1$iY7rBuEM6juvjqZDI7bjQA$RDx+qeqcZZkse6Fqsr/+fic//eTlXyWGvB0G/giZ2uM";

export type InlogResultaat = { ok: true; rol: Rol } | { ok: false; fout: string };

export async function inloggen(emailRuw: string, wachtwoord: string): Promise<InlogResultaat> {
  const email = emailRuw.trim().toLowerCase();
  if (!email || !wachtwoord) return { ok: false, fout: "Vul je e-mailadres en wachtwoord in." };
  if (isGeblokkeerd(email)) {
    return { ok: false, fout: "Te veel mislukte pogingen. Probeer het over 15 minuten opnieuw." };
  }
  const user = await prisma.user.findUnique({ where: { email } });
  const geldig = await controleerWachtwoord(user?.wachtwoordHash ?? DUMMY_HASH, wachtwoord);
  if (!user || !user.actief || !geldig) {
    registreerMislukt(email);
    return { ok: false, fout: "E-mailadres of wachtwoord klopt niet." };
  }
  wisPogingen(email);
  await startSessie(user.id);
  return { ok: true, rol: user.rol };
}

async function startSessie(userId: string): Promise<void> {
  const token = nieuwToken();
  const verlooptOp = new Date(Date.now() + SESSIE_DUUR_MS);
  await prisma.sessie.deleteMany({ where: { verlooptOp: { lt: new Date() } } });
  await prisma.sessie.create({ data: { tokenHash: hashToken(token), userId, verlooptOp } });
  (await cookies()).set(SESSIE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: verlooptOp,
  });
}

/**
 * Testmodus: van het ene testaccount naar het andere wisselen zonder opnieuw in te loggen.
 * Alleen een ingelogd testaccount kan dit, alleen naar een ander testaccount, en alleen als testmodus aan staat.
 */
export async function wisselNaarTestAccount(doelId: string): Promise<Rol> {
  vereisTester(await huidigeGebruiker());
  const doel = await vindTestAccount(doelId);
  await uitloggen();
  await startSessie(doel.id);
  return doel.rol;
}

export async function uitloggen(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSIE_COOKIE)?.value;
  if (token) await prisma.sessie.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSIE_COOKIE);
}

/** De ingelogde gebruiker, of null. Eén databasevraag per request. */
export const huidigeGebruiker = cache(async (): Promise<Gebruiker | null> => {
  const token = (await cookies()).get(SESSIE_COOKIE)?.value;
  if (!token) return null;
  const sessie = await prisma.sessie.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!sessie || sessie.verlooptOp < new Date() || !sessie.user.actief) return null;
  const { id, rol, naam, afkorting, email } = sessie.user;
  return { id, rol, naam, afkorting, email };
});

export const START_PAGINA: Record<Rol, string> = {
  MEDEWERKER: "/formulier",
  SCHOOLLEIDER: "/schoolleider",
  ROOSTERMAKER: "/roostermaker",
};

/** Voor pagina's: stuurt naar inloggen of naar de eigen startpagina als de rol niet klopt. */
export async function vereisPagina(...rollen: Rol[]): Promise<Gebruiker> {
  const g = await huidigeGebruiker();
  if (!g) redirect("/inloggen");
  if (!rollen.includes(g.rol)) redirect(START_PAGINA[g.rol]);
  return g;
}
