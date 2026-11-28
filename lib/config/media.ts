export interface MediaAsset {
  src: string;
  alt: string;
}

export interface HeroVideoAsset {
  id: string;
  label: string;
  src: string;
  poster: string;
  alt: string;
}

/**
 * Looping background videos for the Home hero section.
 * Drop generated MP4s into /public/videos/ (see prompt.txt in project root).
 * Until a video file is present, the hero falls back smoothly to its poster image.
 */
export const HERO_VIDEOS: HeroVideoAsset[] = [
  {
    id: "himalayas",
    label: "Khumbu · Himalayas",
    src: "/videos/hero-1-himalayas.mp4",
    poster: "/images/heli-everest-flyover.jpg",
    alt: "Aerial golden-hour view over snow-capped Himalayan peaks in Nepal",
  },
  {
    id: "pokhara",
    label: "Phewa Lake · Pokhara",
    src: "/videos/hero-1-pokhara.mp4",
    poster: "/images/hero-pokhara.jpg",
    alt: "Calm sunrise over Phewa Lake in Pokhara reflecting the Annapurna range",
  },
  {
    id: "kathmandu",
    label: "Kathmandu Valley",
    src: "/videos/hero-1-kathmandu.mp4",
    poster: "/images/hero-kathmandu.jpg",
    alt: "Warm morning mist drifting over Kathmandu Valley and heritage rooftops",
  },
];

/**
 * Central media registry for Yatra.
 * Photos in /public/images are real photographs from Wikimedia Commons
 * (see public/images/CREDITS.md for author and license details), plus a few
 * originals. Swap any path here without touching components.
 */
const img = (name: string) => `/images/${name}.jpg`;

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
    src: img("city-chitwan"),
    alt: "Rapti River and forest edge in Chitwan National Park",
  },
  lumbini: {
    src: img("city-lumbini"),
    alt: "Maya Devi Temple and sacred garden in Lumbini",
  },
  nagarkot: {
    src: img("city-nagarkot"),
    alt: "Hills and Himalayan skyline seen from Nagarkot",
  },
  mustang: {
    src: img("city-mustang"),
    alt: "Marpha village in the Kali Gandaki valley, Mustang",
  },
};

export const ROUTE_MEDIA: Record<string, MediaAsset> = {
  "pokhara-kathmandu": CITY_MEDIA.kathmandu,
  "kathmandu-pokhara": CITY_MEDIA.pokhara,
  "kathmandu-chitwan": CITY_MEDIA.chitwan,
  "pokhara-mustang": CITY_MEDIA.mustang,
  "kathmandu-lumbini": CITY_MEDIA.lumbini,
  "kathmandu-nagarkot": CITY_MEDIA.nagarkot,
};

const hotelGrand: MediaAsset = {
  src: "/images/hotel-grand-kathmandu.jpg",
  alt: "Carved-timber Newari brick courtyard at a heritage hotel in Lazimpat, Kathmandu",
};
const hotelPatan: MediaAsset = {
  src: img("plc-ktm-patan"),
  alt: "Brick and carved timber temples around Patan Durbar Square, steps from the hotel",
};
const hotelThamel: MediaAsset = {
  src: img("htl-thamel-oasis"),
  alt: "Street scene in Thamel, Kathmandu",
};
const hotelPokhara: MediaAsset = {
  src: "/images/hero-pokhara.jpg",
  alt: "Phewa Lake and the Annapurna range in Pokhara",
};
const hotelChitwan: MediaAsset = {
  src: img("city-chitwan"),
  alt: "Rapti River bank near Sauraha, Chitwan",
};
const hotelLumbini: MediaAsset = {
  src: img("htl-lumbini-serene"),
  alt: "Monastery gardens in the Lumbini Development Zone",
};
const hotelNagarkot: MediaAsset = {
  src: img("htl-nagarkot-ridge"),
  alt: "Ridge view from Nagarkot",
};
const hotelMustang: MediaAsset = {
  src: img("htl-mustang-marpha"),
  alt: "Marpha village in the Kali Gandaki valley",
};

export const HOTEL_MEDIA: Record<
  string,
  { hero: MediaAsset; gallery: string[]; rooms: Record<string, string> }
> = {
  "htl-grand-ktm": {
    hero: hotelGrand,
    gallery: [hotelGrand.src, hotelPatan.src, hotelThamel.src],
    rooms: {
      "rm-grand-deluxe": hotelGrand.src,
      "rm-grand-terrace": hotelPatan.src,
      "rm-grand-royal": hotelGrand.src,
    },
  },
  "htl-patan-atelier": {
    hero: hotelPatan,
    gallery: [hotelPatan.src, CITY_MEDIA.kathmandu.src],
    rooms: {
      "rm-patan-courtyard": hotelPatan.src,
      "rm-patan-pagoda": hotelPatan.src,
    },
  },
  "htl-thamel-oasis": {
    hero: hotelThamel,
    gallery: [hotelThamel.src, CITY_MEDIA.kathmandu.src],
    rooms: {
      "rm-mandala-std": hotelThamel.src,
      "rm-mandala-family": hotelThamel.src,
    },
  },
  "htl-grand-pokhara": {
    hero: hotelPokhara,
    gallery: [hotelPokhara.src, img("plc-pkr-begnas")],
    rooms: {
      "rm-pkr-lake": hotelPokhara.src,
      "rm-pkr-fishtail": img("plc-pkr-begnas"),
    },
  },
  "htl-chitwan-rapti": {
    hero: hotelChitwan,
    gallery: [hotelChitwan.src, img("plc-cht-tharu")],
    rooms: { "rm-cht-cottage": hotelChitwan.src },
  },
  "htl-lumbini-serene": {
    hero: hotelLumbini,
    gallery: [hotelLumbini.src, CITY_MEDIA.lumbini.src],
    rooms: { "rm-lum-garden": hotelLumbini.src },
  },
  "htl-nagarkot-ridge": {
    hero: hotelNagarkot,
    gallery: [hotelNagarkot.src, CITY_MEDIA.nagarkot.src],
    rooms: { "rm-nag-sunrise": hotelNagarkot.src },
  },
  "htl-mustang-marpha": {
    hero: hotelMustang,
    gallery: [hotelMustang.src, CITY_MEDIA.mustang.src],
    rooms: { "rm-mus-nilgiri": hotelMustang.src },
  },
};

export const PLACE_MEDIA: Record<string, MediaAsset> = {
  "plc-ktm-boudha": CITY_MEDIA.kathmandu,
  "plc-ktm-patan": {
    src: img("plc-ktm-patan"),
    alt: "Carved brick temples of Patan Durbar Square in Lalitpur",
  },
  "plc-ktm-swayambhu": {
    src: img("plc-ktm-swayambhu"),
    alt: "Swayambhunath stupa on its hilltop above Kathmandu",
  },
  "plc-ktm-pashupati": {
    src: img("plc-ktm-pashupati"),
    alt: "Pashupatinath temple complex on the Bagmati River",
  },
  "plc-ktm-bhaktapur": {
    src: img("plc-ktm-bhaktapur"),
    alt: "Nyatapola temple in Bhaktapur during a festival",
  },
  "plc-ktm-garden-dreams": {
    src: img("plc-ktm-garden-dreams"),
    alt: "Amphitheater at the Garden of Dreams in Kathmandu",
  },
  "plc-ktm-shivapuri": {
    src: img("plc-ktm-shivapuri"),
    alt: "Wildlife in Shivapuri Nagarjun National Park",
  },
  "plc-ktm-krishnarpan": {
    src: img("plc-ktm-krishnarpan"),
    alt: "Nepali dal bhat tarkari set meal",
  },
  "plc-ktm-kar-alley": {
    src: "/images/hotel-grand-kathmandu.jpg",
    alt: "Brick courtyard with carved timber windows in Kathmandu",
  },
  "plc-ktm-asan": {
    src: img("plc-ktm-asan"),
    alt: "Busy street in the old Kathmandu bazaar",
  },
  "plc-ktm-momo-workshop": {
    src: img("plc-ktm-momo-workshop"),
    alt: "Plate of Nepali momo dumplings",
  },
  "plc-ktm-kirtipur": {
    src: img("plc-ktm-kirtipur"),
    alt: "Hillside landscape near Kirtipur in Kathmandu Valley",
  },
  "plc-pkr-phewa": CITY_MEDIA.pokhara,
  "plc-pkr-sarangkot": {
    src: img("plc-pkr-sarangkot"),
    alt: "Sunrise view from Sarangkot above Pokhara",
  },
  "plc-pkr-shanti": {
    src: img("plc-pkr-shanti"),
    alt: "World Peace Pagoda above Phewa Lake in Pokhara",
  },
  "plc-pkr-paragliding": {
    src: img("plc-pkr-paragliding"),
    alt: "Phewa Lake and Pokhara from the paragliding launch area",
  },
  "plc-pkr-begnas": {
    src: img("plc-pkr-begnas"),
    alt: "Begnas Lake in Pokhara",
  },
  "plc-cht-canoe": CITY_MEDIA.chitwan,
  "plc-cht-tharu": {
    src: img("plc-cht-tharu"),
    alt: "View over Sauraha, the gateway village to Chitwan National Park",
  },
  "plc-lum-mayadevi": CITY_MEDIA.lumbini,
  "plc-nag-changu": CITY_MEDIA.nagarkot,
  "plc-mus-dhumba": CITY_MEDIA.mustang,
};

export const HELICOPTER_MEDIA: Record<string, MediaAsset> = {
  "heli-everest-flyover": {
    src: img("heli-everest-flyover"),
    alt: "Everest panorama from Kala Patthar in the Khumbu region",
  },
  "heli-annapurna-dawn": {
    src: img("heli-annapurna-dawn"),
    alt: "Helicopter in the Annapurna region",
  },
  "heli-mustang-muktinath": {
    src: img("heli-mustang-muktinath"),
    alt: "Mustang valley in the Kali Gandaki corridor",
  },
  "heli-langtang-gosainkunda": {
    src: img("heli-langtang-gosainkunda"),
    alt: "Gosainkunda lake in Rasuwa, Langtang National Park",
  },
};

export const VEHICLE_MEDIA: Record<string, MediaAsset> = {
  "veh-prado-4x4": {
    src: img("veh-prado-4x4"),
    alt: "Toyota Land Cruiser Prado 4x4 SUV",
  },
  "veh-scorpio-4wd": {
    src: img("veh-scorpio-4wd"),
    alt: "Mahindra Scorpio SUV",
  },
  "veh-creta-ev": {
    src: img("veh-creta-ev"),
    alt: "Hyundai Kona Electric SUV",
  },
  "veh-himalayan-450": {
    src: img("veh-himalayan-450"),
    alt: "Royal Enfield Himalayan 450 adventure motorcycle",
  },
  "veh-hiace-van": {
    src: img("veh-hiace-van"),
    alt: "Toyota HiAce long-wheelbase passenger van",
  },
};
