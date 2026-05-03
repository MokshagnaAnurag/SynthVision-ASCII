import React, { useRef, useEffect, useState } from 'react';
import { AsciiOptions } from '../types';
import { getAsciiChar } from '../utils/asciiConverter';
import { playStartupSound, playScanSound, startAmbientHum, stopAmbientHum } from '../utils/soundEffects';
import { ScanEye, Camera, Copy, Video } from 'lucide-react';

interface AsciiCanvasProps {
  options: AsciiOptions;
  onCapture: (imageData: string) => void;
}

export const AsciiCanvas: React.FC<AsciiCanvasProps> = ({ options, onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null); // For processing pixels
  const prevFrameRef = useRef<Float32Array | null>(null); // Store previous frame for smoothing
  const animationRef = useRef<number>();
  const latestTextRef = useRef<string>("");
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 }, 
            facingMode: 'user' 
          },
          audio: true
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Ensure video actually plays
          await videoRef.current.play().catch(e => console.error("Play error:", e));
          
          // Play sci-fi startup sound when camera is ready
          playStartupSound();
          // Start the continuous background hum
          startAmbientHum();
          
          try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            if (AudioContextClass) {
              const audioCtx = new AudioContextClass();
              const source = audioCtx.createMediaStreamSource(stream);
              const analyser = audioCtx.createAnalyser();
              analyser.fftSize = 256;
              source.connect(analyser);
              analyserRef.current = analyser;
              dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
            }
          } catch(e) { console.warn("Audio init failed", e); }
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        setError("Unable to access camera. Please allow permissions.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      stopAmbientHum();
    };
  }, []);

  // Handle Canvas Resizing
  useEffect(() => {
    const handleResize = () => {
        if (canvasRef.current) {
            // Check parent size to avoid scrollbar issues, fallback to window
            const parent = canvasRef.current.parentElement;
            if (parent) {
                canvasRef.current.width = parent.clientWidth;
                canvasRef.current.height = parent.clientHeight;
            } else {
                canvasRef.current.width = window.innerWidth;
                canvasRef.current.height = window.innerHeight;
            }
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // Reset smoothing buffer when dimensions likely change
    prevFrameRef.current = null;
  }, [options.fontSize]);

  useEffect(() => {
    const renderLoop = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const hiddenCanvas = hiddenCanvasRef.current;
      
      // Check if video has enough data. readyState >= 2 is HAVE_CURRENT_DATA
      if (!video || !canvas || !hiddenCanvas || video.readyState < 2) {
        animationRef.current = requestAnimationFrame(renderLoop);
        return;
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      const hiddenCtx = hiddenCanvas.getContext('2d', { willReadFrequently: true });

      if (!ctx || !hiddenCtx) {
          animationRef.current = requestAnimationFrame(renderLoop);
          return;
      }

      // Audio Logic
      let audioMultiplier = 1;
      if (options.audioReactive && analyserRef.current && dataArrayRef.current) {
          analyserRef.current.getByteFrequencyData(dataArrayRef.current);
          let sum = 0;
          for(let i = 0; i < dataArrayRef.current.length; i++) {
              sum += dataArrayRef.current[i];
          }
          const avg = sum / dataArrayRef.current.length;
          audioMultiplier = 1 + (avg / 255) * 1.5; // Audio boosts brightness up to 2.5x
      }

      // Custom Text Helper
      const getChar = (b: number) => {
          if (options.density === 'custom') {
              const text = options.customText || " ";
              const idx = Math.floor((b / 255) * (text.length - 1));
              return text[Math.max(0, Math.min(text.length - 1, idx))] || " ";
          }
          return getAsciiChar(b, options.density as any);
      };

      // Determine processing resolution
      const charHeight = options.fontSize;
      const charWidth = charHeight * 0.6; // Approximation for monospace aspect ratio
      
      const cols = Math.floor(canvas.width / charWidth);
      const rows = Math.floor(canvas.height / charHeight);

      // Safety check for zero dimensions
      if (cols <= 0 || rows <= 0) {
        animationRef.current = requestAnimationFrame(renderLoop);
        return;
      }

      // Set hidden canvas size to the number of chars (cols x rows)
      if (hiddenCanvas.width !== cols || hiddenCanvas.height !== rows) {
        hiddenCanvas.width = cols;
        hiddenCanvas.height = rows;
        prevFrameRef.current = null; // Reset smoothing buffer on resize
      }

      // 1. Draw video to small hidden canvas
      // We flip horizontally for a natural mirror effect
      hiddenCtx.save();
      if (options.mirror) {
        hiddenCtx.translate(cols, 0);
        hiddenCtx.scale(-1, 1);
      }
      hiddenCtx.drawImage(video, 0, 0, cols, rows);
      hiddenCtx.restore();
      
      // 2. Get pixel data
      const frameData = hiddenCtx.getImageData(0, 0, cols, rows);
      const data = frameData.data;

      // --- TEMPORAL SMOOTHING START ---
      // Blend current frame with previous frame to reduce ASCII jitter
      const pixelCount = data.length;
      
      // Initialize buffer if needed
      if (!prevFrameRef.current || prevFrameRef.current.length !== pixelCount) {
        prevFrameRef.current = new Float32Array(pixelCount);
        for(let i=0; i<pixelCount; i++) prevFrameRef.current[i] = data[i];
      }

      const prev = prevFrameRef.current;
      // Smoothing factor: 0.0 = no smoothing, 0.9 = very slow trails. 
      // 0.75 provides a very smooth, liquid-like effect.
      const inertia = 0.75; 

      for (let i = 0; i < pixelCount; i++) {
        // Simple Low-pass filter
        // val = prev + (target - prev) * (1 - inertia)
        const target = data[i];
        const current = prev[i];
        const newValue = current + (target - current) * (1 - inertia);
        
        prev[i] = newValue;
        data[i] = newValue; // Update the view for rendering
      }
      // --- TEMPORAL SMOOTHING END ---

      // 3. Clear main canvas
      ctx.fillStyle = options.invert ? '#ffffff' : '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 4. Setup Font
      ctx.font = `${options.fontSize}px 'JetBrains Mono', monospace`;
      ctx.textBaseline = 'top';

      // 5. Build and Draw ASCII
      const contrastFactor = (259 * (options.contrast * 255 + 255)) / (255 * (259 - options.contrast * 255));

      if (options.colorMode === 'color') {
          // Full Color Mode
          let fullText = "";
          for (let y = 0; y < rows; y++) {
            let rowText = "";
            for (let x = 0; x < cols; x++) {
                const offset = (y * cols + x) * 4;
                const r = data[offset];
                const g = data[offset + 1];
                const b = data[offset + 2];
                
                // Calculate brightness
                let brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                brightness = contrastFactor * (brightness - 128) + 128;
                brightness *= options.brightness * audioMultiplier;
                brightness = Math.max(0, Math.min(255, brightness));

                const char = getChar(brightness);
                
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillText(char, x * charWidth, y * charHeight);
                rowText += char;
            }
            fullText += rowText + '\n';
          }
          latestTextRef.current = fullText;
      } else {
          // Monochromatic / Matrix / Rainbow / Custom Modes
          if (options.colorMode === 'matrix') ctx.fillStyle = '#0088ff'; // Matrix Blue
          else if (options.colorMode === 'retro') ctx.fillStyle = '#ffb000'; // Amber
          else if (options.colorMode === 'rainbow') ctx.fillStyle = `hsl(${(performance.now() / 20) % 360}, 100%, 50%)`; // Dynamic neon rainbow color
          else if (options.colorMode === 'custom') ctx.fillStyle = options.customColor || '#0088ff'; // User custom color
          else ctx.fillStyle = options.invert ? '#000000' : '#ffffff'; // BW

          let fullText = "";
          for (let y = 0; y < rows; y++) {
            let rowText = "";
            for (let x = 0; x < cols; x++) {
                const offset = (y * cols + x) * 4;
                const r = data[offset];
                const g = data[offset + 1];
                const b = data[offset + 2];
                
                let brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                brightness = contrastFactor * (brightness - 128) + 128;
                brightness *= options.brightness * audioMultiplier;
                brightness = Math.max(0, Math.min(255, brightness));

                rowText += getChar(brightness);
            }
            ctx.fillText(rowText, 0, y * charHeight);
            fullText += rowText + '\n';
          }
          latestTextRef.current = fullText;
      }

      animationRef.current = requestAnimationFrame(renderLoop);
    };

    animationRef.current = requestAnimationFrame(renderLoop);

    // Cleanup function to prevent zombie loops when options change
    return () => {
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
    };
  }, [options]);

  const handleCaptureClick = () => {
    if (canvasRef.current) {
        playScanSound();
        // We capture the visible canvas (The ASCII Art)
        const dataUrl = canvasRef.current.toDataURL('image/png');
        onCapture(dataUrl);
    }
  };

  const handleScreenshotClick = () => {
    if (canvasRef.current) {
      playScanSound();
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `cyber_ascii_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleCopyTextClick = () => {
    if (latestTextRef.current) {
      playScanSound();
      navigator.clipboard.writeText(latestTextRef.current);
    }
  };

  const handleRecordClick = () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      playScanSound();
    } else if (canvasRef.current) {
      const stream = canvasRef.current.captureStream(30);
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'video/webm' });
      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `synthvision_${Date.now()}.webm`;
        a.click();
        chunksRef.current = [];
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
      playScanSound();
    }
  };

  return (
    <div className={`relative w-full h-full ${options.invert ? 'bg-white' : 'bg-black'} ${options.crtMode ? 'crt' : ''}`}>
        {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/90 text-red-500 z-50">
                <p>{error}</p>
            </div>
        )}
        {/* Important: Video must not be display:none for textures to update in some browsers. 
            Using opacity-0 and z-index -1 keeps it in the DOM but invisible. */}
        <video 
            ref={videoRef} 
            className="absolute top-0 left-0 opacity-0 pointer-events-none -z-10 w-1 h-1" 
            playsInline 
            autoPlay 
            muted 
        />
        <canvas ref={hiddenCanvasRef} className="hidden" />
        <canvas ref={canvasRef} className="block w-full h-full" />
        
        {/* Floating Controls Container */}
        <div className={`absolute bottom-8 left-1/2 transform -translate-x-1/2 flex items-center gap-4 z-40 ${options.invert ? 'bg-white/80 border-blue-500/30 shadow-blue-500/10' : 'bg-black/60 border-blue-500/30 shadow-blue-900/20'} backdrop-blur-xl border px-6 py-3 rounded-full shadow-2xl transition-colors`}>
            {/* Record Video Button */}
            <button 
                onClick={handleRecordClick}
                className={`${isRecording ? 'bg-red-500/20 text-red-400 border-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'bg-transparent hover:bg-blue-500/20 text-blue-500 border-transparent hover:border-blue-500/50 hover:scale-105'} border p-3 rounded-full transition-all active:scale-95`}
                title={isRecording ? "Stop Recording" : "Record Video"}
            >
                <Video className="w-5 h-5" />
            </button>

            {/* Screenshot Button */}
            <button 
                onClick={handleScreenshotClick}
                className="bg-transparent hover:bg-blue-500/20 text-blue-500 border border-transparent hover:border-blue-500/50 p-3 rounded-full transition-all active:scale-95 hover:scale-105"
                title="Save Snapshot"
            >
                <Camera className="w-5 h-5" />
            </button>

            {/* Scan & Analyze Button (Primary) */}
            <button 
                onClick={handleCaptureClick}
                className="bg-blue-500 text-black hover:bg-blue-400 border border-blue-500 p-4 mx-2 rounded-full transition-all active:scale-95 group relative hover:shadow-[0_0_20px_rgba(59,130,246,0.6)]"
                title="Scan & Analyze"
            >
                <div className="absolute inset-0 rounded-full border-2 border-blue-400 opacity-0 group-hover:opacity-100 group-hover:animate-ping"></div>
                <ScanEye className="w-7 h-7" />
            </button>

            {/* Copy ASCII Text Button */}
            <button 
                onClick={handleCopyTextClick}
                className="bg-transparent hover:bg-blue-500/20 text-blue-500 border border-transparent hover:border-blue-500/50 p-3 rounded-full transition-all active:scale-95 hover:scale-105"
                title="Copy ASCII to Clipboard"
            >
                <Copy className="w-5 h-5" />
            </button>
        </div>
    </div>
  );
};