import ct from "countries-and-timezones";

/**
 * Utility using the stable 'countries-and-timezones' library + native browser Intl API
 * to accurately detect visitor's country code (ISO 3166-1 alpha-2, lowercase)
 * without requiring slow or flaky third-party external network API calls.
 */

let inMemoryCountry: string | null = null;

export const getInitialCountrySync = (): string => {
  if (inMemoryCountry) return inMemoryCountry;
  if (typeof window !== "undefined") {
    try {
      const stored = sessionStorage.getItem("edvia_detected_country");
      if (stored && stored.length === 2) {
        inMemoryCountry = stored.toLowerCase();
        return inMemoryCountry;
      }
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        const countryData = ct.getCountryForTimezone(tz);
        if (countryData?.id) {
          const code = countryData.id.toLowerCase();
          saveCountry(code);
          return code;
        }
      }
    } catch {
      // Ignore
    }
  }
  return "in";
};

export const detectUserCountry = async (): Promise<string> => {
  if (inMemoryCountry) return inMemoryCountry;

  // 1. Check session storage cache first
  if (typeof window !== "undefined") {
    try {
      const stored = sessionStorage.getItem("edvia_detected_country");
      if (stored && stored.length === 2) {
        inMemoryCountry = stored.toLowerCase();
        return inMemoryCountry;
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }

  // 2. Accurate client-side detection using 'countries-and-timezones'
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      const countryData = ct.getCountryForTimezone(tz);
      if (countryData?.id) {
        const countryCode = countryData.id.toLowerCase();
        saveCountry(countryCode);
        return countryCode;
      }
    }
  } catch {
    // Ignore timezone detection errors
  }

  // 3. Fallback to navigator.language locale (e.g. "en-NG" -> "ng", "en-GB" -> "gb", "vi-VN" -> "vn")
  try {
    if (typeof navigator !== "undefined" && navigator.language) {
      const parts = navigator.language.split("-");
      if (parts.length > 1 && parts[1].length === 2) {
        const langCountry = parts[1].toLowerCase();
        saveCountry(langCountry);
        return langCountry;
      }
    }
  } catch {
    // Ignore navigator errors
  }

  // 4. Fallback default
  const fallback = "in";
  saveCountry(fallback);
  return fallback;
};

const saveCountry = (country: string) => {
  inMemoryCountry = country.toLowerCase();
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem("edvia_detected_country", inMemoryCountry);
    } catch {
      // Ignore
    }
  }
};
