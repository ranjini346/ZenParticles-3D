import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

interface HandTrackerProps {
  onHandUpdate: (distance: number, isTracking: boolean) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onHandUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const requestRef = useRef<number>(0);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);

  useEffect(() => {
    const initHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );
        
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });

        startWebcam();
      } catch (err) {
        setError("Failed to load hand tracking models.");
        console.error(err);
      }
    };

    initHandLandmarker();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startWebcam = async () => {
    if (!videoRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 }
      });
      videoRef.current.srcObject = stream;
      videoRef.current.addEventListener("loadeddata", predictWebcam);
      setLoading(false);
    } catch (err) {
      setError("Camera permission denied.");
      console.error(err);
    }
  };

  const predictWebcam = () => {
    if (!handLandmarkerRef.current || !videoRef.current) return;

    let startTimeMs = performance.now();
    
    if (lastVideoTimeRef.current !== videoRef.current.currentTime) {
      lastVideoTimeRef.current = videoRef.current.currentTime;
      
      const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);
      
      if (results.landmarks && results.landmarks.length === 2) {
        // We have two hands
        const hand1 = results.landmarks[0];
        const hand2 = results.landmarks[1];

        // Index Finger MCP is index 5. Palm center roughly index 0 or 9.
        // Let's use Index MCP (5) for pinch/distance interaction
        const p1 = hand1[5];
        const p2 = hand2[5];

        // Calculate Euclidean distance (roughly, z is depth but often less reliable in 2d video)
        // Normalized coordinates are 0-1.
        const distance = Math.sqrt(
          Math.pow(p1.x - p2.x, 2) +
          Math.pow(p1.y - p2.y, 2) +
          Math.pow(p1.z - p2.z, 2)
        );

        // Map distance typically 0.05 to 0.8 to 0 -> 1 range
        const clampedDist = Math.max(0, Math.min(1, (distance - 0.1) * 2));
        
        onHandUpdate(clampedDist, true);
      } else {
        // Fallback or just indicate tracking but not 2 hands
        onHandUpdate(0.5, results.landmarks.length > 0);
      }
    }

    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="absolute top-4 left-4 z-50 pointer-events-none">
      <div className="relative w-32 h-24 rounded-lg overflow-hidden border-2 border-white/20 shadow-lg bg-black">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover transform -scale-x-100 opacity-80"
        />
        {loading && (
            <div className="absolute inset-0 flex items-center justify-center text-white text-xs font-mono">
                Loading AI...
            </div>
        )}
        {error && (
            <div className="absolute inset-0 flex items-center justify-center text-red-500 text-xs font-bold text-center p-1">
                {error}
            </div>
        )}
        <div className="absolute bottom-1 left-1">
             <span className="flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${loading || error ? 'bg-red-400' : 'bg-green-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${loading || error ? 'bg-red-500' : 'bg-green-500'}`}></span>
            </span>
        </div>
      </div>
    </div>
  );
};

export default HandTracker;