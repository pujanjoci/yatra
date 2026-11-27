export interface CountryRegionConfig {
  code: string;
  name: string;
  currencyCode: string;
  currencySymbol: string;
  active: boolean;
}

export const SITE_CONFIG = {
  name: "Yatra",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://yatra-nepal.vercel.app",
  description:
    "Book intercity buses, domestic flights, helicopter tours, hotels, and vehicle rentals across Nepal with a unified daily itinerary planner.",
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
    "Nepal itinerary planner",
    "Yatra Nepal",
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
  demoNote:
    "Demo data: schedules, availability, and prices are simulated. No payments are processed.",
  bookingDemoNotice:
    "Demo booking: saved to your trip for planning. No payment was charged and no live carrier or hotel reservation was created.",
  transitNote:
    "Fares and travel times are estimates based on local distance. External links open Pathao or inDrive directly.",
} as const;
