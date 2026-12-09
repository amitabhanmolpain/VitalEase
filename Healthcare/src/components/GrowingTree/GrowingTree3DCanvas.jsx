import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Rotate3d, ZoomIn, ZoomOut, Compass } from "lucide-react";

/**
 * Deterministic seeded PRNG so the 3D tree grows into the same balanced,
 * sculptural bonsai-oak silhouette every session.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Creates a gnarled, fluted organic tapered 3D TubeGeometry along a CatmullRomCurve3.
 * Adds subtle root-buttress fluting near the base and gentle organic bark twist.
 */
function createOrganicLimbGeometry(
  points,
  baseRadius,
  tipRadius,
  tubularSegments = 20,
  radialSegments = 10,
  fluteStrength = 0
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    const flare = t < 0.25 ? 1 + (1 - t / 0.25) * 0.28 * fluteStrength : 1;
    const radius = THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, 0.72)) * flare;

    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      const angle = (j / radialSegments) * Math.PI * 2;
      const flute =
        fluteStrength > 0
          ? 1 + Math.sin(angle * 5 + t * 4.5) * 0.14 * fluteStrength * (1 - t * 0.65)
          : 1;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(radius * flute).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Generates a curved, cupped 3D foliage plane so Nano Banana leaf & sakura
 * clusters have natural depth and never look like flat paper cutouts.
 */
function createCurvedFoliagePlane(size = 0.72) {
  const geo = new THREE.PlaneGeometry(size, size, 3, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r2 = (x * x + y * y) / (size * size * 0.5);
    pos.setZ(i, -r2 * size * 0.18);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a rich 3-level recursive 3D branching tree skeleton (6 primary boughs,
 * 14 secondary limbs, 18 tertiary twigs) with natural golden-angle phyllotaxis.
 */
function buildRecursiveSkeleton() {
  const rand = mulberry32(4219);
  const branches = [];

  // Level 1: 6 Primary Boughs spiraling up the trunk
  const primaryCount = 6;
  for (let i = 0; i < primaryCount; i++) {
    const frac = i / (primaryCount - 1);
    const startY = THREE.MathUtils.lerp(0.72, 1.48, frac);
    const yaw = i * 2.39996 + 0.35; // Golden angle ~137.5 deg
    const reach = THREE.MathUtils.lerp(0.95, 0.72, frac * 0.65) + rand() * 0.14;
    const rise = THREE.MathUtils.lerp(0.55, 0.82, frac) + rand() * 0.12;
    const dirX = Math.cos(yaw);
    const dirZ = Math.sin(yaw);

    const p0 = new THREE.Vector3(dirX * 0.04, startY, dirZ * 0.04);
    const p1 = new THREE.Vector3(
      dirX * reach * 0.42 + (rand() - 0.5) * 0.12,
      startY + rise * 0.38,
      dirZ * reach * 0.42 + (rand() - 0.5) * 0.12
    );
    const p2 = new THREE.Vector3(
      dirX * reach * 0.78 + (rand() - 0.5) * 0.14,
      startY + rise * 0.76,
      dirZ * reach * 0.78 + (rand() - 0.5) * 0.14
    );
    const p3 = new THREE.Vector3(
      dirX * reach,
      startY + rise,
      dirZ * reach
    );

    const appearAt = 0.15 + i * 0.045;
    branches.push({
      level: 1,
      appearAt,
      points: [p0, p1, p2, p3],
      r0: THREE.MathUtils.lerp(0.095, 0.068, frac),
      r1: 0.032,
      tip: p3,
      hasCanopy: true,
      canopyScale: THREE.MathUtils.lerp(0.95, 1.15, frac),
      hasFruit: i % 2 === 0,
    });

    // Level 2: 2–3 Secondary Limbs forking from each Primary Bough
    const subCount = i < 4 ? 2 : 3;
    for (let s = 0; s < subCount; s++) {
      const origin = s === 0 ? p1.clone().lerp(p2, 0.45) : p2.clone();
      const subYaw = yaw + (s === 0 ? 0.68 : s === 1 ? -0.72 : 0.08) + (rand() - 0.5) * 0.25;
      const subReach = 0.46 + rand() * 0.22;
      const subRise = 0.34 + rand() * 0.22;
      const sx = Math.cos(subYaw);
      const sz = Math.sin(subYaw);

      const sp1 = origin
        .clone()
        .add(new THREE.Vector3(sx * subReach * 0.5, subRise * 0.55, sz * subReach * 0.5));
      const sp2 = origin
        .clone()
        .add(new THREE.Vector3(sx * subReach, subRise, sz * subReach));

      const subAppear = appearAt + 0.14 + s * 0.05;
      branches.push({
        level: 2,
        appearAt: subAppear,
        points: [origin, sp1, sp2],
        r0: 0.042,
        r1: 0.015,
        tip: sp2,
        hasCanopy: true,
        canopyScale: 0.82 + rand() * 0.26,
        hasFruit: s === 0,
      });

      // Level 3: Tertiary Crown Twigs extending outward & upward
      if ((i + s) % 2 === 0 || i >= 3) {
        const twigYaw = subYaw + (rand() > 0.5 ? 0.55 : -0.55);
        const tReach = 0.28 + rand() * 0.16;
        const tRise = 0.22 + rand() * 0.16;
        const tOrigin = sp1.clone().lerp(sp2, 0.55);
        const tTip = tOrigin
          .clone()
          .add(new THREE.Vector3(Math.cos(twigYaw) * tReach, tRise, Math.sin(twigYaw) * tReach));

        branches.push({
          level: 3,
          appearAt: Math.min(0.76, subAppear + 0.14),
          points: [tOrigin, tOrigin.clone().lerp(tTip, 0.5).add(new THREE.Vector3(0, 0.05, 0)), tTip],
          r0: 0.02,
          r1: 0.008,
          tip: tTip,
          hasCanopy: true,
          canopyScale: 0.72 + rand() * 0.2,
          hasFruit: false,
        });
      }
    }
  }

  // Central Crown Leader Branch (gives a lush majestic dome apex)
  const apexTip = new THREE.Vector3(0.02, 2.38, -0.02);
  branches.push({
    level: 1,
    appearAt: 0.34,
    points: [
      new THREE.Vector3(0, 1.48, 0),
      new THREE.Vector3(-0.04, 1.88, 0.03),
      apexTip,
    ],
    r0: 0.078,
    r1: 0.022,
    tip: apexTip,
    hasCanopy: true,
    canopyScale: 1.32,
    hasFruit: true,
  });

  return branches;
}

const GrowingTree3DCanvas = ({ growth = 0, watering = false, stageLabel = "Seedling" }) => {
  const mountRef = useRef(null);
  const growthTargetRef = useRef(growth);
  const wateringRef = useRef(watering);
  const zoomTargetRef = useRef(5.35);
  const resetViewRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    growthTargetRef.current = Math.max(0, Math.min(100, growth || 0));
  }, [growth]);

  useEffect(() => {
    wateringRef.current = Boolean(watering);
  }, [watering]);

  const handleZoom = (delta) => {
    zoomTargetRef.current = THREE.MathUtils.clamp(zoomTargetRef.current + delta, 3.6, 7.2);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 440;

    // ─── Scene, Camera & Renderer ─────────────────────────────────────────────
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 60);
    camera.position.set(0, 1.72, zoomTargetRef.current);
    camera.lookAt(0, 0.92, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // ─── Load Authentic Nano Banana Textures & Bump Maps ──────────────────────
    const texLoader = new THREE.TextureLoader();

    const barkTex = texLoader.load("/growing_tree_3d/bark_texture.png?v=2");
    barkTex.colorSpace = THREE.SRGBColorSpace;
    barkTex.wrapS = THREE.RepeatWrapping;
    barkTex.wrapT = THREE.RepeatWrapping;
    barkTex.repeat.set(2, 4.5);

    const mossTex = texLoader.load("/growing_tree_3d/moss_ground.png?v=2");
    mossTex.colorSpace = THREE.SRGBColorSpace;
    mossTex.wrapS = THREE.RepeatWrapping;
    mossTex.wrapT = THREE.RepeatWrapping;
    mossTex.repeat.set(2.0, 2.0);

    const leafSpriteTex = texLoader.load("/growing_tree_3d/leaf_cluster.png?v=2");
    leafSpriteTex.colorSpace = THREE.SRGBColorSpace;

    const sakuraSpriteTex = texLoader.load("/growing_tree_3d/sakura_cluster.png?v=2");
    sakuraSpriteTex.colorSpace = THREE.SRGBColorSpace;

    // ─── Atmospheric Lighting Rig ─────────────────────────────────────────────
    const hemiLight = new THREE.HemisphereLight(0xf2fbff, 0x3f2d21, 1.35);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d9, 1.65);
    sunLight.position.set(3.8, 6.4, 4.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 18;
    const d = 3.4;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xb59eff, 0.85);
    rimLight.position.set(-4.2, 3.2, -3.6);
    scene.add(rimLight);

    const lanternLight = new THREE.PointLight(0xffb84d, 1.5, 4.8, 1.7);
    lanternLight.position.set(1.12, 0.58, 0.56);
    scene.add(lanternLight);

    const crownBloomLight = new THREE.PointLight(0xff9ec8, 0, 5.8, 1.5);
    crownBloomLight.position.set(0, 1.9, 0.25);
    scene.add(crownBloomLight);

    const waterPulseLight = new THREE.PointLight(0x6be8b9, 0, 5.0, 1.6);
    waterPulseLight.position.set(0, 0.4, 0);
    scene.add(waterPulseLight);

    // ─── Root World Group ─────────────────────────────────────────────────────
    const worldGroup = new THREE.Group();
    worldGroup.position.y = -0.38;
    scene.add(worldGroup);

    // ─── 1. Sculpted 3D Floating Zen Sanctuary Island ─────────────────────────
    const islandGroup = new THREE.Group();
    worldGroup.add(islandGroup);

    // Layered faceted floating stone underside
    const rockGeo = new THREE.ConeGeometry(1.66, 1.48, 11, 4);
    const rPos = rockGeo.attributes.position;
    const rv = new THREE.Vector3();
    for (let i = 0; i < rPos.count; i++) {
      rv.fromBufferAttribute(rPos, i);
      if (rv.y < 0.65) {
        const jitter =
          1 +
          0.11 * Math.sin(rv.x * 3.9 + rv.z * 3.4) +
          0.07 * Math.cos(rv.y * 5.2 + rv.x * 2.1);
        rv.x *= jitter;
        rv.z *= jitter;
      }
      rPos.setXYZ(i, rv.x, rv.y, rv.z);
    }
    rockGeo.computeVertexNormals();
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x4b4259,
      roughness: 0.86,
      metalness: 0.05,
      flatShading: true,
    });
    const rockMesh = new THREE.Mesh(rockGeo, rockMat);
    rockMesh.rotation.x = Math.PI;
    rockMesh.position.y = -0.76;
    islandGroup.add(rockMesh);

    // Mossy sanctuary top mound textured with Nano Banana moss_ground.png
    const mossGeo = new THREE.CylinderGeometry(1.68, 1.58, 0.28, 36);
    const mossMat = new THREE.MeshStandardMaterial({
      map: mossTex,
      bumpMap: mossTex,
      bumpScale: 0.035,
      color: 0xe6fff2,
      roughness: 0.84,
      metalness: 0.02,
    });
    const mossMesh = new THREE.Mesh(mossGeo, mossMat);
    mossMesh.position.y = -0.04;
    mossMesh.receiveShadow = true;
    islandGroup.add(mossMesh);

    // Hanging 3D emerald vines swaying beneath the floating island edge
    const vineMat = new THREE.MeshStandardMaterial({
      color: 0x34a86e,
      roughness: 0.65,
    });
    const hangingVines = [];
    for (let v = 0; v < 7; v++) {
      const ang = (v / 7) * Math.PI * 2 + 0.2;
      const len = 0.42 + (v % 3) * 0.22;
      const vx = Math.cos(ang) * 1.58;
      const vz = Math.sin(ang) * 1.58;
      const vGeo = createOrganicLimbGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(Math.cos(ang) * 0.06, -len * 0.5, Math.sin(ang) * 0.06),
          new THREE.Vector3(Math.cos(ang) * 0.02, -len, Math.sin(ang) * 0.02),
        ],
        0.024,
        0.007,
        8,
        5
      );
      const vMesh = new THREE.Mesh(vGeo, vineMat);
      vMesh.position.set(vx, -0.06, vz);
      vMesh.userData = { phase: v * 1.1 };
      islandGroup.add(vMesh);
      hangingVines.push(vMesh);
    }

    // 64 Instanced 3D Swaying Grass Tufts across the mossy island
    const grassCount = 64;
    const grassGeo = new THREE.ConeGeometry(0.026, 0.16, 4);
    grassGeo.translate(0, 0.08, 0);
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x54d992,
      roughness: 0.6,
    });
    const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    const grassDummy = new THREE.Object3D();
    const grassRand = mulberry32(991);
    const grassSeeds = [];
    for (let g = 0; g < grassCount; g++) {
      const a = grassRand() * Math.PI * 2;
      const r = 0.72 + grassRand() * 0.84;
      const gx = Math.cos(a) * r;
      const gz = Math.sin(a) * r;
      const sc = 0.7 + grassRand() * 0.85;
      grassSeeds.push({ gx, gz, sc, rotY: grassRand() * Math.PI, phase: grassRand() * 6.28 });
      grassDummy.position.set(gx, 0.08, gz);
      grassDummy.scale.set(sc, sc, sc);
      grassDummy.rotation.set(0, grassSeeds[g].rotY, 0);
      grassDummy.updateMatrix();
      grassInst.setMatrixAt(g, grassDummy.matrix);
    }
    islandGroup.add(grassInst);

    // Sculpted mossy stepping stones & rich central soil mound
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x8d879e,
      roughness: 0.74,
      flatShading: true,
    });
    const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 12, 32), stoneMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.1;
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    islandGroup.add(rimMesh);

    const soilMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.66, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
      new THREE.MeshStandardMaterial({ color: 0x382217, roughness: 0.96 })
    );
    soilMesh.scale.set(1, 0.36, 1);
    soilMesh.position.y = 0.03;
    soilMesh.receiveShadow = true;
    islandGroup.add(soilMesh);

    // Tiny glowing pastel mushrooms clustered near the roots
    const mushCapMat = new THREE.MeshStandardMaterial({
      color: 0xfdd0dc,
      emissive: 0xff85a6,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    const mushStemMat = new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: 0.7 });
    [
      [-0.86, 0.09, 0.42, 1.0],
      [-0.96, 0.09, 0.32, 0.7],
      [-0.78, 0.09, 0.52, 0.65],
    ].forEach(([mx, my, mz, ms]) => {
      const mGrp = new THREE.Group();
      mGrp.position.set(mx, my, mz);
      mGrp.scale.setScalar(ms);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.09, 8), mushStemMat);
      st.position.y = 0.045;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mushCapMat
      );
      cap.position.y = 0.085;
      mGrp.add(st, cap);
      islandGroup.add(mGrp);
    });

    // Miniature 3D Japanese Stone Lantern (Toro)
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(1.08, 0.09, 0.52);
    lanternGroup.rotation.y = -0.45;
    islandGroup.add(lanternGroup);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.08, 6), stoneMat);
    lBase.position.y = 0.04;
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.24, 6), stoneMat);
    lPost.position.y = 0.2;
    const lCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.14, 0.13),
      new THREE.MeshStandardMaterial({
        color: 0xffe6a3,
        emissive: 0xffa62b,
        emissiveIntensity: 2.0,
        roughness: 0.25,
      })
    );
    lCore.position.y = 0.38;
    const lRoof = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 6), stoneMat);
    lRoof.position.y = 0.52;
    lRoof.castShadow = true;
    lanternGroup.add(lBase, lPost, lCore, lRoof);

    // Orbiting satellite crystal pebbles
    const satelliteRocks = [];
    for (let i = 0; i < 4; i++) {
      const satMesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.1 + (i % 2) * 0.045, 0),
        rockMat
      );
      satMesh.userData = {
        baseAngle: (i * Math.PI) / 2 + 0.5,
        dist: 1.98 + (i % 2) * 0.2,
        yOffset: -0.3 - i * 0.12,
        speed: 0.2 + i * 0.04,
      };
      islandGroup.add(satMesh);
      satelliteRocks.push(satMesh);
    }

    // Expanding Watering Ripple Ring
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x6be8b9,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const rippleMesh = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.35, 36), rippleMat);
    rippleMesh.rotation.x = -Math.PI / 2;
    rippleMesh.position.y = 0.14;
    islandGroup.add(rippleMesh);

    // ─── 2. High-Detail Recursive 3D Growing Tree ─────────────────────────────
    const treeGroup = new THREE.Group();
    treeGroup.position.y = 0.1;
    worldGroup.add(treeGroup);

    // Nano Banana Bark Material with Bump Map for sculptural bark depth
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkTex,
      bumpScale: 0.045,
      color: 0xe3b996,
      roughness: 0.85,
      metalness: 0.03,
    });

    // A) Sculpted 3D Seedling Sprout (0% -> ~24%)
    const sproutGroup = new THREE.Group();
    treeGroup.add(sproutGroup);
    const sproutStem = new THREE.Mesh(
      createOrganicLimbGeometry(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.03, 0.2, 0.01),
          new THREE.Vector3(0.01, 0.42, 0),
        ],
        0.038,
        0.016,
        14,
        8
      ),
      new THREE.MeshStandardMaterial({ color: 0x4dd688, roughness: 0.48 })
    );
    sproutStem.castShadow = true;
    sproutGroup.add(sproutStem);

    const leafBladeShape = new THREE.Shape();
    leafBladeShape.moveTo(0, 0);
    leafBladeShape.quadraticCurveTo(0.14, 0.1, 0.27, 0.02);
    leafBladeShape.quadraticCurveTo(0.14, -0.09, 0, 0);
    const leafBladeGeo = new THREE.ExtrudeGeometry(leafBladeShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    const sproutLeafMat = new THREE.MeshStandardMaterial({
      color: 0x6be8b9,
      emissive: 0x1a5c3a,
      emissiveIntensity: 0.22,
      roughness: 0.42,
    });
    const leftCotyledon = new THREE.Mesh(leafBladeGeo, sproutLeafMat);
    leftCotyledon.position.set(0.01, 0.41, 0);
    leftCotyledon.rotation.set(0.24, 0.15, 0.36);
    const rightCotyledon = new THREE.Mesh(leafBladeGeo, sproutLeafMat);
    rightCotyledon.position.set(0.01, 0.41, 0);
    rightCotyledon.rotation.set(0.24, Math.PI + 0.15, -0.36);
    sproutGroup.add(leftCotyledon, rightCotyledon);

    // B) Gnarled Fluted 3D Trunk & 7 Surface Roots (scales smoothly 10% -> 100%)
    const woodyGroup = new THREE.Group();
    treeGroup.add(woodyGroup);

    const trunkMesh = new THREE.Mesh(
      createOrganicLimbGeometry(
        [
          new THREE.Vector3(0, -0.04, 0),
          new THREE.Vector3(0.06, 0.4, 0.03),
          new THREE.Vector3(-0.05, 0.92, -0.02),
          new THREE.Vector3(0.02, 1.44, 0.02),
          new THREE.Vector3(0, 1.72, 0),
        ],
        0.25,
        0.072,
        32,
        14,
        1.0
      ),
      barkMat
    );
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    woodyGroup.add(trunkMesh);

    // 7 Twisting Buttress Roots hugging the soil
    for (let r = 0; r < 7; r++) {
      const ang = (r * Math.PI * 2) / 7 + 0.2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const rootMesh = new THREE.Mesh(
        createOrganicLimbGeometry(
          [
            new THREE.Vector3(cos * 0.08, 0.22, sin * 0.08),
            new THREE.Vector3(cos * 0.3, 0.08, sin * 0.3),
            new THREE.Vector3(cos * 0.56, -0.02, sin * 0.56),
          ],
          0.095,
          0.018,
          12,
          8,
          0.35
        ),
        barkMat
      );
      rootMesh.castShadow = true;
      woodyGroup.add(rootMesh);
    }

    // C) Recursive 3-Level Branches + Volumetric Nano Banana Foliage & Sakura Canopies
    const sharedLeafCardGeo = createCurvedFoliagePlane(0.76);
    const sharedSakuraCardGeo = createCurvedFoliagePlane(0.84);

    // Sunlit top & shaded underside Nano Banana foliage materials for genuine 3D canopy depth
    const leafMatBright = new THREE.MeshStandardMaterial({
      map: leafSpriteTex,
      color: 0xffffff,
      alphaTest: 0.42,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const leafMatDeep = new THREE.MeshStandardMaterial({
      map: leafSpriteTex,
      color: 0xa6e8c8,
      alphaTest: 0.42,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });

    const sakuraCardMat = new THREE.MeshStandardMaterial({
      map: sakuraSpriteTex,
      color: 0xffeef6,
      emissive: 0x6b1d3d,
      emissiveIntensity: 0.22,
      alphaTest: 0.42,
      transparent: true,
      opacity: 0,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });

    const fruitMat = new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff941a,
      emissiveIntensity: 0.95,
      roughness: 0.22,
    });

    const skeletonSpecs = buildRecursiveSkeleton();
    const canopyRand = mulberry32(7731);

    const branchNodes = skeletonSpecs.map((spec, idx) => {
      const bGroup = new THREE.Group();
      const bMesh = new THREE.Mesh(
        createOrganicLimbGeometry(spec.points, spec.r0, spec.r1, spec.level === 1 ? 18 : 12, 8),
        barkMat
      );
      bMesh.castShadow = true;
      bGroup.add(bMesh);

      const canopyHolder = new THREE.Group();
      canopyHolder.position.copy(spec.tip);

      // Build a 3D hemispherical dome of 6 curved Nano Banana foliage cards (no polygon balls!)
      const emeraldClusterGroup = new THREE.Group();
      const cardCount = spec.level === 1 ? 6 : 5;
      for (let c = 0; c < cardCount; c++) {
        const phi = (c / cardCount) * Math.PI * 2 + idx * 0.5;
        const rad = (c === 0 ? 0.04 : 0.18 + canopyRand() * 0.12) * spec.canopyScale;
        const card = new THREE.Mesh(
          sharedLeafCardGeo,
          c % 2 === 0 ? leafMatBright : leafMatDeep
        );
        card.scale.setScalar((0.76 + canopyRand() * 0.36) * spec.canopyScale);
        card.position.set(
          Math.cos(phi) * rad,
          (c === 0 ? 0.14 : -0.02 + canopyRand() * 0.18) * spec.canopyScale,
          Math.sin(phi) * rad
        );
        card.rotation.set(
          (canopyRand() - 0.5) * 0.55,
          phi + Math.PI * 0.5,
          (canopyRand() - 0.5) * 0.45
        );
        card.castShadow = true;
        emeraldClusterGroup.add(card);
      }
      canopyHolder.add(emeraldClusterGroup);

      // Sakura Blossom Volumetric Canopy (blooms smoothly 75% -> 100%)
      const sakuraClusterGroup = new THREE.Group();
      for (let s = 0; s < 4; s++) {
        const phi = (s / 4) * Math.PI * 2 + idx * 0.7;
        const rad = (s === 0 ? 0.05 : 0.2) * spec.canopyScale;
        const sCard = new THREE.Mesh(sharedSakuraCardGeo, sakuraCardMat);
        sCard.scale.setScalar((0.8 + canopyRand() * 0.32) * spec.canopyScale);
        sCard.position.set(
          Math.cos(phi) * rad,
          (0.06 + s * 0.04) * spec.canopyScale,
          Math.sin(phi) * rad
        );
        sCard.rotation.set(
          (canopyRand() - 0.5) * 0.5,
          phi + 0.4,
          (canopyRand() - 0.5) * 0.4
        );
        sakuraClusterGroup.add(sCard);
      }
      sakuraClusterGroup.visible = false;
      canopyHolder.add(sakuraClusterGroup);

      // Glowing Golden Spirit Fruit hanging below major branches in Full Bloom
      let fruitMesh = null;
      if (spec.hasFruit) {
        fruitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 14), fruitMat);
        fruitMesh.position.set(0.06, -0.24 * spec.canopyScale, 0.06);
        fruitMesh.scale.setScalar(0.001);
        canopyHolder.add(fruitMesh);
      }

      bGroup.add(canopyHolder);
      woodyGroup.add(bGroup);

      return {
        spec,
        bGroup,
        canopyHolder,
        emeraldClusterGroup,
        sakuraClusterGroup,
        fruitMesh,
        phase: idx * 0.62,
      };
    });

    // ─── 3. 3D Particle Systems: Fireflies, Tumbling Petals & Watering Rain ───
    const fireflyCount = 38;
    const fireflyPositions = new Float32Array(fireflyCount * 3);
    const fireflySeeds = Array.from({ length: fireflyCount }, (_, i) => ({
      radius: 0.7 + (i % 8) * 0.22,
      height: 0.3 + (i % 10) * 0.24,
      speed: 0.32 + (i % 5) * 0.11,
      phase: i * 0.85,
    }));
    const fireflyGeo = new THREE.BufferGeometry();
    fireflyGeo.setAttribute("position", new THREE.BufferAttribute(fireflyPositions, 3));
    const fireflyPoints = new THREE.Points(
      fireflyGeo,
      new THREE.PointsMaterial({ color: 0xffe46e, size: 0.09, transparent: true, opacity: 0.9 })
    );
    worldGroup.add(fireflyPoints);

    // 28 Tumbling 3D Sakura Blossom Petals
    const petalGroup = new THREE.Group();
    worldGroup.add(petalGroup);
    const petalMat = new THREE.MeshBasicMaterial({
      color: 0xffb8d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const petalGeo = new THREE.PlaneGeometry(0.085, 0.058);
    const petals = Array.from({ length: 28 }, (_, i) => {
      const m = new THREE.Mesh(petalGeo, petalMat);
      m.userData = {
        angle: (i / 28) * Math.PI * 2,
        radius: 0.55 + (i % 7) * 0.24,
        y: 0.35 + (i % 9) * 0.28,
        fallSpeed: 0.26 + (i % 4) * 0.07,
        spinSpeed: 1.5 + (i % 3) * 0.45,
      };
      petalGroup.add(m);
      return m;
    });

    // 26 3D Watering Rain Droplets
    const waterGroup = new THREE.Group();
    worldGroup.add(waterGroup);
    const dropGeo = new THREE.ConeGeometry(0.032, 0.12, 7);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x90d8ff,
      emissive: 0x3b9eff,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.9,
    });
    const waterDrops = Array.from({ length: 26 }, (_, i) => {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.visible = false;
      m.userData = {
        x: Math.cos(i * 1.9) * (0.25 + (i % 4) * 0.2),
        z: Math.sin(i * 1.9) * (0.25 + (i % 4) * 0.2),
        progress: i / 26,
      };
      waterGroup.add(m);
      return m;
    });

    // ─── Interactive 360° Orbit + Scroll Zoom ─────────────────────────────────
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetYaw = 0.3;
    let currentYaw = 0.3;
    let targetPitch = 0.08;
    let currentPitch = 0.08;

    resetViewRef.current = () => {
      targetYaw = 0.3;
      targetPitch = 0.08;
      zoomTargetRef.current = 5.35;
    };

    const onPointerDown = (e) => {
      dragging = true;
      setIsDragging(true);
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetYaw += dx * 0.011;
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.005, -0.2, 0.36);
    };

    const onPointerUp = () => {
      if (dragging) {
        dragging = false;
        setIsDragging(false);
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      zoomTargetRef.current = THREE.MathUtils.clamp(
        zoomTargetRef.current + e.deltaY * 0.003,
        3.6,
        7.2
      );
    };

    const domElem = renderer.domElement;
    domElem.addEventListener("pointerdown", onPointerDown);
    domElem.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 440;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // ─── 60fps Animation Loop ─────────────────────────────────────────────────
    let animId = null;
    const clock = new THREE.Clock();
    let displayedGrowth = growthTargetRef.current;
    let waterAnimClock = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      displayedGrowth = THREE.MathUtils.lerp(
        displayedGrowth,
        growthTargetRef.current,
        Math.min(1, dt * 3.0)
      );
      const gNorm = displayedGrowth / 100;

      // Smooth orbit + zoom interpolation
      if (!dragging) targetYaw += dt * 0.16;
      currentYaw = THREE.MathUtils.lerp(currentYaw, targetYaw, Math.min(1, dt * 7));
      currentPitch = THREE.MathUtils.lerp(currentPitch, targetPitch, Math.min(1, dt * 7));
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, zoomTargetRef.current, Math.min(1, dt * 6));

      worldGroup.rotation.y = currentYaw;
      worldGroup.rotation.x = currentPitch;
      worldGroup.position.y = -0.38 + Math.sin(elapsed * 1.25) * 0.045;

      // Flickering lantern warmth
      lanternLight.intensity = 1.45 + Math.sin(elapsed * 5.4) * 0.22 + Math.cos(elapsed * 8.1) * 0.1;

      // Hanging vines & swaying grass tufts
      hangingVines.forEach((vMesh) => {
        vMesh.rotation.z = Math.sin(elapsed * 1.6 + vMesh.userData.phase) * 0.09;
      });
      for (let g = 0; g < grassCount; g++) {
        const gs = grassSeeds[g];
        grassDummy.position.set(gs.gx, 0.08, gs.gz);
        grassDummy.scale.set(gs.sc, gs.sc, gs.sc);
        grassDummy.rotation.set(
          Math.sin(elapsed * 2.2 + gs.phase) * 0.12,
          gs.rotY,
          Math.cos(elapsed * 1.9 + gs.phase) * 0.08
        );
        grassDummy.updateMatrix();
        grassInst.setMatrixAt(g, grassDummy.matrix);
      }
      grassInst.instanceMatrix.needsUpdate = true;

      // Orbiting satellite rocks
      satelliteRocks.forEach((sat) => {
        const { baseAngle, dist, yOffset, speed } = sat.userData;
        const a = baseAngle + elapsed * speed;
        sat.position.set(
          Math.cos(a) * dist,
          yOffset + Math.sin(elapsed * 1.7 + baseAngle) * 0.075,
          Math.sin(a) * dist
        );
        sat.rotation.x = elapsed * 0.45;
        sat.rotation.y = elapsed * 0.38;
      });

      // 1) Seedling Sprout (0% -> smoothly hands off to woody trunk by 25%)
      const sproutFactor = THREE.MathUtils.clamp(1 - (gNorm - 0.13) / 0.13, 0, 1);
      const sScale = sproutFactor * (0.76 + Math.min(0.42, gNorm * 2.4));
      sproutGroup.visible = sScale > 0.01;
      sproutGroup.scale.setScalar(Math.max(0.001, sScale));
      sproutGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.06;
      leftCotyledon.rotation.z = 0.36 + Math.sin(elapsed * 2.5) * 0.08;
      rightCotyledon.rotation.z = -0.36 - Math.sin(elapsed * 2.5) * 0.08;

      // 2) Woody Trunk & Roots (10% -> 100%)
      const woodyProgress = THREE.MathUtils.clamp((gNorm - 0.08) / 0.88, 0, 1);
      woodyGroup.visible = woodyProgress > 0.005;
      const trunkXZ = THREE.MathUtils.lerp(0.24, 1.0, Math.pow(woodyProgress, 0.72));
      const trunkY = THREE.MathUtils.lerp(0.26, 1.0, Math.pow(woodyProgress, 0.65));
      woodyGroup.scale.set(trunkXZ, trunkY, trunkXZ);
      woodyGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.014;

      // 3) Recursive Branches + Volumetric Nano Banana Leaf & Sakura Canopies
      const bloomProgress = THREE.MathUtils.clamp((gNorm - 0.76) / 0.21, 0, 1);
      sakuraCardMat.opacity = bloomProgress;
      crownBloomLight.intensity = bloomProgress * 1.85;

      branchNodes.forEach((node) => {
        const { spec, bGroup, canopyHolder, sakuraClusterGroup, fruitMesh, phase } = node;
        const localBranch = THREE.MathUtils.clamp((gNorm - spec.appearAt) / 0.22, 0, 1);
        bGroup.visible = localBranch > 0.01;
        if (bGroup.visible) {
          const eased = 1 - Math.pow(1 - localBranch, 2.3);
          bGroup.scale.setScalar(Math.max(0.001, eased));
          // Harmonic breeze rustling each Nano Banana canopy cluster
          canopyHolder.rotation.z = Math.sin(elapsed * 1.8 + phase) * 0.06;
          canopyHolder.rotation.x = Math.cos(elapsed * 1.45 + phase) * 0.045;

          sakuraClusterGroup.visible = bloomProgress > 0.02;
          sakuraClusterGroup.scale.setScalar(Math.max(0.001, 0.7 + bloomProgress * 0.36));

          if (fruitMesh) {
            const fruitScale = THREE.MathUtils.clamp((gNorm - 0.86) / 0.12, 0, 1);
            fruitMesh.visible = fruitScale > 0.02;
            fruitMesh.scale.setScalar(Math.max(0.001, fruitScale));
          }
        }
      });

      // 4) 3D Orbiting Golden Fireflies
      const fAttr = fireflyGeo.attributes.position;
      for (let i = 0; i < fireflyCount; i++) {
        const s = fireflySeeds[i];
        const a = elapsed * s.speed + s.phase;
        const r = s.radius * (0.65 + gNorm * 0.48);
        fAttr.setXYZ(
          i,
          Math.cos(a) * r,
          s.height * (0.45 + gNorm * 0.65) + Math.sin(elapsed * 1.8 + s.phase) * 0.14,
          Math.sin(a) * r
        );
      }
      fAttr.needsUpdate = true;

      // 5) Falling 3D Sakura Petals
      petalGroup.visible = bloomProgress > 0.1;
      if (petalGroup.visible) {
        petalMat.opacity = bloomProgress * 0.92;
        petals.forEach((p) => {
          p.userData.y -= dt * p.userData.fallSpeed;
          p.userData.angle += dt * 0.42;
          if (p.userData.y < 0.05) p.userData.y = 2.45;
          p.position.set(
            Math.cos(p.userData.angle) * p.userData.radius,
            p.userData.y,
            Math.sin(p.userData.angle) * p.userData.radius
          );
          p.rotation.x += dt * p.userData.spinSpeed;
          p.rotation.y += dt * p.userData.spinSpeed * 0.75;
        });
      }

      // 6) Watering Shower, Soil Ripple & Rising Nourishment Glow
      if (wateringRef.current) {
        waterAnimClock += dt * 2.1;
        const ripProgress = waterAnimClock % 1;
        rippleMesh.scale.setScalar(1 + ripProgress * 3.4);
        rippleMat.opacity = (1 - ripProgress) * 0.88;
        waterPulseLight.intensity = 1.9;
        waterPulseLight.position.y = 0.25 + ripProgress * 2.1;

        waterDrops.forEach((drop) => {
          drop.visible = true;
          drop.userData.progress = (drop.userData.progress + dt * 1.9) % 1;
          drop.position.set(
            drop.userData.x,
            THREE.MathUtils.lerp(2.6, 0.14, drop.userData.progress),
            drop.userData.z
          );
        });
      } else {
        rippleMat.opacity = THREE.MathUtils.lerp(rippleMat.opacity, 0, dt * 6);
        waterPulseLight.intensity = THREE.MathUtils.lerp(waterPulseLight.intensity, 0, dt * 5);
        waterDrops.forEach((drop) => {
          drop.visible = false;
        });
      }

      const targetLookY = THREE.MathUtils.lerp(0.48, 1.08, gNorm);
      camera.lookAt(0, targetLookY, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (animId) cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      domElem.removeEventListener("pointerdown", onPointerDown);
      domElem.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      barkTex.dispose();
      mossTex.dispose();
      leafSpriteTex.dispose();
      sakuraSpriteTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full aspect-square select-none overflow-hidden">
      <div
        ref={mountRef}
        aria-label={`Interactive 3D ${stageLabel} tree`}
        className={`w-full h-full ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
      />

      {/* Interactive 3D Camera Controls */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => handleZoom(-0.55)}
          title="Zoom in"
          className="p-1.5 rounded-lg bg-white/90 hover:bg-white border-2 border-[#131126] shadow-[2px_2px_0_#131126] text-[#131126] transition"
        >
          <ZoomIn size={13} />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(0.55)}
          title="Zoom out"
          className="p-1.5 rounded-lg bg-white/90 hover:bg-white border-2 border-[#131126] shadow-[2px_2px_0_#131126] text-[#131126] transition"
        >
          <ZoomOut size={13} />
        </button>
        <button
          type="button"
          onClick={() => resetViewRef.current?.()}
          title="Reset 3D camera view"
          className="p-1.5 rounded-lg bg-white/90 hover:bg-white border-2 border-[#131126] shadow-[2px_2px_0_#131126] text-[#131126] transition"
        >
          <Compass size={13} />
        </button>
      </div>

      {/* Subtle 360° Drag Hint Pill */}
      <div className="absolute bottom-3 right-3 z-10 pointer-events-none px-2.5 py-1 rounded-lg bg-white/90 border-2 border-[#131126] shadow-[2px_2px_0_#131126] flex items-center gap-1.5 font-retro-mono font-bold text-[10px] text-[#131126]">
        <Rotate3d size={13} className="text-[#6847FF]" />
        <span>Drag to Rotate 3D</span>
      </div>
    </div>
  );
};

export default GrowingTree3DCanvas;
