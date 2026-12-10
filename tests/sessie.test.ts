import { describe, expect, it } from "vitest";
import { BLOKKEER_MS, hashToken, isGeblokkeerd, MAX_POGINGEN, nieuwToken, registreerMislukt, wisPogingen } from "@/lib/sessie-token";
import { controleerWachtwoord, hashWachtwoord } from "@/lib/wachtwoord";

describe("sessies en wachtwoorden", () => {
  it("maakt lange, willekeurige tokens en slaat alleen de hash op", () => {
    const a = nieuwToken(), b = nieuwToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(hashToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(a)).not.toContain(a);
  });
  it("hasht wachtwoorden met argon2id", async () => {
    const h = await hashWachtwoord("geheim-wachtwoord");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(await controleerWachtwoord(h, "geheim-wachtwoord")).toBe(true);
    expect(await controleerWachtwoord(h, "fout")).toBe(false);
    expect(await controleerWachtwoord("geen-hash", "x")).toBe(false);
  });
  it("blokkeert na te veel mislukte pogingen en geeft daarna weer vrij", () => {
    const k = "test@x.nl"; const t = 1_000_000;
    for (let i = 0; i < MAX_POGINGEN; i++) registreerMislukt(k, t);
    expect(isGeblokkeerd(k, t + 1)).toBe(true);
    expect(isGeblokkeerd(k, t + BLOKKEER_MS + 1)).toBe(false);
    registreerMislukt(k); wisPogingen(k);
    expect(isGeblokkeerd(k)).toBe(false);
  });
});
