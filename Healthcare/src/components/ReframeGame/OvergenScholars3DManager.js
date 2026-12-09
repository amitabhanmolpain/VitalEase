import * as THREE from 'three';

const SCHOLAR_IMAGE_URLS = {
  left_1: '/models/overgen_room/left_scholar_1.png?v=2',
  left_2: '/models/overgen_room/left_scholar_2.png?v=2',
  left_3: '/models/overgen_room/left_scholar_3.png?v=2',
  left_4: '/models/overgen_room/left_scholar_4.png?v=2',
  right_1: '/models/overgen_room/right_scholar_1.png?v=2',
  right_2: '/models/overgen_room/right_scholar_2.png?v=2',
  right_3: '/models/overgen_room/right_scholar_3.png?v=2',
  right_4: '/models/overgen_room/right_scholar_4.png?v=2',
};

function createOffscreenCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

/**
 * Shared single-WebGLRenderer Three.js 3D Model controller for the two seated Nano Banana
 * scholars in Room 103 (Overgeneralization Study Palace).
 *
 * Keeps the outer carpet border 100% locked flat for a seamless room blend while giving
 * each scholar true 3D volumetric depth, directional candlelight shading, articulated
 * writing-arm & quill-stroke motion across the manuscript, periodic inkpot dips,
 * thoughtful head nods, and calm breathing.
 */
export class OvergenScholars3DManager {
  constructor(size = 224) {
    this.size = size;
    this.disposed = false;
    this.textures = {};
    this.images = {};
    this.targets = {
      left: { time: 0.2, canvas: createOffscreenCanvas(size) },
      right: { time: 2.7, canvas: createOffscreenCanvas(size) },
    };

    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      this.renderer.setSize(size, size, false);
      this.renderer.setPixelRatio(1);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setClearColor(0x000000, 0);
    } catch (err) {
      console.warn('WebGL unavailable for OvergenScholars3DManager, falling back to 2D:', err);
      this.renderer = null;
    }

    this._initScene();
    this._preloadAssets();
  }

  _initScene() {
    // Orthographic camera ensures exact 1-to-1 carpet border alignment with the room background
    // while preserving real 3D normal-lit depth & articulated limb displacement.
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    this.camera.position.set(0, 0, 3.0);
    this.camera.lookAt(0, 0, 0);

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.9));

    // Warm candlelight key from the central incense/candle table
    const candleKey = new THREE.DirectionalLight(0xffe4b5, 0.52);
    candleKey.position.set(1.2, 1.8, 2.6);
    this.scene.add(candleKey);

    // Subtle cool courtyard window rim light from the right
    const windowRim = new THREE.DirectionalLight(0xcbd5e1, 0.22);
    windowRim.position.set(2.2, 0.6, 1.4);
    this.scene.add(windowRim);

    // High-density articulated 3D mesh for smooth regional deformation of head, torso & quill arm
    this.geo = new THREE.PlaneGeometry(2.0, 2.0, 32, 32);
    this.basePositions = new Float32Array(this.geo.attributes.position.array);
    this.mat = new THREE.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.scene.add(this.mesh);
  }

  _preloadAssets() {
    Object.entries(SCHOLAR_IMAGE_URLS).forEach(([key, url]) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (this.disposed) return;
        this.images[key] = img;
        if (this.renderer) {
          const tex = new THREE.Texture(img);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.magFilter = THREE.LinearFilter;
          tex.minFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
          this.textures[key] = tex;
        }
      };
      img.src = url;
    });
  }

  _isWebGLUsable() {
    if (!this.renderer) return false;
    try {
      const gl = this.renderer.getContext();
      return !gl || !gl.isContextLost();
    } catch {
      return false;
    }
  }

  _smoothMask(x, y, cx, cy, rx, ry) {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    const d2 = dx * dx + dy * dy;
    if (d2 >= 1) return 0;
    const w = 1 - d2;
    return w * w;
  }

  _deformScholarMesh(side, t, reducedMotion) {
    const pos = this.geo.attributes.position;
    const base = this.basePositions;

    // 5.6-second realistic writing rhythm:
    // 0.0-0.75s: Dip quill down toward brass inkpot
    // 0.75-4.6s: Smooth multi-line cursive writing strokes across open parchment
    // 4.6-5.6s: Brief thoughtful pause & approving head nod while reading what was written
    const cycle = side === 'left' ? 5.6 : 6.2;
    const phase = t % cycle;

    let armDx = 0;
    let armDy = 0;
    let armDz = 0;
    let headNodY = 0;
    let headTiltX = 0;
    let breathAmt = 0;

    if (!reducedMotion) {
      breathAmt = Math.sin(t * 2.1 + (side === 'right' ? 1.5 : 0));

      if (phase < 0.75) {
        // Dipping quill toward inkpot
        const dip = Math.sin((phase / 0.75) * Math.PI);
        armDx = (side === 'left' ? -0.055 : 0.055) * dip;
        armDy = -0.065 * dip;
        armDz = 0.04 * dip;
        headNodY = -0.022 * dip;
      } else if (phase < 4.65) {
        // Writing line-by-line across the open book
        const wt = (phase - 0.75) * 1.45;
        const lineFrac = wt % 1.0; // 0 -> 1 left-to-right across page
        const scribble = Math.sin(t * 17.5 + (side === 'right' ? 2.1 : 0));
        const scribbleY = Math.cos(t * 14.2 + (side === 'right' ? 1.3 : 0));
        const sweep = (lineFrac - 0.5) * 0.095;
        armDx = (side === 'left' ? sweep : -sweep * 0.85) + scribble * 0.022;
        armDy = scribbleY * 0.024 - Math.floor(wt % 3) * 0.008;
        armDz = 0.055 + Math.abs(scribble) * 0.025;
        // Head follows the writing line & nods subtly on each stroke
        headTiltX = (lineFrac - 0.5) * 0.028;
        headNodY = -0.015 + Math.sin(t * 4.2) * 0.014;
      } else {
        // Thoughtful pause: lean back slightly & nod while reviewing manuscript
        const p = (phase - 4.65) / (cycle - 4.65);
        const env = Math.sin(p * Math.PI);
        armDy = 0.032 * env;
        armDz = 0.04 * env;
        headNodY = Math.sin(p * Math.PI * 2) * 0.028 * env;
      }
    }

    const isLeft = side === 'left';

    for (let i = 0; i < pos.count; i++) {
      const i3 = i * 3;
      const bx = base[i3];     // -1 .. +1
      const by = base[i3 + 1]; // -1 .. +1

      // Lock the outer carpet frame strictly flat so the 3D scholar blends seamlessly into Room 103
      if (Math.abs(bx) > 0.62 || by > 0.68 || by < -0.78) {
        pos.array[i3] = bx;
        pos.array[i3 + 1] = by;
        pos.array[i3 + 2] = 0;
        continue;
      }

      let x = bx;
      let y = by;
      let z = 0;

      // Regional anatomical weights tailored to each Nano Banana scholar's exact seated pose
      const headW = isLeft
        ? this._smoothMask(bx, by, -0.06, 0.34, 0.32, 0.30)
        : this._smoothMask(bx, by, 0.08, 0.32, 0.32, 0.30);

      const torsoW = isLeft
        ? this._smoothMask(bx, by, -0.14, -0.10, 0.38, 0.42)
        : this._smoothMask(bx, by, 0.04, -0.08, 0.42, 0.40);

      const armQuillW = isLeft
        ? this._smoothMask(bx, by, 0.14, -0.14, 0.32, 0.28)
        : this._smoothMask(bx, by, -0.12, -0.18, 0.32, 0.28);

      // Smooth 3D volumetric depth (turbans, shoulders & writing arm pop gently in 3D relief)
      z += headW * 0.24 + torsoW * 0.18 + armQuillW * 0.15;

      // Calm chest breathing
      y += torsoW * breathAmt * 0.016;
      z += torsoW * breathAmt * 0.025;

      // Thoughtful reading & writing head movement
      x += headW * headTiltX;
      y += headW * headNodY;
      z += headW * Math.max(0, -headNodY) * 0.8;

      // Expressive articulated 3D writing hand & quill motion
      x += armQuillW * armDx;
      y += armQuillW * armDy;
      z += armQuillW * armDz;

      pos.array[i3] = x;
      pos.array[i3 + 1] = y;
      pos.array[i3 + 2] = z;
    }

    pos.needsUpdate = true;
    this.geo.computeVertexNormals();
  }

  renderScholar(side = 'left', dt = 0.016, reducedMotion = false) {
    if (this.disposed) return null;
    const st = this.targets[side] || this.targets.left;
    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.time += clampedDt;
    }

    const writeSeq = [1, 2, 3, 4, 3, 2];
    const frameNum = reducedMotion
      ? 1
      : writeSeq[Math.floor(st.time * (side === 'left' ? 3.5 : 3.1)) % writeSeq.length];
    const key = `${side}_${frameNum}`;
    const fallbackKey = `${side}_1`;

    if (!this.images[key] && !this.images[fallbackKey]) return null;

    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.size, this.size);

    if (this._isWebGLUsable() && (this.textures[key] || this.textures[fallbackKey])) {
      const tex = this.textures[key] || this.textures[fallbackKey];
      if (this.mat.map !== tex) {
        this.mat.map = tex;
        this.mat.needsUpdate = true;
      }

      this._deformScholarMesh(side, st.time, reducedMotion);
      this.renderer.setViewport(0, 0, this.size, this.size);
      this.renderer.render(this.scene, this.camera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.size, this.size);
      return st.canvas;
    }

    const img = this.images[key] || this.images[fallbackKey];
    outCtx.drawImage(img, 0, 0, this.size, this.size);
    return st.canvas;
  }

  dispose() {
    this.disposed = true;
    Object.values(this.textures).forEach((tex) => tex?.dispose());
    this.textures = {};
    this.geo?.dispose();
    this.mat?.dispose();
    try {
      this.renderer?.forceContextLoss();
    } catch {
      // ignore
    }
    this.renderer?.dispose();
    this.renderer = null;
  }
}
