import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TIER_THEMES } from './tierTheme';

interface TierSpec {
  id: string;
  yBottom: number;
  yTop: number;
  baseColor: number;
  hoverColor: number;
  capBaseColor: number;
  capHoverColor: number;
  edgeBaseOpacity: number;
  edgeHoverOpacity: number;
}

const TOTAL_HEIGHT = 3.6;
const BASE_RADIUS = 2.25;

// Hauteur de chaque étage (index 0 = bas). Les couleurs viennent de tierTheme.ts.
const TIER_GEOMETRY = [
  { id: 'bottom', yBottom: 0.0, yTop: 0.98 },
  { id: 'middle', yBottom: 1.13, yTop: 2.05 },
  { id: 'top', yBottom: 2.2, yTop: TOTAL_HEIGHT },
];

const TIERS: TierSpec[] = TIER_GEOMETRY.map((geometry, i) => ({
  ...geometry,
  baseColor: TIER_THEMES[i].pyramidBase,
  hoverColor: TIER_THEMES[i].pyramidHover,
  capBaseColor: 0x2c2d32,
  capHoverColor: TIER_THEMES[i].pyramidCapHover,
  edgeBaseOpacity: 0.22,
  edgeHoverOpacity: 0.72,
}));

function radiusAt(y: number): number {
  return Math.max(0, BASE_RADIUS * (1 - y / TOTAL_HEIGHT));
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface TierRuntime {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  sideMat: THREE.MeshStandardMaterial;
  capMat: THREE.MeshStandardMaterial;
  edgeMat: THREE.LineBasicMaterial;
  baseY: number;
  currentY: number;
  targetY: number;
  baseColor: THREE.Color;
  hoverColor: THREE.Color;
  dimColor: THREE.Color;
  capBaseColor: THREE.Color;
  capHoverColor: THREE.Color;
  edgeBaseOpacity: number;
  edgeHoverOpacity: number;
  currentHover: number;
  currentDim: number;
}

export interface Pyramid3DProps {
  activeTier?: number | null;
  onHoverTier?: (tierIndex: number | null) => void;
  onSelectTier?: (tierIndex: number | null) => void;
}

export function Pyramid3D({ activeTier = null, onHoverTier, onSelectTier }: Pyramid3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeTierRef = useRef<number | null>(activeTier);
  const onHoverTierRef = useRef(onHoverTier);
  const onSelectTierRef = useRef(onSelectTier);
  const triggerRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onHoverTierRef.current = onHoverTier;
  }, [onHoverTier]);

  useEffect(() => {
    onSelectTierRef.current = onSelectTier;
  }, [onSelectTier]);

  useEffect(() => {
    activeTierRef.current = activeTier;
    triggerRenderRef.current?.();
  }, [activeTier]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();

    let width = container.clientWidth || 380;
    let height = container.clientHeight || 340;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 60);
    camera.position.set(0, 2.85, 11.5);
    camera.lookAt(0, -0.15, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Subtle procedural studio environment for dark matte surface fidelity
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.36;
    pmremGenerator.dispose();

    // Restrained moody architectural lighting rig with crisp left/right facet separation
    const hemiLight = new THREE.HemisphereLight(0xe4e4e0, 0x101014, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf8f6f0, 2.35);
    keyLight.position.set(6.5, 4.8, 4.6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x9ab3d4, 0.48);
    fillLight.position.set(-6.0, 1.6, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf4f4f2, 0.72);
    rimLight.position.set(-0.5, 4.4, -6.2);
    scene.add(rimLight);

    // Static, poised architectural corner-on pyramid (no auto-rotation)
    const rootGroup = new THREE.Group();
    const baseRotY = Math.PI / 4;
    rootGroup.rotation.y = baseRotY;
    scene.add(rootGroup);

    const tiers: TierRuntime[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    for (let i = 0; i < TIERS.length; i++) {
      const spec = TIERS[i];
      const h = spec.yTop - spec.yBottom;
      const rBottom = radiusAt(spec.yBottom);
      const rTop = radiusAt(spec.yTop);
      const isApex = rTop <= 0.001;

      const tierGroup = new THREE.Group();
      const baseY = (spec.yBottom + spec.yTop) / 2 - TOTAL_HEIGHT / 2;
      tierGroup.position.y = baseY;
      rootGroup.add(tierGroup);

      const geometry = new THREE.CylinderGeometry(rTop, rBottom, h, 4, 1, false);
      disposableGeometries.push(geometry);

      const baseColor = new THREE.Color(spec.baseColor);
      const hoverColor = new THREE.Color(spec.hoverColor);
      const dimColor = baseColor.clone().multiplyScalar(0.55);
      const capBaseColor = new THREE.Color(spec.capBaseColor);
      const capHoverColor = new THREE.Color(spec.capHoverColor);

      const sideMat = new THREE.MeshStandardMaterial({
        color: baseColor.clone(),
        roughness: 0.72,
        metalness: 0.14,
        flatShading: true,
      });

      const capMat = new THREE.MeshStandardMaterial({
        color: capBaseColor.clone(),
        roughness: 0.84,
        metalness: 0.08,
        flatShading: true,
      });

      const bottomMat = new THREE.MeshStandardMaterial({
        color: 0x0e0e10,
        roughness: 0.92,
        metalness: 0.05,
        flatShading: true,
      });

      disposableMaterials.push(sideMat, capMat, bottomMat);

      const materials = isApex
        ? [sideMat, sideMat, bottomMat]
        : [sideMat, capMat, bottomMat];

      const mesh = new THREE.Mesh(geometry, materials);
      mesh.userData.tierIndex = i;
      tierGroup.add(mesh);
      hitMeshes.push(mesh);

      // Clean architectural hairline edges defining every facet precisely against obsidian
      const edgeGeo = new THREE.EdgesGeometry(geometry, 15);
      const edgeMat = new THREE.LineBasicMaterial({
        color: 0xf4f4f2,
        transparent: true,
        opacity: spec.edgeBaseOpacity,
        depthWrite: false,
      });
      disposableGeometries.push(edgeGeo);
      disposableMaterials.push(edgeMat);

      const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      // Slight scale offset prevents hairline edge z-fighting against matte faces
      edgeLines.scale.setScalar(1.0015);
      tierGroup.add(edgeLines);

      tiers.push({
        group: tierGroup,
        hitMesh: mesh,
        sideMat,
        capMat,
        edgeMat,
        baseY,
        currentY: baseY,
        targetY: baseY,
        baseColor,
        hoverColor,
        dimColor,
        capBaseColor,
        capHoverColor,
        edgeBaseOpacity: spec.edgeBaseOpacity,
        edgeHoverOpacity: spec.edgeHoverOpacity,
        currentHover: 0,
        currentDim: 0,
      });
    }

    // Reusable objects for zero-GC raycasting and color blending
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const tempColor = new THREE.Color();

    let hoveredIndex: number | null = null;
    const pointer = { tx: 0, ty: 0, x: 0, y: 0 };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let isTimeout = false;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;
    let lastTime = performance.now();

    const clearScheduled = () => {
      if (!frameId) return;
      if (isTimeout) window.clearTimeout(frameId);
      else window.cancelAnimationFrame(frameId);
      frameId = 0;
      isTimeout = false;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          isTimeout = true;
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          isTimeout = true;
          frameId = window.setTimeout(cb, 80);
        }
      };
      isTimeout = true;
      frameId = window.setTimeout(poll, 5);
    };

    const stepAndCheckDirty = (dt: number): boolean => {
      let moving = false;

      // Subtle global interactive tilt toward cursor (even when mouse is far away)
      const tiltSpeed = prefersReducedMotion ? 100 : 5.0;
      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.tx, tiltSpeed, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.ty, tiltSpeed, dt);

      const targetRotY = baseRotY + pointer.x * 0.22;
      const targetRotX = pointer.y * 0.095;

      rootGroup.rotation.y = targetRotY;
      rootGroup.rotation.x = targetRotX;

      if (Math.abs(pointer.x - pointer.tx) > 0.0008 || Math.abs(pointer.y - pointer.ty) > 0.0008) {
        moving = true;
      }

      const tierSpeed = prefersReducedMotion ? 100 : 7.5;

      for (let i = 0; i < tiers.length; i++) {
        const tier = tiers[i];
        const currentActive = activeTierRef.current ?? hoveredIndex;
        const isHovered = currentActive === i;
        const anyHovered = currentActive !== null;

        const targetHover = isHovered ? 1 : 0;
        const targetDim = anyHovered && !isHovered ? 1 : 0;

        // Smooth architectural lift of the hovered tier and gentle parting of neighbors
        let lift = 0;
        if (isHovered) {
          lift = 0.13;
        } else if (anyHovered && currentActive !== null) {
          lift = i > currentActive ? 0.1 : -0.05;
        }
        tier.targetY = tier.baseY + lift;

        tier.currentHover = THREE.MathUtils.damp(tier.currentHover, targetHover, tierSpeed, dt);
        tier.currentDim = THREE.MathUtils.damp(tier.currentDim, targetDim, tierSpeed, dt);
        tier.currentY = THREE.MathUtils.damp(tier.currentY, tier.targetY, tierSpeed, dt);

        tier.group.position.y = tier.currentY;

        // Blend side color: base -> dim when neighbor hovered, -> hoverColor when active
        tempColor.copy(tier.baseColor).lerp(tier.dimColor, tier.currentDim);
        tempColor.lerp(tier.hoverColor, tier.currentHover);
        tier.sideMat.color.copy(tempColor);

        // Blend cap color gently
        tempColor.copy(tier.capBaseColor).lerp(tier.capHoverColor, tier.currentHover);
        tier.capMat.color.copy(tempColor);

        // Edge highlight strictly on hovered tier
        tier.edgeMat.opacity = THREE.MathUtils.lerp(
          tier.edgeBaseOpacity,
          tier.edgeHoverOpacity,
          tier.currentHover
        );

        if (
          Math.abs(tier.currentHover - targetHover) > 0.002 ||
          Math.abs(tier.currentDim - targetDim) > 0.002 ||
          Math.abs(tier.currentY - tier.targetY) > 0.0008
        ) {
          moving = true;
        }
      }

      return moving;
    };

    const requestRender = () => {
      if (isDisposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      isTimeout = false;
      frameId = window.requestAnimationFrame(() => {
        frameId = 0;
        if (isDisposed) {
          renderBusy = false;
          return;
        }
        renderDirty = false;

        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        lastTime = now;

        const stillMoving = stepAndCheckDirty(dt);
        renderer.render(scene, camera);

        const finish = () => {
          renderBusy = false;
          if (renderDirty || stillMoving) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(finish);
        else finish();
      });
    };

    const hitTestTier = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const insideCanvas =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom;
      if (!insideCanvas) return null;

      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      return hits.length > 0 ? (hits[0].object.userData.tierIndex as number) : null;
    };

    const handleGlobalPointerMove = (e: PointerEvent) => {
      // Sur tactile, on laisse le tap (click) gérer la sélection plutôt que le drag de scroll
      if (e.pointerType === 'touch') return;

      // Orientation responds smoothly to mouse position across the entire viewport
      pointer.tx = THREE.MathUtils.clamp((e.clientX / window.innerWidth - 0.5) * 2, -1, 1);
      pointer.ty = THREE.MathUtils.clamp((e.clientY / window.innerHeight - 0.5) * 2, -1, 1);

      const nextIndex = hitTestTier(e.clientX, e.clientY);

      if (nextIndex !== hoveredIndex) {
        hoveredIndex = nextIndex;
        container.style.cursor = nextIndex !== null ? 'pointer' : 'default';
        onHoverTierRef.current?.(nextIndex);
      }

      requestRender();
    };

    const handleClick = (e: MouseEvent) => {
      const tappedIndex = hitTestTier(e.clientX, e.clientY);
      onSelectTierRef.current?.(tappedIndex);
      requestRender();
    };

    const handlePointerLeave = () => {
      if (hoveredIndex !== null) {
        hoveredIndex = null;
        onHoverTierRef.current?.(null);
      }
      pointer.tx = 0;
      pointer.ty = 0;
      container.style.cursor = 'default';
      requestRender();
    };

    const handleResize = () => {
      width = container.clientWidth || 380;
      height = container.clientHeight || 340;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      requestRender();
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      clearScheduled();
      renderBusy = false;
    };

    const handleContextRestored = () => {
      requestRender();
    };

    triggerRenderRef.current = requestRender;

    window.addEventListener('pointermove', handleGlobalPointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('resize', handleResize);
    renderer.domElement.addEventListener('click', handleClick);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Draw initial crisp poised frame immediately
    lastTime = performance.now();
    requestRender();

    return () => {
      isDisposed = true;
      triggerRenderRef.current = null;
      clearScheduled();
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      for (const geo of disposableGeometries) geo.dispose();
      for (const mat of disposableMaterials) mat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[660px] h-[440px] sm:h-[540px] mx-auto md:mx-0 select-none"
      role="img"
      aria-label="Pyramide 3D épurée à trois étages interactifs au survol : rouge sombre en bas, bleu ardoise au milieu et vert sombre au sommet"
    />
  );
}
