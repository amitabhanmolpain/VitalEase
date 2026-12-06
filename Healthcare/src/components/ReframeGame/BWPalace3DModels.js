import * as THREE from 'three';

const GUARD_IMAGE_URLS = {
  front: '/models/bw_room/guard_front.png?v=2',
  front_w2: '/models/bw_room/guard_front_w2.png?v=2',
  back: '/models/bw_room/guard_back.png?v=2',
  back_w2: '/models/bw_room/guard_back_w2.png?v=2',
  right_1: '/models/bw_room/guard_right_1.png?v=2',
  right_2: '/models/bw_room/guard_right_2.png?v=2',
};

const SOFA_IMAGE_URLS = {
  left_man: '/models/bw_room/sofa_left_man.png?v=1',
  left_woman: '/models/bw_room/sofa_left_woman.png?v=1',
  right_man: '/models/bw_room/sofa_right_man.png?v=1',
  right_woman: '/models/bw_room/sofa_right_woman.png?v=1',
};

const COURTIER_IMAGE_URLS = {
  courtier_man: '/models/bw_room/courtier_man.png?v=1',
  courtier_woman: '/models/bw_room/courtier_woman.png?v=1',
};

function createOffscreenCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

/**
 * Shared single-WebGLRenderer Three.js controller for the Split Throne Hall (black_and_white):
 * - True 3D articulated Royal Palace Guard models (front/back/sideways walk cycles, 3D leg swing,
 *   3D volumetric shading & cylindrical depth, 3D grounded shadows, corner alert scanning)
 * - Standing 3D Royal Courtiers sized proportionally to the main player, stationed inside designated
 *   carpet lounge zones performing animated 3D activities (reading a golden royal decree scroll
 *   & serving masala chai from a 3D golden tray with rising steam)
 * - Seated 3D Royal Couples conversing comfortably on both sofas
 */
export class BWPalace3DManager {
  constructor(charSize = 224) {
    this.charSize = charSize;
    this.disposed = false;
    this.textures = {};
    this.images = {};
    this.guardTargets = {};
    this.courtierTargets = {};

    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      this.renderer.setSize(charSize, charSize, false);
      this.renderer.setPixelRatio(1);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setClearColor(0x000000, 0);
    } catch (err) {
      console.warn('WebGL unavailable for BWPalace3DManager, using animated 2D fallback:', err);
      this.renderer = null;
    }

    this._initScenes();
    this._preloadAssets();
  }

  _initScenes() {
    // 1. 3D Palace Guard Rig (3D Perspective Camera + Directional Lighting + 3D Animated Volumetric Mesh)
    this.guardCamera = new THREE.PerspectiveCamera(25, 1, 0.1, 20);
    this.guardCamera.position.set(0, 0.18, 4.4);
    this.guardCamera.lookAt(0, 0.0, 0);

    this.guardScene = new THREE.Scene();
    this.guardScene.add(new THREE.AmbientLight(0xffffff, 1.85));
    const gKeyLight = new THREE.DirectionalLight(0xffe7b3, 0.55);
    gKeyLight.position.set(1.5, 2.5, 3.0);
    this.guardScene.add(gKeyLight);

    this.guardRoot = new THREE.Group();
    this.guardScene.add(this.guardRoot);

    const gShadowGeo = new THREE.CircleGeometry(0.4, 24);
    gShadowGeo.rotateX(-Math.PI / 2);
    this.guardShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050812,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.guardShadow = new THREE.Mesh(gShadowGeo, this.guardShadowMat);
    this.guardShadow.position.set(0, -0.82, -0.04);
    this.guardShadow.scale.set(1.0, 1.0, 0.45);
    this.guardScene.add(this.guardShadow);

    this.guardGeo = new THREE.PlaneGeometry(1.78, 1.78, 20, 24);
    this.guardBasePos = new Float32Array(this.guardGeo.attributes.position.array);
    this.guardMat = new THREE.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.85,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    this.guardMesh = new THREE.Mesh(this.guardGeo, this.guardMat);
    this.guardMesh.position.set(0, 0.03, 0);
    this.guardRoot.add(this.guardMesh);

    // Subtle 3D metallic spear shaft highlight accent that tracks guard spear position in 3D space
    const spearTipGeo = new THREE.ConeGeometry(0.045, 0.16, 4);
    const spearTipMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0x334155,
      metalness: 0.75,
      roughness: 0.2,
      transparent: true,
      opacity: 0.38,
    });
    this.spearGlintMesh = new THREE.Mesh(spearTipGeo, spearTipMat);
    this.spearGlintMesh.position.set(0.32, 0.72, 0.14);
    this.guardRoot.add(this.spearGlintMesh);

    // 2. 3D Standing Courtier Scene (with attached 3D Activity Props: Scroll & Masala Chai Tray)
    this.courtierCamera = new THREE.PerspectiveCamera(25, 1, 0.1, 20);
    this.courtierCamera.position.set(0, 0.18, 4.4);
    this.courtierCamera.lookAt(0, 0.0, 0);

    this.courtierScene = new THREE.Scene();
    this.courtierScene.add(new THREE.AmbientLight(0xffffff, 1.8));
    const cLight = new THREE.DirectionalLight(0xfff1cc, 0.65);
    cLight.position.set(1.5, 2.4, 3.0);
    this.courtierScene.add(cLight);

    this.courtierRoot = new THREE.Group();
    this.courtierScene.add(this.courtierRoot);

    const cShadowGeo = new THREE.CircleGeometry(0.36, 24);
    cShadowGeo.rotateX(-Math.PI / 2);
    this.courtierShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050812,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.courtierShadow = new THREE.Mesh(cShadowGeo, this.courtierShadowMat);
    this.courtierShadow.position.set(0, -0.82, -0.04);
    this.courtierShadow.scale.set(1.0, 1.0, 0.45);
    this.courtierScene.add(this.courtierShadow);

    this.courtierGeo = new THREE.PlaneGeometry(1.78, 1.78, 18, 22);
    this.courtierBasePos = new Float32Array(this.courtierGeo.attributes.position.array);
    this.courtierMat = new THREE.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    this.courtierMesh = new THREE.Mesh(this.courtierGeo, this.courtierMat);
    this.courtierMesh.position.set(0, 0.03, 0);
    this.courtierRoot.add(this.courtierMesh);

    // 3D Prop A: Unrolled Illuminated Golden Royal Decree Scroll
    this.scrollGroup = new THREE.Group();
    const parchment = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7, side: THREE.DoubleSide })
    );
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.55, roughness: 0.35 });
    const leftRod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 10), rodMat);
    leftRod.position.set(-0.23, 0, 0);
    const rightRod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 10), rodMat);
    rightRod.position.set(0.23, 0, 0);
    // Faint gold seal & script bars
    const scriptBar1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.025),
      new THREE.MeshBasicMaterial({ color: 0x92400e })
    );
    scriptBar1.position.set(0, 0.06, 0.01);
    const scriptBar2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.025),
      new THREE.MeshBasicMaterial({ color: 0x92400e })
    );
    scriptBar2.position.set(-0.02, -0.01, 0.01);
    const waxSeal = new THREE.Mesh(
      new THREE.CircleGeometry(0.035, 12),
      new THREE.MeshBasicMaterial({ color: 0xb91c1c })
    );
    waxSeal.position.set(0.11, -0.07, 0.012);
    this.scrollGroup.add(parchment, leftRod, rightRod, scriptBar1, scriptBar2, waxSeal);
    this.scrollGroup.position.set(0.02, -0.04, 0.24);
    this.scrollGroup.rotation.x = -0.35;
    this.scrollGroup.visible = false;
    this.courtierRoot.add(this.scrollGroup);

    // 3D Prop B: Golden Masala Chai Tray & Steaming Porcelain Cups
    this.teaGroup = new THREE.Group();
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.20, 0.035, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.72, roughness: 0.25 })
    );
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.35 });
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.08, 12), cupMat);
    cup1.position.set(-0.08, 0.055, 0.02);
    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.08, 12), cupMat);
    cup2.position.set(0.08, 0.055, -0.02);
    this.steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });
    this.steamOrb1 = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), this.steamMat);
    this.steamOrb2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), this.steamMat);
    this.teaGroup.add(tray, cup1, cup2, this.steamOrb1, this.steamOrb2);
    this.teaGroup.position.set(0.0, -0.08, 0.28);
    this.teaGroup.rotation.x = 0.26;
    this.teaGroup.visible = false;
    this.courtierRoot.add(this.teaGroup);

    // 3. Seated 3D Sofa Sitters Scene (adult scale)
    const halfSofa = 0.90;
    this.sofaCamera = new THREE.OrthographicCamera(-halfSofa, halfSofa, halfSofa, -halfSofa, 0.1, 20);
    this.sofaCamera.position.set(0, 0.06, 4.5);
    this.sofaCamera.lookAt(0, 0, 0);

    this.sofaScene = new THREE.Scene();
    this.sofaRoot = new THREE.Group();
    this.sofaScene.add(this.sofaRoot);

    this.sitterRigs = [0, 1].map((slot) => {
      const group = new THREE.Group();
      this.sofaRoot.add(group);

      const sGeo = new THREE.CircleGeometry(0.34, 20);
      sGeo.rotateX(-Math.PI / 2);
      const sMat = new THREE.MeshBasicMaterial({
        color: 0x05070c,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      });
      const shadowMesh = new THREE.Mesh(sGeo, sMat);
      shadowMesh.position.set(0, -0.56, -0.04);
      shadowMesh.scale.set(1.15, 1.0, 0.52);
      group.add(shadowMesh);

      const geo = new THREE.PlaneGeometry(1.24, 1.24, 16, 16);
      const basePositions = new Float32Array(geo.attributes.position.array);
      const mat = new THREE.MeshBasicMaterial({
        transparent: true,
        alphaTest: 0.18,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);

      return { slot, group, geo, basePositions, mat, mesh, shadowMesh };
    });

    this.sofaStates = {
      left: { time: 0.3, canvas: createOffscreenCanvas(this.charSize) },
      right: { time: 2.2, canvas: createOffscreenCanvas(this.charSize) },
    };
  }

  _preloadAssets() {
    const allEntries = { ...GUARD_IMAGE_URLS, ...SOFA_IMAGE_URLS, ...COURTIER_IMAGE_URLS };
    Object.entries(allEntries).forEach(([key, url]) => {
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

  _deformMesh(geo, base, { walkTime, idleTime, isMoving, facingHorizontal, isCourtier = false }) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const i3 = i * 3;
      const bx = base[i3];
      const by = base[i3 + 1];
      const nx = bx / 0.89;
      const ny = by / 0.89;

      // Cylindrical 3D depth across torso & head
      let z = Math.cos(Math.min(1.35, Math.abs(nx)) * 1.1) * 0.16;
      let x = bx;
      let y = by;

      if (ny > -0.22 && ny < 0.35 && Math.abs(nx) < 0.6) {
        const breath = Math.sin(idleTime * 2.2) * 0.024;
        z += breath;
        x *= 1 + breath * 0.4;
      }

      if (isCourtier && ny > 0.38) {
        const nod = Math.sin(idleTime * 2.8) * 0.022;
        y += nod;
        z += Math.abs(nod) * 0.7;
      }

      // Pronounced 3D leg swing when marching (front, back, or sideways)
      if (isMoving && ny < -0.42) {
        const legWeight = Math.min(1, (-0.42 - ny) / 0.48);
        const sideSign = bx >= 0 ? 1 : -1;
        const swing = Math.sin(walkTime) * sideSign * legWeight;
        if (facingHorizontal) {
          x += swing * 0.065;
          y += Math.max(0, swing) * 0.04;
          z += swing * 0.10;
        } else {
          y += Math.max(0, swing) * 0.065;
          z += swing * 0.16;
        }
      }

      pos.array[i3] = x;
      pos.array[i3 + 1] = y;
      pos.array[i3 + 2] = z;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  _getGuardTarget(index) {
    if (!this.guardTargets[index]) {
      this.guardTargets[index] = {
        walkTime: index * 1.3,
        idleTime: index * 0.9,
        yaw: 0,
        canvas: createOffscreenCanvas(this.charSize),
      };
    }
    return this.guardTargets[index];
  }

  _getCourtierTarget(index) {
    if (!this.courtierTargets[index]) {
      this.courtierTargets[index] = {
        idleTime: index * 1.7,
        canvas: createOffscreenCanvas(this.charSize),
      };
    }
    return this.courtierTargets[index];
  }

  renderGuard(index, { dx = 0, dy = 0, dt = 0.016, isMoving = false, facing = 1, reducedMotion = false }) {
    const st = this._getGuardTarget(index);
    if (this.disposed || (!this.images.front && !this.images.right_1)) return null;

    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.idleTime += clampedDt;
      if (isMoving) st.walkTime += clampedDt * 8.4;
    }

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const facingHorizontal = isMoving && absX >= absY * 0.55;
    const stepIdx = Math.floor((st.walkTime / Math.PI) * 2) % 2;

    let spriteKey = 'front';
    let flipX = facing >= 0 ? 1 : -1;
    let targetYaw = 0;

    if (!isMoving) {
      spriteKey = 'front';
      targetYaw = reducedMotion ? 0 : Math.sin(st.idleTime * 1.15) * 0.22;
    } else if (facingHorizontal) {
      flipX = dx >= 0 ? 1 : -1;
      spriteKey = stepIdx === 0 ? 'right_1' : 'right_2';
      targetYaw = dx >= 0 ? 0.22 : -0.22;
    } else if (dy < 0) {
      spriteKey = stepIdx === 0 ? 'back' : 'back_w2';
      flipX = 1;
      targetYaw = reducedMotion ? 0 : Math.sin(st.walkTime) * 0.08;
    } else {
      spriteKey = stepIdx === 0 ? 'front' : 'front_w2';
      flipX = 1;
      targetYaw = reducedMotion ? 0 : Math.sin(st.walkTime) * 0.08;
    }

    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.charSize, this.charSize);

    if (this._isWebGLUsable() && (this.textures[spriteKey] || this.textures.front)) {
      const tex = this.textures[spriteKey] || this.textures.front;
      if (this.guardMat.map !== tex) {
        this.guardMat.map = tex;
        this.guardMat.needsUpdate = true;
      }

      st.yaw += (targetYaw - st.yaw) * Math.min(1, clampedDt * 10);
      this.guardRoot.rotation.y = st.yaw;
      this.guardRoot.scale.x = flipX;

      const stepLift = isMoving && !reducedMotion ? Math.abs(Math.sin(st.walkTime)) * 0.065 : 0;
      const breathBob = !isMoving && !reducedMotion ? Math.sin(st.idleTime * 2.1) * 0.014 : 0;
      const stepTilt = isMoving && !reducedMotion ? Math.sin(st.walkTime) * 0.05 : 0;
      this.guardMesh.position.y = 0.03 + stepLift + breathBob;
      this.guardMesh.rotation.z = stepTilt;
      this.spearGlintMesh.position.y = 0.72 + stepLift + breathBob;
      this.spearGlintMesh.material.opacity = isMoving ? 0.25 + 0.25 * Math.abs(Math.sin(st.walkTime)) : 0.2;
      this.guardShadow.scale.set(1 - stepLift * 1.2, 1, (1 - stepLift * 1.2) * 0.45);
      this.guardShadowMat.opacity = 0.36 - stepLift * 1.0;

      this._deformMesh(this.guardGeo, this.guardBasePos, {
        walkTime: st.walkTime,
        idleTime: st.idleTime,
        isMoving: isMoving && !reducedMotion,
        facingHorizontal,
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.guardScene, this.guardCamera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.charSize, this.charSize);
      return st.canvas;
    }

    const img = this.images[spriteKey] || this.images.front;
    if (!img) return null;
    const bounce = isMoving && !reducedMotion ? -Math.abs(Math.sin(st.walkTime)) * 4 : 0;
    const tilt = isMoving && !reducedMotion ? Math.sin(st.walkTime) * 0.04 : 0;
    outCtx.save();
    outCtx.translate(this.charSize / 2, this.charSize * 0.88);
    outCtx.fillStyle = 'rgba(5, 8, 18, 0.34)';
    outCtx.beginPath();
    outCtx.ellipse(0, 0, this.charSize * 0.18, this.charSize * 0.06, 0, 0, Math.PI * 2);
    outCtx.fill();
    outCtx.translate(0, bounce);
    outCtx.rotate(tilt);
    outCtx.scale(flipX, 1);
    outCtx.drawImage(img, -this.charSize * 0.44, -this.charSize * 0.82, this.charSize * 0.88, this.charSize * 0.88);
    outCtx.restore();
    return st.canvas;
  }

  renderCourtier(index, { key = 'courtier_man', flipX = 1, activity = 'converse', dt = 0.016, reducedMotion = false }) {
    const st = this._getCourtierTarget(index);
    if (this.disposed || !this.images[key]) return null;

    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.idleTime += clampedDt;
    }
    const t = st.idleTime;

    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.charSize, this.charSize);

    if (this._isWebGLUsable() && this.textures[key]) {
      const tex = this.textures[key];
      if (this.courtierMat.map !== tex) {
        this.courtierMat.map = tex;
        this.courtierMat.needsUpdate = true;
      }

      // Match main player's chunky silhouette & height cleanly
      this.courtierRoot.scale.set(flipX * 1.08, 1.0, 1.0);
      this.courtierRoot.rotation.y = reducedMotion ? 0 : Math.sin(t * 1.15) * 0.22;
      this.courtierMesh.position.y = 0.03 + (reducedMotion ? 0 : Math.sin(t * 2.2) * 0.016);
      this.courtierMesh.rotation.z = reducedMotion ? 0 : Math.sin(t * 1.4) * 0.025;
      this.courtierShadow.scale.set(1.02, 1, 0.45);
      this.courtierShadowMat.opacity = 0.34;

      // Toggle & animate 3D designated activity props
      this.scrollGroup.visible = activity === 'scroll';
      this.teaGroup.visible = activity === 'tea';
      if (this.scrollGroup.visible) {
        this.scrollGroup.position.y = -0.04 + (reducedMotion ? 0 : Math.sin(t * 2.5) * 0.025);
        this.scrollGroup.rotation.x = -0.35 + (reducedMotion ? 0 : Math.sin(t * 1.8) * 0.08);
      }
      if (this.teaGroup.visible) {
        this.teaGroup.position.y = -0.08 + (reducedMotion ? 0 : Math.sin(t * 2.2) * 0.02);
        this.teaGroup.rotation.z = reducedMotion ? 0 : Math.sin(t * 1.7) * 0.04;
        const s1 = (t * 0.9) % 1;
        const s2 = (t * 0.9 + 0.5) % 1;
        this.steamOrb1.position.set(-0.08 + Math.sin(t * 3) * 0.015, 0.10 + s1 * 0.16, 0.02);
        this.steamOrb2.position.set(0.08 + Math.cos(t * 2.8) * 0.015, 0.10 + s2 * 0.16, -0.02);
        this.steamMat.opacity = Math.sin(s1 * Math.PI) * 0.55;
      }

      this._deformMesh(this.courtierGeo, this.courtierBasePos, {
        walkTime: 0,
        idleTime: t,
        isMoving: false,
        facingHorizontal: false,
        isCourtier: true,
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.courtierScene, this.courtierCamera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.charSize, this.charSize);
      return st.canvas;
    }

    const img = this.images[key];
    outCtx.save();
    outCtx.translate(this.charSize / 2, this.charSize * 0.88);
    outCtx.fillStyle = 'rgba(5, 8, 18, 0.32)';
    outCtx.beginPath();
    outCtx.ellipse(0, 0, this.charSize * 0.18, this.charSize * 0.055, 0, 0, Math.PI * 2);
    outCtx.fill();
    outCtx.scale(flipX, 1);
    outCtx.drawImage(img, -this.charSize * 0.45, -this.charSize * 0.82, this.charSize * 0.90, this.charSize * 0.86);
    outCtx.restore();
    return st.canvas;
  }

  renderSofaSitters(side = 'left', dt = 0.016, reducedMotion = false) {
    const st = this.sofaStates[side];
    if (!st || this.disposed) return null;

    const isLeft = side === 'left';
    const manKey = isLeft ? 'left_man' : 'right_man';
    const womanKey = isLeft ? 'left_woman' : 'right_woman';
    if (!this.images[manKey] && !this.images[womanKey]) return null;

    if (!reducedMotion) {
      st.time += Math.min(dt, 0.05);
    }
    const t = st.time;
    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.charSize, this.charSize);

    const slotsCfg = [
      {
        key: manKey,
        baseX: isLeft ? 0.05 : -0.05,
        baseY: 0.24,
        baseZ: -0.18,
        phase: 0.0,
        partnerDir: isLeft ? 1 : -1,
      },
      {
        key: womanKey,
        baseX: isLeft ? -0.07 : 0.07,
        baseY: -0.22,
        baseZ: 0.18,
        phase: 3.14,
        partnerDir: isLeft ? -1 : 1,
      },
    ];

    if (this._isWebGLUsable() && (this.textures[manKey] || this.textures[womanKey])) {
      slotsCfg.forEach((cfg, i) => {
        const rig = this.sitterRigs[i];
        const tex = this.textures[cfg.key];
        rig.mesh.visible = Boolean(tex);
        rig.shadowMesh.visible = Boolean(tex);
        if (!tex) return;

        if (rig.mat.map !== tex) {
          rig.mat.map = tex;
          rig.mat.needsUpdate = true;
        }
        rig.shadowMesh.material.opacity = isLeft ? 0.44 : 0.26;
        rig.group.position.set(cfg.baseX, cfg.baseY, cfg.baseZ);

        const speakTurn = reducedMotion ? 0 : Math.max(0, Math.sin(t * 1.35 + cfg.phase));
        const headNod = reducedMotion ? 0 : Math.sin(t * 4.4 + cfg.phase) * speakTurn * 0.032;
        const armWave = reducedMotion ? 0 : Math.sin(t * 5.6 + cfg.phase * 1.4) * speakTurn;

        rig.group.rotation.y = reducedMotion
          ? 0
          : Math.sin(t * 0.9 + cfg.phase) * 0.18 + speakTurn * 0.14 * cfg.partnerDir;
        rig.mesh.rotation.z = reducedMotion ? 0 : speakTurn * 0.045 * cfg.partnerDir;
        rig.mesh.position.y = reducedMotion ? 0 : Math.sin(t * 2.2 + cfg.phase) * 0.018 + speakTurn * 0.016;

        const pos = rig.geo.attributes.position;
        const base = rig.basePositions;
        for (let vi = 0; vi < pos.count; vi++) {
          const i3 = vi * 3;
          const bx = base[i3];
          const by = base[i3 + 1];
          const nx = bx / 0.62;
          const ny = by / 0.62;

          let z = Math.cos(Math.min(1.35, Math.abs(nx)) * 1.05) * 0.14;
          if (ny < -0.15 && ny > -0.65) z += 0.07;
          let x = bx;
          let y = by;

          if (!reducedMotion) {
            if (ny > -0.15 && ny < 0.42 && Math.abs(nx) < 0.65) {
              const breath = Math.sin(t * 2.1 + cfg.phase) * 0.02;
              z += breath;
              x *= 1 + breath * 0.35;
            }
            if (ny > 0.38) {
              y += headNod;
              z += Math.abs(headNod) * 0.8;
            } else if (ny > -0.25 && ny <= 0.25 && Math.abs(nx) > 0.18) {
              y += armWave * 0.028;
              z += armWave * 0.042;
            }
          }

          pos.array[i3] = x;
          pos.array[i3 + 1] = y;
          pos.array[i3 + 2] = z;
        }
        pos.needsUpdate = true;
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.sofaScene, this.sofaCamera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.charSize, this.charSize);
      return st.canvas;
    }

    slotsCfg.forEach((cfg) => {
      const img = this.images[cfg.key];
      if (!img) return;
      const speakTurn = reducedMotion ? 0 : Math.max(0, Math.sin(t * 1.35 + cfg.phase));
      const nodY = reducedMotion ? 0 : Math.sin(t * 4.4 + cfg.phase) * speakTurn * 2.2;
      const lean = reducedMotion ? 0 : speakTurn * 0.04 * cfg.partnerDir;
      const cx = this.charSize * (0.5 + cfg.baseX * 0.55);
      const cy = this.charSize * (0.5 - cfg.baseY * 0.55);
      const w = this.charSize * 0.58;
      outCtx.save();
      outCtx.translate(cx, cy + nodY);
      outCtx.rotate(lean);
      outCtx.drawImage(img, -w / 2, -w / 2, w, w);
      outCtx.restore();
    });
    return st.canvas;
  }

  dispose() {
    this.disposed = true;
    Object.values(this.textures).forEach((tex) => tex?.dispose());
    this.textures = {};
    this.guardGeo?.dispose();
    this.guardMat?.dispose();
    this.guardShadow?.geometry?.dispose();
    this.guardShadowMat?.dispose();
    this.spearGlintMesh?.geometry?.dispose();
    this.spearGlintMesh?.material?.dispose();
    this.courtierGeo?.dispose();
    this.courtierMat?.dispose();
    this.courtierShadow?.geometry?.dispose();
    this.courtierShadowMat?.dispose();
    this.sitterRigs?.forEach((rig) => {
      rig.geo?.dispose();
      rig.mat?.dispose();
      rig.shadowMesh?.geometry?.dispose();
      rig.shadowMesh?.material?.dispose();
    });
    try {
      this.renderer?.forceContextLoss();
    } catch {
      // ignore
    }
    this.renderer?.dispose();
    this.renderer = null;
  }
}
