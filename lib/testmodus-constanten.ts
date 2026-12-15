/** Gedeeld door de app en het seedscript (geen server-only, zodat tsx het ook kan laden). */
export const TEST_DOMEIN = "@test.cals.nl";
export const TEST_WACHTWOORD = "Roosterwens2026!";
export const TESTACCOUNT_EMAIL = `test${TEST_DOMEIN}`;

/**
 * Testmodus (rolwisselaar en test-medewerkers aanmaken) staat lokaal altijd aan,
 * en online alleen zolang DEMO_GEGEVENS=ja.
 */
export function testmodusAan(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV !== "production" || env.DEMO_GEGEVENS === "ja";
}

export function isTestEmail(email: string): boolean {
  return email.toLowerCase().endsWith(TEST_DOMEIN);
}
