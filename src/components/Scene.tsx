import { Suspense, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { ParticleSystem } from './ParticleSystem';
import { PostProcessing } from './PostProcessing';
import { SceneIndicator } from './SceneIndicator';
import { HandTracker } from './HandTracker';
import { useStore } from '../stores/useStore';
import './Scene.css';

function LoadingFallback() {
  return (
    <mesh>
      <sphereGeometry args={[0.5, 32, 32]} />
      <meshBasicMaterial color="#FFB6C1" wireframe />
    </mesh>
  );
}

function SceneContent() {
  return (
    <>
      <Suspense fallback={<LoadingFallback />}>
        <ParticleSystem />
      </Suspense>

      <PostProcessing />

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={2}
        maxDistance={20}
        autoRotate={false}
        dampingFactor={0.05}
        enableDamping
      />

      <PerspectiveCamera
        makeDefault
        position={[0, 0, 6]}
        fov={50}
        near={0.1}
        far={100}
      />
    </>
  );
}

export function Scene() {
  const nextImage = useStore((state) => state.nextImage);
  const prevImage = useStore((state) => state.prevImage);
  const setParticleState = useStore((state) => state.setParticleState);
  const setTransitioning = useStore((state) => state.setTransitioning);
  const isTransitioning = useStore((state) => state.isTransitioning);

  // 键盘导航（仅保留键盘操作，手势操作由 HandTracker 处理）
  const handleNavigation = useCallback((direction: 'next' | 'prev') => {
    if (isTransitioning) return;

    setParticleState('SCATTERED');
    setTransitioning(true);

    setTimeout(() => {
      if (direction === 'next') {
        nextImage();
      } else {
        prevImage();
      }
      setTimeout(() => {
        setTransitioning(false);
      }, 800);
    }, 600);
  }, [isTransitioning, nextImage, prevImage, setParticleState, setTransitioning]);

  // 键盘事件
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd') {
        handleNavigation('next');
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        handleNavigation('prev');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNavigation]);

  return (
    <div className="scene-container">

      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#0a0a0f']} />
        <fog attach="fog" args={['#0a0a0f', 10, 30]} />
        <SceneContent />
      </Canvas>

      <SceneIndicator />
      <HandTracker />
    </div>
  );
}
