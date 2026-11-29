import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { WORKFLOW_MODULES } from '../data/studioData.js';
import {
  createBackdropWordTexture,
  createWorkflowPanelTexture,
  redrawBackdropWordTexture,
  redrawWorkflowPanelTexture,
} from './cardTextures.js';

const BG_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BG_FRAGMENT = `
  uniform float uTime;
  uniform float uScroll;
  uniform float uLightMix;
  uniform float uCausticMix;
  uniform float uNoiseScale;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspectUv = (vUv - 0.5) * vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
    float t = uTime * 0.14;
    vec2 warped = aspectUv * (1.8 + uNoiseScale * 1.4) + uMouse * 0.25;
    float f1 = fbm(warped + vec2(t, -t * 0.6));
    float f2 = fbm(warped * 1.35 + vec2(f1 * 1.2, t * 0.45));

    // Base dark architectural chamber with subtle volumetric graphite + lime/cyan/violet caustic wisps
    vec3 darkBase = vec3(0.025, 0.028, 0.038);
    vec3 auroraA = vec3(0.08, 0.24, 0.14);
    vec3 auroraB = vec3(0.11, 0.14, 0.34);
    vec3 darkGlow = mix(auroraB, auroraA, smoothstep(0.30, 0.85, f2));
    vec3 darkScene = mix(darkBase, darkGlow, smoothstep(0.20, 0.82, f1) * 0.92);

    // Mouse-reactive localized optical aura
    float cursorGlow = exp(-length(aspectUv - uMouse * vec2(1.4, -1.0)) * 2.8) * 0.18;
    darkScene += vec3(0.35, 0.78, 0.42) * cursorGlow;

    // Subtle iridescent chromatic caustic burst around VISION -> ENGINE transition (frame 00:20)
    vec3 causticTint = vec3(
      0.16 + 0.62 * smoothstep(0.32, 0.88, f1),
      0.32 + 0.64 * smoothstep(0.28, 0.86, f2),
      0.46 + 0.54 * smoothstep(0.2, 0.8, sin(f1 * 6.0 + uTime * 0.45) * 0.5 + 0.5)
    );
    darkScene = mix(darkScene, causticTint * 0.78, uCausticMix * 0.82);

    // Inverted crisp architectural white graph sheet for Thesis / Vision section
    vec3 lightPaper = vec3(0.935, 0.945, 0.962);
    vec3 color = mix(darkScene, lightPaper, uLightMix);

    // Technical CAD grid overlay matching Alche architectural lines
    vec2 gridPx = vUv * uResolution;
    float gridSize = 68.0;
    vec2 cell = abs(fract(gridPx / gridSize - 0.5) - 0.5) * gridSize;
    float lineMask = 1.0 - smoothstep(0.0, 1.2, min(cell.x, cell.y));
    vec3 gridCol = mix(vec3(0.22, 0.24, 0.28), vec3(0.76, 0.79, 0.84), uLightMix);
    float gridAlpha = mix(0.22, 0.55, uLightMix);
    color = mix(color, gridCol, lineMask * gridAlpha * 0.45);

    // Subtle radial vignette only on dark sections
    float vig = smoothstep(1.25, 0.25, length(aspectUv));
    color = mix(color * mix(0.68, 1.0, vig), color, uLightMix);

    gl_FragColor = vec4(color, 1.0);
  }
`;

const PRISM_VERTEX = `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vec4 mvPos = viewMatrix * worldPos;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PRISM_FRAGMENT = `
  uniform sampler2D tBackground;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uRoughness;
  uniform float uNoiseScale;
  uniform float uLightMix;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;

  void main() {
    vec2 screenUv = gl_FragCoord.xy / max(vec2(1.0), uResolution);
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);

    // Liquid micro-normal perturbation driven by uNoiseScale
    vec2 micro = vec2(
      sin(vWorldPos.y * 5.0 * uNoiseScale + uTime * 1.1),
      cos(vWorldPos.x * 5.0 * uNoiseScale - uTime * 0.9)
    ) * 0.045 * uNoiseScale;

    vec2 baseOffset = (N.xy + micro) * 0.095;
    float blurRadius = uRoughness * 0.018;

    // Chromatic RGB Dispersion with optional roughness blur sampling
    vec3 refracted = vec3(0.0);
    float totalW = 0.0;
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 jitter = vec2(float(i), float(j)) * blurRadius;
        float w = (i == 0 && j == 0) ? 2.0 : 1.0;
        float r = texture2D(tBackground, clamp(screenUv - baseOffset * 1.18 + jitter, 0.002, 0.998)).r;
        float g = texture2D(tBackground, clamp(screenUv - baseOffset * 1.00 + jitter, 0.002, 0.998)).g;
        float b = texture2D(tBackground, clamp(screenUv - baseOffset * 0.80 + jitter, 0.002, 0.998)).b;
        refracted += vec3(r, g, b) * w;
        totalW += w;
      }
    }
    refracted /= totalW;

    // Fresnel spectral rim & bevel reflections matching Alche optical Delta prism
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.35);
    vec3 irid = vec3(
      0.5 + 0.5 * sin(fresnel * 6.5 + N.x * 3.0 + uTime * 0.5),
      0.5 + 0.5 * sin(fresnel * 6.5 + N.y * 3.0 + 2.1 + uTime * 0.5),
      0.5 + 0.5 * sin(fresnel * 6.5 + N.z * 3.0 + 4.2 + uTime * 0.5)
    );
    vec3 rimHighlight = mix(vec3(0.85, 0.97, 0.55), irid, 0.72) * fresnel * mix(1.15, 0.85, uLightMix);

    // Subtle crisp dark edge on light blueprint background so prism contour holds unmistakably
    float contour = pow(1.0 - max(dot(N, V), 0.0), 4.0) * uLightMix;
    vec3 finalCol = refracted * mix(1.16, 0.94, uLightMix) + rimHighlight - vec3(contour * 0.35);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

function createDeltaPrismGeometry() {
  const outerR = 2.08;
  const innerR = 0.88;
  const shape = new THREE.Shape();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  for (let i = 2; i >= 0; i--) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    if (i === 2) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.11,
    bevelSegments: 4,
    curveSegments: 1,
  });
  geo.center();
  return geo;
}

export default function AlcheScene({
  scrollProgressRef,
  activeView,
  roughness,
  noiseScale,
  motionPaused = false,
  userQuatRef,
  resetTickRef,
  onQuaternionChange,
  onSelectWorkflow,
}) {
  const mountRef = useRef(null);
  const propsRef = useRef({
    activeView,
    roughness,
    noiseScale,
    motionPaused,
    onQuaternionChange,
    onSelectWorkflow,
  });
  propsRef.current = { activeView, roughness, noiseScale, motionPaused, onQuaternionChange, onSelectWorkflow };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      container.dataset.fallback = 'true';
      return undefined;
    }

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
    container.appendChild(canvas);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    // 1. Background render target scene (renders atmospheric shader + giant display word + curved 3D showcase arc)
    const rtBackground = new THREE.WebGLRenderTarget(1280, 720, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    bgCamera.position.set(0, 0, 9.5);

    const bgUniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uLightMix: { value: 0 },
      uCausticMix: { value: 0 },
      uNoiseScale: { value: 0.42 },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };

    // Fullscreen background shader quad (drawn first with depthWrite false)
    const bgQuadGeo = new THREE.PlaneGeometry(2, 2);
    const bgQuadMat = new THREE.ShaderMaterial({
      vertexShader: BG_VERTEX,
      fragmentShader: BG_FRAGMENT,
      uniforms: bgUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const bgQuad = new THREE.Mesh(bgQuadGeo, bgQuadMat);
    bgQuad.renderOrder = -10;
    bgScene.add(bgQuad);

    // Massive refracted wordmark textures
    const wordTextures = {
      FIRSTRUN: createBackdropWordTexture('FIRSTRUN', false),
      WORKFLOW: createBackdropWordTexture('WORKFLOW', false),
      VISION: createBackdropWordTexture('VISION', true),
      SANDBOX: createBackdropWordTexture('SANDBOX', false),
    };
    const wordMat = new THREE.MeshBasicMaterial({
      map: wordTextures.FIRSTRUN,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const wordGeo = new THREE.PlaneGeometry(11.8, 2.95);
    const wordMesh = new THREE.Mesh(wordGeo, wordMat);
    wordMesh.position.set(0, 0.15, -1.5);
    bgScene.add(wordMesh);

    // Curved 3D showcase panels orbiting smoothly inside Workflow scroll range
    const arcGroup = new THREE.Group();
    bgScene.add(arcGroup);
    const panelTextures = WORKFLOW_MODULES.map((m) => createWorkflowPanelTexture(m));
    const panelGeo = new THREE.PlaneGeometry(4.55, 2.7, 24, 1);
    // Curve the vertices smoothly onto a cylinder concave arc
    const posAttr = panelGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      posAttr.setZ(i, -(px * px) * 0.058);
    }
    panelGeo.computeVertexNormals();

    const arcPanels = panelTextures.map((tex, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.userData = { idx };
      arcGroup.add(mesh);
      return mesh;
    });

    if (typeof document !== 'undefined' && document.fonts) {
      Promise.allSettled([
        document.fonts.load('700 320px "SF Pro Display"'),
        document.fonts.load('600 22px "SF Pro Display"'),
        document.fonts.ready,
      ]).then(() => {
        if (disposed) return;
        redrawBackdropWordTexture(wordTextures.FIRSTRUN, 'FIRSTRUN', false);
        redrawBackdropWordTexture(wordTextures.WORKFLOW, 'WORKFLOW', false);
        redrawBackdropWordTexture(wordTextures.VISION, 'VISION', true);
        redrawBackdropWordTexture(wordTextures.SANDBOX, 'SANDBOX', false);
        WORKFLOW_MODULES.forEach((m, idx) => redrawWorkflowPanelTexture(panelTextures[idx], m));
      });
    }

    // 2. Foreground screen scene (blits background RT + renders refracting chromatic Delta Prism)
    const fgScene = new THREE.Scene();
    const fgCamera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    fgCamera.position.set(0, 0, 9.5);

    const blitMat = new THREE.ShaderMaterial({
      vertexShader: BG_VERTEX,
      fragmentShader: `
        uniform sampler2D tBg;
        varying vec2 vUv;
        void main() { gl_FragColor = texture2D(tBg, vUv); }
      `,
      uniforms: { tBg: { value: rtBackground.texture } },
      depthWrite: false,
      depthTest: false,
    });
    const blitQuad = new THREE.Mesh(bgQuadGeo, blitMat);
    blitQuad.renderOrder = -10;
    fgScene.add(blitQuad);

    const prismGroup = new THREE.Group();
    fgScene.add(prismGroup);

    const prismGeo = createDeltaPrismGeometry();
    const prismUniforms = {
      tBackground: { value: rtBackground.texture },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uTime: { value: 0 },
      uRoughness: { value: 0.08 },
      uNoiseScale: { value: 0.42 },
      uLightMix: { value: 0 },
    };
    const prismMat = new THREE.ShaderMaterial({
      vertexShader: PRISM_VERTEX,
      fragmentShader: PRISM_FRAGMENT,
      uniforms: prismUniforms,
    });
    const prismMesh = new THREE.Mesh(prismGeo, prismMat);
    prismGroup.add(prismMesh);

    // Subtle CAD edge trace cage around the prism
    const wireGeo = new THREE.EdgesGeometry(prismGeo, 24);
    const wireMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
    });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    wireMesh.scale.setScalar(1.012);
    prismGroup.add(wireMesh);

    let width = 1280;
    let height = 720;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let currentScroll = 0;
    let disposed = false;
    let mouseX = 0;
    let mouseY = 0;
    let lastHudEmit = 0;
    let smoothRoughness = 0.08;
    let smoothNoise = 0.42;

    const targetEuler = new THREE.Euler();
    const autoQuat = new THREE.Quaternion();
    const combinedQuat = new THREE.Quaternion();
    let lastResetTick = resetTickRef.current;

    const resize = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 760 ? 1.25 : 1.75);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      rtBackground.setSize(Math.max(1, Math.floor(width * dpr)), Math.max(1, Math.floor(height * dpr)));
      bgUniforms.uResolution.value.set(width * dpr, height * dpr);
      prismUniforms.uResolution.value.set(width * dpr, height * dpr);

      const aspect = width / Math.max(1, height);
      bgCamera.aspect = aspect;
      fgCamera.aspect = aspect;
      const dist = width < 760 ? 12.2 : 9.5;
      bgCamera.position.z = dist;
      fgCamera.position.z = dist;
      bgCamera.updateProjectionMatrix();
      fgCamera.updateProjectionMatrix();

      // Exact visible frustum width at wordMesh z (-1.5) so backdrop typography never clips at 390px or 1440px
      const fovRad = THREE.MathUtils.degToRad(42);
      const visibleW = 2 * Math.tan(fovRad / 2) * (dist + 1.5) * aspect;
      const targetWordScale = Math.min(1.08, (visibleW * 0.86) / 11.8);
      wordMesh.scale.setScalar(targetWordScale);

      // Keep centerpiece comfortably scaled across desktop and narrow 390px phone screens
      const s = width < 640 ? 0.72 : 1.0;
      prismGroup.scale.setScalar(s);
    };

    const render = (stamp) => {
      raf = 0;
      if (disposed) return;

      const dt = last ? Math.min((stamp - last) / 1000, 0.05) : 0.016;
      last = stamp;

      const {
        activeView: view,
        roughness: rTarget,
        noiseScale: nTarget,
        motionPaused: paused,
        onQuaternionChange: onQ,
      } = propsRef.current;

      if (!paused) elapsed += dt;

      const sTarget = view === 'overview' ? scrollProgressRef.current : 0.04;
      currentScroll += (sTarget - currentScroll) * (paused ? 1 : 1 - Math.exp(-dt * 12));

      // Smoothly interpolate material controls
      smoothRoughness += (rTarget - smoothRoughness) * (1 - Math.exp(-dt * 10));
      smoothNoise += (nTarget - smoothNoise) * (1 - Math.exp(-dt * 10));

      // Section phase weights matching reference 1.mp4 rhythm
      // Hero: 0..0.15 | Workflow Arc: 0.15..0.44 | White Blueprint: 0.44..0.64 | Caustic/Engine: 0.64..0.85 | Footer: 0.85..1
      const lightMix =
        view === 'overview'
          ? THREE.MathUtils.smoothstep(currentScroll, 0.43, 0.50) *
            (1 - THREE.MathUtils.smoothstep(currentScroll, 0.63, 0.70))
          : 0;
      const causticMix =
        view === 'overview'
          ? THREE.MathUtils.smoothstep(currentScroll, 0.62, 0.68) *
            (1 - THREE.MathUtils.smoothstep(currentScroll, 0.75, 0.84))
          : 0;

      // Pick crisp background wordmark & visibility per phase
      let activeWord = 'FIRSTRUN';
      let wordOpacity = 0;
      if (view === 'workflow') {
        activeWord = 'WORKFLOW';
        wordOpacity = 0.88;
      } else if (view === 'about') {
        activeWord = 'VISION';
        wordOpacity = 0.88;
      } else if (view === 'sandbox') {
        activeWord = 'SANDBOX';
        wordOpacity = 0.88;
      } else if (currentScroll < 0.17) {
        activeWord = 'FIRSTRUN';
        wordOpacity = 1.0 - THREE.MathUtils.smoothstep(currentScroll, 0.09, 0.16);
      } else if (currentScroll < 0.40) {
        activeWord = 'WORKFLOW';
        wordOpacity =
          THREE.MathUtils.smoothstep(currentScroll, 0.15, 0.21) *
          (1 - THREE.MathUtils.smoothstep(currentScroll, 0.34, 0.40)) *
          0.42;
      } else if (currentScroll >= 0.53 && currentScroll <= 0.66) {
        activeWord = 'VISION';
        wordOpacity =
          THREE.MathUtils.smoothstep(currentScroll, 0.53, 0.57) *
          (1 - THREE.MathUtils.smoothstep(currentScroll, 0.62, 0.66));
      } else if (currentScroll > 0.66 && currentScroll < 0.88) {
        activeWord = 'SANDBOX';
        wordOpacity =
          THREE.MathUtils.smoothstep(currentScroll, 0.70, 0.76) *
          (1 - THREE.MathUtils.smoothstep(currentScroll, 0.84, 0.88)) *
          0.36;
      }

      if (wordMat.map !== wordTextures[activeWord]) {
        wordMat.map = wordTextures[activeWord];
        wordMat.needsUpdate = true;
      }
      wordMat.opacity = wordOpacity;

      // Update Curved 3D Showcase Panels inside Workflow scroll zone
      const arcWeight =
        view === 'overview'
          ? THREE.MathUtils.smoothstep(currentScroll, 0.13, 0.19) *
            (1 - THREE.MathUtils.smoothstep(currentScroll, 0.37, 0.43))
          : 0;
      const arcT = THREE.MathUtils.clamp((currentScroll - 0.15) / 0.27, 0, 1);
      const orbitCenter = arcT * (arcPanels.length - 1);

      arcPanels.forEach((mesh, idx) => {
        const delta = idx - orbitCenter;
        const spreadAngle = delta * 0.62;
        const radius = width < 760 ? 4.4 : 5.1;
        mesh.position.set(
          Math.sin(spreadAngle) * radius,
          -delta * 0.08 + Math.sin(elapsed * 0.7 + idx) * 0.06,
          Math.cos(spreadAngle) * radius - radius + 0.6,
        );
        mesh.rotation.y = -spreadAngle * 0.88;
        mesh.scale.setScalar(width < 760 ? 0.68 : 1.0);
        mesh.material.opacity = arcWeight * Math.max(0, 1 - Math.abs(delta) * 0.36);
        mesh.visible = arcWeight > 0.02 && Math.abs(delta) < 2.6;
      });

      // Sync prism rotation from pointer + scroll + interactive trackball quaternion
      if (resetTickRef.current !== lastResetTick) {
        lastResetTick = resetTickRef.current;
        userQuatRef.current.identity();
      }
      targetEuler.set(
        Math.sin(elapsed * 0.42) * 0.24 + mouseY * 0.45 + currentScroll * 2.4,
        elapsed * 0.34 + mouseX * 0.6 + currentScroll * 5.6,
        Math.cos(elapsed * 0.3) * 0.1 + currentScroll * 0.45,
      );
      autoQuat.setFromEuler(targetEuler);
      combinedQuat.copy(userQuatRef.current).multiply(autoQuat);
      prismGroup.quaternion.slerp(combinedQuat, paused ? 1 : 0.16);

      // Gently tuck prism scale smoothly on engine/footer views so text stays unobstructed
      const footerFade = view === 'overview' ? 1 - THREE.MathUtils.smoothstep(currentScroll, 0.84, 0.96) : 1;
      prismGroup.visible = footerFade > 0.02;
      wireMat.color.setHex(lightMix > 0.5 ? 0x101318 : 0xffffff);
      wireMat.opacity = mix(0.28, 0.42, lightMix) * footerFade;

      // Broadcast quaternion telemetry cleanly ~15Hz for right HUD readout
      if (onQ && stamp - lastHudEmit > 66) {
        lastHudEmit = stamp;
        const q = prismGroup.quaternion;
        onQ({
          x: q.x.toFixed(2),
          y: q.y.toFixed(2),
          z: q.z.toFixed(2),
          w: q.w.toFixed(2),
        });
      }

      // Sync uniforms
      bgUniforms.uTime.value = elapsed;
      bgUniforms.uScroll.value = currentScroll;
      bgUniforms.uLightMix.value = lightMix;
      bgUniforms.uCausticMix.value = causticMix;
      bgUniforms.uNoiseScale.value = smoothNoise;
      bgUniforms.uMouse.value.set(mouseX, mouseY);

      prismUniforms.uTime.value = elapsed;
      prismUniforms.uRoughness.value = smoothRoughness;
      prismUniforms.uNoiseScale.value = smoothNoise;
      prismUniforms.uLightMix.value = lightMix;

      // Render Pass 1 -> RT, Pass 2 -> Screen
      renderer.setRenderTarget(rtBackground);
      renderer.render(bgScene, bgCamera);
      renderer.setRenderTarget(null);
      renderer.render(fgScene, fgCamera);

      if (!document.hidden) {
        raf = requestAnimationFrame(render);
      }
    };

    const start = () => {
      if (!raf && !disposed && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(render);
      }
    };
    const onPointer = (e) => {
      mouseX = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      mouseY = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        start();
      }
    };

    const ro = new ResizeObserver(() => {
      resize();
    });
    ro.observe(container);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    resize();
    start();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      rtBackground.dispose();
      bgQuadGeo.dispose();
      bgQuadMat.dispose();
      wordGeo.dispose();
      wordMat.dispose();
      Object.values(wordTextures).forEach((t) => t.dispose());
      panelGeo.dispose();
      panelTextures.forEach((t) => t.dispose());
      arcPanels.forEach((m) => m.material.dispose());
      blitMat.dispose();
      prismGeo.dispose();
      prismMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [scrollProgressRef, userQuatRef, resetTickRef]);

  return <div ref={mountRef} className="gl-canvas-host" aria-hidden="true" />;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}
