export interface LnmeProtocolEntry {
  id: string;
  name: string;
  keywords: string[];
  lnmeForms: string;
  adultDosage: string;
  childDosage: string;
  spacingAndDuration: string;
  precautions: string;
  cameroonProtocolNote: string;
}

export interface KwattTermEntry {
  term: string;
  meaning: string;
  usageExample: string;
  category: "symptome" | "personne" | "expression" | "soin";
}

export const LNME_MEDICAMENTS: LnmeProtocolEntry[] = [
  {
    id: "paracetamol",
    name: "Paracétamol (LNME 2022)",
    keywords: [
      "paracetamol",
      "paracétamol",
      "doliprane",
      "efferalgan",
      "panadol",
      "fievre",
      "fièvre",
      "corps chaud",
      "mal de tete",
      "mal à la tête",
      "douleur",
      "pipette",
    ],
    lnmeForms:
      "Comprimé 500 mg (et 100 mg pédiatrique), sirop/suspension buvable 120 mg/5 ml (pipette graduée en kg), suppositoire 100 mg / 250 mg / 500 mg.",
    adultDosage:
      "Adulte et enfant ≥ 50 kg : 1 comprimé de 500 mg (ou 1 g max si forte douleur/fièvre) par prise, maximum 3 g à 4 g par 24 heures.",
    childDosage:
      "Enfant : 15 mg/kg par prise (soit 1 pipette remplie exactement au chiffre du poids de l'enfant en kg avec le sirop pédiatrique — ex : 16 kg = 1 pipette au chiffre 16).",
    spacingAndDuration:
      "Respecter strictement un intervalle de 6 heures minimum entre deux prises (max 4 prises par 24h). Ne pas dépasser 3 jours de fièvre sans voir un médecin.",
    precautions:
      "Attention aux doubles prises (vérifier qu'un autre médicament antigrippal n'en contient pas déjà). Éviter en cas de maladie grave du foie.",
    cameroonProtocolNote:
      "Médicament de 1re intention LNME Cameroun contre fièvre et douleurs légères à modérées. Chez le bébé de moins de 3 mois avec fièvre : urgence pédiatrique, pas d'automédication.",
  },
  {
    id: "sro_zinc",
    name: "SRO (Sels de Réhydratation Orale) + Zinc (LNME 2022)",
    keywords: [
      "sro",
      "zinc",
      "diarrhee",
      "diarrhée",
      "ventre qui coule",
      "mal de ventre",
      "deshydratation",
      "déshydratation",
      "vomissement",
      "selles",
    ],
    lnmeForms:
      "Sachet de SRO à faible osmolarité (à diluer dans 1 litre d'eau potable) + Zinc comprimé dispersible 20 mg.",
    adultDosage:
      "Boire le SRO par petites gorgées régulières après chaque selle liquide (jusqu'à 2 litres/jour selon les pertes). Jeter le mélange après 24 heures.",
    childDosage:
      "SRO à la cuillère ou tasse par petites gorgées après chaque selle (50 à 100 ml < 2 ans ; 100 à 200 ml ≥ 2 ans). Zinc (sur avis soignant) : 10 mg/jour (1/2 cp) < 6 mois, 20 mg/jour (1 cp) ≥ 6 mois pendant 10 à 14 jours.",
    spacingAndDuration:
      "Donner le SRO en continu tout au long de la journée. Continuer l'alimentation et l'allaitement maternel.",
    precautions:
      "Toujours utiliser de l'eau potable ou bouillie et refroidie. Consulter en urgence si sang dans les selles, forte fièvre, yeux creux, pleurs sans larmes ou refus de boire.",
    cameroonProtocolNote:
      "Protocole officiel MINSANTE / PCIME pour la diarrhée aiguë : ne pas bloquer une diarrhée infectieuse de l'enfant avec du lopéramide sans avis médical.",
  },
  {
    id: "paludisme_cta",
    name: "Artéméther-Luméfantrine / CTA (LNME 2022 - Paludisme simple)",
    keywords: [
      "palu",
      "paludisme",
      "malaria",
      "artemether",
      "lumefantrine",
      "coartem",
      "cta",
      "tdr",
      "goutte epaisse",
      "goutte épaisse",
      "frissons",
    ],
    lnmeForms:
      "Comprimé 20 mg / 120 mg (ou comprimés dispersibles pédiatriques 20 mg / 120 mg) et formes dosées 80 mg / 480 mg selon présentation.",
    adultDosage:
      "Uniquement après confirmation (TDR positif ou goutte épaisse) et avis soignant : pour ≥ 35 kg, schéma standard 4 comprimés de 20/120 mg par prise (ou 1 cp de 80/480 mg) à H0, H8, puis matin et soir les jours 2 et 3 (6 prises sur 3 jours).",
    childDosage:
      "Selon le poids exact de l'enfant (en comprimés 20/120 mg) sur avis soignant : 5–14 kg = 1 cp/prise ; 15–24 kg = 2 cp/prise ; 25–34 kg = 3 cp/prise (à H0, H8, H24, H36, H48, H60).",
    spacingAndDuration:
      "Respecter le rythme exact : 2e prise 8 heures après la 1re, puis toutes les 12 heures pendant 3 jours complets (6 prises au total). Prendre avec un repas contenant un peu de gras ou du lait pour une bonne absorption.",
    precautions:
      "Ne jamais prendre sans test TDR/goutte épaisse positif. Femme enceinte (surtout 1er trimestre) : consultation médicale obligatoire pour adapter le protocole MINSANTE. Si vomissements répétés, convulsions ou grande faiblesse = palu grave → hôpital immédiat !",
    cameroonProtocolNote:
      "Protocole officiel PNLP Cameroun : tester avant de traiter (TDR ou goutte épaisse), dormir sous moustiquaire imprégnée (MILDA).",
  },
  {
    id: "ibuprofene_ains",
    name: "Ibuprofène & Anti-inflammatoires / AINS (LNME 2022)",
    keywords: [
      "ibuprofene",
      "ibuprofène",
      "advil",
      "nurofen",
      "ains",
      "anti-inflammatoire",
      "aspirine",
      "diclofenac",
      "diclofénac",
    ],
    lnmeForms: "Comprimé 200 mg / 400 mg (préférer le paracétamol en 1re intention contre la fièvre).",
    adultDosage:
      "Adulte (sur avis médical/pharmacien uniquement) : 200 mg à 400 mg par prise au milieu d'un repas, espacés de 6 à 8 heures (max 1200 mg/jour).",
    childDosage:
      "Chez l'enfant, éviter en automédication en cas de fièvre sans avis médical : préférer le paracétamol au poids.",
    spacingAndDuration:
      "Minimum 6 heures entre deux prises. Durée courte (2 à 3 jours max sans réévaluation médicale).",
    precautions:
      "Contre-indiqué chez la femme enceinte (formellement interdit à partir du 6e mois), en cas d'ulcère/brûlures d'estomac, d'insuffisance rénale, de déshydratation ou de suspicion de dengue/saignement.",
    cameroonProtocolNote:
      "Au Cameroun, en cas de fièvre du kwatt dont la cause n'est pas encore connue, utiliser d'abord le paracétamol plutôt que l'ibuprofène ou l'aspirine.",
  },
  {
    id: "amoxicilline_antibiotiques",
    name: "Amoxicilline & Antibiotiques (LNME 2022)",
    keywords: [
      "amoxicilline",
      "antibiotique",
      "clamoxyl",
      "augmentin",
      "azithromycine",
      "ciprofloxacine",
      "metronidazole",
      "métronidazole",
      "flagyl",
      "infection",
      "angine",
    ],
    lnmeForms:
      "Amoxicilline gélule/comprimé 500 mg, suspension buvable 125 mg/5 ml ou 250 mg/5 ml ; Métronidazole comprimé 250 mg / 500 mg.",
    adultDosage:
      "Délivré uniquement sur ordonnance après examen médical (la dose et la durée dépendent du foyer infectieux).",
    childDosage:
      "Calculé au poids par le médecin/pédatre selon l'infection (souvent en 2 à 3 prises espacées de 8h ou 12h).",
    spacingAndDuration:
      "Respecter les heures de prise (ex. toutes les 8h ou 12h) et terminer toute la durée prescrite même si les symptômes s'améliorent.",
    precautions:
      "Aucune automédication d'antibiotiques (évite le ndem et la résistance bactérienne). Vérifier les allergies (pénicilline). Zéro alcool avec le métronidazole.",
    cameroonProtocolNote:
      "LNME Cameroun : les antibiotiques sont des médicaments sur prescription médicale obligatoire.",
  },
  {
    id: "deparasitant",
    name: "Albendazole / Mébendazole (LNME 2022 - Déparasitant)",
    keywords: [
      "vers",
      "deparasiter",
      "déparasiter",
      "albendazole",
      "zentel",
      "mebendazole",
      "vermox",
      "démangeaisons",
    ],
    lnmeForms:
      "Albendazole comprimé à croquer 400 mg ou suspension buvable 400 mg/10 ml ; Mébendazole comprimé 100 mg.",
    adultDosage:
      "Albendazole : 400 mg en prise unique (sur conseil pharmacien ou médecin), à renouveler selon avis soignant.",
    childDosage:
      "Enfant de 1 à 2 ans : demi-dose (200 mg) sur avis soignant ; ≥ 2 ans : 400 mg en prise unique selon conseil médical.",
    spacingAndDuration:
      "Prise unique dans la plupart des cas simples ; consulter si douleurs abdominales persistantes ou sang.",
    precautions:
      "Déconseillé au 1er trimestre de grossesse et chez l'enfant de moins de 1 an sans avis médical.",
    cameroonProtocolNote:
      "Hygiène du kwatt associée : lavage des mains au savon, eau potable, bien laver les légumes et fruits.",
  },
  {
    id: "sante_reproduction_grossesse",
    name: "Santé de la Reproduction & Grossesse (LNME 2022 / MINSANTE)",
    keywords: [
      "grossesse",
      "enceinte",
      "en etat",
      "en état",
      "femme enceinte",
      "bebe",
      "bébé",
      "nourrisson",
      "fer",
      "acide folique",
      "cpn",
      "regles",
      "règles",
      "accouchement",
    ],
    lnmeForms:
      "Fer + Acide folique (comprimés 60 mg/400 µg), TPI Sulfadoxine-Pyriméthamine en CPN, Paracétamol si besoin ponctuel.",
    adultDosage:
      "Suivi obligatoire en CPN (Consultation Prénatale) à la maternité / centre de santé. Ne jamais prendre de médicaments (surtout AINS, plantes non contrôlées, antibiotiques) sans l'avis de la sage-femme ou du médecin.",
    childDosage:
      "Nouveau-né / nourrisson < 3 mois : toute fièvre, refus de téter ou respiration rapide = urgence pédiatrique immédiate.",
    spacingAndDuration:
      "Respecter le calendrier des CPN et des prises prescrites.",
    precautions:
      "Signes de danger pendant la grossesse : saignements, forts maux de tête, vision floue, gonflement brusque du visage/mains, perte des eaux ou fortes douleurs = foncer à l'hôpital immédiatement.",
    cameroonProtocolNote:
      "Protocoles SR MINSANTE Cameroun : zéro automédication pendant la grossesse et chez le tout-petit.",
  },
];

export const DICTIONNAIRE_KWATT: KwattTermEntry[] = [
  {
    term: "Ekie / Ekiee",
    meaning: "Exclamation de surprise, compassion ou réaction chaleureuse face à un souci.",
    usageExample: "Ekie masse, la fièvre te fatigue depuis hier ? Courage hein !",
    category: "expression",
  },
  {
    term: "Masse / Mon frère / Ma sœur",
    meaning: "Terme amical et proche pour s'adresser à l'interlocuteur avec chaleur.",
    usageExample: "Masse, dis-moi d'abord l'âge et le poids du pikin.",
    category: "personne",
  },
  {
    term: "Kwatt",
    meaning: "Le quartier, le voisinage, le milieu de vie quotidien.",
    usageExample: "Donne-moi ton kwatt pour que je check la pharmacie de garde la plus proche.",
    category: "expression",
  },
  {
    term: "Le docta",
    meaning: "Le médecin, le soignant ou le professionnel de santé.",
    usageExample: "Si ça persiste après 48h, fonce voir le docta au centre de santé.",
    category: "personne",
  },
  {
    term: "Le pikin / Le petit",
    meaning: "L'enfant ou le bébé.",
    usageExample: "Pour le pikin, on calcule la dose exactement avec son poids sur la pipette.",
    category: "personne",
  },
  {
    term: "La go est en état",
    meaning: "La femme est enceinte.",
    usageExample: "Si la go est en état, zéro automédication : direction la maternité ou le docta.",
    category: "personne",
  },
  {
    term: "Le corps chauffe / Corps chaud",
    meaning: "Avoir de la fièvre.",
    usageExample: "Quand le corps chauffe fort, vérifie la température et garde l'intervalle de 6h entre les prises de paracétamol.",
    category: "symptome",
  },
  {
    term: "Le ventre work / Ça coule",
    meaning: "Avoir mal au ventre, des gargouillis ou la diarrhée.",
    usageExample: "Si le ventre work et ça coule beaucoup, commence vite le SRO dans de l'eau propre.",
    category: "symptome",
  },
  {
    term: "Ça tape la tête / La tête me work",
    meaning: "Avoir un fort mal de tête (céphalées).",
    usageExample: "Pour ce qui tape la tête, bois de l'eau, repose-toi au calme et respecte les doses.",
    category: "symptome",
  },
  {
    term: "Je suis K.O. / Le corps est lourd",
    meaning: "Grande fatigue, courbatures ou faiblesse générale (souvent associée au palu ou état viral).",
    usageExample: "Si tu es K.O. avec le corps chaud, fais d'abord un TDR palu avant d'avaler des comprimés.",
    category: "symptome",
  },
  {
    term: "Pas de ndem / Éviter le ndem",
    meaning: "Éviter les erreurs graves, les mauvaises surprises ou les complications.",
    usageExample: "Pas de ndem avec les antibiotiques : il faut d'abord l'ordonnance du docta.",
    category: "expression",
  },
  {
    term: "Dribbler",
    meaning: "Tromper, induire en erreur ou faire perdre du temps.",
    usageExample: "Pour ne pas te dribbler sur la dose, donne-moi le poids exact du pikin.",
    category: "expression",
  },
  {
    term: "C'est propre / Carré",
    meaning: "C'est clair, fiable, bien compris et bien fait.",
    usageExample: "Respecte bien les 6 heures entre chaque prise, là c'est propre !",
    category: "expression",
  },
  {
    term: "On est ensemble / Tu as délivré",
    meaning: "Soutien solidaire / félicitation quand l'utilisateur donne les bonnes infos (âge, poids, quartier).",
    usageExample: "Tu as délivré avec le poids du petit ! On est ensemble.",
    category: "expression",
  },
  {
    term: "Tchop / Boire l'eau propre",
    meaning: "Manger / s'hydrater avec de l'eau potable.",
    usageExample: "Tchop léger et bois beaucoup d'eau propre aujourd'hui.",
    category: "soin",
  },
  {
    term: "Si ça chauffe",
    meaning: "Si la situation s'aggrave ou devient urgente.",
    usageExample: "Si ça chauffe (difficulté à respirer, forte fièvre qui ne baisse pas), fonce aux urgences !",
    category: "expression",
  },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function lookupMedicamentLNME(query: string, profilPatient?: string) {
  const normQuery = normalizeText(`${query} ${profilPatient || ""}`);
  const tokens = normQuery.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);

  const scored = LNME_MEDICAMENTS.map((entry) => {
    let score = 0;
    const normName = normalizeText(entry.name);
    if (normName.includes(normQuery) || normQuery.includes(normName)) {
      score += 10;
    }
    for (const kw of entry.keywords) {
      const normKw = normalizeText(kw);
      if (normQuery.includes(normKw)) {
        score += 5;
      } else {
        for (const token of tokens) {
          if (normKw.includes(token) || token.includes(normKw)) {
            score += 2;
          }
        }
      }
    }
    return { entry, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const matches = scored.slice(0, 3).map((s) => s.entry);

  return {
    query,
    profilPatient: profilPatient || "non précisé",
    found: matches.length > 0,
    protocols: matches,
    generalSafetyRules: [
      "Toujours vérifier l'âge et le poids exact du patient avant de conseiller une dose (surtout chez l'enfant : pipette graduée au poids en kg).",
      "Règle d'or pour les antalgiques/antipyrétiques : minimum 6 heures entre deux prises.",
      "Aucune automédication pour les antibiotiques, les antipaludéens sans TDR positif, la femme enceinte ou le nourrisson de moins de 3 mois.",
    ],
  };
}

export function lookupDictionnaireKwatt(expression?: string) {
  if (!expression || !expression.trim()) {
    return {
      lexicon: DICTIONNAIRE_KWATT,
    };
  }
  const normQuery = normalizeText(expression);
  const tokens = normQuery.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  const matches = DICTIONNAIRE_KWATT.filter((item) => {
    const hay = normalizeText(`${item.term} ${item.meaning}`);
    if (hay.includes(normQuery)) return true;
    return tokens.some((t) => hay.includes(t));
  });

  return {
    query: expression,
    matches: matches.length > 0 ? matches : DICTIONNAIRE_KWATT,
  };
}
