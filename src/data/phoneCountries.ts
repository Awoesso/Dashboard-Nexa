import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export type PhoneCountryOption = {
  country: CountryCode;
  name: string;
  callingCode: string;
  isAfrican: boolean;
};

const AFRICAN_COUNTRY_CODES = new Set<CountryCode>([
  "DZ", "AO", "BJ", "BW", "BF", "BI", "CV", "CM", "CF", "TD",
  "KM", "CG", "CD", "CI", "DJ", "EG", "GQ", "ER", "SZ", "ET",
  "GA", "GM", "GH", "GN", "GW", "KE", "LS", "LR", "LY", "MG",
  "MW", "ML", "MR", "MU", "MA", "MZ", "NA", "NE", "NG", "RW",
  "ST", "SN", "SC", "SL", "SO", "ZA", "SS", "SD", "TZ", "TG",
  "TN", "UG", "EH", "ZM", "ZW",
]);

const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });

export const PHONE_COUNTRY_OPTIONS: PhoneCountryOption[] = getCountries()
  .map((country) => ({
    country,
    name: regionNames.of(country) ?? country,
    callingCode: `+${getCountryCallingCode(country)}`,
    isAfrican: AFRICAN_COUNTRY_CODES.has(country),
  }))
  .sort((left, right) => {
    if (left.isAfrican !== right.isAfrican) {
      return left.isAfrican ? -1 : 1;
    }

    return left.name.localeCompare(right.name, "fr", {
      sensitivity: "base",
    });
  });

export const getPhoneCountryCode = (
  phone: string | null | undefined,
): CountryCode | null => parsePhoneNumberFromString(phone ?? "")?.country ?? null;

export const getBrowserPhoneCountry = (): CountryCode | null => {
  if (typeof navigator === "undefined") {
    return null;
  }

  const region = navigator.language
    .match(/-([A-Z]{2})(?:-|$)/i)?.[1]
    ?.toUpperCase();
  return PHONE_COUNTRY_OPTIONS.find((option) => option.country === region)?.country ?? null;
};
