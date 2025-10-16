import { useEffect, useRef } from 'react';

interface WaveformVisualizerProps {
  isActive: boolean;
}

export function WaveformVisualizer({ isActive }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d')!;
    const width = canvas.width;
    const height = canvas.height;

    let phase = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      if (isActive) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#3b82f6';
        ctx.beginPath();

        const amplitude = 30;
        const frequency = 0.02;

        for (let x = 0; x < width; x++) {
          const y = height / 2 + Math.sin(x * frequency + phase) * amplitude;
          
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.stroke();
        phase += 0.1;
      } else {
        // Flat line when inactive
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive]);

  return (
    <div className="w-full max-w-2xl bg-slate-900 rounded-lg p-4">
      <canvas 
        ref={canvasRef} 
        width={600} 
        height={100}
        className="w-full h-24"
      />
    </div>
  );
}

