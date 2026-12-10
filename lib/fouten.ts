import type { Fouten } from "@/lib/validatie";

/** De gebruiker mag dit niet (HTTP 403). */
export class Geweigerd extends Error {
  constructor(message = "Je hebt geen toegang tot deze gegevens.") {
    super(message);
    this.name = "Geweigerd";
  }
}

export class NietGevonden extends Error {
  constructor(message = "Dit formulier bestaat niet (meer).") {
    super(message);
    this.name = "NietGevonden";
  }
}

export class ValidatieFout extends Error {
  constructor(public fouten: Fouten) {
    super(Object.values(fouten).filter(Boolean)[0] ?? "Controleer de invoer.");
    this.name = "ValidatieFout";
  }
}
