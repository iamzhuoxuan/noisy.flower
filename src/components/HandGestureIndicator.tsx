import { useStore } from '../stores/useStore';
import './HandGestureIndicator.css';

export function HandGestureIndicator() {
  const { gesture } = useStore();

  return (
    <div className="gesture-indicator">
      <div className={`status ${gesture.isDetected ? 'active' : ''}`}>
        <span className="dot"></span>
        <span className="text">
          {gesture.isDetected ? 'Hand Detected' : 'Show your hand'}
        </span>
      </div>
      {gesture.isDetected && gesture.gestureType !== 'idle' && (
        <div className="gesture-type">
          {gesture.gestureType === 'hover' && '✋ Hovering'}
          {gesture.gestureType === 'swipe_left' && '👈 Swipe Left'}
          {gesture.gestureType === 'swipe_right' && '👉 Swipe Right'}
        </div>
      )}
    </div>
  );
}
