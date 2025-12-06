import { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../stores/useStore';
import { sceneGenerators } from '../utils/sceneGenerators';
import type { ParticleData } from '../types';

const vertexShader = `
  attribute float alpha;
  attribute vec3 particleColor;
  attribute vec3 targetPosition;
  attribute vec3 scatterPosition;

  uniform float uTime;
  uniform float uMorphProgress;
  uniform vec3 uHandPosition;
  uniform float uHandStrength;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Lerp between target and scatter positions
    vec3 pos = mix(targetPosition, scatterPosition, uMorphProgress);

    // Add subtle movement
    float noise = sin(pos.x * 3.0 + uTime) * cos(pos.y * 3.0 + uTime * 0.7) * 0.02;
    pos += vec3(noise, noise * 0.5, noise * 0.3);

    // Hand influence - repulsion field
    if (uHandStrength > 0.0) {
      vec3 toHand = pos - uHandPosition;
      float dist = length(toHand);
      float influence = smoothstep(1.5, 0.0, dist) * uHandStrength;
      vec3 pushDir = normalize(toHand + vec3(0.001));
      pos += pushDir * influence * 0.8;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

    // Particle size - smaller particles
    float size = 2.5;
    gl_PointSize = size * (250.0 / -mvPosition.z);

    gl_Position = projectionMatrix * mvPosition;

    vColor = particleColor;
    vAlpha = alpha;
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);

    // Sharp circle with soft edge
    if (dist > 0.5) discard;

    float alpha = smoothstep(0.5, 0.3, dist) * vAlpha;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

export function ParticleSystem() {
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const [particleData, setParticleData] = useState<ParticleData | null>(null);

  const particleState = useStore((state) => state.particleState);
  const currentImageIndex = useStore((state) => state.currentImageIndex);
  const handInfluence = useStore((state) => state.handInfluence);

  // Generate scene data when index changes
  useEffect(() => {
    const sceneIndex = currentImageIndex % sceneGenerators.length;
    const { generator, name } = sceneGenerators[sceneIndex];
    console.log(`Generating scene: ${name}`);
    const data = generator();
    console.log(`Generated ${data.count} particles`);
    setParticleData(data);
  }, [currentImageIndex]);

  // Create geometry with particle data
  const geometry = useMemo(() => {
    if (!particleData) return null;

    const geo = new THREE.BufferGeometry();

    geo.setAttribute('targetPosition', new THREE.BufferAttribute(particleData.positions, 3));
    geo.setAttribute('scatterPosition', new THREE.BufferAttribute(particleData.scatterPositions, 3));

    const rgbColors = new Float32Array(particleData.count * 3);
    const alphas = new Float32Array(particleData.count);
    for (let i = 0; i < particleData.count; i++) {
      rgbColors[i * 3] = particleData.colors[i * 4];
      rgbColors[i * 3 + 1] = particleData.colors[i * 4 + 1];
      rgbColors[i * 3 + 2] = particleData.colors[i * 4 + 2];
      alphas[i] = particleData.colors[i * 4 + 3];
    }

    geo.setAttribute('particleColor', new THREE.BufferAttribute(rgbColors, 3));
    geo.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(particleData.positions.slice(), 3));

    return geo;
  }, [particleData]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMorphProgress: { value: 0 },
    uHandPosition: { value: new THREE.Vector3() },
    uHandStrength: { value: 0 },
  }), []);

  useFrame((state) => {
    if (!materialRef.current) return;

    const time = state.clock.getElapsedTime();
    materialRef.current.uniforms.uTime.value = time;

    // Smooth morph transition
    const targetMorph = particleState === 'SCATTERED' ? 1.0 : 0.0;
    materialRef.current.uniforms.uMorphProgress.value = THREE.MathUtils.lerp(
      materialRef.current.uniforms.uMorphProgress.value,
      targetMorph,
      0.05
    );

    // Update hand influence
    materialRef.current.uniforms.uHandPosition.value.set(
      handInfluence.x,
      handInfluence.y,
      handInfluence.z
    );
    materialRef.current.uniforms.uHandStrength.value = THREE.MathUtils.lerp(
      materialRef.current.uniforms.uHandStrength.value,
      handInfluence.strength,
      0.1
    );
  });

  if (!geometry) {
    return (
      <mesh>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshBasicMaterial color="#FFB6C1" wireframe />
      </mesh>
    );
  }

  return (
    <points ref={meshRef} geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
