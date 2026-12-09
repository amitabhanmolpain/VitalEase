import * as THREE from 'three';

const GUARD_IMAGE_URLS = {
  front: '/models/bw_room/guard_front.png?v=2',
  front_blink: '/models/bw_room/guard_front_blink.png?v=1',
  front_w2: '/models/bw_room/guard_front_w2.png?v=2',
  back: '/models/bw_room/guard_back.png?v=2',
  back_w2: '/models/bw_room/guard_back_w2.png?v=2',
  right_1: '/models/bw_room/guard_right_1.png?v=2',
  right_2: '/models/bw_room/guard_right_2.png?v=2',
};

const GUEST_IMAGE_URLS = {
  citizen_1_t1: '/models/bw_room/citizen_1_t1.png?v=2',
  citizen_1_t2: '/models/bw_room/citizen_1_t2.png?v=2',
  citizen_1_blink: '/models/bw_room/citizen_1_blink.png?v=2',
  citizen_2_t1: '/models/bw_room/citizen_2_t1.png?v=2',
  citizen_2_t2: '/models/bw_room/citizen_2_t2.png?v=2',
  citizen_2_blink: '/models/bw_room/citizen_2_blink.png?v=2',
  citizen_3_t1: '/models/bw_room/citizen_3_t1.png?v=2',
  citizen_3_t2: '/models/bw_room/citizen_3_t2.png?v=2',
  citizen_3_blink: '/models/bw_room/citizen_3_blink.png?v=2',
  citizen_4_t1: '/models/bw_room/citizen_4_t1.png?v=2',
  citizen_4_t2: '/models/bw_room/citizen_4_t2.png?v=2',
  citizen_4_blink: '/models/bw_room/citizen_4_blink.png?v=2',
};

const KING_IMAGE_URLS = {
  king_throne: '/models/bw_room/king_throne.png?v=1',
  king_throne_blink: '/models/bw_room/king_throne_blink.png?v=1',
};

function createOffscreenCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

/**
 * Shared single-WebGLRenderer Three.js controller for the Black Obsidian Throne Hall:
 * - True 3D articulated Royal Palace Guard models (front/back/sideways walk cycles,
 *   3D volumetric shading & cylindrical depth, 3D leg swing, spear accent, grounded shadows)
 * - 4 Standing 3D Talking Palace Guests matching exact guard size & chunky RPG style,
 *   actively conversing in pairs with 3D turn angles, syllable lip/gesture animation & nods
 *
 * Uses 1 shared WebGL context with a seamless 2D Canvas fallback.
 */
export class BWPalace3DManager {
  constructor(charSize = 224) {
    this.charSize = charSize;
    this.disposed = false;
    this.textures = {};
    this.images = {};
    this.guardTargets = {};
    this.guestTargets = {};
    this.kingTarget = null;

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

    this._initScene();
    this._preloadAssets();
  }

  _initScene() {
    this.camera = new THREE.PerspectiveCamera(25, 1, 0.1, 20);
    this.camera.position.set(0, 0.18, 4.4);
    this.camera.lookAt(0, 0.0, 0);

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.85));
    const keyLight = new THREE.DirectionalLight(0xffe7b3, 0.58);
    keyLight.position.set(1.5, 2.5, 3.0);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x94a3b8, 0.25);
    rimLight.position.set(-1.8, 1.0, 1.8);
    this.scene.add(rimLight);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    const shadowGeo = new THREE.CircleGeometry(0.4, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050812,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.shadowMesh.position.set(0, -0.82, -0.04);
    this.shadowMesh.scale.set(1.0, 1.0, 0.45);
    this.scene.add(this.shadowMesh);

    this.charGeo = new THREE.PlaneGeometry(1.78, 1.78, 20, 24);
    this.basePositions = new Float32Array(this.charGeo.attributes.position.array);
    this.charMat = new THREE.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.85,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    this.charMesh = new THREE.Mesh(this.charGeo, this.charMat);
    this.charMesh.position.set(0, 0.03, 0);
    this.rootGroup.add(this.charMesh);

    // Subtle 3D metallic spear tip glint (enabled strictly on guards)
    const spearTipGeo = new THREE.ConeGeometry(0.045, 0.16, 4);
    const spearTipMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0x334155,
      metalness: 0.75,
      roughness: 0.2,
      transparent: true,
      opacity: 0.35,
    });
    this.spearGlintMesh = new THREE.Mesh(spearTipGeo, spearTipMat);
    this.spearGlintMesh.position.set(0.32, 0.72, 0.14);
    this.rootGroup.add(this.spearGlintMesh);
  }

  _preloadAssets() {
    const allEntries = { ...GUARD_IMAGE_URLS, ...GUEST_IMAGE_URLS, ...KING_IMAGE_URLS };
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

  _deformMesh({
    walkTime = 0,
    idleTime = 0,
    isMoving = false,
    facingHorizontal = false,
    speakAmt = 0,
    isGuard = false,
    spearLift = 0,
    sentryNod = 0,
    sentryArmShift = 0,
    isKing = false,
    kingNod = 0,
    kingArmWork = 0,
  }) {
    const pos = this.charGeo.attributes.position;
    const base = this.basePositions;
    const marchSin = Math.sin(walkTime);
    const spearBob = isMoving
      ? Math.abs(marchSin) * 0.022
      : Math.sin(idleTime * 2.0) * 0.006 + spearLift;

    for (let i = 0; i < pos.count; i++) {
      const i3 = i * 3;
      const bx = base[i3];
      const by = base[i3 + 1];
      const nx = bx / 0.89;
      const ny = by / 0.89;

      // Keep the vertical spear shaft column strictly rigid on guards so it never bends like rubber
      // (both while marching sideways and when performing standing sentry spear salutes)
      if (isGuard && ((facingHorizontal && nx > 0.28) || (!isMoving && nx > 0.26))) {
        pos.array[i3] = bx;
        pos.array[i3 + 1] = by + spearBob;
        pos.array[i3 + 2] = 0.08 + spearLift * 0.35;
        continue;
      }

      // Smooth cylindrical 3D depth across torso, shoulders & turban
      let z = Math.cos(Math.min(1.35, Math.abs(nx)) * 1.1) * 0.16;
      let x = bx;
      let y = by;

      // Chest breathing expansion
      if (ny > -0.22 && ny < 0.35 && Math.abs(nx) < 0.6) {
        const breath = Math.sin(idleTime * 2.2) * 0.022;
        z += breath;
        x *= 1 + breath * 0.4;
      }

      // Guard free-arm counter-phase marching swing (back/trailing clenched fist)
      if (isGuard && isMoving && facingHorizontal && nx < -0.14 && ny > -0.34 && ny < 0.22) {
        const armWeight = Math.min(1, (-0.14 - nx) / 0.32);
        const armSwing = -marchSin * armWeight;
        x += armSwing * 0.068;
        y += Math.abs(armSwing) * 0.026;
        z += armSwing * 0.05;
      }

      // Standing guard sentry duties: respectful head nod & free-hand gauntlet/belt adjustment
      if (isGuard && !isMoving) {
        if (sentryNod !== 0 && ny > 0.34 && nx <= 0.26) {
          const headWeight = Math.min(1, (ny - 0.34) / 0.45);
          y += sentryNod * headWeight;
          z += Math.abs(sentryNod) * 0.7 * headWeight;
        }
        if (sentryArmShift !== 0 && nx < -0.16 && ny > -0.32 && ny < 0.22) {
          const armWeight = Math.min(1, (-0.16 - nx) / 0.3);
          y += sentryArmShift * armWeight;
          z += Math.max(0, sentryArmShift) * 0.85 * armWeight;
        }
      }

      // Seated King royal animations: regal head nods, clean golden scepter lift/tap & left armrest gesture
      if (isKing) {
        if (kingNod !== 0 && ny > 0.30 && Math.abs(nx) < 0.36) {
          const headWeight = Math.min(1, (ny - 0.30) / 0.45);
          y += kingNod * headWeight;
          z += Math.max(0, -kingNod) * 0.95 * headWeight;
        }
        // Right side holds golden scepter: lift cleanly as a rigid unit so the scepter never bends
        if (kingArmWork !== 0 && nx > 0.24 && ny > -0.45 && ny < 0.55) {
          const scepterWeight = Math.min(1, (nx - 0.24) / 0.16);
          y += kingArmWork * scepterWeight;
          z += Math.max(0, kingArmWork) * 0.65 * scepterWeight;
        } else if (kingArmWork !== 0 && nx < -0.18 && ny > -0.28 && ny <= 0.22) {
          // Subtle left-hand royal gesture on armrest
          const armWeight = Math.min(1, (-0.18 - nx) / 0.28);
          y += Math.sin(idleTime * 2.6) * 0.024 * armWeight;
          z += 0.02 * armWeight;
        }
      }

      // Expressive conversational head nod & raised gesturing hand/arm motion (for talking courtiers)
      if (speakAmt > 0 && ny > 0.34) {
        const nod = Math.sin(idleTime * 5.8) * 0.032 * speakAmt;
        y += nod;
        z += Math.abs(nod) * 0.9;
      } else if (speakAmt > 0 && nx > 0.16 && ny > -0.34 && ny <= 0.24) {
        const armWeight = Math.min(1, (nx - 0.16) / 0.28);
        const gestureY = Math.sin(idleTime * 6.8) * 0.058 * speakAmt * armWeight;
        const gestureX = Math.cos(idleTime * 4.4) * 0.028 * speakAmt * armWeight;
        x += gestureX;
        y += gestureY;
        z += Math.max(0, gestureY) * 1.4;
      } else if (speakAmt > 0 && nx < -0.18 && ny > -0.34 && ny <= 0.22) {
        // Subtle secondary off-hand emphasis while speaking
        const offWeight = Math.min(1, (-0.18 - nx) / 0.28);
        const offGesture = Math.sin(idleTime * 5.2 + 1.2) * 0.026 * speakAmt * offWeight;
        y += offGesture;
        z += Math.max(0, offGesture) * 0.8;
      }

      // 3D articulated leg swing while marching (strictly isolated to legs, away from spear)
      if (isMoving && ny < -0.44 && (!facingHorizontal || nx < 0.24)) {
        const legWeight = Math.min(1, (-0.44 - ny) / 0.46);
        const sideSign = facingHorizontal ? (nx >= -0.05 ? 1 : -1) : (bx >= 0 ? 1 : -1);
        const swing = marchSin * sideSign * legWeight;
        if (facingHorizontal) {
          x += swing * 0.085;
          y += Math.max(0, swing) * 0.055;
          z += swing * 0.09;
        } else {
          y += Math.max(0, swing) * 0.072;
          z += swing * 0.16;
        }
      }

      pos.array[i3] = x;
      pos.array[i3 + 1] = y;
      pos.array[i3 + 2] = z;
    }
    pos.needsUpdate = true;
    this.charGeo.computeVertexNormals();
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

  _getGuestTarget(index, phase = 0) {
    if (!this.guestTargets[index]) {
      this.guestTargets[index] = {
        idleTime: phase,
        canvas: createOffscreenCanvas(this.charSize),
      };
    }
    return this.guestTargets[index];
  }

  renderGuard(index, { dx = 0, dy = 0, dt = 0.016, isMoving = false, facing = 1, reducedMotion = false, besideKing = false }) {
    const st = this._getGuardTarget(index);
    if (this.disposed || (!this.images.front && !this.images.right_1)) return null;

    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.idleTime += clampedDt;
      // Disciplined military march cadence (~1.85 strides/sec instead of jittery buzzing)
      if (isMoving) st.walkTime += clampedDt * 5.8;
    }

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const facingHorizontal = isMoving && absX >= absY * 0.55;
    const stepIdx = Math.floor(st.walkTime / Math.PI) % 2;

    // Periodic natural eye blinking for standing / front-facing guards (0.19s every ~3.1-4.1s, staggered)
    const blinkPeriod = 3.05 + (index % 4) * 0.36;
    const blinkPhase = (st.idleTime + index * 1.17) % blinkPeriod;
    const isBlinking = !reducedMotion && !isMoving && blinkPhase < 0.19;

    // Active royal sentry duty cycle for standing guards (staggered so left & right throne guards alternate work)
    let spearLift = 0;
    let sentryNod = 0;
    let sentryArmShift = 0;
    let spearTapFlash = 0;
    let sentryBrace = 0;

    let spriteKey = 'front';
    let flipX = facing >= 0 ? 1 : -1;
    let targetYaw = 0;

    if (!isMoving) {
      spriteKey = isBlinking && this.images.front_blink ? 'front_blink' : 'front';
      if (!reducedMotion) {
        const cycleDur = besideKing ? 6.2 : 7.4;
        const cyclePhase = (st.idleTime + index * 2.95) % cycleDur;

        if (cyclePhase < 1.55) {
          // Phase 1: Ceremonial spear lift, hold at attention & firm marble floor-tap salute
          if (cyclePhase < 0.45) {
            const p = cyclePhase / 0.45;
            spearLift = Math.sin(p * Math.PI * 0.5) * (besideKing ? 0.125 : 0.085);
            sentryArmShift = Math.sin(p * Math.PI * 0.5) * 0.025;
          } else if (cyclePhase < 0.9) {
            spearLift = besideKing ? 0.125 : 0.085;
            sentryArmShift = 0.025;
            sentryNod = -0.014;
          } else if (cyclePhase < 1.18) {
            const p = (cyclePhase - 0.9) / 0.28;
            spearLift = (1 - p * p) * (besideKing ? 0.125 : 0.085);
          } else {
            // Crisp impact settle on marble floor
            const p = (cyclePhase - 1.18) / 0.37;
            spearTapFlash = Math.max(0, 1 - p * 2.2);
            sentryBrace = Math.sin(p * Math.PI) * 0.028;
          }
          // Face forward at crisp attention during salute
          targetYaw = 0;
        } else if (cyclePhase < 3.6 && besideKing) {
          // Phase 2 (throne guards): Turn respectfully toward the King, check on him & give a dutiful nod
          const p = (cyclePhase - 1.55) / 2.05;
          const inwardSign = facing >= 0 ? 1 : -1;
          const turnEnv = Math.sin(p * Math.PI);
          targetYaw = inwardSign * 0.25 * turnEnv;
          sentryNod = Math.sin(p * Math.PI * 2) * -0.022 * turnEnv;
        } else {
          // Phase 3: Vigilant court surveillance scan & alert posture check
          const scanWave = Math.sin(st.idleTime * 0.78 + index * 1.4);
          targetYaw = Math.sign(scanWave) * Math.pow(Math.abs(scanWave), 0.7) * 0.23;
          sentryArmShift = Math.sin(st.idleTime * 1.6 + index) * 0.016;
        }
      }
    } else if (facingHorizontal) {
      flipX = dx >= 0 ? 1 : -1;
      spriteKey = stepIdx === 0 ? 'right_1' : 'right_2';
      targetYaw = dx >= 0 ? 0.16 : -0.16;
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
      if (this.charMat.map !== tex) {
        this.charMat.map = tex;
        this.charMat.needsUpdate = true;
      }

      st.yaw += (targetYaw - st.yaw) * Math.min(1, clampedDt * 8.5);
      this.rootGroup.rotation.y = st.yaw;
      this.rootGroup.rotation.x = 0;
      this.rootGroup.scale.set(flipX, 1, 1);

      const strideSin = Math.abs(Math.sin(st.walkTime));
      const heelStrike = Math.pow(1 - strideSin, 2.2);
      const stepLift = isMoving && !reducedMotion ? strideSin * 0.072 : 0;
      const breathBob = !isMoving && !reducedMotion ? Math.sin(st.idleTime * 2.1) * 0.014 - sentryBrace * 0.45 : 0;
      const stepTilt = isMoving && !reducedMotion ? Math.sin(st.walkTime) * 0.048 : 0;
      const scaleYMod = isMoving && !reducedMotion
        ? 1.0 + strideSin * 0.025 - heelStrike * 0.04
        : 1.0 - sentryBrace + spearLift * 0.12;
      const scaleXMod = isMoving && !reducedMotion
        ? 1.0 - strideSin * 0.014 + heelStrike * 0.03
        : 1.0 + sentryBrace * 0.65;

      this.charMesh.position.y = 0.03 + stepLift + breathBob;
      this.charMesh.rotation.z = stepTilt;
      this.charMesh.scale.set(scaleXMod, scaleYMod, 1.0);
      this.spearGlintMesh.visible = true;
      this.shadowMesh.visible = true;
      this.spearGlintMesh.position.y = 0.72 + stepLift * 0.65 + breathBob + spearLift;
      this.spearGlintMesh.material.opacity = isMoving
        ? 0.25 + 0.3 * strideSin
        : Math.min(0.9, 0.24 + 0.1 * Math.sin(st.idleTime * 2.4) + spearLift * 3.8 + spearTapFlash * 0.5);
      this.shadowMesh.scale.set(1.04 - stepLift * 1.6, 1, (1.04 - stepLift * 1.6) * 0.45);
      this.shadowMat.opacity = isMoving ? 0.42 - stepLift * 1.4 : 0.36;

      this._deformMesh({
        walkTime: st.walkTime,
        idleTime: st.idleTime,
        isMoving: isMoving && !reducedMotion,
        facingHorizontal,
        isGuard: true,
        spearLift: reducedMotion ? 0 : spearLift,
        sentryNod: reducedMotion ? 0 : sentryNod,
        sentryArmShift: reducedMotion ? 0 : sentryArmShift,
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.scene, this.camera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.charSize, this.charSize);
      st.spearTapFlash = spearTapFlash;
      return st.canvas;
    }

    const img = this.images[spriteKey] || this.images.front;
    if (!img) return null;
    const bounce = isMoving && !reducedMotion ? -Math.abs(Math.sin(st.walkTime)) * 4 : 0;
    outCtx.save();
    outCtx.translate(this.charSize / 2, this.charSize * 0.88 + bounce);
    outCtx.scale(flipX, 1);
    outCtx.drawImage(img, -this.charSize * 0.44, -this.charSize * 0.82, this.charSize * 0.88, this.charSize * 0.88);
    outCtx.restore();
    return st.canvas;
  }

  /**
   * Renders an animated 3D standing common citizen matched to the exact size & style of the guards,
   * with middle-class cotton attire, respectful carpet posture, gentle speech & periodic eye blinking.
   */
  renderTalkingGuest(index, { key = 'citizen_1', flipX = 1, speakPhase = 0, dt = 0.016, reducedMotion = false }) {
    const st = this._getGuestTarget(index, speakPhase);
    const k1 = `${key}_t1`;
    const k2 = `${key}_t2`;
    const kBlink = `${key}_blink`;
    if (this.disposed || !this.images[k1]) return null;

    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.idleTime += clampedDt;
    }
    const t = st.idleTime;

    // Periodic natural eye blinking (0.19s blink every ~3.1-3.9s, staggered per citizen)
    const blinkPeriod = 3.1 + (index % 4) * 0.27;
    const blinkPhase = (t + index * 1.13) % blinkPeriod;
    const isBlinking = !reducedMotion && blinkPhase < 0.19;

    // Expressive alternating conversation: clear mouth syllable cadence & hand gesturing
    const turnWave = reducedMotion ? 0 : Math.sin(t * 1.25);
    const isSpeaking = !reducedMotion && turnWave > 0.05;
    const speakAmt = isSpeaking ? Math.min(1, (turnWave - 0.05) * 1.6) : 0;
    const syllableToggle = isSpeaking && Math.sin(t * 9.2) > -0.22;

    let spriteKey = k1;
    if (isBlinking && this.images[kBlink]) {
      spriteKey = kBlink;
    } else if (syllableToggle && this.images[k2]) {
      spriteKey = k2;
    }

    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.charSize, this.charSize);

    if (this._isWebGLUsable() && (this.textures[spriteKey] || this.textures[k1])) {
      const tex = this.textures[spriteKey] || this.textures[k1];
      if (this.charMat.map !== tex) {
        this.charMat.map = tex;
        this.charMat.needsUpdate = true;
      }

      // Face slightly toward carpet companion / throne respectfully
      this.spearGlintMesh.visible = false;
      this.shadowMesh.visible = true;
      this.rootGroup.scale.set(flipX, 1, 1);
      this.rootGroup.rotation.x = 0;
      this.rootGroup.rotation.y = reducedMotion ? flipX * 0.16 : (0.18 + Math.sin(t * 0.9) * 0.07) * flipX;
      this.charMesh.position.y = 0.03 + (reducedMotion ? 0 : Math.sin(t * 1.9) * 0.011 + speakAmt * 0.008);
      this.charMesh.rotation.z = reducedMotion ? 0 : Math.sin(t * 2.4) * 0.018 * speakAmt;
      this.charMesh.scale.set(1, 1, 1);
      this.shadowMesh.scale.set(1.0, 1, 0.45);
      this.shadowMat.opacity = 0.34;

      this._deformMesh({
        idleTime: t,
        isMoving: false,
        speakAmt,
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.scene, this.camera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.charSize, this.charSize);
      return { canvas: st.canvas, isSpeaking, isBlinking, t };
    }

    const img = this.images[spriteKey] || this.images[k1];
    outCtx.save();
    outCtx.translate(this.charSize / 2, this.charSize * 0.88);
    outCtx.scale(flipX, 1);
    outCtx.drawImage(img, -this.charSize * 0.44, -this.charSize * 0.82, this.charSize * 0.88, this.charSize * 0.88);
    outCtx.restore();
    return { canvas: st.canvas, isSpeaking, isBlinking, t };
  }

  /**
   * Renders the animated 3D Indian King seated squarely on the central throne,
   * performing active royal court duties (reviewing decrees, issuing scepter commands, nodding & blinking).
   */
  renderSeatedKing(dt = 0.016, reducedMotion = false) {
    if (this.disposed || !this.images.king_throne) return null;
    if (!this.kingTarget) {
      this.kingTarget = {
        canvas: createOffscreenCanvas(this.charSize),
        idleTime: 0.4,
        workState: 'contemplating',
        workIntensity: 0,
      };
    }
    const st = this.kingTarget;
    const clampedDt = Math.min(dt, 0.05);
    if (!reducedMotion) {
      st.idleTime += clampedDt;
    }
    const t = st.idleTime;

    const blinkPhase = t % 3.5;
    const isBlinking = !reducedMotion && blinkPhase < 0.19;
    const spriteKey = isBlinking && this.images.king_throne_blink ? 'king_throne_blink' : 'king_throne';

    // 6.8-second Royal Throne Presence & Scepter Cycle:
    // 0.0-2.1s: Authoritative golden scepter lift, hold & firm tap down while surveying the court
    // 2.1-4.5s: Attentive court listening — leans slightly forward, turns left/right to courtiers with approving nods
    // 4.5-6.8s: Dignified seated composure with steady chest breathing & eye blinks
    const workPhase = t % 6.8;
    let kingYaw = 0;
    let kingPitch = 0;
    let kingTilt = 0;
    let kingNod = 0;
    let kingArmWork = 0;
    let workState = 'contemplating';
    let workIntensity = 0;

    if (!reducedMotion) {
      if (workPhase < 2.1) {
        workState = 'command';
        if (workPhase < 0.65) {
          const p = workPhase / 0.65;
          kingArmWork = Math.sin(p * Math.PI * 0.5) * 0.095;
          kingPitch = -0.025 * Math.sin(p * Math.PI * 0.5);
        } else if (workPhase < 1.35) {
          const p = (workPhase - 0.65) / 0.7;
          kingArmWork = 0.095 + Math.sin(p * Math.PI) * 0.015;
          kingPitch = -0.025;
          kingYaw = Math.sin(p * Math.PI * 2) * 0.11;
          kingNod = -0.014 * Math.sin(p * Math.PI);
        } else {
          const p = (workPhase - 1.35) / 0.75;
          kingArmWork = (1 - p * p) * 0.095;
          kingPitch = -0.025 * (1 - p);
          kingNod = Math.sin(p * Math.PI) * -0.022;
        }
        workIntensity = Math.min(1, kingArmWork / 0.095);
      } else if (workPhase < 4.5) {
        workState = 'listening';
        const p = (workPhase - 2.1) / 2.4;
        const env = Math.sin(p * Math.PI);
        workIntensity = env;
        kingPitch = 0.042 * env;
        kingYaw = Math.sin(p * Math.PI * 2) * 0.15;
        kingNod = Math.sin(p * Math.PI * 4) * -0.024 * env;
        kingTilt = Math.sin(p * Math.PI * 2) * 0.018 * env;
        kingArmWork = Math.sin(p * Math.PI * 2) * 0.018 * env;
      } else {
        workState = 'contemplating';
        workIntensity = 0;
        kingYaw = Math.sin(t * 0.62) * 0.075;
        kingTilt = Math.sin(t * 0.85) * 0.011;
      }
    }
    st.workState = workState;
    st.workIntensity = workIntensity;

    const outCtx = st.canvas.getContext('2d');
    outCtx.clearRect(0, 0, this.charSize, this.charSize);

    if (this._isWebGLUsable() && (this.textures[spriteKey] || this.textures.king_throne)) {
      const tex = this.textures[spriteKey] || this.textures.king_throne;
      if (this.charMat.map !== tex) {
        this.charMat.map = tex;
        this.charMat.needsUpdate = true;
      }

      this.spearGlintMesh.visible = false;
      this.shadowMesh.visible = false; // Seated directly on existing throne velvet seat
      this.rootGroup.scale.set(1, 1, 1);
      this.rootGroup.rotation.y = kingYaw;
      this.rootGroup.rotation.x = kingPitch;
      this.charMesh.position.y = 0.01 + (reducedMotion ? 0 : Math.sin(t * 1.65) * 0.009 - Math.max(0, kingPitch) * 0.12);
      this.charMesh.rotation.z = kingTilt;
      this.charMesh.scale.set(1, 1, 1);

      this._deformMesh({
        idleTime: t * 0.8,
        isMoving: false,
        speakAmt: 0,
        isKing: true,
        kingNod,
        kingArmWork,
      });

      this.renderer.setViewport(0, 0, this.charSize, this.charSize);
      this.renderer.render(this.scene, this.camera);
      outCtx.drawImage(this.renderer.domElement, 0, 0, this.charSize, this.charSize);
      return st.canvas;
    }

    const img = this.images[spriteKey] || this.images.king_throne;
    outCtx.drawImage(img, this.charSize * 0.06, this.charSize * 0.06, this.charSize * 0.88, this.charSize * 0.88);
    return st.canvas;
  }

  dispose() {
    this.disposed = true;
    Object.values(this.textures).forEach((tex) => tex?.dispose());
    this.textures = {};
    this.charGeo?.dispose();
    this.charMat?.dispose();
    this.shadowMesh?.geometry?.dispose();
    this.shadowMat?.dispose();
    this.spearGlintMesh?.geometry?.dispose();
    this.spearGlintMesh?.material?.dispose();
    try {
      this.renderer?.forceContextLoss();
    } catch {
      // ignore
    }
    this.renderer?.dispose();
    this.renderer = null;
  }
}
