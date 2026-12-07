import { useEffect, useRef } from "react";

interface VoiceVisualizerProps {
  status: "idle" | "connecting" | "connected";
  isSpeaking: boolean;
  isMuted: boolean;
  inputAnalyserRef: React.RefObject<AnalyserNode | null>;
  outputAnalyserRef: React.RefObject<AnalyserNode | null>;
}

const BAR_COUNT = 32;

export function VoiceVisualizer({
  status,
  isSpeaking,
  isMuted,
  inputAnalyserRef,
  outputAnalyserRef,
}: VoiceVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothLevelsRef = useRef<Float32Array>(new Float32Array(BAR_COUNT));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let phase = 0;
    const freqData = new Uint8Array(128);

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      phase += reducedMotion ? 0 : 0.032;

      const activeAnalyser =
        status === "connected"
          ? isSpeaking
            ? outputAnalyserRef.current
            : !isMuted
              ? inputAnalyserRef.current
              : null
          : null;

      if (activeAnalyser) {
        activeAnalyser.getByteFrequencyData(freqData);
      }

      const centerY = height / 2;
      const maxBarHeight = height * 0.78;
      const gap = Math.max(4, Math.floor(width / (BAR_COUNT * 2.1)));
      const barWidth = Math.max(2, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);
      const totalWidth = BAR_COUNT * barWidth + (BAR_COUNT - 1) * gap;
      const startX = (width - totalWidth) / 2;

      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      if (status === "connected" && isSpeaking) {
        gradient.addColorStop(0, "#FF6B8B");
        gradient.addColorStop(0.5, "#FBC06B");
        gradient.addColorStop(1, "#5CE1E6");
      } else if (status === "connected") {
        gradient.addColorStop(0, "#5CE1E6");
        gradient.addColorStop(0.55, "#FBC06B");
        gradient.addColorStop(1, "#FF6B8B");
      } else {
        gradient.addColorStop(0, "rgba(255, 107, 139, 0.55)");
        gradient.addColorStop(0.5, "rgba(251, 192, 107, 0.65)");
        gradient.addColorStop(1, "rgba(92, 225, 230, 0.55)");
      }

      for (let i = 0; i < BAR_COUNT; i++) {
        const norm = (i / (BAR_COUNT - 1)) * 2 - 1;
        const envelope = Math.cos(norm * Math.PI * 0.5);

        let target = 0.08;
        if (activeAnalyser) {
          const binIndex = Math.min(
            freqData.length - 1,
            Math.floor((Math.abs(norm) * 0.6 + 0.04) * 52) + (i % 5)
          );
          const rawEnergy = freqData[binIndex] / 255;
          target = Math.max(0.08, Math.pow(rawEnergy, 1.15) * (0.45 + 0.55 * envelope));
        } else if (status === "connecting") {
          target = 0.14 + 0.24 * envelope * (0.5 + 0.5 * Math.sin(phase * 2.1 + i * 0.35));
        } else {
          target = 0.09 + 0.14 * envelope * (0.5 + 0.5 * Math.sin(phase + i * 0.28));
        }

        const prev = smoothLevelsRef.current[i];
        const smoothed = prev + (target - prev) * (activeAnalyser ? 0.32 : 0.12);
        smoothLevelsRef.current[i] = smoothed;

        const barH = Math.max(4, smoothed * maxBarHeight);
        const x = startX + i * (barWidth + gap);
        const y = centerY - barH / 2;
        const radius = barWidth / 2;

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, radius);
        ctx.fill();
      }

      ctx.restore();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [status, isSpeaking, isMuted, inputAnalyserRef, outputAnalyserRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-24 w-full block"
    />
  );
}
