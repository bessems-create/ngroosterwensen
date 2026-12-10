/**
 * Verwijdert alle formulieren (met roosters, beoordelingen en historie) van een schooljaar,
 * plus verlopen sessies. Gebruik: npm run opschonen -- 2026-2027 [--bevestig]
 * Zonder --bevestig wordt alleen getoond wat er verwijderd zou worden.
 */
import { db } from "./client";

const schooljaar = process.argv[2];
const bevestig = process.argv.includes("--bevestig");

async function main() {
  if (!schooljaar || !/^\d{4}-\d{4}$/.test(schooljaar)) {
    console.error("Gebruik: npm run opschonen -- <schooljaar, bijv. 2026-2027> [--bevestig]");
    process.exit(1);
  }
  const aantal = await db.formulier.count({ where: { schooljaar } });
  if (!bevestig) {
    console.log(`${aantal} formulier(en) van ${schooljaar} zouden worden verwijderd. Voeg --bevestig toe om echt te verwijderen.`);
    return;
  }
  // Roosters, beoordelingen, statuswijzigingen en indieningen gaan mee via onDelete: Cascade.
  const r = await db.formulier.deleteMany({ where: { schooljaar } });
  const s = await db.sessie.deleteMany({ where: { verlooptOp: { lt: new Date() } } });
  console.log(`${r.count} formulier(en) van ${schooljaar} verwijderd, ${s.count} verlopen sessie(s) opgeruimd.`);
}

main().finally(() => db.$disconnect());
