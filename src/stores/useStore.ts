import { create } from 'zustand';
import type { ParticleState, GestureState, AmbienceConfig } from '../types';

interface AppState {
  // Particle State Machine
  particleState: ParticleState;
  setParticleState: (state: ParticleState) => void;

  // Scene Management
  currentImageIndex: number;
  totalImages: number;
  imagePaths: string[];
  nextImage: () => void;
  prevImage: () => void;
  setImageIndex: (index: number) => void;

  // Gesture State
  gesture: GestureState;
  setGesture: (gesture: Partial<GestureState>) => void;

  // Ambience Configuration
  ambience: AmbienceConfig;
  setAmbience: (config: Partial<AmbienceConfig>) => void;

  // Transition State
  isTransitioning: boolean;
  setTransitioning: (value: boolean) => void;

  // Hand influence for particle disturbance
  handInfluence: { x: number; y: number; z: number; strength: number };
  setHandInfluence: (influence: { x: number; y: number; z: number; strength: number }) => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Particle State - starts in SCATTERED (exploded state)
  particleState: 'SCATTERED',
  setParticleState: (state) => set({ particleState: state }),

  // Scene Management
  currentImageIndex: 0,
  totalImages: 2,
  imagePaths: ['YIMENG', 'Pink Flowers'],

  nextImage: () => {
    const { currentImageIndex, totalImages, isTransitioning } = get();
    if (isTransitioning) return;
    set({
      currentImageIndex: (currentImageIndex + 1) % totalImages,
    });
  },

  prevImage: () => {
    const { currentImageIndex, totalImages, isTransitioning } = get();
    if (isTransitioning) return;
    set({
      currentImageIndex: (currentImageIndex - 1 + totalImages) % totalImages,
    });
  },

  setImageIndex: (index) => set({ currentImageIndex: index }),

  // Gesture State
  gesture: {
    isDetected: false,
    position: { x: 0, y: 0, z: 0, velocity: { x: 0, y: 0, z: 0 } },
    gestureType: 'idle',
  },
  setGesture: (gesture) => set((state) => ({
    gesture: { ...state.gesture, ...gesture }
  })),

  // Ambience - Millennial Pink & Creamy Yellow as default
  ambience: {
    primaryColor: '#FFB6C1', // Millennial Pink
    secondaryColor: '#FFFDD0', // Creamy Yellow
    bloomIntensity: 0.3,
    chromaticAberration: 0.001,
  },
  setAmbience: (config) => set((state) => ({
    ambience: { ...state.ambience, ...config }
  })),

  // Transition
  isTransitioning: false,
  setTransitioning: (value) => set({ isTransitioning: value }),

  // Hand Influence
  handInfluence: { x: 0, y: 0, z: 0, strength: 0 },
  setHandInfluence: (influence) => set({ handInfluence: influence }),
}));
