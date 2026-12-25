export type EtablissementType =
  | "hopital"
  | "clinique"
  | "centre_de_sante"
  | "laboratoire"
  | "tous";

export interface HealthFacilityEntry {
  name: string;
  category: string;
  city: string;
  quartier?: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  openingHours?: string;
  emergency24h?: boolean;
  services?: string[];
  mapsUrl: string;
  sourceUrl?: string;
  source: "Référentiel MINSANTE" | "GuideSante.cm" | "OpenStreetMap";
}

export interface HealthFacilitySearchResult {
  city: string;
  quartier?: string;
  typeRequested: EtablissementType;
  specialiteRequested?: string;
  urgence?: boolean;
  sourcesChecked: string[];
  totalFound: number;
  facilities: HealthFacilityEntry[];
  emergencyNumbers: {
    samuSante: string;
    pompiers: string;
    police: string;
    urgenceGenerale: string;
  };
  note?: string;
}

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 7000;

const guidesanteFacilityCache = new Map<
  string,
  CacheEntry<HealthFacilityEntry[]>
>();
const nominatimFacilityCache = new Map<
  string,
  CacheEntry<HealthFacilityEntry[]>
>();

const CAMEROON_REFERENCE_FACILITIES: HealthFacilityEntry[] = [
  // Yaoundé
  {
    name: "Hôpital Central de Yaoundé (HCY)",
    category: "Hôpital Central (Référence Nationale)",
    city: "Yaoundé",
    quartier: "Centre-Ville / Messa",
    address: "Avenue Henry Dunant, Quartier Messa, Yaoundé",
    phone: "+237 222 23 40 20",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences médico-chirurgicales 24h/24",
      "Médecine interne",
      "Chirurgie générale & traumatologie",
      "Maternité & gynéco-obstétrique",
      "Pédiatrie",
      "Cardiologie",
      "Laboratoire & imagerie",
    ],
    mapsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=3.871955,11.510539",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Centre Hospitalier Universitaire de Yaoundé (CHUY)",
    category: "Hôpital Universitaire (Référence)",
    city: "Yaoundé",
    quartier: "Melen",
    address: "Boulevard Henri Dunant / Carrefour Melen, Yaoundé",
    phone: "+237 222 31 25 67",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & réanimation 24h/24",
      "Médecine interne & maladies infectieuses",
      "Chirurgie spécialisée",
      "Pédiatrie",
      "Maternité",
      "Laboratoire & radiologie",
    ],
    mapsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=3.86175,11.49863",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Gynéco-Obstétrique et Pédiatrique de Yaoundé (HGOPY)",
    category: "Hôpital Spécialisé Mère-Enfant",
    city: "Yaoundé",
    quartier: "Ngousso",
    address: "Rue 1.564, Ngousso, Yaoundé V",
    phone: "+237 222 21 24 30",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences pédiatriques & néonatales 24h/24",
      "Maternité & grossesses à risque",
      "Gynécologie-obstétrique",
      "Pédiatrie générale",
      "Chirurgie pédiatrique",
    ],
    mapsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=3.88914,11.54502",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Général de Yaoundé (HGY)",
    category: "Hôpital Général (1re Catégorie)",
    city: "Yaoundé",
    quartier: "Ngousso",
    address: "Rue 1.564, Ngousso, Yaoundé V",
    phone: "+237 222 20 28 02",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & soins intensifs 24h/24",
      "Cardiologie & neurologie",
      "Oncologie & radiothérapie",
      "Chirurgie & orthopédie",
      "Imagerie médicale (scanner/IRM)",
      "Laboratoire d'analyses",
    ],
    mapsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=3.88782,11.54719",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de Biyem-Assi",
    category: "Hôpital de District",
    city: "Yaoundé",
    quartier: "Biyem-Assi",
    address: "Rue du Caféier, Biyem-Assi, Yaoundé VI",
    openingHours: "Ouvert 24h/24 (Urgences & Maternité)",
    emergency24h: true,
    services: [
      "Urgences de proximité 24h/24",
      "Consultations générales",
      "Maternité & CPN",
      "Pédiatrie",
      "Prise en charge paludisme / TDR",
      "Laboratoire de base",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20Biyem-Assi%20Yaound%C3%A9",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de la Cité Verte",
    category: "Hôpital de District",
    city: "Yaoundé",
    quartier: "Cité Verte / Madagascar",
    address: "Quartier Cité Verte, Yaoundé II",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & médecine générale",
      "Maternité & CPN",
      "Pédiatrie",
      "Laboratoire & vaccination",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20la%20Cit%C3%A9%20Verte%20Yaound%C3%A9",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District d'Efoulan",
    category: "Hôpital de District",
    city: "Yaoundé",
    quartier: "Efoulan",
    address: "Quartier Efoulan, Yaoundé III",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & petite chirurgie",
      "Médecine générale",
      "Maternité & pédiatrie",
      "Laboratoire",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20d%27Efoulan%20Yaound%C3%A9",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Centre Pasteur du Cameroun (CPC)",
    category: "Laboratoire National de Référence & Vaccination",
    city: "Yaoundé",
    quartier: "Centre-Ville / Plateau Atemengue",
    address: "Rue Henri Dunant, près du CHU / Hôpital Central, Yaoundé",
    phone: "+237 222 23 10 15",
    openingHours: "Lun–Ven 07h30–15h30, Sam matin (urgences labo selon garde)",
    emergency24h: false,
    services: [
      "Analyses médicales & biologie complète",
      "Dépistage paludisme, typhoïde, hépatites, VIH",
      "Centre international de vaccination (fièvre jaune, méningite...)",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Centre%20Pasteur%20du%20Cameroun%20Yaound%C3%A9",
    source: "Référentiel MINSANTE",
  },

  // Douala
  {
    name: "Hôpital Laquintinie de Douala",
    category: "Hôpital Central / Référence",
    city: "Douala",
    quartier: "Akwa / Bali",
    address: "Rue Dika Mpondo (N°1151), Akwa / Bali, Douala I",
    phone: "+237 233 42 68 84",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & traumatologie 24h/24",
      "Médecine interne & réanimation",
      "Maternité & gynécologie",
      "Pédiatrie",
      "Chirurgie générale",
      "Laboratoire & imagerie",
    ],
    mapsUrl:
      "https://www.google.com/maps/dir/?api=1&destination=4.048844,9.699787",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Général de Douala (HGD)",
    category: "Hôpital Général (1re Catégorie)",
    city: "Douala",
    quartier: "Beedi / Maképé",
    address: "Quartier Beedi, Douala V",
    phone: "+237 233 37 01 44",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & réanimation 24h/24",
      "Cardiologie, néphrologie & dialyse",
      "Chirurgie spécialisée & neurochirurgie",
      "Pédiatrie & maternité",
      "Scanner, IRM & laboratoire complet",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20G%C3%A9n%C3%A9ral%20de%20Douala",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Gynéco-Obstétrique et Pédiatrique de Douala (HGOPED)",
    category: "Hôpital Spécialisé Mère-Enfant",
    city: "Douala",
    quartier: "Yassa",
    address: "Zone Yassa, Entrée Est, Douala III",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences pédiatriques & néonatales 24h/24",
      "Maternité & gynécologie-obstétrique",
      "Pédiatrie & vaccination",
      "Laboratoire & échographie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=HGOPED%20Yassa%20Douala",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de Bonassama",
    category: "Hôpital de District",
    city: "Douala",
    quartier: "Bonabéri",
    address: "Bonabéri, Douala IV",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & médecine générale 24h/24",
      "Maternité & CPN",
      "Pédiatrie",
      "Laboratoire & TDR paludisme",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20Bonassama%20Bonab%C3%A9ri%20Douala",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de Deido",
    category: "Hôpital de District",
    city: "Douala",
    quartier: "Deido",
    address: "Rond-point Deido / Grand Moulin, Douala I",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences de proximité 24h/24",
      "Médecine générale & soins infirmiers",
      "Maternité & pédiatrie",
      "Laboratoire",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20Deido%20Douala",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de Logbaba",
    category: "Hôpital de District",
    city: "Douala",
    quartier: "Logbaba / Ndokoti",
    address: "Quartier Logbaba, Douala III",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & traumatologie de base",
      "Médecine générale",
      "Maternité & pédiatrie",
      "Laboratoire",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20Logbaba%20Douala",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de Nylon",
    category: "Hôpital de District",
    city: "Douala",
    quartier: "Nylon / Brazzaville",
    address: "Quartier Nylon, Douala III",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine générale",
      "Maternité & CPN",
      "Pédiatrie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20Nylon%20Douala",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de Bangue",
    category: "Hôpital de District",
    city: "Douala",
    quartier: "Bonamoussadi / Kotto / Bangue",
    address: "Quartier Bangue, Douala V",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine générale",
      "Maternité & pédiatrie",
      "Laboratoire",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20Bangue%20Douala",
    source: "Référentiel MINSANTE",
  },

  // Autres régions
  {
    name: "Hôpital Régional de Bafoussam",
    category: "Hôpital Régional",
    city: "Bafoussam",
    quartier: "Centre / Tamdja",
    address: "Quartier Tamdja, Bafoussam",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences & réanimation 24h/24",
      "Chirurgie, maternité & pédiatrie",
      "Médecine interne",
      "Laboratoire & imagerie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20R%C3%A9gional%20de%20Bafoussam",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional de Garoua",
    category: "Hôpital Régional",
    city: "Garoua",
    quartier: "Plateau",
    address: "Plateau administratif, Garoua",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine interne, chirurgie, maternité & pédiatrie",
      "Laboratoire & imagerie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20R%C3%A9gional%20de%20Garoua",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional de Maroua",
    category: "Hôpital Régional",
    city: "Maroua",
    quartier: "Domayo",
    address: "Domayo, Maroua",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine générale, chirurgie, maternité & pédiatrie",
      "Laboratoire",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20R%C3%A9gional%20de%20Maroua",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional de Ngaoundéré",
    category: "Hôpital Régional",
    city: "Ngaoundéré",
    quartier: "Centre",
    address: "Ngaoundéré",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Chirurgie, maternité, pédiatrie & médecine interne",
      "Laboratoire",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20R%C3%A9gional%20de%20Ngaound%C3%A9r%C3%A9",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional de Bamenda",
    category: "Hôpital Régional",
    city: "Bamenda",
    quartier: "Azire / Up Station",
    address: "Bamenda, Nord-Ouest",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Chirurgie, maternité, pédiatrie & médecine interne",
      "Laboratoire & imagerie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Bamenda%20Regional%20Hospital%20Cameroon",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional de Buea",
    category: "Hôpital Régional",
    city: "Buea",
    quartier: "Bokwango / Clerks Quarters",
    address: "Buea, Sud-Ouest",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine générale, maternité, pédiatrie & chirurgie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Buea%20Regional%20Hospital%20Cameroon",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional de Limbe",
    category: "Hôpital Régional",
    city: "Limbe",
    quartier: "Mile 1",
    address: "Mile 1, Limbe",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine, chirurgie, maternité & pédiatrie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Limbe%20Regional%20Hospital%20Cameroon",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional de Bertoua",
    category: "Hôpital Régional",
    city: "Bertoua",
    quartier: "Centre",
    address: "Bertoua, Est",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine, maternité, pédiatrie & chirurgie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20R%C3%A9gional%20de%20Bertoua",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital Régional d'Ebolowa",
    category: "Hôpital Régional",
    city: "Ebolowa",
    quartier: "Nko'ovos",
    address: "Ebolowa, Sud",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine, maternité, pédiatrie & chirurgie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20R%C3%A9gional%20d%27Ebolowa",
    source: "Référentiel MINSANTE",
  },
  {
    name: "Hôpital de District de Kribi",
    category: "Hôpital de District",
    city: "Kribi",
    quartier: "Centre",
    address: "Kribi, Sud",
    openingHours: "Ouvert 24h/24",
    emergency24h: true,
    services: [
      "Urgences 24h/24",
      "Médecine générale, maternité, pédiatrie & petite chirurgie",
    ],
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=H%C3%B4pital%20de%20District%20de%20Kribi",
    source: "Référentiel MINSANTE",
  },
];

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function cityToSlug(city: string): string {
  return normalizeText(city).replace(/\s+/g, "-");
}

function normalizeFacilityKey(name: string): string {
  return normalizeText(name)
    .replace(/\b(de|du|des|la|le|les|d|l|cameroun|yaounde|douala)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchGuideSanteFacilities(
  section: "hopitaux" | "cliniques" | "laboratoires",
  citySlug: string,
  cityLabel: string,
  qTerm?: string,
): Promise<HealthFacilityEntry[]> {
  const cacheKey = `${section}:${citySlug}:${normalizeText(qTerm || "")}`;
  const cached = guidesanteFacilityCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const params = new URLSearchParams();
  if (citySlug) params.set("city", citySlug);
  if (qTerm) params.set("q", qTerm);

  const url = `https://guidesante.cm/${section}?${params.toString()}`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; MboaSante/1.0)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }
  const html = await response.text();

  const entries: HealthFacilityEntry[] = [];
  const cardMatches = html.matchAll(
    /<article\s+class="card card-hover est-card">([\s\S]*?)<\/article>/gi,
  );

  for (const match of cardMatches) {
    const card = match[1];
    const titleMatch = card.match(
      /<h3>\s*<a\s+href="([^"]+)">([\s\S]*?)<\/a>\s*<\/h3>/i,
    );
    if (!titleMatch) continue;

    const relUrl = decodeHtmlEntities(titleMatch[1]);
    const name = stripTags(titleMatch[2]);
    const metaMatch = card.match(/<div\s+class="est-meta">([\s\S]*?)<\/div>/i);
    const metaSpans = metaMatch
      ? Array.from(metaMatch[1].matchAll(/<span>([\s\S]*?)<\/span>/gi)).map(
          (m) => stripTags(m[1]),
        )
      : [];

    const category =
      metaSpans[0] ||
      (section === "hopitaux"
        ? "Hôpital"
        : section === "cliniques"
          ? "Clinique"
          : "Laboratoire");
    const detectedCity = metaSpans[1] || cityLabel;

    const addrMatch = card.match(/<p\s+class="small muted"[^>]*>([\s\S]*?)<\/p>/i);
    const address = addrMatch ? stripTags(addrMatch[1]) : undefined;
    const mapsMatch = card.match(
      /href="(https:\/\/www\.google\.com\/maps[^"]+)"/i,
    );

    const is24h = /\b24\s*h|urgence/i.test(card);

    entries.push({
      name,
      category,
      city: detectedCity,
      address: address ? `${address}, ${detectedCity}` : detectedCity,
      emergency24h: is24h || undefined,
      mapsUrl: mapsMatch
        ? decodeHtmlEntities(mapsMatch[1])
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${name} ${address || ""} ${detectedCity} Cameroun`,
          )}`,
      sourceUrl: `https://guidesante.cm${relUrl}`,
      source: "GuideSante.cm",
    });
  }

  guidesanteFacilityCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: entries,
  });
  return entries;
}

interface NominatimItem {
  lat?: string;
  lon?: string;
  category?: string;
  type?: string;
  name?: string;
  display_name?: string;
  address?: {
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    town?: string;
    city?: string;
    state?: string;
  };
  extratags?: {
    phone?: string;
    "contact:phone"?: string;
    "contact:whatsapp"?: string;
    website?: string;
    opening_hours?: string;
    emergency?: string;
    healthcare?: string;
    "healthcare:speciality"?: string;
  };
}

function translateSpeciality(raw?: string): string[] | undefined {
  if (!raw) return undefined;
  const map: Record<string, string> = {
    gynaecology: "Gynécologie-obstétrique",
    paediatrics: "Pédiatrie",
    pediatrics: "Pédiatrie",
    general: "Médecine générale",
    surgery: "Chirurgie",
    cardiology: "Cardiologie",
    optometry: "Ophtalmologie / Optométrie",
    dentist: "Soins dentaires",
    laboratory: "Laboratoire d'analyses",
    emergency: "Urgences",
  };
  const items = raw
    .split(/[;,]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .map((s) => map[s] || s);
  return items.length > 0 ? items : undefined;
}

async function fetchNominatimFacilities(
  queryText: string,
  cityLabel: string,
): Promise<HealthFacilityEntry[]> {
  const cacheKey = normalizeText(queryText);
  const cached = nominatimFacilityCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    queryText,
  )}&countrycodes=cm&format=jsonv2&addressdetails=1&extratags=1&limit=8`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "MboaSante/1.0 (https://guidesante.cm)",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from Nominatim`);
  }

  const items = (await response.json()) as NominatimItem[];
  const entries: HealthFacilityEntry[] = [];

  for (const item of items) {
    const rawName = (item.name || "").trim();
    if (!rawName) continue;
    if (
      item.type === "mortuary" ||
      /\b(morgue|mortuary|cimetiere|cemetery)\b/i.test(rawName)
    ) {
      continue;
    }
    if (item.category !== "amenity" && item.category !== "shop") {
      continue;
    }
    if (item.type === "monument" || item.type === "pharmacy") {
      continue;
    }

    const tags = item.extratags || {};
    const addr = item.address || {};
    const quartier =
      addr.suburb || addr.neighbourhood || addr.quarter || undefined;
    const city = addr.city || addr.town || cityLabel;
    const streetParts = [addr.road, quartier, city].filter(Boolean);
    const address =
      streetParts.length > 0 ? streetParts.join(", ") : item.display_name;

    const category =
      item.type === "hospital"
        ? "Hôpital"
        : item.type === "clinic"
          ? "Clinique / Centre médical"
          : item.type === "doctors"
            ? "Cabinet médical"
            : item.type === "optician"
              ? "Clinique ophtalmologique"
              : item.type === "dentist"
                ? "Cabinet / Clinique dentaire"
                : tags.healthcare === "laboratory"
                  ? "Laboratoire"
                  : "Centre de santé";

    const phone = tags.phone || tags["contact:phone"];
    const emergency24h =
      tags.emergency === "yes" ||
      (tags.opening_hours && /24\/7/i.test(tags.opening_hours)) ||
      undefined;

    const services = translateSpeciality(tags["healthcare:speciality"]);
    if (emergency24h && (!services || !services.some((s) => /urgence/i.test(s)))) {
      services?.unshift("Urgences 24h/24");
    }

    const mapsUrl =
      item.lat && item.lon
        ? `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lon}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${rawName} ${address || city} Cameroun`,
          )}`;

    entries.push({
      name: rawName,
      category,
      city,
      quartier,
      address,
      phone,
      whatsapp: tags["contact:whatsapp"],
      website: tags.website,
      openingHours: tags.opening_hours,
      emergency24h,
      services,
      mapsUrl,
      source: "OpenStreetMap",
    });
  }

  nominatimFacilityCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: entries,
  });
  return entries;
}

function mergeAndScoreFacilities(
  entries: HealthFacilityEntry[],
  quartier?: string,
  typeRequested: EtablissementType = "tous",
  specialite?: string,
  urgence?: boolean,
): HealthFacilityEntry[] {
  const byKey = new Map<string, HealthFacilityEntry>();

  for (const entry of entries) {
    const key = normalizeFacilityKey(entry.name);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        ...entry,
        services: entry.services ? [...entry.services] : undefined,
      });
      continue;
    }

    const mergedServices = Array.from(
      new Set([...(existing.services || []), ...(entry.services || [])]),
    );
    byKey.set(key, {
      ...existing,
      quartier: existing.quartier || entry.quartier,
      address:
        (existing.address?.length || 0) >= (entry.address?.length || 0)
          ? existing.address
          : entry.address,
      phone: existing.phone || entry.phone,
      whatsapp: existing.whatsapp || entry.whatsapp,
      website: existing.website || entry.website,
      openingHours: existing.openingHours || entry.openingHours,
      emergency24h: existing.emergency24h || entry.emergency24h,
      services: mergedServices.length > 0 ? mergedServices : undefined,
      sourceUrl: existing.sourceUrl || entry.sourceUrl,
      mapsUrl: existing.mapsUrl.includes("destination=")
        ? existing.mapsUrl
        : entry.mapsUrl,
    });
  }

  const normQ = quartier ? normalizeText(quartier) : "";
  const qTokens = normQ.split(" ").filter((t) => t.length >= 3);
  const normSpec = specialite ? normalizeText(specialite) : "";
  const specTokens = normSpec.split(" ").filter((t) => t.length >= 3);

  return Array.from(byKey.values())
    .map((facility) => {
      let score = 0;
      const haystack = normalizeText(
        `${facility.name} ${facility.category} ${facility.quartier || ""} ${facility.address || ""} ${(facility.services || []).join(" ")}`,
      );

      // Quartier relevance
      if (normQ) {
        if (haystack.includes(normQ)) {
          score += 30;
        } else {
          for (const token of qTokens) {
            if (haystack.includes(token)) score += 12;
          }
        }
      }

      // Type relevance
      const catNorm = normalizeText(facility.category);
      if (typeRequested === "hopital" && catNorm.includes("hopital")) score += 12;
      if (
        typeRequested === "clinique" &&
        (catNorm.includes("clinique") || catNorm.includes("cabinet"))
      ) {
        score +=
          !normSpec &&
          (catNorm.includes("ophtalm") || catNorm.includes("dent"))
            ? 2
            : 12;
      }
      if (
        typeRequested === "centre_de_sante" &&
        (catNorm.includes("centre") ||
          catNorm.includes("district") ||
          catNorm.includes("clinique"))
      ) {
        score += 12;
      }
      if (typeRequested === "laboratoire" && catNorm.includes("laboratoire")) {
        score += 20;
      }

      // Specialty relevance
      if (normSpec) {
        if (haystack.includes(normSpec)) {
          score += 25;
        } else {
          for (const token of specTokens) {
            if (haystack.includes(token)) score += 10;
          }
        }
      }

      // Emergency priority
      if (urgence && facility.emergency24h) {
        score += 20;
      }

      // Richness bonus (phone / services / exact GPS / reference hospital)
      if (facility.source === "Référentiel MINSANTE") score += 6;
      if (facility.phone) score += 4;
      if (facility.services && facility.services.length > 0) score += 4;
      if (facility.mapsUrl.includes("destination=")) score += 2;

      return { facility, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.facility);
}

export async function lookupHealthFacilities(params: {
  ville: string;
  quartier?: string;
  type?: EtablissementType;
  specialite?: string;
  urgence?: boolean;
}): Promise<HealthFacilitySearchResult> {
  const cityInput = params.ville.trim();
  const quartierInput = params.quartier?.trim() || undefined;
  const typeRequested: EtablissementType = params.type || "tous";
  const specialiteInput = params.specialite?.trim() || undefined;
  const urgence = Boolean(params.urgence);

  const normCity = normalizeText(cityInput);
  const citySlug = cityToSlug(cityInput);
  const sourcesChecked: string[] = [];
  const collected: HealthFacilityEntry[] = [];

  // 1. Curated MINSANTE / Reference Cameroon hospitals
  const refMatches = CAMEROON_REFERENCE_FACILITIES.filter((entry) => {
    const cNorm = normalizeText(entry.city);
    return (
      cNorm === normCity || cNorm.includes(normCity) || normCity.includes(cNorm)
    );
  });
  if (refMatches.length > 0) {
    sourcesChecked.push("Référentiel MINSANTE Cameroun");
    collected.push(...refMatches);
  }

  // 2. GuideSante.cm live directory queries
  const gsTasks: Promise<void>[] = [];
  const gsSections: ("hopitaux" | "cliniques" | "laboratoires")[] =
    typeRequested === "laboratoire"
      ? ["laboratoires"]
      : typeRequested === "hopital"
        ? ["hopitaux"]
        : typeRequested === "clinique"
          ? ["cliniques", "hopitaux"]
          : ["hopitaux", "cliniques"];

  for (const section of gsSections) {
    if (quartierInput) {
      gsTasks.push(
        fetchGuideSanteFacilities(section, citySlug, cityInput, quartierInput)
          .then((items) => {
            if (!sourcesChecked.includes("GuideSante.cm")) {
              sourcesChecked.push("GuideSante.cm");
            }
            collected.push(...items);
          })
          .catch(() => undefined),
      );
    }
    gsTasks.push(
      fetchGuideSanteFacilities(section, citySlug, cityInput)
        .then((items) => {
          if (!sourcesChecked.includes("GuideSante.cm")) {
            sourcesChecked.push("GuideSante.cm");
          }
          collected.push(...items);
        })
        .catch(() => undefined),
    );
  }

  // 3. OpenStreetMap Nominatim localized search
  const nomQueries: string[] = [];
  const locationPart = [quartierInput, cityInput].filter(Boolean).join(" ");
  if (specialiteInput) {
    nomQueries.push(`${specialiteInput} ${locationPart}`);
  }
  if (typeRequested === "laboratoire") {
    nomQueries.push(`laboratoire analyse ${locationPart}`);
  } else if (typeRequested === "clinique") {
    nomQueries.push(`clinique ${locationPart}`);
  } else if (typeRequested === "centre_de_sante") {
    nomQueries.push(`centre de sante ${locationPart}`);
  } else {
    nomQueries.push(`hopital ${locationPart}`);
    if (quartierInput) {
      nomQueries.push(`clinique ${locationPart}`);
    }
  }

  const nomTasks = nomQueries.slice(0, 2).map((q) =>
    fetchNominatimFacilities(q, cityInput)
      .then((items) => {
        if (!sourcesChecked.includes("OpenStreetMap")) {
          sourcesChecked.push("OpenStreetMap");
        }
        collected.push(...items);
      })
      .catch(() => undefined),
  );

  await Promise.all([...gsTasks, ...nomTasks]);

  const ranked = mergeAndScoreFacilities(
    collected,
    quartierInput,
    typeRequested,
    specialiteInput,
    urgence,
  );

  const facilities = ranked.slice(0, 6);

  return {
    city: cityInput,
    quartier: quartierInput,
    typeRequested,
    specialiteRequested: specialiteInput,
    urgence,
    sourcesChecked,
    totalFound: ranked.length,
    facilities,
    emergencyNumbers: {
      samuSante: "1510 (Urgences Santé Cameroun / MINSANTE)",
      pompiers: "118",
      police: "117",
      urgenceGenerale: "112",
    },
    note:
      facilities.length === 0
        ? `Aucun établissement trouvé précisément pour "${locationPart}". Consulte https://guidesante.cm/hopitaux?city=${encodeURIComponent(citySlug)} ou appelle le 1510 en cas d'urgence.`
        : undefined,
  };
}
