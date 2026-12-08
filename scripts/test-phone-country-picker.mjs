import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  envDir: false,
  logLevel: "silent",
  plugins: [react()],
  resolve: {
    alias: {
      "@": new URL("../src", import.meta.url).pathname,
    },
  },
  server: {
    middlewareMode: true,
  },
});

const { default: PhoneNumberInput } =
  await vite.ssrLoadModule("/src/components/ui/PhoneNumberInput.tsx");
const { PHONE_COUNTRY_OPTIONS, getPhoneCountryCode } =
  await vite.ssrLoadModule("/src/data/phoneCountries.ts");

after(async () => {
  await vite.close();
});

test("phone country selector includes worldwide ISO identifiers and calling codes", () => {
  assert.ok(PHONE_COUNTRY_OPTIONS.length >= 200);
  assert.ok(new Set(PHONE_COUNTRY_OPTIONS.map(({ country }) => country)).size
    === PHONE_COUNTRY_OPTIONS.length);

  const togo = PHONE_COUNTRY_OPTIONS.find(({ country }) => country === "TG");
  assert.equal(togo?.callingCode, "+228");
  assert.ok(togo?.name);
  assert.equal(getPhoneCountryCode("+228 90 12 34 56"), "TG");
  assert.ok(PHONE_COUNTRY_OPTIONS.filter(({ isAfrican }) => isAfrican).length >= 50);
  assert.ok(PHONE_COUNTRY_OPTIONS.findIndex(({ isAfrican }) => !isAfrican)
    > PHONE_COUNTRY_OPTIONS.findIndex(({ country }) => country === "ZW"));

  const markup = renderToStaticMarkup(
    createElement(PhoneNumberInput, {
      id: "phone",
      label: "Numéro de téléphone",
      value: "+228 90 12 34 56",
      countryCode: "TG",
      onChange: () => {},
    }),
  );
  assert.match(markup, /aria-label="Pays et indicatif téléphonique"/);
  assert.match(markup, /hidden=""[^>]*role="listbox"/);
  assert.match(markup, />Afrique<\/div>/);
  assert.match(markup, />Autres pays<\/div>/);
  assert.match(markup, /role="option"[^>]*>Togo \(TG\) \+228<\/button>/);
  assert.match(markup, /absolute bottom-full[^"]*max-h-80[^"]*w-full/);
  assert.match(markup, /sm:grid-cols-\[minmax\(0,0\.5fr\)_minmax\(0,1\.9fr\)\]/);
  assert.match(markup, /id="phone"[^>]*value="90123456"/);
});
