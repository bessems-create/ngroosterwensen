/**
 * Verwijdert een medewerker met al diens formulieren en sessies (recht op vergetelheid).
 * Gebruik: npm run verwijder-medewerker -- <email> [--bevestig]
 * Beoordelingen en historie die deze persoon als schoolleider of roostermaker heeft vastgelegd,
 * blijven bij andere formulieren staan; verwijder zo iemand dan liever niet maar zet actief = false.
 */
import { db } from "./client";

const email = process.argv[2]?.toLowerCase();
const bevestig = process.argv.includes("--bevestig");

async function main() {
  if (!email) {
    console.error("Gebruik: npm run verwijder-medewerker -- <email> [--bevestig]");
    process.exit(1);
  }
  const user = await db.user.findUnique({ where: { email }, include: { _count: { select: { formulieren: true } } } });
  if (!user) {
    console.log("Geen gebruiker met dit e-mailadres.");
    return;
  }
  if (user.rol !== "MEDEWERKER") {
    console.log("Dit is geen medewerker. Zet het account op inactief in plaats van te verwijderen.");
    return;
  }
  if (!bevestig) {
    console.log(`${user.naam} met ${user._count.formulieren} formulier(en) zou worden verwijderd. Voeg --bevestig toe.`);
    return;
  }
  await db.statusWijziging.deleteMany({ where: { doorId: user.id } });
  await db.user.delete({ where: { id: user.id } }); // formulieren en sessies via cascade
  console.log(`${user.naam} en alle bijbehorende gegevens zijn verwijderd.`);
}

main().finally(() => db.$disconnect());
