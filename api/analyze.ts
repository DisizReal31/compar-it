import { GoogleGenAI, Type } from "@google/genai";
import type { EconomicAnalysis } from "../types";

const GEMINI_MODEL = "gemini-3-flash-preview";
const GEMINI_TIMEOUT_MS = 25_000;
const MAX_PRODUCT_NAME_LENGTH = 180;
const MAX_BRAND_LENGTH = 120;

interface AnalyzeRequestBody {
  productName: string;
  brand: string;
}

interface ApiErrorBody {
  error: string;
}

const jsonResponse = (body: EconomicAnalysis | ApiErrorBody, status: number): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

const sanitizeText = (value: unknown, maxLength: number): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return "";
  }
  if (cleaned.length > maxLength) {
    return null;
  }
  return cleaned;
};

const parseAnalyzeRequest = async (request: Request): Promise<AnalyzeRequestBody | Response> => {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse({ error: "Le corps de la requête doit être au format JSON." }, 415);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "JSON invalide." }, 400);
  }

  if (!payload || typeof payload !== "object") {
    return jsonResponse({ error: "Corps de requête invalide." }, 400);
  }

  const record = payload as Record<string, unknown>;
  if (typeof record.productName !== "string") {
    return jsonResponse({ error: "Le nom du produit est obligatoire." }, 400);
  }
  if (record.brand !== undefined && typeof record.brand !== "string") {
    return jsonResponse({ error: "La marque doit être une chaîne de caractères." }, 400);
  }

  const productName = sanitizeText(record.productName, MAX_PRODUCT_NAME_LENGTH);
  const brand = sanitizeText(typeof record.brand === "string" ? record.brand : "", MAX_BRAND_LENGTH);

  if (productName === null) {
    return jsonResponse(
      { error: `Le nom du produit est limité à ${MAX_PRODUCT_NAME_LENGTH} caractères.` },
      400,
    );
  }
  if (!productName) {
    return jsonResponse({ error: "Le nom du produit est obligatoire." }, 400);
  }
  if (brand === null) {
    return jsonResponse(
      { error: `La marque est limitée à ${MAX_BRAND_LENGTH} caractères.` },
      400,
    );
  }

  return { productName, brand };
};

const buildPatriotPrompt = (productName: string, brand: string): string => `
    Tu es un auditeur économique expert en souveraineté industrielle et patriotisme économique français.
    ANALYSE UNIVERSELLE DU PRODUIT : "${productName}" (Marque/Fabricant: "${brand}").
    
    CRITÈRES STRICTS POUR LE PATRIOT SCORE (0-100) :
    1. Nationalité de la Marque et du Siège Social (France obligatoire pour > 80).
    2. Origine du Capital (Actionnaires français vs Fonds étrangers type BlackRock/Vanguard).
    3. Emplacement de la Production (Usines en France = bonus majeur).
    4. Contribution Fiscale (L'entreprise paie-t-elle ses impôts en France ?).
    5. Préservation de l'emploi sur le territoire national.
    
    ESTIMATION DE PRIX & MATHÉMATIQUES (ATTENTION) : 
    1. Estime le prix moyen de vente au détail en France pour ce produit.
    2. SI ALIMENTAIRE : Calcule PRÉCISÉMENT le prix au kilo ou au litre. 
       Exemple de logique : Si le produit pèse 250g et coûte 2.50€, le calcul est 2.50 * 4 = 10.00€/kg. NE FAIS PAS D'ERREUR DE CALCUL.
    
    JUSTIFICATION (OBLIGATOIRE) :
    Tu DOIS fournir un paragraphe expliquant POURQUOI ce score a été donné. Ne renvoie JAMAIS une chaîne vide. Parle des usines, des actionnaires et du siège social.
    
    CONSIGNES DE LIBELLÉS :
    - Score >= 85 : "Le Général De Gaulle est fier de toi 🎖️🇫🇷"
    - Score < 35 : "Traître à la Nation 😡"
    
    ALTERNATIVES :
    Tu dois proposer DEUX alternatives françaises avec un Patriot Score STRICTEMENT SUPÉRIEUR à 90 (Produit 100% Français si possible).
    
    Réponds strictement au format JSON.
  `;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

const asNumber = (value: unknown, fallback = 0): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const normalizeAnalysis = (raw: unknown): EconomicAnalysis => {
  if (!isRecord(raw)) {
    throw new Error("Réponse Gemini invalide");
  }

  const stockDetails = isRecord(raw.stockDetails) ? raw.stockDetails : {};
  const shareholders = Array.isArray(raw.shareholders) ? raw.shareholders : [];
  const alternatives = Array.isArray(raw.alternatives) ? raw.alternatives : [];

  const analysis: EconomicAnalysis = {
    owner: asString(raw.owner, "Inconnu"),
    headquarters: asString(raw.headquarters, "Inconnu"),
    employeeCount: asString(raw.employeeCount, "Inconnu"),
    productionEstimate: asString(raw.productionEstimate, "?"),
    patriotScore: Math.max(0, Math.min(100, Math.round(asNumber(raw.patriotScore, 0)))),
    scoreJustification: asString(raw.scoreJustification),
    analysisText: asString(raw.analysisText),
    shareholders: shareholders
      .filter(isRecord)
      .map((shareholder) => ({
        name: asString(shareholder.name, "Inconnu"),
        percentage: asNumber(shareholder.percentage, 0),
      })),
    alternatives: alternatives
      .filter(isRecord)
      .map((alternative) => ({
        name: asString(alternative.name, "Alternative française"),
        reason: asString(alternative.reason),
        patriotScore: Math.max(0, Math.min(100, Math.round(asNumber(alternative.patriotScore, 0)))),
        estimatedPrice: asString(alternative.estimatedPrice, "N/A"),
        estimatedUnitPrice: asString(alternative.estimatedUnitPrice) || undefined,
      })),
    isFrenchCapital: Boolean(raw.isFrenchCapital),
    stockDetails: {
      isPublic: Boolean(stockDetails.isPublic),
      ticker: asString(stockDetails.ticker),
      currentValue: asString(stockDetails.currentValue),
      trend1Y: asString(stockDetails.trend1Y),
    },
    estimatedPrice: asString(raw.estimatedPrice, "N/A"),
    estimatedUnitPrice: asString(raw.estimatedUnitPrice) || undefined,
  };

  if (!analysis.scoreJustification.trim()) {
    analysis.scoreJustification = `Analyse basée sur la structure du capital de ${analysis.owner} et la localisation du siège social (${analysis.headquarters}).`;
  }

  return analysis;
};

const analyzeWithGemini = async (productName: string, brand: string): Promise<EconomicAnalysis> => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }

  const ai = new GoogleGenAI({ apiKey });
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildPatriotPrompt(productName, brand),
      config: {
        abortSignal: abortController.signal,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            owner: { type: Type.STRING },
            headquarters: { type: Type.STRING },
            employeeCount: { type: Type.STRING },
            estimatedPrice: { type: Type.STRING },
            estimatedUnitPrice: { type: Type.STRING, description: "Prix au kg ou au litre entre parenthèses, ex: '(12.50€/kg)'. Laisser vide si non applicable." },
            stockDetails: {
              type: Type.OBJECT,
              properties: {
                ticker: { type: Type.STRING },
                currentValue: { type: Type.STRING },
                trend1Y: { type: Type.STRING },
                isPublic: { type: Type.BOOLEAN },
              },
              required: ["isPublic"],
            },
            patriotScore: { type: Type.INTEGER },
            scoreJustification: { type: Type.STRING, description: "Paragraphe explicatif obligatoire sur les raisons du score." },
            analysisText: { type: Type.STRING },
            shareholders: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  percentage: { type: Type.NUMBER },
                },
              },
            },
            alternatives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  patriotScore: { type: Type.INTEGER },
                  estimatedPrice: { type: Type.STRING },
                  estimatedUnitPrice: { type: Type.STRING },
                },
              },
            },
            isFrenchCapital: { type: Type.BOOLEAN },
          },
          required: ["owner", "patriotScore", "shareholders", "alternatives", "stockDetails", "scoreJustification", "employeeCount", "estimatedPrice"],
        },
      },
    });

    if (!response.text) {
      throw new Error("EMPTY_RESPONSE");
    }

    return normalizeAnalysis(JSON.parse(response.text));
  } finally {
    clearTimeout(timeoutId);
  }
};

export async function GET(): Promise<Response> {
  return jsonResponse({ error: "Méthode non autorisée. Utilisez POST." }, 405);
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await parseAnalyzeRequest(request);
  if (parsed instanceof Response) {
    return parsed;
  }

  try {
    const analysis = await analyzeWithGemini(parsed.productName, parsed.brand);
    return jsonResponse(analysis, 200);
  } catch (error) {
    console.error("Erreur Gemini:", error);

    if (error instanceof Error && error.message === "MISSING_API_KEY") {
      return jsonResponse({ error: "Erreur de configuration API. Clé manquante ou invalide." }, 500);
    }

    if (error instanceof Error && (error.name === "AbortError" || error.message.includes("aborted"))) {
      return jsonResponse({ error: "L'audit a dépassé le délai imparti. Veuillez réessayer." }, 504);
    }

    const message = error instanceof Error ? error.message : "";
    if (message.includes("API key") || message.includes("API Key") || message.includes("403") || message.includes("401")) {
      return jsonResponse({ error: "Erreur de configuration API. Clé manquante ou invalide." }, 502);
    }

    return jsonResponse({ error: "L'audit n'a pas pu aboutir." }, 502);
  }
}
