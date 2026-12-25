export interface MedicationPriceEntry {
  name: string;
  priceFcfa?: number;
  priceFormatted: string;
  form?: string;
  packaging?: string;
  prescription?: string;
  therapeuticClass?: string;
  lab?: string;
  url: string;
  source: "MboaPHARMA" | "Pharma Dream";
}

export interface MedicationPriceSearchResult {
  query: string;
  formeRequested?: string;
  sourcesChecked: string[];
  totalFound: number;
  items: MedicationPriceEntry[];
  disclaimer: string;
  note?: string;
}

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const CACHE_TTL_MS = 20 * 60 * 1000;
const FETCH_TIMEOUT_MS = 7000;

const priceSearchCache = new Map<
  string,
  CacheEntry<MedicationPriceSearchResult>
>();
const pharmadreamDetailCache = new Map<
  string,
  CacheEntry<Partial<MedicationPriceEntry>>
>();

const QUERY_ALIASES: Record<string, string> = {
  coartem: "artemether",
  palu: "artemether",
  paludisme: "artemether",
  doliprane: "paracetamol",
  efferalgan: "paracetamol",
  panadol: "paracetamol",
  advil: "ibuprofene",
  nurofen: "ibuprofene",
  clamoxyl: "amoxicilline",
  flagyl: "metronidazole",
  zentel: "albendazole",
  vermox: "mebendazole",
  sro: "rehydratation",
};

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

function formatFcfa(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}

interface MboaPharmaProduct {
  name?: string;
  permalink?: string;
  prices?: {
    price?: string;
    regular_price?: string;
    currency_minor_unit?: number;
  };
  categories?: { name?: string }[];
}

async function fetchMboaPharmaPrices(
  term: string,
): Promise<MedicationPriceEntry[]> {
  const url = `https://mboapharma.cm/wp-json/wc/store/v1/products?search=${encodeURIComponent(
    term,
  )}&per_page=8`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; MboaSante/1.0)",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from MboaPHARMA`);
  }

  const products = (await response.json()) as MboaPharmaProduct[];
  const items: MedicationPriceEntry[] = [];

  for (const product of products) {
    const name = product.name ? decodeHtmlEntities(product.name).trim() : "";
    if (!name) continue;

    const rawPrice = Number(
      product.prices?.price || product.prices?.regular_price || 0,
    );
    const minorUnit = product.prices?.currency_minor_unit ?? 0;
    const priceFcfa =
      rawPrice > 0 ? rawPrice / Math.pow(10, minorUnit) : undefined;

    const categories = (product.categories || [])
      .map((c) => (c.name ? decodeHtmlEntities(c.name) : ""))
      .filter((c) => c && c.toLowerCase() !== "indefini");

    items.push({
      name,
      priceFcfa,
      priceFormatted: priceFcfa
        ? formatFcfa(priceFcfa)
        : "Prix non renseigné",
      therapeuticClass:
        categories.length > 0 ? categories.join(" · ") : undefined,
      url: product.permalink || "https://mboapharma.cm/",
      source: "MboaPHARMA",
    });
  }

  return items;
}

async function fetchPharmadreamDetail(
  detailUrl: string,
): Promise<Partial<MedicationPriceEntry>> {
  const cached = pharmadreamDetailCache.get(detailUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const response = await fetch(detailUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; MboaSante/1.0)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    return {};
  }

  const html = await response.text();
  const extractField = (label: string): string | undefined => {
    const regex = new RegExp(
      `<div\\s+class="k">\\s*${label}\\s*<\\/div>\\s*<div\\s+class="v[^"]*">([\\s\\S]*?)<\\/div>`,
      "i",
    );
    const match = html.match(regex);
    return match ? stripTags(match[1]) : undefined;
  };

  const form = extractField("Forme");
  const packaging = extractField("Conditionnement");
  const lab = extractField("Laboratoire");
  const therapeuticClass = extractField("Classe");
  const prescription = extractField("D[ée]livrance");

  const priceMatch = html.match(
    /<div\s+class="k">\s*Prix public[^<]*<\/div>\s*<div\s+class="v[^"]*">([\s\S]*?)<\/div>/i,
  );
  let priceFcfa: number | undefined;
  if (priceMatch) {
    const rawBlock = stripTags(priceMatch[1]);
    const numMatch = rawBlock.match(/([\d\s.,]+)\s*FCFA/i);
    if (numMatch) {
      const cleaned = Number(numMatch[1].replace(/[\s.,]/g, ""));
      if (!Number.isNaN(cleaned) && cleaned > 0) {
        priceFcfa = cleaned;
      }
    }
  }

  const data: Partial<MedicationPriceEntry> = {
    form,
    packaging,
    lab,
    therapeuticClass,
    prescription,
    priceFcfa,
    priceFormatted: priceFcfa ? formatFcfa(priceFcfa) : undefined,
  };

  pharmadreamDetailCache.set(detailUrl, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  });
  return data;
}

async function fetchPharmadreamPrices(
  term: string,
  forme?: string,
): Promise<MedicationPriceEntry[]> {
  const url = `https://pharmadream.io/medicaments?q=${encodeURIComponent(term)}`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; MboaSante/1.0)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from Pharma Dream`);
  }
  const html = await response.text();

  const candidates: {
    name: string;
    meta?: string;
    prescription?: string;
    url: string;
    score: number;
  }[] = [];

  const normTerm = normalizeText(term);
  const normForme = forme ? normalizeText(forme) : "";

  const cardMatches = html.matchAll(
    /<a\s+class="card drug"\s+href="([^"]+)">([\s\S]*?)<\/a>/gi,
  );

  for (const match of cardMatches) {
    const cardUrl = decodeHtmlEntities(match[1]);
    const body = match[2];

    const nameMatch = body.match(
      /<span\s+class="drug-name">([\s\S]*?)<\/span>/i,
    );
    if (!nameMatch) continue;
    const name = stripTags(nameMatch[1]);

    const metaMatch = body.match(
      /<span\s+class="drug-meta">([\s\S]*?)<\/span>/i,
    );
    const meta = metaMatch ? stripTags(metaMatch[1]) : undefined;

    const badgeMatch = body.match(
      /<span\s+class="badge[^"]*">([\s\S]*?)<\/span>/i,
    );
    const prescription = badgeMatch ? stripTags(badgeMatch[1]) : undefined;

    let score = 0;
    const normName = normalizeText(name);
    const normMeta = normalizeText(meta || "");
    if (normName.startsWith(normTerm)) score += 20;
    else if (normName.includes(normTerm)) score += 10;
    if (normForme && (normName.includes(normForme) || normMeta.includes(normForme))) {
      score += 15;
    }

    candidates.push({
      name,
      meta,
      prescription,
      url: cardUrl,
      score,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const topCandidates = candidates.slice(0, 4);

  const enriched = await Promise.all(
    topCandidates.map(async (c): Promise<MedicationPriceEntry> => {
      const detail: Partial<MedicationPriceEntry> =
        await fetchPharmadreamDetail(c.url).catch(
          (): Partial<MedicationPriceEntry> => ({}),
        );
      const metaParts = c.meta ? c.meta.split("·").map((p) => p.trim()) : [];
      return {
        name: c.name,
        priceFcfa: detail.priceFcfa,
        priceFormatted: detail.priceFormatted || "Prix public non affiché",
        form: detail.form || metaParts[0],
        packaging: detail.packaging || metaParts[1],
        prescription: detail.prescription || c.prescription,
        therapeuticClass: detail.therapeuticClass,
        lab: detail.lab,
        url: c.url,
        source: "Pharma Dream",
      };
    }),
  );

  return enriched;
}

export async function lookupMedicamentPrices(
  rawQuery: string,
  rawForme?: string,
): Promise<MedicationPriceSearchResult> {
  const query = rawQuery.trim();
  const formeRequested = rawForme?.trim() || undefined;
  const cacheKey = `${normalizeText(query)}:${normalizeText(formeRequested || "")}`;

  const cached = priceSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const sourcesChecked: string[] = [];
  const collected: MedicationPriceEntry[] = [];

  const normQ = normalizeText(query);
  const aliasTerm = Object.entries(QUERY_ALIASES).find(([k]) =>
    normQ.includes(k),
  )?.[1];

  const tasks: Promise<void>[] = [
    fetchMboaPharmaPrices(query)
      .then((items) => {
        sourcesChecked.push("MboaPHARMA");
        collected.push(...items);
      })
      .catch(() => undefined),
    fetchPharmadreamPrices(query, formeRequested)
      .then((items) => {
        sourcesChecked.push("Pharma Dream");
        collected.push(...items);
      })
      .catch(() => undefined),
  ];

  await Promise.all(tasks);

  // If primary query returned few priced results and an alias exists, query alias too
  const pricedCount = collected.filter((i) => i.priceFcfa && i.priceFcfa > 0).length;
  if (pricedCount < 2 && aliasTerm && normalizeText(aliasTerm) !== normQ) {
    await Promise.all([
      fetchMboaPharmaPrices(aliasTerm)
        .then((items) => collected.push(...items))
        .catch(() => undefined),
      fetchPharmadreamPrices(aliasTerm, formeRequested)
        .then((items) => collected.push(...items))
        .catch(() => undefined),
    ]);
  }

  // Deduplicate and score (prefer priced items & matching form & exact name)
  const normForme = formeRequested ? normalizeText(formeRequested) : "";
  const seen = new Map<string, MedicationPriceEntry>();
  for (const item of collected) {
    const key = `${item.source}:${normalizeText(item.name)}`;
    if (!seen.has(key)) {
      seen.set(key, item);
    }
  }

  const ranked = Array.from(seen.values())
    .map((item) => {
      let score = 0;
      const normName = normalizeText(item.name);
      const hay = normalizeText(
        `${item.name} ${item.form || ""} ${item.packaging || ""}`,
      );
      if (item.priceFcfa && item.priceFcfa > 0) score += 25;
      if (normName.startsWith(normQ)) score += 25;
      else if (normName.includes(normQ)) score += 18;
      if (normForme) {
        const isLiquidQuery =
          normForme.includes("sirop") || normForme.includes("suspension");
        if (hay.includes(normForme)) {
          score += 15;
        } else if (
          isLiquidQuery &&
          /\b(ml|flacon|buvable|suspension|sirop)\b/.test(hay)
        ) {
          score += 12;
        }
      }
      if (item.source === "Pharma Dream" && item.priceFcfa) score += 3;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  const items = ranked.slice(0, 7);

  const result: MedicationPriceSearchResult = {
    query,
    formeRequested,
    sourcesChecked: Array.from(new Set(sourcesChecked)),
    totalFound: ranked.length,
    items,
    disclaimer:
      "Prix publics indicatifs / homologués au Cameroun (FCFA). Le tarif exact peut varier légèrement selon la pharmacie.",
    note:
      items.length === 0
        ? `Aucun tarif trouvé directement pour "${query}". Vérifie l'orthographe (ex: DCI comme paracétamol, amoxicilline, artéméther) ou demande en pharmacie.`
        : undefined,
  };

  priceSearchCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: result,
  });
  return result;
}
