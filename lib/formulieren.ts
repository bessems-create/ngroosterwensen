import "server-only";
import type { Rol, Status } from "@/generated/prisma/enums";
import { SCHOOLJAAR } from "@/lib/config";
import { prisma } from "@/lib/db";
import { Geweigerd, NietGevonden, ValidatieFout } from "@/lib/fouten";
import {
  cellenUitRooster,
  isGeldigRooster,
  leegRooster,
  roosterUitCellen,
  telVakjes,
  zelfdeRooster,
  type Rooster,
} from "@/lib/rooster";
import {
  AFGEHANDELD,
  bepaalOvergang,
  medewerkerMagBewerken,
  schoolleiderMagAanpassen,
  StatusFout,
  TE_BEOORDELEN,
  TE_VERWERKEN,
  type Actie,
} from "@/lib/status";
import {
  beoordelingSchema,
  controleerConcept,
  controleerIndienen,
  heeftFouten,
  parseInvoer,
  type FormulierInvoer,
} from "@/lib/validatie";
import { moetMelden, type BeoordelingMelding } from "@/lib/melding-tekst";
import { berekenInzetbaarheid, maxVakjes, zoekWtfRij, type WtfRij } from "@/lib/wtf";

/** De ingelogde gebruiker, zoals de server die uit de sessie haalt. */
export interface Actor {
  id: string;
  rol: Rol;
}

export interface BeoordelingInfo {
  besluit: Status;
  feedback: string;
  auteur: string;
  op: Date;
}

export interface HistorieInfo {
  van: Status;
  naar: Status;
  door: string;
  reden: string | null;
  op: Date;
}

export interface FormulierDetail {
  id: string;
  userId: string;
  naam: string;
  afkorting: string;
  email: string;
  schooljaar: string;
  huidigeWtf: number | null;
  gewensteWtf: number | null;
  verlof: number | null;
  inzetbaarheid: number | null;
  wtfRij: WtfRij | null;
  leeftijdKinderen: string | null;
  kinderenOpCals: boolean | null;
  klassenKinderen: string | null;
  toelichting: string | null;
  status: Status;
  vorigeStatus: Status | null;
  ingediendOp: Date | null;
  origineel: Rooster;
  aangepast: Rooster | null;
  aangepastDoor: string | null;
  aangepastOp: Date | null;
  verwerktDoor: string | null;
  verwerktOp: Date | null;
  beoordelingen: BeoordelingInfo[];
  historie: HistorieInfo[];
}

export interface OverzichtRij {
  userId: string;
  formulierId: string | null;
  naam: string;
  afkorting: string;
  email: string;
  /** null = de medewerker heeft (nog) niets ingediend. */
  status: Status | null;
  huidigeWtf: number | null;
  gewensteWtf: number | null;
  verlof: number | null;
  inzetbaarheid: number | null;
  vakjes: number;
  per: { 1: number; 2: number; 3: number };
  aangepast: boolean;
  ingediendOp: Date | null;
  verwerktOp: Date | null;
}

// ---------------------------------------------------------------------------
// Rechten

export function vereisRol(actor: Actor | null, ...rollen: Rol[]): Actor {
  if (!actor) throw new Geweigerd("Je bent niet ingelogd.");
  if (!rollen.includes(actor.rol)) throw new Geweigerd();
  return actor;
}

const detailInclude = {
  user: { select: { naam: true, afkorting: true, email: true } },
  cellen: true,
  aangepastDoor: { select: { naam: true } },
  verwerktDoor: { select: { naam: true } },
  beoordelingen: { include: { auteur: { select: { naam: true } } }, orderBy: { aangemaaktOp: "desc" as const } },
  statusWijziging: { include: { door: { select: { naam: true } } }, orderBy: { op: "desc" as const } },
};

type FormulierMetAlles = NonNullable<Awaited<ReturnType<typeof laadRuw>>>;

function laadRuw(id: string) {
  return prisma.formulier.findUnique({ where: { id }, include: detailInclude });
}

function naarDetail(f: FormulierMetAlles): FormulierDetail {
  const origineel = roosterUitCellen(f.cellen.filter((c) => c.versie === "ORIGINEEL"));
  const aangepasteCellen = f.cellen.filter((c) => c.versie === "AANGEPAST");
  const aangepast = f.aangepastOp ? roosterUitCellen(aangepasteCellen) : null;
  const inzetbaarheid = berekenInzetbaarheid(f.huidigeWtf, f.verlof);
  return {
    id: f.id,
    userId: f.userId,
    naam: f.user.naam,
    afkorting: f.user.afkorting,
    email: f.user.email,
    schooljaar: f.schooljaar,
    huidigeWtf: f.huidigeWtf,
    gewensteWtf: f.gewensteWtf,
    verlof: f.verlof,
    inzetbaarheid,
    wtfRij: zoekWtfRij(inzetbaarheid),
    leeftijdKinderen: f.leeftijdKinderen,
    kinderenOpCals: f.kinderenOpCals,
    klassenKinderen: f.klassenKinderen,
    toelichting: f.toelichting,
    status: f.status,
    vorigeStatus: f.vorigeStatus,
    ingediendOp: f.ingediendOp,
    origineel,
    aangepast,
    aangepastDoor: f.aangepastDoor?.naam ?? null,
    aangepastOp: f.aangepastOp,
    verwerktDoor: f.verwerktDoor?.naam ?? null,
    verwerktOp: f.verwerktOp,
    beoordelingen: f.beoordelingen.map((b) => ({
      besluit: b.besluit,
      feedback: b.feedback,
      auteur: b.auteur.naam,
      op: b.aangemaaktOp,
    })),
    historie: f.statusWijziging.map((s) => ({ van: s.van, naar: s.naar, door: s.door.naam, reden: s.reden, op: s.op })),
  };
}

function statusFoutNaarGeweigerd<T>(fn: () => T): T {
  try {
    return fn();
  } catch (e) {
    if (e instanceof StatusFout) throw new Geweigerd(e.message);
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Medewerker

/** Het eigen formulier van de medewerker voor het huidige schooljaar (wordt zo nodig aangemaakt). */
export async function haalEigenFormulier(actorIn: Actor | null): Promise<FormulierDetail> {
  const actor = vereisRol(actorIn, "MEDEWERKER");
  const f = await prisma.formulier.upsert({
    where: { userId_schooljaar: { userId: actor.id, schooljaar: SCHOOLJAAR } },
    update: {},
    create: { userId: actor.id, schooljaar: SCHOOLJAAR },
    include: detailInclude,
  });
  return naarDetail(f);
}

function invoerNaarVelden(d: FormulierInvoer) {
  return {
    huidigeWtf: d.huidigeWtf,
    gewensteWtf: d.gewensteWtf,
    verlof: d.verlof,
    leeftijdKinderen: d.leeftijdKinderen,
    kinderenOpCals: d.kinderenOpCals,
    // Klassen zijn alleen relevant als er kinderen op Cals zitten (dataminimalisatie).
    klassenKinderen: d.kinderenOpCals ? d.klassenKinderen : null,
    toelichting: d.toelichting,
  };
}

async function eigenConcept(actor: Actor) {
  const f = await prisma.formulier.findUnique({
    where: { userId_schooljaar: { userId: actor.id, schooljaar: SCHOOLJAAR } },
  });
  if (!f) throw new NietGevonden();
  if (!medewerkerMagBewerken(f.status)) {
    throw new Geweigerd("Je formulier is al ingediend. Trek het eerst in als je iets wilt wijzigen.");
  }
  return f;
}

async function schrijfOrigineel(tx: Pick<typeof prisma, "roosterCel">, formulierId: string, rooster: Rooster) {
  await tx.roosterCel.deleteMany({ where: { formulierId, versie: "ORIGINEEL" } });
  const cellen = cellenUitRooster(rooster);
  if (cellen.length) {
    await tx.roosterCel.createMany({ data: cellen.map((c) => ({ ...c, formulierId, versie: "ORIGINEEL" as const })) });
  }
}

export async function slaConceptOp(actorIn: Actor | null, ruw: unknown): Promise<void> {
  const actor = vereisRol(actorIn, "MEDEWERKER");
  const p = parseInvoer(ruw);
  if (!p.ok) throw new ValidatieFout(p.fouten);
  const fouten = controleerConcept(p.data);
  if (heeftFouten(fouten)) throw new ValidatieFout(fouten);
  const f = await eigenConcept(actor);
  await prisma.$transaction(async (tx) => {
    await tx.formulier.update({ where: { id: f.id }, data: invoerNaarVelden(p.data) });
    await schrijfOrigineel(tx, f.id, p.data.rooster);
  });
}

export async function dienIn(actorIn: Actor | null, ruw: unknown): Promise<void> {
  const actor = vereisRol(actorIn, "MEDEWERKER");
  const p = parseInvoer(ruw);
  if (!p.ok) throw new ValidatieFout(p.fouten);
  const fouten = controleerIndienen(p.data);
  if (heeftFouten(fouten)) throw new ValidatieFout(fouten);
  const f = await eigenConcept(actor);
  const naar = statusFoutNaarGeweigerd(() => bepaalOvergang("indienen", actor.rol, f.status));
  const nu = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.formulier.update({
      where: { id: f.id },
      data: { ...invoerNaarVelden(p.data), status: naar, vorigeStatus: null, ingediendOp: nu },
    });
    await schrijfOrigineel(tx, f.id, p.data.rooster);
    const aantal = await tx.indiening.count({ where: { formulierId: f.id } });
    await tx.indiening.create({
      data: {
        formulierId: f.id,
        volgnummer: aantal + 1,
        ingediendOp: nu,
        momentopname: JSON.stringify({ ...invoerNaarVelden(p.data), rooster: p.data.rooster }),
      },
    });
    await tx.statusWijziging.create({ data: { formulierId: f.id, van: f.status, naar, doorId: actor.id } });
  });
}

/**
 * Intrekken: terug naar concept. De ingediende versie blijft bewaard in Indiening,
 * inclusief een eventuele aanpassing van de schoolleider. Beoordelingen blijven in de historie.
 */
export async function trekIn(actorIn: Actor | null): Promise<void> {
  const actor = vereisRol(actorIn, "MEDEWERKER");
  const f = await prisma.formulier.findUnique({
    where: { userId_schooljaar: { userId: actor.id, schooljaar: SCHOOLJAAR } },
    include: { cellen: true },
  });
  if (!f) throw new NietGevonden();
  const naar = statusFoutNaarGeweigerd(() => bepaalOvergang("intrekken", actor.rol, f.status));
  const nu = new Date();
  await prisma.$transaction(async (tx) => {
    const laatste = await tx.indiening.findFirst({
      where: { formulierId: f.id, ingetrokkenOp: null },
      orderBy: { volgnummer: "desc" },
    });
    if (laatste) {
      const snapshot = JSON.parse(laatste.momentopname) as Record<string, unknown>;
      if (f.aangepastOp) {
        snapshot.aangepast = roosterUitCellen(f.cellen.filter((c) => c.versie === "AANGEPAST"));
        snapshot.aangepastOp = f.aangepastOp.toISOString();
      }
      await tx.indiening.update({
        where: { id: laatste.id },
        data: { ingetrokkenOp: nu, momentopname: JSON.stringify(snapshot) },
      });
    }
    await tx.roosterCel.deleteMany({ where: { formulierId: f.id, versie: "AANGEPAST" } });
    await tx.formulier.update({
      where: { id: f.id },
      data: { status: naar, vorigeStatus: null, ingediendOp: null, aangepastOp: null, aangepastDoorId: null },
    });
    await tx.statusWijziging.create({
      data: { formulierId: f.id, van: f.status, naar, doorId: actor.id, reden: "Ingetrokken door medewerker" },
    });
  });
}

// ---------------------------------------------------------------------------
// Inzien (schoolleider, roostermaker, of de medewerker zelf)

export async function haalFormulier(actorIn: Actor | null, id: string): Promise<FormulierDetail> {
  const actor = vereisRol(actorIn, "MEDEWERKER", "SCHOOLLEIDER", "ROOSTERMAKER");
  const f = await laadRuw(id);
  if (!f) throw new NietGevonden();
  if (actor.rol === "MEDEWERKER" && f.userId !== actor.id) throw new Geweigerd();
  // Concepten zijn privé voor de medewerker.
  if (actor.rol !== "MEDEWERKER" && f.status === "CONCEPT") throw new NietGevonden("Dit formulier is nog niet ingediend.");
  return naarDetail(f);
}

export interface LijstItem {
  id: string;
  naam: string;
  afkorting: string;
  status: Status;
  ingediendOp: Date | null;
  aangepast: boolean;
  verwerktOp: Date | null;
}

export async function lijstVoorSchoolleider(actorIn: Actor | null) {
  vereisRol(actorIn, "SCHOOLLEIDER");
  return lijstPerGroep({ teBeoordelen: TE_BEOORDELEN, afgehandeld: AFGEHANDELD });
}

export async function lijstVoorRoostermaker(actorIn: Actor | null) {
  vereisRol(actorIn, "ROOSTERMAKER");
  return lijstPerGroep({ teVerwerken: TE_VERWERKEN, verwerkt: ["VERWERKT"] as Status[] });
}

async function lijstPerGroep<K extends string>(groepen: Record<K, readonly Status[]>): Promise<Record<K, LijstItem[]>> {
  const alle = await prisma.formulier.findMany({
    where: { schooljaar: SCHOOLJAAR, status: { not: "CONCEPT" } },
    include: { user: { select: { naam: true, afkorting: true } } },
    orderBy: [{ ingediendOp: "asc" }],
  });
  const uit = {} as Record<K, LijstItem[]>;
  for (const k of Object.keys(groepen) as K[]) {
    uit[k] = alle
      .filter((f) => groepen[k].includes(f.status))
      .map((f) => ({
        id: f.id,
        naam: f.user.naam,
        afkorting: f.user.afkorting,
        status: f.status,
        ingediendOp: f.ingediendOp,
        aangepast: f.aangepastOp != null,
        verwerktOp: f.verwerktOp,
      }));
  }
  return uit;
}

/** Eén rij per medewerker, ook als die nog niets heeft ingediend. */
export async function totaalOverzicht(actorIn: Actor | null): Promise<OverzichtRij[]> {
  vereisRol(actorIn, "SCHOOLLEIDER", "ROOSTERMAKER");
  const medewerkers = await prisma.user.findMany({
    where: { rol: "MEDEWERKER", actief: true },
    orderBy: { naam: "asc" },
    include: { formulieren: { where: { schooljaar: SCHOOLJAAR }, include: { cellen: true } } },
  });
  return medewerkers.map((m) => {
    const f = m.formulieren[0];
    const ingediend = f && f.status !== "CONCEPT" ? f : null;
    const origineel = ingediend ? roosterUitCellen(ingediend.cellen.filter((c) => c.versie === "ORIGINEEL")) : leegRooster();
    const t = telVakjes(origineel);
    return {
      userId: m.id,
      formulierId: ingediend?.id ?? null,
      naam: m.naam,
      afkorting: m.afkorting,
      email: m.email,
      status: ingediend?.status ?? null,
      huidigeWtf: ingediend?.huidigeWtf ?? null,
      gewensteWtf: ingediend?.gewensteWtf ?? null,
      verlof: ingediend?.verlof ?? null,
      inzetbaarheid: ingediend ? berekenInzetbaarheid(ingediend.huidigeWtf, ingediend.verlof) : null,
      vakjes: t.totaal,
      per: t.per,
      aangepast: ingediend?.aangepastOp != null,
      ingediendOp: ingediend?.ingediendOp ?? null,
      verwerktOp: ingediend?.verwerktOp ?? null,
    };
  });
}

/** Alle ingediende formulieren met details, voor de totaalexport. */
export async function alleDetails(actorIn: Actor | null): Promise<FormulierDetail[]> {
  vereisRol(actorIn, "SCHOOLLEIDER", "ROOSTERMAKER");
  const lijst = await prisma.formulier.findMany({
    where: { schooljaar: SCHOOLJAAR, status: { not: "CONCEPT" } },
    include: detailInclude,
  });
  return lijst.map(naarDetail).sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
}

export async function exportDetail(actorIn: Actor | null, id: string): Promise<FormulierDetail> {
  vereisRol(actorIn, "SCHOOLLEIDER", "ROOSTERMAKER");
  return haalFormulier(actorIn, id);
}

// ---------------------------------------------------------------------------
// Schoolleider

const BESLUIT_ACTIE: Record<"IN_BEHANDELING" | "GOEDGEKEURD" | "AFGEWEZEN", Actie> = {
  IN_BEHANDELING: "inBehandeling",
  GOEDGEKEURD: "goedkeuren",
  AFGEWEZEN: "afwijzen",
};

/**
 * Slaat de beoordeling op. Geeft terug waarover de medewerker een mail moet krijgen,
 * of null als er niets nieuws te melden is (zie `moetMelden`).
 */
export async function beoordeel(actorIn: Actor | null, id: string, ruw: unknown): Promise<BeoordelingMelding | null> {
  const actor = vereisRol(actorIn, "SCHOOLLEIDER");
  const p = beoordelingSchema.safeParse(ruw);
  if (!p.success) {
    throw new ValidatieFout({ algemeen: p.error.issues[0].message });
  }
  const { besluit, feedback } = p.data;
  if (besluit === "AFGEWEZEN" && !feedback) {
    throw new ValidatieFout({ algemeen: "Geef bij een afwijzing feedback aan de medewerker." });
  }
  const f = await prisma.formulier.findUnique({ where: { id }, include: { user: { select: { naam: true, email: true } } } });
  if (!f || f.status === "CONCEPT") throw new NietGevonden();
  const naar = statusFoutNaarGeweigerd(() => bepaalOvergang(BESLUIT_ACTIE[besluit], actor.rol, f.status));
  const auteur = await prisma.$transaction(async (tx) => {
    await tx.formulier.update({ where: { id }, data: { status: naar } });
    const b = await tx.beoordeling.create({
      data: { formulierId: id, auteurId: actor.id, besluit, feedback },
      include: { auteur: { select: { naam: true } } },
    });
    if (naar !== f.status) {
      await tx.statusWijziging.create({ data: { formulierId: id, van: f.status, naar, doorId: actor.id } });
    }
    return b.auteur.naam;
  });
  if (!moetMelden(f.status, besluit, feedback)) return null;
  return {
    aan: { naam: f.user.naam, email: f.user.email },
    schoolleider: auteur,
    schooljaar: f.schooljaar,
    van: f.status,
    besluit,
    feedback,
  };
}

/**
 * Slaat de aangepaste versie van het rooster op. Het origineel blijft ongemoeid.
 * Is de aanpassing gelijk aan het origineel, dan vervalt de aangepaste versie.
 */
export async function passRoosterAan(actorIn: Actor | null, id: string, rooster: unknown): Promise<void> {
  const actor = vereisRol(actorIn, "SCHOOLLEIDER");
  if (!isGeldigRooster(rooster)) throw new ValidatieFout({ rooster: "Het rooster is ongeldig." });
  const f = await prisma.formulier.findUnique({ where: { id }, include: { cellen: true } });
  if (!f || f.status === "CONCEPT") throw new NietGevonden();
  if (!schoolleiderMagAanpassen(f.status)) throw new Geweigerd("Een verwerkt formulier kan niet meer worden aangepast.");
  const max = maxVakjes(f.huidigeWtf, f.verlof);
  const aantal = telVakjes(rooster).totaal;
  if (max == null || aantal > max) {
    throw new ValidatieFout({ rooster: `Er zijn ${aantal} vakjes ingevuld, maar de limiet is ${max ?? 0}.` });
  }
  const origineel = roosterUitCellen(f.cellen.filter((c) => c.versie === "ORIGINEEL"));
  await prisma.$transaction(async (tx) => {
    await tx.roosterCel.deleteMany({ where: { formulierId: id, versie: "AANGEPAST" } });
    if (zelfdeRooster(origineel, rooster)) {
      await tx.formulier.update({ where: { id }, data: { aangepastOp: null, aangepastDoorId: null } });
      return;
    }
    const cellen = cellenUitRooster(rooster);
    if (cellen.length) {
      await tx.roosterCel.createMany({ data: cellen.map((c) => ({ ...c, formulierId: id, versie: "AANGEPAST" as const })) });
    }
    await tx.formulier.update({ where: { id }, data: { aangepastOp: new Date(), aangepastDoorId: actor.id } });
  });
}

export async function zetAanpassingTerug(actorIn: Actor | null, id: string): Promise<void> {
  vereisRol(actorIn, "SCHOOLLEIDER");
  const f = await prisma.formulier.findUnique({ where: { id } });
  if (!f || f.status === "CONCEPT") throw new NietGevonden();
  if (!schoolleiderMagAanpassen(f.status)) throw new Geweigerd("Een verwerkt formulier kan niet meer worden aangepast.");
  await prisma.$transaction([
    prisma.roosterCel.deleteMany({ where: { formulierId: id, versie: "AANGEPAST" } }),
    prisma.formulier.update({ where: { id }, data: { aangepastOp: null, aangepastDoorId: null } }),
  ]);
}

// ---------------------------------------------------------------------------
// Roostermaker

export async function vinkAf(actorIn: Actor | null, id: string): Promise<void> {
  const actor = vereisRol(actorIn, "ROOSTERMAKER");
  const f = await prisma.formulier.findUnique({ where: { id } });
  if (!f || f.status === "CONCEPT") throw new NietGevonden();
  const naar = statusFoutNaarGeweigerd(() => bepaalOvergang("afvinken", actor.rol, f.status));
  await prisma.$transaction([
    prisma.formulier.update({
      where: { id },
      data: { status: naar, vorigeStatus: f.status, verwerktOp: new Date(), verwerktDoorId: actor.id },
    }),
    prisma.statusWijziging.create({ data: { formulierId: id, van: f.status, naar, doorId: actor.id } }),
  ]);
}

export async function maakAfvinkenOngedaan(actorIn: Actor | null, id: string): Promise<void> {
  const actor = vereisRol(actorIn, "ROOSTERMAKER");
  const f = await prisma.formulier.findUnique({ where: { id } });
  if (!f || f.status === "CONCEPT") throw new NietGevonden();
  const naar = statusFoutNaarGeweigerd(() => bepaalOvergang("afvinkenOngedaan", actor.rol, f.status, f.vorigeStatus));
  await prisma.$transaction([
    prisma.formulier.update({
      where: { id },
      data: { status: naar, vorigeStatus: null, verwerktOp: null, verwerktDoorId: null },
    }),
    prisma.statusWijziging.create({
      data: { formulierId: id, van: f.status, naar, doorId: actor.id, reden: "Afvinken ongedaan gemaakt" },
    }),
  ]);
}
