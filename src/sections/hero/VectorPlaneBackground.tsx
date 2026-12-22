import { useEffect, useRef } from 'react';

type Mat2 = [number, number, number, number]; // [a, c, b, d] mapping (x,y) -> (a*x + b*y, c*x + d*y)

interface SampleVector {
  x: number;
  y: number;
  opacity: number;
  width: number;
  headSize: number;
  isBasis?: boolean;
  showTrace?: boolean;
}

// Curated restrained linear transformations (gentle rotations, shears, subtle scales)
const MATRIX_KEYFRAMES: { m: Mat2; hold: number; transition: number }[] = [
  { m: [1.0, 0.0, 0.0, 1.0], hold: 1.8, transition: 4.8 },
  { m: [1.08, 0.08, 0.34, 0.96], hold: 2.0, transition: 5.0 },
  { m: [0.92, 0.38, -0.34, 0.96], hold: 1.9, transition: 5.2 },
  { m: [1.16, -0.14, 0.12, 0.88], hold: 2.0, transition: 4.8 },
  { m: [0.96, 0.24, -0.42, 1.04], hold: 1.8, transition: 5.0 },
];

const SAMPLE_VECTORS: SampleVector[] = [
  // Primary basis vectors (transformed î and ĵ)
  { x: 1.0, y: 0.0, opacity: 0.42, width: 1.35, headSize: 8.5, isBasis: true, showTrace: true },
  { x: 0.0, y: 1.0, opacity: 0.36, width: 1.25, headSize: 8.0, isBasis: true, showTrace: true },
  // Resultant sum vector (î + ĵ)
  { x: 1.0, y: 1.0, opacity: 0.28, width: 1.0, headSize: 7.0, showTrace: true },
  // Secondary directional probes in the plane
  { x: -1.4, y: 0.7, opacity: 0.22, width: 0.95, headSize: 6.5, showTrace: true },
  { x: 1.6, y: -0.9, opacity: 0.22, width: 0.95, headSize: 6.5, showTrace: true },
  { x: -0.8, y: -1.3, opacity: 0.18, width: 0.85, headSize: 6.0, showTrace: true },
  { x: 2.2, y: 0.4, opacity: 0.16, width: 0.8, headSize: 5.5 },
  { x: -2.1, y: -0.2, opacity: 0.16, width: 0.8, headSize: 5.5 },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface ArrowState {
  vx: number;
  vy: number;
  lastCursorX: number;
  lastCursorY: number;
  boost: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpMat2(a: Mat2, b: Mat2, t: number): Mat2 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
    a[3] + (b[3] - a[3]) * t,
  ];
}

function applyMat2(m: Mat2, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y, m[1] * x + m[3] * y];
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  angle: number,
  size: number,
  openChevron = false
) {
  ctx.beginPath();
  const spread = openChevron ? 0.52 : 0.42;
  const x1 = tipX - Math.cos(angle - spread) * size;
  const y1 = tipY - Math.sin(angle - spread) * size;
  const x2 = tipX - Math.cos(angle + spread) * size;
  const y2 = tipY - Math.sin(angle + spread) * size;

  if (openChevron) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  } else {
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
  }
}

export function VectorPlaneBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = canvas.parentElement?.clientWidth || window.innerWidth;
    let height = canvas.parentElement?.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    // Pointer state normalized to [-1, 1] with smooth damping
    const pointer = {
      tx: 0,
      ty: 0,
      x: 0,
      y: 0,
      px: -9999,
      py: -9999,
      active: false,
      strength: 0,
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const insideHero = localY >= 0 && localY <= rect.height && localX >= 0 && localX <= rect.width;
      if (!insideHero) {
        pointer.tx = 0;
        pointer.ty = 0;
        pointer.active = false;
        return;
      }
      pointer.tx = (localX / rect.width - 0.5) * 2;
      pointer.ty = (localY / rect.height - 0.5) * 2;
      pointer.px = localX;
      pointer.py = localY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.tx = 0;
      pointer.ty = 0;
      pointer.active = false;
    };

    // Total loop duration across all keyframes
    const totalCycle = MATRIX_KEYFRAMES.reduce((acc, k) => acc + k.hold + k.transition, 0);

    const sampleMatrix = (timeSec: number): Mat2 => {
      let t = ((timeSec % totalCycle) + totalCycle) % totalCycle;
      for (let i = 0; i < MATRIX_KEYFRAMES.length; i++) {
        const curr = MATRIX_KEYFRAMES[i];
        const next = MATRIX_KEYFRAMES[(i + 1) % MATRIX_KEYFRAMES.length];
        if (t < curr.hold) return curr.m;
        t -= curr.hold;
        if (t < curr.transition) {
          const progress = easeInOutCubic(t / curr.transition);
          return lerpMat2(curr.m, next.m, progress);
        }
        t -= curr.transition;
      }
      return MATRIX_KEYFRAMES[0].m;
    };

    const arrowStates = new Map<string, ArrowState>();

    const drawFrame = (elapsedSec: number, dtSec: number) => {
      ctx.clearRect(0, 0, width, height);

      // Gentle ambient breathing glow in strict monochrome ivory-slate centered behind the title
      const glowX = width * (0.5 + Math.sin(elapsedSec * 0.14) * 0.08 + pointer.x * 0.03);
      const glowY = height * (0.5 + Math.cos(elapsedSec * 0.11) * 0.05 + pointer.y * 0.025);
      const glowRadius = Math.max(width, height) * 0.56;
      const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
      glow.addColorStop(0, 'rgba(244, 244, 242, 0.045)');
      glow.addColorStop(0.45, 'rgba(244, 244, 242, 0.014)');
      glow.addColorStop(1, 'rgba(5, 5, 6, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Center the vector plane origin directly behind the centered screen title
      const unit = Math.min(Math.max(Math.min(width, height) * 0.135, 76), 132);
      const originX = width * 0.5 - pointer.x * 16;
      const originY = height * 0.5 - pointer.y * 12;

      // Active 2x2 transformation matrix + whisper-subtle cursor tilt perturbation
      const baseM = sampleMatrix(elapsedSec);
      const m: Mat2 = [
        baseM[0] + pointer.x * 0.045,
        baseM[1] + pointer.y * 0.03,
        baseM[2] - pointer.y * 0.035,
        baseM[3] - pointer.x * 0.025,
      ];

      // Determine grid span large enough to fill viewport edges even under shear/rotation
      const maxSpan = Math.ceil(Math.hypot(width, height) / unit) + 2;
      const halfSpan = Math.min(maxSpan, 11);

      const toScreen = (gx: number, gy: number): [number, number] => [
        originX + gx * unit,
        originY - gy * unit,
      ];

      const toTransformedScreen = (gx: number, gy: number): [number, number] => {
        const [tx, ty] = applyMat2(m, gx, gy);
        return toScreen(tx, ty);
      };

      // 1. Faint undeformed Cartesian reference grid (gives quiet context to the transformation)
      ctx.save();
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.026)';
      ctx.beginPath();
      for (let i = -halfSpan; i <= halfSpan; i++) {
        const [x1, y1] = toScreen(i, -halfSpan);
        const [x2, y2] = toScreen(i, halfSpan);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);

        const [hx1, hy1] = toScreen(-halfSpan, i);
        const [hx2, hy2] = toScreen(halfSpan, i);
        ctx.moveTo(hx1, hy1);
        ctx.lineTo(hx2, hy2);
      }
      ctx.stroke();

      // Reference primary axes with quiet tick marks
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.055)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      const [ax1, ay1] = toScreen(-halfSpan, 0);
      const [ax2, ay2] = toScreen(halfSpan, 0);
      ctx.moveTo(ax1, ay1);
      ctx.lineTo(ax2, ay2);
      const [ayx1, ayy1] = toScreen(0, -halfSpan);
      const [ayx2, ayy2] = toScreen(0, halfSpan);
      ctx.moveTo(ayx1, ayy1);
      ctx.lineTo(ayx2, ayy2);
      ctx.stroke();
      ctx.restore();

      // 2. Transformed linear grid lines
      ctx.save();
      for (let i = -halfSpan; i <= halfSpan; i++) {
        const isAxis = i === 0;
        const [vx1, vy1] = toTransformedScreen(i, -halfSpan);
        const [vx2, vy2] = toTransformedScreen(i, halfSpan);

        ctx.beginPath();
        ctx.moveTo(vx1, vy1);
        ctx.lineTo(vx2, vy2);
        ctx.strokeStyle = isAxis
          ? 'rgba(244, 244, 242, 0.14)'
          : 'rgba(244, 244, 242, 0.058)';
        ctx.lineWidth = isAxis ? 1.05 : 0.75;
        ctx.stroke();

        const [hx1, hy1] = toTransformedScreen(-halfSpan, i);
        const [hx2, hy2] = toTransformedScreen(halfSpan, i);

        ctx.beginPath();
        ctx.moveTo(hx1, hy1);
        ctx.lineTo(hx2, hy2);
        ctx.strokeStyle = isAxis
          ? 'rgba(244, 244, 242, 0.14)'
          : 'rgba(244, 244, 242, 0.058)';
        ctx.lineWidth = isAxis ? 1.05 : 0.75;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Transformed unit cell parallelogram (visual hallmark of determinant / area scaling)
      ctx.save();
      const [p0x, p0y] = toTransformedScreen(0, 0);
      const [p1x, p1y] = toTransformedScreen(1, 0);
      const [p2x, p2y] = toTransformedScreen(1, 1);
      const [p3x, p3y] = toTransformedScreen(0, 1);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(244, 244, 242, 0.028)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.12)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.restore();

      // 4. Subtle ambient vector field of small directional arrows at surrounding lattice points
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const fieldSpacing = 1;
      const influenceRadius = 260;
      // Frame-rate-independent exponential smoothing for silky continuous rotation
      const followRate = dtSec <= 0 ? 1 : 1 - Math.exp(-10 * dtSec);
      const boostRate = dtSec <= 0 ? 1 : 1 - Math.exp(-8 * dtSec);

      for (let gx = -halfSpan + 1; gx <= halfSpan - 1; gx += fieldSpacing) {
        for (let gy = -halfSpan + 1; gy <= halfSpan - 1; gy += fieldSpacing) {
          if (gx === 0 && gy === 0) continue;

          const [sx, sy] = toTransformedScreen(gx, gy);
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

          // Distance from center for smooth radial falloff
          const distOrigin = Math.hypot(sx - originX, sy - originY);
          const normDist = distOrigin / (Math.max(width, height) * 0.52);
          if (normDist > 1.15) continue;

          // Keep center vector plane fully visible; gently soften only outer left/right flanks behind logo & text
          const edgeX = Math.abs(sx - width * 0.5) / (width * 0.5);
          const edgeY = Math.abs(sy - height * 0.5) / (height * 0.45);
          const flankMask = smoothstep(0.45, 0.95, edgeX) * (1 - smoothstep(0.45, 0.95, edgeY));
          const headerFade = 1 - flankMask * 0.42;

          // Base direction follows the linear transformation flow (v = (M - I) * p + gentle wave)
          const [tx, ty] = applyMat2(m, gx, gy);
          const dxBase = tx - gx + Math.cos(elapsedSec * 0.28 + gx * 0.45 + gy * 0.35) * 0.24;
          const dyBase = -(ty - gy) + Math.sin(elapsedSec * 0.24 + gx * 0.35 - gy * 0.45) * 0.24;
          const baseMag = Math.hypot(dxBase, dyBase);
          const baseUx = baseMag > 0.0001 ? dxBase / baseMag : 1;
          const baseUy = baseMag > 0.0001 ? dyBase / baseMag : 0;

          const key = `${gx},${gy}`;
          let state = arrowStates.get(key);
          if (!state) {
            state = {
              vx: baseUx,
              vy: baseUy,
              lastCursorX: baseUx,
              lastCursorY: baseUy,
              boost: 0,
            };
            arrowStates.set(key, state);
          }

          let targetVx = baseUx;
          let targetVy = baseUy;
          let targetBoost = 0;

          if (pointer.strength > 0.005) {
            const cdx = pointer.px - sx;
            const cdy = pointer.py - sy;
            const cdist = Math.hypot(cdx, cdy);
            if (cdist < influenceRadius) {
              const radial = smoothstep(0, 1, 1 - cdist / influenceRadius);
              // Smoothly reach full 1.0 lock inside the inner ~65% so orbiting 360° never flips back
              const lock = Math.min(1, radial * 1.45) * pointer.strength;
              // Hold the last approach vector right at the center to prevent dead-zone snapping
              if (cdist > 4) {
                state.lastCursorX = cdx / cdist;
                state.lastCursorY = cdy / cdist;
              }
              targetVx = baseUx * (1 - lock) + state.lastCursorX * lock;
              targetVy = baseUy * (1 - lock) + state.lastCursorY * lock;
              targetBoost = radial * pointer.strength * 0.14;
            }
          }

          // Smoothly blend vector components directly (eliminates ±π branch-cut snaps)
          state.vx += (targetVx - state.vx) * followRate;
          state.vy += (targetVy - state.vy) * followRate;
          state.boost += (targetBoost - state.boost) * boostRate;

          const vecMag = Math.hypot(state.vx, state.vy);
          const ux = vecMag > 0.001 ? state.vx / vecMag : baseUx;
          const uy = vecMag > 0.001 ? state.vy / vecMag : baseUy;
          const angle = Math.atan2(uy, ux);

          const len = 10 + Math.min(10, baseMag * 9.5) + state.boost * 24;
          const alpha =
            (0.08 + Math.max(0, 1 - normDist) * 0.095 + state.boost) * headerFade;

          const startX = sx - ux * (len * 0.35);
          const startY = sy - uy * (len * 0.35);
          const endX = sx + ux * (len * 0.65);
          const endY = sy + uy * (len * 0.65);

          ctx.strokeStyle = `rgba(244, 244, 242, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();

          drawArrowHead(ctx, endX, endY, angle, 3.8, true);
        }
      }
      ctx.restore();

      // 5. Primary transformation vectors (from origin, with faint dashed rest-to-transformed path)
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const vec of SAMPLE_VECTORS) {
        const [restX, restY] = toScreen(vec.x, vec.y);
        const [tipX, tipY] = toTransformedScreen(vec.x, vec.y);
        const angle = Math.atan2(tipY - originY, tipX - originX);

        // Rest position ring & faint displacement trace connecting original -> transformed tip
        if (vec.showTrace) {
          ctx.save();
          ctx.setLineDash([3, 5]);
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = `rgba(244, 244, 242, ${(vec.opacity * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(restX, restY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(restX, restY, vec.isBasis ? 2.4 : 1.7, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(244, 244, 242, ${(vec.opacity * 0.45).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }

        // Vector shaft
        const shaftEndX = tipX - Math.cos(angle) * (vec.headSize * 0.55);
        const shaftEndY = tipY - Math.sin(angle) * (vec.headSize * 0.55);
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(shaftEndX, shaftEndY);
        ctx.strokeStyle = `rgba(244, 244, 242, ${vec.opacity.toFixed(3)})`;
        ctx.lineWidth = vec.width;
        ctx.stroke();

        // Crisp monochrome arrowhead
        ctx.fillStyle = `rgba(244, 244, 242, ${(vec.opacity * 1.08).toFixed(3)})`;
        drawArrowHead(ctx, tipX, tipY, angle, vec.headSize, false);
      }

      // Origin node marker
      ctx.beginPath();
      ctx.arc(originX, originY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#050506';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.restore();
    };

    if (prefersReducedMotion) {
      // Poised, calm static transformed state
      drawFrame(3.2, 0);
      const handleReducedResize = () => {
        resize();
        drawFrame(3.2, 0);
      };
      window.addEventListener('resize', handleReducedResize);
      return () => window.removeEventListener('resize', handleReducedResize);
    }

    let rafId = 0;
    let isHidden = document.hidden;
    let isInView = true;
    const startTime = performance.now();
    let lastTime = startTime;

    const shouldRun = () => !isHidden && isInView;

    const startLoop = () => {
      if (rafId || !shouldRun()) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(loop);
    };

    const stopLoop = () => {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const loop = (now: number) => {
      rafId = 0;
      if (!shouldRun()) return;
      const elapsed = (now - startTime) * 0.001;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      const ptrEase = 1 - Math.exp(-3.2 * dt);
      const strEase = 1 - Math.exp(-4.0 * dt);

      pointer.x += (pointer.tx - pointer.x) * ptrEase;
      pointer.y += (pointer.ty - pointer.y) * ptrEase;
      const targetStrength = pointer.active ? 1 : 0;
      pointer.strength += (targetStrength - pointer.strength) * strEase;

      drawFrame(elapsed, dt);
      rafId = window.requestAnimationFrame(loop);
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (shouldRun()) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (shouldRun()) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibility);

    startLoop();

    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <div className="vector-viewport" aria-hidden="true">
      <canvas ref={canvasRef} className="vector-canvas" />
    </div>
  );
}
