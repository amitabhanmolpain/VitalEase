import * as THREE from 'three';

const MIRA_POSES = ['writing_1', 'writing_2', 'namaste_greet', 'speaking'];

/**
 * Animated 2.5D Three.js Reception Station:
 * - Nano Banana Mira behind the reception counter (calmly writing in the open guest ledger,
 *   greeting visitors with Namaste, and nodding warmly when speaking).
 * - Nano Banana angled charcoal hotel monitor + keyboard + corded mouse cleanly seated on
 *   the right side of the wooden desk top with subtle 3D shadow and warm screen glow.
 */
export class Reception3DModel {
  constructor(width = 560, height = 380) {
    this.width = width;
    this.height = height;
    this.disposed = false;
    this.time = 0;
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

    // Gentle receptionist activity: writing in the guest ledger, pausing to greet with Namaste, or speaking
    let activePose = 'writing_1';
    let headBobY = 0;
    let gentleLeanZ = 0;

    if (miraSpeaking) {
      this.speakTime += clampedDt * 6.0;
      activePose = 'speaking';
      if (!reducedMotion) {
        headBobY = Math.abs(Math.sin(this.speakTime)) * 0.018;
      }
    } else if (!reducedMotion) {
      const cycle = this.time % 8.4;
      if (cycle < 5.8) {
        // Writing steadily in the open guest register book
        activePose = Math.floor(this.time * 2.2) % 2 === 0 ? 'writing_1' : 'writing_2';
        gentleLeanZ = Math.sin(this.time * 3.0) * 0.015;
      } else {
        // Periodic warm Namaste welcome glance toward guests
        activePose = 'namaste_greet';
        headBobY = Math.sin((cycle - 5.8) * 1.2) * 0.012;
      }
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
