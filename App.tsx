import React, { useState, useCallback } from 'react';
import { AsciiCanvas } from './components/AsciiCanvas';
import { ControlPanel } from './components/ControlPanel';
import { AnalysisModal } from './components/AnalysisModal';
import { AsciiOptions, AnalysisResult } from './types';
import { analyzeImage } from './services/geminiService';
import { Camera, Terminal, Zap, ScanEye, Settings } from 'lucide-react';
import { playAnalysisStartSound, playAnalysisCompleteSound } from './utils/soundEffects';

const App: React.FC = () => {
  const [options, setOptions] = useState<AsciiOptions>({
    fontSize: 12,
    brightness: 1.0,
    contrast: 1.0,
    colorMode: 'matrix',
    density: 'complex',
    resolution: 0.2, // Factor of window size
    mirror: true,
    invert: false,
    customText: "SYNTHVISION ",
    crtMode: false,
    audioReactive: false,
    customColor: "#0088ff"
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isControlsOpen, setIsControlsOpen] = useState(false);

  const handleCapture = useCallback(async (imageData: string) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setIsModalOpen(true);
    playAnalysisStartSound();

    try {
      const result = await analyzeImage(imageData);
      setAnalysisResult(result);
      playAnalysisCompleteSound();
    } catch (error) {
      console.error("Analysis failed:", error);
      setAnalysisResult({
        description: "SYSTEM ERROR: Neural link connection failed.",
        tags: ["ERROR", "OFFLINE"],
        threatLevel: "UNKNOWN"
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col">
      {/* Header / HUD */}
      <header className="absolute top-0 left-0 w-full p-4 z-20 flex justify-between items-center pointer-events-none bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center gap-2 text-blue-500 pointer-events-auto">
          <Terminal className="w-6 h-6 animate-pulse" />
          <h1 className="text-xl font-bold tracking-widest uppercase">SynthVision<span className="text-xs ml-1 opacity-70">v1.0</span></h1>
        </div>
        <div className="text-blue-800 text-xs flex items-center gap-4 font-mono pointer-events-auto">
          <span className="hidden md:inline">SYS.STATUS: ONLINE</span>
          <span className="hidden md:inline">CAM.FEED: ACTIVE</span>
          <span className="hidden md:inline animate-pulse text-red-500/80">REC ●</span>
          <button 
            onClick={() => setIsControlsOpen(!isControlsOpen)}
            className="bg-black/50 hover:bg-blue-900/50 text-blue-400 border border-blue-500/30 p-2 rounded-md backdrop-blur-md transition-all active:scale-95"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Canvas Area */}
      <main className="flex-grow relative z-10">
        <AsciiCanvas options={options} onCapture={handleCapture} />
      </main>

      {/* Controls */}
      <ControlPanel 
        options={options} 
        setOptions={setOptions} 
        isOpen={isControlsOpen} 
        onClose={() => setIsControlsOpen(false)} 
      />

      {/* Loading/Analysis Modal */}
      {isModalOpen && (
        <AnalysisModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          isLoading={isAnalyzing}
          result={analysisResult}
        />
      )}
      
      {/* Decorative overlaid scanlines */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>
    </div>
  );
};

export default App;