import { EconomicAnalysis } from "../types";

const ANALYZE_TIMEOUT_MS = 30_000;

const fallbackAnalysis = (errorMessage: string): EconomicAnalysis => ({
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
  stockDetails: { isPublic: false, ticker: "", currentValue: "", trend1Y: "" },
});

export const analyzeProductEconomics = async (productName: string, brand: string): Promise<EconomicAnalysis> => {
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), ANALYZE_TIMEOUT_MS);

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productName, brand }),
      signal: abortController.signal,
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const apiError = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
        ? payload.error
        : "L'audit n'a pas pu aboutir.";
      return fallbackAnalysis(apiError);
    }

    const data = payload as EconomicAnalysis;
    if (!data.scoreJustification || data.scoreJustification.trim() === "") {
      data.scoreJustification = `Analyse basée sur la structure du capital de ${data.owner} et la localisation du siège social (${data.headquarters}).`;
    }
    return data;
  } catch (error) {
    console.error("Erreur analyse:", error);
    if (error instanceof Error && error.name === "AbortError") {
      return fallbackAnalysis("L'audit a dépassé le délai imparti. Veuillez réessayer.");
    }
    return fallbackAnalysis("L'audit n'a pas pu aboutir.");
  } finally {
    clearTimeout(timeoutId);
  }
};
