import * as THREE from 'three';

const SAINT_POSE_URLS = {
  exhale: '/models/saint_3d/saint_exhale.png?v=4',
  speak_mid: '/models/saint_3d/saint_speak_mid.png?v=4',
  speak_open: '/models/saint_3d/saint_speak_open.png?v=4',
  mat: '/models/saint_3d/saint_mat_base.png?v=4',
};

const SPEAK_SEQUENCE = ['exhale', 'speak_mid', 'speak_open', 'speak_mid', 'speak_open', 'speak_mid'];

/**
 * 3D / 2.5D animated Three.js model for the meditating Temple Saint on Floor 1.
 * Uses OrthographicCamera + layered renderOrder (depthTest: false) so the prayer mat
 * stays 100% visible under him, 3D breathing expansion never causes camera magnification,
 * and closed-eye lip-sync runs smoothly using cache-busted Nano Banana sprites.
 */
export class Saint3DModel {
  constructor(width = 320, height = 320, { showMat = true } = {}) {
    this.width = width;
    this.height = height;
    this.showMat = showMat;
    this.clockTime = 0;
    this.speakTimer = 0;
    this.speakIndex = 0;
    this.breathCycleSeconds = 6.4;
    this.currentPoseKey = 'exhale';
    this.disposed = false;

    this.scene = new THREE.Scene();
    const halfView = 1.235;
    this.camera = new THREE.OrthographicCamera(-halfView, halfView, halfView, -halfView, 0.1, 20);
    this.camera.position.set(0, 0, 5);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    this.textures = {};
    this._loadTextures();

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    const planeSize = 2.46;

    if (this.showMat) {
      // Order 1: Grounded prayer mat & floor props (never culled by depth buffer)
      const matGeo = new THREE.PlaneGeometry(planeSize, planeSize);
      this.matMaterial = new THREE.MeshBasicMaterial({
        transparent: true,
        alphaTest: 0.5,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.matMesh = new THREE.Mesh(matGeo, this.matMaterial);
      this.matMesh.renderOrder = 1;
      this.rootGroup.add(this.matMesh);
    }

    // Order 2: Subtle seat shadow right on the woven rug / sofa cushion underneath crossed knees
    this._createSeatRugShadow();

    if (this.showMat) {
      // Order 3: Warm animated flame glow over the left wooden diya oil lamp
      this._createMatDiyaGlow(planeSize);
    }

    // Order 4 & 5: Subtle chest prana aura & continuous 3D saint mesh (no magnification zoom)
    this._createBreathAura();

    const segs = 32;
    this.saintGeo = new THREE.PlaneGeometry(planeSize, planeSize, segs, segs);
    this.basePositions = new Float32Array(this.saintGeo.attributes.position.array);
    this.saintMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.5,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.saintMesh = new THREE.Mesh(this.saintGeo, this.saintMaterial);
    this.saintMesh.renderOrder = 5;
    this.rootGroup.add(this.saintMesh);

    // Order 6: Nostril prana air streams above saint nostrils
    this._createBreathWisps();
  }

  _createRadialGlowTexture(innerRgba, midRgba, outerRgba) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.45, midRgba);
    grad.addColorStop(1, outerRgba);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createSeatRugShadow() {
    const tex = this._createRadialGlowTexture(
      'rgba(24, 14, 8, 0.44)',
      'rgba(24, 14, 8, 0.2)',
      'rgba(24, 14, 8, 0.0)'
    );
    const geo = new THREE.PlaneGeometry(1.48, 0.3);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.seatShadowMesh = new THREE.Mesh(geo, mat);
    this.seatShadowMesh.position.set(0.01, -0.88, 0);
    this.seatShadowMesh.renderOrder = 2;
    this.rootGroup.add(this.seatShadowMesh);
  }

  _createMatDiyaGlow(planeSize) {
    const flameTex = this._createRadialGlowTexture(
      'rgba(255, 248, 200, 0.62)',
      'rgba(255, 165, 45, 0.3)',
      'rgba(255, 120, 20, 0.0)'
    );
    const geo = new THREE.PlaneGeometry(0.18, 0.22);
    this.flameMat = new THREE.MeshBasicMaterial({
      map: flameTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    this.flameMesh = new THREE.Mesh(geo, this.flameMat);
    this.flameMesh.position.set(-planeSize * 0.358, -planeSize * 0.105, 0);
    this.flameMesh.renderOrder = 3;
    this.rootGroup.add(this.flameMesh);
  }

  _createBreathAura() {
    const auraTex = this._createRadialGlowTexture(
      'rgba(254, 243, 199, 0.24)',
      'rgba(251, 191, 36, 0.09)',
      'rgba(251, 191, 36, 0.0)'
    );
    this.auraMat = new THREE.MeshBasicMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    this.auraMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.72), this.auraMat);
    this.auraMesh.position.set(0, -0.02, 0);
    this.auraMesh.renderOrder = 4;
    this.rootGroup.add(this.auraMesh);
  }

  _createBreathWisps() {
    const wispTex = this._createRadialGlowTexture(
      'rgba(255, 255, 255, 0.56)',
      'rgba(241, 245, 249, 0.2)',
      'rgba(241, 245, 249, 0.0)'
    );
    this.breathWisps = [];
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: wispTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), mat);
      mesh.renderOrder = 6;
      this.rootGroup.add(mesh);
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      this.breathWisps.push({ mesh, mat, side, tier });
    }
  }

  _loadTextures() {
    const loader = new THREE.TextureLoader();
    Object.entries(SAINT_POSE_URLS).forEach(([key, url]) => {
      loader.load(url, (tex) => {
        if (this.disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        this.textures[key] = tex;
        if (key === 'mat' && this.matMaterial) {
          this.matMaterial.map = tex;
          this.matMaterial.needsUpdate = true;
        }
        if (key === this.currentPoseKey && this.saintMaterial) {
          this.saintMaterial.map = tex;
          this.saintMaterial.needsUpdate = true;
        }
      });
    });
  }

  _computeBreathEnvelope(phase) {
    if (phase < 0.44) {
      const u = phase / 0.44;
      return 0.5 - 0.5 * Math.cos(Math.PI * u);
    }
    if (phase < 0.54) {
      return 1.0;
    }
    const u = (phase - 0.54) / 0.46;
    return 0.5 + 0.5 * Math.cos(Math.PI * u);
  }

  _apply3DBreathingRelief(breathDepth, swayAngle) {
    const posAttr = this.saintGeo.attributes.position;
    const arr = posAttr.array;
    const base = this.basePositions;
    const planeSize = 2.46;
    const halfSpan = planeSize * 0.5;

    for (let i = 0; i < posAttr.count; i++) {
      const idx = i * 3;
      const bx = base[idx];
      const by = base[idx + 1];

      const ny = (by + halfSpan) / planeSize; // 0 bottom .. 1 top
      const nx = bx / halfSpan;               // -1 left .. +1 right

      // Keep crossed legs & knees firmly anchored on the woven prayer mat
      const seatAnchor = Math.max(0, Math.min(1, (ny - 0.25) / 0.14));

      // Subtle internal chest/diaphragm breath expansion without inflating overall silhouette size
      const bellyDelta = (ny - 0.39) / 0.12;
      const bellyBell = Math.exp(-bellyDelta * bellyDelta) * Math.exp(-(nx * nx) * 7.5);

      const chestDelta = (ny - 0.51) / 0.12;
      const chestBell = Math.exp(-chestDelta * chestDelta) * Math.exp(-(nx * nx) * 6.5);

      const shoulderEnvelope =
        ny < 0.26
          ? 0
          : ny < 0.63
            ? Math.sin(((ny - 0.26) / 0.37) * (Math.PI * 0.5))
            : Math.max(0.45, 1.0 - (ny - 0.63) * 1.15);

      const liftY = shoulderEnvelope * breathDepth * 0.032;
      const ribExpandX = bx * (bellyBell * 0.018 + chestBell * 0.026) * breathDepth;

      const headWeight = Math.max(0, Math.min(1, (ny - 0.64) / 0.2));
      const headShiftX = headWeight * swayAngle * 0.014;

      const staticReliefZ = Math.max(0, 1 - nx * nx * 2.0) * 0.06 * seatAnchor;
      const breathForwardZ = (bellyBell * 0.09 + chestBell * 0.13) * breathDepth;

      arr[idx] = bx + ribExpandX + headShiftX;
      arr[idx + 1] = by + liftY;
      arr[idx + 2] = staticReliefZ + breathForwardZ;
    }

    posAttr.needsUpdate = true;
  }

  updateAndRender({ dt = 0.016, isSpeaking = false, reducedMotion = false } = {}) {
    if (this.disposed) return this.renderer.domElement;

    const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);
    if (!reducedMotion) {
      this.clockTime += clampedDt;
    }

    const cyclePhase = (this.clockTime % this.breathCycleSeconds) / this.breathCycleSeconds;
    const breathDepth = reducedMotion ? 0 : this._computeBreathEnvelope(cyclePhase);
    const isInhaling = cyclePhase < 0.44;
    const isHolding = cyclePhase >= 0.44 && cyclePhase < 0.54;
    const isExhaling = cyclePhase >= 0.54;

    // Continuous smooth breathing on saint_exhale (no size-jump swap); swap frames only for closed-eye speech
    let nextPose = 'exhale';
    if (isSpeaking && !reducedMotion) {
      this.speakTimer += clampedDt;
      if (this.speakTimer >= 0.135) {
        this.speakTimer = 0;
        this.speakIndex = (this.speakIndex + 1) % SPEAK_SEQUENCE.length;
      }
      nextPose = SPEAK_SEQUENCE[this.speakIndex];
    } else {
      this.speakTimer = 0;
      this.speakIndex = 0;
    }

    if (nextPose !== this.currentPoseKey) {
      this.currentPoseKey = nextPose;
      const tex = this.textures[nextPose];
      if (tex && this.saintMaterial.map !== tex) {
        this.saintMaterial.map = tex;
        this.saintMaterial.needsUpdate = true;
      }
    } else if (!this.saintMaterial.map && this.textures.exhale) {
      this.saintMaterial.map = this.textures.exhale;
      this.saintMaterial.needsUpdate = true;
    }

    const swayAngle = reducedMotion
      ? 0
      : Math.sin(this.clockTime * (isSpeaking ? 2.5 : 0.95)) * (isSpeaking ? 0.45 : 0.14);

    this._apply3DBreathingRelief(breathDepth, swayAngle);

    this.saintMesh.rotation.y = reducedMotion
      ? 0
      : Math.sin(this.clockTime * 0.7) * 0.025 + (isSpeaking ? Math.sin(this.clockTime * 3.1) * 0.02 : 0);
    this.saintMesh.rotation.x = reducedMotion
      ? 0
      : breathDepth * -0.018 + (isSpeaking ? Math.sin(this.clockTime * 4.2) * 0.01 : 0);

    if (this.flameMesh && this.flameMat) {
      const flicker = reducedMotion
        ? 1
        : 0.88 + Math.sin(this.clockTime * 11.3) * 0.1 + Math.cos(this.clockTime * 17.7) * 0.06;
      this.flameMesh.scale.set(0.95 * flicker, 1.06 * flicker, 1);
      this.flameMat.opacity = 0.52 * Math.min(1.15, flicker);
    }

    if (this.auraMat && this.auraMesh) {
      this.auraMat.opacity = reducedMotion || isSpeaking ? 0 : breathDepth * 0.2;
      const auraScale = 0.9 + breathDepth * 0.18;
      this.auraMesh.scale.set(auraScale, auraScale, 1);
      this.auraMesh.position.y = -0.02 + breathDepth * 0.035;
    }

    this.breathWisps.forEach((w) => {
      if (reducedMotion || isSpeaking || isHolding) {
        w.mat.opacity = 0;
        return;
      }
      if (isInhaling) {
        const p = (cyclePhase / 0.44 + w.tier * 0.22) % 1;
        const spread = 0.15 * (1 - p) + 0.02;
        w.mesh.position.set(w.side * spread, 0.50 + (1 - p) * 0.1, 0);
        const s = 0.65 - p * 0.32;
        w.mesh.scale.set(s, s, 1);
        w.mat.opacity = Math.sin(Math.PI * p) * 0.15;
      } else if (isExhaling) {
        const exhaleU = (cyclePhase - 0.54) / 0.46;
        const p = (exhaleU + w.tier * 0.18) % 1;
        w.mesh.position.set(w.side * (0.02 + p * 0.14), 0.52 - p * 0.16, 0);
        const s = 0.4 + p * 0.68;
        w.mesh.scale.set(s, s, 1);
        w.mat.opacity = Math.sin(Math.PI * p) * 0.24;
      }
    });

    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement;
  }

  dispose() {
    this.disposed = true;
    Object.values(this.textures).forEach((tex) => tex?.dispose());
    this.textures = {};
    this.matMesh?.geometry?.dispose();
    this.matMaterial?.dispose();
    this.saintGeo?.dispose();
    this.saintMaterial?.dispose();
    this.seatShadowMesh?.geometry?.dispose();
    this.seatShadowMesh?.material?.map?.dispose();
    this.seatShadowMesh?.material?.dispose();
    this.flameMesh?.geometry?.dispose();
    this.flameMat?.map?.dispose();
    this.flameMat?.dispose();
    this.auraMesh?.geometry?.dispose();
    this.auraMat?.map?.dispose();
    this.auraMat?.dispose();
    this.breathWisps?.forEach((w) => {
      w.mesh.geometry.dispose();
      w.mat.map?.dispose();
      w.mat.dispose();
    });
    this.renderer.dispose();
  }
}
