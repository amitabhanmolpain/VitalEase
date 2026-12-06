import * as THREE from 'three';

const GUARD_IMAGE_URLS = {
  front: '/models/bw_room/guard_front.png?v=1',
  back: '/models/bw_room/guard_back.png?v=1',
  right_1: '/models/bw_room/guard_right_1.png?v=1',
  right_2: '/models/bw_room/guard_right_2.png?v=1',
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
 * - Standing & corner-to-corner patrolling 3D Royal Palace Guards
 * - Standing 3D Royal Courtiers (Nano Banana pixel art with 3D volumetric breathing & nods)
 * - Seated 3D Royal Couples conversing comfortably on the left obsidian & right marble sofas
 *
 * Uses 1 shared WebGL context (preventing StrictMode WebGL exhaustion) with a seamless 2D Canvas fallback.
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
        antialias: false,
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
    // 1. Shared single-character 3D Scene (reused for guards and standing courtiers)
    const halfChar = 1.02;
    this.charCamera = new THREE.OrthographicCamera(-halfChar, halfChar, halfChar, -halfChar, 0.1, 20);
    this.charCamera.position.set(0, 0.1, 4.5);
    this.charCamera.lookAt(0, 0, 0);

    this.charScene = new THREE.Scene();
    this.charRoot = new THREE.Group();
    this.charScene.add(this.charRoot);

    const shadowGeo = new THREE.CircleGeometry(0.38, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    this.charShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050812,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.charShadow = new THREE.Mesh(shadowGeo, this.charShadowMat);
    this.charShadow.position.set(0, -0.82, -0.05);
    this.charShadow.scale.set(1.0, 1.0, 0.45);
    this.charScene.add(this.charShadow);

    this.charGeo = new THREE.PlaneGeometry(1.74, 1.74, 18, 22);
    this.charBasePos = new Float32Array(this.charGeo.attributes.position.array);
    this.charMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.18,
      side: THREE.DoubleSide,
    });
    this.charMesh = new THREE.Mesh(this.charGeo, this.charMat);
    this.charMesh.position.set(0, 0.04, 0);
    this.charRoot.add(this.charMesh);

    // 2. Seated 3D Sofa Sitters Scene (larger closeup camera so seated guests match adult player scale)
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

  _deformCharacter3D({ walkTime, idleTime, isMoving, facingHorizontal, isCourtier = false }) {
    const pos = this.charGeo.attributes.position;
    const base = this.charBasePos;
    for (let i = 0; i < pos.count; i++) {
      const i3 = i * 3;
      const bx = base[i3];
      const by = base[i3 + 1];
      const nx = bx / 0.87;
      const ny = by / 0.87;

      let z = Math.cos(Math.min(1.35, Math.abs(nx)) * 1.1) * 0.14;
      let x = bx;
      let y = by;

      // Natural chest breathing expansion
      if (ny > -0.22 && ny < 0.35 && Math.abs(nx) < 0.6) {
        const breath = Math.sin(idleTime * 2.1) * 0.022;
        z += breath;
        x *= 1 + breath * 0.4;
      }

      // Subtle courtier head nod / poised sway
      if (isCourtier && ny > 0.38) {
        const nod = Math.sin(idleTime * 2.6) * 0.018;
        y += nod;
        z += Math.abs(nod) * 0.6;
      }

      // 3D articulated leg swing while marching
      if (isMoving && ny < -0.45) {
        const legWeight = Math.min(1, (-0.45 - ny) / 0.45);
        const sideSign = bx >= 0 ? 1 : -1;
        const swing = Math.sin(walkTime) * sideSign * legWeight;
        if (facingHorizontal) {
          x += swing * 0.055;
          y += Math.max(0, swing) * 0.035;
          z += swing * 0.08;
        } else {
          y += Math.max(0, swing) * 0.055;
          z += swing * 0.14;
        }
      }

      pos.array[i3] = x;
      pos.array[i3 + 1] = y;
      pos.array[i3 + 2] = z;
    }
    pos.needsUpdate = true;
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
      if (isMoving) st.walkTime += clampedDt * 8.2;
    }

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const facingHorizontal = isMoving && absX >= absY * 0.55;
    let spriteKey = 'front';
    let flipX = facing >= 0 ? 1 : -1;
    let targetYaw = 0;

    if (!isMoving) {
      spriteKey = 'front';
      // Alert corner-guard patrol glance & poised spear grip
      targetYaw = reducedMotion ? 0 : Math.sin(st.idleTime * 1.15) * 0.20;
    } else if (facingHorizontal) {
      flipX = dx >= 0 ? 1 : -1;
      const stepPhase = Math.floor((st.walkTime / Math.PI) * 2) % 2;
      spriteKey = stepPhase === 0 ? 'right_1' : 'right_2';
      targetYaw = dx >= 0 ? 0.16 : -0.16;
    } else if (dy < 0) {
      spriteKey = 'back';
      flipX = 1;
      targetYaw = reducedMotion ? 0 : Math.sin(st.walkTime) * 0.06;
    } else {
      spriteKey = 'front';
      flipX = 1;
      targetYaw = reducedMotion ? 0 : Math.sin(st.walkTime) * 0.06;
    }

    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.charSize, this.charSize);

    if (this._isWebGLUsable() && (this.textures[spriteKey] || this.textures.front)) {
      const tex = this.textures[spriteKey] || this.textures.front;
      if (this.charMat.map !== tex) {
        this.charMat.map = tex;
        this.charMat.needsUpdate = true;
      }

      st.yaw += (targetYaw - st.yaw) * Math.min(1, clampedDt * 10);
      this.charRoot.rotation.y = st.yaw;
      this.charRoot.scale.x = flipX;

      const stepLift = isMoving && !reducedMotion ? Math.abs(Math.sin(st.walkTime)) * 0.055 : 0;
      const breathBob = !isMoving && !reducedMotion ? Math.sin(st.idleTime * 2.1) * 0.012 : 0;
      const stepTilt = isMoving && !reducedMotion ? Math.sin(st.walkTime) * 0.045 : 0;
      this.charMesh.position.y = 0.04 + stepLift + breathBob;
      this.charMesh.rotation.z = stepTilt;
      this.charShadow.scale.set(1 - stepLift * 1.2, 1, (1 - stepLift * 1.2) * 0.45);
      this.charShadowMat.opacity = 0.36 - stepLift * 1.0;

      this._deformCharacter3D({
        walkTime: st.walkTime,
        idleTime: st.idleTime,
        isMoving: isMoving && !reducedMotion,
        facingHorizontal,
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.charScene, this.charCamera);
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

  renderCourtier(index, { key = 'courtier_man', flipX = 1, dt = 0.016, reducedMotion = false }) {
    const st = this._getCourtierTarget(index);
    if (this.disposed || !this.images[key]) return null;

    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.idleTime += clampedDt;
    }

    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.charSize, this.charSize);

    if (this._isWebGLUsable() && this.textures[key]) {
      const tex = this.textures[key];
      if (this.charMat.map !== tex) {
        this.charMat.map = tex;
        this.charMat.needsUpdate = true;
      }

      this.charRoot.rotation.y = reducedMotion ? 0 : Math.sin(st.idleTime * 0.95) * 0.22;
      this.charRoot.scale.x = flipX;
      this.charMesh.position.y = 0.04 + (reducedMotion ? 0 : Math.sin(st.idleTime * 2.1) * 0.014);
      this.charMesh.rotation.z = reducedMotion ? 0 : Math.sin(st.idleTime * 1.1) * 0.018;
      this.charShadow.scale.set(0.95, 1, 0.44);
      this.charShadowMat.opacity = 0.34;

      this._deformCharacter3D({
        walkTime: 0,
        idleTime: st.idleTime,
        isMoving: false,
        facingHorizontal: false,
        isCourtier: true,
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.charScene, this.charCamera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.charSize, this.charSize);
      return st.canvas;
    }

    const img = this.images[key];
    outCtx.save();
    outCtx.translate(this.charSize / 2, this.charSize * 0.88);
    outCtx.fillStyle = 'rgba(5, 8, 18, 0.32)';
    outCtx.beginPath();
    outCtx.ellipse(0, 0, this.charSize * 0.16, this.charSize * 0.05, 0, 0, Math.PI * 2);
    outCtx.fill();
    outCtx.scale(flipX, 1);
    outCtx.drawImage(img, -this.charSize * 0.43, -this.charSize * 0.82, this.charSize * 0.86, this.charSize * 0.86);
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

    // Seat sitters neatly along the cushion diagonal with natural adult scale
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
    this.charGeo?.dispose();
    this.charMat?.dispose();
    this.charShadow?.geometry?.dispose();
    this.charShadowMat?.dispose();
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
