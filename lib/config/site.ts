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
    "Book intercity buses, compare domestic flights, reserve hotels, explore destinations, and plan daily itineraries across Nepal.",
  keywords: [
    "Nepal travel",
    "Nepal bus booking",
    "Pokhara to Kathmandu bus",
    "Nepal domestic flights",
    "Hotels in Kathmandu",
    "Hotels in Pokhara",
    "Nepal itinerary planner",
    "Kathmandu sightseeing",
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
