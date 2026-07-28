"use client";

import { useMemo, useState } from "react";
import IntlTelInput from "@intl-tel-input/react";
import type { Iso2 } from "intl-tel-input";

const REGION_TO_COUNTRY: Record<string, Iso2> = {
  AU: "au",
  CA: "ca",
  CN: "cn",
  DE: "de",
  ES: "es",
  FR: "fr",
  GB: "gb",
  IN: "in",
  JP: "jp",
  KR: "kr",
  SG: "sg",
  TH: "th",
  US: "us",
};

function inferInitialCountry(locale?: string) {
  const match = locale?.match(/-([A-Za-z]{2})$/);
  if (!match) return "us" satisfies Iso2;

  return REGION_TO_COUNTRY[match[1].toUpperCase()] || ("us" satisfies Iso2);
}

export function PhoneNumberInput({
  value,
  onChange,
  locale,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  locale?: string;
  disabled?: boolean;
}) {
  const [isValid, setIsValid] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const initialCountry = useMemo(() => inferInitialCountry(locale), [locale]);

  return (
    <div className="space-y-1.5">
      <div className="intl-phone-shell rounded-xl border border-stone-200 bg-white px-3 py-2 shadow-sm transition focus-within:border-stone-950 focus-within:ring-2 focus-within:ring-stone-950/10">
        <IntlTelInput
          value={value || ""}
          initialCountry={initialCountry}
          countryOrder={["us", "th", "sg", "gb", "jp"]}
          separateDialCode
          numberDisplayFormat="INTERNATIONAL"
          strictMode
          usePreciseValidation
          loadUtils={() => import("intl-tel-input/utils")}
          onChangeNumber={(number) => {
            onChange(number);
          }}
          onChangeValidity={(nextIsValid) => {
            setIsValid(nextIsValid || !value);
          }}
          inputProps={{
            onBlur: () => setHasInteracted(true),
            placeholder: "Mobile number",
            autoComplete: "tel",
            inputMode: "tel",
            className: "intl-phone-input",
            disabled,
          }}
        />
      </div>
      {hasInteracted && value && !isValid && (
        <p className="text-xs font-medium text-red-700">
          Enter a valid phone number for the selected country.
        </p>
      )}
    </div>
  );
}
