import { useState } from 'react';
import { useStore } from '../stores/useStore';
import './AmbienceControl.css';

const PRESET_COLORS = {
  'Millennial Pink': '#FFB6C1',
  'Creamy Yellow': '#FFFDD0',
  'Emerald Green': '#50C878',
  'Deep Void': '#1a1a2e',
  'Lavender Dream': '#E6E6FA',
  'Coral Sunset': '#FF7F50',
  'Ocean Mist': '#B0E0E6',
  'Golden Hour': '#FFD700',
};

export function AmbienceControl() {
  const [isExpanded, setIsExpanded] = useState(false);
  const { ambience, setAmbience, currentImageIndex, imagePaths, setParticleState, setTransitioning, nextImage, prevImage } = useStore();

  const handleColorChange = (type: 'primary' | 'secondary', color: string) => {
    if (type === 'primary') {
      setAmbience({ primaryColor: color });
    } else {
      setAmbience({ secondaryColor: color });
    }
  };

  const handleNavigation = (direction: 'prev' | 'next') => {
    setParticleState('SCATTERED');
    setTransitioning(true);

    setTimeout(() => {
      if (direction === 'next') {
        nextImage();
      } else {
        prevImage();
      }
      setTimeout(() => {
        setParticleState('MORPH_TARGET');
        setTransitioning(false);
      }, 800);
    }, 600);
  };

  return (
    <div className={`ambience-control ${isExpanded ? 'expanded' : ''}`}>
      <button
        className="toggle-button"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-label="Toggle ambience controls"
      >
        <span className="icon">{isExpanded ? '×' : '✧'}</span>
      </button>

      {isExpanded && (
        <div className="control-panel">
          <h3>Ambience</h3>

          <div className="control-group">
            <label>Primary Glow</label>
            <div className="color-options">
              {Object.entries(PRESET_COLORS).slice(0, 4).map(([name, color]) => (
                <button
                  key={name}
                  className={`color-swatch ${ambience.primaryColor === color ? 'active' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => handleColorChange('primary', color)}
                  title={name}
                />
              ))}
              <input
                type="color"
                value={ambience.primaryColor}
                onChange={(e) => handleColorChange('primary', e.target.value)}
                className="color-picker"
              />
            </div>
          </div>

          <div className="control-group">
            <label>Secondary Glow</label>
            <div className="color-options">
              {Object.entries(PRESET_COLORS).slice(4).map(([name, color]) => (
                <button
                  key={name}
                  className={`color-swatch ${ambience.secondaryColor === color ? 'active' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => handleColorChange('secondary', color)}
                  title={name}
                />
              ))}
              <input
                type="color"
                value={ambience.secondaryColor}
                onChange={(e) => handleColorChange('secondary', e.target.value)}
                className="color-picker"
              />
            </div>
          </div>

          <div className="control-group">
            <label>Bloom Intensity</label>
            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={ambience.bloomIntensity}
              onChange={(e) => setAmbience({ bloomIntensity: parseFloat(e.target.value) })}
              className="slider"
            />
          </div>

          <div className="control-group">
            <label>Chromatic Aberration</label>
            <input
              type="range"
              min="0"
              max="0.01"
              step="0.001"
              value={ambience.chromaticAberration}
              onChange={(e) => setAmbience({ chromaticAberration: parseFloat(e.target.value) })}
              className="slider"
            />
          </div>

          <div className="navigation">
            <button onClick={() => handleNavigation('prev')} className="nav-button">
              ←
            </button>
            <span className="scene-name">
              {imagePaths[currentImageIndex]}
            </span>
            <button onClick={() => handleNavigation('next')} className="nav-button">
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
