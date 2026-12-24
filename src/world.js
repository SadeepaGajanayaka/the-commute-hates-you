import * as THREE from 'three';
import {
  MAT,
  createRoadSign,
  makeCrosswalkTexture,
  makeRoadTexture,
  makeSidewalkTexture,
} from './materials.js';

export const COURSE = {
  LANE_HALF: 4.2,
  START_Z: 0,
};

const SHARED_MATS = new Set(Object.values(MAT));

function disposeObject(obj) {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m || SHARED_MATS.has(m)) continue;
        if (m.map) m.map.dispose();
        if (m.dispose) m.dispose();
      }
    }
  });
}

function makeSidewalkMat(repeatX, repeatZ, tint = '#ffffff') {
  const tex = makeSidewalkTexture();
  tex.repeat.set(Math.max(0.25, repeatX), Math.max(0.25, repeatZ));
  return new THREE.MeshStandardMaterial({
    map: tex,
    color: tint,
    roughness: 0.88,
  });
}

function addBlock(parent, x, y, z, w, h, d, mat, cast = false, receive = true) {
  if (w <= 0.01 || d <= 0.01) return null;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function createHouse(palette) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: palette.wall, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: palette.roof, roughness: 0.8 });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.14,
    roughness: 0.2,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: palette.door, roughness: 0.7 });

  const w = palette.w || 6.5;
  const h = palette.h || 4.8;
  const d = palette.d || 7.2;

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, 2.8, 4), roofMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.position.y = h + 1.38;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 1.25), doorMat);
  door.position.set(w * 0.5 + 0.03, 1.1, 0);
  g.add(door);

  [-2.0, 2.0].forEach((wz) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 1.25), winMat);
    win.position.set(w * 0.5 + 0.03, h * 0.62, wz);
    g.add(win);
  });

  return g;
}

function createTower(wallColor, height, neon = false, neonColor = '#f472b6') {
  const g = new THREE.Group();
  const w = 7.2;
  const d = 8.4;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, height, d),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.75 })
  );
  body.position.y = height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const winMat = new THREE.MeshStandardMaterial({
    color: neon ? '#fef08a' : '#dbeafe',
    emissive: neon ? neonColor : '#60a5fa',
    emissiveIntensity: neon ? 0.85 : 0.25,
    roughness: 0.2,
  });

  const rows = Math.floor((height - 2) / 2.2);
  for (let r = 0; r < rows; r++) {
    const wy = 2.4 + r * 2.2;
    [-2.4, 0, 2.4].forEach((wz) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.3), winMat);
      win.position.set(w * 0.5 + 0.04, wy, wz);
      g.add(win);
    });
  }

  if (neon) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.35, d * 0.85),
      new THREE.MeshStandardMaterial({
        color: neonColor,
        emissive: neonColor,
        emissiveIntensity: 1.4,
      })
    );
    strip.position.set(w * 0.5 + 0.1, height - 0.6, 0);
    g.add(strip);
  }
  return g;
}

function createConstructionRig(height = 10) {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 });

  // Vertical posts
  [
    [-2.4, -2.4],
    [2.4, -2.4],
    [-2.4, 2.4],
    [2.4, 2.4],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, height, 0.38), steelMat);
    post.position.set(px, height * 0.5, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Platforms
  for (let y = 3; y <= height; y += 3.2) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.25, 5.4), darkMat);
    deck.position.y = y;
    deck.castShadow = true;
    g.add(deck);
  }

  // Crane boom arm on top
  const boom = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.5, 0.5), steelMat);
  boom.position.set(2.5, height + 0.5, 0);
  boom.castShadow = true;
  g.add(boom);

  return g;
}

function createCuteTree(scale = 1, leafTint = null) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.4, 7), MAT.bark);
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  g.add(trunk);

  const m1 = leafTint
    ? new THREE.MeshStandardMaterial({ color: leafTint, roughness: 0.85 })
    : MAT.leafGreen;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), m1);
  c1.position.set(0, 3.0, 0);
  c1.castShadow = true;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), leafTint ? m1 : MAT.leafBright);
  c2.position.set(0.55, 3.8, 0.35);
  c2.castShadow = true;
  g.add(c2);

  g.scale.setScalar(scale);
  return g;
}

function createParkedCar(colorHex) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.15 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.3), bodyMat);
  chassis.position.y = 0.68;
  chassis.castShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.78, 2.2), bodyMat);
  cabin.position.set(0, 1.42, -0.2);
  cabin.castShadow = true;
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 1.85), glassMat);
  windshield.position.set(0, 1.44, -0.2);
  g.add(windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-1.05, 0.36, 1.3],
    [1.05, 0.36, 1.3],
    [-1.05, 0.36, -1.3],
    [1.05, 0.36, -1.3],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    g.add(w);
  });
  return g;
}

function createCloud(tint = '#ffffff') {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.95 });
  const puffs = [
    [0, 0, 0, 2.4],
    [2.1, -0.2, 0.2, 1.7],
    [-2.0, -0.3, -0.1, 1.8],
    [0.8, 0.8, -0.2, 1.5],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    m.position.set(x, y, z);
    g.add(m);
  });
  return g;
}

export function buildWorldForLevel(scene, layout) {
  const root = new THREE.Group();
  scene.add(root);

  const { biome, placed, endZ } = layout;
  const tint = biome.sidewalkTint || '#ffffff';
  const staticHoles = [];
  const crosswalkRanges = [];

  const addSidewalkStrip = (zFrom, zTo) => {
    const len = zFrom - zTo;
    if (len <= 0.05) return;
    const zMid = (zFrom + zTo) * 0.5;
    addBlock(root, 0, -0.5, zMid, 8.4, 1.0, len, makeSidewalkMat(3, len * 0.36, tint));
  };

  // Intro runway (+7 to -10)
  addSidewalkStrip(7, -10);

  // Build exact ground geometry per placed module!
  const crossRoadTex = makeRoadTexture();
  crossRoadTex.repeat.set(1, 14);
  crossRoadTex.rotation = Math.PI / 2;
  const crossRoadMat = new THREE.MeshStandardMaterial({ map: crossRoadTex, roughness: 0.88 });
  const cwMat = new THREE.MeshStandardMaterial({ map: makeCrosswalkTexture(), roughness: 0.85 });
  const sewerMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.95, side: THREE.BackSide });
  const voidMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.95 });

  for (const mod of placed) {
    const { zStart, zEnd, zMid } = mod;

    if (mod.type === 'manhole') {
      const holeX = mod.holeSide === 'left' ? -1.8 : 1.8;
      const holeHalfX = 1.45;
      const holeHalfZ = 1.35;
      // Solid before & after hole strip
      addSidewalkStrip(zStart, zMid + holeHalfZ);
      addSidewalkStrip(zMid - holeHalfZ, zEnd);
      // Left & right solid pieces around hole
      const leftW = holeX - holeHalfX - -4.2;
      const rightW = 4.2 - (holeX + holeHalfX);
      if (leftW > 0.05) {
        addBlock(
          root,
          -4.2 + leftW * 0.5,
          -0.5,
          zMid,
          leftW,
          1.0,
          holeHalfZ * 2,
          makeSidewalkMat(leftW * 0.36, 1.0, tint)
        );
      }
      if (rightW > 0.05) {
        addBlock(
          root,
          holeX + holeHalfX + rightW * 0.5,
          -0.5,
          zMid,
          rightW,
          1.0,
          holeHalfZ * 2,
          makeSidewalkMat(rightW * 0.36, 1.0, tint)
        );
      }
      // Dark sewer cylinder shaft
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 7, 16, 1, true), sewerMat);
      shaft.position.set(holeX, -3.55, zMid);
      root.add(shaft);

      staticHoles.push({ type: 'circle', x: holeX, z: zMid, r: 1.38 });
    } else if (mod.type === 'van') {
      const cwHalf = 4.5;
      addSidewalkStrip(zStart, zMid + cwHalf);
      addBlock(root, 0, -0.5, zMid, 8.4, 1.0, cwHalf * 2, cwMat);
      addSidewalkStrip(zMid - cwHalf, zEnd);
      // Cross-street road arms
      addBlock(root, -26, -0.52, zMid, 44, 1.0, 9.4, crossRoadMat);
      addBlock(root, 26, -0.52, zMid, 44, 1.0, 9.4, crossRoadMat);
      crosswalkRanges.push([zMid + cwHalf + 1.5, zMid - cwHalf - 1.5]);
    } else if (mod.type === 'troll_cp') {
      const pitHalfZ = 2.9;
      addSidewalkStrip(zStart, zMid + pitHalfZ);
      addSidewalkStrip(zMid - pitHalfZ, zEnd);
      // Safe narrow ledges on sides (x in [-4.2, -2.35] and [2.35, 4.2])
      addBlock(root, -3.275, -0.5, zMid, 1.85, 1.0, pitHalfZ * 2, makeSidewalkMat(0.7, 2.2, tint));
      addBlock(root, 3.275, -0.5, zMid, 1.85, 1.0, pitHalfZ * 2, makeSidewalkMat(0.7, 2.2, tint));
      // Wet cement basin
      addBlock(root, 0, -2.6, zMid, 4.8, 0.4, pitHalfZ * 2 + 0.2, MAT.wetCement);
      addBlock(root, 0, -1.4, zMid + pitHalfZ + 0.05, 4.8, 2.4, 0.2, MAT.curb);
      addBlock(root, 0, -1.4, zMid - pitHalfZ - 0.05, 4.8, 2.4, 0.2, MAT.curb);

      staticHoles.push({
        type: 'rect',
        minX: -2.35,
        maxX: 2.35,
        minZ: zMid - pitHalfZ,
        maxZ: zMid + pitHalfZ,
      });
    } else if (mod.type === 'pavers_tire') {
      const gridHalfZ = 4.5;
      addSidewalkStrip(zStart, zMid + gridHalfZ);
      addSidewalkStrip(zMid - gridHalfZ, zEnd);
      addBlock(root, 0, -5.5, zMid, 9.0, 0.5, gridHalfZ * 2 + 0.4, voidMat);

      staticHoles.push({
        type: 'rect',
        minX: -4.25,
        maxX: 4.25,
        minZ: zMid - gridHalfZ,
        maxZ: zMid + gridHalfZ,
      });
    } else if (mod.type === 'leafblower') {
      const pitZMax = zStart - 0.5;
      const pitZMin = zStart - 3.5;
      const pitZMid = (pitZMax + pitZMin) * 0.5;
      addSidewalkStrip(zStart, pitZMax);
      addSidewalkStrip(pitZMin, zEnd);
      // Narrow safe curbs beside behind-pit
      addBlock(root, -3.55, -0.5, pitZMid, 1.3, 1.0, 3.0, makeSidewalkMat(0.5, 1.2, tint));
      addBlock(root, 3.55, -0.5, pitZMid, 1.3, 1.0, 3.0, makeSidewalkMat(0.5, 1.2, tint));
      addBlock(root, 0, -4.5, pitZMid, 6.2, 0.5, 3.4, voidMat);

      staticHoles.push({
        type: 'rect',
        minX: -2.9,
        maxX: 2.9,
        minZ: pitZMin,
        maxZ: pitZMax,
      });
    } else {
      addSidewalkStrip(zStart, zEnd);
    }

    // Optional funny roadside sign attached to the module
    if (mod.sign) {
      const signSide = mod.index % 2 === 0 ? -1 : 1;
      const sMesh = createRoadSign({
        lines: mod.sign,
        bg: biome.night ? '#f472b6' : '#fef08a',
        fg: '#1b2234',
      });
      sMesh.position.set(signSide * 4.65, 0, zStart + 1.5);
      sMesh.rotation.y = signSide * -0.22;
      root.add(sMesh);
    }
  }

  // Extra buffer runway past endZ
  addSidewalkStrip(endZ, endZ - 14);
  const worldBackZ = endZ - 14;
  const worldSpan = 10 - worldBackZ;
  const worldMidZ = (10 + worldBackZ) * 0.5;

  // --- Side Curbs (broken cleanly at crosswalks) ---
  const isInCrosswalk = (z) => crosswalkRanges.some(([zA, zB]) => z <= zA && z >= zB);
  for (let z = 6; z > worldBackZ; z -= 4) {
    const zNext = Math.max(worldBackZ, z - 4);
    const mid = (z + zNext) * 0.5;
    if (isInCrosswalk(mid)) continue;
    const segLen = z - zNext;
    addBlock(root, -4.38, -0.35, mid, 0.36, 1.12, segLen, MAT.curb);
    addBlock(root, 4.38, -0.35, mid, 0.36, 1.12, segLen, MAT.curb);
  }

  // --- Left Ground & Right Parallel Road + Far Ground ---
  const grassMat = new THREE.MeshStandardMaterial({ color: biome.grass, roughness: 0.92 });
  const grassDarkMat = new THREE.MeshStandardMaterial({ color: biome.grassDark, roughness: 0.92 });
  const sideRoadTex = makeRoadTexture();
  sideRoadTex.repeat.set(1, Math.ceil(worldSpan / 9));
  const sideRoadMat = new THREE.MeshStandardMaterial({ map: sideRoadTex, roughness: 0.88 });

  // Slightly below crosswalks (-0.64) so cross-street asphalt cleanly stays on top
  addBlock(root, -20, -0.64, worldMidZ, 31, 1.0, worldSpan, grassMat);
  addBlock(root, 10.6, -0.6, worldMidZ, 12, 1.0, worldSpan, sideRoadMat);
  addBlock(root, 28, -0.64, worldMidZ, 23, 1.0, worldSpan, grassDarkMat);

  // Starting house / building behind player
  const startBldg =
    biome.scenery === 'suburbia'
      ? createHouse({ wall: '#fef3c7', roof: '#dc2626', door: '#2563eb', w: 9, h: 5.5, d: 6 })
      : createTower(biome.night ? '#1e293b' : '#cbd5e1', 11, biome.night, '#38bdf8');
  startBldg.rotation.y = -Math.PI * 0.5;
  startBldg.position.set(0, -0.05, 9.6);
  root.add(startBldg);

  // --- Biome-Specific Scenery along the street ---
  const housePalettes = [
    { wall: '#fde68a', roof: '#e11d48', door: '#0ea5e9' },
    { wall: '#bfdbfe', roof: '#334155', door: '#f59e0b' },
    { wall: '#fbcfe8', roof: '#7c3aed', door: '#10b981' },
    { wall: '#d9f99d', roof: '#ea580c', door: '#3b82f6' },
    { wall: '#fed7aa', roof: '#0f766e', door: '#ef4444' },
  ];
  const towerColors = ['#94a3b8', '#64748b', '#cbd5e1', '#7dd3fc', '#a5b4fc'];
  const neonColors = ['#f472b6', '#22d3ee', '#a855f7', '#fbbf24', '#34d399'];

  if (biome.scenery === 'suburbia') {
    for (let z = 3; z > worldBackZ + 6; z -= 2.4) {
      if (isInCrosswalk(z)) continue;
      addBlock(root, -5.2, 0.55, z, 0.14, 1.1, 0.18, MAT.fenceWhite, true);
    }
  } else if (biome.scenery === 'construction') {
    for (let z = 0; z > worldBackZ + 6; z -= 8) {
      if (isInCrosswalk(z)) continue;
      addBlock(root, -5.3, 0.55, z, 0.25, 1.0, 3.2, MAT.orange, true);
    }
  }

  let idx = 0;
  for (let z = -6; z > worldBackZ + 6; z -= 14) {
    idx++;
    if (isInCrosswalk(z)) continue;

    if (biome.scenery === 'suburbia') {
      const hL = createHouse(housePalettes[idx % housePalettes.length]);
      hL.position.set(-11.5, -0.1, z);
      root.add(hL);

      const hR = createHouse(housePalettes[(idx + 2) % housePalettes.length]);
      hR.rotation.y = Math.PI;
      hR.position.set(22.5, -0.1, z - 4);
      root.add(hR);
    } else if (biome.scenery === 'construction') {
      const rigL = createConstructionRig(8 + (idx % 3) * 3);
      rigL.position.set(-11, -0.1, z);
      root.add(rigL);
      const rigR = createConstructionRig(9 + ((idx + 1) % 3) * 3);
      rigR.rotation.y = Math.PI;
      rigR.position.set(22, -0.1, z - 4);
      root.add(rigR);
    } else if (biome.scenery === 'downtown' || biome.scenery === 'neon' || biome.scenery === 'spite') {
      const isNeon = biome.scenery === 'neon' || biome.scenery === 'spite';
      const colL = biome.scenery === 'neon' ? '#1e293b' : biome.scenery === 'spite' ? '#450a0a' : towerColors[idx % towerColors.length];
      const colR = biome.scenery === 'neon' ? '#0f172a' : biome.scenery === 'spite' ? '#7f1d1d' : towerColors[(idx + 2) % towerColors.length];
      const tL = createTower(colL, 9 + (idx % 4) * 3.2, isNeon, neonColors[idx % neonColors.length]);
      tL.position.set(-11.5, -0.1, z);
      root.add(tL);

      const tR = createTower(colR, 10 + ((idx + 1) % 4) * 3.2, isNeon, neonColors[(idx + 2) % neonColors.length]);
      tR.rotation.y = Math.PI;
      tR.position.set(22.5, -0.1, z - 4);
      root.add(tR);
    }
  }

  // Decorative trees & parked cars
  for (let z = -3; z > worldBackZ + 8; z -= 12) {
    if (isInCrosswalk(z)) continue;
    if (biome.scenery === 'suburbia' || biome.scenery === 'spite') {
      const leafTint = biome.scenery === 'spite' ? '#ea580c' : null;
      const tL = createCuteTree(0.95, leafTint);
      tL.position.set(-7.0, -0.1, z);
      root.add(tL);
      const tR = createCuteTree(1.0, leafTint);
      tR.position.set(17.8, -0.1, z - 3);
      root.add(tR);
    }
  }

  const carColors = ['#ef4444', '#3b82f6', '#10b981', '#facc15', '#8b5cf6', '#ec4899'];
  let carIdx = 0;
  for (let z = -15; z > endZ + 18; z -= 22) {
    if (isInCrosswalk(z)) continue;
    const car = createParkedCar(biome.scenery === 'downtown' ? '#facc15' : carColors[carIdx++ % carColors.length]);
    car.position.set(7.1, -0.1, z);
    root.add(car);
  }

  // Drifting clouds
  const clouds = [];
  const cloudTint = biome.night ? '#312e81' : biome.rain ? '#94a3b8' : biome.id === 'construction' ? '#fed7aa' : '#ffffff';
  const cloudCount = Math.min(28, Math.ceil(worldSpan / 11));
  for (let i = 0; i < cloudCount; i++) {
    const c = createCloud(cloudTint);
    c.position.set((Math.random() - 0.5) * 70, 18 + Math.random() * 10, 10 - i * 11);
    c.scale.setScalar(0.8 + Math.random() * 0.9);
    root.add(c);
    clouds.push({ mesh: c, speed: 0.5 + Math.random() * 0.9 });
  }

  // Rain streaks for Rainy Evening chapter!
  let rainGroup = null;
  const rainDrops = [];
  if (biome.rain) {
    rainGroup = new THREE.Group();
    const dropGeo = new THREE.BoxGeometry(0.04, 0.9, 0.04);
    const dropMat = new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.55 });
    for (let i = 0; i < 140; i++) {
      const d = new THREE.Mesh(dropGeo, dropMat);
      d.position.set((Math.random() - 0.5) * 28, Math.random() * 18, (Math.random() - 0.5) * 32);
      rainGroup.add(d);
      rainDrops.push(d);
    }
    root.add(rainGroup);
  }

  return {
    root,
    endZ,
    update(dt, playerPos) {
      for (const c of clouds) {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 42) c.mesh.position.x = -42;
      }
      if (rainGroup && playerPos) {
        rainGroup.position.set(playerPos.x, 0, playerPos.z - 6);
        for (const d of rainDrops) {
          d.position.y -= 28 * dt;
          if (d.position.y < 0) d.position.y = 18;
        }
      }
    },
    hasStaticGroundAt(x, z) {
      if (x < -4.35 || x > 4.35) return false;
      if (z > 6.5 || z < worldBackZ + 1) return false;

      for (const h of staticHoles) {
        if (h.type === 'circle') {
          const dx = x - h.x;
          const dz = z - h.z;
          if (dx * dx + dz * dz < h.r * h.r) return false;
        } else if (h.type === 'rect') {
          if (x >= h.minX && x <= h.maxX && z >= h.minZ && z <= h.maxZ) return false;
        }
      }
      return true;
    },
    dispose() {
      scene.remove(root);
      disposeObject(root);
    },
  };
}
