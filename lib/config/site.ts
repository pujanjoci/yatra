export interface CountryRegionConfig {
  code: string;
  name: string;
  currencyCode: string;
  currencySymbol: string;
  active: boolean;
}

export const SITE_CONFIG = {
  name: "Yatra",
  description: "Buses, flights, hotels, and trip planning for Nepal.",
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
