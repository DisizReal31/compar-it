
// Structure des données venant d'OpenFoodFacts
export interface OFFProduct {
  code: string;
  product_name: string;
  brands: string;
  image_url: string;
  categories: string;
}

export interface Shareholder {
  name: string;
  percentage: number;
}

export interface AlternativeProduct {
  name: string;
  reason: string;
  imageUrl?: string;
  patriotScore: number;
  estimatedPrice: string; 
  estimatedUnitPrice?: string; // ex: "(2.50€/kg)"
}

export interface StockDetails {
  ticker: string;
  currentValue: string;
  trend1Y: string;
  isPublic: boolean;
}

// Structure de l'analyse générée par Gemini
export interface EconomicAnalysis {
  owner: string;
  headquarters: string;
  employeeCount: string; 
  productionEstimate: string; 
  patriotScore: number; 
  scoreJustification: string;
  analysisText: string;
  shareholders: Shareholder[];
  alternatives: AlternativeProduct[];
  isFrenchCapital: boolean;
  stockDetails: StockDetails; 
  estimatedPrice: string; 
  estimatedUnitPrice?: string; // ex: "(4.20€/l)"
}

export enum AppState {
  HOME,
  SCANNING,
  ANALYZING,
  RESULT,
  ERROR
}
