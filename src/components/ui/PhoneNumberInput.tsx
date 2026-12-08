import { useEffect, useRef, useState } from "react";
import {
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

import { formControlClassName } from "@/components/ui/formControlStyles";
import { PHONE_COUNTRY_OPTIONS } from "@/data/phoneCountries";

const isCountryCode = (value: string): value is CountryCode =>
  PHONE_COUNTRY_OPTIONS.some((option) => option.country === value);

const getBrowserCountry = (): CountryCode | "" => {
  if (typeof navigator === "undefined") {
    return "";
  }

  const region = navigator.language
    .match(/-([A-Z]{2})(?:-|$)/i)?.[1]
    ?.toUpperCase();
  return region && isCountryCode(region) ? region : "";
};

type PhoneNumberInputProps = {
  id: string;
  label: string;
  value: string;
  countryCode: string;
  onChange: (value: string, countryCode: string) => void;
};

const PhoneNumberInput = ({
  id,
  label,
  value,
  countryCode,
  onChange,
}: PhoneNumberInputProps) => {
  const [isCountryMenuOpen, setIsCountryMenuOpen] = useState(false);
  const countryPickerRef = useRef<HTMLDivElement>(null);
  const parsedPhone = parsePhoneNumberFromString(value);
  const country = isCountryCode(countryCode)
    ? countryCode
    : parsedPhone?.country ?? getBrowserCountry();
  const selectedCountry = PHONE_COUNTRY_OPTIONS.find(
    (option) => option.country === country,
  );
  const countryCallingCode = country
    ? getCountryCallingCode(country)
    : null;
  const nationalNumber = parsedPhone?.nationalNumber ??
    (countryCallingCode && value.startsWith("+")
      ? value.replace(/\D/g, "").replace(new RegExp(`^${countryCallingCode}`), "")
      : value);

  const handleCountryChange = (nextCountry: CountryCode | "") => {
    if (!nextCountry) {
      onChange(value, "");
      return;
    }

    const parsed = parsePhoneNumberFromString(value);
    let nationalDigits = parsed?.nationalNumber;
    if (!nationalDigits) {
      nationalDigits = value.replace(/\D/g, "");
      const currentCallingCode = country
        ? getCountryCallingCode(country)
        : null;
      if (value.trim().startsWith("+") && currentCallingCode) {
        nationalDigits = nationalDigits.replace(
          new RegExp(`^${currentCallingCode}`),
          "",
        );
      }
    }

    onChange(
      nationalDigits
        ? `+${getCountryCallingCode(nextCountry)} ${nationalDigits}`
        : value,
      nextCountry,
    );
  };

  const handleNumberChange = (input: string) => {
    const digits = input.replace(/\D/g, "");
    onChange(
      digits && country
        ? `+${getCountryCallingCode(country)} ${digits}`
        : input,
      country ?? "",
    );
  };

  useEffect(() => {
    if (!isCountryMenuOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (
        countryPickerRef.current &&
        !countryPickerRef.current.contains(event.target as Node)
      ) {
        setIsCountryMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCountryMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCountryMenuOpen]);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-[var(--vs-space-2)] sm:grid-cols-[minmax(0,0.5fr)_minmax(0,1.9fr)]">
      <div className="relative min-w-0" ref={countryPickerRef}>
        <button
          aria-expanded={isCountryMenuOpen}
          aria-haspopup="listbox"
          aria-label="Pays et indicatif téléphonique"
          className={`${formControlClassName} flex min-w-0 items-center justify-between gap-1 text-left`}
          onClick={() => setIsCountryMenuOpen((open) => !open)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setIsCountryMenuOpen(true);
            }
          }}
          type="button"
        >
          <span className="truncate">
            {selectedCountry
              ? `${selectedCountry.name} (${selectedCountry.country}) ${selectedCountry.callingCode}`
              : "Choisir un pays"}
          </span>
          <span aria-hidden="true" className="shrink-0">⌄</span>
        </button>
        <div
          aria-label="Pays et indicatifs téléphoniques"
          className="absolute bottom-full left-0 z-30 mb-[var(--vs-space-1)] max-h-80 w-full min-w-0 overflow-y-auto rounded-[var(--vs-radius-form-control)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-1)] shadow-[var(--vs-shadow-utility-lg)]"
          hidden={!isCountryMenuOpen}
          role="listbox"
        >
          <div className="px-[var(--vs-space-2)] py-[var(--vs-space-1)] text-xs font-semibold text-[color:var(--vs-color-text-secondary)]">
            Afrique
          </div>
          {PHONE_COUNTRY_OPTIONS.filter((option) => option.isAfrican).map((option) => (
            <button
              key={option.country}
              aria-selected={country === option.country}
              className="block w-full truncate rounded-[var(--vs-radius-sm)] px-[var(--vs-space-2)] py-[var(--vs-space-1-5)] text-left text-sm hover:bg-[color:var(--vs-color-surface-subtle)]"
              onClick={() => {
                handleCountryChange(option.country);
                setIsCountryMenuOpen(false);
              }}
              role="option"
              type="button"
            >
              {option.name} ({option.country}) {option.callingCode}
            </button>
          ))}
          <div className="px-[var(--vs-space-2)] py-[var(--vs-space-1)] text-xs font-semibold text-[color:var(--vs-color-text-secondary)]">
            Autres pays
          </div>
          {PHONE_COUNTRY_OPTIONS.filter((option) => !option.isAfrican).map((option) => (
            <button
              key={option.country}
              aria-selected={country === option.country}
              className="block w-full truncate rounded-[var(--vs-radius-sm)] px-[var(--vs-space-2)] py-[var(--vs-space-1-5)] text-left text-sm hover:bg-[color:var(--vs-color-surface-subtle)]"
              onClick={() => {
                handleCountryChange(option.country);
                setIsCountryMenuOpen(false);
              }}
              role="option"
              type="button"
            >
              {option.name} ({option.country}) {option.callingCode}
            </button>
          ))}
        </div>
      </div>
      <input
        id={id}
        aria-label={label}
        autoComplete="tel-national"
        className={formControlClassName}
        inputMode="tel"
        onChange={(event) => handleNumberChange(event.target.value)}
        placeholder="Numéro local"
        type="tel"
        value={nationalNumber}
      />
    </div>
  );
};

export default PhoneNumberInput;
