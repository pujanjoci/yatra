import type { CityId, CityInfo } from "@/lib/types";
import { CITY_MEDIA } from "@/lib/config/media";

export const CITIES: Record<CityId, CityInfo> = {
  kathmandu: {
    id: "kathmandu",
    name: "Kathmandu",
    region: "Kathmandu Valley",
    tagline: "Durbar squares, Buddhist stupas, markets, and valley neighborhoods",
    description:
      "Capital city spanning Kathmandu, Patan, and Bhaktapur, with historic palace squares, stupas, markets, and museums.",
    elevationMeters: 1400,
    bestSeason: "Oct - Dec, Mar - May",
    heroImage: CITY_MEDIA.kathmandu.src,
    coordinates: { lat: 27.7172, lng: 85.324 },
    hasAirport: true,
    airportCode: "KTM",
    popularHubs: [
      "Tribhuvan Domestic Terminal",
      "Sorhakhutte Tourist Bus Park",
      "Gongabu New Bus Park",
      "Kalanki Chowk",
      "Thamel & Lazimpat",
    ],
  },
  pokhara: {
    id: "pokhara",
    name: "Pokhara",
    region: "Gandaki",
    tagline: "Phewa Lake, Sarangkot viewpoints, and Annapurna trailheads",
    description:
      "Lakeside city beneath the Annapurna range with boating on Phewa and Begnas lakes, hilltop viewpoints, and paragliding.",
    elevationMeters: 822,
    bestSeason: "Sep - May",
    heroImage: CITY_MEDIA.pokhara.src,
    coordinates: { lat: 28.2096, lng: 83.9856 },
    hasAirport: true,
    airportCode: "PKR",
    popularHubs: [
      "Pokhara International Airport",
      "Tourist Bus Park Rastra Bank Chowk",
      "Prithvi Chowk Bus Station",
      "Lakeside Baidam",
    ],
  },
  chitwan: {
    id: "chitwan",
    name: "Chitwan",
    region: "Terai",
    tagline: "Chitwan National Park, Rapti River canoeing, and Sauraha",
    description:
      "Lowland national park region along the Rapti and Narayani rivers with wildlife safaris, canoe trips, and Tharu villages.",
    elevationMeters: 150,
    bestSeason: "Oct - Mar",
    heroImage: CITY_MEDIA.chitwan.src,
    coordinates: { lat: 27.5784, lng: 84.4962 },
    hasAirport: true,
    airportCode: "BHR",
    popularHubs: [
      "Bharatpur Airport",
      "Sauraha Tourist Bus Stand",
      "Narayangarh Pulchowk",
    ],
  },
  lumbini: {
    id: "lumbini",
    name: "Lumbini",
    region: "Rupandehi",
    tagline: "Maya Devi Temple, Ashoka Pillar, and monastic zone",
    description:
      "UNESCO World Heritage site centered on the Maya Devi Temple, archaeological gardens, and international monasteries.",
    elevationMeters: 150,
    bestSeason: "Oct - Mar",
    heroImage: CITY_MEDIA.lumbini.src,
    coordinates: { lat: 27.4833, lng: 83.2767 },
    hasAirport: true,
    airportCode: "BWA",
    popularHubs: [
      "Gautam Buddha Airport Bhairahawa",
      "Lumbini Bazaar Gate",
      "Mahilwar Chowk",
    ],
  },
  nagarkot: {
    id: "nagarkot",
    name: "Nagarkot",
    region: "Bhaktapur District",
    tagline: "2,175m ridge viewpoints and Changu Narayan walking trails",
    description:
      "Hilltop town 32 km east of Kathmandu known for sunrise Himalayan views and ridge hikes to Changu Narayan.",
    elevationMeters: 2175,
    bestSeason: "Oct - Apr",
    heroImage: CITY_MEDIA.nagarkot.src,
    coordinates: { lat: 27.7174, lng: 85.5208 },
    hasAirport: false,
    popularHubs: [
      "Nagarkot Bus Stop",
      "Telkot Trailhead",
      "Bhaktapur Kamalbinayak",
    ],
  },
  mustang: {
    id: "mustang",
    name: "Mustang (Jomsom)",
    region: "Mustang District",
    tagline: "Kali Gandaki valley, Jomsom, Marpha village, and Dhumba Lake",
    description:
      "High-altitude district across the Kali Gandaki valley linking Jomsom airport, Marpha apple orchards, Dhumba Lake, and Muktinath.",
    elevationMeters: 2743,
    bestSeason: "Mar - Jun, Sep - Nov",
    heroImage: CITY_MEDIA.mustang.src,
    coordinates: { lat: 28.7806, lng: 83.7229 },
    hasAirport: true,
    airportCode: "JMO",
    popularHubs: [
      "Jomsom Airport",
      "Jomsom Jeep & Bus Stand",
      "Marpha Village Gate",
    ],
  },
};

export const CITY_LIST: CityInfo[] = Object.values(CITIES);
