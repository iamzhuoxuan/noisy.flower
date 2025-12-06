// Particle System Types
export type ParticleState = 'MORPH_TARGET' | 'SCATTERED';

export interface ParticleData {
  positions: Float32Array;
  colors: Float32Array;
  scatterPositions: Float32Array;
  count: number;
}

export interface ImageData {
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
}

// Hand Gesture Types
export interface HandPosition {
  x: number;
  y: number;
  z: number;
  velocity: { x: number; y: number; z: number };
}

export interface GestureState {
  isDetected: boolean;
  position: HandPosition;
  gestureType: 'idle' | 'hover' | 'swipe_left' | 'swipe_right';
}

// Scene Types
export interface SceneConfig {
  currentImage: number;
  totalImages: number;
  imagePaths: string[];
}

// Ambience Types
export interface AmbienceConfig {
  primaryColor: string;
  secondaryColor: string;
  bloomIntensity: number;
  chromaticAberration: number;
}
