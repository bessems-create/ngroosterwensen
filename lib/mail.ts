import "server-only";
import nodemailer from "nodemailer";
import { isTestEmail } from "@/lib/testmodus-constanten";
import { beoordelingMail, type BeoordelingMelding, type MailBericht } from "@/lib/melding-tekst";

/**
 * Uitkomst van een mailpoging, voor de melding aan de schoolleider.
 * - verstuurd: de mailserver heeft de mail aangenomen
 * - uit: er is geen mailserver ingesteld (SMTP_HOST ontbreekt)
 * - overgeslagen: testaccount zonder MAIL_TEST_ONTVANGER
 * - mislukt: de mailserver gaf een fout; de beoordeling zelf is wel opgeslagen
 */
export type MailUitkomst = "verstuurd" | "uit" | "overgeslagen" | "mislukt";

type Env = Record<string, string | undefined>;

export interface MailInstellingen {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  afzender: string;
}

/** Leest de SMTP-instellingen uit de omgeving. Zonder SMTP_HOST staat mail uit. */
export function mailInstellingen(env: Env = process.env): MailInstellingen | null {
  const host = env.SMTP_HOST?.trim();
  if (!host) return null;
  const port = Number(env.SMTP_PORT || 587);
  const afzender = env.MAIL_AFZENDER?.trim() || env.SMTP_USER?.trim();
  if (!afzender) throw new Error("Stel MAIL_AFZENDER in (of SMTP_USER) om mail te versturen.");
  return {
    host,
    port,
    // Poort 465 gebruikt direct TLS; 587 en 25 schakelen over met STARTTLS.
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === "ja" : port === 465,
    user: env.SMTP_USER?.trim() || undefined,
    pass: env.SMTP_WACHTWOORD || undefined,
    afzender,
  };
}

/** Het adres van de app voor de link in de mail. */
export function appUrl(env: Env = process.env): string | null {
  if (env.APP_URL?.trim()) return env.APP_URL.trim();
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return null;
}

/**
 * Bepaalt naar wie de mail echt gaat. Testaccounts (@test.cals.nl) bestaan niet:
 * hun mail gaat naar MAIL_TEST_ONTVANGER als die is ingesteld, en anders nergens heen.
 */
export function ontvanger(email: string, env: Env = process.env): string | null {
  if (!isTestEmail(email)) return email;
  return env.MAIL_TEST_ONTVANGER?.trim() || null;
}

async function verstuur(bericht: MailBericht, env: Env): Promise<MailUitkomst> {
  const inst = mailInstellingen(env);
  const naar = ontvanger(bericht.aan, env);
  if (!inst) {
    console.info(`[mail uit] Zou naar ${bericht.aan} sturen: ${bericht.onderwerp}`);
    return "uit";
  }
  if (!naar) {
    console.info(`[mail overgeslagen] ${bericht.aan} is een testaccount: ${bericht.onderwerp}`);
    return "overgeslagen";
  }
  const transport = nodemailer.createTransport({
    host: inst.host,
    port: inst.port,
    secure: inst.secure,
    auth: inst.user ? { user: inst.user, pass: inst.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  const onderwerp = naar === bericht.aan ? bericht.onderwerp : `[test voor ${bericht.aan}] ${bericht.onderwerp}`;
  await transport.sendMail({ from: inst.afzender, to: naar, subject: onderwerp, text: bericht.tekst });
  return "verstuurd";
}

/**
 * Stuurt de medewerker een mail over de beoordeling. Gooit nooit: een mislukte mail
 * mag de beoordeling niet tegenhouden, die is op dit moment al opgeslagen.
 */
export async function meldBeoordeling(m: BeoordelingMelding, env: Env = process.env): Promise<MailUitkomst> {
  try {
    return await verstuur(beoordelingMail(m, appUrl(env)), env);
  } catch (e) {
    console.error("Mail over beoordeling niet verstuurd:", e);
    return "mislukt";
  }
}
