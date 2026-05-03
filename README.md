# SynthVision ASCII

SynthVision ASCII is a real-time, browser-based webcam-to-ASCII art converter with a cyberpunk aesthetic. It transforms your live video feed into interactive ASCII representations using customizable character sets, color modes, and image adjustments.

## Features

- **Real-Time ASCII Conversion**: Instantly converts webcam feed into ASCII characters.
- **Dynamic Adjustments**: Tweak font size, contrast, and brightness on the fly.
- **Multiple Color Modes**: Choose from Matrix Blue, Retro Amber, Black & White, or Full Color.
- **Custom Density Maps**: Select different character sets (Simple, Complex, Binary, Blocks) for varied visual textures.
- **FX Toggles**:
  - **Mirror**: Flip the camera feed horizontally.
  - **Invert**: Swap black and white backgrounds for a clean, light-mode aesthetic.
- **Neural Analysis**: Capture a snapshot and use Gemini AI to analyze the visual content.
- **Export & Share**: 
  - Save your ASCII art as a PNG image.
  - Copy the raw ASCII text directly to your clipboard.

## Tech Stack

- **React 19**
- **Vite**
- **Tailwind CSS**
- **Lucide React** (Icons)
- **Google Gemini API** (For Neural Analysis)

## Setup and Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the local URL provided by Vite (usually `http://localhost:3000`).

## Usage

- Allow camera permissions when prompted.
- Use the Control Panel at the bottom to adjust the visual settings to your liking.
- Click the **Camera** icon to download a PNG snapshot.
- Click the **Scan Eye** icon to trigger the Neural Analysis.
- Click the **Copy** icon to copy the raw text to your clipboard.
