
import React, { useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

interface ScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

const Scanner: React.FC<ScannerProps> = ({ onScanSuccess, onClose }) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    // Utilisation de l'import NPM direct
    const formatsToSupport = [
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.UPC_A,
      Html5QrcodeSupportedFormats.UPC_E,
      Html5QrcodeSupportedFormats.CODE_128
    ];

    // Création de l'instance. 
    // Note: En StrictMode React, cet effet peut courir deux fois, il faut gérer le nettoyage proprement.
    const html5QrCode = new Html5Qrcode("reader", {
        verbose: false,
        formatsToSupport: formatsToSupport
    });
    
    scannerRef.current = html5QrCode;

    const config = { 
      fps: 20, 
      qrbox: { width: 280, height: 180 },
      aspectRatio: 1.0
    };
    
    html5QrCode.start(
      { facingMode: "environment" }, 
      config,
      (decodedText: string) => {
        if (navigator.vibrate) navigator.vibrate(100);
        
        // On arrête le scan avant de propager le succès
        html5QrCode.stop().then(() => {
            scannerRef.current = null;
            onScanSuccess(decodedText);
        }).catch((err) => console.error("Stop failed", err));
      },
      (errorMessage: string) => {
        // Erreur de détection silencieuse
      }
    ).catch((err) => {
      console.error("Erreur démarrage caméra", err);
    });

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop()
            .then(() => { scannerRef.current = null; })
            .catch((err) => console.error("Cleanup error", err));
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
      {/* Header du scanner */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent z-10">
        <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
            <span className="text-white text-[10px] font-black tracking-widest uppercase">Scanner Actif</span>
        </div>
        <button onClick={onClose} className="text-white opacity-60 hover:opacity-100 transition-opacity">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>

      <div className="relative w-full max-w-md aspect-square bg-black overflow-hidden">
         {/* L'ID reader est utilisé par la librairie pour monter la vidéo */}
         <div id="reader" className="w-full h-full scale-110"></div>
         
         {/* Overlay Visuel de Visée */}
         <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative w-[280px] h-[180px]">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-xl"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-xl"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-xl"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-xl"></div>
                
                <div className="absolute left-2 right-2 h-0.5 bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-[scan_2s_infinite_ease-in-out]"></div>
            </div>
         </div>
      </div>

      <div className="mt-12 px-8 text-center">
        <p className="text-white text-lg font-black tracking-tight mb-2">Alignez le code-barres</p>
        <p className="text-slate-400 text-xs font-medium">L'analyse débutera automatiquement dès la détection.</p>
      </div>
      
      <style>{`
        #reader video {
            object-fit: cover !important;
        }
      `}</style>
    </div>
  );
};

export default Scanner;
