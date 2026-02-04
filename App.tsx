
import React, { useState, useEffect } from 'react';
import Scanner from './components/Scanner';
import ResultCard from './components/ResultCard';
import { getProductByBarcode, searchProductImageByName } from './services/offService';
import { analyzeProductEconomics } from './services/geminiService';
import { AppState, OFFProduct, EconomicAnalysis, AlternativeProduct } from './types';

const PROGRESS_MESSAGES = [
  "Initialisation de l'audit de souveraineté...",
  "Identification du groupe propriétaire...",
  "Analyse de la structure du capital...",
  "Vérification du siège social et des usines...",
  "Calcul du Patriot Score...",
  "Audit fiscal et social en cours...",
  "Recherche d'alternatives françaises d'excellence...",
  "Finalisation du rapport pour le Général..."
];

// Composant Drapeau Français Vectoriel (SVG) pour compatibilité Windows/PC
const FrenchFlag = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 3 2" className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true" role="img">
    <rect width="1" height="2" fill="#002395"/>
    <rect width="1" height="2" x="1" fill="#fff"/>
    <rect width="1" height="2" x="2" fill="#ed2939"/>
  </svg>
);

export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.HOME);
  const [product, setProduct] = useState<OFFProduct | null>(null);
  const [analysis, setAnalysis] = useState<EconomicAnalysis | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [manualCode, setManualCode] = useState<string>("");
  const [progressIdx, setProgressIdx] = useState(0);

  // Rotation des messages de progression
  useEffect(() => {
    let interval: any;
    if (appState === AppState.ANALYZING) {
      interval = setInterval(() => {
        setProgressIdx((prev) => (prev + 1) % PROGRESS_MESSAGES.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [appState]);

  const runFullAnalysis = async (productName: string, brand: string, imageUrl?: string) => {
    try {
      const ecoAnalysis = await analyzeProductEconomics(productName, brand);
      
      if (ecoAnalysis.alternatives && ecoAnalysis.alternatives.length > 0) {
          const updatedAlternatives = await Promise.all(
              ecoAnalysis.alternatives.map(async (alt) => {
                  const img = await searchProductImageByName(alt.name);
                  return { ...alt, imageUrl: img };
              })
          );
          ecoAnalysis.alternatives = updatedAlternatives;
      }

      setAnalysis(ecoAnalysis);
      setAppState(AppState.RESULT);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error("Analysis failed", err);
      setErrorMsg("L'analyse a échoué. Veuillez réessayer.");
      setAppState(AppState.ERROR);
    }
  };

  const handleScan = async (barcodeOrName: string) => {
    setAppState(AppState.ANALYZING);
    setProgressIdx(0);
    try {
      let offData = await getProductByBarcode(barcodeOrName);
      
      if (!offData) {
        const virtualName = isNaN(Number(barcodeOrName)) ? barcodeOrName : `Produit ${barcodeOrName}`;
        const autoImg = await searchProductImageByName(virtualName);
        
        offData = {
          code: barcodeOrName,
          product_name: virtualName,
          brands: "Identification en cours...",
          image_url: autoImg || "",
          categories: "Tout type"
        };
      }
      
      setProduct(offData);
      await runFullAnalysis(offData.product_name, offData.brands, offData.image_url);
    } catch (err: any) {
      setErrorMsg(err.message || "Erreur d'analyse universelle");
      setAppState(AppState.ERROR);
    }
  };

  const handleSelectAlternative = async (alt: AlternativeProduct) => {
    setAppState(AppState.ANALYZING);
    setProgressIdx(0);
    try {
      const virtualProduct: OFFProduct = {
        code: "VIRTUAL",
        product_name: alt.name,
        brands: "Fleuron Français", 
        image_url: alt.imageUrl || "", 
        categories: ""
      };
      
      setProduct(virtualProduct);
      await runFullAnalysis(alt.name, "", alt.imageUrl);
    } catch (err: any) {
      setErrorMsg("Impossible d'auditer l'alternative.");
      setAppState(AppState.ERROR);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 bg-gradient-to-br from-[#f8f9fa] via-[#e6f2ff] to-[#fff0f0]">
      <header className="w-full max-w-md flex justify-between items-center mb-6 mt-2">
        <button onClick={() => setAppState(AppState.HOME)} className="text-2xl font-black text-slate-800 tracking-tighter hover:scale-105 transition-transform">
          Compar<span className="text-[#002395]">-</span>IT<span className="text-[#ed2939]">.</span>
        </button>
        {/* Remplacement emoji par SVG */}
        <div className="w-10 hover:rotate-12 transition-transform cursor-default drop-shadow-md">
            <FrenchFlag className="w-full h-auto rounded-[2px]" />
        </div>
      </header>

      <main className="w-full max-w-md flex-1 flex flex-col">
        {appState === AppState.HOME && (
          <div className="text-center space-y-6 animate-fade-in">
            {/* Main Hero Card */}
            <div className="bg-white p-8 pt-12 rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,35,149,0.15)] border border-white relative overflow-hidden group">
                
                {/* Background Decoration (Flag Gradient) */}
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#002395] via-white to-[#ed2939]"></div>
                
                {/* Ping Animation Corner */}
                <div className="absolute top-4 right-4">
                    <span className="flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                </div>

                {/* Hero Icon - Coq et Drapeau alignés et de même taille optique */}
                <div className="mb-8 flex justify-center items-center gap-4 transform group-hover:scale-105 transition-transform duration-500">
                    <div className="text-7xl drop-shadow-2xl leading-none">🐓</div>
                    <div className="h-[72px] w-auto drop-shadow-2xl rounded-lg overflow-hidden flex items-center">
                        <FrenchFlag className="h-full w-auto" />
                    </div>
                </div>

                <h2 className="text-2xl font-black text-slate-900 mb-4 leading-tight">
                  Patriotisme <br/> Économique Français
                </h2>
                <p className="text-slate-500 mb-10 leading-relaxed text-sm font-medium px-4">
                  Scanner un produit, c'est voter avec son portefeuille. Privilégiez l'emploi et le capital national.
                </p>
                
                <div className="space-y-5">
                  <button 
                    onClick={() => setAppState(AppState.SCANNING)}
                    className="w-full bg-[#002395] text-white text-lg font-black py-6 rounded-2xl shadow-[0_10px_30px_-10px_rgba(0,35,149,0.5)] flex items-center justify-center gap-4 active:scale-95 transition-all hover:bg-[#001b7a] group/btn relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300"></div>
                    <span className="text-2xl group-hover/btn:rotate-12 transition-transform">📷</span>
                    <span className="relative tracking-wide">SCANNER UN CODE</span>
                  </button>
                  
                  <div className="relative flex items-center gap-4 py-2 opacity-60">
                    <div className="h-px bg-slate-300 flex-1"></div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">OU RECHERCHE GLOBALE</span>
                    <div className="h-px bg-slate-300 flex-1"></div>
                  </div>

                  <form onSubmit={(e) => { e.preventDefault(); handleScan(manualCode); }} className="relative group/input">
                      <input 
                          type="text" 
                          placeholder="Marque, produit (ex: Dacia, Bic...)" 
                          className="w-full px-6 py-5 rounded-2xl border-2 border-slate-100 bg-slate-50/50 focus:bg-white focus:border-[#002395] focus:ring-4 focus:ring-blue-50/50 outline-none transition-all text-sm font-bold text-slate-700 shadow-inner pr-20 placeholder:font-medium placeholder:text-slate-400"
                          value={manualCode}
                          onChange={(e) => setManualCode(e.target.value)}
                      />
                      <button type="submit" className="absolute right-3 top-3 bottom-3 px-4 bg-[#ed2939] text-white rounded-xl font-black text-xs hover:bg-[#c91d2b] active:scale-95 transition-all shadow-md flex items-center gap-1">
                        <span>AUDIT</span>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                      </button>
                  </form>
                </div>
            </div>
          </div>
        )}

        {appState === AppState.SCANNING && <Scanner onScanSuccess={handleScan} onClose={() => setAppState(AppState.HOME)} />}
        
        {appState === AppState.ANALYZING && (
          <div className="flex-1 flex flex-col items-center justify-center animate-fade-in text-center px-4">
            <div className="relative mb-10">
                <div className="text-8xl animate-bounce">🕵️‍♂️</div>
                {/* Remplacement emoji par SVG */}
                <FrenchFlag className="absolute -bottom-2 -right-2 w-8 h-6 animate-pulse rounded shadow-sm" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-3">Audit National en cours...</h3>
            <div className="h-12 flex items-center justify-center max-w-[280px] mx-auto">
              <p className="text-[#002395] font-bold text-sm leading-tight transition-all duration-500 animate-pulse">
                {PROGRESS_MESSAGES[progressIdx]}
              </p>
            </div>
            
            <div className="mt-12 flex gap-3">
                <div className="w-3 h-3 bg-[#002395] rounded-full animate-[bounce_1s_infinite_0ms]"></div>
                <div className="w-3 h-3 bg-white border border-slate-200 rounded-full animate-[bounce_1s_infinite_200ms]"></div>
                <div className="w-3 h-3 bg-[#ed2939] rounded-full animate-[bounce_1s_infinite_400ms]"></div>
            </div>
          </div>
        )}

        {appState === AppState.RESULT && product && analysis && (
          <ResultCard 
            product={product} 
            analysis={analysis} 
            onReset={() => {
                setAppState(AppState.HOME);
                setManualCode("");
            }} 
            onSelectAlternative={handleSelectAlternative}
          />
        )}

        {appState === AppState.ERROR && (
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-red-50 text-center animate-fade-in">
            <div className="text-6xl mb-6">⚠️</div>
            <p className="text-red-600 font-black mb-6 leading-tight">{errorMsg}</p>
            <button 
                onClick={() => setAppState(AppState.HOME)} 
                className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl hover:bg-black transition-colors"
            >
                RETOUR À L'ACCUEIL
            </button>
          </div>
        )}
      </main>
      
      <footer className="mt-8 mb-4 text-center opacity-50 hover:opacity-100 transition-opacity">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em]">Produisez Français, Consommez Français</p>
      </footer>
    </div>
  );
}
