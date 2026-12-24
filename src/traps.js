import * as THREE from 'three';
import { sfx } from './audio.js';
import { MAT, createRoadSign, makeSidewalkTexture } from './materials.js';

const DEATH_QUIPS = {
  slab: [
    'The sidewalk has filed a restraining order.',
    'That concrete slab has been practicing its uppercut all week.',
    'You stepped on the ONE spicy tile on the block.',
  ],
  hydrant: [
    'Free morning shower! Courtesy of the City Water Dept.',
    'That hydrant was holding that grudge since Tuesday.',
    'Hydrated? Great. Now try jumping or waiting it out.',
  ],
  manhole: [
    'Rule #1: Never trust a bright yellow warning sign.',
    'The sign literally lied to you and you believed it.',
    'Welcome to the Teenage Mutant Commuter Sewers.',
  ],
  mailbox: [
    'Same-day delivery, straight to your forehead.',
    'Priority Mail: 1. Your Face: 0.',
    'Sign here? No need, the box already signed your skull.',
  ],
  streetlight: [
    'Streetlight: 1, Morning Commute: 0.',
    'Lights out. Literally.',
    'You got home-runned by municipal infrastructure.',
  ],
  barrier_gate: [
    'Access DENIED. Violently.',
    'You didn’t have a parking pass for that sidewalk.',
    'Boom-barriered straight back to bed.',
  ],
  van: [
    'The WALK light was merely a suggestion.',
    'Fast-Ex delivers in 30 seconds or you become a pancake.',
    'Look left, look right, still get flattened.',
  ],
  trees: [
    'Trees really DO hate you.',
    'The sign said they loved you. The sign was written by a tree.',
    'Double-tapped by landscaping. Classic.',
  ],
  troll_cp: [
    'Did you REALLY think a shiny golden checkpoint was safe?!',
    'Enjoy your brand-new pair of concrete shoes!',
    'Hint: The curbs on the sides are still solid.',
  ],
  pigeons_bench: [
    'The local pigeon syndicate sends its regards.',
    'Benched by a bench. Embarrassing.',
    'Those birds woke up and chose violence.',
  ],
  pavers_tire: [
    'The city budget did NOT cover mortar for those tiles.',
    'Tired already? Because that tire sure wasn’t.',
    'Hop fast — these pavers have trust issues.',
  ],
  leafblower: [
    'Blown straight back to yesterday.',
    'Duck behind the brick planters or sprint-jump through!',
    'Nature’s hairdryer set to MAXIMUM SPITE.',
  ],
  cones: [
    'The Traffic Cone Gang claims another victim.',
    'Construction zone? More like destruction zone.',
    'Outplayed by hollow orange plastic.',
  ],
  ac_unit: [
    'At least you stayed cool under that awning.',
    'Look down for the ominous shadow next time!',
    '900 BTUs straight to the cranium.',
  ],
  speedbump: [
    'Speed bump? More like launch ramp.',
    'You were clearly exceeding the walking speed limit.',
    'Jump the yellow stripes! They bite.',
  ],
  bus_pole: [
    'SO CLOSE! Clotheslined at the finish line!',
    'The bus driver is laughing in the rearview mirror.',
    'One tiny pole stood between you and employment.',
  ],
  fall: [
    'Gravity called. You answered.',
    'Watch that first step — it’s a doozy.',
    'Into the municipal abyss you go.',
  ],
};

function pickQuip(id, repeatCount) {
  const list = DEATH_QUIPS[id] || DEATH_QUIPS.fall;
  if (repeatCount >= 2) {
    return `${list[repeatCount % list.length]} (Attempt #${repeatCount + 1} here!)`;
  }
  return list[repeatCount % list.length];
}

function makeSolidBox(minX, maxX, minY, maxY, minZ, maxZ) {
  return { minX, maxX, minY, maxY, minZ, maxZ };
}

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

function createBusMesh() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.18,
    roughness: 0.15,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.8 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fde047',
    emissiveIntensity: 0.85,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 8.6), bodyMat);
  body.position.y = 1.9;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.32, 8.64), stripeMat);
  stripe.position.y = 1.35;
  g.add(stripe);

  for (let wz = -2.8; wz <= 2.8; wz += 1.4) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.95, 1.0), glassMat);
    win.position.set(0, 2.38, wz);
    g.add(win);
  }
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.15, 0.14), glassMat);
  frontGlass.position.set(0, 2.4, -4.32);
  g.add(frontGlass);

  [-1.1, 1.1].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.1), lightMat);
    hl.position.set(hx, 1.05, -4.33);
    g.add(hl);
  });

  const wGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.42, 14);
  wGeo.rotateZ(Math.PI / 2);
  [
    [-1.55, 0.55, -2.5],
    [1.55, 0.55, -2.5],
    [-1.55, 0.55, 2.5],
    [1.55, 0.55, 2.5],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(x, y, z);
    w.castShadow = true;
    g.add(w);
  });

  return g;
}

function createVanMesh(dir) {
  const van = new THREE.Group();
  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.3, 2.4),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
  );
  cargo.position.set(0.6, 1.65, 0);
  cargo.castShadow = true;
  van.add(cargo);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.45, 2.45), MAT.red);
  stripe.position.set(0.6, 1.5, 0);
  van.add(stripe);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 2.2), MAT.red);
  cab.position.set(-2.3, 1.4, 0);
  cab.castShadow = true;
  van.add(cab);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.85, 1.9),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.15 })
  );
  glass.position.set(-3.12, 1.68, 0);
  van.add(glass);

  const wGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.35, 12);
  wGeo.rotateX(Math.PI / 2);
  [
    [-2.1, 0.48, 1.15],
    [-2.1, 0.48, -1.15],
    [1.7, 0.48, 1.15],
    [1.7, 0.48, -1.15],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wGeo, MAT.metalDark);
    w.position.set(wx, wy, wz);
    van.add(w);
  });

  // Default cab faces -X (dir === -1). Flip if driving +X (dir === 1).
  if (dir > 0) van.rotation.y = Math.PI;
  return van;
}

export class TrapManager {
  constructor(scene, particles, layout, callbacks) {
    this.scene = scene;
    this.particles = particles;
    this.layout = layout;
    this.speedScale = layout.levelDef.speedScale || 1.0;
    this.cb = callbacks;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.deathCounts = {};
    this.solidBoxes = [];
    this.traps = [];
    this.checkpointCounter = 0;

    this._buildFromLayout();
  }

  _kill(player, trapId, title, launchVel, spinVel) {
    if (player.dead) return;
    const count = this.deathCounts[trapId] || 0;
    this.deathCounts[trapId] = count + 1;
    const quip = pickQuip(trapId, count);
    player.launchDeath(launchVel, spinVel);
    this.particles.burst({
      pos: player.pos.clone().add(new THREE.Vector3(0, 1.0, 0)),
      count: 18,
      colors: [0xffd23f, 0xff595e, 0xffffff],
      speed: 7,
      upSpeed: 6,
      size: 0.24,
      life: 0.75,
    });
    this.cb.onShake(0.45);
    this.cb.onKill(title, quip);
  }

  _buildFromLayout() {
    for (const mod of this.layout.placed) {
      switch (mod.type) {
        case 'slab':
          this._addSlab(mod);
          break;
        case 'hydrant':
          this._addHydrant(mod);
          break;
        case 'manhole':
          this._addManhole(mod);
          break;
        case 'mailbox':
          this._addMailbox(mod);
          break;
        case 'streetlight':
          this._addStreetlight(mod);
          break;
        case 'barrier_gate':
          this._addBarrierGate(mod);
          break;
        case 'van':
          this._addCrosswalkVan(mod);
          break;
        case 'trees':
          this._addAmbushTrees(mod);
          break;
        case 'troll_cp':
          this._addTrollCheckpoint(mod);
          break;
        case 'pigeons_bench':
          this._addBenchPigeons(mod);
          break;
        case 'pavers_tire':
          this._addPaversTire(mod);
          break;
        case 'leafblower':
          this._addLeafBlower(mod);
          break;
        case 'cones':
          this._addTrafficCones(mod);
          break;
        case 'ac_speedbump':
          this._addAcAndSpeedBump(mod);
          break;
        case 'checkpoint':
          this._addCheckpoint(mod);
          break;
        case 'bus_finale':
          this._addRunawayBus(mod);
          break;
      }
    }
  }

  // 1. BETRAYAL SIDEWALK SLAB
  _addSlab(mod) {
    const cx = mod.side === 'left' ? -1.8 : mod.side === 'right' ? 1.8 : 0;
    const zMid = mod.zMid;

    const pivot = new THREE.Group();
    pivot.position.set(cx, 0.01, zMid - 1.3);
    const tex = makeSidewalkTexture();
    const slabMat = new THREE.MeshStandardMaterial({ map: tex, color: '#e7e2d6', roughness: 0.85 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 2.6), slabMat);
    slab.position.set(0, -0.05, 1.3);
    slab.castShadow = true;
    slab.receiveShadow = true;
    pivot.add(slab);

    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 10), MAT.red);
    spring.position.set(0, -0.25, 1.3);
    pivot.add(spring);
    this.root.add(pivot);

    const trap = {
      triggered: false,
      timer: 0,
      reset() {
        this.triggered = false;
        this.timer = 0;
        pivot.rotation.x = 0;
      },
      update: (dt, player) => {
        if (!trap.triggered && !player.dead) {
          if (
            Math.abs(player.pos.x - cx) < 1.75 &&
            player.pos.z < zMid + 1.25 &&
            player.pos.z > zMid - 1.25 &&
            player.pos.y < 0.35
          ) {
            trap.triggered = true;
            sfx.launch();
            this._kill(
              player,
              'slab',
              'CATAPULTED!',
              new THREE.Vector3((Math.random() - 0.5) * 6, 16, 8),
              new THREE.Vector3(12, 5, 9)
            );
          }
        }
        if (trap.triggered) {
          trap.timer += dt;
          pivot.rotation.x = -Math.min(1.25, trap.timer * 9.5);
        }
      },
    };
    this.traps.push(trap);
  }

  // 2. PETTY FIRE HYDRANT (supports left/right and double!)
  _addHydrant(mod) {
    const spawns = mod.double
      ? [
          { side: mod.side === 'left' ? 'left' : 'right', z: mod.zMid + 1.8 },
          { side: mod.side === 'left' ? 'right' : 'left', z: mod.zMid - 2.2 },
        ]
      : [{ side: mod.side === 'left' ? 'left' : 'right', z: mod.zMid }];

    for (const s of spawns) {
      const sign = s.side === 'left' ? -1 : 1; // -1 sits at left curb shooting +X; +1 sits at right curb shooting -X
      const g = new THREE.Group();
      g.position.set(sign * 3.95, 0, s.z);

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.05, 10), MAT.red);
      body.position.y = 0.52;
      body.castShadow = true;
      g.add(body);

      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8), MAT.red);
      dome.position.y = 1.06;
      g.add(dome);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.25, 8), MAT.metalLight);
      nozzle.rotation.z = Math.PI / 2;
      nozzle.position.set(-sign * 0.32, 0.72, 0);
      g.add(nozzle);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 8), MAT.metalDark);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(-sign * 0.46, 0.72, 0);
      g.add(cap);

      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 8.2, 10), MAT.water);
      jet.rotation.z = Math.PI / 2;
      jet.position.set(-sign * 4.4, 0.72, 0);
      jet.visible = false;
      g.add(jet);

      this.root.add(g);

      const trap = {
        state: 'idle',
        timer: 0,
        capVel: new THREE.Vector3(),
        reset() {
          this.state = 'idle';
          this.timer = 0;
          jet.visible = false;
          jet.scale.set(1, 1, 1);
          cap.position.set(-sign * 0.46, 0.72, 0);
          cap.visible = true;
        },
        update: (dt, player) => {
          if (trap.state === 'idle' && !player.dead && player.pos.z <= s.z + 1.4 && player.pos.z >= s.z - 2.0) {
            trap.state = 'active';
            trap.timer = 0;
            jet.visible = true;
            sfx.waterJet();
            this.cb.onShake(0.18);
            trap.capVel.set(-sign * 18, 4, (Math.random() - 0.5) * 3);
          }
          if (trap.state === 'active') {
            trap.timer += dt;
            cap.position.addScaledVector(trap.capVel, dt);
            trap.capVel.y -= 18 * dt;
            if (cap.position.y < -2) cap.visible = false;

            const pulse = 0.85 + Math.sin(trap.timer * 42) * 0.2;
            jet.scale.set(pulse, 1, pulse);

            if (Math.random() < 0.6) {
              this.particles.spawnDirectional({
                pos: new THREE.Vector3(sign * 3.4, 0.75, s.z),
                dir: new THREE.Vector3(-sign, 0.12, 0),
                count: 2,
                color: 0x7dd3fc,
                speed: 13,
                size: 0.2,
                life: 0.4,
              });
            }

            if (!player.dead && Math.abs(player.pos.z - s.z) < 0.72 && player.pos.y < 1.1) {
              sfx.bonk();
              this._kill(
                player,
                'hydrant',
                'POWER WASHED!',
                new THREE.Vector3(-sign * 17, 7, 2),
                new THREE.Vector3(4, 14, sign * 16)
              );
            }

            if (trap.timer > 1.65) {
              trap.state = 'spent';
              jet.visible = false;
            }
          }
        },
      };
      this.traps.push(trap);
    }
  }

  // 3. LYING MANHOLE + FAKE PUDDLE
  _addManhole(mod) {
    const holeX = mod.holeSide === 'left' ? -1.8 : 1.8;
    const puddleX = -holeX;
    const zMid = mod.zMid;

    const fakePuddle = new THREE.Mesh(
      new THREE.CircleGeometry(1.35, 16),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.15, metalness: 0.2 })
    );
    fakePuddle.rotation.x = -Math.PI / 2;
    fakePuddle.position.set(puddleX, 0.015, zMid);
    this.root.add(fakePuddle);

    const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.12, 18), MAT.metalDark);
    lid.position.set(holeX, -0.02, zMid);
    lid.castShadow = true;
    lid.receiveShadow = true;
    this.root.add(lid);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.08, 8, 22), MAT.metalLight);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(holeX, 0.02, zMid);
    this.root.add(rim);

    const trap = {
      open: false,
      lidVel: new THREE.Vector3(),
      reset() {
        this.open = false;
        lid.position.set(holeX, -0.02, zMid);
        lid.rotation.set(0, 0, 0);
        this.lidVel.set(0, 0, 0);
      },
      hasGroundAt(x, z) {
        if (this.open) return false;
        const dx = x - holeX;
        const dz = z - zMid;
        return dx * dx + dz * dz < 1.42 * 1.42;
      },
      update: (dt, player) => {
        if (!trap.open && !player.dead && player.pos.z <= zMid + 2.6 && player.pos.z >= zMid - 2.5) {
          trap.open = true;
          trap.lidVel.set(holeX > 0 ? 3.2 : -3.2, 14.5, -2.5);
          sfx.steamPop();
          this.cb.onShake(0.25);
          this.particles.burst({
            pos: new THREE.Vector3(holeX, 0.2, zMid),
            count: 20,
            color: 0xf1f5f9,
            speed: 4,
            upSpeed: 9,
            size: 0.4,
            life: 0.9,
            gravity: 4,
            shape: 'sphere',
          });
        }
        if (trap.open) {
          trap.lidVel.y -= 24 * dt;
          lid.position.addScaledVector(trap.lidVel, dt);
          lid.rotation.x += 7 * dt;
          lid.rotation.z += 5 * dt;
          if (lid.position.y < 0.06 && Math.abs(lid.position.x) > 3.5) {
            lid.position.y = 0.06;
            trap.lidVel.multiplyScalar(0.3);
            trap.lidVel.y = Math.abs(trap.lidVel.y) * 0.35;
          }
          if (!player.dead && player.pos.y < -1.1) {
            const dx = player.pos.x - holeX;
            const dz = player.pos.z - zMid;
            if (dx * dx + dz * dz < 1.8 * 1.8) {
              sfx.fallWhistle();
              this._kill(
                player,
                'manhole',
                'DOWN THE HATCH!',
                new THREE.Vector3(0, -4, 0),
                new THREE.Vector3(6, 12, 4)
              );
            }
          }
        }
      },
    };
    this.traps.push(trap);
  }

  // 4. HOMICIDAL MAILBOX (supports left/right and double crossfire!)
  _addMailbox(mod) {
    const spawns = mod.double
      ? [
          { side: mod.side === 'right' ? 'right' : 'left', z: mod.zMid + 1.8 },
          { side: mod.side === 'right' ? 'left' : 'right', z: mod.zMid - 2.0 },
        ]
      : [{ side: mod.side === 'right' ? 'right' : 'left', z: mod.zMid }];

    for (const s of spawns) {
      const sign = s.side === 'left' ? -1 : 1; // -1 on left firing +X
      const g = new THREE.Group();
      g.position.set(sign * 3.85, 0, s.z);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.35, 0.85), MAT.blue);
      box.position.y = 0.72;
      box.castShadow = true;
      g.add(box);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.85, 12), MAT.blue);
      top.rotation.x = Math.PI / 2;
      top.position.y = 1.4;
      top.castShadow = true;
      g.add(top);

      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.65), MAT.metalLight);
      flap.position.set(-sign * 0.45, 1.15, 0);
      g.add(flap);
      this.root.add(g);

      const parcel = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.65, 0.85),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.75 })
      );
      const tape = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.14, 0.88),
        new THREE.MeshStandardMaterial({ color: '#fef3c7' })
      );
      parcel.add(tape);
      parcel.castShadow = true;
      parcel.visible = false;
      this.root.add(parcel);

      const trap = {
        fired: false,
        active: false,
        vel: new THREE.Vector3(),
        reset() {
          this.fired = false;
          this.active = false;
          parcel.visible = false;
          flap.rotation.z = 0;
        },
        update: (dt, player) => {
          if (!trap.fired && !player.dead && player.pos.z <= s.z + 2.2 && player.pos.z >= s.z - 2.0) {
            trap.fired = true;
            trap.active = true;
            flap.rotation.z = sign * 1.2;
            parcel.visible = true;
            parcel.position.set(sign * 3.2, 1.15, s.z);
            const dz = Math.max(-2.2, Math.min(2.2, player.pos.z - s.z));
            trap.vel.set(-sign * 16.5 * Math.min(1.25, this.speedScale), 0.8, dz * 2.1);
            sfx.launch();
            this.particles.burst({
              pos: new THREE.Vector3(sign * 3.3, 1.15, s.z),
              count: 8,
              color: 0xffffff,
              speed: 4,
              upSpeed: 3,
              size: 0.16,
              life: 0.4,
            });
          }
          if (trap.active) {
            parcel.position.addScaledVector(trap.vel, dt);
            parcel.rotation.y += 9 * dt;
            parcel.rotation.x += 5 * dt;
            if (Math.abs(parcel.position.x) > 16) {
              trap.active = false;
              parcel.visible = false;
            }
            if (!player.dead) {
              const dx = player.pos.x - parcel.position.x;
              const dz = player.pos.z - parcel.position.z;
              const dy = player.pos.y + 0.85 - parcel.position.y;
              if (Math.hypot(dx, dz) < 0.92 && Math.abs(dy) < 0.85) {
                sfx.bonk();
                this._kill(
                  player,
                  'mailbox',
                  'SPECIAL DELIVERY!',
                  new THREE.Vector3(-sign * 16, 8, 2),
                  new THREE.Vector3(10, 12, sign * 14)
                );
              }
            }
          }
        },
      };
      this.traps.push(trap);
    }
  }

  // 5. BASEBALL-BAT STREETLIGHT
  _addStreetlight(mod) {
    const sign = mod.side === 'left' ? -1 : 1; // +1 right curb falls left (+Z rot); -1 left curb falls right (-Z rot)
    const zPos = mod.zMid;

    const pivot = new THREE.Group();
    pivot.position.set(sign * 4.1, 0, zPos);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.6, 10), MAT.metalDark);
    pole.position.y = 3.8;
    pole.castShadow = true;
    pivot.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.14), MAT.metalDark);
    arm.position.set(-sign * 0.65, 7.5, 0);
    pivot.add(arm);

    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 0.7 })
    );
    lamp.position.set(-sign * 1.25, 7.3, 0);
    pivot.add(lamp);
    this.root.add(pivot);

    const trap = {
      state: 'idle',
      angle: 0,
      slammed: false,
      reset() {
        this.state = 'idle';
        this.angle = 0;
        this.slammed = false;
        pivot.rotation.z = 0;
      },
      update: (dt, player) => {
        if (trap.state === 'idle' && !player.dead && player.pos.z <= zPos + 2.5 && player.pos.z >= zPos - 2.0) {
          trap.state = 'falling';
          sfx.treeCrack();
        }
        if (trap.state === 'falling') {
          const spd = Math.min(1.3, this.speedScale);
          trap.angle += dt * (2.6 + trap.angle * 3.8) * spd;
          if (trap.angle >= Math.PI / 2 - 0.04) {
            trap.angle = Math.PI / 2 - 0.04;
            trap.state = 'down';
            if (!trap.slammed) {
              trap.slammed = true;
              sfx.bonk();
              this.cb.onShake(0.35);
              this.particles.burst({
                pos: new THREE.Vector3(0, 0.25, zPos),
                count: 16,
                color: 0xfde047,
                speed: 6,
                upSpeed: 4,
                size: 0.2,
                life: 0.55,
              });
            }
          }
          pivot.rotation.z = sign * trap.angle;

          if (
            !player.dead &&
            trap.angle > 1.05 &&
            trap.angle < 1.56 &&
            Math.abs(player.pos.z - zPos) < 0.95 &&
            player.pos.y < 1.8
          ) {
            sfx.bonk();
            this._kill(
              player,
              'streetlight',
              'LIGHTS OUT!',
              new THREE.Vector3(-sign * 8, 10, 6),
              new THREE.Vector3(14, 4, sign * 15)
            );
          }
        }
      },
    };
    this.traps.push(trap);
  }

  // NEW! PARKING BARRIER GATE (swings down fast & bounces!)
  _addBarrierGate(mod) {
    const sign = mod.side === 'left' ? -1 : 1;
    const zPos = mod.zMid;

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.9), MAT.yellow);
    base.position.set(sign * 4.0, 0.68, zPos);
    base.castShadow = true;
    this.root.add(base);

    const pivot = new THREE.Group();
    pivot.position.set(sign * 3.8, 1.15, zPos);

    // Red-and-white striped boom arm (starts raised upright, slams flat across sidewalk!)
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.95, 0.18),
        i % 2 === 0 ? MAT.red : MAT.fenceWhite
      );
      seg.position.y = 0.5 + i * 0.95;
      seg.castShadow = true;
      pivot.add(seg);
    }
    this.root.add(pivot);

    const trap = {
      state: 'idle',
      angle: 0,
      reset() {
        this.state = 'idle';
        this.angle = 0;
        pivot.rotation.z = 0;
      },
      update: (dt, player) => {
        if (trap.state === 'idle' && !player.dead && player.pos.z <= zPos + 2.8 && player.pos.z >= zPos - 1.5) {
          trap.state = 'slamming';
          sfx.launch();
        }
        if (trap.state === 'slamming') {
          trap.angle += dt * 7.5 * Math.min(1.3, this.speedScale);
          if (trap.angle >= Math.PI / 2) {
            trap.angle = Math.PI / 2;
            trap.state = 'down';
            sfx.bonk();
            this.cb.onShake(0.28);
          }
          pivot.rotation.z = sign * trap.angle;
        }
        // Lethal both while slamming AND if you run into the closed gate without jumping over it!
        if (
          !player.dead &&
          trap.angle > 1.15 &&
          Math.abs(player.pos.z - zPos) < 0.55 &&
          player.pos.y < 1.35
        ) {
          sfx.bonk();
          this._kill(
            player,
            'barrier_gate',
            'ACCESS DENIED!',
            new THREE.Vector3(-sign * 6, 9, 11),
            new THREE.Vector3(14, 6, sign * 12)
          );
        }
      },
    };
    this.traps.push(trap);
  }

  // 6. IMPATIENT CROSSWALK & SPEEDING DELIVERY VAN (supports doubleVan!)
  _addCrosswalkVan(mod) {
    const zMid = mod.zMid;
    const dir = mod.dir || -1; // -1 drives +X -> -X; +1 drives -X -> +X

    const postGroup = new THREE.Group();
    postGroup.position.set(4.5, 0, zMid + 4.0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8), MAT.metalDark);
    pole.position.y = 1.6;
    postGroup.add(pole);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.45), MAT.metalDark);
    box.position.y = 3.2;
    postGroup.add(box);
    const signalMat = new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#22c55e',
      emissiveIntensity: 0.9,
    });
    const signalFace = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.08), signalMat);
    signalFace.position.set(0, 3.2, 0.24);
    postGroup.add(signalFace);
    this.root.add(postGroup);

    const vans = [
      { mesh: createVanMesh(dir), dir, z: mod.doubleVan ? zMid + 1.5 : zMid, startX: -dir * 27, delay: 0 },
    ];
    if (mod.doubleVan) {
      vans.push({
        mesh: createVanMesh(-dir),
        dir: -dir,
        z: zMid - 1.7,
        startX: dir * 32,
        delay: 0.45,
      });
    }
    vans.forEach((v) => {
      v.mesh.position.set(v.startX, 0, v.z);
      this.root.add(v.mesh);
    });

    const trap = {
      state: 'idle',
      timer: 0,
      reset() {
        this.state = 'idle';
        this.timer = 0;
        signalMat.color.set('#22c55e');
        signalMat.emissive.set('#22c55e');
        vans.forEach((v) => v.mesh.position.set(v.startX, 0, v.z));
      },
      update: (dt, player) => {
        if (trap.state === 'idle' && !player.dead && player.pos.z <= zMid + 3.4 && player.pos.z >= zMid - 3.4) {
          trap.state = 'charging';
          trap.timer = 0;
          signalMat.color.set('#ef4444');
          signalMat.emissive.set('#ef4444');
          sfx.honk();
          this.cb.onNarrate(mod.doubleVan ? 'DOUBLE EXPRESS CROSSWALK!!' : 'WALK light revoked! Good luck!');
        }
        if (trap.state === 'charging') {
          trap.timer += dt;
          const speed = 27 * Math.min(1.25, this.speedScale);
          for (const v of vans) {
            if (trap.timer < v.delay) continue;
            v.mesh.position.x += v.dir * speed * dt;
            if (
              !player.dead &&
              Math.abs(player.pos.x - v.mesh.position.x) < 3.0 &&
              Math.abs(player.pos.z - v.z) < 1.45 &&
              player.pos.y < 2.6
            ) {
              sfx.bonk();
              this._kill(
                player,
                'van',
                'ISEKAI’D!',
                new THREE.Vector3(v.dir * 22, 11, -3),
                new THREE.Vector3(16, 12, -v.dir * 18)
              );
            }
          }
        }
      },
    };
    this.traps.push(trap);
  }

  // 7. AMBUSH PINE TREES ("Trees Hate You" Homage — 2 or 3 trees!)
  _addAmbushTrees(mod) {
    const count = mod.count || 2;
    const makePine = () => {
      const p = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.2, 8), MAT.bark);
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      p.add(trunk);
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.55 - i * 0.32, 2.4, 7),
          i % 2 === 0 ? MAT.leafGreen : MAT.leafBright
        );
        cone.position.y = 2.6 + i * 1.4;
        cone.castShadow = true;
        p.add(cone);
      }
      return p;
    };

    const step = mod.length / (count + 0.5);
    for (let i = 0; i < count; i++) {
      const dirSign = i % 2 === 0 ? -1 : 1; // -1 on left falls right
      const zPos = mod.zStart - 2.2 - i * step;
      const tree = makePine();
      tree.position.set(dirSign * 4.5, 0, zPos);
      this.root.add(tree);

      const t = {
        state: 'idle',
        angle: 0,
        reset() {
          this.state = 'idle';
          this.angle = 0;
          tree.rotation.z = 0;
        },
        update: (dt, player) => {
          if (t.state === 'idle' && !player.dead && player.pos.z <= zPos + 2.4 && player.pos.z >= zPos - 2.0) {
            t.state = 'falling';
            sfx.treeCrack();
          }
          if (t.state === 'falling') {
            t.angle += dt * (2.2 + t.angle * 3.5) * Math.min(1.3, this.speedScale);
            if (t.angle >= Math.PI / 2 - 0.08) {
              t.angle = Math.PI / 2 - 0.08;
              t.state = 'down';
              sfx.bonk();
              this.cb.onShake(0.32);
              this.particles.burst({
                pos: new THREE.Vector3(0, 0.5, zPos),
                count: 18,
                colors: [0x3ea34d, 0x58b847, 0x6b4423],
                speed: 6,
                upSpeed: 5,
                size: 0.25,
                life: 0.75,
              });
            }
            tree.rotation.z = dirSign * t.angle;

            if (
              !player.dead &&
              t.angle > 0.95 &&
              t.angle < 1.5 &&
              Math.abs(player.pos.z - zPos) < 1.25 &&
              player.pos.y < 2.2
            ) {
              sfx.bonk();
              this._kill(
                player,
                'trees',
                'TIMBER!!',
                new THREE.Vector3(-dirSign * 10, 9, 5),
                new THREE.Vector3(12, 8, -dirSign * 16)
              );
            }
          }
        },
      };
      this.traps.push(t);
    }
  }

  // 8. TROLL CHECKPOINT + WET CEMENT PIT
  _addTrollCheckpoint(mod) {
    const zMid = mod.zMid;
    const tex = makeSidewalkTexture();
    tex.repeat.set(1.8, 2.2);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(4.7, 0.24, 5.8),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
    );
    deck.position.set(0, -0.12, zMid);
    deck.receiveShadow = true;
    this.root.add(deck);

    const arch = new THREE.Group();
    arch.position.set(0, 0, zMid);
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#eab308',
      emissiveIntensity: 0.28,
      metalness: 0.4,
      roughness: 0.3,
    });
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 10), goldMat);
    pL.position.set(-2.0, 1.8, 0);
    const pR = pL.clone();
    pR.position.x = 2.0;
    arch.add(pL, pR);

    const sign = createRoadSign({
      lines: ['★ CHECKPOINT ★', 'STEP HERE!'],
      bg: '#fde047',
      fg: '#1b2234',
      width: 4.2,
      height: 1.1,
      postHeight: 0.01,
    });
    sign.position.set(0, 3.2, 0);
    arch.add(sign);
    this.root.add(arch);

    const trap = {
      sprung: false,
      deckVelY: 0,
      reset() {
        this.sprung = false;
        this.deckVelY = 0;
        deck.position.set(0, -0.12, zMid);
        deck.rotation.set(0, 0, 0);
        deck.visible = true;
        arch.position.set(0, 0, zMid);
        arch.rotation.set(0, 0, 0);
      },
      hasGroundAt(x, z) {
        if (this.sprung) return false;
        return z <= zMid + 2.9 && z >= zMid - 2.9 && Math.abs(x) < 2.35;
      },
      update: (dt, player) => {
        if (!trap.sprung && !player.dead && player.pos.z <= zMid + 3.3 && player.pos.z >= zMid - 3.0) {
          trap.sprung = true;
          sfx.trollBuzz();
          this.cb.onNarrate('SIKE! That checkpoint just quit its job!');
          this.particles.burst({
            pos: new THREE.Vector3(0, 0.2, zMid),
            count: 20,
            color: 0x9ca3af,
            speed: 5,
            upSpeed: 4,
            size: 0.26,
            life: 0.7,
          });
        }
        if (trap.sprung) {
          if (arch.position.x > -11) {
            arch.position.x -= 22 * dt;
            arch.rotation.z += 2.5 * dt;
          }
          if (deck.visible) {
            trap.deckVelY -= 26 * dt;
            deck.position.y += trap.deckVelY * dt;
            deck.rotation.x += 1.6 * dt;
            if (deck.position.y < -3.2) deck.visible = false;
          }
          if (
            !player.dead &&
            player.pos.z <= zMid + 3.0 &&
            player.pos.z >= zMid - 3.0 &&
            Math.abs(player.pos.x) < 2.4 &&
            player.pos.y < -1.0
          ) {
            sfx.fallWhistle();
            this._kill(
              player,
              'troll_cp',
              'WET CEMENTED!',
              new THREE.Vector3(0, -3, 0),
              new THREE.Vector3(4, 8, 6)
            );
          }
        }
      },
    };
    this.traps.push(trap);
  }

  // 9. SLIDING PARK BENCH & ANGRY PIGEONS
  _addBenchPigeons(mod) {
    const zMid = mod.zMid;
    const sign = mod.benchSide === 'right' ? 1 : -1;

    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.85), MAT.wood);
    seat.position.y = 0.62;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 0.14), MAT.wood);
    back.position.set(0, 1.05, -0.36);
    back.castShadow = true;
    bench.add(back);
    [-1.1, 1.1].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.78), MAT.metalDark);
      leg.position.set(lx, 0.31, 0);
      bench.add(leg);
    });
    bench.position.set(sign * 2.9, 0, zMid);
    this.root.add(bench);

    const xs = mod.extraPigeons ? [-2.7, -1.0, 0.8, 2.6] : [-2.0, 0, 2.0];
    const pigeons = [];
    const pigeonMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.7 });
    xs.forEach((px, idx) => {
      const pg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), pigeonMat);
      body.scale.set(0.85, 0.85, 1.25);
      body.castShadow = true;
      pg.add(body);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.35), MAT.metalLight);
      wingL.position.set(-0.45, 0.08, 0);
      const wingR = wingL.clone();
      wingR.position.x = 0.45;
      pg.add(wingL, wingR);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 6), MAT.orange);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.05, 0.48);
      pg.add(beak);
      pg.position.set(px, 0.35, zMid - 5.0);
      this.root.add(pg);
      pigeons.push({ mesh: pg, wingL, wingR, baseX: px, offset: idx * 0.2 });
    });

    const trap = {
      active: false,
      timer: 0,
      reset() {
        this.active = false;
        this.timer = 0;
        bench.position.set(sign * 2.9, 0, zMid);
        pigeons.forEach((p) => {
          p.mesh.position.set(p.baseX, 0.35, zMid - 5.0);
          p.mesh.visible = true;
        });
      },
      update: (dt, player) => {
        if (!trap.active && !player.dead && player.pos.z <= zMid + 3.0 && player.pos.z >= zMid - 5.0) {
          trap.active = true;
          trap.timer = 0;
          sfx.pigeonSquawk();
          this.cb.onNarrate('INCOMING PIGEON AIRSTRIKE!');
        }
        if (trap.active) {
          trap.timer += dt;
          const targetX = -sign * 0.2;
          if (sign < 0 && bench.position.x < targetX) {
            bench.position.x = Math.min(targetX, bench.position.x + 15 * dt);
          } else if (sign > 0 && bench.position.x > targetX) {
            bench.position.x = Math.max(targetX, bench.position.x - 15 * dt);
          }

          if (
            !player.dead &&
            Math.abs(player.pos.x - bench.position.x) < 1.55 &&
            Math.abs(player.pos.z - bench.position.z) < 0.65 &&
            player.pos.y < 1.15
          ) {
            sfx.bonk();
            this._kill(
              player,
              'pigeons_bench',
              'BENCHED!',
              new THREE.Vector3(-sign * 10, 9, 6),
              new THREE.Vector3(12, 8, sign * 12)
            );
          }

          const pSpeed = 14.5 * Math.min(1.25, this.speedScale);
          pigeons.forEach((p) => {
            const t = trap.timer - p.offset;
            if (t < 0) return;
            const flap = Math.sin(t * 26) * 0.7;
            p.wingL.rotation.z = flap;
            p.wingR.rotation.z = -flap;
            p.mesh.position.z = zMid - 5.0 + t * pSpeed;
            p.mesh.position.y = 1.05 + Math.abs(Math.sin(t * 6)) * 0.5;
            if (p.mesh.position.z > zMid + 10) p.mesh.visible = false;

            if (p.mesh.visible && !player.dead) {
              const dist = Math.hypot(
                player.pos.x - p.mesh.position.x,
                player.pos.z - p.mesh.position.z
              );
              if (dist < 0.72 && Math.abs(player.pos.y + 0.9 - p.mesh.position.y) < 0.9) {
                sfx.pigeonSquawk();
                sfx.bonk();
                this._kill(
                  player,
                  'pigeons_bench',
                  'PECKED!',
                  new THREE.Vector3((Math.random() - 0.5) * 8, 9, 10),
                  new THREE.Vector3(14, 10, 8)
                );
              }
            }
          });
        }
      },
    };
    this.traps.push(trap);
  }

  // 10. SINKHOLE PAVER GRID + RUNAWAY TIRE(S)
  _addPaversTire(mod) {
    const zMid = mod.zMid;
    const tiles = [];
    const cols = [-2.8, 0, 2.8];
    const rows = [zMid + 3.0, zMid, zMid - 3.0];
    const baseTex = makeSidewalkTexture();

    for (const cx of cols) {
      for (const cz of rows) {
        const mat = new THREE.MeshStandardMaterial({ map: baseTex, color: '#e5e0d4', roughness: 0.85 });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.28, 2.88), mat);
        mesh.position.set(cx, -0.14, cz);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.root.add(mesh);
        tiles.push({ mesh, mat, cx, cz, state: 'solid', timer: 0, velY: 0 });
      }
    }

    const tireSpecs = [{ dir: -1, z: zMid, startX: 8.5, delay: 0 }];
    if (mod.doubleTire) {
      tireSpecs.push({ dir: 1, z: zMid - 2.6, startX: -9.5, delay: 0.45 });
    }
    const tires = tireSpecs.map((s) => {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.32, 10, 20),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 })
      );
      mesh.castShadow = true;
      mesh.visible = false;
      this.root.add(mesh);
      return { ...s, mesh };
    });

    const trap = {
      tireActive: false,
      tireTimer: 0,
      reset() {
        this.tireActive = false;
        this.tireTimer = 0;
        tires.forEach((tr) => (tr.mesh.visible = false));
        tiles.forEach((t) => {
          t.state = 'solid';
          t.timer = 0;
          t.velY = 0;
          t.mesh.position.set(t.cx, -0.14, t.cz);
          t.mesh.rotation.set(0, 0, 0);
          t.mesh.visible = true;
          t.mat.color.set('#e5e0d4');
        });
      },
      hasGroundAt(x, z) {
        if (z > zMid + 4.5 || z < zMid - 4.5) return false;
        for (const t of tiles) {
          if (t.state === 'solid' || t.state === 'shaking') {
            if (Math.abs(x - t.cx) <= 1.38 && Math.abs(z - t.cz) <= 1.48) return true;
          }
        }
        return false;
      },
      update: (dt, player) => {
        if (!player.dead && player.pos.y < 0.25 && player.pos.z <= zMid + 4.5 && player.pos.z >= zMid - 4.5) {
          for (const t of tiles) {
            if (
              t.state === 'solid' &&
              Math.abs(player.pos.x - t.cx) <= 1.35 &&
              Math.abs(player.pos.z - t.cz) <= 1.45
            ) {
              t.state = 'shaking';
              t.timer = 0;
              t.mat.color.set('#fb7185');
            }
          }
        }

        const dropDelay = Math.max(0.24, 0.38 / Math.min(1.25, this.speedScale));
        for (const t of tiles) {
          if (t.state === 'shaking') {
            t.timer += dt;
            t.mesh.position.x = t.cx + Math.sin(t.timer * 55) * 0.08;
            if (t.timer > dropDelay) {
              t.state = 'falling';
              t.velY = -1;
            }
          } else if (t.state === 'falling') {
            t.velY -= 25 * dt;
            t.mesh.position.y += t.velY * dt;
            t.mesh.rotation.x += 2.2 * dt;
            if (t.mesh.position.y < -6) {
              t.state = 'gone';
              t.mesh.visible = false;
            }
          }
        }

        if (!trap.tireActive && !player.dead && player.pos.z <= zMid + 4.0 && player.pos.z >= zMid - 4.0) {
          trap.tireActive = true;
          trap.tireTimer = 0;
          tires.forEach((tr) => {
            tr.mesh.visible = true;
            tr.mesh.position.set(tr.startX, 1.0, tr.z);
          });
          sfx.launch();
        }
        if (trap.tireActive) {
          trap.tireTimer += dt;
          const speed = 11.5 * Math.min(1.25, this.speedScale);
          for (const tr of tires) {
            const t = trap.tireTimer - tr.delay;
            if (t < 0 || !tr.mesh.visible) continue;
            tr.mesh.position.x = tr.startX + tr.dir * t * speed;
            tr.mesh.position.y = 0.95 + Math.abs(Math.sin(t * 5.2)) * 2.1;
            tr.mesh.rotation.z -= tr.dir * 9 * dt;
            if (Math.abs(tr.mesh.position.x) > 13) tr.mesh.visible = false;

            if (tr.mesh.visible && !player.dead) {
              const dist = Math.hypot(
                player.pos.x - tr.mesh.position.x,
                player.pos.z - tr.mesh.position.z
              );
              if (dist < 1.05 && Math.abs(player.pos.y + 0.85 - tr.mesh.position.y) < 1.05) {
                sfx.bonk();
                this._kill(
                  player,
                  'pavers_tire',
                  'TIRED OUT!',
                  new THREE.Vector3(tr.dir * 14, 10, 4),
                  new THREE.Vector3(14, 6, -tr.dir * 16)
                );
              }
            }
          }
        }

        if (!player.dead && player.pos.z <= zMid + 4.6 && player.pos.z >= zMid - 4.6 && player.pos.y < -1.4) {
          sfx.fallWhistle();
          this._kill(
            player,
            'pavers_tire',
            'SINKHOLED!',
            new THREE.Vector3(0, -4, 0),
            new THREE.Vector3(8, 6, 8)
          );
        }
      },
    };
    this.traps.push(trap);
  }

  // 11. GIANT LEAF BLOWER WIND TUNNEL + SNEAKY BEHIND-PIT
  _addLeafBlower(mod) {
    const pitZMax = mod.zStart - 0.5;
    const pitZMin = mod.zStart - 3.5;
    const pitZMid = (pitZMax + pitZMin) * 0.5;
    const blowerZ = mod.zEnd + 2.8;

    const tex = makeSidewalkTexture();
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.24, 3.0),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
    );
    bridge.position.set(0, -0.12, pitZMid);
    bridge.receiveShadow = true;
    this.root.add(bridge);

    const brickMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.9 });
    const planters = [
      { x: -2.2, z: pitZMin - 3.0 },
      { x: 2.2, z: pitZMin - 5.6 },
    ];
    planters.forEach(({ x, z }) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 1.1), brickMat);
      p.position.set(x, 0.5, z);
      p.castShadow = true;
      p.receiveShadow = true;
      this.root.add(p);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), MAT.leafGreen);
      bush.position.set(x, 1.3, z);
      bush.castShadow = true;
      this.root.add(bush);
      this.solidBoxes.push(makeSolidBox(x - 0.85, x + 0.85, 0, 1.6, z - 0.55, z + 0.55));
    });

    const blower = new THREE.Group();
    blower.position.set(0, 0, blowerZ);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.8), MAT.yellow);
    engine.position.y = 0.9;
    engine.castShadow = true;
    blower.add(engine);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 2.4, 12), MAT.red);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 1.0, 1.6);
    nozzle.castShadow = true;
    blower.add(nozzle);
    this.root.add(blower);

    const trap = {
      active: false,
      bridgeDropped: false,
      bridgeVelY: 0,
      reset() {
        this.active = false;
        this.bridgeDropped = false;
        this.bridgeVelY = 0;
        bridge.position.set(0, -0.12, pitZMid);
        bridge.rotation.set(0, 0, 0);
        bridge.visible = true;
      },
      hasGroundAt(x, z) {
        if (this.bridgeDropped) return false;
        return z <= pitZMax && z >= pitZMin && Math.abs(x) < 2.9;
      },
      update: (dt, player) => {
        if (!trap.active && !player.dead && player.pos.z <= pitZMin - 0.6 && player.pos.z >= blowerZ) {
          trap.active = true;
          trap.bridgeDropped = true;
          sfx.waterJet();
          this.cb.onNarrate('WHOA! Don’t get blown into the pit behind you!');
        }
        if (trap.bridgeDropped && bridge.visible) {
          trap.bridgeVelY -= 26 * dt;
          bridge.position.y += trap.bridgeVelY * dt;
          bridge.rotation.x -= 1.8 * dt;
          if (bridge.position.y < -5) bridge.visible = false;
        }
        if (trap.active) {
          blower.position.x = Math.sin(performance.now() * 0.04) * 0.08;
          if (Math.random() < 0.7) {
            this.particles.spawnDirectional({
              pos: new THREE.Vector3((Math.random() - 0.5) * 6.5, 0.6 + Math.random() * 1.4, blowerZ + 1.5),
              dir: new THREE.Vector3(0, 0.05, 1),
              count: 1,
              color: Math.random() > 0.4 ? 0x84cc16 : 0xfbbf24,
              speed: 14,
              size: 0.22,
              life: 0.55,
              gravity: 2,
            });
          }

          if (!player.dead && player.pos.z <= pitZMin + 0.5 && player.pos.z >= blowerZ + 0.8) {
            let sheltered = false;
            for (const p of planters) {
              if (Math.abs(player.pos.x - p.x) < 1.15 && player.pos.z > p.z && player.pos.z < p.z + 2.6) {
                sheltered = true;
              }
            }
            if (!sheltered) {
              player.externalPush.z += 5.4 * Math.min(1.2, this.speedScale);
            }
          }

          if (!player.dead && player.pos.z <= pitZMax + 0.2 && player.pos.z >= pitZMin - 0.2 && player.pos.y < -1.1) {
            sfx.fallWhistle();
            this._kill(
              player,
              'leafblower',
              'BLOWN AWAY!',
              new THREE.Vector3(0, -3, 3),
              new THREE.Vector3(9, 6, 8)
            );
          }

          if (!player.dead && player.pos.z < blowerZ - 1.0) {
            trap.active = false;
          }
        }
      },
    };
    this.traps.push(trap);
  }

  // 12. TRAFFIC CONE GANG
  _addTrafficCones(mod) {
    const zMid = mod.zMid;
    const waves = mod.waves || 2;

    const makeAngryCone = () => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.82), MAT.orange);
      base.position.y = 0.07;
      g.add(base);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.1, 10), MAT.orange);
      cone.position.y = 0.65;
      cone.castShadow = true;
      g.add(cone);
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 0.22, 10),
        new THREE.MeshStandardMaterial({ color: '#ffffff' })
      );
      stripe.position.y = 0.65;
      g.add(stripe);
      const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a' });
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.08), eyeMat);
      eL.position.set(-0.1, 0.72, 0.22);
      const eR = eL.clone();
      eR.position.x = 0.1;
      g.add(eL, eR);
      return g;
    };

    const specs = [
      { x: -2.4, z: zMid - 1.0, delay: 0.0, speed: 9.8 },
      { x: 0.0, z: zMid - 1.6, delay: 0.08, speed: 10.2 },
      { x: 2.4, z: zMid - 1.0, delay: 0.16, speed: 9.8 },
      { x: -1.3, z: zMid - 4.4, delay: 0.7, speed: 10.5 },
      { x: 1.5, z: zMid - 4.4, delay: 0.78, speed: 10.5 },
    ];
    if (waves >= 3) {
      specs.push(
        { x: -2.6, z: zMid - 5.2, delay: 1.35, speed: 11.2 },
        { x: 0.2, z: zMid - 5.4, delay: 1.42, speed: 11.2 },
        { x: 2.7, z: zMid - 5.2, delay: 1.48, speed: 11.2 }
      );
    }

    const cones = specs.map((s) => {
      const mesh = makeAngryCone();
      mesh.position.set(s.x, 0, s.z);
      this.root.add(mesh);
      return { ...s, mesh };
    });

    const trap = {
      active: false,
      timer: 0,
      reset() {
        this.active = false;
        this.timer = 0;
        cones.forEach((c) => {
          c.mesh.position.set(c.x, 0, c.z);
          c.mesh.visible = true;
        });
      },
      update: (dt, player) => {
        if (!trap.active && !player.dead && player.pos.z <= mod.zStart - 0.5 && player.pos.z >= mod.zEnd) {
          trap.active = true;
          trap.timer = 0;
          sfx.pigeonSquawk();
          this.cb.onNarrate('THE TRAFFIC CONES HAVE GAINED SENTIENCE!');
        }
        if (trap.active) {
          trap.timer += dt;
          const mult = Math.min(1.25, this.speedScale);
          for (const c of cones) {
            const t = trap.timer - c.delay;
            if (t < 0) continue;
            c.mesh.position.z = c.z + t * c.speed * mult;
            c.mesh.position.y = Math.abs(Math.sin(t * 11)) * 0.65;
            if (c.mesh.position.z > mod.zStart + 8) c.mesh.visible = false;

            if (c.mesh.visible && !player.dead) {
              const dist = Math.hypot(
                player.pos.x - c.mesh.position.x,
                player.pos.z - c.mesh.position.z
              );
              if (dist < 0.72 && player.pos.y < c.mesh.position.y + 1.0) {
                sfx.bonk();
                this._kill(
                  player,
                  'cones',
                  'CONED!',
                  new THREE.Vector3((Math.random() - 0.5) * 9, 10, 11),
                  new THREE.Vector3(14, 12, 10)
                );
              }
            }
          }
        }
      },
    };
    this.traps.push(trap);
  }

  // 13. CAFE AWNING + FALLING AC UNIT + CATAPULT SPEED BUMP
  _addAcAndSpeedBump(mod) {
    const acZ = mod.zMid + 2.2;
    const bumpZ = mod.zMid - 3.2;

    const awning = new THREE.Group();
    awning.position.set(-4.3, 3.6, acZ);
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.16, 0.65),
        i % 2 === 0 ? MAT.red : MAT.fenceWhite
      );
      strip.position.set(1.9, 0, -1.6 + i * 0.65);
      strip.rotation.z = -0.18;
      strip.castShadow = true;
      awning.add(strip);
    }
    this.root.add(awning);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 18),
      new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.45 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(-1.5, 0.03, acZ);
    shadow.scale.setScalar(0.01);
    shadow.visible = false;
    this.root.add(shadow);

    const ac = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.1, 1.4),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 })
    );
    const grill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.1), MAT.metalDark);
    grill.position.z = 0.7;
    ac.add(grill);
    ac.castShadow = true;
    ac.position.set(-1.5, 16, acZ);
    ac.visible = false;
    this.root.add(ac);

    const bump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 8.0, 10, 1, false, 0, Math.PI),
      MAT.yellow
    );
    bump.rotation.z = Math.PI / 2;
    bump.position.set(0, 0.02, bumpZ);
    bump.castShadow = true;
    this.root.add(bump);

    const trap = {
      acState: 'idle',
      acVelY: 0,
      bumpTimer: 0,
      bumpSprung: false,
      reset() {
        this.acState = 'idle';
        this.acVelY = 0;
        ac.position.set(-1.5, 16, acZ);
        ac.visible = false;
        shadow.visible = false;
        shadow.scale.setScalar(0.01);
        this.bumpSprung = false;
        this.bumpTimer = 0;
        bump.position.y = 0.02;
      },
      update: (dt, player) => {
        if (trap.acState === 'idle' && !player.dead && player.pos.z <= acZ + 2.6 && player.pos.z >= acZ - 2.2) {
          trap.acState = 'falling';
          ac.visible = true;
          ac.position.set(Math.max(-2.6, Math.min(2.6, player.pos.x)), 15.5, acZ);
          shadow.position.set(ac.position.x, 0.03, acZ);
          shadow.visible = true;
          trap.acVelY = -4 * Math.min(1.25, this.speedScale);
          sfx.fallWhistle();
        }
        if (trap.acState === 'falling') {
          trap.acVelY -= 32 * dt;
          ac.position.y += trap.acVelY * dt;
          const frac = Math.max(0.1, Math.min(1.25, 1.25 - ac.position.y / 15));
          shadow.scale.setScalar(frac);

          if (ac.position.y <= 0.55) {
            ac.position.y = 0.55;
            trap.acState = 'landed';
            sfx.bonk();
            this.cb.onShake(0.42);
            this.particles.burst({
              pos: new THREE.Vector3(ac.position.x, 0.4, ac.position.z),
              count: 20,
              color: 0xe2e8f0,
              speed: 7,
              upSpeed: 5,
              size: 0.25,
              life: 0.65,
            });
          }

          if (
            !player.dead &&
            Math.abs(player.pos.x - ac.position.x) < 1.1 &&
            Math.abs(player.pos.z - ac.position.z) < 1.0 &&
            ac.position.y < player.pos.y + 1.9
          ) {
            sfx.bonk();
            this._kill(
              player,
              'ac_unit',
              'PANCAKED!',
              new THREE.Vector3((Math.random() - 0.5) * 6, 6, 7),
              new THREE.Vector3(16, 4, 12)
            );
          }
        }

        if (
          !trap.bumpSprung &&
          !player.dead &&
          Math.abs(player.pos.z - bumpZ) < 0.55 &&
          player.pos.y < 0.42
        ) {
          trap.bumpSprung = true;
          trap.bumpTimer = 0;
          sfx.launch();
          this._kill(
            player,
            'speedbump',
            'SPEED BUMPED!',
            new THREE.Vector3(0, 17, 9),
            new THREE.Vector3(18, 4, 6)
          );
        }
        if (trap.bumpSprung) {
          trap.bumpTimer += dt;
          bump.position.y =
            0.02 + Math.max(0, Math.sin(trap.bumpTimer * 18) * Math.exp(-trap.bumpTimer * 4)) * 0.9;
        }
      },
    };
    this.traps.push(trap);
  }

  // REAL CHECKPOINT (green flag OR sketchy cardboard sign!)
  _addCheckpoint(mod) {
    this.checkpointCounter += 1;
    const cpIdx = this.checkpointCounter;
    const zPos = mod.zMid;
    const sketchy = mod.style === 'sketchy';
    const label = mod.label || `Checkpoint ${cpIdx}`;

    let flag = null;
    let flagMat = null;
    let glowMat = null;

    if (sketchy) {
      const sign = createRoadSign({
        lines: ['definitely NOT', 'a checkpoint'],
        bg: '#d6b48a',
        fg: '#3b2416',
        width: 2.0,
        height: 0.95,
        postHeight: 1.5,
      });
      sign.position.set(-3.7, 0, zPos);
      sign.rotation.y = 0.35;
      sign.rotation.z = -0.08;
      this.root.add(sign);

      glowMat = new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        emissive: '#22c55e',
        emissiveIntensity: 0,
      });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.03, 0.45), glowMat);
      pad.position.set(0, 0.015, zPos);
      this.root.add(pad);
    } else {
      const g = new THREE.Group();
      g.position.set(-3.9, 0, zPos);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), MAT.metalLight);
      pole.position.y = 1.8;
      pole.castShadow = true;
      g.add(pole);

      flagMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5 });
      flag = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.08), flagMat);
      flag.position.set(0.75, 1.3, 0);
      g.add(flag);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(8.2, 0.04, 0.5),
        new THREE.MeshStandardMaterial({ color: '#2ec4b6', emissive: '#2ec4b6', emissiveIntensity: 0.25 })
      );
      strip.position.set(3.9, 0.02, 0);
      g.add(strip);
      this.root.add(g);
    }

    const trap = {
      activated: false,
      reset() {},
      fullReset() {
        this.activated = false;
        if (flag) flag.position.y = 1.3;
        if (flagMat) flagMat.color.set('#94a3b8');
        if (glowMat) {
          glowMat.color.set('#94a3b8');
          glowMat.emissiveIntensity = 0;
        }
      },
      update: (dt, player) => {
        if (!trap.activated && !player.dead && player.pos.z <= zPos + 0.4) {
          trap.activated = true;
          if (flagMat) flagMat.color.set('#22c55e');
          if (glowMat) {
            glowMat.color.set('#22c55e');
            glowMat.emissiveIntensity = 0.55;
          }
          sfx.checkpoint();
          this.particles.burst({
            pos: new THREE.Vector3(0, 2.1, zPos),
            count: 28,
            colors: [0x22c55e, 0xffd23f, 0x38bdf8, 0xff595e],
            speed: 7,
            upSpeed: 7,
            size: 0.22,
            life: 1.0,
          });
          const quip = sketchy
            ? 'Wait, you actually trusted the sketchy cardboard sign? Respect.'
            : 'Okay fine, you get ONE real checkpoint. Don’t get used to it.';
          this.cb.onCheckpoint(cpIdx, new THREE.Vector3(0, 0, zPos), label, quip);
        }
        if (trap.activated && flag && flag.position.y < 3.1) {
          flag.position.y = Math.min(3.1, flag.position.y + dt * 5);
        }
      },
    };
    this.traps.push(trap);
  }

  // 14. RUNAWAY BUS STOP FINALE (1 or 2 cheeky scoots!)
  _addRunawayBus(mod) {
    const startBusZ = mod.zStart - 5.0;
    const poleZ = startBusZ - 3.5;
    const maxScoots = mod.scoots || 1;
    const finalBusZ = maxScoots >= 2 ? startBusZ - 14.0 : startBusZ - 9.5;

    const shelter = new THREE.Group();
    shelter.position.set(-4.8, 0, startBusZ + 1.0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 4.6), MAT.blue);
    roof.position.set(0.6, 3.0, 0);
    roof.castShadow = true;
    shelter.add(roof);
    [-2.0, 2.0].forEach((pz) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8), MAT.metalDark);
      p.position.set(-0.2, 1.5, pz);
      shelter.add(p);
    });
    const banner = createRoadSign({
      lines: ['🚌 BUS STOP', 'YOU MADE IT!'],
      bg: '#22c55e',
      fg: '#ffffff',
      width: 3.4,
      height: 1.1,
      postHeight: 0.01,
    });
    banner.position.set(0.8, 3.2, 0);
    banner.rotation.y = 0.2;
    shelter.add(banner);
    this.root.add(shelter);

    // Sneaky clothesline pole
    const polePivot = new THREE.Group();
    polePivot.position.set(4.1, 0, poleZ);
    const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 7.2, 8), MAT.metalLight);
    poleMesh.position.y = 3.6;
    poleMesh.castShadow = true;
    polePivot.add(poleMesh);
    const stopSign = createRoadSign({
      lines: ['NOT SO', 'FAST!!'],
      bg: '#ef4444',
      fg: '#ffffff',
      width: 1.7,
      height: 0.9,
      postHeight: 0.01,
    });
    stopSign.position.set(0, 6.8, 0);
    polePivot.add(stopSign);
    this.root.add(polePivot);

    const bus = createBusMesh();
    bus.position.set(6.2, 0, startBusZ);
    this.root.add(bus);

    const padMat = new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#22c55e',
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.78,
    });
    const boardPad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 3.4), padMat);
    boardPad.position.set(2.6, 0.04, startBusZ);
    this.root.add(boardPad);

    const trap = {
      scootStage: 0,
      targetBusZ: startBusZ,
      busZ: startBusZ,
      poleAngle: 0,
      poleFalling: false,
      won: false,
      reset() {
        this.scootStage = 0;
        this.targetBusZ = startBusZ;
        this.busZ = startBusZ;
        this.poleAngle = 0;
        this.poleFalling = false;
        this.won = false;
        bus.position.z = startBusZ;
        boardPad.position.z = startBusZ;
        polePivot.rotation.z = 0;
      },
      update: (dt, player) => {
        if (trap.won) return;

        // First cheeky bus scoot
        if (trap.scootStage === 0 && !player.dead && player.pos.z <= startBusZ + 4.5) {
          trap.scootStage = 1;
          trap.targetBusZ = maxScoots >= 2 ? startBusZ - 7.5 : finalBusZ;
          sfx.honk();
          this.cb.onNarrate('HAHAHA! The bus just rolled forward! SPRINT!');
        }
        // Optional second boss scoot!
        if (
          maxScoots >= 2 &&
          trap.scootStage === 1 &&
          trap.busZ <= trap.targetBusZ + 0.5 &&
          !player.dead &&
          player.pos.z <= trap.targetBusZ + 3.2
        ) {
          trap.scootStage = 2;
          trap.targetBusZ = finalBusZ;
          sfx.honk();
          this.cb.onNarrate('ONE MORE TIME!! Catch me if you can!');
        }

        if (trap.busZ > trap.targetBusZ) {
          trap.busZ = Math.max(trap.targetBusZ, trap.busZ - 15.5 * dt);
          bus.position.z = trap.busZ;
          boardPad.position.z = trap.busZ;
        }

        // Sneaky clothesline pole
        if (!trap.poleFalling && !player.dead && player.pos.z <= poleZ + 2.6) {
          trap.poleFalling = true;
          sfx.treeCrack();
        }
        if (trap.poleFalling && trap.poleAngle < Math.PI / 2 - 0.05) {
          trap.poleAngle = Math.min(Math.PI / 2 - 0.05, trap.poleAngle + dt * (2.6 + trap.poleAngle * 3.8));
          polePivot.rotation.z = trap.poleAngle;
          if (
            !player.dead &&
            trap.poleAngle > 1.0 &&
            trap.poleAngle < 1.54 &&
            Math.abs(player.pos.z - poleZ) < 0.9 &&
            player.pos.y < 1.8
          ) {
            sfx.bonk();
            this._kill(
              player,
              'bus_pole',
              'SO CLOSE!!',
              new THREE.Vector3(-8, 11, 8),
              new THREE.Vector3(16, 10, 14)
            );
          }
        }

        padMat.emissiveIntensity = 0.45 + Math.sin(performance.now() * 0.008) * 0.25;

        // Victory boarding zone!
        if (
          !player.dead &&
          trap.scootStage >= maxScoots &&
          trap.busZ <= finalBusZ + 0.5 &&
          Math.abs(player.pos.z - finalBusZ) <= 2.4 &&
          player.pos.x >= 0.4
        ) {
          trap.won = true;
          sfx.victory();
          this.particles.burst({
            pos: player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)),
            count: 55,
            colors: [0xffd23f, 0x22c55e, 0x38bdf8, 0xff595e, 0xa855f7],
            speed: 9,
            upSpeed: 9,
            size: 0.25,
            life: 1.4,
          });
          this.cb.onVictory();
        }
      },
    };
    this.traps.push(trap);
  }

  hasDynamicGroundAt(x, z) {
    for (const t of this.traps) {
      if (t.hasGroundAt && t.hasGroundAt(x, z)) return true;
    }
    return false;
  }

  resetTraps() {
    for (const t of this.traps) {
      if (t.reset) t.reset();
    }
  }

  fullReset() {
    this.deathCounts = {};
    for (const t of this.traps) {
      if (t.fullReset) t.fullReset();
      if (t.reset) t.reset();
    }
  }

  update(dt, player) {
    for (const t of this.traps) {
      if (t.update) t.update(dt, player);
    }

    if (!player.dead && player.pos.y < -4.2) {
      sfx.fallWhistle();
      this._kill(
        player,
        'fall',
        'INTO THE ABYSS!',
        new THREE.Vector3(0, -3, 0),
        new THREE.Vector3(6, 10, 6)
      );
    }
  }

  dispose() {
    this.scene.remove(this.root);
    disposeObject(this.root);
    this.traps.length = 0;
    this.solidBoxes.length = 0;
  }
}
