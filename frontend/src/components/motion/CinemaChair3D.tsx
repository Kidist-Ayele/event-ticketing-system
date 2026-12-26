import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildDustMotes, buildVelvetArmchair } from './cinemaChairScene';
import { buildPopcornBucket, buildSodaCup } from './cinemaProps';

interface CinemaChair3DProps {
  accentColor: string;
  targetYaw?: number;
}

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Real-time Three.js 3D velvet cinema armchair with choreographed entrance:
 * 1) Chair floats down & settles on the floor  2) Popcorn drops into right holder  3) Drink snaps into left holder.
 * Automatically renders resting pose if prefers-reduced-motion is enabled.
 */
export function CinemaChair3D({ accentColor, targetYaw = -0.34 }: CinemaChair3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const accentRef = useRef(accentColor);
  const yawRef = useRef(targetYaw);
  accentRef.current = accentColor;
  yawRef.current = targetYaw;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getSize = () => {
      const rect = container.getBoundingClientRect();
      return {
        w: Math.max(1, Math.round(rect.width)),
        h: Math.max(1, Math.round(rect.height)),
      };
    };

    const { w: initW, h: initH } = getSize();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);
    const applyCameraFraming = (w: number, h: number) => {
      const isMobile = window.innerWidth < 960;
      camera.aspect = w / Math.max(h, 1);
      // Pull camera back further on narrow portrait screens so chair + popcorn + drink fit cleanly centered.
      camera.position.set(0, isMobile ? 1.95 : 2.05, isMobile ? 7.8 : 6.2);
      camera.lookAt(0, 1.02, 0);
      camera.updateProjectionMatrix();
    };
    applyCameraFraming(initW, initH);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initW, initH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // Cinema lighting
    scene.add(new THREE.AmbientLight('#402a24', 1.15));
    const keyLight = new THREE.SpotLight(accentColor, 44, 18, Math.PI / 5, 0.65, 1.1);
    keyLight.position.set(1.8, 6.2, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#ffb95f', 1.9);
    rimLight.position.set(-4.5, 3.2, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight('#ff944d', 8, 12);
    fillLight.position.set(-1.5, 1.4, 3.5);
    scene.add(fillLight);

    // Soft grounded shadow disc on the auditorium floor
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 18, 128, 128, 122);
      grad.addColorStop(0, 'rgba(0,0,0,0.78)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.4),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.01;
    scene.add(shadowDisc);

    // Main stage group
    const chair = buildVelvetArmchair();
    const popcorn = buildPopcornBucket();
    const soda = buildSodaCup();
    chair.add(popcorn);
    chair.add(soda);

    const restPopcorn = new THREE.Vector3(0.9, 1.09, 0.56);
    const restSoda = new THREE.Vector3(-0.9, 1.08, 0.56);
    popcorn.position.copy(restPopcorn);
    soda.position.copy(restSoda);

    const dust = buildDustMotes(44);
    scene.add(chair);
    scene.add(dust);

    // Pointer tracking
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const { w: nw, h: nh } = getSize();
      applyCameraFraming(nw, nh);
      renderer.setSize(nw, nh, false);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', onResize);
    requestAnimationFrame(onResize);

    const startTime = performance.now();
    const desiredAccent = new THREE.Color(accentColor);
    let currentYaw = targetYaw;
    let rafId = 0;

    const animate = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      desiredAccent.set(accentRef.current);
      keyLight.color.lerp(desiredAccent, 0.06);

      if (reduceMotion) {
        chair.position.y = 0;
        chair.rotation.set(0, window.innerWidth < 960 ? 0 : yawRef.current, 0);
      } else {
        // Beat 1: Chair floats down gently & settles onto the floor (0s → 1.15s)
        const chairT = clamp01(elapsed / 1.15);
        const easedChair = easeOutBack(chairT);
        chair.position.y = (1 - easedChair) * 2.15 + Math.sin(elapsed * 1.1) * 0.018 * (chairT >= 1 ? 1 : 0);
        chair.rotation.z = (1 - clamp01(chairT * 1.15)) * 0.14;
        shadowDisc.scale.setScalar(0.55 + clamp01(chairT) * 0.48);

        // Beat 2: Popcorn drops into right cupholder (0.85s → 1.55s)
        const popT = clamp01((elapsed - 0.85) / 0.7);
        const popEased = easeOutBack(popT);
        popcorn.visible = elapsed > 0.78;
        popcorn.position.y = restPopcorn.y + (1 - popEased) * 1.9;
        popcorn.rotation.y = (1 - popT) * 0.9;

        // Beat 3: Soda cup glides into left cupholder (1.15s → 1.75s)
        const sodaT = clamp01((elapsed - 1.15) / 0.6);
        const sodaEased = easeOutBack(sodaT);
        soda.visible = elapsed > 1.08;
        soda.position.y = restSoda.y + (1 - sodaEased) * 1.7;

        const baseYaw = window.innerWidth < 960 ? -0.06 : yawRef.current;
        const targetY = baseYaw + pointerX * (window.innerWidth < 960 ? 0.08 : 0.22);
        currentYaw += (targetY - currentYaw) * 0.055;
        chair.rotation.y = currentYaw;
        chair.rotation.x = pointerY * 0.05;

        dust.rotation.y = elapsed * 0.03;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D red velvet cinema armchair with popcorn and drink"
      style={{
        width: '100%',
        maxWidth: 620,
        height: 'clamp(280px, 46vh, 560px)',
        position: 'relative',
        margin: '0 auto',
        overflow: 'hidden',
      }}
    />
  );
}
