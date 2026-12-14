/** Formatage monétaire et dates, en français, pensé pour un écran de 360 px. */

const numberFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

const compactFormatter = new Intl.NumberFormat("fr-FR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** La devise vient toujours de stores.currency. XOF est seulement un alias lisible. */
export const currencyLabel = (currency: string): string =>
  currency === "XOF" ? "FCFA" : currency;

export const formatAmount = (value: number, currency: string): string =>
  `${numberFormatter.format(Math.round(value))} ${currencyLabel(currency)}`;

export const formatCompactAmount = (value: number, currency: string): string =>
  `${compactFormatter.format(value)} ${currencyLabel(currency)}`;

export const formatPercent = (value: number | null): string => {
  if (value === null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1).replace(".", ",")} %`;
};

export const formatPercentPlain = (value: number): string =>
  `${value.toFixed(1).replace(".", ",")} %`;

export const formatDayLabel = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(date);
};

export const formatLongDate = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Date inconnue";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
};

export const formatDayAndMonth = (isoDate: string): string => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(date);
};

export const formatClock = (date: Date): string =>
  new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash_on_delivery: "Espèces à la livraison",
  flooz: "Flooz",
  t_money: "T-Money",
  tmoney: "T-Money",
  mobile_money: "Mobile Money",
  mobile_money_flooz: "Flooz",
  mobile_money_tmoney: "T-Money",
  card: "Carte",
};

export const paymentMethodLabel = (method: string): string =>
  PAYMENT_METHOD_LABELS[method] ?? "Autre";

/** Pourcentage de collecte, borné, sans division par zéro. */
export const collectedShare = (collected: number, displayed: number): number => {
  if (displayed <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((collected / displayed) * 100)));
};
