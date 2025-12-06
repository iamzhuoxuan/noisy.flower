import { useRef, useCallback } from 'react';
import { useStore } from '../stores/useStore';

const SWIPE_VELOCITY_THRESHOLD = 0.15;

interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

interface HandResults {
  multiHandLandmarks?: HandLandmark[][];
}

export function useHandGesture() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const handsRef = useRef<unknown | null>(null);
  const cameraRef = useRef<unknown | null>(null);
  const lastPositionRef = useRef<{ x: number; y: number; z: number; time: number } | null>(null);
  const swipeCooldownRef = useRef(false);
  const isInitializedRef = useRef(false);

  const { setGesture, setHandInfluence, nextImage, prevImage, setParticleState, setTransitioning } = useStore();

  const onResults = useCallback((results: HandResults) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];
      const palm = landmarks[9];

      const x = (palm.x - 0.5) * 2;
      const y = -(palm.y - 0.5) * 2;
      const z = -palm.z * 2;

      const now = performance.now();

      let velocity = { x: 0, y: 0, z: 0 };
      if (lastPositionRef.current) {
        const dt = (now - lastPositionRef.current.time) / 1000;
        if (dt > 0) {
          velocity = {
            x: (x - lastPositionRef.current.x) / dt,
            y: (y - lastPositionRef.current.y) / dt,
            z: (z - lastPositionRef.current.z) / dt,
          };
        }
      }

      lastPositionRef.current = { x, y, z, time: now };

      const mappedPosition = {
        x: x * 4,
        y: y * 3,
        z: z * 2 + 2,
      };

      const horizontalVelocity = velocity.x;
      let gestureType: 'idle' | 'hover' | 'swipe_left' | 'swipe_right' = 'hover';

      if (!swipeCooldownRef.current) {
        if (horizontalVelocity > SWIPE_VELOCITY_THRESHOLD) {
          gestureType = 'swipe_right';
          swipeCooldownRef.current = true;

          setParticleState('SCATTERED');
          setTransitioning(true);

          setTimeout(() => {
            prevImage();
            setTimeout(() => {
              setParticleState('MORPH_TARGET');
              setTransitioning(false);
            }, 800);
          }, 600);

          setTimeout(() => {
            swipeCooldownRef.current = false;
          }, 2000);
        } else if (horizontalVelocity < -SWIPE_VELOCITY_THRESHOLD) {
          gestureType = 'swipe_left';
          swipeCooldownRef.current = true;

          setParticleState('SCATTERED');
          setTransitioning(true);

          setTimeout(() => {
            nextImage();
            setTimeout(() => {
              setParticleState('MORPH_TARGET');
              setTransitioning(false);
            }, 800);
          }, 600);

          setTimeout(() => {
            swipeCooldownRef.current = false;
          }, 2000);
        }
      }

      setGesture({
        isDetected: true,
        position: { ...mappedPosition, velocity },
        gestureType,
      });

      const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
      const influenceStrength = Math.min(speed * 0.5, 1.0);

      setHandInfluence({
        ...mappedPosition,
        strength: influenceStrength > 0.1 ? influenceStrength : 0.3,
      });
    } else {
      setGesture({
        isDetected: false,
        gestureType: 'idle',
      });
      setHandInfluence({ x: 0, y: 0, z: 0, strength: 0 });
      lastPositionRef.current = null;
    }
  }, [setGesture, setHandInfluence, nextImage, prevImage, setParticleState, setTransitioning]);

  const initializeHands = useCallback(async () => {
    if (isInitializedRef.current || handsRef.current) return;
    isInitializedRef.current = true;

    try {
      // Dynamically import MediaPipe to handle errors gracefully
      const { Hands } = await import('@mediapipe/hands');
      const { Camera } = await import('@mediapipe/camera_utils');

      const video = document.createElement('video');
      video.style.display = 'none';
      document.body.appendChild(video);
      videoRef.current = video;

      const hands = new Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`;
        },
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      hands.onResults(onResults);
      handsRef.current = hands;

      const camera = new Camera(video, {
        onFrame: async () => {
          if (handsRef.current && videoRef.current) {
            await (handsRef.current as { send: (opts: { image: HTMLVideoElement }) => Promise<void> }).send({ image: videoRef.current });
          }
        },
        width: 640,
        height: 480,
      });

      cameraRef.current = camera;
      await camera.start();

      console.log('Hand gesture tracking initialized');
    } catch (error) {
      console.warn('Hand gesture tracking failed to initialize:', error);
      console.log('Falling back to keyboard/mouse navigation');
    }
  }, [onResults]);

  const cleanup = useCallback(() => {
    if (cameraRef.current) {
      (cameraRef.current as { stop: () => void }).stop();
      cameraRef.current = null;
    }
    if (handsRef.current) {
      (handsRef.current as { close: () => void }).close();
      handsRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.remove();
      videoRef.current = null;
    }
    isInitializedRef.current = false;
  }, []);

  return { initializeHands, cleanup };
}
