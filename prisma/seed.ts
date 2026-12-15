/**
 * Testgegevens voor lokaal uitproberen. Wist alle bestaande gegevens!
 * Alle testgebruikers hebben het wachtwoord uit TEST_WACHTWOORD.
 *
 * Met --demo (gebruikt bij het online bouwen) gebeurt alleen iets als DEMO_GEGEVENS=ja
 * én de database nog geen gebruikers heeft. Bestaande gegevens blijven dan altijd staan.
 */
import { hash } from "@node-rs/argon2";
import type { Rol, Status } from "../generated/prisma/enums";
import { demoGegevensAan, TEST_WACHTWOORD, TESTACCOUNT_EMAIL } from "../lib/testmodus-constanten";
import { db } from "../scripts/client";

const SCHOOLJAAR = process.env.SCHOOLJAAR ?? "2026-2027";

/** Het algemene testaccount, met de rolwisselaar in beeld. */
const testaccount = { email: TESTACCOUNT_EMAIL, naam: "Testaccount", afkorting: "TST", rol: "SCHOOLLEIDER" as const };

type Rij = string; // 6 tekens per dag, "." = leeg, "1"-"3" = prioriteit

function cellen(dagen: [Rij, Rij, Rij, Rij, Rij]) {
  const uit: { dag: number; uur: number; prioriteit: number }[] = [];
  dagen.forEach((rij, d) =>
    [...rij].forEach((c, u) => {
      if (c !== ".") uit.push({ dag: d + 1, uur: u + 1, prioriteit: Number(c) });
    }),
  );
  return uit;
}

async function main() {
  if (process.argv.includes("--demo")) {
    if (!demoGegevensAan()) return console.log("Demo-gegevens: uit (DEMO_GEGEVENS is niet 'ja').");
    if ((await db.user.count()) > 0) {
      // Bestaande gegevens blijven staan; alleen het algemene testaccount komt erbij als het nog ontbreekt.
      if (!(await db.user.findUnique({ where: { email: testaccount.email } }))) {
        await db.user.create({ data: { ...testaccount, wachtwoordHash: await hash(TEST_WACHTWOORD) } });
        console.log(`Demo-gegevens: ${testaccount.email} toegevoegd.`);
      }
      return console.log("Demo-gegevens: overgeslagen, er staan al gebruikers in de database.");
    }
    console.log("Demo-gegevens: lege database, testgebruikers worden aangemaakt.");
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("Seed niet uitvoeren in productie.");
  }

  await db.roosterCel.deleteMany();
  await db.beoordeling.deleteMany();
  await db.statusWijziging.deleteMany();
  await db.indiening.deleteMany();
  await db.formulier.deleteMany();
  await db.sessie.deleteMany();
  await db.user.deleteMany();

  const wachtwoordHash = await hash(TEST_WACHTWOORD);
  const maak = (email: string, naam: string, afkorting: string, rol: Rol) =>
    db.user.create({ data: { email, naam, afkorting, rol, wachtwoordHash } });

  await maak(testaccount.email, testaccount.naam, testaccount.afkorting, testaccount.rol);
  const schoolleider = await maak("schoolleider@test.cals.nl", "Sanne Schoolleider", "SCL", "SCHOOLLEIDER");
  const roostermaker = await maak("roostermaker@test.cals.nl", "Rik Roostermaker", "RMK", "ROOSTERMAKER");
  const anna = await maak("anna@test.cals.nl", "Anna de Vries", "VRA", "MEDEWERKER");
  const bram = await maak("bram@test.cals.nl", "Bram Jansen", "JAB", "MEDEWERKER");
  const chris = await maak("chris@test.cals.nl", "Chris Bakker", "BAC", "MEDEWERKER");
  const dewi = await maak("dewi@test.cals.nl", "Dewi Visser", "VID", "MEDEWERKER");
  const eva = await maak("eva@test.cals.nl", "Eva Smit", "SME", "MEDEWERKER");
  await maak("fleur@test.cals.nl", "Fleur Mulder", "MUF", "MEDEWERKER"); // nog niets ingevuld

  async function formulier(
    userId: string,
    status: Status,
    velden: { huidigeWtf: number; gewensteWtf: number; verlof: number; leeftijdKinderen?: string; kinderenOpCals: boolean; klassenKinderen?: string; toelichting?: string },
    rooster: [Rij, Rij, Rij, Rij, Rij],
  ) {
    const ingediendOp = status === "CONCEPT" ? null : new Date(Date.now() - 3 * 86400000);
    const f = await db.formulier.create({ data: { userId, schooljaar: SCHOOLJAAR, status, ingediendOp, ...velden } });
    await db.roosterCel.createMany({ data: cellen(rooster).map((c) => ({ ...c, formulierId: f.id, versie: "ORIGINEEL" as const })) });
    if (ingediendOp) {
      await db.indiening.create({
        data: { formulierId: f.id, volgnummer: 1, ingediendOp, momentopname: JSON.stringify({ ...velden }) },
      });
      await db.statusWijziging.create({ data: { formulierId: f.id, van: "CONCEPT", naar: "INGEDIEND", doorId: userId, op: ingediendOp } });
    }
    return f;
  }

  // Anna: 0,8 FTE, geen verlof -> 6 vakjes. Ingediend, wacht op beoordeling.
  await formulier(anna.id, "INGEDIEND", { huidigeWtf: 80, gewensteWtf: 80, verlof: 0, leeftijdKinderen: "4, 7", kinderenOpCals: false, toelichting: "Graag woensdagmiddag vrij in verband met de opvang; de kinderen zijn dan om 12:00 uit." },
    ["......", "......", "...112", "......", ".....3"]);

  // Bram: 1,0 FTE, 0,2 verlof -> inzet 0,8 -> 6 vakjes. In behandeling.
  const b = await formulier(bram.id, "IN_BEHANDELING", { huidigeWtf: 100, gewensteWtf: 90, verlof: 20, kinderenOpCals: false, toelichting: 'Mantelzorg op vrijdag; "liefst" vroeg naar huis; anders maandag.' },
    ["1.....", "......", "......", "......", "...122"]);
  await db.beoordeling.create({ data: { formulierId: b.id, auteurId: schoolleider.id, besluit: "IN_BEHANDELING", feedback: "Ik bespreek dit nog met de sectie." } });
  await db.statusWijziging.create({ data: { formulierId: b.id, van: "INGEDIEND", naar: "IN_BEHANDELING", doorId: schoolleider.id } });

  // Chris: 0,6 FTE -> 12 vakjes. Goedgekeurd met aanpassing.
  const c = await formulier(chris.id, "GOEDGEKEURD", { huidigeWtf: 60, gewensteWtf: 60, verlof: 0, leeftijdKinderen: "13", kinderenOpCals: true, klassenKinderen: "2B", toelichting: "Maandag en dinsdag vrij als het kan." },
    ["112233", "112233", "......", "......", "......"]);
  await db.roosterCel.createMany({
    data: cellen(["112233", "11223.", "......", "......", ".....3"]).map((x) => ({ ...x, formulierId: c.id, versie: "AANGEPAST" as const })),
  });
  await db.formulier.update({ where: { id: c.id }, data: { aangepastOp: new Date(), aangepastDoorId: schoolleider.id } });
  await db.beoordeling.create({ data: { formulierId: c.id, auteurId: schoolleider.id, besluit: "GOEDGEKEURD", feedback: "Akkoord; dinsdag uur 6 heb ik naar vrijdag uur 6 verplaatst." } });
  await db.statusWijziging.create({ data: { formulierId: c.id, van: "INGEDIEND", naar: "GOEDGEKEURD", doorId: schoolleider.id } });

  // Dewi: verwerkt.
  const d = await formulier(dewi.id, "VERWERKT", { huidigeWtf: 50, gewensteWtf: 40, verlof: 0, kinderenOpCals: false },
    ["1.....", "2.....", "3.....", "1.....", "2....."]);
  await db.formulier.update({ where: { id: d.id }, data: { vorigeStatus: "GOEDGEKEURD", verwerktOp: new Date(), verwerktDoorId: roostermaker.id } });
  await db.beoordeling.create({ data: { formulierId: d.id, auteurId: schoolleider.id, besluit: "GOEDGEKEURD", feedback: "Akkoord." } });

  // Eva: concept, nog niet ingediend.
  await formulier(eva.id, "CONCEPT", { huidigeWtf: 70, gewensteWtf: 70, verlof: 0, kinderenOpCals: false }, ["1.....", "......", "......", "......", "......"]);

  console.log(`Seed klaar. Wachtwoord voor alle testgebruikers: ${TEST_WACHTWOORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
