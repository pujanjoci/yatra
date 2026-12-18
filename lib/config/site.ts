export interface CountryRegionConfig {
  code: string;
  name: string;
  currencyCode: string;
  currencySymbol: string;
  active: boolean;
}

export const SITE_CONFIG = {
  name: "OnceNepal",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://oncenepal.vercel.app",
  description:
    "Book intercity buses, domestic flights, helicopter tours, hotels, and vehicle rentals across Nepal.",
  keywords: [
    "Nepal travel",
    "Nepal bus booking",
    "Pokhara to Kathmandu bus",
    "Nepal domestic flights",
    "Nepal helicopter tours",
    "Everest helicopter charter",
    "Nepal vehicle rentals",
    "4x4 rental Nepal",
    "Hotels in Kathmandu",
    "Hotels in Pokhara",
    "OnceNepal",
  ],
  author: {
    name: "Pujan Joshi",
    url: "https://github.com/pujanjoci",
  },
  defaultCountry: "NP",
  supportedCountries: [
    {
      code: "NP",
      name: "Nepal",
      currencyCode: "NPR",
      currencySymbol: "NPR",
      active: true,
    },
    {
      code: "BT",
      name: "Bhutan",
      currencyCode: "BTN",
      currencySymbol: "Nu.",
      active: false,
    },
    {
      code: "IN",
      name: "India",
      currencyCode: "INR",
      currencySymbol: "INR",
      active: false,
    },
  ] satisfies CountryRegionConfig[],
} as const;
