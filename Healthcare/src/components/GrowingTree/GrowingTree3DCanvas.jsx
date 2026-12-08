import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Rotate3d } from "lucide-react";

/**
 * Builds a tapered organic TubeGeometry along a CatmullRomCurve3 so trunks,
 * roots, and branches have realistic thick bases and slender tips.
 */
function createTaperedTube(points, baseRadius, tipRadius, tubularSegments = 24, radialSegments = 10) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, tubularSegments, 1, radialSegments, false);
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    const radius = THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, 0.78));
    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Perturbs an IcosahedronGeometry slightly to create organic, Ghibli-like
 * 3D foliage cloud clusters rather than rigid mathematical spheres.
 */
function createOrganicFoliageGeo(radius = 0.45, detail = 2, seed = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      1 +
      0.14 * Math.sin(v.x * 5.2 + seed) * Math.cos(v.y * 4.7 + seed * 1.7) +
      0.08 * Math.sin(v.z * 6.1 + seed * 2.3);
    v.multiplyScalar(n);
    // Slightly flatten bottom of each foliage puff for natural canopy layering
    v.y *= v.y < 0 ? 0.78 : 0.94;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

const BRANCH_SPECS = [
  {
    appearAt: 0.16,
    pts: [
      [0.0, 0.72, 0.0],
      [0.28, 0.96, 0.18],
      [0.62, 1.22, 0.34],
      [0.88, 1.42, 0.44],
    ],
    r0: 0.085,
    r1: 0.025,
    foliageScale: 0.92,
  },
  {
    appearAt: 0.2,
    pts: [
      [0.0, 0.84, 0.0],
      [-0.3, 1.08, 0.16],
      [-0.66, 1.34, 0.28],
      [-0.92, 1.54, 0.32],
    ],
    r0: 0.082,
    r1: 0.024,
    foliageScale: 0.96,
  },
  {
    appearAt: 0.32,
    pts: [
      [0.02, 0.98, -0.02],
      [0.18, 1.24, -0.32],
      [0.44, 1.52, -0.64],
      [0.64, 1.72, -0.84],
    ],
    r0: 0.078,
    r1: 0.022,
    foliageScale: 1.0,
  },
  {
    appearAt: 0.38,
    pts: [
      [-0.02, 1.1, -0.02],
      [-0.24, 1.38, -0.28],
      [-0.54, 1.66, -0.56],
      [-0.76, 1.84, -0.72],
    ],
    r0: 0.075,
    r1: 0.022,
    foliageScale: 1.02,
  },
  {
    appearAt: 0.5,
    pts: [
      [0.03, 1.26, 0.02],
      [0.36, 1.58, -0.06],
      [0.72, 1.86, -0.12],
      [0.98, 2.04, -0.14],
    ],
    r0: 0.072,
    r1: 0.02,
    foliageScale: 1.08,
  },
  {
    appearAt: 0.58,
    pts: [
      [-0.03, 1.36, 0.04],
      [-0.34, 1.68, -0.04],
      [-0.68, 1.96, 0.02],
      [-0.9, 2.14, 0.08],
    ],
    r0: 0.07,
    r1: 0.02,
    foliageScale: 1.06,
  },
  {
    appearAt: 0.68,
    pts: [
      [0.02, 1.52, 0.02],
      [0.18, 1.88, 0.22],
      [0.34, 2.18, 0.38],
    ],
    r0: 0.068,
    r1: 0.02,
    foliageScale: 1.12,
  },
  {
    appearAt: 0.74,
    pts: [
      [-0.02, 1.58, -0.02],
      [-0.14, 1.96, -0.18],
      [-0.22, 2.28, -0.26],
    ],
    r0: 0.066,
    r1: 0.02,
    foliageScale: 1.15,
  },
  {
    appearAt: 0.42,
    pts: [
      [0.0, 1.45, 0.0],
      [0.04, 1.88, 0.03],
      [0.0, 2.38, 0.0],
    ],
    r0: 0.08,
    r1: 0.024,
    foliageScale: 1.28,
  },
];

const GrowingTree3DCanvas = ({ growth = 0, watering = false, stageLabel = "Seedling" }) => {
  const mountRef = useRef(null);
  const growthTargetRef = useRef(growth);
  const wateringRef = useRef(watering);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    growthTargetRef.current = Math.max(0, Math.min(100, growth || 0));
  }, [growth]);

  useEffect(() => {
    wateringRef.current = Boolean(watering);
  }, [watering]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;

    // ─── Scene, Camera & Renderer ─────────────────────────────────────────────
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 1.65, 5.55);
    camera.lookAt(0, 0.95, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // ─── Load Nano Banana Textures ────────────────────────────────────────────
    const texLoader = new THREE.TextureLoader();

    const barkTex = texLoader.load("/growing_tree_3d/bark_texture.png");
    barkTex.colorSpace = THREE.SRGBColorSpace;
    barkTex.wrapS = THREE.RepeatWrapping;
    barkTex.wrapT = THREE.RepeatWrapping;
    barkTex.repeat.set(2, 4);

    const mossTex = texLoader.load("/growing_tree_3d/moss_ground.png");
    mossTex.colorSpace = THREE.SRGBColorSpace;
    mossTex.wrapS = THREE.RepeatWrapping;
    mossTex.wrapT = THREE.RepeatWrapping;
    mossTex.repeat.set(2.2, 2.2);

    const leafSpriteTex = texLoader.load("/growing_tree_3d/leaf_cluster.png");
    leafSpriteTex.colorSpace = THREE.SRGBColorSpace;

    const sakuraSpriteTex = texLoader.load("/growing_tree_3d/sakura_cluster.png");
    sakuraSpriteTex.colorSpace = THREE.SRGBColorSpace;

    // ─── Lighting Rig ─────────────────────────────────────────────────────────
    const hemiLight = new THREE.HemisphereLight(0xe6f7ff, 0x3b281c, 1.25);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5dc, 1.55);
    sunLight.position.set(3.6, 6.2, 4.2);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 18;
    const d = 3.2;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xa892ff, 0.72);
    rimLight.position.set(-4.0, 3.0, -3.5);
    scene.add(rimLight);

    const lanternLight = new THREE.PointLight(0xffb84d, 1.4, 4.5, 1.8);
    lanternLight.position.set(1.12, 0.55, 0.58);
    scene.add(lanternLight);

    const crownBloomLight = new THREE.PointLight(0xff9ec4, 0, 5.2, 1.6);
    crownBloomLight.position.set(0, 1.85, 0.2);
    scene.add(crownBloomLight);

    // ─── Root World Group (Interactive 360° Orbit + Floating Bob) ─────────────
    const worldGroup = new THREE.Group();
    worldGroup.position.y = -0.35;
    scene.add(worldGroup);

    // 1. Floating Zen Sanctuary Island Pedestal
    const islandGroup = new THREE.Group();
    worldGroup.add(islandGroup);

    // Sculpted rocky crystal underside
    const rockGeo = new THREE.ConeGeometry(1.62, 1.38, 9);
    const rPos = rockGeo.attributes.position;
    const rv = new THREE.Vector3();
    for (let i = 0; i < rPos.count; i++) {
      rv.fromBufferAttribute(rPos, i);
      if (rv.y < 0.6) {
        const jitter = 1 + 0.1 * Math.sin(rv.x * 4.1 + rv.z * 3.7);
        rv.x *= jitter;
        rv.z *= jitter;
      }
      rPos.setXYZ(i, rv.x, rv.y, rv.z);
    }
    rockGeo.computeVertexNormals();
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x463d52,
      roughness: 0.88,
      metalness: 0.06,
      flatShading: true,
    });
    const rockMesh = new THREE.Mesh(rockGeo, rockMat);
    rockMesh.rotation.x = Math.PI;
    rockMesh.position.y = -0.72;
    islandGroup.add(rockMesh);

    // Mossy top meadow disk textured with Nano Banana moss_ground.png
    const mossGeo = new THREE.CylinderGeometry(1.64, 1.56, 0.24, 32);
    const mossMat = new THREE.MeshStandardMaterial({
      map: mossTex,
      color: 0xcff7e4,
      roughness: 0.82,
      metalness: 0.02,
    });
    const mossMesh = new THREE.Mesh(mossGeo, mossMat);
    mossMesh.position.y = -0.05;
    mossMesh.receiveShadow = true;
    islandGroup.add(mossMesh);

    // Carved stone planter ring around the tree base
    const rimGeo = new THREE.TorusGeometry(0.68, 0.075, 12, 28);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x8e889e,
      roughness: 0.75,
      flatShading: true,
    });
    const rimMesh = new THREE.Mesh(rimGeo, stoneMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.09;
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    islandGroup.add(rimMesh);

    // Rich dark soil mound inside stone ring
    const soilGeo = new THREE.SphereGeometry(0.66, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0x3a2419,
      roughness: 0.95,
    });
    const soilMesh = new THREE.Mesh(soilGeo, soilMat);
    soilMesh.scale.set(1, 0.35, 1);
    soilMesh.position.y = 0.02;
    soilMesh.receiveShadow = true;
    islandGroup.add(soilMesh);

    // Miniature 3D Japanese Stone Lantern (Toro) on the mossy island
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(1.08, 0.07, 0.54);
    lanternGroup.rotation.y = -0.45;
    islandGroup.add(lanternGroup);

    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.08, 6), stoneMat);
    lBase.position.y = 0.04;
    lanternGroup.add(lBase);
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.24, 6), stoneMat);
    lPost.position.y = 0.2;
    lanternGroup.add(lPost);
    const lanternCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffa62b,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    });
    const lCore = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.13), lanternCoreMat);
    lCore.position.y = 0.38;
    lanternGroup.add(lCore);
    const lRoof = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.13, 6), stoneMat);
    lRoof.position.y = 0.51;
    lRoof.castShadow = true;
    lanternGroup.add(lRoof);

    // Orbiting floating satellite pebbles around the island
    const satelliteRocks = [];
    for (let i = 0; i < 4; i++) {
      const satMesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.11 + (i % 2) * 0.05, 0),
        rockMat
      );
      const angle = (i * Math.PI) / 2 + 0.4;
      const dist = 1.95 + (i % 2) * 0.22;
      satMesh.userData = { baseAngle: angle, dist, yOffset: -0.28 - i * 0.12, speed: 0.22 + i * 0.04 };
      islandGroup.add(satMesh);
      satelliteRocks.push(satMesh);
    }

    // Expanding Watering Ripple Ring on the ground
    const rippleGeo = new THREE.RingGeometry(0.25, 0.36, 36);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x6be8b9,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
    rippleMesh.rotation.x = -Math.PI / 2;
    rippleMesh.position.y = 0.12;
    islandGroup.add(rippleMesh);

    // ─── 2. The 3D Growing Tree Rig ───────────────────────────────────────────
    const treeGroup = new THREE.Group();
    treeGroup.position.y = 0.09;
    worldGroup.add(treeGroup);

    // Shared Bark Material (UV-mapped with Nano Banana bark_texture.png)
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      color: 0xd9a982,
      roughness: 0.84,
      metalness: 0.04,
    });

    // A) Tender 3D Seedling Sprout (prominent from 0% to ~22%)
    const sproutGroup = new THREE.Group();
    treeGroup.add(sproutGroup);

    const sproutStemMat = new THREE.MeshStandardMaterial({
      color: 0x52d68a,
      roughness: 0.55,
    });
    const sproutStemGeo = createTaperedTube(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.03, 0.18, 0.01),
        new THREE.Vector3(0.01, 0.38, 0),
      ],
      0.036,
      0.018,
      14,
      8
    );
    const sproutStem = new THREE.Mesh(sproutStemGeo, sproutStemMat);
    sproutStem.castShadow = true;
    sproutGroup.add(sproutStem);

    // Two sculpted 3D seedling leaves
    const leafBladeShape = new THREE.Shape();
    leafBladeShape.moveTo(0, 0);
    leafBladeShape.quadraticCurveTo(0.12, 0.09, 0.24, 0.02);
    leafBladeShape.quadraticCurveTo(0.12, -0.08, 0, 0);
    const leafBladeGeo = new THREE.ExtrudeGeometry(leafBladeShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    const sproutLeafMat = new THREE.MeshStandardMaterial({
      color: 0x6be8b9,
      emissive: 0x1b5e3c,
      emissiveIntensity: 0.2,
      roughness: 0.45,
    });
    const leftCotyledon = new THREE.Mesh(leafBladeGeo, sproutLeafMat);
    leftCotyledon.position.set(0.01, 0.37, 0);
    leftCotyledon.rotation.set(0.25, 0.2, 0.38);
    sproutGroup.add(leftCotyledon);

    const rightCotyledon = new THREE.Mesh(leafBladeGeo, sproutLeafMat);
    rightCotyledon.position.set(0.01, 0.37, 0);
    rightCotyledon.rotation.set(0.25, Math.PI + 0.2, -0.38);
    sproutGroup.add(rightCotyledon);

    // B) Woody 3D Trunk & Surface Roots (scales smoothly from 10% -> 100%)
    const woodyGroup = new THREE.Group();
    treeGroup.add(woodyGroup);

    const trunkGeo = createTaperedTube(
      [
        new THREE.Vector3(0, -0.04, 0),
        new THREE.Vector3(0.05, 0.42, 0.03),
        new THREE.Vector3(-0.04, 0.94, -0.02),
        new THREE.Vector3(0.02, 1.46, 0.02),
        new THREE.Vector3(0, 1.82, 0),
      ],
      0.24,
      0.065,
      30,
      12
    );
    const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    woodyGroup.add(trunkMesh);

    // 5 Flared 3D Surface Roots
    for (let r = 0; r < 5; r++) {
      const ang = (r * Math.PI * 2) / 5 + 0.3;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const rootGeo = createTaperedTube(
        [
          new THREE.Vector3(cos * 0.08, 0.16, sin * 0.08),
          new THREE.Vector3(cos * 0.28, 0.05, sin * 0.28),
          new THREE.Vector3(cos * 0.52, -0.02, sin * 0.52),
        ],
        0.095,
        0.022,
        12,
        8
      );
      const rootMesh = new THREE.Mesh(rootGeo, barkMat);
      rootMesh.castShadow = true;
      woodyGroup.add(rootMesh);
    }

    // C) 3D Branches + Sculpted Foliage Domes + Nano Banana Leaf/Sakura Billboards + Spirit Fruits
    const foliageEmeraldMat = new THREE.MeshStandardMaterial({
      color: 0x4cd995,
      emissive: 0x103b28,
      emissiveIntensity: 0.18,
      roughness: 0.65,
    });

    const foliageMintMat = new THREE.MeshStandardMaterial({
      color: 0x7ef0c4,
      emissive: 0x164a35,
      emissiveIntensity: 0.15,
      roughness: 0.6,
    });

    const blossomMeshMat = new THREE.MeshStandardMaterial({
      color: 0xffb5d0,
      emissive: 0x802448,
      emissiveIntensity: 0.28,
      roughness: 0.52,
      transparent: true,
      opacity: 0,
    });

    const leafCardMat = new THREE.MeshBasicMaterial({
      map: leafSpriteTex,
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    });

    const sakuraCardMat = new THREE.MeshBasicMaterial({
      map: sakuraSpriteTex,
      transparent: true,
      alphaTest: 0.35,
      opacity: 0,
      side: THREE.DoubleSide,
    });

    const fruitMat = new THREE.MeshStandardMaterial({
      color: 0xffcf48,
      emissive: 0xff8c1a,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });

    const branchNodes = BRANCH_SPECS.map((spec, idx) => {
      const bGroup = new THREE.Group();
      const vectors = spec.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      const bGeo = createTaperedTube(vectors, spec.r0, spec.r1, 18, 8);
      const bMesh = new THREE.Mesh(bGeo, barkMat);
      bMesh.castShadow = true;
      bGroup.add(bMesh);

      // Tip foliage holder positioned at the branch endpoint
      const tip = vectors[vectors.length - 1];
      const canopyHolder = new THREE.Group();
      canopyHolder.position.copy(tip);

      // 3D Organic Emerald Cloud Puff
      const mainPuff = new THREE.Mesh(
        createOrganicFoliageGeo(0.42 * spec.foliageScale, 2, idx + 1),
        idx % 2 === 0 ? foliageEmeraldMat : foliageMintMat
      );
      mainPuff.castShadow = true;
      canopyHolder.add(mainPuff);

      // Secondary accent 3D puff
      const subPuff = new THREE.Mesh(
        createOrganicFoliageGeo(0.28 * spec.foliageScale, 2, idx + 11),
        idx % 2 === 0 ? foliageMintMat : foliageEmeraldMat
      );
      subPuff.position.set(0.18, 0.12, 0.14);
      subPuff.castShadow = true;
      canopyHolder.add(subPuff);

      // Sakura Blossom 3D Crown Puff (fades/scales in from 80% -> 100% Full Bloom)
      const sakuraPuff = new THREE.Mesh(
        createOrganicFoliageGeo(0.45 * spec.foliageScale, 2, idx + 25),
        blossomMeshMat
      );
      sakuraPuff.position.set(0, 0.05, 0);
      canopyHolder.add(sakuraPuff);

      // Crossed 3D Foliage Planes textured with Nano Banana leaf_cluster.png
      const cardSize = 0.78 * spec.foliageScale;
      const cardGeo = new THREE.PlaneGeometry(cardSize, cardSize);
      const leafCardA = new THREE.Mesh(cardGeo, leafCardMat);
      leafCardA.position.set(0, 0.06, 0.16);
      leafCardA.rotation.y = idx * 0.7;
      canopyHolder.add(leafCardA);

      const leafCardB = new THREE.Mesh(cardGeo, leafCardMat);
      leafCardB.position.set(0.1, 0.04, -0.12);
      leafCardB.rotation.y = idx * 0.7 + Math.PI * 0.48;
      canopyHolder.add(leafCardB);

      // Crossed 3D Sakura Planes textured with Nano Banana sakura_cluster.png
      const sakuraCard = new THREE.Mesh(
        new THREE.PlaneGeometry(cardSize * 1.06, cardSize * 1.06),
        sakuraCardMat
      );
      sakuraCard.position.set(0, 0.1, 0.22);
      sakuraCard.rotation.y = idx * 0.55 + 0.3;
      canopyHolder.add(sakuraCard);

      // Glowing Golden Spirit Fruit hanging underneath branch canopy in Full Bloom
      const fruitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), fruitMat);
      fruitMesh.position.set(0.08, -0.26 * spec.foliageScale, 0.08);
      fruitMesh.scale.setScalar(0.001);
      canopyHolder.add(fruitMesh);

      bGroup.add(canopyHolder);
      woodyGroup.add(bGroup);

      return {
        spec,
        bGroup,
        canopyHolder,
        sakuraPuff,
        sakuraCard,
        fruitMesh,
        phase: idx * 0.85,
      };
    });

    // ─── 3. 3D Particle Systems: Fireflies, Sakura Petals & Water Rain ────────
    // A) 32 Orbiting Golden 3D Fireflies
    const fireflyCount = 32;
    const fireflyPositions = new Float32Array(fireflyCount * 3);
    const fireflySeeds = Array.from({ length: fireflyCount }, (_, i) => ({
      radius: 0.75 + (i % 7) * 0.22,
      height: 0.35 + (i % 9) * 0.25,
      speed: 0.35 + (i % 5) * 0.12,
      phase: i * 0.9,
    }));
    const fireflyGeo = new THREE.BufferGeometry();
    fireflyGeo.setAttribute("position", new THREE.BufferAttribute(fireflyPositions, 3));
    const fireflyMat = new THREE.PointsMaterial({
      color: 0xffe26a,
      size: 0.085,
      transparent: true,
      opacity: 0.88,
    });
    const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
    worldGroup.add(fireflyPoints);

    // B) 24 Tumbling 3D Cherry Blossom Petals (active when growth >= 75%)
    const petalGroup = new THREE.Group();
    worldGroup.add(petalGroup);
    const petalGeo = new THREE.PlaneGeometry(0.08, 0.055);
    const petalMat = new THREE.MeshBasicMaterial({
      color: 0xffb7d2,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const petals = Array.from({ length: 24 }, (_, i) => {
      const m = new THREE.Mesh(petalGeo, petalMat);
      m.userData = {
        angle: (i / 24) * Math.PI * 2,
        radius: 0.55 + (i % 6) * 0.24,
        y: 0.4 + (i % 8) * 0.32,
        fallSpeed: 0.28 + (i % 4) * 0.07,
        spinSpeed: 1.4 + (i % 3) * 0.5,
      };
      petalGroup.add(m);
      return m;
    });

    // C) 22 3D Water Droplets Shower (triggered when watering === true)
    const waterGroup = new THREE.Group();
    worldGroup.add(waterGroup);
    const dropGeo = new THREE.ConeGeometry(0.032, 0.11, 7);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x90d5ff,
      emissive: 0x3898ff,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.9,
    });
    const waterDrops = Array.from({ length: 22 }, (_, i) => {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.visible = false;
      m.userData = {
        x: (Math.cos(i * 1.7) * 0.75) * ((i % 3) * 0.35 + 0.3),
        z: (Math.sin(i * 1.7) * 0.75) * ((i % 3) * 0.35 + 0.3),
        progress: (i / 22),
      };
      waterGroup.add(m);
      return m;
    });

    // ─── Interactive Pointer Drag-to-Orbit Controls ───────────────────────────
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetYaw = 0.25;
    let currentYaw = 0.25;
    let targetPitch = 0.06;
    let currentPitch = 0.06;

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
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.005, -0.18, 0.32);
    };

    const onPointerUp = () => {
      if (dragging) {
        dragging = false;
        setIsDragging(false);
      }
    };

    const domElem = renderer.domElement;
    domElem.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // ─── Responsive Resize Observer ───────────────────────────────────────────
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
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

      // Smoothly interpolate displayedGrowth -> growthTargetRef.current
      displayedGrowth = THREE.MathUtils.lerp(displayedGrowth, growthTargetRef.current, Math.min(1, dt * 3.2));
      const gNorm = displayedGrowth / 100; // 0.0 -> 1.0

      // Gentle auto-orbit when user isn't dragging
      if (!dragging) {
        targetYaw += dt * 0.18;
      }
      currentYaw = THREE.MathUtils.lerp(currentYaw, targetYaw, Math.min(1, dt * 7));
      currentPitch = THREE.MathUtils.lerp(currentPitch, targetPitch, Math.min(1, dt * 7));

      worldGroup.rotation.y = currentYaw;
      worldGroup.rotation.x = currentPitch;
      // Gentle floating sanctuary island levitation
      worldGroup.position.y = -0.36 + Math.sin(elapsed * 1.35) * 0.045;

      // Flickering lantern warmth
      lanternLight.intensity = 1.35 + Math.sin(elapsed * 5.2) * 0.22 + Math.cos(elapsed * 8.3) * 0.1;

      // Orbiting satellite rocks
      satelliteRocks.forEach((sat) => {
        const { baseAngle, dist, yOffset, speed } = sat.userData;
        const a = baseAngle + elapsed * speed;
        sat.position.set(
          Math.cos(a) * dist,
          yOffset + Math.sin(elapsed * 1.8 + baseAngle) * 0.07,
          Math.sin(a) * dist
        );
        sat.rotation.x = elapsed * 0.5;
        sat.rotation.y = elapsed * 0.4;
      });

      // 1) Seedling Sprout Scaling & Wind Sway (0% -> fades smoothly into trunk by 26%)
      const sproutFactor = THREE.MathUtils.clamp(1 - (gNorm - 0.14) / 0.14, 0, 1);
      const sproutGrowIn = 0.72 + Math.min(0.45, gNorm * 2.5);
      const sScale = sproutFactor * sproutGrowIn;
      sproutGroup.visible = sScale > 0.01;
      sproutGroup.scale.setScalar(Math.max(0.001, sScale));
      sproutGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.06;
      leftCotyledon.rotation.z = 0.38 + Math.sin(elapsed * 2.6) * 0.08;
      rightCotyledon.rotation.z = -0.38 - Math.sin(elapsed * 2.6) * 0.08;

      // 2) Woody 3D Trunk & Roots Scaling (emerges at ~10%, reaches full majesty at 95%)
      const woodyProgress = THREE.MathUtils.clamp((gNorm - 0.08) / 0.88, 0, 1);
      woodyGroup.visible = woodyProgress > 0.005;
      const trunkXZ = THREE.MathUtils.lerp(0.22, 1.0, Math.pow(woodyProgress, 0.75));
      const trunkY = THREE.MathUtils.lerp(0.26, 1.0, Math.pow(woodyProgress, 0.68));
      woodyGroup.scale.set(trunkXZ, trunkY, trunkXZ);
      woodyGroup.rotation.z = Math.sin(elapsed * 1.15) * 0.016;

      // 3) Branch & Foliage Canopy Unfurling + Sakura Full Bloom Morph
      const bloomProgress = THREE.MathUtils.clamp((gNorm - 0.78) / 0.19, 0, 1);
      blossomMeshMat.opacity = bloomProgress * 0.96;
      sakuraCardMat.opacity = bloomProgress;
      crownBloomLight.intensity = bloomProgress * 1.65;

      branchNodes.forEach((node) => {
        const { spec, bGroup, canopyHolder, sakuraPuff, fruitMesh, phase } = node;
        const localBranch = THREE.MathUtils.clamp((gNorm - spec.appearAt) / 0.22, 0, 1);
        bGroup.visible = localBranch > 0.01;
        if (bGroup.visible) {
          const eased = 1 - Math.pow(1 - localBranch, 2.4);
          bGroup.scale.setScalar(Math.max(0.001, eased));
          // Gentle 3D wind rustle on each canopy cluster
          canopyHolder.rotation.z = Math.sin(elapsed * 1.7 + phase) * 0.055;
          canopyHolder.rotation.x = Math.cos(elapsed * 1.4 + phase) * 0.04;

          // Sakura puffs & golden spirit fruits swell at Full Bloom
          sakuraPuff.visible = bloomProgress > 0.02;
          sakuraPuff.scale.setScalar(Math.max(0.001, 0.65 + bloomProgress * 0.42));

          const fruitScale = THREE.MathUtils.clamp((gNorm - 0.88) / 0.1, 0, 1);
          fruitMesh.visible = fruitScale > 0.02;
          fruitMesh.scale.setScalar(Math.max(0.001, fruitScale));
        }
      });

      // 4) 3D Orbiting Golden Fireflies
      const fAttr = fireflyGeo.attributes.position;
      for (let i = 0; i < fireflyCount; i++) {
        const s = fireflySeeds[i];
        const a = elapsed * s.speed + s.phase;
        const r = s.radius * (0.65 + gNorm * 0.45);
        fAttr.setXYZ(
          i,
          Math.cos(a) * r,
          s.height * (0.45 + gNorm * 0.65) + Math.sin(elapsed * 1.9 + s.phase) * 0.14,
          Math.sin(a) * r
        );
      }
      fAttr.needsUpdate = true;

      // 5) Falling 3D Sakura Blossom Petals (visible as tree nears Full Bloom)
      petalGroup.visible = bloomProgress > 0.12;
      if (petalGroup.visible) {
        petalMat.opacity = bloomProgress * 0.9;
        petals.forEach((p) => {
          p.userData.y -= dt * p.userData.fallSpeed;
          p.userData.angle += dt * 0.45;
          if (p.userData.y < 0.05) {
            p.userData.y = 2.35;
          }
          p.position.set(
            Math.cos(p.userData.angle) * p.userData.radius,
            p.userData.y,
            Math.sin(p.userData.angle) * p.userData.radius
          );
          p.rotation.x += dt * p.userData.spinSpeed;
          p.rotation.y += dt * p.userData.spinSpeed * 0.8;
        });
      }

      // 6) Watering Rain Shower & Expanding Soil Ripple Ring
      if (wateringRef.current) {
        waterAnimClock += dt * 2.1;
        const ripProgress = waterAnimClock % 1;
        rippleMesh.scale.setScalar(1 + ripProgress * 3.2);
        rippleMat.opacity = (1 - ripProgress) * 0.85;

        waterDrops.forEach((drop) => {
          drop.visible = true;
          drop.userData.progress = (drop.userData.progress + dt * 1.85) % 1;
          const y = THREE.MathUtils.lerp(2.5, 0.15, drop.userData.progress);
          drop.position.set(drop.userData.x, y, drop.userData.z);
        });
      } else {
        rippleMat.opacity = THREE.MathUtils.lerp(rippleMat.opacity, 0, dt * 6);
        waterDrops.forEach((drop) => {
          drop.visible = false;
        });
      }

      // Smoothly adjust camera framing slightly higher as the 3D tree grows taller
      const targetLookY = THREE.MathUtils.lerp(0.48, 1.05, gNorm);
      camera.lookAt(0, targetLookY, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (animId) cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      domElem.removeEventListener("pointerdown", onPointerDown);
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
      {/* Three.js Interactive 3D Canvas Mount */}
      <div
        ref={mountRef}
        aria-label={`Interactive 3D ${stageLabel} tree`}
        className={`w-full h-full ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
      />

      {/* Subtle 360° Drag Hint Pill */}
      <div className="absolute bottom-3 right-3 z-10 pointer-events-none px-2.5 py-1 rounded-lg bg-white/90 border-2 border-[#131126] shadow-[2px_2px_0_#131126] flex items-center gap-1.5 font-retro-mono font-bold text-[10px] text-[#131126]">
        <Rotate3d size={13} className="text-[#6847FF]" />
        <span>Drag to Rotate 3D</span>
      </div>
    </div>
  );
};

export default GrowingTree3DCanvas;
