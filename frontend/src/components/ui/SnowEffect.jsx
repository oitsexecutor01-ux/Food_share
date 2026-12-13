import { useEffect, useRef } from 'react';

const BASE_FLAKE_COUNT = 120;

/**
 * Renders a subtle, non-interactive snowfall overlay falling from top to bottom.
 * @param {{ intensity?: number }} props - Snowfall density multiplier (0.5 = 50% snow).
 */
export default function SnowEffect({ intensity = 0.5 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animationFrameId;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const createFlake = (randomY = false) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -8,
      radius: 1.5 + Math.random() * 2.5,
      speedY: 0.6 + Math.random() * 1.1,
      drift: (Math.random() - 0.5) * 0.4,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.01 + Math.random() * 0.015,
      opacity: 0.45 + Math.random() * 0.4,
    });

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const flakeCount = Math.max(12, Math.round(BASE_FLAKE_COUNT * intensity));
    const flakes = Array.from({ length: flakeCount }, () => createFlake(true));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        flake.swayPhase += flake.swaySpeed;
        flake.y += flake.speedY;
        flake.x += flake.drift + Math.sin(flake.swayPhase) * 0.35;

        if (flake.y > height + flake.radius) {
          flakes[i] = createFlake(false);
          continue;
        }

        if (flake.x > width + flake.radius) {
          flake.x = -flake.radius;
        } else if (flake.x < -flake.radius) {
          flake.x = width + flake.radius;
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 193, 107, ${flake.opacity})`;
        ctx.shadowColor = 'rgba(243, 173, 71, 0.35)';
        ctx.shadowBlur = 4;
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    animationFrameId = window.requestAnimationFrame(render);
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
