import { hash, verify } from "@node-rs/argon2";

/** argon2id met de standaardinstellingen van @node-rs/argon2 (19 MiB, 2 iteraties). */
export function hashWachtwoord(wachtwoord: string): Promise<string> {
  return hash(wachtwoord);
}

export async function controleerWachtwoord(hashWaarde: string, wachtwoord: string): Promise<boolean> {
  try {
    return await verify(hashWaarde, wachtwoord);
  } catch {
    return false;
  }
}
