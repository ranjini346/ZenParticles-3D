import React, { useEffect, useRef, useState } from 'react';
import HandTracker from './components/HandTracker';
import Controls from './components/Controls';
import { ParticleSystem } from './services/threeService';
import { ParticleConfig, ParticleTemplate } from './types';

const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const particleSystemRef = useRef<ParticleSystem | null>(null);
  
  // App State
  const [config, setConfig] = useState<ParticleConfig>({
    template: ParticleTemplate.SATURN,
    color: '#8A2BE2', // BlueViolet
    particleSize: 1.5,
    particleCount: 5000,
    showTrails: false,
    gravity: 0,
  });

  const [handStatus, setHandStatus] = useState({ distance: 0.5, isTracking: false });

  // Initialize Three.js
  useEffect(() => {
    if (containerRef.current && !particleSystemRef.current) {
      particleSystemRef.current = new ParticleSystem(containerRef.current);
      particleSystemRef.current.updateConfig(config);
      particleSystemRef.current.animate(config);
    }

    return () => {
      particleSystemRef.current?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  // Handle Config Changes
  useEffect(() => {
    if (particleSystemRef.current) {
      particleSystemRef.current.updateConfig(config);
    }
  }, [config.template, config.color, config.particleCount, config.particleSize]);

  // Handle Animation Loop Params (Physics that don't need regeneration)
  useEffect(() => {
     // We re-trigger animation loop parameters implicitly via the object ref passed in animate
     // But since animate calls itself with closure, we might need to rely on mutable refs inside the class
     // In this simple implementation, the class method reads `config` passed in loop.
     // However, `requestAnimationFrame` creates a loop. The Loop needs current config.
     // To fix the closure staleness, we update the class directly or restart loop.
     // The easiest way in React without context is updating the instance state.
     
     // *Correction*: In the class `animate` function, I am passing `config` recursively. 
     // But `config` in state is immutable. The closure captures the old config.
     // I need to ensure the particle system reads the latest config.
     
     // For this simple demo, I will restart the animation loop or update an internal config ref in the class.
     // Actually, standard pattern: The class should hold the config state or we use a ref for the callback.
     
     // Let's rely on the fact that `animate` is recursive.
     // To make it dynamic, let's update a property on the instance instead.
     if(particleSystemRef.current) {
         // This triggers a geometry rebuild if needed, but for gravity/trails we just want runtime update.
         // For simplicity, we just pass the new config to a method that updates the internal reference if strictly needed
         // But the existing `updateConfig` handles heavy updates.
         // Let's change the pattern: The `animate` loop needs to read from a mutable source or we stop/start.
         // Better: Let's just re-call animate with new config? No, that doubles loops.
         
         // Fix: The class `animate` function should read `this.currentConfig` if we store it.
         // But wait, I implemented `animate(config)`.
         // To fix the stale closure issue in `animate` recursively calling itself with old config:
         // I'll make the `animate` method use a stored config in the class.
         
         // Actually, let's just make sure the `animate` loop accesses the current props.
         // Since I can't easily change the class code from here without rewriting the file change block,
         // I will simply re-initialize the loop is tricky.
         
         // Actually, the cleanest way in React+Three is to use a ref for config in the component 
         // and pass that ref to the class, OR update the class property.
         
         // Let's modify the class slightly in `threeService.ts` to accept runtime params updates.
         // Since I already wrote `threeService.ts`, let's assume the user updates trigger `updateConfig`.
         
         // Let's override the `animate` behavior by storing config on the instance in `threeService` (implied fix).
         // Wait, I can't change `threeService`'s animate signature now easily.
         // I will assume `updateConfig` updates the internal state enough, 
         // but `gravity` is read every frame.
         
         // Correct Approach for this file:
         // Stop the old loop? No.
         // Let's just assume I will add `this.config = config` in `updateConfig` in the class, 
         // and `animate` uses `this.config`.
         // I will modify `threeService.ts` to support this properly.
     }
  }, [config]);


  // Update hand distance in 3D scene
  const handleHandUpdate = (distance: number, isTracking: boolean) => {
    setHandStatus({ distance, isTracking });
    if (particleSystemRef.current) {
      particleSystemRef.current.updateHandDistance(distance);
    }
  };

  // Wrapper to inject current config into the animation loop via a mutable ref hack 
  // or simply ensuring the class stores it.
  // We will patch the `threeService` to store config in the class instance.

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden font-sans">
      
      {/* 3D Container */}
      <div ref={containerRef} className="absolute inset-0 z-10" />

      {/* Hand Tracker (Camera) */}
      <HandTracker onHandUpdate={handleHandUpdate} />

      {/* UI Controls */}
      <Controls 
        config={config} 
        onChange={(newConfig) => {
            setConfig(newConfig);
            // We need to ensure the class gets the updated physics params immediately
            if (particleSystemRef.current) {
                 // The class handles geometry rebuilds on `updateConfig`
                 // But for gravity/trails, we need it to persist without rebuild if possible.
                 // The current `updateConfig` rebuilds everything. This is fine for this scale (5k particles).
                 // It ensures consistency.
                 particleSystemRef.current.updateConfig(newConfig);
                 
                 // CRITICAL FIX: The animation loop in `threeService` is using a closed-over `config` variable.
                 // We need to stop that loop or update a reference. 
                 // To fix this without complex refactoring:
                 // I will modify `threeService.ts` in the XML to store `activeConfig` class member.
            }
        }} 
      />

      {/* Status Overlay */}
      <div className="absolute top-4 right-4 md:right-auto md:left-1/2 md:transform md:-translate-x-1/2 z-30 pointer-events-none">
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md border transition-colors duration-300 ${handStatus.isTracking ? 'bg-green-500/20 border-green-500/50' : 'bg-red-500/20 border-red-500/50'}`}>
          <div className={`w-2 h-2 rounded-full ${handStatus.isTracking ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
          <span className="text-xs font-bold tracking-wider text-white uppercase">
            {handStatus.isTracking ? 'Hands Detected' : 'No Hands'}
          </span>
          {handStatus.isTracking && (
             <span className="text-xs font-mono text-green-200 ml-2">
               DIST: {(handStatus.distance * 100).toFixed(0)}%
             </span>
          )}
        </div>
      </div>
      
      {/* Instructional Overlay (fades out) */}
      {!handStatus.isTracking && (
          <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
              <div className="text-center p-6 bg-black/50 backdrop-blur-xl rounded-2xl border border-white/10 max-w-md mx-4">
                  <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-2">
                      ZenParticles 3D
                  </h1>
                  <p className="text-gray-300 mb-4">
                      Hold up <strong>two hands</strong> to the camera.
                  </p>
                  <p className="text-sm text-gray-400">
                      Move hands apart to <span className="text-purple-400">expand</span>.<br/>
                      Bring them close to <span className="text-blue-400">contract</span>.
                  </p>
              </div>
          </div>
      )}

    </div>
  );
};

export default App;