import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Ambient WebGL starfield & subtle orbital halos centered behind the 3D centerpiece.
export default function ImmersiveScene({ progressRef }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      host.dataset.fallback = 'true';
      return undefined;
    }

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
    host.appendChild(canvas);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 14);

    // Subtle geometric orbital rings centered behind the sculptural 3D core
    const haloMaterial = new THREE.MeshBasicMaterial({
      color: 0xc7f55d,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    });
    const secondaryHaloMaterial = new THREE.MeshBasicMaterial({
      color: 0xbbccd7,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const haloGeometry = new THREE.TorusGeometry(4.2, 0.008, 4, 180);
    const halos = Array.from({ length: 4 }, (_, i) => {
      const mat = i % 2 === 0 ? haloMaterial : secondaryHaloMaterial;
      const halo = new THREE.Mesh(haloGeometry, mat);
      halo.position.z = -i * 3.2 - 1.5;
      halo.rotation.x = 0.22 + i * 0.08;
      halo.rotation.y = (i % 2 ? -1 : 1) * 0.14;
      scene.add(halo);
      return halo;
    });

    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399963;
      const radius = 3.2 + ((i * 71) % 193) / 28;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius;
      positions[i * 3 + 2] = -((i * 43) % 240) / 10;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMaterial = new THREE.PointsMaterial({
      color: 0xbbccd7,
      size: 0.032,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;
    let disposed = false;
    let last = 0;
    let time = 0;
    let current = 0;
    let pointerX = 0;
    let pointerY = 0;

    const resize = () => {
      width = host.clientWidth;
      height = host.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 1 : 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 700 ? 17 : 14;
      camera.updateProjectionMatrix();
      if (reduced.matches) render(0);
    };

    const render = (stamp) => {
      raf = 0;
      if (disposed) return;
      const dt = last ? Math.min((stamp - last) / 1000, 0.05) : 0;
      last = stamp;
      if (!reduced.matches) time += dt;
      const target = reduced.matches ? 0.15 : Math.max(0, Math.min(1, progressRef?.current || 0));
      current += (target - current) * (reduced.matches ? 1 : 1 - Math.exp(-dt * 5));

      camera.position.x = pointerX * 0.45;
      camera.position.y = -pointerY * 0.35;
      camera.lookAt(0, 0, -3);

      halos.forEach((halo, i) => {
        halo.position.z = -i * 3.2 - 1.5 + current * 3.4;
        halo.rotation.z = time * 0.025 * (i % 2 ? -1 : 1) + pointerX * 0.12;
      });
      stars.rotation.z = time * 0.01;
      stars.rotation.y = pointerX * 0.06;

      renderer.render(scene, camera);
      if (!reduced.matches && visible && !document.hidden) raf = requestAnimationFrame(render);
    };

    const start = () => {
      if (!raf && !disposed && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(render);
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        start();
      }
    };
    const onPointer = (e) => {
      pointerX = e.clientX / window.innerWidth - 0.5;
      pointerY = e.clientY / window.innerHeight - 0.5;
    };
    const onMotion = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      if (reduced.matches) render(0);
      else start();
    };
    const onLost = (e) => {
      e.preventDefault();
      host.dataset.fallback = 'true';
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onRestored = () => {
      delete host.dataset.fallback;
      resize();
      if (reduced.matches) render(0);
      else start();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    const sizeObserver = new ResizeObserver(resize);
    observer.observe(host);
    sizeObserver.observe(host);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onPointer, { passive: true });
    reduced.addEventListener('change', onMotion);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    resize();
    if (!reduced.matches) start();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      sizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointer);
      reduced.removeEventListener('change', onMotion);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      haloGeometry.dispose();
      haloMaterial.dispose();
      secondaryHaloMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [progressRef]);

  return <div ref={hostRef} className="immersive-scene" aria-hidden="true" />;
}
