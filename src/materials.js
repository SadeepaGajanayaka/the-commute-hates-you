import * as THREE from 'three';

export function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ddd8cc';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle speckles
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(90,85,75,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  // Paver joints
  ctx.strokeStyle = '#bcb5a6';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b4252';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Dashed yellow center line
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(122, 24, 12, 92);
  ctx.fillRect(122, 152, 12, 80);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeCrosswalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b4252';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#f8fafc';
  for (let x = 18; x < 245; x += 48) {
    ctx.fillRect(x, 26, 28, 204);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSignTexture(lines, bg = '#ffd23f', fg = '#1b2234', border = '#1b2234') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = border;
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const count = lines.length;
  lines.forEach((line, idx) => {
    const size = count === 1 ? 56 : count === 2 ? 46 : 36;
    ctx.font = `900 ${size}px -apple-system, BlinkMacSystemFont, sans-serif`;
    const y = (256 / (count + 1)) * (idx + 1);
    ctx.fillText(line, 256, y, 450);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoadSign({
  lines,
  bg = '#ffd23f',
  fg = '#1b2234',
  width = 2.1,
  height = 1.05,
  postHeight = 2.0,
}) {
  const group = new THREE.Group();

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.07, postHeight, 8),
    new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.6, metalness: 0.3 })
  );
  post.position.y = postHeight * 0.5;
  post.castShadow = true;
  group.add(post);

  const tex = makeSignTexture(lines, bg, fg);
  const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  const backMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.7 });

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.08),
    [backMat, backMat, backMat, backMat, frontMat, backMat]
  );
  board.position.y = postHeight + height * 0.42;
  board.castShadow = true;
  board.receiveShadow = true;
  group.add(board);

  return group;
}

export const MAT = {
  grass: new THREE.MeshStandardMaterial({ color: '#6cc551', roughness: 0.92 }),
  grassDark: new THREE.MeshStandardMaterial({ color: '#56b03e', roughness: 0.92 }),
  curb: new THREE.MeshStandardMaterial({ color: '#c8c3b8', roughness: 0.85 }),
  wood: new THREE.MeshStandardMaterial({ color: '#8d5b34', roughness: 0.85 }),
  bark: new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.95 }),
  leafGreen: new THREE.MeshStandardMaterial({ color: '#3ea34d', roughness: 0.85 }),
  leafBright: new THREE.MeshStandardMaterial({ color: '#58b847', roughness: 0.85 }),
  fenceWhite: new THREE.MeshStandardMaterial({ color: '#f7f7f2', roughness: 0.7 }),
  metalDark: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.4 }),
  metalLight: new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4, metalness: 0.5 }),
  red: new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.45 }),
  yellow: new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.45 }),
  orange: new THREE.MeshStandardMaterial({ color: '#ff7b00', roughness: 0.5 }),
  blue: new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }),
  wetCement: new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.25, metalness: 0.1 }),
  water: new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.25,
    roughness: 0.15,
    transparent: true,
    opacity: 0.86,
  }),
};

