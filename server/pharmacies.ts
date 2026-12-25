export interface PharmacyDutyEntry {
  name: string;
  city: string;
  quartier?: string;
  address?: string;
  phone?: string;
  schedule?: string;
  mapsUrl?: string;
  source: "AllôPharma" | "Pharma Dream" | "GuideSante.cm";
  sourceUrl: string;
}

export interface PharmacyLookupResult {
  city: string;
  quartier?: string;
  updatedAt?: string;
  sourcesChecked: string[];
  matchedByQuartier: boolean;
  pharmacies: PharmacyDutyEntry[];
  availableQuartiers: string[];
  note?: string;
}

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 7000;

const allopharmaCache = new Map<
  string,
  CacheEntry<{ updatedAt?: string; entries: PharmacyDutyEntry[] }>
>();
let pharmadreamCache: CacheEntry<{
  period?: string;
  entries: PharmacyDutyEntry[];
}> | null = null;
const guidesanteCache = new Map<string, CacheEntry<PharmacyDutyEntry[]>>();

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

async function fetchHtml(url: string): Promise<string> {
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
  return await response.text();
}

async function fetchAllopharmaCity(
  citySlug: "yaounde" | "douala",
): Promise<{ updatedAt?: string; entries: PharmacyDutyEntry[] }> {
  const cached = allopharmaCache.get(citySlug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const cityLabel = citySlug === "yaounde" ? "Yaoundé" : "Douala";
  const url = `https://allopharma.online/pharmacie-de-garde-${citySlug}.html`;
  const html = await fetchHtml(url);

  const updatedMatch = html.match(/Liste relev[^<]*le\s+([^<.<]+)/i);
  const updatedAt = updatedMatch ? stripTags(updatedMatch[1]) : undefined;

  const entries: PharmacyDutyEntry[] = [];
  const cardMatches = html.matchAll(
    /<li\s+class="pharmacy-card"[\s\S]*?<\/li>/gi,
  );

  for (const match of cardMatches) {
    const card = match[0];
    const nameMatch = card.match(
      /<h3\s+class="pharm-card-title">([\s\S]*?)<\/h3>/i,
    );
    if (!nameMatch) continue;

    const name = stripTags(nameMatch[1]);
    const quartierMatch = card.match(
      /<span\s+class="card-location-pill">([\s\S]*?)<\/span>/i,
    );
    const scheduleMatch = card.match(
      /<span\s+class="status-pill[^"]*">([\s\S]*?)<\/span>/i,
    );
    const addrMatch = card.match(
      /<p\s+class="pharm-card-addr">([\s\S]*?)<\/p>/i,
    );
    const phoneMatch = card.match(/href="tel:([^"]+)"/i);
    const mapsMatch = card.match(
      /href="(https:\/\/www\.google\.com\/maps[^"]+)"/i,
    );

    entries.push({
      name,
      city: cityLabel,
      quartier: quartierMatch ? stripTags(quartierMatch[1]) : undefined,
      address: addrMatch ? stripTags(addrMatch[1]) : undefined,
      phone: phoneMatch ? decodeHtmlEntities(phoneMatch[1]).trim() : undefined,
      schedule: scheduleMatch ? stripTags(scheduleMatch[1]) : undefined,
      mapsUrl: mapsMatch ? decodeHtmlEntities(mapsMatch[1]) : undefined,
      source: "AllôPharma",
      sourceUrl: url,
    });
  }

  const data = { updatedAt, entries };
  allopharmaCache.set(citySlug, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  });
  return data;
}

async function fetchPharmadreamAll(): Promise<{
  period?: string;
  entries: PharmacyDutyEntry[];
}> {
  if (pharmadreamCache && pharmadreamCache.expiresAt > Date.now()) {
    return pharmadreamCache.data;
  }

  const url = "https://pharmadream.io/pharmacies-de-garde";
  const html = await fetchHtml(url);

  const periodMatch = html.match(/>\s*(Du\s+[^<]{8,80})\s*</i);
  const period = periodMatch ? stripTags(periodMatch[1]) : undefined;

  const entries: PharmacyDutyEntry[] = [];
  const citySections = html.split(/<h2\s+class="t-2">/i).slice(1);

  for (const section of citySections) {
    const cityEnd = section.indexOf("</h2>");
    if (cityEnd === -1) continue;
    const city = stripTags(section.slice(0, cityEnd));
    if (!city) continue;

    // Stop before footer or unrelated next major section if any
    const cardsBlock = section.slice(cityEnd + 5).split(/<footer/i)[0];
    const cardMatches = cardsBlock.matchAll(
      /<a\s+class="card ph"\s+href="([^"]+)">([\s\S]*?)<\/a>/gi,
    );

    for (const match of cardMatches) {
      const cardUrl = decodeHtmlEntities(match[1]);
      const cardBody = match[2];

      const nameMatch = cardBody.match(
        /<span\s+class="ph-name">([\s\S]*?)<\/span>/i,
      );
      if (!nameMatch) continue;
      const name = stripTags(nameMatch[1]);

      const metaMatch = cardBody.match(/<div\s+class="ph-meta">([\s\S]*?)<\/div>/i);
      let address: string | undefined;
      let phone: string | undefined;

      if (metaMatch) {
        const meta = metaMatch[1];
        const phoneMatch = meta.match(/<span\s+class="num">([\s\S]*?)<\/span>/i);
        phone = phoneMatch ? stripTags(phoneMatch[1]) : undefined;
        const firstSpanMatch = meta.match(/<span>([\s\S]*?)<\/span>/i);
        if (firstSpanMatch) {
          const rawAddr = stripTags(firstSpanMatch[1]);
          // Collapse duplicate repeated address chunks from upstream data
          const dedupedAddr = rawAddr.replace(/^(.{6,}?)(?:\s+\1)+$/i, "$1");
          address = dedupedAddr.trim() || undefined;
        }
      }

      entries.push({
        name,
        city,
        address,
        phone,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name} ${address || city} Cameroun`,
        )}`,
        source: "Pharma Dream",
        sourceUrl: cardUrl || url,
      });
    }
  }

  const data = { period, entries };
  pharmadreamCache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  };
  return data;
}

async function fetchGuideSanteCity(
  citySlug: string,
  cityLabel: string,
): Promise<PharmacyDutyEntry[]> {
  const cached = guidesanteCache.get(citySlug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = `https://guidesante.cm/pharmacies-de-garde/${encodeURIComponent(
    citySlug,
  )}`;
  const html = await fetchHtml(url);

  const entries: PharmacyDutyEntry[] = [];
  const articleMatches = html.matchAll(
    /<article\s+class="card card-pad duty-card">([\s\S]*?)<\/article>/gi,
  );

  for (const match of articleMatches) {
    const card = match[1];
    const nameMatch = card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
    if (!nameMatch) continue;

    const name = stripTags(nameMatch[1]);
    const addrMatch = card.match(/<p\s+class="muted small"[^>]*>([\s\S]*?)<\/p>/i);
    const scheduleMatch = card.match(/<p\s+class="small"[^>]*>([\s\S]*?)<\/p>/i);
    const phoneMatch = card.match(/href="tel:([^"]+)"/i);
    const linkMatch = card.match(/<h3[^>]*>\s*<a\s+href="([^"]+)"/i);

    const address = addrMatch ? stripTags(addrMatch[1]) : cityLabel;
    entries.push({
      name,
      city: cityLabel,
      address,
      phone: phoneMatch ? decodeHtmlEntities(phoneMatch[1]).trim() : undefined,
      schedule: scheduleMatch ? stripTags(scheduleMatch[1]) : undefined,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${name} ${address} Cameroun`,
      )}`,
      source: "GuideSante.cm",
      sourceUrl: linkMatch
        ? `https://guidesante.cm${decodeHtmlEntities(linkMatch[1])}`
        : url,
    });
  }

  guidesanteCache.set(citySlug, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: entries,
  });
  return entries;
}

function deduplicateEntries(entries: PharmacyDutyEntry[]): PharmacyDutyEntry[] {
  const sourceWeight: Record<PharmacyDutyEntry["source"], number> = {
    "AllôPharma": 3,
    "GuideSante.cm": 2,
    "Pharma Dream": 1,
  };
  const sorted = [...entries].sort(
    (a, b) => sourceWeight[b.source] - sourceWeight[a.source],
  );
  const seen = new Map<string, PharmacyDutyEntry>();
  for (const entry of sorted) {
    const key = normalizeText(entry.name);
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, entry);
      continue;
    }
    seen.set(key, {
      ...existing,
      quartier: existing.quartier || entry.quartier,
      address:
        existing.address && existing.address.length >= (entry.address?.length || 0)
          ? existing.address
          : entry.address,
      phone: existing.phone || entry.phone,
      schedule: existing.schedule || entry.schedule,
      mapsUrl: existing.mapsUrl || entry.mapsUrl,
    });
  }
  return Array.from(seen.values());
}

export async function lookupPharmaciesDeGarde(
  rawCity: string,
  rawQuartier?: string,
): Promise<PharmacyLookupResult> {
  const cityInput = rawCity.trim();
  const quartierInput = rawQuartier?.trim() || undefined;
  const normCity = normalizeText(cityInput);
  const slug = cityToSlug(cityInput);

  const sourcesChecked: string[] = [];
  let dailyUpdatedAt: string | undefined;
  let fallbackPeriod: string | undefined;
  const collected: PharmacyDutyEntry[] = [];

  const tasks: Promise<void>[] = [];

  if (normCity.includes("yaounde")) {
    tasks.push(
      fetchAllopharmaCity("yaounde")
        .then((res) => {
          sourcesChecked.push("AllôPharma");
          if (res.updatedAt) dailyUpdatedAt = res.updatedAt;
          collected.push(...res.entries);
        })
        .catch(() => undefined),
    );
  } else if (normCity.includes("douala")) {
    tasks.push(
      fetchAllopharmaCity("douala")
        .then((res) => {
          sourcesChecked.push("AllôPharma");
          if (res.updatedAt) dailyUpdatedAt = res.updatedAt;
          collected.push(...res.entries);
        })
        .catch(() => undefined),
    );
  }

  tasks.push(
    fetchPharmadreamAll()
      .then((res) => {
        sourcesChecked.push("Pharma Dream");
        if (res.period) fallbackPeriod = res.period;
        const cityMatches = res.entries.filter((entry) => {
          const entryCityNorm = normalizeText(entry.city);
          return (
            entryCityNorm === normCity ||
            entryCityNorm.includes(normCity) ||
            normCity.includes(entryCityNorm)
          );
        });
        collected.push(...cityMatches);
      })
      .catch(() => undefined),
  );

  if (slug) {
    tasks.push(
      fetchGuideSanteCity(slug, cityInput)
        .then((entries) => {
          sourcesChecked.push("GuideSante.cm");
          collected.push(...entries);
        })
        .catch(() => undefined),
    );
  }

  await Promise.all(tasks);

  const updatedAt = dailyUpdatedAt || fallbackPeriod;

  const uniqueCityEntries = deduplicateEntries(collected);
  const availableQuartiers = Array.from(
    new Set(
      uniqueCityEntries
        .map((e) => e.quartier)
        .filter((q): q is string => Boolean(q)),
    ),
  );

  if (uniqueCityEntries.length === 0) {
    return {
      city: cityInput,
      quartier: quartierInput,
      updatedAt,
      sourcesChecked,
      matchedByQuartier: false,
      pharmacies: [],
      availableQuartiers: [],
      note:
        sourcesChecked.length === 0
          ? "Les annuaires en ligne ne répondent pas pour le moment."
          : `Aucune pharmacie de garde trouvée directement pour "${cityInput}" dans les listes actuelles.`,
    };
  }

  if (quartierInput) {
    const normQ = normalizeText(quartierInput);
    const tokens = normQ.split(" ").filter((t) => t.length >= 3);
    const quartierMatches = uniqueCityEntries.filter((entry) => {
      const haystack = normalizeText(
        `${entry.quartier || ""} ${entry.address || ""} ${entry.name}`,
      );
      if (haystack.includes(normQ)) return true;
      return tokens.some((token) => haystack.includes(token));
    });

    if (quartierMatches.length > 0) {
      return {
        city: cityInput,
        quartier: quartierInput,
        updatedAt,
        sourcesChecked,
        matchedByQuartier: true,
        pharmacies: quartierMatches.slice(0, 8),
        availableQuartiers,
      };
    }

    return {
      city: cityInput,
      quartier: quartierInput,
      updatedAt,
      sourcesChecked,
      matchedByQuartier: false,
      pharmacies: uniqueCityEntries.slice(0, 8),
      availableQuartiers,
      note: `Aucune correspondance exacte pour le quartier "${quartierInput}", voici les pharmacies de garde actives à ${cityInput}.`,
    };
  }

  return {
    city: cityInput,
    updatedAt,
    sourcesChecked,
    matchedByQuartier: false,
    pharmacies: uniqueCityEntries.slice(0, 10),
    availableQuartiers,
  };
}
