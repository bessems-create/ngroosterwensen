# Roosterwensen Cals College 2026-2027

Webapplicatie waarmee medewerkers hun roosterwensen indienen, de schoolleider ze beoordeelt en aanpast, en de roostermaker ze verwerkt en exporteert. Vervangt `Roosterwensenformulier-2026-2027.xlsm`.

## Installatie

Nodig: Node.js 20.19 of nieuwer (22 LTS aanbevolen) en een Postgres-database. Lokaal kan dat met Docker:

```bash
docker run -d --name roosterwensen-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16
docker exec roosterwensen-db createdb -U postgres roosterwensen
docker exec roosterwensen-db createdb -U postgres roosterwensen_test
```

Daarna:

```bash
npm install          # installeert pakketten en genereert de Prisma-client
cp .env.example .env # pas DATABASE_URL aan als je een andere database gebruikt
npm run setup        # maakt de tabellen aan en vult testgegevens
npm run dev          # http://localhost:3000
```

Een gratis Neon-database (zie hieronder) werkt lokaal ook: zet dan de verbinding uit Neon in `DATABASE_URL`.

`npm run seed` zet de testgegevens later opnieuw neer (wist alle bestaande gegevens).

## Testgebruikers

Wachtwoord voor alle testgebruikers: `Roosterwens2026!`

| Rol | E-mail | Situatie |
| --- | --- | --- |
| Schoolleider | test@test.cals.nl | Algemeen testaccount (zie *Testmodus*) |
| Schoolleider | schoolleider@test.cals.nl | |
| Roostermaker | roostermaker@test.cals.nl | |
| Medewerker | anna@test.cals.nl | Ingediend, wacht op beoordeling |
| Medewerker | bram@test.cals.nl | In behandeling, met feedback |
| Medewerker | chris@test.cals.nl | Goedgekeurd, rooster aangepast door schoolleider |
| Medewerker | dewi@test.cals.nl | Verwerkt |
| Medewerker | eva@test.cals.nl | Concept, nog niet ingediend |
| Medewerker | fleur@test.cals.nl | Nog niets ingevuld |

### Testmodus: van rol wisselen en test-medewerkers aanmaken

Wie met een testaccount (`@test.cals.nl`) is ingelogd, ziet bovenin een gele testbalk:

- **Rol:** één klik naar Schoolleider, Roostermaker of Medewerker. Je komt dan in het testaccount met die rol (voor Schoolleider is dat `test@test.cals.nl`).
- **Account:** kies een willekeurig testaccount uit de lijst en klik *Wissel*, bijvoorbeeld om als Bram of Chris te kijken.
- **+ Nieuwe testmedewerker:** maakt een nieuw testaccount aan (standaard rol Medewerker, naam mag leeg blijven) met hetzelfde testwachtwoord, en logt er meteen mee in als je dat aangevinkt laat.

Wisselen kan alleen vanuit een testaccount en alleen naar een ander actief testaccount; de server controleert dat bij elke actie. Echte gebruikers zien de balk nooit. De testmodus staat lokaal altijd aan en online alleen zolang `DEMO_GEGEVENS=ja`. Haal je die weg, dan verdwijnen de balk en de inloghint. `npm run demo-verwijderen` ruimt ook zelf aangemaakte test-medewerkers op.

Echte gebruikers maak je aan met:

```bash
npm run gebruiker -- p.ubels@cals.nl "Piet Ubels" UBP MEDEWERKER
# of met een zelfgekozen wachtwoord:
WACHTWOORD='…' npm run gebruiker -- s.leider@cals.nl "S. Leider" LEI SCHOOLLEIDER
```

Zonder `WACHTWOORD` wordt een willekeurig tijdelijk wachtwoord gemaakt en één keer getoond.

## Commando's

| Commando | Wat het doet |
| --- | --- |
| `npm run dev` | Ontwikkelserver |
| `npm run build && npm start` | Productiebuild |
| `npm test` | Alle tests (Vitest, met de aparte database uit `TEST_DATABASE_URL`) |
| `npm run typecheck` | TypeScript-controle |
| `npm run seed` | Testgegevens opnieuw neerzetten |
| `npm run gebruiker -- …` | Gebruiker aanmaken of bijwerken |
| `npm run opschonen -- 2026-2027 [--bevestig]` | Alle formulieren van een schooljaar verwijderen |
| `npm run verwijder-medewerker -- <email> [--bevestig]` | Eén medewerker met alle gegevens verwijderen |
| `npm run demo-verwijderen [-- --bevestig]` | Alle testgebruikers (`@test.cals.nl`) met hun gegevens verwijderen |

## Technische keuzes

- **Next.js (App Router) + TypeScript.** Interface en server in één project. Mutaties lopen via server actions, downloads via route handlers.
- **Prisma met Postgres** (via `@prisma/adapter-pg`). Prisma gebruikt altijd geparametriseerde queries.
- **Eigen authenticatie met e-mail en wachtwoord.** Wachtwoorden worden met argon2id gehasht. Het sessietoken bestaat uit 32 willekeurige bytes in een cookie met `httpOnly`, `SameSite=Lax` en in productie `Secure`. In de database staat alleen de SHA-256-hash van het token. Een sessie verloopt na 8 uur. Na 5 mislukte inlogpogingen wordt het account 15 minuten geblokkeerd. De rem op inlogpogingen houdt zijn telling in het geheugen bij, per serverproces.
- **Zod** voor validatie. Dezelfde regels gelden live in de browser en worden op de server afgedwongen.
- **Tailwind CSS** voor een rustige, responsive opmaak.
- **ExcelJS** voor de .xlsx-export.

## Online zetten (Vercel + Neon)

GitHub bewaart alleen de code. GitHub Pages kan geen server en database draaien, dus de app draait op **Vercel**, dat bij elke push naar `main` automatisch een nieuwe versie bouwt, met een **Neon**-Postgresdatabase. Beide hebben een gratis abonnement.

Eenmalig:

1. Maak een account op [vercel.com](https://vercel.com/signup) met *Continue with GitHub*.
2. Kies **Add New → Project**, importeer `ngroosterwensen` en geef Vercel toegang tot die repository. Druk nog niet op Deploy als dat kan; anders mislukt de eerste build omdat de database ontbreekt, en dat is niet erg.
3. Ga in het project naar **Storage → Create Database → Neon** en kies regio **Frankfurt (eu-central-1)**. Koppel de database aan het project. Vercel zet daarmee zelf `DATABASE_URL` en `DATABASE_URL_UNPOOLED`.
4. Voeg onder **Settings → Environment Variables** toe:
   - `DEMO_GEGEVENS` = `ja` (alleen zolang je met testgebruikers werkt)
   - `SCHOOLJAAR` = `2026-2027` (optioneel, dit is de standaard)
5. Ga naar **Deployments** en kies **Redeploy** (of push iets naar `main`).

Bij elke deploy draait `npm run vercel-build`: eerst `prisma migrate deploy` (tabellen bijwerken), dan de demo-gegevens (alleen als `DEMO_GEGEVENS=ja` en de database nog leeg is; bestaande gegevens worden nooit gewist, alleen `test@test.cals.nl` wordt toegevoegd als dat account nog ontbreekt), dan `next build`. De functies draaien in Frankfurt (`vercel.json`), naast de database.

### Van testgebruikers naar echte gebruikers

Doe dit pas na een bewuste keuze over de AVG (zie *Privacy*): verwerkersovereenkomsten met Vercel en Neon, afspraken met de FG, en de privacyverklaring.

1. Haal `DEMO_GEGEVENS` weg in Vercel.
2. Maak echte gebruikers aan vanaf je eigen computer, met de verbinding uit Neon in `.env` (`DATABASE_URL`):
   `npm run gebruiker -- p.ubels@cals.nl "Piet Ubels" UBP MEDEWERKER`
3. Verwijder alle testgebruikers met `npm run demo-verwijderen -- --bevestig` (zonder `--bevestig` zie je eerst wat er weg zou gaan). Doe dit zeker voordat de app echt gebruikt wordt: het wachtwoord van de testgebruikers staat in deze README en is dus openbaar.

Er is geen sessiegeheim om in te stellen: elk sessietoken is 32 willekeurige bytes en de database bewaart alleen de hash ervan. Wat wel telt, zijn sterke wachtwoorden voor de echte accounts.

### Aandachtspunten

- Het gratis Hobby-abonnement van Vercel is bedoeld voor persoonlijk, niet-commercieel gebruik. Voor gebruik door de school is Vercel Pro of een eigen server netter.
- Vercel draait de app in meerdere kortlevende processen. De rem op inlogpogingen telt per proces en is online dus minder streng dan lokaal.

## Hoe het werkt

### Regels uit het Excel-formulier

- **Inzetbaarheid** = huidige WTF − verlof. Leeg verlof telt als 0. Intern rekent de app in honderdsten FTE, zodat 0,3 − 0,1 precies 0,2 oplevert (in Excel is dat 0,19999…).
- **WTF-tabel** (`lib/wtf.ts`, overgenomen uit het verborgen blad *Lijsten*). Opzoeken gaat zoals `VERT.ZOEKEN(…;WAAR)`: de app neemt de hoogste rij waarvan de werktijdfactor niet groter is dan de inzetbaarheid.

  | Inzetbaarheid | Dagdelen | Dagen | Vakjes |
  | --- | --- | --- | --- |
  | 0,1 | 2 | 1 | 24 |
  | 0,2 | 2 | 2 | 24 |
  | 0,3 | 3 | 3 | 21 |
  | 0,4 | 4 | 3 | 18 |
  | 0,5 | 5 | 3 | 15 |
  | 0,6 | 6 | 3 | 12 |
  | 0,7 | 7 | 4 | 9 |
  | 0,8 | 8 | 4 | 6 |
  | 0,9 | 9 | 5 | 3 |
  | 1,0 of meer | 9 | 5 | 3 |

- **WTF en verlof** kies je uit een lijst met 0,1 t/m 1,0, net als in Excel. Verlof kan ook 0 zijn. Er komt een apart veld **gewenste WTF** bij; dat veld ontbrak in Excel en is puur informatief.
- **Vakjeslimiet:** je kunt niet meer vakjes vullen dan de tabel toestaat. Dat geldt voor de medewerker en voor de schoolleider. Dagdelen en dagen worden getoond maar niet afgedwongen, net als in Excel.
- **Prioriteit per vakje:** 1 Hoog, 2 Middel, 3 Laag. Een klik wisselt 1 → 2 → 3 → leeg. Elke prioriteit heeft een eigen kleur, een patroon en het cijfer in de cel. Het rooster is met het toetsenbord te bedienen en elke cel heeft een label voor schermlezers.

De VBA-macro's uit het .xlsm zijn opgenomen macro's die naar niet-bestaande bladen kopieerden. Ze zijn niet overgenomen.

### Statusflow (`lib/status.ts`)

| Van | Naar | Wie |
| --- | --- | --- |
| Concept | Ingediend | Medewerker |
| Ingediend, In behandeling, Goedgekeurd, Afgewezen | Concept (intrekken) | Medewerker |
| Ingediend, In behandeling, Goedgekeurd, Afgewezen | In behandeling, Goedgekeurd, Afgewezen | Schoolleider |
| Goedgekeurd, Afgewezen | Verwerkt | Roostermaker |
| Verwerkt | De status van vóór het afvinken | Roostermaker (ongedaan maken) |

Bij een afwijzing is feedback verplicht. Elke overgang komt met wie en wanneer in `StatusWijziging`.

- **Intrekken:** de ingediende versie blijft bewaard in `Indiening`, samen met een eventuele aanpassing van de schoolleider. Bij opnieuw indienen ontstaat een nieuwe `Indiening`. Feedback blijft zichtbaar.
- **Origineel en aangepast:** dit zijn aparte rijen in `RoosterCel` (versie `ORIGINEEL` of `AANGEPAST`). De schoolleider schrijft nooit in het origineel. Is de aanpassing gelijk aan het origineel, dan vervalt de aangepaste versie. Gewijzigde vakjes krijgen een paarse rand met een ✎-teken en worden ook in tekst opgesomd. De schoolleider kan per vakje of in één keer terugzetten.

### Rechten

Elke server action, pagina en download controleert op de server de rol uit de sessie (`vereisRol` in `lib/formulieren.ts`, `vereisPagina` in `lib/auth.ts`). Een medewerker werkt altijd op het formulier dat bij de eigen sessie hoort; het id komt nooit uit de URL. Concepten zijn alleen zichtbaar voor de medewerker zelf.

| | Medewerker | Schoolleider | Roostermaker |
| --- | --- | --- | --- |
| Eigen formulier invullen, indienen, intrekken | ✓ | | |
| Alle ingediende formulieren zien | | ✓ | ✓ (alleen lezen) |
| Feedback, beoordeling, rooster aanpassen | | ✓ | |
| Afvinken als verwerkt (en ongedaan maken) | | | ✓ |
| Export CSV/xlsx | | ✓ | ✓ |

### Mail bij een beoordeling

Zodra de schoolleider een formulier op **In behandeling**, **Goedgekeurd** of **Afgewezen** zet, krijgt de medewerker een mail met de nieuwe status, de feedback (als die er is) en een link naar het formulier. Nog een keer op "In behandeling" drukken zonder nieuwe feedback geeft geen tweede mail. Lukt het versturen niet, dan blijft de beoordeling gewoon opgeslagen en ziet de schoolleider een waarschuwing.

De app verstuurt via SMTP, dus via elke mailserver: het schoolaccount in Microsoft 365 (`smtp.office365.com`, poort 587, als SMTP AUTH aanstaat voor dat account), Gmail met een app-wachtwoord, of een dienst als Resend of Brevo. Stel in (in `.env` of bij Vercel onder **Settings → Environment Variables**):

| Variabele | Voorbeeld | Toelichting |
| --- | --- | --- |
| `SMTP_HOST` | `smtp.office365.com` | Zonder deze variabele staat mail uit; de app logt dan alleen wat hij zou sturen. |
| `SMTP_PORT` | `587` | Standaard 587. Bij 465 gebruikt de app direct TLS. |
| `SMTP_USER` | `roosterwensen@cals.nl` | |
| `SMTP_WACHTWOORD` | | |
| `MAIL_AFZENDER` | `Roosterwensen <roosterwensen@cals.nl>` | Standaard `SMTP_USER`. |
| `APP_URL` | `https://roosterwensen.vercel.app` | Voor de link in de mail. Op Vercel valt de app terug op het productiedomein. |
| `MAIL_TEST_ONTVANGER` | `jij@cals.nl` | Testaccounts (`@test.cals.nl`) krijgen geen mail. Met deze variabele gaat hun mail naar jou, met het testadres in het onderwerp. |

### Export

- `/export/formulier/<id>` geeft een CSV per medewerker: de gegevens, het origineel als dag-bij-uur-tabel, en daaronder het aangepaste rooster als dat er is.
- `/export/totaal?formaat=csv` geeft één rij per medewerker met alle velden, plus `Ma1`…`Vr6` (origineel) en `AMa1`…`AVr6` (aangepast).
- `/export/totaal?formaat=xlsx` bevat dezelfde totaaltabel en per medewerker een werkblad met beide roosters in kleur.

De CSV gebruikt een puntkomma als scheidingsteken, UTF-8 met BOM, CRLF-regeleinden en een decimale komma. Velden met een `;`, `"` of regeleinde komen tussen aanhalingstekens. Tekst die met `=`, `+`, `-` of `@` begint krijgt een apostrof ervoor, tegen formule-injectie.

## Privacy (AVG)

**Wat er wordt opgeslagen**

- Per gebruiker: naam, afkorting, e-mailadres, rol en een wachtwoordhash.
- Per formulier: huidige en gewenste WTF, verlof, leeftijden van kinderen, of kinderen op het Cals zitten, optioneel de klas (geen namen), roostervoorkeuren, een toelichting, de aangepaste versie, feedback en een logboek van wie wanneer welke status zette.
- Mail: bij een beoordeling gaat er een mail met de status en de feedback naar het eigen adres van de medewerker. De app bewaart geen mails. De mailserver (bijvoorbeeld Microsoft 365) is daarmee ook een verwerker.
- Sessies: de hash van het token en de vervaldatum. Er worden geen IP-adressen of trackinggegevens opgeslagen.

**Dataminimalisatie**

- De klas wordt alleen bewaard als "kinderen op Cals" op ja staat.
- Bij de toelichting staat de hint dat medische details niet nodig zijn.
- Concepten zijn alleen zichtbaar voor de medewerker zelf.

**Beveiliging**

- Zie *Technische keuzes* voor de wachtwoorden en sessies.
- React escapet alle uitvoer en `dangerouslySetInnerHTML` komt nergens voor.
- Server actions controleren de Origin-header (CSRF).
- De headers `X-Frame-Options: DENY`, `nosniff` en `Referrer-Policy` staan aan.

**Bewaartermijn (voorstel):** tot het einde van het schooljaar waarvoor de wensen gelden, plus 6 maanden voor eventuele bezwaren. Voor 2026-2027 is dat dus tot 1 februari 2028. Verwijderen gaat zo:

```bash
npm run opschonen -- 2026-2027             # toont wat er zou worden verwijderd
npm run opschonen -- 2026-2027 --bevestig  # verwijdert definitief
npm run verwijder-medewerker -- naam@cals.nl --bevestig   # recht op vergetelheid
```

Nog te regelen buiten de code: een korte privacyverklaring op het formulier, afspraken met de FG, en back-ups die de bewaartermijn volgen.

## Tests

`npm test` draait 96 tests:

- `tests/wtf.test.ts`: de WTF-tabel, de inzetbaarheid, het opzoeken (grenzen, tussenwaarden, onder 0,1) en de opmaak.
- `tests/vakjes.test.ts`: de vakjeslimiet, de klikvolgorde, de validatie bij indienen en de verschillen tussen origineel en aangepast.
- `tests/status.test.ts`: alle toegestane en geweigerde overgangen, per rol.
- `tests/rechten.test.ts`: integratietests tegen een echte testdatabase, met elke rol tegen elke actie. Daarin zit ook een medewerker die het formulier van een ander probeert te openen.
- `tests/csv.test.ts`: BOM, puntkomma's, aanhalingstekens, regeleinden en formule-injectie. De export wordt teruggelezen en per kolom gecontroleerd.
- `tests/sessie.test.ts`: tokens, argon2id en de rem op inlogpogingen.
- `tests/mail.test.ts`: wanneer er een mail komt, de tekst, de instellingen, testaccounts, en het echte versturen naar een nep-SMTP-server.

## Bewust buiten scope

- Een gebruikersbeheerscherm. Gebruikers maak je aan met het script `npm run gebruiker`.
- Wachtwoord vergeten, magic links en tweestapsverificatie.
- Andere e-mailmeldingen dan die bij een beoordeling, zoals een herinnering om in te dienen.
- Secties, of meerdere schoolleiders die elk een eigen groep zien. Eén schoolleider ziet alles.
- Het importeren van oude Excel-formulieren.
- Afdwingen van het aantal dagdelen en dagen. Die worden alleen getoond, zoals in Excel.
- Een uitgebreide audittrail van elke veldwijziging. De app bewaart statuswijzigingen, indieningen en wie het rooster aanpaste.
- Meerdere schooljaren in de interface. Het schooljaar is in te stellen met `SCHOOLJAAR`, en het datamodel ondersteunt al meerdere jaren.
- Een rem op inlogpogingen die over meerdere serverprocessen heen werkt. Gebruik daarvoor in productie een reverse proxy of Redis.

## Bekende meldingen van `npm audit`

Op het moment van bouwen (december 2026) noemt `npm audit` een aantal kwetsbaarheden. Ze zitten allemaal in afhankelijkheden van andere pakketten:

- **ExcelJS** (`unzipper`, `archiver`, `uuid`): de zip-slip in `unzipper` speelt alleen bij het *inlezen* van zip- en xlsx-bestanden. Deze app schrijft alleen xlsx-bestanden.
- **De Prisma-CLI** (`effect`): dit pakket draait alleen tijdens ontwikkeling en migraties, niet in de webapp.

`npm audit fix --force` stelt een terugval naar veel oudere versies voor. Dat raad ik af. Controleer bij oplevering of er nieuwere versies zijn.
