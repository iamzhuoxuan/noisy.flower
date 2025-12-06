import { useStore } from '../stores/useStore';
import { sceneGenerators } from '../utils/sceneGenerators';
import './SceneIndicator.css';

export function SceneIndicator() {
  const currentImageIndex = useStore((state) => state.currentImageIndex);
  const particleState = useStore((state) => state.particleState);

  const currentScene = sceneGenerators[currentImageIndex % sceneGenerators.length];

  return (
    <div className="scene-indicator">
      <div className={`scene-name ${particleState === 'SCATTERED' ? 'transitioning' : ''}`}>
        {currentScene.name}
      </div>
      <div className="scene-dots">
        {sceneGenerators.map((_, index) => (
          <div
            key={index}
            className={`dot ${index === currentImageIndex % sceneGenerators.length ? 'active' : ''}`}
          />
        ))}
      </div>
      <div className="scene-hint">
        {particleState === 'SCATTERED' ? 'Transitioning...' : 'Press ← → to switch'}
      </div>
    </div>
  );
}
