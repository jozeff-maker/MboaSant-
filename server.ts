import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import type { Content, Part } from "@google/genai";
import {
  consulterDictionnaireKwattDeclaration,
  consulterGuideMedicamentLNMEDeclaration,
  consulterPharmaciesDeGardeDeclaration,
  getGeminiClient,
  MBOA_FALLBACK_MODEL,
  MBOA_MODEL,
  MBOA_SYSTEM_INSTRUCTION,
  rechercherCentresDeSanteDeclaration,
  rechercherPrixMedicamentDeclaration,
} from "./server/gemini.ts";
import {
  lookupHealthFacilities,
  type EtablissementType,
} from "./server/etablissements.ts";
import { lookupMedicamentPrices } from "./server/medicamentPrix.ts";
import {
  lookupDictionnaireKwatt,
  lookupMedicamentLNME,
} from "./server/mboaKnowledge.ts";
import { lookupPharmaciesDeGarde } from "./server/pharmacies.ts";

interface HistoryPart {
  text: string;
}

interface HistoryMessage {
  role: "user" | "model";
  parts: HistoryPart[];
}

const MAX_MESSAGE_LENGTH = 10000;
const MAX_HISTORY_ITEMS = 100;
const MAX_ACTIVE_HISTORY_TURNS = 20;
const MAX_TOOL_ROUNDS = 4;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatus(error: unknown): number {
  if (!error || typeof error !== "object") {
    return 500;
  }
  const errObj = error as { status?: unknown; code?: unknown };
  const candidate =
    typeof errObj.status === "number"
      ? errObj.status
      : typeof errObj.code === "number"
        ? errObj.code
        : undefined;
  if (candidate && candidate >= 400 && candidate < 600) {
    return candidate;
  }
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) return 429;
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED")) return 403;
  if (msg.includes("400") || msg.includes("API_KEY_INVALID")) return 400;
  if (msg.includes("503") || msg.includes("UNAVAILABLE")) return 503;
  return 500;
}

function normalizeHistory(history: HistoryMessage[]): HistoryMessage[] {
  const recent = history.slice(-MAX_ACTIVE_HISTORY_TURNS);
  const firstUserIndex = recent.findIndex((item) => item.role === "user");
  if (firstUserIndex === -1) {
    return [];
  }
  return recent.slice(firstUserIndex);
}

async function generateStepWithRetry(contents: Content[], model: string) {
  const ai = getGeminiClient();
  const maxAttempts = 3;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: MBOA_SYSTEM_INSTRUCTION,
          tools: [
            {
              functionDeclarations: [
                consulterPharmaciesDeGardeDeclaration,
                rechercherCentresDeSanteDeclaration,
                consulterGuideMedicamentLNMEDeclaration,
                rechercherPrixMedicamentDeclaration,
                consulterDictionnaireKwattDeclaration,
              ],
            },
          ],
        },
      });
    } catch (error) {
      const status = getErrorStatus(error);
      const isTransient = status === 429 || status === 503;
      if (!isTransient || attempt === maxAttempts - 1) {
        throw error;
      }
      await sleep(500 * Math.pow(2, attempt));
    }
  }

  throw new Error("Failed to generate response.");
}

async function generateChatWithTools(
  initialContents: Content[],
  model: string,
): Promise<string> {
  const conversation: Content[] = [...initialContents];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await generateStepWithRetry(conversation, model);
    const functionCalls = response.functionCalls;

    if (!functionCalls || functionCalls.length === 0) {
      return (
        response.text ||
        "Désolé, j'ai un petit souci technique. Réessaie un peu."
      );
    }

    const previousContent = response.candidates?.[0]?.content;
    if (!previousContent) {
      return (
        response.text ||
        "Désolé, j'ai un petit souci technique. Réessaie un peu."
      );
    }

    conversation.push(previousContent);

    const responseParts: Part[] = [];
    for (const call of functionCalls) {
      if (call.name === "consulterPharmaciesDeGarde") {
        const args = (call.args || {}) as {
          ville?: unknown;
          quartier?: unknown;
        };
        const ville = typeof args.ville === "string" ? args.ville : "Yaoundé";
        const quartier =
          typeof args.quartier === "string" ? args.quartier : undefined;

        const lookupResult = await lookupPharmaciesDeGarde(ville, quartier);
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { result: lookupResult },
          },
        });
      } else if (call.name === "consulterGuideMedicamentLNME") {
        const args = (call.args || {}) as {
          requete?: unknown;
          profilPatient?: unknown;
        };
        const requete =
          typeof args.requete === "string" ? args.requete : "paracetamol";
        const profilPatient =
          typeof args.profilPatient === "string"
            ? args.profilPatient
            : undefined;

        const lnmeResult = lookupMedicamentLNME(requete, profilPatient);
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { result: lnmeResult },
          },
        });
      } else if (call.name === "consulterDictionnaireKwatt") {
        const args = (call.args || {}) as { expression?: unknown };
        const expression =
          typeof args.expression === "string" ? args.expression : undefined;

        const dicoResult = lookupDictionnaireKwatt(expression);
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { result: dicoResult },
          },
        });
      } else if (call.name === "rechercherCentresDeSante") {
        const args = (call.args || {}) as {
          ville?: unknown;
          quartier?: unknown;
          type?: unknown;
          specialite?: unknown;
          urgence?: unknown;
        };
        const ville = typeof args.ville === "string" ? args.ville : "Yaoundé";
        const quartier =
          typeof args.quartier === "string" ? args.quartier : undefined;
        const validTypes: EtablissementType[] = [
          "hopital",
          "clinique",
          "centre_de_sante",
          "laboratoire",
          "tous",
        ];
        const rawType = typeof args.type === "string" ? args.type : "tous";
        const type: EtablissementType = validTypes.includes(
          rawType as EtablissementType,
        )
          ? (rawType as EtablissementType)
          : "tous";
        const specialite =
          typeof args.specialite === "string" ? args.specialite : undefined;
        const urgence = Boolean(args.urgence);

        const facilityResult = await lookupHealthFacilities({
          ville,
          quartier,
          type,
          specialite,
          urgence,
        });
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { result: facilityResult },
          },
        });
      } else if (call.name === "rechercherPrixMedicament") {
        const args = (call.args || {}) as {
          medicament?: unknown;
          forme?: unknown;
        };
        const medicament =
          typeof args.medicament === "string" ? args.medicament : "paracetamol";
        const forme = typeof args.forme === "string" ? args.forme : undefined;

        const priceResult = await lookupMedicamentPrices(medicament, forme);
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { result: priceResult },
          },
        });
      } else {
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name || "unknown",
            response: { error: "Outil non supporté." },
          },
        });
      }
    }

    conversation.push({
      role: "user",
      parts: responseParts,
    });
  }

  const finalResponse = await generateStepWithRetry(conversation, model);
  return (
    finalResponse.text ||
    "Désolé, j'ai un petit souci technique. Réessaie un peu."
  );
}

function parseHistory(rawHistory: unknown): HistoryMessage[] | null {
  if (rawHistory === undefined) {
    return [];
  }
  if (!Array.isArray(rawHistory) || rawHistory.length > MAX_HISTORY_ITEMS) {
    return null;
  }

  const parsed: HistoryMessage[] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== "object") {
      return null;
    }
    const candidate = item as { role?: unknown; parts?: unknown };
    if (candidate.role !== "user" && candidate.role !== "model") {
      return null;
    }
    if (!Array.isArray(candidate.parts) || candidate.parts.length === 0) {
      return null;
    }
    const validParts: HistoryPart[] = [];
    for (const part of candidate.parts) {
      if (!part || typeof part !== "object") {
        return null;
      }
      const text = (part as { text?: unknown }).text;
      if (typeof text !== "string" || text.length > MAX_MESSAGE_LENGTH) {
        return null;
      }
      validParts.push({ text });
    }
    parsed.push({
      role: candidate.role,
      parts: validParts,
    });
  }

  return parsed;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const __dirname = path.dirname(fileURLToPath(import.meta.url));

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/pharmacies", async (req: Request, res: Response) => {
    try {
      const ville =
        typeof req.query.ville === "string" && req.query.ville.trim()
          ? req.query.ville.trim()
          : "Yaoundé";
      const quartier =
        typeof req.query.quartier === "string" && req.query.quartier.trim()
          ? req.query.quartier.trim()
          : undefined;
      const result = await lookupPharmaciesDeGarde(ville, quartier);
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Erreur lors de la consultation des pharmacies de garde.";
      res.status(500).json({ error: message });
    }
  });

  app.get("/api/etablissements", async (req: Request, res: Response) => {
    try {
      const ville =
        typeof req.query.ville === "string" && req.query.ville.trim()
          ? req.query.ville.trim()
          : "Yaoundé";
      const quartier =
        typeof req.query.quartier === "string" && req.query.quartier.trim()
          ? req.query.quartier.trim()
          : undefined;
      const validTypes: EtablissementType[] = [
        "hopital",
        "clinique",
        "centre_de_sante",
        "laboratoire",
        "tous",
      ];
      const rawType =
        typeof req.query.type === "string" ? req.query.type : "tous";
      const type: EtablissementType = validTypes.includes(
        rawType as EtablissementType,
      )
        ? (rawType as EtablissementType)
        : "tous";
      const specialite =
        typeof req.query.specialite === "string" && req.query.specialite.trim()
          ? req.query.specialite.trim()
          : undefined;
      const urgence = req.query.urgence === "true" || req.query.urgence === "1";

      const result = await lookupHealthFacilities({
        ville,
        quartier,
        type,
        specialite,
        urgence,
      });
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Erreur lors de la recherche des centres de santé.";
      res.status(500).json({ error: message });
    }
  });

  app.get("/api/medicaments/prix", async (req: Request, res: Response) => {
    try {
      const q =
        typeof req.query.q === "string" && req.query.q.trim()
          ? req.query.q.trim()
          : "paracetamol";
      const forme =
        typeof req.query.forme === "string" && req.query.forme.trim()
          ? req.query.forme.trim()
          : undefined;
      const result = await lookupMedicamentPrices(q, forme);
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Erreur lors de la recherche du prix du médicament.";
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const body = req.body as { message?: unknown; history?: unknown } | undefined;
      const rawMessage = body?.message;

      if (
        typeof rawMessage !== "string" ||
        rawMessage.trim().length === 0 ||
        rawMessage.length > MAX_MESSAGE_LENGTH
      ) {
        res.status(400).json({
          error: "Invalid message. Please provide a non-empty text message.",
        });
        return;
      }

      const parsedHistory = parseHistory(body?.history);
      if (parsedHistory === null) {
        res.status(400).json({
          error: "Invalid conversation history format.",
        });
        return;
      }

      const contents: Content[] = [
        ...normalizeHistory(parsedHistory),
        { role: "user", parts: [{ text: rawMessage }] },
      ];

      let text: string;
      try {
        text = await generateChatWithTools(contents, MBOA_MODEL);
      } catch (primaryError) {
        const primaryStatus = getErrorStatus(primaryError);
        if (primaryStatus === 429 || primaryStatus === 503) {
          text = await generateChatWithTools(contents, MBOA_FALLBACK_MODEL);
        } else {
          throw primaryError;
        }
      }

      res.json({ text });
    } catch (error) {
      const statusCode = getErrorStatus(error);
      const message =
        error instanceof Error
          ? error.message
          : "An unexpected error occurred while contacting Gemini.";

      if (statusCode >= 500) {
        console.error("Gemini API server error:", message);
      } else {
        console.warn(`Gemini API request returned ${statusCode}`);
      }

      res.status(statusCode).json({
        code: statusCode,
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith("/api/")) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Mboa Santé server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
