import { useEffect, useRef } from "react";
import * as THREE from "three";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Realistic real-time scenic animation shader for Nano Banana's sanctuary_sky_bg.png:
 * - Multi-octave rippling water waves & sparkling sun reflections across the lower mirror lake
 * - Gentle organic wind sway on the left & right cherry-blossom trees and weeping willows
 * - Flickering warm golden lantern glow along the shoreline & reflected in the lake
 * - Soft drifting valley mist & volumetric diagonal morning sunbeams
 * - Subtle cursor-reactive parallax depth
 */
const FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uTexSize;
  uniform vec2 uMouse;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  // Cover-fit UV calculation so the 16:9 image fills any viewport without distortion
  vec2 getCoverUv(vec2 uv, vec2 screenRes, vec2 texRes) {
    float screenAspect = screenRes.x / max(screenRes.y, 1.0);
    float texAspect = texRes.x / max(texRes.y, 1.0);
    vec2 scale = vec2(1.0);
    if (screenAspect > texAspect) {
      scale.y = texAspect / screenAspect;
    } else {
      scale.x = screenAspect / texAspect;
    }
    // Slight overscan (0.95) gives room for parallax & ripple displacement without edge clamping
    return (uv - 0.5) * scale * 0.95 + 0.5;
  }

  void main() {
    vec2 baseUv = getCoverUv(vUv, uResolution, uTexSize);

    // Subtle living camera breathing + mouse parallax
    vec2 parallax = (uMouse - 0.5) * vec2(0.014, 0.008);
    vec2 breathe = vec2(sin(uTime * 0.18) * 0.004, cos(uTime * 0.14) * 0.003);
    vec2 uv = baseUv + parallax + breathe;

    // ─── 1. Lake Water Region (bottom ~33% of sanctuary_sky_bg.png) ───
    // Horizon shoreline sits around uv.y = 0.325
    float waterMask = smoothstep(0.355, 0.285, uv.y);
    // Perspective factor: ripples are finer near the far shore, wider closer to viewer
    float waterDepth = clamp((0.355 - uv.y) / 0.355, 0.0, 1.0);

    vec2 sampleUv = uv;

    if (waterMask > 0.001) {
      float wave1 = sin(uv.y * (110.0 - waterDepth * 55.0) - uTime * 2.3 + uv.x * 16.0);
      float wave2 = sin(uv.y * (175.0 - waterDepth * 80.0) - uTime * 3.1 - uv.x * 24.0 + 1.7);
      float wave3 = fbm(vec2(uv.x * 9.0 + uTime * 0.22, uv.y * 28.0 - uTime * 0.65)) - 0.5;

      float dx = (wave1 * 0.0022 + wave2 * 0.0013 + wave3 * 0.0045) * (0.35 + waterDepth * 0.95);
      float dy = (wave1 * 0.0012 - wave2 * 0.0008) * (0.25 + waterDepth * 0.75);
      sampleUv += vec2(dx, dy) * waterMask;
    }

    // ─── 2. Organic Wind Sway on Left & Right Cherry Blossom Trees / Willows ───
    float sideMask = smoothstep(0.38, 0.12, uv.x) + smoothstep(0.62, 0.88, uv.x);
    sideMask = clamp(sideMask, 0.0, 1.0);
    float treeBand = smoothstep(0.30, 0.42, uv.y) * smoothstep(0.76, 0.56, uv.y);
    float foliageMask = sideMask * treeBand;

    if (foliageMask > 0.001) {
      float windPhase = uv.x * 8.5 + uv.y * 6.0;
      float gust = sin(uTime * 1.15 + windPhase) * 0.65 + sin(uTime * 2.4 - windPhase * 1.4) * 0.35;
      float fineFlutter = sin(uTime * 3.8 + uv.y * 26.0 + uv.x * 18.0) * 0.25;
      sampleUv.x += (gust * 0.0032 + fineFlutter * 0.0011) * foliageMask;
      sampleUv.y += (sin(uTime * 1.4 + windPhase) * 0.0012) * foliageMask;
    }

    vec4 col = texture2D(uTexture, clamp(sampleUv, 0.002, 0.998));

    // ─── 3. Specular Sunlight Sparkles & Soft Ripple Highlights on Lake ───
    if (waterMask > 0.001) {
      float glintNoise = fbm(vec2(uv.x * 26.0 + uTime * 0.35, uv.y * 65.0 - uTime * 1.1));
      float sparkle = smoothstep(0.64, 0.86, glintNoise) * waterMask * (0.45 + 0.55 * (1.0 - abs(uv.x - 0.5) * 1.6));
      col.rgb += vec3(1.0, 0.97, 0.88) * sparkle * 0.26;
      // Subtle watery shimmer tint
      float shimmerBand = sin(uv.y * 72.0 - uTime * 2.5 + uv.x * 10.0) * 0.5 + 0.5;
      col.rgb += vec3(0.76, 0.91, 1.0) * shimmerBand * waterMask * 0.035;
    }

    // ─── 4. Warm Flickering Stone Lantern Glows & Water Reflections ───
    float flickerA = 0.82 + 0.18 * sin(uTime * 5.2) * cos(uTime * 3.1);
    float flickerB = 0.82 + 0.18 * sin(uTime * 4.7 + 1.4) * cos(uTime * 6.1);

    // Approximate normalized positions of the painted stone lanterns along left & right shores
    vec2 lantern1 = vec2(0.08, 0.32);
    vec2 lantern2 = vec2(0.19, 0.33);
    vec2 lantern3 = vec2(0.92, 0.32);
    vec2 lantern4 = vec2(0.83, 0.33);

    float lGlow =
      exp(-length((uv - lantern1) * vec2(1.7, 1.0)) * 13.0) * flickerA +
      exp(-length((uv - lantern2) * vec2(1.7, 1.0)) * 16.0) * flickerB +
      exp(-length((uv - lantern3) * vec2(1.7, 1.0)) * 13.0) * flickerB +
      exp(-length((uv - lantern4) * vec2(1.7, 1.0)) * 16.0) * flickerA;

    col.rgb += vec3(1.0, 0.78, 0.36) * lGlow * 0.42;

    // ─── 5. Drifting Valley Mist Across the Distant Mountains ───
    float mistBand = smoothstep(0.28, 0.40, uv.y) * smoothstep(0.60, 0.42, uv.y);
    float mistTex = fbm(vec2(uv.x * 3.6 - uTime * 0.045, uv.y * 5.0 + 1.2));
    float mistAmount = smoothstep(0.35, 0.82, mistTex) * mistBand * 0.24;
    col.rgb = mix(col.rgb, vec3(0.93, 0.97, 0.99), mistAmount);

    // ─── 6. Volumetric Morning Sunbeams from Upper Right Sky ───
    vec2 rayUv = uv - vec2(0.76, 1.05);
    float angle = atan(rayUv.y, rayUv.x);
    float rayPattern = sin(angle * 11.0 + uTime * 0.35) * 0.5 + 0.5;
    rayPattern *= sin(angle * 7.0 - uTime * 0.22) * 0.5 + 0.5;
    float rayFade = smoothstep(0.22, 0.95, uv.y) * smoothstep(1.25, 0.15, length(rayUv));
    col.rgb += vec3(1.0, 0.95, 0.82) * rayPattern * rayFade * 0.16;

    gl_FragColor = vec4(col.rgb, 1.0);
  }
`;

const SanctuaryBackdropCanvas = () => {
  const canvasHostRef = useRef(null);
  const overlayCanvasRef = useRef(null);

  useEffect(() => {
    const host = canvasHostRef.current;
    const petalCanvas = overlayCanvasRef.current;
    if (!host || !petalCanvas) return undefined;

    // ─── 1. Fullscreen Three.js WebGL Shader Renderer ─────────────────────────
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const uniforms = {
      uTexture: { value: null },
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTexSize: { value: new THREE.Vector2(1408, 768) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const texLoader = new THREE.TextureLoader();
    const bgTex = texLoader.load("/growing_tree_3d/sanctuary_sky_bg.png", (loaded) => {
      if (loaded.image) {
        uniforms.uTexSize.value.set(loaded.image.width || 1408, loaded.image.height || 768);
      }
    });
    bgTex.colorSpace = THREE.SRGBColorSpace;
    bgTex.minFilter = THREE.LinearFilter;
    bgTex.magFilter = THREE.LinearFilter;
    uniforms.uTexture.value = bgTex;

    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
      })
    );
    scene.add(quad);

    // ─── 2. High-FPS Depth-of-Field Petals & Bokeh Fireflies Overlay Canvas ───
    const ctx2d = petalCanvas.getContext("2d");
    let pw = window.innerWidth;
    let ph = window.innerHeight;
    petalCanvas.width = pw;
    petalCanvas.height = ph;

    const petals = Array.from({ length: 28 }, (_, i) => {
      const depth = 0.35 + ((i * 37) % 100) / 150; // 0.35 (far) -> 1.0 (near)
      return {
        x: ((i * 97) % 100) * 0.01 * pw,
        y: ((i * 53) % 100) * 0.01 * ph,
        vx: (0.42 + depth * 0.65) * (i % 4 === 0 ? 1.2 : 0.85),
        vy: 0.38 + depth * 0.55,
        rot: i * 0.8,
        vRot: (0.012 + depth * 0.018) * (i % 2 === 0 ? 1 : -1),
        swayPhase: i * 1.1,
        size: 4.5 + depth * 6.5,
        depth,
        isLeaf: i % 5 === 0,
      };
    });

    const fireflies = Array.from({ length: 18 }, (_, i) => ({
      x: (0.05 + ((i * 61) % 90) * 0.01) * pw,
      y: (0.48 + ((i * 43) % 48) * 0.01) * ph,
      phase: i * 1.3,
      speed: 0.6 + (i % 5) * 0.22,
      radius: 2 + (i % 3) * 1.3,
    }));

    // Smooth mouse parallax tracking
    const targetMouse = new THREE.Vector2(0.5, 0.5);
    const onPointerMove = (e) => {
      targetMouse.set(e.clientX / Math.max(window.innerWidth, 1), 1.0 - e.clientY / Math.max(window.innerHeight, 1));
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      pw = window.innerWidth;
      ph = window.innerHeight;
      renderer.setSize(pw, ph);
      uniforms.uResolution.value.set(pw, ph);
      petalCanvas.width = pw;
      petalCanvas.height = ph;
    };
    window.addEventListener("resize", onResize);

    // ─── 60fps Animation Loop ─────────────────────────────────────────────────
    let animId = null;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      animId = requestAnimationFrame(renderFrame);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      uniforms.uTime.value = t;
      uniforms.uMouse.value.lerp(targetMouse, Math.min(1, dt * 2.5));
      renderer.render(scene, camera);

      if (ctx2d) {
        ctx2d.clearRect(0, 0, pw, ph);

        // Draw soft golden bokeh fireflies drifting over the lake
        for (let i = 0; i < fireflies.length; i++) {
          const f = fireflies[i];
          const pulse = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(t * f.speed * 2.0 + f.phase));
          const fx = f.x + Math.sin(t * 0.55 + f.phase) * 26;
          const fy = f.y + Math.cos(t * 0.45 + f.phase) * 18;
          const grad = ctx2d.createRadialGradient(fx, fy, 0, fx, fy, f.radius * 5.2);
          grad.addColorStop(0, `rgba(255, 238, 155, ${0.88 * pulse})`);
          grad.addColorStop(0.45, `rgba(249, 200, 46, ${0.32 * pulse})`);
          grad.addColorStop(1, "rgba(249, 200, 46, 0)");
          ctx2d.fillStyle = grad;
          ctx2d.beginPath();
          ctx2d.arc(fx, fy, f.radius * 5.2, 0, Math.PI * 2);
          ctx2d.fill();
        }

        // Draw realistic fluttering sakura petals & occasional mint leaves
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i];
          p.x += (p.vx + Math.sin(t * 1.4 + p.swayPhase) * 0.45) * (dt * 60);
          p.y += (p.vy + Math.cos(t * 1.1 + p.swayPhase) * 0.18) * (dt * 60);
          p.rot += p.vRot * (dt * 60);

          if (p.x > pw + 24) p.x = -20;
          if (p.y > ph + 24) {
            p.y = -20;
            p.x = Math.random() * pw;
          }

          ctx2d.save();
          ctx2d.translate(p.x, p.y);
          ctx2d.rotate(p.rot);
          // 3D tumbling foreshortening illusion
          const tumbleScaleY = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.9 + p.swayPhase));
          ctx2d.scale(1, tumbleScaleY);
          ctx2d.globalAlpha = 0.45 + p.depth * 0.45;

          ctx2d.beginPath();
          ctx2d.moveTo(-p.size, 0);
          ctx2d.quadraticCurveTo(0, -p.size * 0.85, p.size, 0);
          ctx2d.quadraticCurveTo(0, p.size * 0.72, -p.size, 0);
          ctx2d.closePath();

          ctx2d.fillStyle = p.isLeaf ? "#8FF2CB" : "#FFD6E5";
          ctx2d.fill();
          ctx2d.restore();
        }
      }
    };

    renderFrame();

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      bgTex.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />
      <canvas ref={overlayCanvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};

export default SanctuaryBackdropCanvas;
