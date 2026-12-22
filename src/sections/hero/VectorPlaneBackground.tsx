import { useEffect, useRef } from 'react';

type Mat2 = readonly [number, number, number, number]; // [a, c, b, d] : (x,y) -> (a*x + b*y, c*x + d*y)

interface SampleVector {
  x: number;
  y: number;
  opacity: number;
  width: number;
  headSize: number;
  isBasis?: boolean;
  showTrace?: boolean;
  // Couleurs pré-calculées (zéro allocation de chaîne par frame)
  strokeStyle: string;
  fillStyle: string;
  traceStyle: string;
  ringStyle: string;
}

const MATRIX_KEYFRAMES: { m: Mat2; hold: number; transition: number }[] = [
  { m: [1.0, 0.0, 0.0, 1.0], hold: 1.8, transition: 4.8 },
  { m: [1.08, 0.08, 0.34, 0.96], hold: 2.0, transition: 5.0 },
  { m: [0.92, 0.38, -0.34, 0.96], hold: 1.9, transition: 5.2 },
  { m: [1.16, -0.14, 0.12, 0.88], hold: 2.0, transition: 4.8 },
  { m: [0.96, 0.24, -0.42, 1.04], hold: 1.8, transition: 5.0 },
];

const TOTAL_CYCLE = MATRIX_KEYFRAMES.reduce((acc, k) => acc + k.hold + k.transition, 0);

function makeSampleVector(
  x: number,
  y: number,
  opacity: number,
  width: number,
  headSize: number,
  isBasis = false,
  showTrace = false,
): SampleVector {
  return {
    x,
    y,
    opacity,
    width,
    headSize,
    isBasis,
    showTrace,
    strokeStyle: `rgba(244, 244, 242, ${opacity.toFixed(3)})`,
    fillStyle: `rgba(244, 244, 242, ${(opacity * 1.08).toFixed(3)})`,
    traceStyle: `rgba(244, 244, 242, ${(opacity * 0.34).toFixed(3)})`,
    ringStyle: `rgba(244, 244, 242, ${(opacity * 0.45).toFixed(3)})`,
  };
}

const SAMPLE_VECTORS: SampleVector[] = [
  // Vecteurs de base (î et ĵ)
  makeSampleVector(1.0, 0.0, 0.42, 1.35, 8.5, true, true),
  makeSampleVector(0.0, 1.0, 0.36, 1.25, 8.0, true, true),
  // Somme (î + ĵ)
  makeSampleVector(1.0, 1.0, 0.28, 1.0, 7.0, false, true),
  // Sondes directionnelles secondaires
  makeSampleVector(-1.4, 0.7, 0.22, 0.95, 6.5, false, true),
  makeSampleVector(1.6, -0.9, 0.22, 0.95, 6.5, false, true),
  makeSampleVector(-0.8, -1.3, 0.18, 0.85, 6.0, false, true),
  makeSampleVector(2.2, 0.4, 0.16, 0.8, 5.5),
  makeSampleVector(-2.1, -0.2, 0.16, 0.8, 5.5),
];

// Constantes trigonométriques pré-calculées pour les pointes de flèches (0 sin/cos par flèche)
const COS_CHEVRON = Math.cos(0.52);
const SIN_CHEVRON = Math.sin(0.52);
const COS_FILLED = Math.cos(0.42);
const SIN_FILLED = Math.sin(0.42);
const CHEVRON_SIZE = 3.8;

// Paramètres du champ de flèches et du batching par paliers d'opacité
const MAX_HALF_SPAN = 11;
const GRID_STRIDE = MAX_HALF_SPAN * 2 + 1; // 23
const MAX_CELLS = GRID_STRIDE * GRID_STRIDE; // 529
const STATE_STRIDE = 5; // [vx, vy, lastCursorX, lastCursorY, boost]

const ALPHA_BUCKETS = 10;
const ALPHA_MIN = 0.04;
const ALPHA_MAX = 0.32;
const BUCKET_STYLES: string[] = Array.from({ length: ALPHA_BUCKETS }, (_, i) => {
  const a = ALPHA_MIN + ((i + 0.5) / ALPHA_BUCKETS) * (ALPHA_MAX - ALPHA_MIN);
  return `rgba(244, 244, 242, ${a.toFixed(3)})`;
});

// Limite douce à ~60 FPS sur écrans 120/144/240 Hz (sans jamais sauter de frame à 60 Hz)
const MIN_FRAME_MS = 1000 / 62;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function sampleMatrixInto(timeSec: number, out: Float64Array): void {
  let t = ((timeSec % TOTAL_CYCLE) + TOTAL_CYCLE) % TOTAL_CYCLE;
  for (let i = 0; i < MATRIX_KEYFRAMES.length; i++) {
    const curr = MATRIX_KEYFRAMES[i];
    if (t < curr.hold) {
      out[0] = curr.m[0];
      out[1] = curr.m[1];
      out[2] = curr.m[2];
      out[3] = curr.m[3];
      return;
    }
    t -= curr.hold;
    if (t < curr.transition) {
      const next = MATRIX_KEYFRAMES[(i + 1) % MATRIX_KEYFRAMES.length];
      const p = easeInOutCubic(t / curr.transition);
      out[0] = curr.m[0] + (next.m[0] - curr.m[0]) * p;
      out[1] = curr.m[1] + (next.m[1] - curr.m[1]) * p;
      out[2] = curr.m[2] + (next.m[2] - curr.m[2]) * p;
      out[3] = curr.m[3] + (next.m[3] - curr.m[3]) * p;
      return;
    }
    t -= curr.transition;
  }
  const first = MATRIX_KEYFRAMES[0].m;
  out[0] = first[0];
  out[1] = first[1];
  out[2] = first[2];
  out[3] = first[3];
}

export function VectorPlaneBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // alpha: false supprime le compositing transparent avec le fond #050506
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const glowEl = glowRef.current;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = canvas.parentElement?.clientWidth || window.innerWidth;
    let height = canvas.parentElement?.clientHeight || window.innerHeight;
    let dpr = 1;

    // Cache du rectangle du canvas pour éviter getBoundingClientRect() sur chaque pointermove
    let rectLeft = 0;
    let rectTop = 0;
    let rectWidth = width;
    let rectHeight = height;

    const updateRect = () => {
      const rect = canvas.getBoundingClientRect();
      rectLeft = rect.left;
      rectTop = rect.top;
      rectWidth = rect.width;
      rectHeight = rect.height;
    };

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      // Plafonne le DPR à 1.5 sur très grands écrans (>1080p) pour diviser le coût pixel par ~1.8x
      const maxDpr = width * height > 1920 * 1080 ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateRect();
    };

    resize();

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
      const localX = e.clientX - rectLeft;
      const localY = e.clientY - rectTop;
      if (localY < 0 || localY > rectHeight || localX < 0 || localX > rectWidth) {
        pointer.tx = 0;
        pointer.ty = 0;
        pointer.active = false;
        return;
      }
      pointer.tx = (localX / rectWidth - 0.5) * 2;
      pointer.ty = (localY / rectHeight - 0.5) * 2;
      pointer.px = localX;
      pointer.py = localY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.tx = 0;
      pointer.ty = 0;
      pointer.active = false;
    };

    // Buffers pré-alloués (zéro allocation mémoire par frame)
    const baseMat = new Float64Array(4);
    const arrowStateBuf = new Float32Array(MAX_CELLS * STATE_STRIDE);
    const arrowStateInit = new Uint8Array(MAX_CELLS);
    // Chaque flèche stocke 8 floats : [startX, startY, endX, endY, c1x, c1y, c2x, c2y]
    const bucketCoords: Float32Array[] = Array.from(
      { length: ALPHA_BUCKETS },
      () => new Float32Array(MAX_CELLS * 8),
    );
    const bucketCounts = new Int32Array(ALPHA_BUCKETS);

    const drawFrame = (elapsedSec: number, dtSec: number) => {
      // Fond opaque direct (plus rapide que clearRect + compositing alpha)
      ctx.fillStyle = '#050506';
      ctx.fillRect(0, 0, width, height);

      // Déplacement GPU du halo ambiant (zéro rasterisation CPU)
      if (glowEl) {
        const gxOffset = width * (Math.sin(elapsedSec * 0.14) * 0.08 + pointer.x * 0.03);
        const gyOffset = height * (Math.cos(elapsedSec * 0.11) * 0.05 + pointer.y * 0.025);
        glowEl.style.transform = `translate3d(${gxOffset.toFixed(1)}px, ${gyOffset.toFixed(1)}px, 0)`;
      }

      const unit = Math.min(Math.max(Math.min(width, height) * 0.135, 76), 132);
      const originX = width * 0.5 - pointer.x * 16;
      const originY = height * 0.5 - pointer.y * 12;

      sampleMatrixInto(elapsedSec, baseMat);
      const m0 = baseMat[0] + pointer.x * 0.045;
      const m1 = baseMat[1] + pointer.y * 0.03;
      const m2 = baseMat[2] - pointer.y * 0.035;
      const m3 = baseMat[3] - pointer.x * 0.025;

      const maxSpan = Math.ceil(Math.hypot(width, height) / unit) + 2;
      const halfSpan = Math.min(maxSpan, MAX_HALF_SPAN);

      // 1. Grille cartésienne de référence (2 draw calls au total)
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.026)';
      ctx.beginPath();
      const spanPx = halfSpan * unit;
      const minX = originX - spanPx;
      const maxX = originX + spanPx;
      const minY = originY - spanPx;
      const maxY = originY + spanPx;
      for (let i = -halfSpan; i <= halfSpan; i++) {
        const px = originX + i * unit;
        ctx.moveTo(px, minY);
        ctx.lineTo(px, maxY);

        const py = originY - i * unit;
        ctx.moveTo(minX, py);
        ctx.lineTo(maxX, py);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(244, 244, 242, 0.055)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(minX, originY);
      ctx.lineTo(maxX, originY);
      ctx.moveTo(originX, minY);
      ctx.lineTo(originX, maxY);
      ctx.stroke();

      // 2. Grille linéaire transformée : 2 draw calls batchés (lignes + axes) au lieu de ~46
      const uM0 = m0 * unit;
      const uM1 = m1 * unit;
      const uM2 = m2 * unit;
      const uM3 = m3 * unit;

      ctx.strokeStyle = 'rgba(244, 244, 242, 0.058)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let i = -halfSpan; i <= halfSpan; i++) {
        if (i === 0) continue;
        // Ligne verticale (i, -halfSpan) -> (i, halfSpan)
        ctx.moveTo(originX + uM0 * i - uM2 * halfSpan, originY - (uM1 * i - uM3 * halfSpan));
        ctx.lineTo(originX + uM0 * i + uM2 * halfSpan, originY - (uM1 * i + uM3 * halfSpan));
        // Ligne horizontale (-halfSpan, i) -> (halfSpan, i)
        ctx.moveTo(originX - uM0 * halfSpan + uM2 * i, originY - (-uM1 * halfSpan + uM3 * i));
        ctx.lineTo(originX + uM0 * halfSpan + uM2 * i, originY - (uM1 * halfSpan + uM3 * i));
      }
      ctx.stroke();

      // Axes transformés (i === 0)
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.14)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(originX - uM2 * halfSpan, originY + uM3 * halfSpan);
      ctx.lineTo(originX + uM2 * halfSpan, originY - uM3 * halfSpan);
      ctx.moveTo(originX - uM0 * halfSpan, originY + uM1 * halfSpan);
      ctx.lineTo(originX + uM0 * halfSpan, originY - uM1 * halfSpan);
      ctx.stroke();

      // 3. Parallélogramme unitaire transformé
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + uM0, originY - uM1);
      ctx.lineTo(originX + uM0 + uM2, originY - (uM1 + uM3));
      ctx.lineTo(originX + uM2, originY - uM3);
      ctx.closePath();
      ctx.fillStyle = 'rgba(244, 244, 242, 0.028)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.12)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // 4. Champ de flèches : accumulé dans 10 paliers d'opacité (~10 draw calls au lieu de ~750)
      bucketCounts.fill(0);

      const influenceRadius = 260;
      const invInfluence = 1 / influenceRadius;
      const influenceRadiusSq = influenceRadius * influenceRadius;
      const invMaxNorm = 1 / (Math.max(width, height) * 0.52);
      const halfW = width * 0.5;
      const halfH = height * 0.5;
      const invHalfW = 1 / halfW;
      const invFlankH = 1 / (height * 0.45);
      const followRate = dtSec <= 0 ? 1 : 1 - Math.exp(-10 * dtSec);
      const boostRate = dtSec <= 0 ? 1 : 1 - Math.exp(-8 * dtSec);
      const hasPointer = pointer.strength > 0.005;
      const waveT1 = elapsedSec * 0.28;
      const waveT2 = elapsedSec * 0.24;
      const bucketScale = ALPHA_BUCKETS / (ALPHA_MAX - ALPHA_MIN);

      const limit = halfSpan - 1;
      for (let gx = -limit; gx <= limit; gx++) {
        const rowOffset = (gx + MAX_HALF_SPAN) * GRID_STRIDE;
        const m0gx = m0 * gx;
        const m1gx = m1 * gx;
        const w1x = waveT1 + gx * 0.45;
        const w2x = waveT2 + gx * 0.35;

        for (let gy = -limit; gy <= limit; gy++) {
          if (gx === 0 && gy === 0) continue;

          const tx = m0gx + m2 * gy;
          const ty = m1gx + m3 * gy;
          const sx = originX + tx * unit;
          const sy = originY - ty * unit;
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

          const normDist = Math.hypot(sx - originX, sy - originY) * invMaxNorm;
          if (normDist > 1.15) continue;

          const edgeX = Math.abs(sx - halfW) * invHalfW;
          const edgeY = Math.abs(sy - halfH) * invFlankH;
          const flankMask = smoothstep(0.45, 0.95, edgeX) * (1 - smoothstep(0.45, 0.95, edgeY));
          const headerFade = 1 - flankMask * 0.42;

          const dxBase = tx - gx + Math.cos(w1x + gy * 0.35) * 0.24;
          const dyBase = -(ty - gy) + Math.sin(w2x - gy * 0.45) * 0.24;
          const baseMag = Math.hypot(dxBase, dyBase);
          const baseUx = baseMag > 0.0001 ? dxBase / baseMag : 1;
          const baseUy = baseMag > 0.0001 ? dyBase / baseMag : 0;

          const cellIdx = rowOffset + (gy + MAX_HALF_SPAN);
          const off = cellIdx * STATE_STRIDE;
          if (arrowStateInit[cellIdx] === 0) {
            arrowStateBuf[off] = baseUx;
            arrowStateBuf[off + 1] = baseUy;
            arrowStateBuf[off + 2] = baseUx;
            arrowStateBuf[off + 3] = baseUy;
            arrowStateBuf[off + 4] = 0;
            arrowStateInit[cellIdx] = 1;
          }

          let targetVx = baseUx;
          let targetVy = baseUy;
          let targetBoost = 0;

          if (hasPointer) {
            const cdx = pointer.px - sx;
            const cdy = pointer.py - sy;
            const cdistSq = cdx * cdx + cdy * cdy;
            if (cdistSq < influenceRadiusSq) {
              const cdist = Math.sqrt(cdistSq);
              const radial = smoothstep(0, 1, 1 - cdist * invInfluence);
              const lock = Math.min(1, radial * 1.45) * pointer.strength;
              if (cdist > 4) {
                arrowStateBuf[off + 2] = cdx / cdist;
                arrowStateBuf[off + 3] = cdy / cdist;
              }
              targetVx = baseUx * (1 - lock) + arrowStateBuf[off + 2] * lock;
              targetVy = baseUy * (1 - lock) + arrowStateBuf[off + 3] * lock;
              targetBoost = radial * pointer.strength * 0.14;
            }
          }

          const vx = arrowStateBuf[off] + (targetVx - arrowStateBuf[off]) * followRate;
          const vy = arrowStateBuf[off + 1] + (targetVy - arrowStateBuf[off + 1]) * followRate;
          const boost = arrowStateBuf[off + 4] + (targetBoost - arrowStateBuf[off + 4]) * boostRate;
          arrowStateBuf[off] = vx;
          arrowStateBuf[off + 1] = vy;
          arrowStateBuf[off + 4] = boost;

          const vecMag = Math.hypot(vx, vy);
          const ux = vecMag > 0.001 ? vx / vecMag : baseUx;
          const uy = vecMag > 0.001 ? vy / vecMag : baseUy;

          const len = 10 + Math.min(10, baseMag * 9.5) + boost * 24;
          const alpha = (0.08 + Math.max(0, 1 - normDist) * 0.095 + boost) * headerFade;

          let b = ((alpha - ALPHA_MIN) * bucketScale) | 0;
          if (b < 0) b = 0;
          else if (b >= ALPHA_BUCKETS) b = ALPHA_BUCKETS - 1;

          const endX = sx + ux * (len * 0.65);
          const endY = sy + uy * (len * 0.65);

          // Pointe chevron calculée par rotation vectorielle directe (0 trigonométrie)
          const buf = bucketCoords[b];
          const ptr = bucketCounts[b] * 8;
          buf[ptr] = sx - ux * (len * 0.35);
          buf[ptr + 1] = sy - uy * (len * 0.35);
          buf[ptr + 2] = endX;
          buf[ptr + 3] = endY;
          buf[ptr + 4] = endX - (ux * COS_CHEVRON + uy * SIN_CHEVRON) * CHEVRON_SIZE;
          buf[ptr + 5] = endY - (uy * COS_CHEVRON - ux * SIN_CHEVRON) * CHEVRON_SIZE;
          buf[ptr + 6] = endX - (ux * COS_CHEVRON - uy * SIN_CHEVRON) * CHEVRON_SIZE;
          buf[ptr + 7] = endY - (uy * COS_CHEVRON + ux * SIN_CHEVRON) * CHEVRON_SIZE;
          bucketCounts[b]++;
        }
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 0.8;
      for (let b = 0; b < ALPHA_BUCKETS; b++) {
        const count = bucketCounts[b];
        if (count === 0) continue;
        const buf = bucketCoords[b];
        ctx.strokeStyle = BUCKET_STYLES[b];
        ctx.beginPath();
        for (let k = 0; k < count; k++) {
          const p = k * 8;
          ctx.moveTo(buf[p], buf[p + 1]);
          ctx.lineTo(buf[p + 2], buf[p + 3]);
          ctx.moveTo(buf[p + 4], buf[p + 5]);
          ctx.lineTo(buf[p + 2], buf[p + 3]);
          ctx.lineTo(buf[p + 6], buf[p + 7]);
        }
        ctx.stroke();
      }

      // 5. Vecteurs principaux depuis l'origine
      for (let i = 0; i < SAMPLE_VECTORS.length; i++) {
        const vec = SAMPLE_VECTORS[i];
        const restX = originX + vec.x * unit;
        const restY = originY - vec.y * unit;
        const tipX = originX + (m0 * vec.x + m2 * vec.y) * unit;
        const tipY = originY - (m1 * vec.x + m3 * vec.y) * unit;

        const dx = tipX - originX;
        const dy = tipY - originY;
        const mag = Math.hypot(dx, dy) || 1;
        const ux = dx / mag;
        const uy = dy / mag;

        if (vec.showTrace) {
          ctx.setLineDash([3, 5]);
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = vec.traceStyle;
          ctx.beginPath();
          ctx.moveTo(restX, restY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.arc(restX, restY, vec.isBasis ? 2.4 : 1.7, 0, Math.PI * 2);
          ctx.strokeStyle = vec.ringStyle;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }

        const shaftEndX = tipX - ux * (vec.headSize * 0.55);
        const shaftEndY = tipY - uy * (vec.headSize * 0.55);
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(shaftEndX, shaftEndY);
        ctx.strokeStyle = vec.strokeStyle;
        ctx.lineWidth = vec.width;
        ctx.stroke();

        // Pointe pleine sans trigonométrie
        const hx1 = tipX - (ux * COS_FILLED + uy * SIN_FILLED) * vec.headSize;
        const hy1 = tipY - (uy * COS_FILLED - ux * SIN_FILLED) * vec.headSize;
        const hx2 = tipX - (ux * COS_FILLED - uy * SIN_FILLED) * vec.headSize;
        const hy2 = tipY - (uy * COS_FILLED + ux * SIN_FILLED) * vec.headSize;
        ctx.fillStyle = vec.fillStyle;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(hx1, hy1);
        ctx.lineTo(hx2, hy2);
        ctx.closePath();
        ctx.fill();
      }

      // Point d'origine
      ctx.beginPath();
      ctx.arc(originX, originY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#050506';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 244, 242, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    };

    if (prefersReducedMotion) {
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

      const deltaMs = now - lastTime;
      if (deltaMs < MIN_FRAME_MS) {
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      const elapsed = (now - startTime) * 0.001;
      const dt = Math.min(0.05, Math.max(0.001, deltaMs * 0.001));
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
      if (shouldRun()) startLoop();
      else stopLoop();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (shouldRun()) startLoop();
        else stopLoop();
      },
      { threshold: 0 },
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibility);

    startLoop();

    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateRect);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <div className="vector-viewport" aria-hidden="true">
      <canvas ref={canvasRef} className="vector-canvas" />
      <div ref={glowRef} className="vector-glow" />
    </div>
  );
}
