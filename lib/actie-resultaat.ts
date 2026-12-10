import "server-only";
import { Geweigerd, NietGevonden, ValidatieFout } from "@/lib/fouten";
import type { Fouten } from "@/lib/validatie";

export type ActieResultaat = { ok: true; melding?: string } | { ok: false; fout: string; fouten?: Fouten };

/** Voert een serveractie uit en zet bekende fouten om in een nette Nederlandse melding. */
export async function voerUit(fn: () => Promise<void>, melding?: string): Promise<ActieResultaat> {
  try {
    await fn();
    return { ok: true, melding };
  } catch (e) {
    if (e instanceof ValidatieFout) return { ok: false, fout: e.message, fouten: e.fouten };
    if (e instanceof Geweigerd || e instanceof NietGevonden) return { ok: false, fout: e.message };
    console.error(e);
    return { ok: false, fout: "Er ging iets mis bij het opslaan. Probeer het opnieuw." };
  }
}
