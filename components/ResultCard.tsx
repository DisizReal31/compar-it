
import React from 'react';
import { OFFProduct, EconomicAnalysis, Shareholder, AlternativeProduct } from '../types';

interface ResultCardProps {
  product: OFFProduct;
  analysis: EconomicAnalysis;
  onReset: () => void;
  onSelectAlternative: (alternative: AlternativeProduct) => void;
}

const CHART_COLORS = ['#002395', '#ed2939', '#1e293b', '#64748b', '#94a3b8', '#cbd5e1'];

const ShareholderPieChart: React.FC<{ shareholders: Shareholder[] }> = ({ shareholders }) => {
  const dataSum = shareholders.reduce((acc, s) => acc + s.percentage, 0);
  const finalShareholders = [...shareholders];
  
  if (dataSum < 100) {
    const remaining = 100 - dataSum;
    if (remaining > 0) {
        finalShareholders.push({ name: 'Autres / Flottant', percentage: Math.round(remaining) });
    }
  }

  let currentAngle = 0;
  const background = `conic-gradient(${finalShareholders.map((s, i) => {
    const deg = (s.percentage / 100) * 360;
    const start = currentAngle;
    currentAngle += deg;
    return `${CHART_COLORS[i % CHART_COLORS.length]} ${start}deg ${currentAngle}deg`;
  }).join(', ')})`;

  return (
    <div className="flex flex-col items-center py-4 w-full">
      <div className="relative w-40 h-40 rounded-full border-[6px] border-slate-900 shadow-2xl overflow-hidden flex items-center justify-center" style={{ background }}>
        <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center border border-slate-700 shadow-inner z-10">
            <span className="text-[9px] font-black text-slate-400 tracking-tighter uppercase">Capital</span>
        </div>
      </div>
      
      <div className="mt-8 w-full space-y-2 text-left">
        {finalShareholders.map((s, i) => (
          <div key={i} className="flex justify-between items-center bg-slate-800/40 p-3 rounded-xl border border-slate-700/30">
            <div className="flex items-center gap-3 pr-4 flex-1">
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}></div>
              <span className="text-slate-200 font-bold leading-tight uppercase tracking-tight text-[11px]">{s.name}</span>
            </div>
            <span className="font-black text-white bg-slate-700 px-2.5 py-1 rounded-md text-[10px] flex-shrink-0">{s.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ResultCard: React.FC<ResultCardProps> = ({ product, analysis, onReset, onSelectAlternative }) => {
  const getScoreDetails = (score: number) => {
    if (score >= 85) return { 
        label: "Le Général De Gaulle est fier de toi 🎖️🇫🇷", 
        color: "text-emerald-500", 
        bg: "bg-emerald-50", 
        border: "border-emerald-100", 
        gauge: "stroke-emerald-500",
        desc: "Excellence de terroir. Capital 100% patriotique."
    };
    if (score >= 60) return { 
        label: "Le Coq Chante ! 🐓", 
        color: "text-blue-600", 
        bg: "bg-blue-50", 
        border: "border-blue-100", 
        gauge: "stroke-blue-600",
        desc: "Un bel effort pour l'économie nationale."
    };
    if (score >= 35) return { 
        label: "C'est un peu léger ⚖️", 
        color: "text-orange-500", 
        bg: "bg-orange-50", 
        border: "border-orange-100", 
        gauge: "stroke-orange-500",
        desc: "Quelques miettes pour la France, le reste s'envole."
    };
    return { 
        label: "Traître à la Nation 😡", 
        color: "text-red-600", 
        bg: "bg-red-50", 
        border: "border-red-100", 
        gauge: "stroke-red-600",
        desc: "Capital majoritairement étranger. Profits exportés."
    };
  };

  const details = getScoreDetails(analysis.patriotScore);
  
  const parsePrice = (priceStr: string) => parseFloat(priceStr.replace(/[^0-9.,]/g, '').replace(',', '.'));
  const currentPrice = parsePrice(analysis.estimatedPrice);

  const viewBoxSize = 250;
  const strokeWidth = 16;
  const center = viewBoxSize / 2;
  const radius = 90; 
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (analysis.patriotScore / 100) * circumference;

  return (
    <div className="w-full max-w-md bg-white rounded-[3rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.15)] overflow-hidden pb-10 animate-fade-in border border-slate-100">
      
      <div className="flex w-full h-2">
        <div className="flex-1 bg-[#002395]"></div>
        <div className="flex-1 bg-white"></div>
        <div className="flex-1 bg-[#ed2939]"></div>
      </div>

      <div className="pt-12 pb-10 px-8 text-center bg-gradient-to-b from-slate-50 to-white">
        <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 mb-8">Indice de Souveraineté</h3>
        
        <div className="relative inline-flex items-center justify-center mb-8">
            <svg 
              width="220" 
              height="220" 
              viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`} 
              className="transform -rotate-90 drop-shadow-sm"
            >
                <circle cx={center} cy={center} r={radius} stroke="#f1f5f9" strokeWidth={strokeWidth} fill="transparent" />
                <circle 
                    cx={center} cy={center} r={radius} 
                    stroke="currentColor" strokeWidth={strokeWidth} 
                    fill="transparent" 
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className={`${details.gauge} transition-all duration-1000 ease-out`}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="flex items-baseline gap-1">
                    <span className={`text-7xl font-black tracking-tighter ${details.color}`}>{analysis.patriotScore}</span>
                    <span className="text-lg font-bold text-slate-300">/100</span>
                </div>
                <div className="mt-1 bg-slate-900 text-white px-3 py-1.5 rounded-full text-[10px] font-black tracking-widest shadow-lg flex flex-col">
                    <span>{analysis.estimatedPrice}</span>
                    {analysis.estimatedUnitPrice && <span className="text-[8px] opacity-70 leading-none">{analysis.estimatedUnitPrice}</span>}
                </div>
            </div>
        </div>

        <div className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl border ${details.border} ${details.bg} ${details.color} font-black text-[13px] shadow-sm mb-4 text-center leading-tight`}>
            {details.label.toUpperCase()}
        </div>
        <p className="text-[12px] text-slate-500 font-medium px-4 leading-relaxed italic">"{details.desc}"</p>
      </div>

      <div className="px-6 space-y-8">
        
        <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100">
            <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">🧐</span>
                <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Pourquoi ce score ?</h4>
            </div>
            <p className="text-[12px] text-slate-600 leading-relaxed font-medium text-left">
                {analysis.scoreJustification}
            </p>
        </div>

        <div className="flex items-center gap-5 bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm">
          <div className="w-16 h-16 bg-white rounded-2xl flex-shrink-0 flex items-center justify-center shadow-md border border-slate-50 p-2 overflow-hidden">
            {product.image_url ? (
                <img src={product.image_url} className="w-full h-full object-contain" alt="product" />
            ) : (
                <span className="text-3xl">📦</span>
            )}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-[9px] text-blue-600 font-black uppercase tracking-widest mb-1">Produit Analysé</p>
            <h2 className="font-black text-slate-900 truncate text-base leading-tight">{product.product_name}</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase">{product.brands}</p>
          </div>
        </div>

        {/* AUDIT DU CAPITAL */}
        <div className="bg-slate-950 rounded-[2.5rem] p-8 shadow-2xl border border-slate-800">
            <div className="flex items-center justify-between mb-6">
                <div className="flex flex-col text-left">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-1">Audit du Capital</h3>
                    <p className="text-white font-black text-xl leading-tight">{analysis.owner}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                    <span className="text-lg">🏦</span>
                </div>
            </div>
            
            <div className="space-y-2 mb-6 text-left">
              <div className="text-[11px] text-slate-400 font-medium bg-slate-900/50 py-3 px-4 rounded-xl border border-slate-800/50 leading-relaxed">
                  📍 Siège : <span className="text-slate-200">{analysis.headquarters}</span> <br/>
                  👥 Effectifs : <span className="text-blue-400">{analysis.employeeCount}</span>
              </div>
              
              {analysis.stockDetails.isPublic ? (
                <div className="bg-slate-900/80 p-4 rounded-xl border border-blue-900/30">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">Bourse : {analysis.stockDetails.ticker}</span>
                        <div className={`text-[10px] font-bold px-2 py-0.5 rounded ${analysis.stockDetails.trend1Y.startsWith('+') ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                            {analysis.stockDetails.trend1Y} (1 an)
                        </div>
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-white font-black text-lg">{analysis.stockDetails.currentValue}</span>
                        <span className="text-[9px] text-slate-500 uppercase font-bold tracking-tighter">Valeur Action</span>
                    </div>
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 font-bold bg-slate-900/50 py-3 px-4 rounded-xl border border-slate-800/50 italic">
                    📊 Entreprise non cotée (Capital Privé)
                </div>
              )}
            </div>
            
            <ShareholderPieChart shareholders={analysis.shareholders} />
        </div>

        {/* ALTERNATIVES CITOYENNES */}
        {analysis.alternatives.length > 0 && (
          <div className="pt-2">
            <div className="flex items-center gap-3 mb-6">
                <h3 className="font-black text-slate-900 text-[11px] uppercase tracking-[0.3em] whitespace-nowrap">Alternatives Citoyennes</h3>
                <div className="h-px w-full bg-slate-100"></div>
            </div>
            
            <div className="space-y-4">
              {analysis.alternatives.slice(0, 2).map((alt, idx) => {
                const altPrice = parsePrice(alt.estimatedPrice);
                const diff = isNaN(currentPrice) || isNaN(altPrice) ? null : altPrice - currentPrice;
                const diffLabel = diff === null ? "" : (diff > 0 ? `+${diff.toFixed(2)}€` : `${diff.toFixed(2)}€`);
                const diffColor = diff === null ? "text-slate-400" : (diff > 0 ? "text-orange-500" : "text-emerald-500");

                return (
                  <button 
                    key={idx} 
                    onClick={() => onSelectAlternative(alt)}
                    className="w-full flex gap-4 p-4 bg-white border border-slate-100 rounded-[1.75rem] shadow-sm hover:shadow-md hover:border-blue-300 transition-all group relative active:scale-[0.98] text-left"
                  >
                    <div className="w-16 h-16 bg-slate-50 rounded-xl flex-shrink-0 flex items-center justify-center border border-slate-100 p-1 group-hover:scale-105 transition-transform overflow-hidden">
                      {alt.imageUrl ? (
                          <img src={alt.imageUrl} className="w-full h-full object-contain" alt={alt.name} />
                      ) : (
                          <div className="flex flex-col items-center gap-1 opacity-20">
                              <span className="text-xl">🇫🇷</span>
                          </div>
                      )}
                    </div>
                    
                    <div className="flex-1 flex flex-col justify-center min-w-0 pr-2">
                      <div className="flex justify-between items-start mb-1">
                        <p className="font-black text-slate-900 text-[13px] leading-tight group-hover:text-blue-600">{alt.name}</p>
                        <div className="flex flex-col items-end">
                            <span className="text-[11px] font-black text-slate-900">{alt.estimatedPrice}</span>
                            {alt.estimatedUnitPrice && <span className="text-[8px] font-bold text-slate-400 leading-none mb-1">{alt.estimatedUnitPrice}</span>}
                            {diff !== null && <span className={`text-[8px] font-black ${diffColor}`}>{diffLabel} effort</span>}
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-snug font-medium line-clamp-2">{alt.reason}</p>
                    </div>

                    <div className="flex flex-col items-center justify-center pl-3 border-l border-slate-100 ml-1 min-w-[50px]">
                       <span className="text-sm font-black text-emerald-600">{alt.patriotScore}</span>
                       <span className="text-[7px] font-black text-slate-300 uppercase tracking-tighter">SOVER.</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button 
          onClick={onReset}
          className="w-full bg-slate-950 hover:bg-black text-white font-black py-6 rounded-[2rem] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.3)] transition-all active:scale-[0.97] mt-6 flex items-center justify-center gap-4 group"
        >
          <span className="text-xl group-hover:rotate-180 transition-transform duration-500">🔄</span>
          <span className="tracking-widest text-sm">NOUVELLE ANALYSE</span>
        </button>
      </div>
    </div>
  );
};

export default ResultCard;
