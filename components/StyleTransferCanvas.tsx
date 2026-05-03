import React, { useRef, useEffect, useState } from 'react';
import { AsciiOptions } from '../types';
import { Camera, RefreshCw, Key } from 'lucide-react';

interface StyleTransferCanvasProps {
  options: AsciiOptions;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
}

export const StyleTransferCanvas: React.FC<StyleTransferCanvasProps> = ({ options, apiKey, onApiKeyChange }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(e => console.error("Play error:", e));
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        setError("Unable to access camera.");
      }
    };
    startCamera();
    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && canvasRef.current.parentElement) {
        canvasRef.current.width = canvasRef.current.parentElement.clientWidth;
        canvasRef.current.height = canvasRef.current.parentElement.clientHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const renderLoop = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) {
        animationRef.current = requestAnimationFrame(renderLoop);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      
      // Draw video
      ctx.save();
      if (options.mirror) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, w, h);
      ctx.restore();

      // Apply simulated "styles" if no API key is provided
      if (!apiKey) {
        const frameData = ctx.getImageData(0, 0, w, h);
        const data = frameData.data;

        for (let i = 0; i < data.length; i += 4) {
          let r = data[i];
          let g = data[i + 1];
          let b = data[i + 2];

          // Apply contrast/brightness
          const factor = (259 * (options.contrast * 255 + 255)) / (255 * (259 - options.contrast * 255));
          r = factor * (r - 128) + 128;
          g = factor * (g - 128) + 128;
          b = factor * (b - 128) + 128;

          r *= options.brightness;
          g *= options.brightness;
          b *= options.brightness;

          if (options.aiStyle === 'cyberpunk') {
            // Neon pink/blue mapping
            data[i] = Math.min(255, r * 1.5 + b * 0.5); // Boost red/blue
            data[i + 1] = Math.min(255, g * 0.5); // Reduce green
            data[i + 2] = Math.min(255, b * 1.8 + r * 0.2); // Intense blue
          } else if (options.aiStyle === 'anime') {
            // Posterization / Cel shading
            const step = 64;
            data[i] = Math.round(r / step) * step;
            data[i + 1] = Math.round(g / step) * step;
            data[i + 2] = Math.round(b / step) * step;
          } else if (options.aiStyle === 'claymation') {
            // Warm, soft, high contrast (simulating clay)
            data[i] = Math.min(255, r * 1.2 + 30);
            data[i + 1] = Math.min(255, g * 0.9 + 10);
            data[i + 2] = Math.min(255, b * 0.7);
          }
        }
        ctx.putImageData(frameData, 0, 0);

        // Edge detection overlay for Anime/Cyberpunk
        if (options.aiStyle === 'anime' || options.aiStyle === 'cyberpunk') {
           ctx.globalCompositeOperation = 'overlay';
           ctx.fillStyle = options.aiStyle === 'cyberpunk' ? 'rgba(0,255,255,0.2)' : 'rgba(255,255,255,0.1)';
           ctx.fillRect(0, 0, w, h);
           ctx.globalCompositeOperation = 'source-over';
        }
      }

      animationRef.current = requestAnimationFrame(renderLoop);
    };

    animationRef.current = requestAnimationFrame(renderLoop);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [options, apiKey]);

  return (
    <div className={`relative w-full h-full bg-black`}>
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 text-red-500 z-50">
          <p>{error}</p>
        </div>
      )}
      <video ref={videoRef} className="absolute top-0 left-0 opacity-0 pointer-events-none -z-10 w-1 h-1" playsInline autoPlay muted />
      <canvas ref={canvasRef} className="block w-full h-full object-cover" />

      {/* API Key Banner if missing */}
      {!apiKey && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 bg-yellow-900/80 border border-yellow-500/50 text-yellow-200 px-6 py-3 rounded-lg flex items-center gap-4 z-40 backdrop-blur-sm max-w-lg w-full">
          <Key className="w-6 h-6 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-bold mb-1">Simulated Mode Active</p>
            <p className="text-xs opacity-80 mb-2">Enter a Fal.ai API key to enable true low-latency Stable Diffusion style transfer.</p>
            <input 
              type="password" 
              placeholder="Enter fal.ai API key (sk-...)" 
              className="w-full bg-black/50 border border-yellow-500/30 rounded px-3 py-1 text-xs focus:outline-none focus:border-yellow-400"
              onChange={(e) => onApiKeyChange(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Floating Controls Container */}
      <div className="absolute bottom-32 left-1/2 transform -translate-x-1/2 flex items-center gap-8 z-40">
        <button 
          className="bg-purple-600/20 hover:bg-purple-600/40 text-purple-400 border border-purple-500/50 p-6 rounded-full backdrop-blur-md transition-all active:scale-95 group relative hover:shadow-[0_0_25px_rgba(168,85,247,0.5)]"
          title="AI Model Status"
        >
          <div className="absolute inset-0 rounded-full border border-purple-500 opacity-50 animate-ping"></div>
          <RefreshCw className={`w-8 h-8 ${isProcessing ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );
};
