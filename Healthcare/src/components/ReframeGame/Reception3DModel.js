import * as THREE from 'three';

const MIRA_POSES = [
  'writing_1',
  'writing_2',
  'tea_reach',
  'tea_sip',
  'glance_right',
  'namaste_greet',
  'speak_mid',
  'speak_open',
];

const SPEAK_LIP_SEQUENCE = [
  'namaste_greet',
  'speak_mid',
  'speak_open',
  'speak_mid',
  'speak_open',
  'speak_open',
  'speak_mid',
  'namaste_greet',
  'speak_open',
  'speak_mid',
];

const TEA_WORK_SECONDS = 30.0;
const TEA_CYCLE_SECONDS = 33.6;

/**
 * Animated 2.5D Three.js Reception Station:
 * - Idle activities: writing in the guest ledger, checking the computer/lobby, and drinking
 *   masala chai directly from the teacup kept on the reception table every 30 seconds.
 * - Speaking: folds hands cleanly in Namaste while animating lip/mouth movements.
 * - Nano Banana props cleanly seated on the desk (monitor/keyboard/mouse + steaming teacup).
 */
export class Reception3DModel {
  constructor(width = 560, height = 380) {
    this.width = width;
    this.height = height;
    this.disposed = false;
    // Start close enough to the first break (~5.5s) while enforcing 30s between tea breaks
    this.time = TEA_WORK_SECONDS - 5.5;
    this.speakTime = 0;
    this.textures = [];
    this.miraTextures = {};

    try {
      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      this.renderer.setSize(width, height, false);
      this.renderer.setPixelRatio(1);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.setClearColor(0x000000, 0);
    } catch (err) {
      console.warn('WebGL unavailable for Reception3DModel:', err);
      this.renderer = null;
      return;
    }

    this.scene = new THREE.Scene();

    // Matches the 3/4 isometric perspective of the palace hotel lobby desk
    this.camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 30);
    this.camera.position.set(0.15, 2.35, 5.15);
    this.camera.lookAt(0.15, 0.42, 0.05);

    this._setupLights();
    this._buildDeskShadowCatcher();
    this._buildMiraSpriteRig();
    this._buildTeaCupStation();
    this._buildComputerStation();
  }

  _loadTex(url, onLoad) {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(url, onLoad);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    this.textures.push(tex);
    return tex;
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x3b2638, 1.35);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe7c2, 1.0);
    keyLight.position.set(-1.8, 5.0, 3.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 15;
    keyLight.shadow.camera.left = -2.5;
    keyLight.shadow.camera.right = 2.5;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.002;
    this.scene.add(keyLight);

    this.screenGlowLight = new THREE.PointLight(0x5eead4, 0.45, 2.2);
    this.screenGlowLight.position.set(0.55, 0.55, 0.25);
    this.scene.add(this.screenGlowLight);
  }

  _buildDeskShadowCatcher() {
    const catcher = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 2.2),
      new THREE.ShadowMaterial({ opacity: 0.26 })
    );
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.set(0.25, 0, 0.15);
    catcher.receiveShadow = true;
    this.scene.add(catcher);
  }

  _buildMiraSpriteRig() {
    this.miraGroup = new THREE.Group();
    this.miraGroup.position.set(-0.34, 0.0, -0.44);
    this.scene.add(this.miraGroup);

    // Warm dark-wood chair crest tucked safely behind Mira (never intersecting front face)
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x5c3318, roughness: 0.78 });
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.06), chairMat);
    chairBack.position.set(0, 0.30, -0.20);
    this.miraGroup.add(chairBack);

    this.miraMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.22,
      side: THREE.DoubleSide,
    });

    // 512x512 sprite bottom anchor at y=500 -> offset center slightly down so waist meets desk cleanly
    this.miraPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.32), this.miraMat);
    this.miraPlane.position.set(0, 0.62, 0.04);
    this.miraPlane.rotation.x = -0.26;
    this.miraGroup.add(this.miraPlane);

    MIRA_POSES.forEach((pose) => {
      this._loadTex(`/models/reception_3d/mira_${pose}.png`, (tex) => {
        if (this.disposed) return;
        this.miraTextures[pose] = tex;
        if (pose === 'writing_1' && !this.miraMat.map) {
          this.miraMat.map = tex;
          this.miraMat.needsUpdate = true;
        }
      });
    });
  }

  _buildTeaCupStation() {
    // Terracotta masala chai cup resting on the wooden desk beside the open ledger
    this.teaCupGroup = new THREE.Group();
    this.teaCupGroup.position.set(0.06, 0.0, 0.25);
    this.scene.add(this.teaCupGroup);

    const shadowGeo = new THREE.CircleGeometry(0.09, 18);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMesh = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ color: 0x1a0e06, transparent: true, opacity: 0.24, depthWrite: false })
    );
    shadowMesh.scale.set(1.15, 1, 0.68);
    shadowMesh.position.set(0, 0.01, -0.01);
    this.teaCupGroup.add(shadowMesh);

    const cupTex = this._loadTex('/models/reception_3d/tea_cup_table.png');
    const cupMat = new THREE.MeshBasicMaterial({
      map: cupTex,
      transparent: true,
      alphaTest: 0.22,
      side: THREE.DoubleSide,
    });

    // Aspect ratio of tea_cup_table.png (160x144 = 1.111) scaled to compact hotel-desk mug proportion
    this.teaCupPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.20), cupMat);
    this.teaCupPlane.position.set(0, 0.10, 0);
    this.teaCupPlane.rotation.x = -0.26;
    this.teaCupGroup.add(this.teaCupPlane);
  }

  _buildComputerStation() {
    // Crisp Nano Banana angled monitor + keyboard + corded mouse cleanly seated inside right desk bounds
    this.compGroup = new THREE.Group();
    this.compGroup.position.set(0.68, 0.0, 0.22);
    this.scene.add(this.compGroup);

    // Subtle soft contact shadow grounded on the wooden desk
    const shadowGeo = new THREE.CircleGeometry(0.36, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMesh = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ color: 0x1a0e06, transparent: true, opacity: 0.24, depthWrite: false })
    );
    shadowMesh.scale.set(1.25, 1, 0.72);
    shadowMesh.position.set(0, 0.01, -0.02);
    this.compGroup.add(shadowMesh);

    const compTex = this._loadTex('/models/reception_3d/computer_set.png');
    const compMat = new THREE.MeshBasicMaterial({
      map: compTex,
      transparent: true,
      alphaTest: 0.22,
      side: THREE.DoubleSide,
    });

    // Aspect ratio of computer_set.png (571x460 = 1.241) -> 0.92m wide x 0.74m tall fits cleanly on desk (lx 196..252)
    this.compPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.74), compMat);
    this.compPlane.position.set(0, 0.36, 0);
    this.compPlane.rotation.x = -0.28;
    this.compGroup.add(this.compPlane);
  }

  resize(width, height) {
    if (!this.renderer || this.disposed) return;
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  updateAndRender({ dt = 0.016, miraSpeaking = false, reducedMotion = false }) {
    if (!this.renderer || this.disposed) return null;

    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    let activePose = 'writing_1';
    let headBobY = 0;
    let gentleLeanZ = 0;
    let cupOnTable = true;

    if (miraSpeaking) {
      // Strictly folded-hands Namaste pose with continuous lip/mouth speech movement
      this.speakTime += clampedDt * (reducedMotion ? 7.0 : 9.5);
      const lipIdx = Math.floor(this.speakTime) % SPEAK_LIP_SEQUENCE.length;
      activePose = SPEAK_LIP_SEQUENCE[lipIdx];
      if (!reducedMotion) {
        headBobY = Math.sin(this.time * 4.5) * 0.010;
      }
    } else {
      this.speakTime = 0;
      if (!reducedMotion) {
        const cycle = this.time % TEA_CYCLE_SECONDS;
        if (cycle < TEA_WORK_SECONDS) {
          // 30s calm desk work while the teacup sits waiting on the reception table
          const workSeg = cycle % 10.0;
          if (workSeg >= 7.8 && workSeg < 9.5) {
            activePose = 'glance_right';
            headBobY = Math.sin(this.time * 2.0) * 0.006;
          } else {
            activePose = Math.floor(this.time * 2.3) % 2 === 0 ? 'writing_1' : 'writing_2';
            gentleLeanZ = Math.sin(this.time * 3.0) * 0.014;
          }
        } else if (cycle < TEA_WORK_SECONDS + 0.75) {
          // Reach down to pick up the teacup resting on the table
          activePose = 'tea_reach';
          cupOnTable = true;
          headBobY = Math.sin(this.time * 2.0) * 0.004;
        } else if (cycle < TEA_WORK_SECONDS + 2.85) {
          // Lift cup off the table to take a calm sip of masala chai
          activePose = 'tea_sip';
          cupOnTable = false;
          headBobY = 0.006;
        } else {
          // Set the teacup cleanly back onto the table
          activePose = 'tea_reach';
          cupOnTable = true;
          headBobY = Math.sin(this.time * 2.0) * 0.004;
        }
      }
    }

    if (this.teaCupGroup) {
      this.teaCupGroup.visible = cupOnTable;
    }

    const poseTex = this.miraTextures[activePose] || this.miraTextures.writing_1;
    if (poseTex && this.miraMat.map !== poseTex) {
      this.miraMat.map = poseTex;
      this.miraMat.needsUpdate = true;
    }

    if (this.miraPlane) {
      this.miraPlane.position.y = 0.62 + headBobY;
      this.miraPlane.rotation.z = gentleLeanZ;
    }

    if (this.screenGlowLight && !reducedMotion) {
      this.screenGlowLight.intensity = 0.42 + Math.sin(this.time * 5.0) * 0.08;
    }

    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement;
  }

  dispose() {
    this.disposed = true;
    this.textures.forEach((t) => t.dispose());
    this.textures = [];
    this.miraTextures = {};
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
