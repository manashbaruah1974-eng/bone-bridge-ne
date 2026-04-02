"use client";
import React, { useRef, useEffect, useState } from "react";
import Webcam from "react-webcam";
import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

export default function BoneBridgeDemo() {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [angle, setAngle] = useState<number>(0);
  const [status, setStatus] = useState("Initializing AI...");

  // Calculate the angle between three points (Hip, Knee, Ankle)
  const calculateAngle = (p1: any, p2: any, p3: any) => {
    const radians = Math.atan2(p3.y - p2.y, p3.x - p2.x) - Math.atan2(p1.y - p2.y, p1.x - p2.x);
    let angle = Math.abs((radians * 180.0) / Math.PI);
    if (angle > 180.0) angle = 360 - angle;
    return Math.round(angle);
  };

  useEffect(() => {
    let poseLandmarker: PoseLandmarker;
    let animationFrameId: number;

    const setupPose = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task`,
          delegate: "GPU",
        },
        runningMode: "VIDEO",
      });
      setStatus("System Ready - Stand Back");
      renderLoop();
    };

    const renderLoop = () => {
      if (webcamRef.current?.video?.readyState === 4) {
        const video = webcamRef.current.video;
        const result = poseLandmarker.detectForVideo(video, performance.now());

        if (result.landmarks.length > 0) {
          const lm = result.landmarks[0];
          // Points: 23 (Hip), 25 (Knee), 27 (Ankle)
          const kneeAngle = calculateAngle(lm[23], lm[25], lm[27]);
          setAngle(kneeAngle);
        }
      }
      animationFrameId = requestAnimationFrame(renderLoop);
    };

    setupPose();
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <main className="min-h-screen bg-slate-900 text-white flex flex-col items-center p-8">
      {/* Header - NEIGRIHMS Professional Style */}
      <div className="w-full max-w-2xl text-center mb-8 border-b border-slate-700 pb-4">
        <h1 className="text-3xl font-bold text-blue-400">BONE-BRIDGE NE</h1>
        <p className="text-slate-400 uppercase tracking-tighter text-sm">Virtual Goniometer • Pre-MVP v1.0</p>
      </div>

      <div className="relative group">
        <Webcam ref={webcamRef} className="rounded-2xl border-4 border-slate-700 w-full max-w-xl" mirrored />
        <div className="absolute top-4 left-4 bg-blue-600 px-3 py-1 rounded-full text-xs font-bold animate-pulse">
          LIVE AI TRACKING
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-xl">
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 text-center">
          <p className="text-slate-400 text-xs uppercase mb-2">Current Knee Angle</p>
          <span className={`text-6xl font-black ${angle > 90 ? 'text-green-400' : 'text-orange-400'}`}>
            {angle}°
          </span>
        </div>
        
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
          <p className="text-slate-400 text-xs uppercase mb-2">Clinical Status</p>
          <p className="text-lg font-semibold">{status}</p>
          <div className="mt-2 h-2 w-full bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${(angle/180)*100}%` }}></div>
          </div>
        </div>
      </div>

      <p className="mt-12 text-slate-500 text-xs max-w-md text-center italic">
        Disclaimer: This AI tool is for monitoring assistance only and does not replace professional clinical diagnosis.
      </p>
    </main>
  );
}