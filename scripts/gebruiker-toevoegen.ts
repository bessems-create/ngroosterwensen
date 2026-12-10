/**
 * Gebruiker aanmaken of wachtwoord/rol bijwerken.
 * Gebruik: npm run gebruiker -- <email> "<naam>" <afkorting> <MEDEWERKER|SCHOOLLEIDER|ROOSTERMAKER>
 * Het wachtwoord wordt gevraagd via de omgevingsvariabele WACHTWOORD (komt dan niet in de shellgeschiedenis
 * als je het zo instelt), of er wordt een willekeurig wachtwoord gemaakt en eenmalig getoond.
 */
import { randomBytes } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { db } from "./client";

const [email, naam, afkorting, rol] = process.argv.slice(2);
const ROLLEN = ["MEDEWERKER", "SCHOOLLEIDER", "ROOSTERMAKER"] as const;

async function main() {
  if (!email || !naam || !afkorting || !ROLLEN.includes(rol as (typeof ROLLEN)[number])) {
    console.error('Gebruik: npm run gebruiker -- <email> "<naam>" <afkorting> <MEDEWERKER|SCHOOLLEIDER|ROOSTERMAKER>');
    process.exit(1);
  }
  const wachtwoord = process.env.WACHTWOORD || randomBytes(9).toString("base64url");
  if (wachtwoord.length < 10) throw new Error("Wachtwoord moet minstens 10 tekens hebben.");
  const data = { naam, afkorting, rol: rol as (typeof ROLLEN)[number], wachtwoordHash: await hash(wachtwoord), actief: true };
  await db.user.upsert({ where: { email: email.toLowerCase() }, update: data, create: { email: email.toLowerCase(), ...data } });
  console.log(`Gebruiker ${email} opgeslagen als ${rol}.`);
  if (!process.env.WACHTWOORD) console.log(`Tijdelijk wachtwoord: ${wachtwoord}`);
}

main().finally(() => db.$disconnect());
