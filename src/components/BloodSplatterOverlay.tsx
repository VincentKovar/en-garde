import { useEffect, useRef } from 'react';
import {
  createBloodSplatterPool,
  type PlayerHurtPulse,
  spawnBloodSplatter,
  stepBloodSplatter,
} from '../game/splatter';

interface BloodSplatterOverlayProps {
  hurtPulse: PlayerHurtPulse | null;
}

const PALETTE_RGB: ReadonlyArray<readonly [number, number, number]> = [
  [128, 12, 18], // Deep venous crimson
  [184, 22, 28], // Arterial scarlet
  [82, 7, 11],   // Dark clot
];

export function BloodSplatterOverlay({ hurtPulse }: BloodSplatterOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poolRef = useRef(createBloodSplatterPool());
  const rafRef = useRef(0);
  const lastPulseIdRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;
      sizeRef.current = { width, height, dpr };
      const targetW = Math.max(1, Math.round(width * dpr));
      const targetH = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, []);

  useEffect(() => {
    if (!hurtPulse || hurtPulse.id === lastPulseIdRef.current) return;
    lastPulseIdRef.current = hurtPulse.id;

    const pool = poolRef.current;
    spawnBloodSplatter(pool, hurtPulse);

    if (rafRef.current !== 0) return;

    lastFrameTimeRef.current = performance.now();

    const drawFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      stepBloodSplatter(pool, dt);

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const { width, height, dpr } = sizeRef.current;
        const w = width || canvas.width;
        const h = height || canvas.height;
        const scale = Math.max(0.55, Math.min(1.35, Math.min(w, h) / 900));

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Peripheral radial impact flash
        if (pool.flashAlpha > 0.005) {
          const cx = pool.flashCenterX * w;
          const cy = pool.flashCenterY * h;
          const outerR = Math.hypot(w, h) * 0.72;
          const grad = ctx.createRadialGradient(cx, cy, outerR * 0.16, cx, cy, outerR);
          grad.addColorStop(0, 'rgba(130, 10, 14, 0)');
          grad.addColorStop(0.55, `rgba(140, 12, 18, ${(pool.flashAlpha * 0.34).toFixed(3)})`);
          grad.addColorStop(1, `rgba(92, 6, 10, ${(pool.flashAlpha * 0.78).toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }

        // Render pooled particles (mist -> droplets -> drips)
        for (let pass = 0; pass < 3; pass++) {
          for (let i = 0; i < pool.particles.length; i++) {
            const p = pool.particles[i];
            if (!p.active) continue;
            if (
              (pass === 0 && p.kind !== 'mist') ||
              (pass === 1 && p.kind !== 'droplet') ||
              (pass === 2 && p.kind !== 'drip')
            ) {
              continue;
            }

            const lifeT = p.age / p.maxLife;
            const fade =
              lifeT < 0.15
                ? 1
                : Math.max(0, 1 - Math.pow((lifeT - 0.15) / 0.85, 1.4));
            const alpha = p.alpha * fade;
            if (alpha <= 0.01) continue;

            const px = p.x * w;
            const py = p.y * h;
            const r = p.radius * scale;
            const [cr, cg, cb] = PALETTE_RGB[p.hueVariant] ?? PALETTE_RGB[0];

            if (p.kind === 'mist') {
              const g = ctx.createRadialGradient(px, py, r * 0.1, px, py, r);
              g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.95).toFixed(3)})`);
              g.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.45).toFixed(3)})`);
              g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(px, py, r, 0, Math.PI * 2);
              ctx.fill();
            } else if (p.kind === 'droplet') {
              const speed = Math.hypot(p.vx, p.vy);
              const stretch = 1 + Math.min(2.6, speed * 4.2);
              const angle = Math.atan2(p.vy, p.vx);

              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(angle);

              ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(0, 0, r * stretch, r * 0.72, 0, 0, Math.PI * 2);
              ctx.fill();

              // Crisp glossy highlight core on fresher arterial droplets
              if (lifeT < 0.65 && r > 3.5) {
                ctx.fillStyle = `rgba(235, 62, 62, ${(alpha * 0.35).toFixed(3)})`;
                ctx.beginPath();
                ctx.ellipse(-r * 0.15, -r * 0.16, r * stretch * 0.45, r * 0.28, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            } else {
              // Vertical screen-edge drip with tapered crimson trail
              const trailPx = Math.max(r * 1.4, p.dripLength * h);
              const topY = py - trailPx;

              const trailGrad = ctx.createLinearGradient(px, topY, px, py);
              trailGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0)`);
              trailGrad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.55).toFixed(3)})`);
              trailGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.92).toFixed(3)})`);

              ctx.fillStyle = trailGrad;
              ctx.beginPath();
              ctx.moveTo(px - r * 0.22, topY);
              ctx.lineTo(px + r * 0.22, topY);
              ctx.lineTo(px + r * 0.78, py);
              ctx.lineTo(px - r * 0.78, py);
              ctx.closePath();
              ctx.fill();

              // Wet meniscus bead at leading tip
              ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(px, py, r * 0.88, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        ctx.restore();
      }

      if (pool.activeCount > 0 || pool.flashAlpha > 0.005) {
        rafRef.current = requestAnimationFrame(drawFrame);
      } else {
        if (ctx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(drawFrame);
  }, [hurtPulse]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="blood-splatter-canvas"
      aria-hidden="true"
      className="fixed inset-0 -z-10 w-full h-full pointer-events-none"
    />
  );
}
