import { useEffect, useRef, useState } from 'react';
import { useStore } from '../stores/useStore';
import './HandTracker.css';

// ============ 配置参数 ============
// 虚拟按钮区域 - 基于位置触发
const TRIGGER_ZONE = 0.22;       // 触发区域：屏幕两侧各22%（更宽）
const HOVER_TIME = 350;          // 悬停触发时间 (毫秒)（更快）
const COOL_DOWN = 800;           // 两次触发之间的冷却时间
const SMOOTHING_FACTOR = 0.5;    // 坐标平滑系数 (0-1, 越大越灵敏)

interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

// 触发区域状态
interface ZoneState {
  zone: 'left' | 'right' | 'center';
  enterTime: number;
  lastTriggerTime: number;
  smoothX: number;
  progress: number; // 0-1 触发进度
}

// 计算两点之间的2D距离（忽略z轴，更稳定）
function getDistance2D(p1: HandLandmark, p2: HandLandmark): number {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) +
    Math.pow(p1.y - p2.y, 2)
  );
}

// 检测手势是否合起（握拳）
// 使用更可靠的方法：检测指尖到手腕的距离 vs 指根到手腕的距离
function isHandClosed(landmarks: HandLandmark[]): boolean {
  const wrist = landmarks[0];

  // 指尖
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  // 指根 (MCP关节)
  const indexMCP = landmarks[5];
  const middleMCP = landmarks[9];
  const ringMCP = landmarks[13];
  const pinkyMCP = landmarks[17];

  // 计算指尖到手腕的距离
  const tipDistances = [
    getDistance2D(indexTip, wrist),
    getDistance2D(middleTip, wrist),
    getDistance2D(ringTip, wrist),
    getDistance2D(pinkyTip, wrist),
  ];

  // 计算指根到手腕的距离
  const mcpDistances = [
    getDistance2D(indexMCP, wrist),
    getDistance2D(middleMCP, wrist),
    getDistance2D(ringMCP, wrist),
    getDistance2D(pinkyMCP, wrist),
  ];

  // 如果指尖比指根更靠近手腕，说明手指弯曲了（握拳）
  let closedFingers = 0;
  for (let i = 0; i < 4; i++) {
    // 指尖距离小于指根距离的1.3倍，认为手指弯曲
    if (tipDistances[i] < mcpDistances[i] * 1.3) {
      closedFingers++;
    }
  }

  // 至少3根手指弯曲才算握拳
  return closedFingers >= 3;
}

// 线性插值平滑
function lerp(current: number, target: number, factor: number): number {
  return current + (target - current) * factor;
}

export function HandTracker() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [handDetected, setHandDetected] = useState(false);
  const [gestureText, setGestureText] = useState('');
  const [isHandClosedState, setIsHandClosedState] = useState(false);

  // 触发区域状态
  const [activeZone, setActiveZone] = useState<'left' | 'right' | 'center'>('center');
  const [zoneProgress, setZoneProgress] = useState(0); // 0-1 触发进度

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const handsRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);

  // 区域触发状态
  const zoneStateRef = useRef<ZoneState>({
    zone: 'center',
    enterTime: 0,
    lastTriggerTime: 0,
    smoothX: 0.5,
    progress: 0,
  });

  const handClosedRef = useRef(false);
  const morphCooldownRef = useRef(false);

  const setHandInfluence = useStore((state) => state.setHandInfluence);
  const nextImage = useStore((state) => state.nextImage);
  const prevImage = useStore((state) => state.prevImage);
  const setParticleState = useStore((state) => state.setParticleState);
  const setTransitioning = useStore((state) => state.setTransitioning);
  const isTransitioning = useStore((state) => state.isTransitioning);
  const particleState = useStore((state) => state.particleState);

  // 手势合起时聚合粒子
  const handleHandClose = () => {
    if (morphCooldownRef.current || isTransitioning) return;
    if (particleState === 'MORPH_TARGET') return; // 已经是聚合状态

    morphCooldownRef.current = true;
    setGestureText('Gathering...');
    setParticleState('MORPH_TARGET');

    setTimeout(() => {
      setGestureText('');
      morphCooldownRef.current = false;
    }, 1000);
  };

  // 手势张开时散开粒子
  const handleHandOpen = () => {
    if (morphCooldownRef.current || isTransitioning) return;
    if (particleState === 'SCATTERED') return; // 已经是散开状态

    morphCooldownRef.current = true;
    setGestureText('Releasing...');
    setParticleState('SCATTERED');

    setTimeout(() => {
      setGestureText('');
      morphCooldownRef.current = false;
    }, 1000);
  };

  // 触发切换动作
  const handleZoneTrigger = (zone: 'left' | 'right') => {
    if (isTransitioning) return;

    setGestureText(zone === 'right' ? 'Next →' : '← Prev');
    setZoneProgress(0);

    setParticleState('SCATTERED');
    setTransitioning(true);

    setTimeout(() => {
      // 右侧区域 = 下一个场景，左侧区域 = 上一个场景
      if (zone === 'right') {
        nextImage();
      } else {
        prevImage();
      }
      setTimeout(() => {
        setTransitioning(false);
        setGestureText('');
      }, 800);
    }, 600);
  };

  // 虚拟按钮区域检测
  const detectZone = (rawX: number, isClosed: boolean) => {
    const now = Date.now();
    const state = zoneStateRef.current;

    // 冷却时间检查
    if (now - state.lastTriggerTime < COOL_DOWN) {
      setActiveZone('center');
      setZoneProgress(0);
      return;
    }

    // 手合起时不检测区域触发
    if (isClosed) {
      state.zone = 'center';
      state.enterTime = 0;
      setActiveZone('center');
      setZoneProgress(0);
      return;
    }

    // 平滑坐标
    state.smoothX = lerp(state.smoothX, rawX, SMOOTHING_FACTOR);
    const x = state.smoothX;

    // 判断当前所在区域
    // 注意：MediaPipe 镜像模式，x小 = 用户右手在右边，x大 = 用户右手在左边
    let currentZone: 'left' | 'right' | 'center' = 'center';
    if (x < TRIGGER_ZONE) {
      currentZone = 'right'; // 镜像：x小 = 屏幕右侧 = 下一个
    } else if (x > 1 - TRIGGER_ZONE) {
      currentZone = 'left';  // 镜像：x大 = 屏幕左侧 = 上一个
    }

    // 区域变化检测
    if (currentZone !== state.zone) {
      state.zone = currentZone;
      state.enterTime = currentZone !== 'center' ? now : 0;
      state.progress = 0;
    }

    setActiveZone(currentZone);

    // 在触发区域内，计算悬停进度
    if (currentZone !== 'center' && state.enterTime > 0) {
      const hoverDuration = now - state.enterTime;
      const progress = Math.min(hoverDuration / HOVER_TIME, 1);
      state.progress = progress;
      setZoneProgress(progress);

      // 达到触发时间
      if (hoverDuration >= HOVER_TIME) {
        handleZoneTrigger(currentZone);
        state.lastTriggerTime = now;
        state.zone = 'center';
        state.enterTime = 0;
        state.progress = 0;
        setActiveZone('center');
        setZoneProgress(0);
      }
    } else {
      setZoneProgress(0);
    }
  };

  const processResults = (results: { multiHandLandmarks?: HandLandmark[][] }) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      setHandDetected(true);
      const landmarks = results.multiHandLandmarks[0];

      // 使用手腕位置(0)更稳定地追踪
      const wrist = landmarks[0];
      const palm = landmarks[9];

      // 检测手势合起/张开
      const closed = isHandClosed(landmarks);
      setIsHandClosedState(closed);

      if (closed && !handClosedRef.current) {
        handClosedRef.current = true;
        handleHandClose();
      } else if (!closed && handClosedRef.current) {
        handClosedRef.current = false;
        handleHandOpen();
      }

      // 区域触发检测 (使用手腕的原始坐标 0-1)
      detectZone(wrist.x, closed);

      // Map to 3D space for particle influence
      const mappedX = (palm.x - 0.5) * 2 * 4;
      const mappedY = -(palm.y - 0.5) * 2 * 3;
      const mappedZ = 2;

      // 粒子扰动强度 - 在触发区域时增强
      const strength = zoneStateRef.current.zone !== 'center' ? 0.5 + zoneStateRef.current.progress * 0.5 : 0.2;

      setHandInfluence({ x: mappedX, y: mappedY, z: mappedZ, strength });
    } else {
      setHandDetected(false);
      setIsHandClosedState(false);
      setActiveZone('center');
      setZoneProgress(0);
      zoneStateRef.current.zone = 'center';
      zoneStateRef.current.enterTime = 0;
      setHandInfluence({ x: 0, y: 0, z: 0, strength: 0 });
    }
  };

  const startTracking = async () => {
    if (handsRef.current) return;
    setIsLoading(true);

    try {
      // Dynamic import
      const { Hands } = await import('@mediapipe/hands');
      const { Camera } = await import('@mediapipe/camera_utils');

      const video = document.createElement('video');
      video.style.cssText = 'position:fixed;bottom:10px;right:10px;width:160px;height:120px;border-radius:8px;opacity:0.7;z-index:1000;transform:scaleX(-1);';
      document.body.appendChild(video);
      videoRef.current = video;

      const hands = new Hands({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`,
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,           // 提高模型复杂度，更准确
        minDetectionConfidence: 0.5,  // 降低检测置信度，更容易检测
        minTrackingConfidence: 0.4,   // 降低追踪置信度，更稳定
      });

      hands.onResults(processResults);
      handsRef.current = hands;

      const camera = new Camera(video, {
        onFrame: async () => {
          if (handsRef.current && videoRef.current) {
            try {
              await handsRef.current.send({ image: videoRef.current });
            } catch (e) {
              // Ignore frame errors
            }
          }
        },
        width: 640,
        height: 480,
      });

      cameraRef.current = camera;
      await camera.start();
      setIsEnabled(true);
    } catch (error) {
      console.error('Failed to start hand tracking:', error);
      alert('Failed to start hand tracking. Please check camera permissions.');
    }
    setIsLoading(false);
  };

  const stopTracking = () => {
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
    }
    if (handsRef.current) {
      handsRef.current.close();
      handsRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.remove();
      videoRef.current = null;
    }
    setIsEnabled(false);
    setHandDetected(false);
    setHandInfluence({ x: 0, y: 0, z: 0, strength: 0 });
  };

  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, []);

  return (
    <>
      {/* 屏幕两侧的触发区域指示器 */}
      {isEnabled && handDetected && !isHandClosedState && (
        <>
          <div className={`zone-indicator left ${activeZone === 'left' ? 'active' : ''}`}>
            <div className="zone-progress" style={{ height: `${activeZone === 'left' ? zoneProgress * 100 : 0}%` }} />
            <span className="zone-arrow">←</span>
          </div>
          <div className={`zone-indicator right ${activeZone === 'right' ? 'active' : ''}`}>
            <div className="zone-progress" style={{ height: `${activeZone === 'right' ? zoneProgress * 100 : 0}%` }} />
            <span className="zone-arrow">→</span>
          </div>
        </>
      )}

      <div className="hand-tracker">
        <div className="tracker-row">
          <button
            className={`tracker-toggle ${isEnabled ? 'active' : ''} ${isHandClosedState ? 'closed' : ''}`}
            onClick={isEnabled ? stopTracking : startTracking}
            disabled={isLoading}
          >
            {isLoading ? '...' : isEnabled ? (isHandClosedState ? '✊' : '✋') : '👋'}
          </button>

          {/* 手势提示文字 - 在按钮旁边 */}
          <div className="gesture-hint">
            {!isEnabled && <span className="hint-text">Click to enable</span>}
            {isEnabled && !handDetected && <span className="hint-text">Show your hand</span>}
            {isEnabled && handDetected && !gestureText && activeZone === 'center' && (
              <span className="hint-text">
                {isHandClosedState ? 'Open hand to scatter' : 'Fist to gather · Move to edge to switch'}
              </span>
            )}
            {/* 区域触发进度提示 */}
            {isEnabled && handDetected && !gestureText && activeZone !== 'center' && (
              <span className="hint-text zone-active">
                {activeZone === 'left' ? `← Prev (${Math.round(zoneProgress * 100)}%)` : `Next (${Math.round(zoneProgress * 100)}%) →`}
              </span>
            )}
            {gestureText && <span className="hint-text active">{gestureText}</span>}
          </div>
        </div>

        {isEnabled && handDetected && (
          <div className="tracker-status">
            <div className={`status-dot ${handDetected ? 'detected' : ''} ${activeZone !== 'center' ? 'zone-active' : ''}`} />
          </div>
        )}
      </div>
    </>
  );
}
