import * as THREE from 'three';
import { sfx } from './audio.js';
import { BIOMES, LEVELS, buildLevelLayout } from './levels.js';
import { ParticleSystem } from './particles.js';
import { Player } from './player.js';
import { TrapManager } from './traps.js';
import { COURSE, buildWorldForLevel } from './world.js';

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const titleOverlay = document.getElementById('title-overlay');
const levelsOverlay = document.getElementById('levels-overlay');
const victoryOverlay = document.getElementById('victory-overlay');
const deathBanner = document.getElementById('death-banner');
const deathTitle = document.getElementById('death-title');
const deathSub = document.getElementById('death-sub');
const narratorBox = document.getElementById('narrator-box');
const narratorBadge = document.getElementById('narrator-badge');
const narratorText = document.getElementById('narrator-text');
const controlsHint = document.getElementById('controls-hint');

const touchControls = document.getElementById('touch-controls');
const joyZone = document.getElementById('joy-zone');
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');
const btnTouchJump = document.getElementById('btn-touch-jump');

const hudLevel = document.getElementById('hud-level');
const hudDeaths = document.getElementById('hud-deaths');
const hudTimer = document.getElementById('hud-timer');
const hudCp = document.getElementById('hud-cp');
const hudLevelName = document.getElementById('hud-level-name');
const hudProgressTrack = document.getElementById('hud-progress-track');
const hudProgressFill = document.getElementById('hud-progress-fill');
const campaignProgressEl = document.getElementById('campaign-progress');
const levelsListEl = document.getElementById('levels-list');

const winEyebrow = document.getElementById('win-eyebrow');
const winTitle = document.getElementById('win-title');
const winTimeEl = document.getElementById('win-time');
const winDeathsEl = document.getElementById('win-deaths');
const winGradeEl = document.getElementById('win-grade');
const victoryQuipsEl = document.getElementById('victory-quips');

const btnPlay = document.getElementById('btn-play');
const btnOpenLevels = document.getElementById('btn-open-levels');
const btnCloseLevels = document.getElementById('btn-close-levels');
const btnUnlockAll = document.getElementById('btn-unlock-all');
const btnHudLevels = document.getElementById('btn-hud-levels');
const btnNextLevel = document.getElementById('btn-next-level');
const btnPlayAgain = document.getElementById('btn-play-again');
const btnWinLevels = document.getElementById('btn-win-levels');
const btnMute = document.getElementById('btn-mute');
const btnRestartCp = document.getElementById('btn-restart-cp');
const btnResetRun = document.getElementById('btn-reset-run');

// --- Save / Campaign Persistence ---
const STORAGE_KEY = 'commute_hates_you_campaign_v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel || 1)),
        unlockAll: Boolean(parsed.unlockAll),
        records: parsed.records || {},
      };
    }
  } catch {}
  return { unlockedLevel: 1, unlockAll: false, records: {} };
}

let saveData = loadSave();

function persistSave() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  } catch {}
}

function gradeRank(g) {
  return { 'S+': 5, S: 4, A: 3, B: 2, C: 1 }[g] || 0;
}

function computeGrade(totalDeaths) {
  if (totalDeaths === 0) return 'S+';
  if (totalDeaths <= 3) return 'S';
  if (totalDeaths <= 8) return 'A';
  if (totalDeaths <= 15) return 'B';
  return 'C';
}

function formatTime(sec) {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

// --- Three.js Renderer & Scene ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#87ceeb');
scene.fog = new THREE.Fog('#b8e2f8', 42, 130);

let isPortrait = window.innerHeight > window.innerWidth;
const camera = new THREE.PerspectiveCamera(
  isPortrait ? 68 : 58,
  window.innerWidth / window.innerHeight,
  0.1,
  240
);

const hemi = new THREE.HemisphereLight('#e0f2fe', '#6cc551', 0.85);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fffbeb', 1.45);
sun.position.set(22, 34, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 110;
sun.shadow.camera.left = -28;
sun.shadow.camera.right = 28;
sun.shadow.camera.top = 28;
sun.shadow.camera.bottom = -28;
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);

const particles = new ParticleSystem(scene);
const player = new Player(scene, particles);

// --- Runtime State ---
let currentLevelId = saveData.unlockedLevel;
let currentLayout = null;
let world = null;
let traps = null;

let gameState = 'title'; // 'title' | 'playing' | 'dead' | 'victory'
let prevStateBeforeModal = 'title';
let deaths = 0;
let runTime = 0;
let deathRespawnTimer = 0;
let hitStopTimer = 0;
let shakeIntensity = 0;
let narratorTimer = 0;
let hasMovedOnce = false;

let checkpointPos = new THREE.Vector3(0, 0, COURSE.START_Z);
let checkpointIndex = 0;
let checkpointLabel = 'Start';

let cameraYaw = 0;
let isDragging = false;
let lastPointerX = 0;
const camTarget = new THREE.Vector3(0, 1.6, 0);
const camCurrentPos = new THREE.Vector3(0, 5.5, 9.5);

function showNarrator(msg, duration = 4.2) {
  narratorText.textContent = msg;
  narratorBox.classList.add('visible');
  narratorTimer = duration;
}

function applyBiomeAtmosphere(biome) {
  scene.background = new THREE.Color(biome.sky);
  scene.fog = new THREE.Fog(biome.fog, biome.night ? 32 : 42, biome.night ? 105 : 135);
  hemi.color.set(biome.hemiSky);
  hemi.groundColor.set(biome.hemiGround);
  hemi.intensity = biome.night ? 0.7 : 0.88;
  sun.color.set(biome.sunColor);
  sun.intensity = biome.sunIntensity;
  document.body.style.background = biome.sky;
  narratorBadge.textContent = `DAY ${currentLevelId}`;
}

function updateProgressMarkers(layout) {
  hudProgressTrack.querySelectorAll('.progress-marker').forEach((el) => el.remove());
  for (const mod of layout.placed) {
    if (mod.type === 'checkpoint') {
      const pct = Math.max(2, Math.min(96, (-mod.zMid / Math.abs(layout.finishZ)) * 100));
      const mk = document.createElement('div');
      mk.className = 'progress-marker';
      mk.style.left = `${pct.toFixed(1)}%`;
      hudProgressTrack.appendChild(mk);
    }
  }
}

function loadLevel(levelId, enterPlay = false) {
  const def = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
  currentLevelId = def.id;

  // Clean up previous level geometry & traps
  if (world) world.dispose();
  if (traps) traps.dispose();
  particles.clear();

  currentLayout = buildLevelLayout(def);
  applyBiomeAtmosphere(currentLayout.biome);

  world = buildWorldForLevel(scene, currentLayout);
  traps = new TrapManager(scene, particles, currentLayout, {
    onKill(title, quip) {
      if (gameState !== 'playing') return;
      gameState = 'dead';
      deaths += 1;
      hudDeaths.textContent = String(deaths);
      deathTitle.textContent = title;
      deathBanner.classList.remove('hidden');
      showNarrator(quip, 4.5);
      hitStopTimer = 0.075;
      deathRespawnTimer = 1.25;
    },
    onCheckpoint(idx, pos, label, quip) {
      if (idx <= checkpointIndex) return;
      checkpointIndex = idx;
      checkpointPos.copy(pos);
      checkpointLabel = label;
      hudCp.textContent = label;
      showNarrator(quip, 4.5);
    },
    onNarrate(msg) {
      showNarrator(msg, 3.6);
    },
    onShake(amount) {
      shakeIntensity = Math.max(shakeIntensity, amount);
    },
    onVictory() {
      handleLevelVictory();
    },
  });

  player.minZ = currentLayout.endZ - 8;
  deaths = 0;
  runTime = 0;
  checkpointIndex = 0;
  checkpointPos.set(0, 0, COURSE.START_Z);
  checkpointLabel = 'Start';
  cameraYaw = 0;

  hudLevel.textContent = `LVL ${def.id}/${LEVELS.length}`;
  hudLevelName.textContent = def.name;
  hudDeaths.textContent = '0';
  hudTimer.textContent = '00:00.0';
  hudCp.textContent = checkpointLabel;
  hudProgressFill.style.width = '0%';
  updateProgressMarkers(currentLayout);

  player.respawn(checkpointPos);
  camCurrentPos.set(0, 5.5, 9.5);
  camTarget.set(0, 1.6, -2);

  if (enterPlay) {
    sfx.init();
    titleOverlay.classList.add('hidden');
    levelsOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
    deathBanner.classList.add('hidden');
    hud.classList.remove('hidden');
    gameState = 'playing';
    showNarrator(def.introQuip, 4.8);
  }
}

function handleLevelVictory() {
  resetJoystick();
  gameState = 'victory';
  deathBanner.classList.add('hidden');
  hud.classList.add('hidden');
  victoryOverlay.classList.remove('hidden');

  const grade = computeGrade(deaths);
  const prevRec = saveData.records[currentLevelId];
  saveData.records[currentLevelId] = {
    bestTime: prevRec ? Math.min(prevRec.bestTime, runTime) : runTime,
    fewestDeaths: prevRec ? Math.min(prevRec.fewestDeaths, deaths) : deaths,
    bestGrade:
      prevRec && gradeRank(prevRec.bestGrade) > gradeRank(grade) ? prevRec.bestGrade : grade,
  };
  if (currentLevelId < LEVELS.length && saveData.unlockedLevel <= currentLevelId) {
    saveData.unlockedLevel = currentLevelId + 1;
  }
  persistSave();
  refreshTitleSummary();

  const isFinal = currentLevelId >= LEVELS.length;
  winEyebrow.textContent = isFinal
    ? '🏆 ALL 30 LEVELS CONQUERED!'
    : `🚌 LEVEL ${currentLevelId} / ${LEVELS.length} CLEARED`;
  winTitle.textContent = isFinal ? 'COMMUTE CHAMPION!' : 'YOU CAUGHT THE BUS!';
  winTimeEl.textContent = formatTime(runTime);
  winDeathsEl.textContent = String(deaths);
  winGradeEl.textContent = grade;

  let quip = 'Your tie is crooked, but you made it!';
  if (isFinal) {
    quip = 'You survived all 30 days of pure municipal malice! You’ve earned permanent Work-From-Home!';
  } else if (deaths === 0) {
    quip = 'ZERO DEATHS?! The city council is calling an emergency meeting.';
  } else if (deaths <= 3) {
    quip = 'Only a couple minor concussions. Employee of the Month material.';
  } else if (deaths <= 8) {
    quip = 'You smell like fire hydrant water, yet here you are!';
  } else {
    quip = 'The bus driver waited purely for the comedy value.';
  }
  victoryQuipsEl.textContent = quip;

  if (isFinal) {
    btnNextLevel.textContent = 'START OVER FROM LEVEL 1 ↻';
  } else {
    const nextDef = LEVELS[currentLevelId];
    btnNextLevel.textContent = `NEXT: LEVEL ${nextDef.id} — ${nextDef.name.toUpperCase()} →`;
  }
}

function respawnAtCheckpoint() {
  gameState = 'playing';
  deathBanner.classList.add('hidden');
  traps.resetTraps();
  player.respawn(checkpointPos);
  cameraYaw = 0;
}

function refreshTitleSummary() {
  const clearedCount = Object.keys(saveData.records).length;
  const nextLvl = LEVELS.find((l) => l.id === saveData.unlockedLevel) || LEVELS[0];
  btnPlay.textContent =
    clearedCount === 0
      ? `START LEVEL 1: ${LEVELS[0].name.toUpperCase()} →`
      : `CONTINUE LEVEL ${nextLvl.id}: ${nextLvl.name.toUpperCase()} →`;

  campaignProgressEl.textContent = `🚌 Campaign Progress: ${clearedCount} / ${LEVELS.length} Levels Cleared`;
}

function renderLevelSelect() {
  btnUnlockAll.classList.toggle('active', saveData.unlockAll);
  btnUnlockAll.textContent = saveData.unlockAll ? '✅ All 30 Unlocked' : '🔓 Unlock All 30';

  levelsListEl.innerHTML = '';
  const biomeOrder = ['suburbia', 'downtown', 'construction', 'rain', 'neon', 'spite'];

  for (const bKey of biomeOrder) {
    const biome = BIOMES[bKey];
    const chapterLevels = LEVELS.filter((l) => l.biome === bKey);

    const section = document.createElement('div');
    section.className = 'chapter-section';

    const head = document.createElement('div');
    head.className = 'chapter-head';
    head.innerHTML = `<span class="chapter-dot" style="background:${biome.badgeColor}"></span><h3 class="chapter-title">${biome.chapterName}</h3>`;
    section.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'chapter-grid';

    for (const lvl of chapterLevels) {
      const unlocked = saveData.unlockAll || lvl.id <= saveData.unlockedLevel;
      const rec = saveData.records[lvl.id];

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'level-tile';
      if (!unlocked) tile.classList.add('locked');
      if (rec) tile.classList.add('cleared');
      if (lvl.id === currentLevelId && gameState !== 'title') tile.classList.add('current');
      tile.disabled = !unlocked;

      const bossIcon = lvl.boss ? ' 👑' : '';
      const badge = rec
        ? `<span class="tile-grade">${rec.bestGrade}</span>`
        : unlocked
          ? ''
          : '<span>🔒</span>';

      const meta = rec
        ? `⏱ ${formatTime(rec.bestTime)} • 💀 ${rec.fewestDeaths}`
        : unlocked
          ? lvl.boss
            ? 'Chapter Boss'
            : 'Ready to walk'
          : 'Locked';

      tile.innerHTML = `
        <div class="tile-top"><span>LVL ${lvl.id}${bossIcon}</span>${badge}</div>
        <div class="tile-name">${lvl.name}</div>
        <div class="tile-meta">${meta}</div>
      `;

      if (unlocked) {
        tile.addEventListener('click', () => {
          loadLevel(lvl.id, true);
        });
      }
      grid.appendChild(tile);
    }

    section.appendChild(grid);
    levelsListEl.appendChild(section);
  }
}

function openLevelSelect() {
  resetJoystick();
  prevStateBeforeModal = gameState;
  renderLevelSelect();
  titleOverlay.classList.add('hidden');
  victoryOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  levelsOverlay.classList.remove('hidden');
}

function closeLevelSelect() {
  levelsOverlay.classList.add('hidden');
  if (prevStateBeforeModal === 'title') {
    titleOverlay.classList.remove('hidden');
  } else if (prevStateBeforeModal === 'victory') {
    victoryOverlay.classList.remove('hidden');
  } else {
    hud.classList.remove('hidden');
  }
}

// --- Input (Keyboard + Multi-Touch Virtual Joystick & Jump) ---
const input = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  camLeft: false,
  camRight: false,
  joyX: 0,
  joyZ: 0,
};

let touchModeEnabled = false;
function enableTouchMode() {
  if (touchModeEnabled) return;
  touchModeEnabled = true;
  document.body.classList.add('is-touch');
  touchControls.classList.remove('hidden');
  if (deathSub) deathSub.textContent = 'Tap JUMP or here to try again';
}

const initialTouchDetected =
  window.matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0 ||
  new URLSearchParams(window.location.search).get('touch') === '1';

if (initialTouchDetected) {
  enableTouchMode();
}

// Unlock Web Audio on first touch / pointer interaction (iOS Safari)
window.addEventListener(
  'pointerdown',
  (e) => {
    sfx.init();
    if (e.pointerType === 'touch') {
      enableTouchMode();
    }
  },
  { passive: true }
);

// Virtual Analog Joystick (left thumb)
let joyPointerId = null;
let joyCenterX = 0;
let joyCenterY = 0;

function updateJoystickFromPoint(clientX, clientY) {
  const maxR = Math.max(36, joyBase.clientWidth * 0.38);
  const dx = clientX - joyCenterX;
  const dy = clientY - joyCenterY;
  const dist = Math.hypot(dx, dy);
  const clamped = Math.min(dist, maxR);
  const angle = Math.atan2(dy, dx);
  const nx = dist > 0 ? Math.cos(angle) * (clamped / maxR) : 0;
  const ny = dist > 0 ? Math.sin(angle) * (clamped / maxR) : 0;

  input.joyX = nx;
  input.joyZ = ny;
  hasMovedOnce = true;

  joyKnob.style.transform = `translate3d(${(nx * maxR).toFixed(1)}px, ${(ny * maxR).toFixed(1)}px, 0)`;
  joyBase.classList.toggle('sprinting', Math.hypot(nx, ny) >= 0.85);
}

function resetJoystick() {
  joyPointerId = null;
  input.joyX = 0;
  input.joyZ = 0;
  joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
  joyBase.classList.remove('sprinting');
}

joyZone.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  enableTouchMode();
  if (joyPointerId !== null) return;
  joyPointerId = e.pointerId;
  joyZone.setPointerCapture(e.pointerId);
  const rect = joyBase.getBoundingClientRect();
  joyCenterX = rect.left + rect.width * 0.5;
  joyCenterY = rect.top + rect.height * 0.5;
  updateJoystickFromPoint(e.clientX, e.clientY);
});

joyZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  e.preventDefault();
  updateJoystickFromPoint(e.clientX, e.clientY);
});

joyZone.addEventListener('pointerup', (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});
joyZone.addEventListener('pointercancel', (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});

// Touch JUMP button (right thumb — instant response on pointerdown)
btnTouchJump.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  sfx.init();
  btnTouchJump.classList.add('pressed');
  if (gameState === 'dead') {
    respawnAtCheckpoint();
  } else if (gameState === 'playing') {
    player.requestJump();
  }
});
const releaseJumpBtn = () => btnTouchJump.classList.remove('pressed');
btnTouchJump.addEventListener('pointerup', releaseJumpBtn);
btnTouchJump.addEventListener('pointercancel', releaseJumpBtn);
btnTouchJump.addEventListener('pointerleave', releaseJumpBtn);

// Tap Death Banner to instant retry
deathBanner.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (gameState === 'dead') respawnAtCheckpoint();
});

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }

  const levelsOpen = !levelsOverlay.classList.contains('hidden');
  if (e.code === 'Escape' && levelsOpen) {
    closeLevelSelect();
    return;
  }
  if (levelsOpen) return;

  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = true;
      hasMovedOnce = true;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.backward = true;
      hasMovedOnce = true;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = true;
      hasMovedOnce = true;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = true;
      hasMovedOnce = true;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.sprint = true;
      break;
    case 'KeyQ':
      input.camLeft = true;
      break;
    case 'KeyE':
      input.camRight = true;
      break;
    case 'KeyL':
      if (gameState === 'playing' || gameState === 'dead') openLevelSelect();
      break;
    case 'Enter':
      if (gameState === 'victory') {
        const nextId = currentLevelId >= LEVELS.length ? 1 : currentLevelId + 1;
        loadLevel(nextId, true);
      } else if (gameState === 'title') {
        loadLevel(saveData.unlockedLevel, true);
      }
      break;
    case 'Space':
      if (gameState === 'title') {
        loadLevel(saveData.unlockedLevel, true);
      } else if (gameState === 'dead') {
        respawnAtCheckpoint();
      } else if (gameState === 'victory') {
        const nextId = currentLevelId >= LEVELS.length ? 1 : currentLevelId + 1;
        loadLevel(nextId, true);
      } else if (gameState === 'playing') {
        player.requestJump();
      }
      break;
    case 'KeyR':
      if (gameState === 'playing' || gameState === 'dead') {
        respawnAtCheckpoint();
      }
      break;
    case 'KeyM': {
      const muted = sfx.toggleMute();
      btnMute.textContent = muted ? '🔇' : '🔊';
      break;
    }
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = false;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.backward = false;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = false;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = false;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.sprint = false;
      break;
    case 'KeyQ':
      input.camLeft = false;
      break;
    case 'KeyE':
      input.camRight = false;
      break;
  }
});

let dragPointerId = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerId === joyPointerId) return;
  isDragging = true;
  dragPointerId = e.pointerId;
  lastPointerX = e.clientX;
});
window.addEventListener('pointermove', (e) => {
  if (!isDragging || e.pointerId !== dragPointerId || gameState === 'title') return;
  const dx = e.clientX - lastPointerX;
  lastPointerX = e.clientX;
  cameraYaw -= dx * 0.0055;
  cameraYaw = Math.max(-0.85, Math.min(0.85, cameraYaw));
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerId === dragPointerId) {
    isDragging = false;
    dragPointerId = null;
  }
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerId === dragPointerId) {
    isDragging = false;
    dragPointerId = null;
  }
});

// Buttons
btnPlay.addEventListener('click', () => loadLevel(saveData.unlockedLevel, true));
btnOpenLevels.addEventListener('click', openLevelSelect);
btnHudLevels.addEventListener('click', openLevelSelect);
btnWinLevels.addEventListener('click', openLevelSelect);
btnCloseLevels.addEventListener('click', closeLevelSelect);
btnUnlockAll.addEventListener('click', () => {
  saveData.unlockAll = !saveData.unlockAll;
  persistSave();
  renderLevelSelect();
});
btnNextLevel.addEventListener('click', () => {
  const nextId = currentLevelId >= LEVELS.length ? 1 : currentLevelId + 1;
  loadLevel(nextId, true);
});
btnPlayAgain.addEventListener('click', () => loadLevel(currentLevelId, true));
btnMute.addEventListener('click', () => {
  const muted = sfx.toggleMute();
  btnMute.textContent = muted ? '🔇' : '🔊';
});
btnRestartCp.addEventListener('click', () => {
  if (gameState === 'playing' || gameState === 'dead') respawnAtCheckpoint();
});
btnResetRun.addEventListener('click', () => loadLevel(currentLevelId, true));

window.addEventListener('resize', () => {
  isPortrait = window.innerHeight > window.innerWidth;
  camera.fov = isPortrait ? 68 : 58;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Boot Level 1 (or URL-requested level/preview) behind title screen
refreshTitleSummary();
const urlParams = new URLSearchParams(window.location.search);
const queryLevel = parseInt(urlParams.get('level') || '', 10);
const queryPreview = urlParams.get('preview');
const queryZ = parseFloat(urlParams.get('z') || '');

if (queryLevel >= 1 && queryLevel <= LEVELS.length) {
  loadLevel(queryLevel, true);
  if (Number.isFinite(queryZ)) {
    player.pos.set(0, 0, queryZ);
    player._syncMesh();
    camCurrentPos.set(0, 4.6, queryZ + 8.8);
    camTarget.set(0, 1.45, queryZ - 2.2);
  }
} else {
  loadLevel(saveData.unlockedLevel, false);
  if (queryPreview === 'levels') {
    openLevelSelect();
  }
}

// --- Main Loop ---
const clock = new THREE.Clock();

function hasGroundAt(x, z) {
  return world.hasStaticGroundAt(x, z) || traps.hasDynamicGroundAt(x, z);
}

function updateHUD() {
  hudTimer.textContent = formatTime(runTime);
  const progress = Math.max(0, Math.min(1, -player.pos.z / Math.abs(currentLayout.finishZ)));
  hudProgressFill.style.width = `${(progress * 100).toFixed(1)}%`;

  if (hasMovedOnce) {
    controlsHint.classList.add('faded');
  }
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());

  if (hitStopTimer > 0) {
    hitStopTimer -= rawDt;
    renderer.render(scene, camera);
    return;
  }

  const modalPaused = !levelsOverlay.classList.contains('hidden');
  const dt = gameState === 'dead' ? rawDt * 0.65 : rawDt;

  if (world) world.update(dt, player.pos);
  particles.update(dt);

  if (narratorTimer > 0) {
    narratorTimer -= rawDt;
    if (narratorTimer <= 0) {
      narratorBox.classList.remove('visible');
    }
  }

  if (gameState === 'title') {
    const t = performance.now() * 0.00035;
    camera.position.set(Math.sin(t) * 6.5, 5.2, 7.5 + Math.cos(t) * 1.8);
    camera.lookAt(0, 1.5, -14);
    renderer.render(scene, camera);
    return;
  }

  if (!modalPaused) {
    if (gameState === 'playing') {
      runTime += rawDt;

      if (input.camLeft) cameraYaw = Math.min(0.85, cameraYaw + 1.8 * dt);
      if (input.camRight) cameraYaw = Math.max(-0.85, cameraYaw - 1.8 * dt);

      player.update(dt, input, cameraYaw, hasGroundAt, traps.solidBoxes);
      traps.update(dt, player);
      updateHUD();
    } else if (gameState === 'dead') {
      player.update(dt, input, cameraYaw, hasGroundAt, traps.solidBoxes);
      traps.update(dt, player);
      deathRespawnTimer -= rawDt;
      if (deathRespawnTimer <= 0) {
        respawnAtCheckpoint();
      }
    } else if (gameState === 'victory') {
      const t = performance.now() * 0.0012;
      camera.position.set(
        player.pos.x + Math.sin(t) * 8.5,
        5.5,
        player.pos.z + Math.cos(t) * 8.5
      );
      camera.lookAt(player.pos.x + 1.5, 2.0, player.pos.z);
      renderer.render(scene, camera);
      return;
    }
  }

  sun.position.set(player.pos.x + 22, 34, player.pos.z + 18);
  sun.target.position.set(player.pos.x, 0, player.pos.z - 6);
  sun.target.updateMatrixWorld();

  const camDist = isPortrait ? 10.6 : 8.8;
  const camHeight = isPortrait ? 5.2 : 4.6;
  const desiredCamPos = new THREE.Vector3(
    player.pos.x + Math.sin(cameraYaw) * camDist,
    Math.max(1.8, player.pos.y + camHeight),
    player.pos.z + Math.cos(cameraYaw) * camDist
  );
  camCurrentPos.lerp(desiredCamPos, Math.min(1, 8.5 * rawDt));

  const desiredTarget = new THREE.Vector3(
    player.pos.x,
    Math.max(0.5, player.pos.y + 1.45),
    player.pos.z - 2.2
  );
  camTarget.lerp(desiredTarget, Math.min(1, 11 * rawDt));

  if (shakeIntensity > 0.005) {
    shakeIntensity = Math.max(0, shakeIntensity - rawDt * 1.4);
    camera.position.set(
      camCurrentPos.x + (Math.random() - 0.5) * shakeIntensity * 1.4,
      camCurrentPos.y + (Math.random() - 0.5) * shakeIntensity * 1.4,
      camCurrentPos.z + (Math.random() - 0.5) * shakeIntensity * 1.4
    );
  } else {
    camera.position.copy(camCurrentPos);
  }
  camera.lookAt(camTarget);

  renderer.render(scene, camera);
}

animate();
