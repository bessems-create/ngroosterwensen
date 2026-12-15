/** Mail aan de medewerker na een beoordeling: wanneer, welke tekst, naar wie, en de echte verzending via SMTP. */
import { createServer, type Server } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appUrl, mailInstellingen, meldBeoordeling, ontvanger } from "@/lib/mail";
import { beoordelingMail, moetMelden, type BeoordelingMelding } from "@/lib/melding-tekst";

const melding = (over: Partial<BeoordelingMelding> = {}): BeoordelingMelding => ({
  aan: { naam: "Piet Ubels", email: "p.ubels@cals.nl" },
  schoolleider: "S. Leider",
  schooljaar: "2026-2027",
  van: "INGEDIEND",
  besluit: "GOEDGEKEURD",
  feedback: "",
  ...over,
});

describe("wanneer er een mail komt", () => {
  it("bij elke statuswijziging", () => {
    expect(moetMelden("INGEDIEND", "IN_BEHANDELING", "")).toBe(true);
    expect(moetMelden("IN_BEHANDELING", "GOEDGEKEURD", "")).toBe(true);
    expect(moetMelden("GOEDGEKEURD", "AFGEWEZEN", "x")).toBe(true);
  });

  it("bij gelijke status alleen als er feedback is", () => {
    expect(moetMelden("IN_BEHANDELING", "IN_BEHANDELING", "")).toBe(false);
    expect(moetMelden("IN_BEHANDELING", "IN_BEHANDELING", "  ")).toBe(false);
    expect(moetMelden("IN_BEHANDELING", "IN_BEHANDELING", "Nog even wachten")).toBe(true);
  });
});

describe("tekst van de mail", () => {
  it("goedgekeurd, met link", () => {
    const m = beoordelingMail(melding(), "https://rooster.example.nl/");
    expect(m.aan).toBe("p.ubels@cals.nl");
    expect(m.onderwerp).toBe("Je roosterwensen 2026-2027 zijn goedgekeurd");
    expect(m.tekst).toContain("Beste Piet Ubels,");
    expect(m.tekst).toContain("S. Leider heeft je roosterwensen voor schooljaar 2026-2027 goedgekeurd.");
    expect(m.tekst).toContain("Bekijk je formulier: https://rooster.example.nl/formulier");
    expect(m.tekst).not.toContain("Feedback:");
  });

  it("in behandeling, met feedback", () => {
    const m = beoordelingMail(melding({ besluit: "IN_BEHANDELING", feedback: "Ik kom erop terug." }), null);
    expect(m.onderwerp).toBe("Je roosterwensen 2026-2027 zijn in behandeling");
    expect(m.tekst).toContain("in behandeling genomen");
    expect(m.tekst).toContain("Feedback:\nIk kom erop terug.");
    expect(m.tekst).not.toContain("Bekijk je formulier");
  });

  it("afgewezen legt uit wat de medewerker kan doen", () => {
    const m = beoordelingMail(melding({ besluit: "AFGEWEZEN", feedback: "Te veel vakjes op vrijdag." }), null);
    expect(m.onderwerp).toContain("afgewezen");
    expect(m.tekst).toContain("opnieuw indienen");
  });

  it("alleen nieuwe feedback bij gelijke status", () => {
    const m = beoordelingMail(melding({ van: "IN_BEHANDELING", besluit: "IN_BEHANDELING", feedback: "x" }), null);
    expect(m.onderwerp).toBe("Nieuwe feedback op je roosterwensen 2026-2027");
    expect(m.tekst).toContain("heeft feedback gegeven");
  });
});

describe("instellingen", () => {
  it("zonder SMTP_HOST staat mail uit", () => {
    expect(mailInstellingen({})).toBeNull();
  });

  it("leest host, poort, TLS en afzender", () => {
    expect(mailInstellingen({ SMTP_HOST: "smtp.x.nl", SMTP_USER: "a@x.nl", SMTP_WACHTWOORD: "geheim" })).toEqual({
      host: "smtp.x.nl", port: 587, secure: false, user: "a@x.nl", pass: "geheim", afzender: "a@x.nl",
    });
    const i = mailInstellingen({ SMTP_HOST: "smtp.x.nl", SMTP_PORT: "465", MAIL_AFZENDER: "Roosterwensen <r@x.nl>" });
    expect(i?.secure).toBe(true);
    expect(i?.afzender).toBe("Roosterwensen <r@x.nl>");
  });

  it("eist een afzender", () => {
    expect(() => mailInstellingen({ SMTP_HOST: "smtp.x.nl" })).toThrow(/MAIL_AFZENDER/);
  });

  it("link naar de app: APP_URL, anders het Vercel-domein", () => {
    expect(appUrl({ APP_URL: "https://a.nl" })).toBe("https://a.nl");
    expect(appUrl({ VERCEL_PROJECT_PRODUCTION_URL: "rw.vercel.app" })).toBe("https://rw.vercel.app");
    expect(appUrl({})).toBeNull();
  });

  it("testaccounts krijgen geen mail, tenzij MAIL_TEST_ONTVANGER is ingesteld", () => {
    expect(ontvanger("p.ubels@cals.nl", {})).toBe("p.ubels@cals.nl");
    expect(ontvanger("anna@test.cals.nl", {})).toBeNull();
    expect(ontvanger("anna@test.cals.nl", { MAIL_TEST_ONTVANGER: "ik@x.nl" })).toBe("ik@x.nl");
  });
});

/** Een minimale SMTP-server die ontvangen berichten bewaart. */
function nepSmtp() {
  const ontvangen: { van: string; aan: string[]; data: string }[] = [];
  const server: Server = createServer((sock) => {
    let buf = "";
    let inData = false;
    let huidig = { van: "", aan: [] as string[], data: "" };
    sock.write("220 nep ESMTP\r\n");
    sock.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      let i: number;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const regel = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (inData) {
          if (regel === ".") {
            inData = false;
            ontvangen.push(huidig);
            huidig = { van: "", aan: [], data: "" };
            sock.write("250 OK\r\n");
          } else huidig.data += regel + "\n";
          continue;
        }
        const cmd = regel.slice(0, 4).toUpperCase();
        if (cmd === "EHLO" || cmd === "HELO") sock.write("250 nep\r\n");
        else if (cmd === "MAIL") { huidig.van = regel; sock.write("250 OK\r\n"); }
        else if (cmd === "RCPT") { huidig.aan.push(regel); sock.write("250 OK\r\n"); }
        else if (cmd === "DATA") { inData = true; sock.write("354 Ga je gang\r\n"); }
        else if (cmd === "QUIT") { sock.write("221 Dag\r\n"); sock.end(); }
        else sock.write("250 OK\r\n");
      }
    });
  });
  return {
    ontvangen,
    start: () => new Promise<number>((ok) => server.listen(0, "127.0.0.1", () => ok((server.address() as { port: number }).port))),
    stop: () => new Promise<void>((ok) => server.close(() => ok())),
  };
}

describe("verzenden", () => {
  let smtp: ReturnType<typeof nepSmtp>;
  let env: Record<string, string>;

  beforeEach(async () => {
    smtp = nepSmtp();
    const port = await smtp.start();
    env = { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(port), SMTP_SECURE: "nee", MAIL_AFZENDER: "roosterwensen@cals.nl", APP_URL: "https://rw.nl" };
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(async () => {
    await smtp.stop();
    vi.restoreAllMocks();
  });

  it("stuurt de mail naar de medewerker", async () => {
    expect(await meldBeoordeling(melding(), env)).toBe("verstuurd");
    expect(smtp.ontvangen).toHaveLength(1);
    expect(smtp.ontvangen[0].van).toContain("roosterwensen@cals.nl");
    expect(smtp.ontvangen[0].aan[0]).toContain("p.ubels@cals.nl");
    expect(smtp.ontvangen[0].data).toContain("Subject: Je roosterwensen 2026-2027 zijn goedgekeurd");
  });

  it("stuurt mail voor een testaccount naar MAIL_TEST_ONTVANGER, met het echte adres in het onderwerp", async () => {
    const m = melding({ aan: { naam: "Anna", email: "anna@test.cals.nl" } });
    expect(await meldBeoordeling(m, env)).toBe("overgeslagen");
    expect(await meldBeoordeling(m, { ...env, MAIL_TEST_ONTVANGER: "robbert@x.nl" })).toBe("verstuurd");
    expect(smtp.ontvangen).toHaveLength(1);
    expect(smtp.ontvangen[0].aan[0]).toContain("robbert@x.nl");
    expect(smtp.ontvangen[0].data).toContain("[test voor anna@test.cals.nl]");
  });

  it("zonder mailserver: niets versturen, niet crashen", async () => {
    expect(await meldBeoordeling(melding(), {})).toBe("uit");
  });

  it("een onbereikbare mailserver geeft 'mislukt' en gooit niet", async () => {
    await smtp.stop();
    smtp = nepSmtp();
    await smtp.start();
    expect(await meldBeoordeling(melding(), { ...env, SMTP_PORT: "1" })).toBe("mislukt");
  });
});
