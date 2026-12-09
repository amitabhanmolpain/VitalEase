import * as THREE from 'three';

const SCHOLAR_3D_URLS = {
  left_1: '/models/overgen_room/left_scholar_3d.png?v=2',
  left_2: '/models/overgen_room/left_scholar_3d_2.png?v=1',
  right_1: '/models/overgen_room/right_scholar_3d.png?v=2',
  right_2: '/models/overgen_room/right_scholar_3d_2.png?v=1',
  right_3: '/models/overgen_room/right_scholar_3d_3.png?v=1',
};

function createOffscreenCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

/**
 * Shared single-WebGLRenderer Three.js 3D Model controller for the two isolated
 * Nano Banana seated scholars in Room 103 (Overgeneralization Study Palace).
 *
 * Plays crisp hand-drawn Nano Banana multi-frame writing & page-turning sprites
 * on a rigid cylindrical 3D relief plane (zero jelly warping!) with grounded 3D
 * rug shadows and warm candlelight directional shading.
 */
export class OvergenScholars3DManager {
  constructor(size = 240) {
    this.size = size;
    this.disposed = false;
    this.textures = {};
    this.images = {};
    this.targets = {
      left: { time: 0.0, canvas: createOffscreenCanvas(size) },
      right: { time: 1.4, canvas: createOffscreenCanvas(size) },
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
    this.camera = new THREE.PerspectiveCamera(25, 1, 0.1, 20);
    this.camera.position.set(0, 0.22, 4.35);
    this.camera.lookAt(0, 0.0, 0);

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.9));

    const candleKey = new THREE.DirectionalLight(0xffe7b3, 0.52);
    candleKey.position.set(1.4, 2.4, 2.8);
    this.scene.add(candleKey);

    const windowRim = new THREE.DirectionalLight(0xbae6fd, 0.22);
    windowRim.position.set(2.4, 1.0, 1.5);
    this.scene.add(windowRim);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    // Grounded 3D shadow resting cleanly on the empty prayer rug
    const shadowGeo = new THREE.CircleGeometry(0.45, 28);
    shadowGeo.rotateX(-Math.PI / 2);
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x1a0c06,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.shadowMesh.position.set(0, -0.78, -0.05);
    this.shadowMesh.scale.set(1.12, 1.0, 0.46);
    this.scene.add(this.shadowMesh);

    // Clean rigid cylindrical 3D relief plane (strictly Z-depth only — zero X/Y jelly warping!)
    this.geo = new THREE.PlaneGeometry(1.78, 1.78, 16, 16);
    const pos = this.geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const i3 = i * 3;
      const nx = pos.array[i3] / 0.89;
      pos.array[i3 + 2] = Math.cos(Math.min(1.25, Math.abs(nx)) * 1.05) * 0.14;
    }
    pos.needsUpdate = true;
    this.geo.computeVertexNormals();

    this.mat = new THREE.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.18,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.position.set(0, 0.02, 0);
    this.rootGroup.add(this.mesh);
  }

  _preloadAssets() {
    Object.entries(SCHOLAR_3D_URLS).forEach(([key, url]) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (this.disposed) return;
        this.images[key] = img;
        if (this.renderer) {
          const tex = new THREE.Texture(img);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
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

  _pickFrameKey(side, t, reducedMotion) {
    if (reducedMotion) return `${side}_1`;
    if (side === 'left') {
      // Natural deliberate writing rhythm: write left side -> move quill right -> hold -> return
      const phase = t % 2.4;
      const desired = phase < 1.15 ? 'left_1' : 'left_2';
      return this.images[desired] ? desired : 'left_1';
    }
    // Right scholar: write left page -> write right page -> lift quill & turn parchment page!
    const phase = t % 4.6;
    let desired = 'right_1';
    if (phase < 1.55) {
      desired = 'right_1';
    } else if (phase < 3.15) {
      desired = 'right_2';
    } else {
      desired = 'right_3';
    }
    return this.images[desired] ? desired : 'right_1';
  }

  renderScholar(side = 'left', dt = 0.016, reducedMotion = false) {
    if (this.disposed) return null;
    const fallbackKey = `${side}_1`;
    if (!this.images[fallbackKey]) return null;

    const st = this.targets[side] || this.targets.left;
    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.time += clampedDt;
    }

    const frameKey = this._pickFrameKey(side, st.time, reducedMotion);
    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.size, this.size);

    if (this._isWebGLUsable() && (this.textures[frameKey] || this.textures[fallbackKey])) {
      const tex = this.textures[frameKey] || this.textures[fallbackKey];
      if (this.mat.map !== tex) {
        this.mat.map = tex;
        this.mat.needsUpdate = true;
      }

      // Very subtle, natural 3D breathing & gentle reading posture (zero rubbery distortion)
      this.rootGroup.rotation.y = reducedMotion ? 0 : Math.sin(st.time * 0.9 + (side === 'right' ? 1.6 : 0)) * 0.032;
      this.rootGroup.rotation.x = 0;
      this.mesh.position.y = 0.02 + (reducedMotion ? 0 : Math.sin(st.time * 1.9) * 0.005);

      this.renderer.setViewport(0, 0, this.size, this.size);
      this.renderer.render(this.scene, this.camera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.size, this.size);
      return st.canvas;
    }

    const img = this.images[frameKey] || this.images[fallbackKey];
    outCtx.drawImage(img, 0, 0, this.size, this.size);
    return st.canvas;
  }

  dispose() {
    this.disposed = true;
    Object.values(this.textures).forEach((tex) => tex?.dispose());
    this.textures = {};
    this.geo?.dispose();
    this.mat?.dispose();
    this.shadowMesh?.geometry?.dispose();
    this.shadowMat?.dispose();
    try {
      this.renderer?.forceContextLoss();
    } catch {
      // ignore
    }
    this.renderer?.dispose();
    this.renderer = null;
  }
}
