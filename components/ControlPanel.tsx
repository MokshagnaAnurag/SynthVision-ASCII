import React from 'react';
import { AsciiOptions, DENSITY_MAPS } from '../types';
import { Sliders, Monitor, Type, Palette, FlipHorizontal, SunMedium, Tv, AudioWaveform, X } from 'lucide-react';
import { playButtonSound } from '../utils/soundEffects';

interface ControlPanelProps {
  options: AsciiOptions;
  setOptions: React.Dispatch<React.SetStateAction<AsciiOptions>>;
  isOpen: boolean;
  onClose: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ options, setOptions, isOpen, onClose }) => {
  const handleChange = (key: keyof AsciiOptions, value: any) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleModeChange = (key: keyof AsciiOptions, value: any) => {
      playButtonSound();
      handleChange(key, value);
  }

  return (
    <div 
      className={`fixed top-0 right-0 h-full w-80 bg-black/70 backdrop-blur-xl border-l border-blue-500/20 shadow-2xl shadow-blue-900/20 transform transition-transform duration-300 ease-in-out z-50 overflow-y-auto ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
    >
      <div className="p-6 flex flex-col gap-8 text-blue-400 font-mono text-sm">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-blue-500/30 pb-4">
          <h2 className="text-lg font-bold tracking-widest text-blue-500">TUNE.SYS</h2>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-blue-900/50 rounded transition-colors text-blue-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* --- DISPLAY SETTINGS --- */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-blue-500/80 uppercase text-xs tracking-widest">
             <Monitor className="w-4 h-4" />
             <h3>Display</h3>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <label>FONT SIZE</label>
              <span>{options.fontSize}px</span>
            </div>
            <input 
              type="range" min="6" max="24" value={options.fontSize} 
              onChange={(e) => handleChange('fontSize', Number(e.target.value))}
              className="accent-blue-500 h-1 bg-blue-900/50 rounded-lg appearance-none cursor-pointer w-full"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <label>GAIN</label>
              <span>{options.brightness.toFixed(1)}</span>
            </div>
            <input 
              type="range" min="0.5" max="2.0" step="0.1" value={options.brightness} 
              onChange={(e) => handleChange('brightness', Number(e.target.value))}
              className="accent-blue-500 h-1 bg-blue-900/50 rounded-lg appearance-none cursor-pointer w-full"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs">
              <label>CONTRAST</label>
              <span>{options.contrast.toFixed(1)}</span>
            </div>
            <input 
              type="range" min="0.5" max="3.0" step="0.1" value={options.contrast} 
              onChange={(e) => handleChange('contrast', Number(e.target.value))}
              className="accent-blue-500 h-1 bg-blue-900/50 rounded-lg appearance-none cursor-pointer w-full"
            />
          </div>
        </div>

        {/* --- AESTHETICS --- */}
        <div className="space-y-6 pt-4 border-t border-blue-500/20">
          <div className="flex items-center gap-2 text-blue-500/80 uppercase text-xs tracking-widest">
             <Palette className="w-4 h-4" />
             <h3>Aesthetics</h3>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs">COLOR MODE</label>
            <div className="grid grid-cols-2 gap-2">
                {(['matrix', 'bw', 'retro', 'color', 'rainbow', 'custom'] as const).map(mode => (
                    <button
                        key={mode}
                        onClick={() => handleModeChange('colorMode', mode)}
                        className={`py-2 px-1 border rounded-md text-xs uppercase transition-all ${options.colorMode === mode ? 'bg-blue-500 text-black border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-black/40 border-blue-900 hover:border-blue-500 text-blue-500'}`}
                    >
                        {mode}
                    </button>
                ))}
            </div>
            {options.colorMode === 'custom' && (
                <div className="flex items-center gap-3 mt-2 bg-black/40 border border-blue-900 p-2 rounded-md">
                    <label className="text-xs text-blue-500/80">PICK COLOR:</label>
                    <input 
                        type="color" 
                        value={options.customColor}
                        onChange={(e) => handleChange('customColor', e.target.value)}
                        className="bg-transparent w-8 h-8 cursor-pointer rounded overflow-hidden"
                    />
                </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs">CHARSET DENSITY</label>
            <div className="grid grid-cols-2 gap-2">
                {([...Object.keys(DENSITY_MAPS), 'custom'] as Array<AsciiOptions['density']>).map(mode => (
                    <button
                        key={mode}
                        onClick={() => handleModeChange('density', mode)}
                        className={`py-2 px-1 border rounded-md text-xs uppercase transition-all ${options.density === mode ? 'bg-blue-500 text-black border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-black/40 border-blue-900 hover:border-blue-500 text-blue-500'}`}
                    >
                        {mode}
                    </button>
                ))}
            </div>
            {options.density === 'custom' && (
                <input 
                    type="text" 
                    value={options.customText} 
                    onChange={(e) => handleChange('customText', e.target.value || " ")}
                    className="mt-2 bg-black/60 border border-blue-500/50 rounded-md text-blue-400 text-sm p-2 outline-none w-full uppercase focus:border-blue-400 transition-colors"
                    placeholder="ENTER TEXT"
                    maxLength={30}
                />
            )}
          </div>
        </div>

        {/* --- FX TOGGLES --- */}
        <div className="space-y-4 pt-4 border-t border-blue-500/20">
          <div className="flex items-center gap-2 text-blue-500/80 uppercase text-xs tracking-widest">
             <Sliders className="w-4 h-4" />
             <h3>FX Modifiers</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
              <button
                  onClick={() => handleModeChange('mirror', !options.mirror)}
                  className={`flex flex-col items-center gap-2 p-3 border rounded-lg transition-all ${options.mirror ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-black/40 border-blue-900 text-blue-600 hover:border-blue-700'}`}
              >
                  <FlipHorizontal className="w-5 h-5" />
                  <span className="text-[10px] uppercase">Mirror</span>
              </button>
              <button
                  onClick={() => handleModeChange('invert', !options.invert)}
                  className={`flex flex-col items-center gap-2 p-3 border rounded-lg transition-all ${options.invert ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-black/40 border-blue-900 text-blue-600 hover:border-blue-700'}`}
              >
                  <SunMedium className="w-5 h-5" />
                  <span className="text-[10px] uppercase">Invert</span>
              </button>
              <button
                  onClick={() => handleModeChange('crtMode', !options.crtMode)}
                  className={`flex flex-col items-center gap-2 p-3 border rounded-lg transition-all ${options.crtMode ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-black/40 border-blue-900 text-blue-600 hover:border-blue-700'}`}
              >
                  <Tv className="w-5 h-5" />
                  <span className="text-[10px] uppercase">CRT</span>
              </button>
              <button
                  onClick={() => handleModeChange('audioReactive', !options.audioReactive)}
                  className={`flex flex-col items-center gap-2 p-3 border rounded-lg transition-all ${options.audioReactive ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-black/40 border-blue-900 text-blue-600 hover:border-blue-700'}`}
              >
                  <AudioWaveform className="w-5 h-5" />
                  <span className="text-[10px] uppercase">Audio</span>
              </button>
          </div>
        </div>

      </div>
    </div>
  );
};