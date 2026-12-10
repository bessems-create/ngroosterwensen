/**
 * Verwijdert alle testgebruikers (@test.cals.nl) met hun formulieren, beoordelingen en sessies.
 * Gebruik: npm run demo-verwijderen [-- --bevestig]
 * Stopt als een testaccount iets heeft vastgelegd bij een formulier van een echte gebruiker.
 */
import { db } from "./client";

const DOMEIN = "@test.cals.nl";
const bevestig = process.argv.includes("--bevestig");

async function main() {
  const test = await db.user.findMany({ where: { email: { endsWith: DOMEIN } }, select: { id: true, email: true } });
  const ids = test.map((u) => u.id);
  if (ids.length === 0) return console.log("Geen testgebruikers gevonden.");

  const bijEchteFormulieren = { formulier: { userId: { notIn: ids } } };
  const sporen =
    (await db.beoordeling.count({ where: { auteurId: { in: ids }, ...bijEchteFormulieren } })) +
    (await db.statusWijziging.count({ where: { doorId: { in: ids }, ...bijEchteFormulieren } })) +
    (await db.formulier.count({
      where: { userId: { notIn: ids }, OR: [{ aangepastDoorId: { in: ids } }, { verwerktDoorId: { in: ids } }] },
    }));
  if (sporen > 0) {
    console.log("Testaccounts hebben al iets vastgelegd bij formulieren van echte gebruikers. Er is niets verwijderd.");
    process.exitCode = 1;
    return;
  }
  if (!bevestig) {
    console.log(`${ids.length} testgebruiker(s) zouden worden verwijderd:\n${test.map((u) => `  ${u.email}`).join("\n")}\nVoeg --bevestig toe.`);
    return;
  }
  await db.$transaction([
    db.formulier.deleteMany({ where: { userId: { in: ids } } }), // cellen, beoordelingen, historie en indieningen via cascade
    db.user.deleteMany({ where: { id: { in: ids } } }),
  ]);
  console.log(`${ids.length} testgebruiker(s) en hun gegevens zijn verwijderd.`);
}

main().finally(() => db.$disconnect());
