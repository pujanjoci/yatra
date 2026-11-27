export interface MediaAsset {
  src: string;
  alt: string;
}

/**
 * Central media registry for Yatra.
 * All destination, corridor route, hotel, and attraction images live here
 * so swapping photography or adding new countries requires zero component edits.
 */
export const CITY_MEDIA: Record<string, MediaAsset> = {
  kathmandu: {
    src: "/images/hero-kathmandu.jpg",
    alt: "Panoramic golden-hour view over Kathmandu Valley with Boudhanath Stupa and distant Himalayan peaks",
  },
  pokhara: {
    src: "/images/hero-pokhara.jpg",
    alt: "Morning reflection of Machhapuchhre and the Annapurna range on Phewa Lake in Pokhara with wooden boats",
  },
  chitwan: {
    src: "https://picsum.photos/seed/yatra-chitwan-rapti-river/1280/800",
    alt: "Misty morning along the Rapti River plains in Chitwan National Park",
  },
  lumbini: {
    src: "https://picsum.photos/seed/yatra-lumbini-sacred-canal/1280/800",
    alt: "Serene sacred garden pathways and reflection pond in Lumbini",
  },
  nagarkot: {
    src: "https://picsum.photos/seed/yatra-nagarkot-dawn-ridge/1280/800",
    alt: "Layered mountain ridges and pine forests at sunrise in Nagarkot",
  },
  mustang: {
    src: "https://picsum.photos/seed/yatra-mustang-kaligandaki/1280/800",
    alt: "Trans-Himalayan cliffs and stone village lanes in Lower Mustang",
  },
};

export const ROUTE_MEDIA: Record<string, MediaAsset> = {
  "pokhara-kathmandu": {
    src: "/images/hero-kathmandu.jpg",
    alt: "Trishuli river valley corridor leading into Kathmandu Valley beneath Himalayan peaks",
  },
  "kathmandu-pokhara": {
    src: "/images/hero-pokhara.jpg",
    alt: "Phewa Lake shoreline and Annapurna skyline welcoming travelers into Pokhara",
  },
  "kathmandu-chitwan": {
    src: "https://picsum.photos/seed/yatra-route-ktm-chitwan/1200/750",
    alt: "Subtropical river lowlands and forest buffer zone on the route to Chitwan",
  },
  "pokhara-mustang": {
    src: "https://picsum.photos/seed/yatra-route-pokhara-mustang/1200/750",
    alt: "High mountain gorge and windswept cliffs connecting Pokhara to Jomsom in Mustang",
  },
  "kathmandu-lumbini": {
    src: "https://picsum.photos/seed/yatra-route-ktm-lumbini/1200/750",
    alt: "Quiet monastic gardens and heritage plains on the journey from Kathmandu to Lumbini",
  },
  "kathmandu-nagarkot": {
    src: "https://picsum.photos/seed/yatra-route-ktm-nagarkot/1200/750",
    alt: "Winding pine ridge road ascending from Kathmandu Valley to Nagarkot",
  },
};

export const HOTEL_MEDIA: Record<
  string,
  { hero: MediaAsset; gallery: string[]; rooms: Record<string, string> }
> = {
  "htl-grand-ktm": {
    hero: {
      src: "/images/hotel-grand-kathmandu.jpg",
      alt: "Sunlit carved-timber Newari brick courtyard at a heritage hotel in Lazimpat, Kathmandu",
    },
    gallery: [
      "/images/hotel-grand-kathmandu.jpg",
      "https://picsum.photos/seed/yatra-htl-ktm-suite/1000/700",
      "https://picsum.photos/seed/yatra-htl-ktm-dining/1000/700",
      "https://picsum.photos/seed/yatra-htl-ktm-pool/1000/700",
    ],
    rooms: {
      "rm-grand-deluxe": "https://picsum.photos/seed/yatra-rm-ktm-deluxe/800/550",
      "rm-grand-terrace": "https://picsum.photos/seed/yatra-rm-ktm-terrace/800/550",
      "rm-grand-royal": "https://picsum.photos/seed/yatra-rm-ktm-royal/800/550",
    },
  },
  "htl-patan-atelier": {
    hero: {
      src: "https://picsum.photos/seed/yatra-patan-brickhouse/1200/800",
      alt: "Restored traditional brick townhouse hotel near Patan Durbar Square",
    },
    gallery: [
      "https://picsum.photos/seed/yatra-patan-brickhouse/1200/800",
      "https://picsum.photos/seed/yatra-patan-rooftop/1000/700",
      "https://picsum.photos/seed/yatra-patan-suite/1000/700",
    ],
    rooms: {
      "rm-patan-courtyard": "https://picsum.photos/seed/yatra-rm-patan-loft/800/550",
      "rm-patan-pagoda": "https://picsum.photos/seed/yatra-rm-patan-pagoda/800/550",
    },
  },
  "htl-thamel-oasis": {
    hero: {
      src: "https://picsum.photos/seed/yatra-thamel-garden/1200/800",
      alt: "Garden courtyard hotel in North Thamel, Kathmandu",
    },
    gallery: [
      "https://picsum.photos/seed/yatra-thamel-garden/1200/800",
      "https://picsum.photos/seed/yatra-thamel-room/1000/700",
    ],
    rooms: {
      "rm-mandala-std": "https://picsum.photos/seed/yatra-rm-mandala-std/800/550",
      "rm-mandala-family": "https://picsum.photos/seed/yatra-rm-mandala-triple/800/550",
    },
  },
  "htl-grand-pokhara": {
    hero: {
      src: "/images/hero-pokhara.jpg",
      alt: "Lakeside pavilion overlooking Phewa Lake and the Annapurna range in Pokhara",
    },
    gallery: [
      "/images/hero-pokhara.jpg",
      "https://picsum.photos/seed/yatra-pokhara-suite/1000/700",
      "https://picsum.photos/seed/yatra-pokhara-terrace/1000/700",
    ],
    rooms: {
      "rm-pkr-lake": "https://picsum.photos/seed/yatra-rm-pkr-king/800/550",
      "rm-pkr-fishtail": "https://picsum.photos/seed/yatra-rm-pkr-suite/800/550",
    },
  },
  "htl-chitwan-rapti": {
    hero: {
      src: "https://picsum.photos/seed/yatra-chitwan-lodge/1200/800",
      alt: "Earth-plastered eco-safari cottages beside the Rapti River in Chitwan",
    },
    gallery: [
      "https://picsum.photos/seed/yatra-chitwan-lodge/1200/800",
      "https://picsum.photos/seed/yatra-chitwan-veranda/1000/700",
    ],
    rooms: {
      "rm-cht-cottage": "https://picsum.photos/seed/yatra-rm-cht-villa/800/550",
    },
  },
  "htl-lumbini-serene": {
    hero: {
      src: "https://picsum.photos/seed/yatra-lumbini-retreat/1200/800",
      alt: "Peaceful brick courtyard retreat with shaded verandas in Lumbini",
    },
    gallery: ["https://picsum.photos/seed/yatra-lumbini-retreat/1200/800"],
    rooms: {
      "rm-lum-garden": "https://picsum.photos/seed/yatra-rm-lum-deluxe/800/550",
    },
  },
  "htl-nagarkot-ridge": {
    hero: {
      src: "https://picsum.photos/seed/yatra-nagarkot-resort/1200/800",
      alt: "Mountain-ridge resort with east-facing glass balconies in Nagarkot",
    },
    gallery: ["https://picsum.photos/seed/yatra-nagarkot-resort/1200/800"],
    rooms: {
      "rm-nag-sunrise": "https://picsum.photos/seed/yatra-rm-nag-sunrise/800/550",
    },
  },
  "htl-mustang-marpha": {
    hero: {
      src: "https://picsum.photos/seed/yatra-marpha-stonehouse/1200/800",
      alt: "Traditional stone-walled boutique lodge framed by apple orchards in Marpha, Mustang",
    },
    gallery: ["https://picsum.photos/seed/yatra-marpha-stonehouse/1200/800"],
    rooms: {
      "rm-mus-nilgiri": "https://picsum.photos/seed/yatra-rm-mus-timber/800/550",
    },
  },
};

export const PLACE_MEDIA: Record<string, MediaAsset> = {
  "plc-ktm-boudha": CITY_MEDIA.kathmandu,
  "plc-ktm-patan": {
    src: "https://picsum.photos/seed/yatra-patan-durbar/900/600",
    alt: "Carved stone and brick temples of Patan Durbar Square in Lalitpur",
  },
  "plc-ktm-swayambhu": {
    src: "https://picsum.photos/seed/yatra-swayambhu-hilltop/900/600",
    alt: "Hilltop stupa of Swayambhunath overlooking Kathmandu Valley",
  },
  "plc-ktm-pashupati": {
    src: "https://picsum.photos/seed/yatra-pashupati-river/900/600",
    alt: "Evening oil lamps along the Bagmati River steps at Pashupatinath",
  },
  "plc-ktm-bhaktapur": {
    src: "https://picsum.photos/seed/yatra-bhaktapur-pottery/900/600",
    alt: "Sun-dried clay pottery and multi-tiered pagoda in Bhaktapur Old Town",
  },
  "plc-ktm-garden-dreams": {
    src: "https://picsum.photos/seed/yatra-garden-of-dreams/900/600",
    alt: "Lotus pond and classical pavilions inside the Garden of Dreams in Kathmandu",
  },
  "plc-ktm-shivapuri": {
    src: "https://picsum.photos/seed/yatra-shivapuri-trail/900/600",
    alt: "Forested walking ridge inside Shivapuri Nagarjun National Park",
  },
  "plc-ktm-krishnarpan": {
    src: "https://picsum.photos/seed/yatra-newari-feast/900/600",
    alt: "Traditional brass platter Newari and Nepali dinner setting",
  },
  "plc-ktm-kar-alley": {
    src: "https://picsum.photos/seed/yatra-babermahal-coffee/900/600",
    alt: "Courtyard specialty coffee bar at Baber Mahal in Kathmandu",
  },
  "plc-ktm-asan": {
    src: "https://picsum.photos/seed/yatra-asan-spice-bazaar/900/600",
    alt: "Colorful spice sacks and brassware stalls at Asan Tole market",
  },
  "plc-ktm-momo-workshop": {
    src: "https://picsum.photos/seed/yatra-momo-cooking/900/600",
    alt: "Freshly folded handmade Nepali momos in a bamboo steamer",
  },
  "plc-ktm-kirtipur": {
    src: "https://picsum.photos/seed/yatra-kirtipur-ridge/900/600",
    alt: "Historic brick hillside lanes of Kirtipur overlooking the valley",
  },
  "plc-pkr-phewa": CITY_MEDIA.pokhara,
  "plc-pkr-sarangkot": {
    src: "https://picsum.photos/seed/yatra-sarangkot-dawn/900/600",
    alt: "First golden morning light across the Annapurna range from Sarangkot",
  },
  "plc-pkr-shanti": {
    src: "https://picsum.photos/seed/yatra-peace-pagoda/900/600",
    alt: "White World Peace Pagoda perched above Phewa Lake in Pokhara",
  },
  "plc-pkr-paragliding": {
    src: "https://picsum.photos/seed/yatra-pokhara-paragliding/900/600",
    alt: "Tandem paraglider soaring high above Phewa Lake with mountain backdrop",
  },
  "plc-pkr-begnas": {
    src: "https://picsum.photos/seed/yatra-begnas-lake/900/600",
    alt: "Calm green hills surrounding Begnas Lake in east Pokhara",
  },
  "plc-cht-canoe": CITY_MEDIA.chitwan,
  "plc-cht-tharu": {
    src: "https://picsum.photos/seed/yatra-tharu-heritage/900/600",
    alt: "Painted mud-relief courtyard at the Tharu Cultural Museum in Sauraha",
  },
  "plc-lum-mayadevi": CITY_MEDIA.lumbini,
  "plc-nag-changu": CITY_MEDIA.nagarkot,
  "plc-mus-dhumba": CITY_MEDIA.mustang,
};
