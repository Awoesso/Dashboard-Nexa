/**
 * Formatage d'affichage pour le dashboard.
 *
 * Règles :
 * - une devise s'écrit après le montant, avec une espace insécable : « 25 000 FCFA » ;
 * - XOF est un code technique, jamais montré au commerçant (voir `currencyLabel`) ;
 * - une valeur inconnue s'affiche « — », jamais « N/A ».
 */

import { currencyLabel } from "./financeFormat";

const countFormatter = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 0,
});

/** Espace insécable : le montant ne se coupe jamais de sa devise. */
const NBSP = "\u00a0";

export const formatCount = (value: number): string =>
  countFormatter.format(Number.isFinite(value) ? Math.round(value) : 0);

export const formatMoney = (
  value: number,
  currency?: string | null,
): string => {
  const amount = formatCount(value);
  if (!currency) return amount;

  return `${amount}${NBSP}${currencyLabel(currency)}`;
};

/**
 * Variation en pourcentage : « +12,3 % », « −4,0 % » ou « — » si la
 * comparaison n'a pas de sens (premier mois, aucune vente).
 */
export const formatVariation = (change: number | null): string => {
  if (change === null || !Number.isFinite(change)) return "—";

  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  return `${sign}${Math.abs(change).toFixed(1).replace(".", ",")}${NBSP}%`;
};
