import type { ParticleData } from '../types';

// Maximum particles for performance (adjust based on device capability)
const MAX_PARTICLES = 50000;
const SAMPLE_RATE_DEFAULT = 4; // Sample every 4th pixel by default

export async function loadImageAsParticles(
  imagePath: string,
  sampleRate: number = SAMPLE_RATE_DEFAULT
): Promise<ParticleData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      // Scale image if too large
      let width = img.width;
      let height = img.height;
      const maxDim = 800;

      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.floor(width * scale);
        height = Math.floor(height * scale);
      }

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height);
      const pixels = imageData.data;

      // Calculate actual sample rate to stay under MAX_PARTICLES
      const totalPixels = Math.floor(width / sampleRate) * Math.floor(height / sampleRate);
      let actualSampleRate = sampleRate;

      if (totalPixels > MAX_PARTICLES) {
        actualSampleRate = Math.ceil(Math.sqrt((width * height) / MAX_PARTICLES));
      }

      const positions: number[] = [];
      const colors: number[] = [];
      const scatterPositions: number[] = [];

      // Center offset for positioning
      const centerX = width / 2;
      const centerY = height / 2;
      const scale = 0.01; // Scale factor for 3D space

      for (let y = 0; y < height; y += actualSampleRate) {
        for (let x = 0; x < width; x += actualSampleRate) {
          const i = (y * width + x) * 4;
          const r = pixels[i] / 255;
          const g = pixels[i + 1] / 255;
          const b = pixels[i + 2] / 255;
          const a = pixels[i + 3] / 255;

          // Skip transparent pixels
          if (a < 0.1) continue;

          // Skip very dark pixels (optional - keeps particle count manageable)
          const brightness = (r + g + b) / 3;
          if (brightness < 0.05) continue;

          // Target position (image formation)
          positions.push(
            (x - centerX) * scale,
            (centerY - y) * scale, // Flip Y
            0
          );

          // Colors with slight alpha variation based on brightness
          colors.push(r, g, b, 0.8 + brightness * 0.2);

          // Scatter position (random sphere distribution)
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const radius = 3 + Math.random() * 5; // Sphere radius 3-8

          scatterPositions.push(
            radius * Math.sin(phi) * Math.cos(theta),
            radius * Math.sin(phi) * Math.sin(theta),
            radius * Math.cos(phi)
          );
        }
      }

      const count = positions.length / 3;
      console.log(`Loaded ${count} particles from ${imagePath}`);

      resolve({
        positions: new Float32Array(positions),
        colors: new Float32Array(colors),
        scatterPositions: new Float32Array(scatterPositions),
        count,
      });
    };

    img.onerror = () => {
      reject(new Error(`Failed to load image: ${imagePath}`));
    };

    img.src = imagePath;
  });
}

// Generate noise for breathing effect
export function generateNoise(
  time: number,
  x: number,
  y: number,
  z: number,
  scale: number = 0.5
): number {
  // Simple 3D noise approximation
  const n = Math.sin(x * 1.5 + time) *
            Math.cos(y * 1.5 + time * 0.7) *
            Math.sin(z * 1.5 + time * 0.5);
  return n * scale * 0.02;
}
