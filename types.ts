export interface AsciiOptions {
  appMode: 'ascii' | 'ai-style';
  fontSize: number;
  brightness: number;
  contrast: number;
  colorMode: 'matrix' | 'bw' | 'color' | 'retro' | 'rainbow' | 'custom';
  customColor: string;
  density: 'simple' | 'complex' | 'binary' | 'blocks' | 'custom';
  customText: string;
  resolution: number; // Downscaling factor (0.1 - 1.0)
  mirror: boolean;
  invert: boolean;
  crtMode: boolean;
  audioReactive: boolean;
  aiStyle: 'cyberpunk' | 'anime' | 'claymation';
  aiStrength: number; // 0.1 to 1.0
}

export interface AnalysisResult {
  description: string;
  tags: string[];
  threatLevel: string;
}

export const DENSITY_MAPS = {
  simple: " .:-=+*#%#",
  // User requested characters <.!#$%^&*, sorted by visual density for smoothness
  // Original order was keyboard layout which causes flickering
  complex: " .^!*<&%$##", 
  binary: " 01",
  blocks: " ░▒▓█",
};