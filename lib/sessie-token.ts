import { createHash, randomBytes } from "node:crypto";

export const SESSIE_COOKIE = "rw_sessie";
export const SESSIE_DUUR_MS = 8 * 60 * 60 * 1000; // 8 uur

export function nieuwToken(): string {
  return randomBytes(32).toString("base64url");
}

/** In de database staat alleen de hash van het token; een gelekte database geeft geen geldige sessies. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Eenvoudige rem op inlogpogingen per e-mailadres (in geheugen, per serverproces). */
const pogingen = new Map<string, { aantal: number; sinds: number }>();
export const MAX_POGINGEN = 5;
export const BLOKKEER_MS = 15 * 60 * 1000;

export function isGeblokkeerd(sleutel: string, nu = Date.now()): boolean {
  const p = pogingen.get(sleutel);
  if (!p) return false;
  if (nu - p.sinds > BLOKKEER_MS) {
    pogingen.delete(sleutel);
    return false;
  }
  return p.aantal >= MAX_POGINGEN;
}

export function registreerMislukt(sleutel: string, nu = Date.now()): void {
  const p = pogingen.get(sleutel);
  if (!p || nu - p.sinds > BLOKKEER_MS) pogingen.set(sleutel, { aantal: 1, sinds: nu });
  else p.aantal++;
}

export function wisPogingen(sleutel: string): void {
  pogingen.delete(sleutel);
}
