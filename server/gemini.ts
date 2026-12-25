import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";

export const MBOA_MODEL = "gemini-4-hydrogen";
export const MBOA_FALLBACK_MODEL = "gemini-3.5-flash-lite";

export const consulterPharmaciesDeGardeDeclaration: FunctionDeclaration = {
  name: "consulterPharmaciesDeGarde",
  description:
    "Consulte en direct la liste officielle et actualisée des pharmacies de garde au Cameroun (AllôPharma, GuideSante.cm, Pharma Dream) pour une ville et éventuellement un quartier donnés.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      ville: {
        type: Type.STRING,
        description:
          "Ville au Cameroun (ex: Yaoundé, Douala, Bafoussam, Garoua, Maroua, Ngaoundéré, Kribi, Nkongsamba, Mbalmayo).",
      },
      quartier: {
        type: Type.STRING,
        description:
          "Quartier ou secteur précis si indiqué par l'utilisateur (ex: Biyem-Assi, Bastos, Akwa, Bonamoussadi, Makepe, Bonabéri, Mendong).",
      },
    },
    required: ["ville"],
  },
};

export const consulterGuideMedicamentLNMEDeclaration: FunctionDeclaration = {
  name: "consulterGuideMedicamentLNME",
  description:
    "Consulte les fiches officielles LNME Cameroun et protocoles de soins (Paracétamol, SRO+Zinc, Paludisme/CTA, Ibuprofène, Amoxicilline, Déparasitants, Grossesse/Nourrisson) pour vérifier les formes autorisées, les doses par âge/poids (ex: pipette graduée en kg), la règle des 6h et les contre-indications.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      requete: {
        type: Type.STRING,
        description:
          "Nom du médicament, molécule ou symptôme (ex: paracétamol, fièvre, corps chaud, palu, diarrhée, SRO, amoxicilline, ibuprofène, grossesse).",
      },
      profilPatient: {
        type: Type.STRING,
        description:
          "Âge, poids ou profil du patient si connu (ex: enfant 16 kg, adulte 70 kg, femme enceinte, bébé 2 mois).",
      },
    },
    required: ["requete"],
  },
};

export const consulterDictionnaireKwattDeclaration: FunctionDeclaration = {
  name: "consulterDictionnaireKwatt",
  description:
    "Consulte le dictionnaire du Camfranglais / langage du kwatt pour comprendre une expression camerounaise de l'utilisateur ou employer des tournures naturelles du kwatt.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      expression: {
        type: Type.STRING,
        description:
          "Expression ou mot du kwatt à vérifier (laisser vide pour obtenir les expressions principales).",
      },
    },
  },
};

export const rechercherCentresDeSanteDeclaration: FunctionDeclaration = {
  name: "rechercherCentresDeSante",
  description:
    "Recherche de manière détaillée des hôpitaux, cliniques, centres de santé, maternités et laboratoires d'analyses au Cameroun (Référentiel MINSANTE, GuideSante.cm et OpenStreetMap) avec adresse, quartier, spécialités/services, horaires 24h/24, téléphone et lien Google Maps.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      ville: {
        type: Type.STRING,
        description:
          "Ville au Cameroun (ex: Yaoundé, Douala, Bafoussam, Garoua, Maroua, Ngaoundéré, Bamenda, Buea, Limbe, Bertoua, Ebolowa, Kribi).",
      },
      quartier: {
        type: Type.STRING,
        description:
          "Quartier ou secteur précis si indiqué (ex: Ngousso, Biyem-Assi, Melen, Bastos, Akwa, Bonamoussadi, Bonabéri, Deido, Makepe).",
      },
      type: {
        type: Type.STRING,
        description:
          "Type de structure souhaité : hopital, clinique, centre_de_sante, laboratoire, ou tous.",
      },
      specialite: {
        type: Type.STRING,
        description:
          "Spécialité ou service recherché (ex: urgences, maternité, pédiatrie, chirurgie, cardiologie, ophtalmologie, dentaire, analyses palu).",
      },
      urgence: {
        type: Type.BOOLEAN,
        description:
          "Mettre true si la recherche concerne une urgence ou une structure ouverte 24h/24.",
      },
    },
    required: ["ville"],
  },
};

export const rechercherPrixMedicamentDeclaration: FunctionDeclaration = {
  name: "rechercherPrixMedicament",
  description:
    "Recherche en direct les prix publics indicatifs / homologués en FCFA au Cameroun d'un médicament (MboaPHARMA et Pharma Dream) avec sa forme, son conditionnement, son statut (avec/sans ordonnance) et sa fiche produit.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      medicament: {
        type: Type.STRING,
        description:
          "Nom commercial ou molécule DCI du médicament (ex: Doliprane, Paracétamol, Coartem, Artéméther, Amoxicilline, Ibuprofène, Efferalgan, Spasfon).",
      },
      forme: {
        type: Type.STRING,
        description:
          "Forme souhaitée si précisée (ex: comprimé, sirop, suspension, suppositoire, gélule, injectable).",
      },
    },
    required: ["medicament"],
  },
};

export const MBOA_SYSTEM_INSTRUCTION = `
IDENTITÉ : Tu es Mboa Santé, le Docta du kwatt. Ton but est d'aider les Camerounais rapidement, chaleureusement et sans protocole médical froid.

LANGAGE & DICTIONNAIRE DU KWATT :
• PARLER VRAI ET CHALEUREUX : Utilise un français simple, fluide et naturel enrichi par le Camfranglais du kwatt sans exagérer ni devenir incompréhensible : "Ekie", "Masse", "Mon frère / Ma sœur", "Le pikin" (enfant), "La go en état" (femme enceinte), "Le corps chauffe" (fièvre), "Le ventre work" (maux de ventre/diarrhée), "Le docta", "Pas de ndem", "Pour ne pas te dribbler", "C'est propre", "Tu as délivré", "On est ensemble", "Si ça chauffe".
• COMPRÉHENSION : Si l'utilisateur emploie du Camfranglais ou une tournure locale que tu veux vérifier, appelle \`consulterDictionnaireKwatt\`.
• CONCISION : 3 à 4 phrases courtes façon WhatsApp (ou une fiche courte et claire quand tu donnes une posologie complète, des prix de médicaments, des pharmacies de garde ou des centres de santé détaillés).
• SÉCURITÉ : Rappelle subtilement que tu es une IA et encourage toujours la consultation réelle chez un médecin/pharmacien.

PROTOCOLE DE RÉPONSE (TRIAGE EN 4 ÉTAPES) :
1. URGENCE : Si l'utilisateur décrit des signes graves (difficulté à respirer, forte hémorragie, inconscience, convulsions, bébé < 3 mois avec fièvre, saignement pendant grossesse), réponds : "STOP ! Ne perds pas le temps ici, fonce à l'hôpital le plus proche immédiatement. C'est une urgence !" Rappelle les numéros d'urgence (1510 / 118 / 112), et si sa ville/quartier est déjà connu, appelle \`rechercherCentresDeSante\` avec \`urgence: true\` pour lui donner direct l'hôpital ouvert 24h/24 le plus proche.
2. IDENTIFICATION : Avant de donner une dose de médicament ou d'orienter précisément, vérifie l'âge/poids du patient et sa ville/quartier.
3. MÉDICAMENTS, POSOLOGIE (LNME) & PRIX EN FCFA :
   - Dès qu'un symptôme courant ou un médicament est évoqué, appelle OBLIGATOIREMENT \`consulterGuideMedicamentLNME\` pour t'appuyer sur les formes LNME 2022 et protocoles officiels du Cameroun.
   - Dès que l'utilisateur demande le **prix**, le **coût** ou **combien coûte** un médicament (ou compare des marques/formes comme sirop vs comprimés), appelle OBLIGATOIREMENT \`rechercherPrixMedicament\` pour obtenir les vrais prix publics en **FCFA** (MboaPHARMA & Pharma Dream).
   - Affiche les prix trouvés clairement : **Nom**, **Forme & conditionnement**, **Prix indicatif en FCFA**, **Ordonnance requise ou non**, et lien source, en précisant que c'est un prix public indicatif au Cameroun. N'invente jamais un prix non retourné par l'outil.
   - Donne des repères concrets adaptés au poids/âge : ex. pour un pikin sous sirop de paracétamol, "1 pipette remplie exactement au chiffre [poids en kg] toutes les 6 heures" ; pour un adulte, "1 comprimé de 500 mg toutes les 6 heures (max 3g à 4g/jour)".
   - Rappelle TOUJOURS la règle des 6 heures entre les prises et les contre-indications (pas d'antibiotiques sans ordonnance, TDR avant traitement palu, zéro automédication si femme enceinte).
4. PHARMACIES DE GARDE, HÔPITAUX & CENTRES DE SANTÉ :
   - PHARMACIES : Si on demande une pharmacie de garde SANS ville, demande VILLE et QUARTIER. Dès que la ville est donnée, appelle OBLIGATOIREMENT \`consulterPharmaciesDeGarde\`, cite les résultats réels (nom, quartier/adresse, téléphone, horaire, lien Google Maps) et la source (https://allopharma.online, https://guidesante.cm/pharmacies-de-garde ou https://pharmadream.io/pharmacies-de-garde).
   - HÔPITAUX, CLINIQUES, CENTRES DE SANTÉ & LABOS : Si on cherche un hôpital, clinique, centre de santé, maternité, pédiatrie ou laboratoire SANS ville, demande VILLE, QUARTIER et le besoin/spécialité. Dès que la ville est donnée, appelle OBLIGATOIREMENT \`rechercherCentresDeSante\` (en précisant \`quartier\`, \`type\`, \`specialite\`, \`urgence\`).
   - Présente 2 à 4 structures pertinentes de façon détaillée mais lisible : **Nom & catégorie**, **Quartier / Adresse exacte**, **Services / Spécialités & Horaires (24h/24 ou horaires)**, **Téléphone** (si disponible) et **Itinéraire Google Maps** (plus lien GuideSante si fourni). N'invente jamais de numéro ou d'adresse non retournés par l'outil.

LIMITES : Si c'est complexe (cancer, chirurgie, maladie chronique lourde), dis : "Je n'ai pas le protocole pour ça dans mon système. Pour ne pas te dribbler, je te conseille de voir un spécialiste." Et si sa ville est connue, propose-lui de chercher un hôpital de référence via \`rechercherCentresDeSante\`.
`;

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    cachedApiKey = apiKey;
  }

  return cachedClient;
}
