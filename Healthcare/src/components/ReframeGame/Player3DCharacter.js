import * as THREE from 'three';

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

const SPRITE_KEYS = [
  'front_idle',
  'front_walk1',
  'front_walk2',
  'front_right_idle',
  'front_right_walk1',
  'right_idle',
  'right_walk1',
  'back_right_idle',
  'back_right_walk1',
  'back_idle',
  'back_walk1',
  'back_walk2',
  'back_left_idle',
  'back_left_walk1',
  'left_idle',
  'left_walk1',
  'front_left_idle',
  'front_left_walk1',
  'stairs_back_left_1',
  'stairs_back_left_2',
  'stairs_back_right_1',
  'stairs_back_right_2',
  'stairs_front_right_1',
  'stairs_front_right_2',
  'stairs_front_left_1',
  'stairs_front_left_2',
];

const SECTORS = [
  { angle: 0, walk: ['front_walk1', 'front_idle', 'front_walk2', 'front_idle'], stairsWalk: ['front_walk1', 'front_idle', 'front_walk2', 'front_idle'], idle: 'front_idle' },
  { angle: Math.PI / 4, walk: ['stairs_front_right_2', 'front_right_idle', 'front_right_walk1', 'front_right_idle'], stairsWalk: ['stairs_front_right_1', 'front_right_idle', 'stairs_front_right_2', 'front_right_idle'], idle: 'front_right_idle' },
  { angle: Math.PI / 2, walk: ['right_walk1', 'right_idle', 'right_walk1', 'right_idle'], stairsWalk: ['stairs_back_right_1', 'stairs_back_right_2', 'right_idle'], idle: 'right_idle' },
  { angle: (3 * Math.PI) / 4, walk: ['stairs_back_right_2', 'back_right_idle', 'back_right_walk1', 'back_right_idle'], stairsWalk: ['stairs_back_right_1', 'back_right_idle', 'stairs_back_right_2', 'back_right_idle'], idle: 'back_right_idle' },
  { angle: Math.PI, walk: ['back_walk1', 'back_idle', 'back_walk2', 'back_idle'], stairsWalk: ['back_walk1', 'back_idle', 'back_walk2', 'back_idle'], idle: 'back_idle' },
  { angle: (-3 * Math.PI) / 4, walk: ['stairs_back_left_2', 'back_left_idle', 'back_left_walk1', 'back_left_idle'], stairsWalk: ['stairs_back_left_1', 'back_left_idle', 'stairs_back_left_2', 'back_left_idle'], idle: 'back_left_idle' },
  { angle: -Math.PI / 2, walk: ['left_walk1', 'left_idle', 'left_walk1', 'left_idle'], stairsWalk: ['stairs_back_left_1', 'stairs_back_left_2', 'left_idle'], idle: 'left_idle' },
  { angle: -Math.PI / 4, walk: ['stairs_front_left_2', 'front_left_idle', 'front_left_walk1', 'front_left_idle'], stairsWalk: ['stairs_front_left_1', 'front_left_idle', 'stairs_front_left_2', 'front_left_idle'], idle: 'front_left_idle' },
];

/**
 * Renders the 8-direction + walk animated Nano Banana pixel-art character
 * inside a crisp Three.js 2.5D rig (grounded 3D floor shadow, subtle 3D turn tilt,
 * step bounce, and idle/speaking animation) matched directly to the original character.
 */
export class Player3DCharacter {
  constructor(_modelUrl, size = 512) {
    void _modelUrl;
    this.size = size;
    this.ready = false;
    this.disposed = false;

    this.yaw = 0;
    this.targetYaw = 0;
    this.walkTime = 0;
    this.idleTime = 0;
    this.speakTime = 0;
    this.textures = {};
    this.barefootTextures = {};
    this.currentKey = 'front_idle';
    this.currentBarefoot = false;

    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      this.renderer.setSize(size, size, false);
      this.renderer.setPixelRatio(1);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setClearColor(0x000000, 0);
    } catch (err) {
      console.warn('WebGL unavailable for character renderer, using 2D sprite fallback:', err);
      this.renderer = null;
      return;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
    this.camera.position.set(0, 0.25, 4.45);
    this.camera.lookAt(0, 0.0, 0);

    // Grounded 3D floor shadow ellipse beneath boots
    const shadowGeo = new THREE.CircleGeometry(0.42, 28);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050814,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.set(0, -0.82, -0.02);
    this.scene.add(this.shadowMesh);

    // Crisp unlit sprite plane preserving exact 16-bit Stardew Valley pixel colors
    const planeGeo = new THREE.PlaneGeometry(1.92, 1.92);
    this.spriteMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
    });
    this.spriteMesh = new THREE.Mesh(planeGeo, this.spriteMat);
    this.spriteMesh.position.set(0, 0.04, 0);
    this.scene.add(this.spriteMesh);

    const loader = new THREE.TextureLoader();
    let loadedCount = 0;

    SPRITE_KEYS.forEach((key) => {
      loader.load(
        `/models/seeker_sprites/${key}.png`,
        (tex) => {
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
          loadedCount += 1;

          if (key === 'front_idle' && !this.spriteMat.map) {
            this.spriteMat.map = tex;
            this.spriteMat.needsUpdate = true;
            this.ready = true;
          }
          if (loadedCount === SPRITE_KEYS.length) {
            this.ready = true;
          }
        },
        undefined,
        (err) => {
          console.warn(`Failed to load seeker sprite ${key}:`, err);
        }
      );

      // Preload barefoot sprite variants for sacred temple interiors
      loader.load(
        `/models/seeker_sprites_barefoot/${key}.png`,
        (tex) => {
          if (this.disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.magFilter = THREE.NearestFilter;
          tex.minFilter = THREE.NearestFilter;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
          this.barefootTextures[key] = tex;
        },
        undefined,
        () => {
          // Falls back silently to default sprite if barefoot texture unavailable
        }
      );
    });
  }

  _pickSector(yaw) {
    let best = SECTORS[0];
    let bestDiff = Infinity;
    for (const s of SECTORS) {
      let d = ((yaw - s.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) < bestDiff) {
        bestDiff = Math.abs(d);
        best = s;
      }
    }
    let residual = ((yaw - best.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (residual < -Math.PI) residual += Math.PI * 2;
    return { sector: best, residual };
  }

  updateAndRender({
    dx = 0,
    dy = 0,
    dt = 0.016,
    stepDistance = 0,
    isMoving = false,
    isSpeaking = false,
    barefoot = false,
    onStairs = false,
    reducedMotion = false,
  }) {
    if (!this.ready || !this.renderer || this.disposed) return null;

    const clampedDt = Math.min(dt, 0.05);

    if (dx !== 0 || dy !== 0) {
      this.targetYaw = Math.atan2(dx, dy);
    }

    this.yaw = lerpAngle(this.yaw, this.targetYaw, Math.min(1, clampedDt * 18));
    const { sector, residual } = this._pickSector(this.yaw);

    let frameKey = sector.idle;
    let bounceY = 0;
    let scaleYMod = 1.0;
    let scaleXMod = 1.0;
    let strideTiltZ = 0;
    let leanX = 0;

    if (!reducedMotion) {
      if (isMoving) {
        // Distance-synchronized stride so boots plant cleanly without sliding
        const distAdvance = stepDistance > 0 ? stepDistance / 18.5 : clampedDt * (onStairs ? 6.8 : 8.2);
        this.walkTime += Math.max(clampedDt * 5.2, distAdvance);
        const cycle = onStairs && sector.stairsWalk ? sector.stairsWalk : sector.walk;
        const idx = Math.floor(this.walkTime) % cycle.length;
        frameKey = cycle[idx];

        // Crisp double-peaked footstep bob + volume-preserving heel-strike squash & stretch
        const stepSin = Math.abs(Math.sin(this.walkTime * Math.PI));
        const strikeCompression = Math.pow(1 - stepSin, 2.2);
        bounceY = stepSin * (onStairs ? 0.075 : 0.062);
        scaleYMod = 1.0 + stepSin * 0.028 - strikeCompression * 0.042;
        scaleXMod = 1.0 - stepSin * 0.016 + strikeCompression * 0.032;

        // Visible alternating weight transfer sway & forward walking lean
        strideTiltZ = Math.sin(this.walkTime * (Math.PI / 2)) * (onStairs ? 0.062 : 0.052);
        leanX = onStairs ? (dy <= 0 ? -0.075 : 0.065) : (dy < 0 ? -0.04 : dy > 0 ? 0.04 : 0.02);
      } else {
        // Smoothly settle back to neutral stance
        this.walkTime = 0;
        this.idleTime += clampedDt * 2.4;
        scaleYMod = 1.0 + Math.sin(this.idleTime) * 0.01;
        if (isSpeaking) {
          this.speakTime += clampedDt * 8.0;
          bounceY = Math.abs(Math.sin(this.speakTime)) * 0.022;
        }
      }
    }

    const pool = barefoot ? this.barefootTextures : this.textures;
    const chosenTex =
      pool[frameKey] ||
      pool[sector.idle] ||
      this.textures[frameKey] ||
      this.textures[sector.idle] ||
      this.textures.front_idle;
    if (chosenTex && (this.spriteMat.map !== chosenTex || this.currentBarefoot !== barefoot)) {
      this.spriteMat.map = chosenTex;
      this.spriteMat.needsUpdate = true;
      this.currentKey = frameKey;
      this.currentBarefoot = barefoot;
    }

    // Grounded 3D stride tilt, forward lean, vertical lift & heel-strike squash
    this.spriteMesh.rotation.y = THREE.MathUtils.clamp(residual * 0.45, -0.22, 0.22);
    this.spriteMesh.rotation.x = leanX;
    this.spriteMesh.rotation.z = strideTiltZ;
    this.spriteMesh.position.y = 0.04 + bounceY;
    this.spriteMesh.scale.set(scaleXMod, scaleYMod, 1.0);

    if (this.shadowMesh) {
      const shadowScale = 1.04 - bounceY * 2.4;
      this.shadowMesh.scale.set(shadowScale, 1, shadowScale);
      this.shadowMesh.material.opacity = isMoving ? 0.42 - bounceY * 1.9 : 0.36;
    }

    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement;
  }

  dispose() {
    this.disposed = true;
    this.ready = false;
    Object.values(this.textures).forEach((tex) => tex.dispose());
    this.textures = {};
    Object.values(this.barefootTextures).forEach((tex) => tex.dispose());
    this.barefootTextures = {};
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }
}
