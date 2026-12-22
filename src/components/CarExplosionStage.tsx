import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Sparkles,
  Download,
  Lock,
  CheckCircle2,
  Gauge,
  Film,
  Shield,
} from 'lucide-react';
import type { AppCatalogItem, ThemeScene, TrialDurationDays } from '../data/catalog';
import { AppIcon } from './AppIcon';
import { revealAudio } from '../utils/audioSfx';
import type { LicenseStatus } from '../utils/licenseStore';

export type StagePhase = 'entering' | 'idle' | 'charging' | 'exploding' | 'revealed';

interface CarExplosionStageProps {
  app: AppCatalogItem;
  scene: ThemeScene;
  trialDays: TrialDurationDays;
  licenseStatus: LicenseStatus;
  remainingCompact: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  slowMoUltra: boolean;
  onToggleSlowMo: () => void;
  protectVisual: boolean;
  watermarkText: string;
  onTriggerRevealComplete: () => void;
  onOpenInstallModal: () => void;
  onOpenLicenseModal: () => void;
  isPublicFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  externalTriggerKey?: number;
}

interface Shard {
  pts: Array<{ x: number; y: number }>;
  cx: number;
  cy: number;
  originX: number;
  originY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  spinPhase: number;
  spinSpeed: number;
  depth: number;
  z: number;
  isGlassHitter: boolean;
  hasHitGlass: boolean;
  hitTime: number;
  opacity: number;
  warmth: number;
  drawOffsetX: number;
  drawOffsetY: number;
}

interface Particle {
  kind: 'spark' | 'smoke' | 'ember' | 'splinter';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  maxSize: number;
  life: number;
  maxLife: number;
  alpha: number;
  color: string;
  angle: number;
  vAngle: number;
}

interface GlassCrackBranch {
  points: Array<{ x: number; y: number }>;
  width: number;
  alpha: number;
}

interface GlassCrack {
  x: number;
  y: number;
  createdAt: number;
  branches: GlassCrackBranch[];
  rings: Array<{ r: number; segments: Array<{ a: number; rMul: number }> }>;
}

function drawProtectiveWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  subtle = true,
) {
  const label = text.trim() || 'AutoReveal';
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-22 * Math.PI) / 180);

  // Subtle diagonal optical sheen lines embedded in canvas pixels
  ctx.strokeStyle = subtle ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  const diag = Math.hypot(width, height);
  for (let y = -diag; y < diag; y += 34) {
    ctx.beginPath();
    ctx.moveTo(-diag, y);
    ctx.lineTo(diag, y);
    ctx.stroke();
  }

  // Diagonal repeating brand mark
  const fontSize = Math.max(12, Math.round(width * 0.017));
  ctx.font = `600 ${fontSize}px Archivo, system-ui, sans-serif`;
  ctx.fillStyle = subtle ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.16)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const stepX = Math.max(210, Math.round(width * 0.27));
  const stepY = Math.max(96, Math.round(height * 0.24));
  for (let row = -3; row <= 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const offsetX = row % 2 === 0 ? 0 : stepX * 0.5;
      ctx.fillText(label, col * stepX + offsetX, row * stepY);
    }
  }
  ctx.restore();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  width: number,
  height: number,
  accentHex: string,
) {
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, width, height);
  if (img && img.naturalWidth > 0) {
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const stageAspect = width / height;
    let dw = width;
    let dh = height;
    let dx = 0;
    let dy = 0;
    if (imgAspect > stageAspect) {
      dh = height;
      dw = height * imgAspect;
      dx = (width - dw) / 2;
    } else {
      dw = width;
      dh = width / imgAspect;
      dy = (height - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#27272A');
    grad.addColorStop(0.5, accentHex);
    grad.addColorStop(1, '#09090B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
}

function createGlassCrack(x: number, y: number, scale: number, createdAt: number): GlassCrack {
  const mainBranches = 6 + Math.floor(Math.random() * 4);
  const branches: GlassCrackBranch[] = [];
  const baseRadius = (75 + Math.random() * 85) * scale;

  for (let i = 0; i < mainBranches; i++) {
    const baseAngle = (Math.PI * 2 * i) / mainBranches + (Math.random() - 0.5) * 0.42;
    const len = baseRadius * (0.65 + Math.random() * 0.72);
    const segs = 5 + Math.floor(Math.random() * 4);
    const pts: Array<{ x: number; y: number }> = [{ x, y }];
    let curX = x;
    let curY = y;
    let curAngle = baseAngle;

    for (let s = 1; s <= segs; s++) {
      const step = (len / segs) * (0.75 + Math.random() * 0.5);
      curAngle += (Math.random() - 0.5) * 0.36;
      curX += Math.cos(curAngle) * step;
      curY += Math.sin(curAngle) * step;
      pts.push({ x: curX, y: curY });

      if (s >= 2 && s <= segs - 1 && Math.random() > 0.45) {
        const subAngle = curAngle + (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.55);
        const subLen = len * (0.22 + Math.random() * 0.25);
        const subPts = [{ x: curX, y: curY }];
        let sx = curX;
        let sy = curY;
        let sa = subAngle;
        for (let k = 0; k < 3; k++) {
          sa += (Math.random() - 0.5) * 0.3;
          sx += Math.cos(sa) * (subLen / 3);
          sy += Math.sin(sa) * (subLen / 3);
          subPts.push({ x: sx, y: sy });
        }
        branches.push({ points: subPts, width: 0.75, alpha: 0.58 });
      }
    }

    branches.push({
      points: pts,
      width: 1.15 + Math.random() * 0.75,
      alpha: 0.85,
    });
  }

  const ringCount = 2 + Math.floor(Math.random() * 2);
  const rings: GlassCrack['rings'] = [];
  for (let r = 1; r <= ringCount; r++) {
    const rad = (16 + r * 20) * scale;
    const steps = 10 + r * 2;
    const segments: Array<{ a: number; rMul: number }> = [];
    for (let j = 0; j < steps; j++) {
      segments.push({
        a: (Math.PI * 2 * j) / steps + (Math.random() - 0.5) * 0.14,
        rMul: 0.82 + Math.random() * 0.36,
      });
    }
    rings.push({ r: rad, segments });
  }

  return { x, y, createdAt, branches, rings };
}

export const CarExplosionStage: React.FC<CarExplosionStageProps> = ({
  app,
  scene,
  trialDays,
  licenseStatus,
  remainingCompact,
  soundEnabled,
  onToggleSound,
  slowMoUltra,
  onToggleSlowMo,
  protectVisual,
  watermarkText,
  onTriggerRevealComplete,
  onOpenInstallModal,
  onOpenLicenseModal,
  isPublicFullscreen = false,
  onToggleFullscreen,
  externalTriggerKey = 0,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const sceneBufferRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastExternalKeyRef = useRef<number>(externalTriggerKey);

  const [phase, setPhase] = useState<StagePhase>('entering');
  const [imgVersion, setImgVersion] = useState(0);
  const [shakeClass, setShakeClass] = useState('');
  const [crackCount, setCrackCount] = useState(0);
  const [slowMoBadge, setSlowMoBadge] = useState<'normal' | 'slow' | 'settled'>('normal');

  const stopAnimation = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const triggerShake = useCallback((kind: 'heavy' | 'glass') => {
    setShakeClass('');
    requestAnimationFrame(() => {
      setShakeClass(kind === 'heavy' ? 'animate-shake-heavy' : 'animate-shake-glass');
      window.setTimeout(() => setShakeClass(''), kind === 'heavy' ? 500 : 240);
    });
  }, []);

  const measureAndResizeCanvas = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return null;
    const rect = container.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect.width));
    const height = Math.max(180, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
    return { canvas, width, height, dpr };
  }, []);

  // Draw static parked frame directly onto canvas (zero bare <img> exposed)
  const paintParkedFrame = useCallback(
    (brightness = 1) => {
      const sized = measureAndResizeCanvas();
      if (!sized) return;
      const { canvas, width, height, dpr } = sized;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      drawCoverImage(ctx, imgRef.current, width, height, scene.accentGlow);

      if (brightness > 1.01) {
        ctx.fillStyle = `rgba(255, 224, 178, ${Math.min(0.65, (brightness - 1) * 0.45)})`;
        ctx.fillRect(0, 0, width, height);
      }

      if (protectVisual) {
        drawProtectiveWatermark(ctx, width, height, watermarkText, true);
      }
      ctx.restore();
    },
    [measureAndResizeCanvas, protectVisual, scene.accentGlow, watermarkText],
  );

  // Pure marketing entrance animation: NO text, NO buttons until parked!
  const playEntranceAnimation = useCallback(() => {
    stopAnimation();
    setCrackCount(0);
    setSlowMoBadge('normal');
    setShakeClass('');
    setPhase('entering');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      paintParkedFrame(1);
      setPhase('idle');
      return;
    }

    const durationMs = 2150;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth automotive braking curve (fast approach -> graceful settle/park)
      const easeOut = 1 - Math.pow(1 - t, 3.2);
      // Subtle suspension bounce at the very end when stopping
      const settle = t > 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) * 0.008 : 0;

      const sized = measureAndResizeCanvas();
      if (!sized) return;
      const { canvas, width, height, dpr } = sized;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let tx = 0;
      let ty = 0;
      let scale = 1.0;
      let rot = 0;
      let alpha = 1.0;
      let flareX = width * 0.5;
      let flareY = height * 0.6;

      if (scene.variant === 'auto') {
        tx = (1 - easeOut) * width * 0.34 - settle * width * 0.6;
        ty = settle * height * 0.6;
        scale = 1.12 - 0.12 * easeOut;
        rot = (1 - easeOut) * -0.012 + settle * 0.35;
        flareX = width * (0.85 - easeOut * 0.58);
        flareY = height * 0.6;
      } else if (scene.variant === 'avion') {
        tx = (1 - easeOut) * width * 0.3;
        ty = (1 - easeOut) * -height * 0.18 + settle * height * 0.45;
        scale = 1.16 - 0.16 * easeOut;
        rot = (1 - easeOut) * -0.045;
        flareX = width * (0.8 - easeOut * 0.45);
        flareY = height * (0.28 + easeOut * 0.25);
      } else if (scene.variant === 'flores') {
        scale = 1.24 - 0.24 * easeOut + settle * 0.6;
        ty = (1 - easeOut) * height * 0.06;
        alpha = Math.min(1, 0.25 + easeOut * 0.75);
      } else if (scene.variant === 'animal') {
        tx = (1 - easeOut) * -width * 0.22;
        scale = 1.14 - 0.14 * easeOut;
        ty = settle * height * 0.35;
        flareX = width * (0.2 + easeOut * 0.52);
        flareY = height * 0.48;
      } else {
        // Cápsula descends smoothly onto pedestal
        ty = (1 - easeOut) * -height * 0.22 + settle * height * 0.8;
        scale = 1.18 - 0.18 * easeOut;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, width, height);

      // Motion reveal subject
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(width / 2 + tx, height / 2 + ty);
      ctx.rotate(rot);
      ctx.scale(scale, scale);
      ctx.translate(-width / 2, -height / 2);
      drawCoverImage(ctx, imgRef.current, width, height, scene.accentGlow);
      ctx.restore();

      // Cinematic moving light / headlight streak while approaching
      if (t < 0.85) {
        const streakAlpha = Math.sin((t / 0.85) * Math.PI) * 0.4;
        const grad = ctx.createRadialGradient(flareX, flareY, 10, flareX, flareY, width * 0.45);
        grad.addColorStop(0, `rgba(255, 232, 185, ${streakAlpha})`);
        grad.addColorStop(0.5, `rgba(229, 169, 60, ${streakAlpha * 0.3})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Soft dark vignette fade-in for pure cinema mood
      const edgeFade = Math.max(0, (1 - t) * 0.45);
      if (edgeFade > 0.01) {
        ctx.fillStyle = `rgba(0, 0, 0, ${edgeFade})`;
        ctx.fillRect(0, 0, width, height);
      }

      if (protectVisual) {
        drawProtectiveWatermark(ctx, width, height, watermarkText, true);
      }

      ctx.restore();

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        paintParkedFrame(1);
        setPhase('idle');
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [measureAndResizeCanvas, paintParkedFrame, protectVisual, scene.accentGlow, scene.variant, stopAnimation, watermarkText]);

  // Load new scene image whenever scene changes, then auto-play clean button-free entrance!
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      imgRef.current = img;
      setImgVersion((v) => v + 1);
      playEntranceAnimation();
    };
    img.onerror = () => {
      if (!active) return;
      imgRef.current = null;
      setImgVersion((v) => v + 1);
      playEntranceAnimation();
    };
    img.src = scene.imageUrl;

    return () => {
      active = false;
      stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.id]);

  // Repaint parked canvas if watermark toggle/text changes while parked
  useEffect(() => {
    if (phase === 'idle') {
      paintParkedFrame(1);
    }
  }, [imgVersion, paintParkedFrame, phase, protectVisual, watermarkText]);

  // Keep canvas crisp on resize when parked
  useEffect(() => {
    const onResize = () => {
      if (phase === 'idle') {
        paintParkedFrame(1);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [paintParkedFrame, phase]);

  const startExplosionSimulation = useCallback(() => {
    const sized = measureAndResizeCanvas();
    if (!sized) return;
    const { canvas, width, height, dpr } = sized;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Offscreen snapshot of scene with optional watermark baked into flying shards
    const buffer = document.createElement('canvas');
    buffer.width = width;
    buffer.height = height;
    const bctx = buffer.getContext('2d');
    if (bctx) {
      drawCoverImage(bctx, imgRef.current, width, height, scene.accentGlow);
      if (protectVisual) {
        drawProtectiveWatermark(bctx, width, height, watermarkText, true);
      }
    }
    sceneBufferRef.current = buffer;

    const epicX = width * scene.mountX;
    const epicY = height * 0.56;

    const cols = width < 640 ? 9 : 12;
    const rows = width < 640 ? 5 : 7;
    const cellW = width / cols;
    const cellH = height / rows;

    const gridPts: Array<Array<{ x: number; y: number }>> = [];
    for (let r = 0; r <= rows; r++) {
      const rowArr: Array<{ x: number; y: number }> = [];
      for (let c = 0; c <= cols; c++) {
        const edgeX = c === 0 || c === cols;
        const edgeY = r === 0 || r === rows;
        const jx = edgeX ? 0 : (Math.random() - 0.5) * cellW * 0.56;
        const jy = edgeY ? 0 : (Math.random() - 0.5) * cellH * 0.56;
        rowArr.push({ x: c * cellW + jx, y: r * cellH + jy });
      }
      gridPts.push(rowArr);
    }

    const shards: Shard[] = [];
    const buildShard = (
      p1: { x: number; y: number },
      p2: { x: number; y: number },
      p3: { x: number; y: number },
    ) => {
      const cx = (p1.x + p2.x + p3.x) / 3;
      const cy = (p1.y + p2.y + p3.y) / 3;
      const dx = cx - epicX;
      const dy = cy - epicY;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;

      const inFocus = cy > height * 0.14 && cy < height * 0.88 && cx > width * 0.08 && cx < width * 0.94;
      const speedBase = inFocus ? 980 + Math.random() * 880 : 520 + Math.random() * 520;
      const spread = (Math.random() - 0.5) * 0.5;
      const angle = Math.atan2(dirY, dirX) + spread;
      const depth = inFocus ? Math.random() : Math.random() * 0.45;

      shards.push({
        pts: [
          { x: p1.x - cx, y: p1.y - cy },
          { x: p2.x - cx, y: p2.y - cy },
          { x: p3.x - cx, y: p3.y - cy },
        ],
        cx,
        cy,
        originX: cx,
        originY: cy,
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speedBase,
        vy: Math.sin(angle) * speedBase - (inFocus ? 160 + Math.random() * 240 : 60),
        angle: 0,
        vAngle: (Math.random() - 0.5) * 14,
        spinPhase: Math.random() * Math.PI * 2,
        spinSpeed: 3 + Math.random() * 7,
        depth,
        z: 1,
        isGlassHitter: false,
        hasHitGlass: false,
        hitTime: 0,
        opacity: 1,
        warmth: inFocus && dist < width * 0.25 ? 0.65 : 0.2,
        drawOffsetX: cx,
        drawOffsetY: cy,
      });
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tl = gridPts[r][c];
        const tr = gridPts[r][c + 1];
        const bl = gridPts[r + 1][c];
        const br = gridPts[r + 1][c + 1];
        if (Math.random() > 0.5) {
          buildShard(tl, tr, br);
          buildShard(tl, br, bl);
        } else {
          buildShard(tl, tr, bl);
          buildShard(tr, br, bl);
        }
      }
    }

    const candidates = shards.filter(
      (s) =>
        s.originX > width * 0.2 &&
        s.originX < width * 0.8 &&
        s.originY > height * 0.25 &&
        s.originY < height * 0.78,
    );
    const hitTargets = [
      { x: width * 0.2, y: height * 0.26, hitAt: 0.52 },
      { x: width * 0.79, y: height * 0.3, hitAt: 0.86 },
      { x: width * 0.16, y: height * 0.71, hitAt: 1.24 },
      { x: width * 0.82, y: height * 0.68, hitAt: 1.68 },
      { x: width * 0.34, y: height * 0.19, hitAt: 2.15 },
    ];
    hitTargets.forEach((target, idx) => {
      const s = candidates[(idx * 7) % Math.max(1, candidates.length)];
      if (!s) return;
      s.isGlassHitter = true;
      s.depth = 1;
      s.hitTime = target.hitAt;
      s.vx = (target.x - s.originX) / target.hitAt;
      s.vy = (target.y - s.originY) / target.hitAt;
      s.vAngle = (idx % 2 === 0 ? 1 : -1) * (8 + Math.random() * 6);
    });

    const particles: Particle[] = [];
    const sparkCount = width < 640 ? 70 : 120;
    const sparkPalette =
      scene.variant === 'flores'
        ? ['#FDE68A', '#FDA4AF', '#FB7185', '#E11D48', '#FFFFFF']
        : ['#FEF08A', '#FBBF24', '#F97316', '#EF4444', '#FFFFFF'];

    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 280 + Math.random() * 1150;
      particles.push({
        kind: i % 3 === 0 ? 'ember' : 'spark',
        x: epicX + (Math.random() - 0.5) * 90,
        y: epicY + (Math.random() - 0.5) * 55,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        size: i % 3 === 0 ? 2.8 + Math.random() * 3.8 : 1.5 + Math.random() * 2.5,
        maxSize: 6,
        life: 0,
        maxLife: 2.2 + Math.random() * 3.6,
        alpha: 1,
        color: sparkPalette[i % sparkPalette.length],
        angle: a,
        vAngle: (Math.random() - 0.5) * 6,
      });
    }

    const smokeCount = width < 640 ? 24 : 40;
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 440;
      const warm = i % 4 === 0;
      particles.push({
        kind: 'smoke',
        x: epicX + (Math.random() - 0.5) * 140,
        y: epicY + (Math.random() - 0.5) * 70,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 55,
        size: 32 + Math.random() * 42,
        maxSize: 130 + Math.random() * 120,
        life: 0,
        maxLife: 3.4 + Math.random() * 3.2,
        alpha: warm ? 0.55 : 0.62,
        color: warm ? (scene.variant === 'flores' ? '#BE123C' : '#EA580C') : '#18181B',
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 1.2,
      });
    }

    const cracks: GlassCrack[] = [];
    let revealedTriggered = false;
    let enteredSlowMo = false;
    let simTime = 0;
    let lastTimestamp = performance.now();
    let localCrackCount = 0;

    triggerShake('heavy');
    revealAudio.playExplosionAndSlowMo();
    setSlowMoBadge('normal');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      simTime += rawDt;

      let timeScale = 1.0;
      if (simTime > 0.24 && simTime < 0.85) {
        const p = (simTime - 0.24) / 0.61;
        const ease = 1 - Math.pow(1 - p, 3);
        const target = slowMoUltra ? 0.095 : 0.16;
        timeScale = 1.0 - (1.0 - target) * ease;
        if (p > 0.2 && !enteredSlowMo) {
          enteredSlowMo = true;
          setSlowMoBadge('slow');
        }
      } else if (simTime >= 0.85) {
        const settleP = Math.min(1, (simTime - 0.85) / 4.2);
        const target = slowMoUltra ? 0.095 : 0.16;
        timeScale = target + settleP * 0.08;
      }

      const dt = prefersReduced ? rawDt * 1.4 : rawDt * timeScale;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, width, height);

      const coreGlow = Math.max(0, 1 - simTime / 2.9);
      if (coreGlow > 0.01) {
        const rad = Math.max(width, height) * (0.28 + Math.min(0.45, simTime * 0.32));
        const g = ctx.createRadialGradient(epicX, epicY, 8, epicX, epicY, rad);
        g.addColorStop(0, `rgba(254, 240, 138, ${coreGlow * 0.88})`);
        g.addColorStop(
          0.28,
          scene.variant === 'flores'
            ? `rgba(225, 29, 72, ${coreGlow * 0.65})`
            : `rgba(249, 115, 22, ${coreGlow * 0.65})`,
        );
        g.addColorStop(0.62, `rgba(185, 28, 28, ${coreGlow * 0.32})`);
        g.addColorStop(1, 'rgba(7, 7, 9, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      if (simTime < 1.35) {
        const swProg = simTime / 1.35;
        const swRadius = 25 + Math.pow(swProg, 0.55) * Math.max(width, height) * 0.72;
        ctx.save();
        ctx.beginPath();
        ctx.arc(epicX, epicY, swRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 237, 213, ${(1 - swProg) * 0.72})`;
        ctx.lineWidth = Math.max(1.5, (1 - swProg) * 26);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.kind !== 'smoke') continue;
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.965;
        p.vy *= 0.965;
        p.vy -= 18 * dt;
        const progress = Math.min(1, p.life / p.maxLife);
        const curSize = p.size + (p.maxSize - p.size) * Math.pow(progress, 0.6);
        const fade = Math.max(0, (1 - Math.pow(progress, 1.4)) * p.alpha);
        if (fade <= 0.01) continue;

        const sg = ctx.createRadialGradient(p.x, p.y, curSize * 0.1, p.x, p.y, curSize);
        if (p.color !== '#18181B') {
          sg.addColorStop(0, `rgba(249, 115, 22, ${fade * 0.55})`);
          sg.addColorStop(0.5, `rgba(124, 45, 18, ${fade * 0.35})`);
          sg.addColorStop(1, 'rgba(9, 9, 11, 0)');
        } else {
          sg.addColorStop(0, `rgba(38, 38, 44, ${fade * 0.72})`);
          sg.addColorStop(0.6, `rgba(18, 18, 22, ${fade * 0.38})`);
          sg.addColorStop(1, 'rgba(9, 9, 11, 0)');
        }
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, curSize, 0, Math.PI * 2);
        ctx.fill();
      }

      const srcBuf = sceneBufferRef.current;
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];

        if (s.isGlassHitter) {
          if (!s.hasHitGlass) {
            const p = Math.min(1, simTime / s.hitTime);
            const eased = 1 - Math.pow(1 - p, 2.1);
            s.x = s.originX + s.vx * s.hitTime * eased;
            s.y = s.originY + s.vy * s.hitTime * eased;
            s.z = Math.max(0.18, 1 - eased * 0.82);
            s.angle += s.vAngle * dt * 1.1;
            s.spinPhase += s.spinSpeed * dt;

            if (simTime >= s.hitTime) {
              s.hasHitGlass = true;
              const crackScale = width < 640 ? 0.72 : 1.08;
              cracks.push(createGlassCrack(s.x, s.y, crackScale, simTime));
              localCrackCount += 1;
              setCrackCount(localCrackCount);
              revealAudio.playGlassCrack(0.85 + Math.random() * 0.35);
              triggerShake('glass');

              for (let k = 0; k < 14; k++) {
                const sa = Math.random() * Math.PI * 2;
                const ss = 120 + Math.random() * 380;
                particles.push({
                  kind: 'splinter',
                  x: s.x,
                  y: s.y,
                  vx: Math.cos(sa) * ss,
                  vy: Math.sin(sa) * ss - 40,
                  size: 3 + Math.random() * 7,
                  maxSize: 10,
                  life: 0,
                  maxLife: 1.8 + Math.random() * 1.8,
                  alpha: 0.9,
                  color: k % 2 === 0 ? '#E4E4E7' : '#BAE6FD',
                  angle: Math.random() * Math.PI * 2,
                  vAngle: (Math.random() - 0.5) * 14,
                });
              }

              s.vx = (Math.random() - 0.5) * 75;
              s.vy = 55 + Math.random() * 50;
              s.vAngle *= 0.25;
            }
          } else {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vy += 420 * dt;
            s.angle += s.vAngle * dt;
            s.opacity = Math.max(0.08, s.opacity - rawDt * 0.14);
          }
        } else {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= Math.pow(0.985, dt * 60);
          s.vy += 520 * dt;
          s.angle += s.vAngle * dt;
          s.spinPhase += s.spinSpeed * dt;
          if (simTime > 1.2) {
            s.opacity = Math.max(0, s.opacity - rawDt * 0.08);
          }
        }

        if (s.opacity <= 0.02 || !srcBuf) continue;
        const perspScale = s.isGlassHitter ? 1 + (1 - s.z) * 1.65 : 1 + s.depth * Math.min(0.45, simTime * 0.12);
        const tumble = Math.cos(s.spinPhase);
        const flipX = Math.abs(tumble) < 0.18 ? 0.18 * Math.sign(tumble || 1) : tumble;

        ctx.save();
        ctx.globalAlpha = s.opacity;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.scale(perspScale * flipX, perspScale);
        ctx.beginPath();
        ctx.moveTo(s.pts[0].x, s.pts[0].y);
        ctx.lineTo(s.pts[1].x, s.pts[1].y);
        ctx.lineTo(s.pts[2].x, s.pts[2].y);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(srcBuf, -s.drawOffsetX, -s.drawOffsetY);
        if (coreGlow > 0.08) {
          ctx.fillStyle = `rgba(251, 146, 60, ${coreGlow * s.warmth * 0.65})`;
          ctx.fill();
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = s.opacity * (s.isGlassHitter ? 0.72 : 0.35);
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.scale(perspScale * flipX, perspScale);
        ctx.beginPath();
        ctx.moveTo(s.pts[0].x, s.pts[0].y);
        ctx.lineTo(s.pts[1].x, s.pts[1].y);
        ctx.lineTo(s.pts[2].x, s.pts[2].y);
        ctx.closePath();
        ctx.strokeStyle = coreGlow > 0.25 ? '#FDBA74' : '#71717A';
        ctx.lineWidth = s.isGlassHitter ? 1.4 : 0.8;
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.kind === 'smoke') continue;
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.975;
        p.vy += (p.kind === 'ember' ? 95 : 360) * dt;
        p.angle += p.vAngle * dt;
        const fade = Math.max(0, 1 - p.life / p.maxLife);

        ctx.save();
        ctx.globalAlpha = fade * p.alpha;
        if (p.kind === 'splinter') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.45, p.size * 0.8);
          ctx.lineTo(-p.size * 0.55, p.size * 0.4);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'spark') {
          const streak = Math.min(28, Math.hypot(p.vx, p.vy) * 0.025);
          const ang = Math.atan2(p.vy, p.vx);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - Math.cos(ang) * streak, p.y - Math.sin(ang) * streak);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (simTime < 0.22) {
        const flashAlpha = Math.pow(1 - simTime / 0.22, 1.8) * 0.9;
        ctx.fillStyle = `rgba(255, 247, 237, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
      }

      for (let i = 0; i < cracks.length; i++) {
        const crack = cracks[i];
        const age = simTime - crack.createdAt;
        const crackAlpha = Math.min(1, age * 14);

        ctx.save();
        ctx.globalAlpha = crackAlpha;
        const ig = ctx.createRadialGradient(crack.x, crack.y, 1, crack.x, crack.y, 26);
        ig.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
        ig.addColorStop(0.35, 'rgba(226, 232, 240, 0.25)');
        ig.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.arc(crack.x, crack.y, 26, 0, Math.PI * 2);
        ctx.fill();

        crack.rings.forEach((ring) => {
          ctx.beginPath();
          ring.segments.forEach((seg, idx) => {
            const rx = crack.x + Math.cos(seg.a) * ring.r * seg.rMul;
            const ry = crack.y + Math.sin(seg.a) * ring.r * seg.rMul;
            if (idx === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          });
          ctx.closePath();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        });

        crack.branches.forEach((b) => {
          ctx.beginPath();
          b.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x + 1, pt.y + 1);
            else ctx.lineTo(pt.x + 1, pt.y + 1);
          });
          ctx.strokeStyle = `rgba(0, 0, 0, ${b.alpha * 0.65})`;
          ctx.lineWidth = b.width + 0.6;
          ctx.stroke();

          ctx.beginPath();
          b.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.strokeStyle = `rgba(241, 245, 249, ${b.alpha})`;
          ctx.lineWidth = b.width;
          ctx.stroke();
        });

        ctx.restore();
      }

      if (protectVisual) {
        drawProtectiveWatermark(ctx, width, height, watermarkText, true);
      }

      ctx.restore();

      if (!revealedTriggered && simTime >= 0.72) {
        revealedTriggered = true;
        setPhase('revealed');
        revealAudio.playSurvivorChime();
        onTriggerRevealComplete();
      }

      if (simTime < 8.5) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setSlowMoBadge('settled');
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [
    measureAndResizeCanvas,
    onTriggerRevealComplete,
    protectVisual,
    scene.accentGlow,
    scene.mountX,
    scene.variant,
    slowMoUltra,
    triggerShake,
    watermarkText,
  ]);

  const handleIgnite = useCallback(() => {
    if (phase !== 'idle') return;
    stopAnimation();
    setPhase('charging');
    paintParkedFrame(1.45);
    revealAudio.playCharge();
    window.setTimeout(() => {
      setPhase('exploding');
      startExplosionSimulation();
    }, 190);
  }, [paintParkedFrame, phase, startExplosionSimulation, stopAnimation]);

  const handleReset = useCallback(() => {
    playEntranceAnimation();
  }, [playEntranceAnimation]);

  useEffect(() => {
    if (externalTriggerKey !== lastExternalKeyRef.current) {
      lastExternalKeyRef.current = externalTriggerKey;
      stopAnimation();
      setCrackCount(0);
      setSlowMoBadge('normal');
      setPhase('charging');
      paintParkedFrame(1.45);
      revealAudio.playCharge();
      window.setTimeout(() => {
        setPhase('exploding');
        startExplosionSimulation();
      }, 190);
    }
  }, [externalTriggerKey, paintParkedFrame, startExplosionSimulation, stopAnimation]);

  const statusText =
    licenseStatus === 'licensed'
      ? 'Licencia activa'
      : licenseStatus === 'expired'
      ? 'Prueba vencida · Bloqueada'
      : licenseStatus === 'trial'
      ? `Prueba activa · ${remainingCompact}`
      : `Prueba lista · ${trialDays} días`;

  return (
    <div className={`relative w-full ${isPublicFullscreen ? 'max-w-6xl mx-auto' : ''}`}>
      <div
        ref={containerRef}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative w-full aspect-video overflow-hidden rounded-xl bg-[#070709] border border-white/10 shadow-2xl select-none ${shakeClass}`}
      >
        {/* Canvas draws BOTH entrance, parked protected image, and shatter VFX (no bare <img>) */}
        <canvas
          ref={canvasRef}
          onContextMenu={(e) => e.preventDefault()}
          className={`block w-full h-full ${phase === 'charging' ? 'animate-car-charge' : ''}`}
        />

        {/* During 'entering' phase: 100% pure marketing — ZERO text, ZERO buttons, ZERO badges */}
        {phase === 'entering' && (
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true" />
        )}

        {/* Parked phase: clickable invisible layer + mounted app box & buttons fade in smoothly */}
        {phase === 'idle' && (
          <button
            type="button"
            onClick={handleIgnite}
            aria-label={`${scene.actionLabel} para revelar ${app.name}`}
            className="group absolute inset-0 w-full h-full cursor-pointer text-left animate-hud-reveal"
          >
            {/* Measured bottom contrast scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20 pointer-events-none" />

            {/* App icon box mounted physically on the parked subject */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-300 group-hover:scale-105"
              style={{
                left: `${scene.mountX * 100}%`,
                top: `${scene.mountY * 100}%`,
              }}
            >
              <div
                className="absolute left-1/2 -bottom-3 -translate-x-1/2 w-20 h-5 rounded-full blur-md opacity-80"
                style={{ backgroundColor: scene.accentGlow }}
              />
              <div className="relative p-1.5 rounded-[22%] bg-black/55 backdrop-blur-sm border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.85)]">
                <AppIcon app={app} size={62} />
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-zinc-300 mb-1">
                  {scene.name} <span aria-hidden="true">·</span> Prueba de {trialDays} días
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {app.name}
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 self-start sm:self-auto px-5 py-2.5 rounded-lg bg-[#E5A93C] text-zinc-950 text-sm font-semibold shadow-lg transition-colors duration-200 group-hover:bg-[#f0b94f] whitespace-nowrap shrink-0">
                <Sparkles className="w-4 h-4" />
                <span>{scene.actionLabel}</span>
              </div>
            </div>
          </button>
        )}

        {/* Surviving App Icon Box floating in the epicenter */}
        {phase === 'revealed' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
            <div className="pointer-events-auto animate-survivor-appear flex flex-col items-center">
              <button
                type="button"
                onClick={licenseStatus === 'expired' ? onOpenLicenseModal : onOpenInstallModal}
                className="group relative cursor-pointer animate-survivor-float focus-visible:outline-[#E5A93C] rounded-[24%]"
                aria-label={`Tocar la caja de ${app.name} para instalar o activar prueba`}
              >
                <div
                  className="absolute -inset-6 rounded-full blur-2xl opacity-65 transition-opacity duration-300 group-hover:opacity-95"
                  style={{
                    background: `radial-gradient(circle, ${app.accentHex}80, rgba(220,38,38,0.45) 55%, transparent 78%)`,
                  }}
                />
                <div className="relative p-2.5 rounded-[24%] bg-zinc-950/80 border border-white/25 shadow-[0_24px_60px_rgba(0,0,0,0.9)] transition-transform duration-200 group-hover:scale-105">
                  <AppIcon app={app} size={112} />
                </div>
              </button>

              <div className="mt-6 max-w-md">
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                  {app.name}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                  {statusText}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {licenseStatus === 'expired' ? (
                    <button
                      type="button"
                      onClick={onOpenLicenseModal}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Ingresar licencia</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenInstallModal}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-sm font-semibold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {licenseStatus === 'licensed' ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>
                        {licenseStatus === 'trial'
                          ? 'Abrir aplicación'
                          : `Instalar y probar (${trialDays}d)`}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 border border-white/15 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Repetir</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Controls ONLY appear AFTER the vehicle/subject parks (never during 'entering') */}
        {phase !== 'entering' && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10 animate-hud-reveal">
            <button
              type="button"
              onClick={playEntranceAnimation}
              title="Repetir entrada limpia sin botones"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-black/65 hover:bg-black/85 border border-white/15 text-xs font-medium text-zinc-200 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Film className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span className="hidden sm:inline">Ver entrada</span>
            </button>

            <button
              type="button"
              onClick={onToggleSlowMo}
              title={slowMoUltra ? 'Cámara ultra lenta activa' : 'Cámara lenta estándar'}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-black/65 hover:bg-black/85 border border-white/15 text-xs font-medium text-zinc-200 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Gauge className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>{slowMoUltra ? 'Ultra lenta' : 'Lenta'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Silenciar efectos de sonido' : 'Activar efectos de sonido'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-black/65 hover:bg-black/85 border border-white/15 text-zinc-200 backdrop-blur-sm transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-400" />}
            </button>

            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isPublicFullscreen ? 'Salir de vista pública' : 'Ver como destinatario'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-black/65 hover:bg-black/85 border border-white/15 text-zinc-200 backdrop-blur-sm transition-colors cursor-pointer"
              >
                {isPublicFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Caption only appears once parked/revealed */}
      <div
        className={`mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 transition-opacity duration-500 ${
          phase === 'entering' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex items-center gap-2">
          <span>
            {phase === 'idle'
              ? 'Estacionado · Listo para tocar'
              : phase === 'charging'
              ? 'Iniciando impacto'
              : slowMoBadge === 'slow'
              ? 'Cámara lenta activa'
              : 'Revelado completo'}
          </span>
          {crackCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-zinc-300">
                {crackCount} {crackCount === 1 ? 'cuarteadura' : 'cuarteaduras'}
              </span>
            </>
          )}
          {protectVisual && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-zinc-300">
                <Shield className="w-3 h-3 text-[#E5A93C]" />
                <span>Lienzo protegido</span>
              </span>
            </>
          )}
        </div>
        <span className="text-zinc-500">
          Efecto visual interactivo <span aria-hidden="true">·</span> Activación con consentimiento
        </span>
      </div>
    </div>
  );
};
