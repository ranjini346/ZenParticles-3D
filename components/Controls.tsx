import React from 'react';
import { ParticleConfig, ParticleTemplate } from '../types';

interface ControlsProps {
  config: ParticleConfig;
  onChange: (newConfig: ParticleConfig) => void;
}

const Controls: React.FC<ControlsProps> = ({ config, onChange }) => {
  const handleChange = (key: keyof ParticleConfig, value: any) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="absolute bottom-4 right-4 md:top-4 md:bottom-auto w-full max-w-xs bg-black/70 backdrop-blur-md p-5 rounded-2xl border border-white/10 text-white shadow-2xl z-40 transition-all hover:bg-black/80">
      <h2 className="text-xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
        Particle Control
      </h2>

      {/* Template Selector */}
      <div className="mb-4">
        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
          Template
        </label>
        <div className="grid grid-cols-2 gap-2">
          {Object.values(ParticleTemplate).map((t) => (
            <button
              key={t}
              onClick={() => handleChange('template', t)}
              className={`px-3 py-2 text-xs rounded-lg transition-all border ${
                config.template === t
                  ? 'bg-white text-black border-white font-bold'
                  : 'bg-transparent text-gray-300 border-white/20 hover:border-white/50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Color Picker */}
      <div className="mb-4">
        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
          Primary Color
        </label>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={config.color}
            onChange={(e) => handleChange('color', e.target.value)}
            className="h-8 w-12 cursor-pointer bg-transparent rounded border-0 p-0"
          />
          <span className="text-sm font-mono text-gray-300">{config.color}</span>
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-4">
        <div>
            <div className="flex justify-between mb-1">
                <label className="text-xs text-gray-400">Particle Size</label>
                <span className="text-xs font-mono">{config.particleSize}px</span>
            </div>
            <input
                type="range"
                min="0.1"
                max="5"
                step="0.1"
                value={config.particleSize}
                onChange={(e) => handleChange('particleSize', parseFloat(e.target.value))}
                className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
        </div>

        <div>
            <div className="flex justify-between mb-1">
                <label className="text-xs text-gray-400">Count</label>
                <span className="text-xs font-mono">{config.particleCount}</span>
            </div>
            <input
                type="range"
                min="1000"
                max="10000"
                step="500"
                value={config.particleCount}
                onChange={(e) => handleChange('particleCount', parseInt(e.target.value))}
                className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
        </div>
        
        <div>
            <div className="flex justify-between mb-1">
                <label className="text-xs text-gray-400">Gravity</label>
                <span className="text-xs font-mono">{config.gravity}</span>
            </div>
            <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={config.gravity}
                onChange={(e) => handleChange('gravity', parseFloat(e.target.value))}
                className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
        </div>

        {/* Toggles */}
        <div className="flex items-center justify-between pt-2">
             <label className="text-xs text-gray-400">Enable Trails</label>
             <input 
                type="checkbox"
                checked={config.showTrails}
                onChange={(e) => handleChange('showTrails', e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 bg-gray-700 border-gray-600"
             />
        </div>
      </div>
    </div>
  );
};

export default Controls;