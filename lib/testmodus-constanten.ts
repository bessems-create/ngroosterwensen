/** Gedeeld door de app en het seedscript (geen server-only, zodat tsx het ook kan laden). */
export const TEST_DOMEIN = "@test.cals.nl";
export const TEST_WACHTWOORD = "Roosterwens2026!";
export const TESTACCOUNT_EMAIL = `test${TEST_DOMEIN}`;

/** DEMO_GEGEVENS staat aan bij "ja" (ook "Ja", "true", "1", met of zonder spaties of aanhalingstekens). */
export function demoGegevensAan(env: Record<string, string | undefined> = process.env): boolean {
  const w = (env.DEMO_GEGEVENS ?? "").trim().replace(/^["']|["']$/g, "").trim().toLowerCase();
  return ["ja", "true", "1", "yes"].includes(w);
}

/**
 * Testmodus (rolwisselaar en test-medewerkers aanmaken) staat lokaal altijd aan,
 * en online alleen zolang DEMO_GEGEVENS=ja.
 */
export function testmodusAan(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV !== "production" || demoGegevensAan(env);
}

export function isTestEmail(email: string): boolean {
  return email.toLowerCase().endsWith(TEST_DOMEIN);
}
