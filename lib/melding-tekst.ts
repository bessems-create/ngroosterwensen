/**
 * De tekst van de mail die een medewerker krijgt als de schoolleider het formulier beoordeelt.
 * Los van de verzending, zodat het zonder mailserver te testen is.
 */
import type { Status } from "@/generated/prisma/enums";

export type Besluit = "IN_BEHANDELING" | "GOEDGEKEURD" | "AFGEWEZEN";

export interface BeoordelingMelding {
  aan: { naam: string; email: string };
  schoolleider: string;
  schooljaar: string;
  van: Status;
  besluit: Besluit;
  feedback: string;
}

export interface MailBericht {
  aan: string;
  onderwerp: string;
  tekst: string;
}

/**
 * Krijgt de medewerker hier een mail van? Ja als de status verandert, of als er nieuwe feedback is.
 * Nog een keer op "In behandeling" drukken zonder feedback levert geen mail op.
 */
export function moetMelden(van: Status, besluit: Besluit, feedback: string): boolean {
  return van !== besluit || feedback.trim() !== "";
}

const ZIN: Record<Besluit, string> = {
  IN_BEHANDELING: "in behandeling genomen",
  GOEDGEKEURD: "goedgekeurd",
  AFGEWEZEN: "afgewezen",
};

const ONDERWERP: Record<Besluit, string> = {
  IN_BEHANDELING: "zijn in behandeling",
  GOEDGEKEURD: "zijn goedgekeurd",
  AFGEWEZEN: "zijn afgewezen",
};

export function beoordelingMail(m: BeoordelingMelding, appUrl: string | null): MailBericht {
  const nieuweStatus = m.van !== m.besluit;
  const onderwerp = nieuweStatus
    ? `Je roosterwensen ${m.schooljaar} ${ONDERWERP[m.besluit]}`
    : `Nieuwe feedback op je roosterwensen ${m.schooljaar}`;

  const regels = [`Beste ${m.aan.naam},`, ""];
  regels.push(
    nieuweStatus
      ? `${m.schoolleider} heeft je roosterwensen voor schooljaar ${m.schooljaar} ${ZIN[m.besluit]}.`
      : `${m.schoolleider} heeft feedback gegeven op je roosterwensen voor schooljaar ${m.schooljaar}.`,
  );
  const feedback = m.feedback.trim();
  if (feedback) regels.push("", "Feedback:", feedback);
  if (m.besluit === "AFGEWEZEN") {
    regels.push("", "Je kunt je formulier intrekken, aanpassen en opnieuw indienen.");
  }
  if (appUrl) regels.push("", `Bekijk je formulier: ${appUrl.replace(/\/+$/, "")}/formulier`);
  regels.push("", "Deze mail is automatisch verstuurd door de roosterwensen-app.");

  return { aan: m.aan.email, onderwerp, tekst: regels.join("\n") };
}
