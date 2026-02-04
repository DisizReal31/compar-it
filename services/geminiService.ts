
import { GoogleGenAI, Type } from "@google/genai";
import { EconomicAnalysis } from "../types";

// On retire l'initialisation globale pour éviter le "White Screen of Death" au démarrage
// const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeProductEconomics = async (productName: string, brand: string): Promise<EconomicAnalysis> => {
  
  // Initialisation "Lazy" (uniquement quand on en a besoin)
  // Cela protège l'application : si la clé manque, seule l'analyse échoue, pas toute l'interface.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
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

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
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
                isPublic: { type: Type.BOOLEAN }
              },
              required: ["isPublic"]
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
                  percentage: { type: Type.NUMBER }
                }
              }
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
                  estimatedUnitPrice: { type: Type.STRING }
                }
              }
            },
            isFrenchCapital: { type: Type.BOOLEAN },
          },
          required: ["owner", "patriotScore", "shareholders", "alternatives", "stockDetails", "scoreJustification", "employeeCount", "estimatedPrice"]
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text) as EconomicAnalysis;
      // Fallback de sécurité côté code si l'IA hallucine encore un champ vide
      if (!data.scoreJustification || data.scoreJustification.trim() === "") {
        data.scoreJustification = `Analyse basée sur la structure du capital de ${data.owner} et la localisation du siège social (${data.headquarters}).`;
      }
      return data;
    }
    throw new Error("Réponse vide");
  } catch (error) {
    console.error("Erreur Gemini:", error);
    // Gestion d'erreur améliorée pour l'utilisateur
    let errorMessage = "L'audit n'a pas pu aboutir.";
    
    // On vérifie si c'est une erreur liée à la clé manquante/invalide
    if (error instanceof Error && (error.message.includes("API Key") || error.message.includes("403"))) {
       errorMessage = "Erreur de configuration API. Clé manquante ou invalide.";
    }

    return {
      owner: "Inconnu",
      headquarters: "Inconnu",
      employeeCount: "Inconnu",
      estimatedPrice: "N/A",
      productionEstimate: "?",
      patriotScore: 0,
      scoreJustification: errorMessage,
      analysisText: "Erreur.",
      shareholders: [],
      alternatives: [],
      isFrenchCapital: false,
      stockDetails: { isPublic: false, ticker: "", currentValue: "", trend1Y: "" }
    };
  }
};
