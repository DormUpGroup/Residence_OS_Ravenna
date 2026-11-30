import type { Locale } from "@/lib/types";

/** Display labels for property fields stored in Italian in the demo seed. */
export function secretariatDaysLabel(locale: Locale): string {
  return locale === "it" ? "Lunedì–Venerdì" : "Monday–Friday";
}

export function countryLabel(locale: Locale, country: string): string {
  if (country === "Italia" || country === "Italy") {
    return locale === "it" ? "Italia" : "Italy";
  }
  return country;
}

export function paymentMethodLabel(locale: Locale, method: string): string {
  if (method === "Bonifico") {
    return locale === "it" ? "Bonifico" : "Bank transfer";
  }
  if (method === "Card") {
    return locale === "it" ? "Carta" : "Card";
  }
  return method;
}

export function paymentMethodsLabel(locale: Locale, methods: string[]): string {
  return methods.map((m) => paymentMethodLabel(locale, m)).join(" · ");
}
