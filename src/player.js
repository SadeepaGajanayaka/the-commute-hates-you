import * as THREE from 'three';
import { sfx } from './audio.js';
import { COURSE } from './world.js';

export class Player {
  constructor(scene, particles) {
    this.scene = scene;
    this.particles = particles;

    this.pos = new THREE.Vector3(0, 0, COURSE.START_Z);
    this.minZ = -260;
    this.vel = new THREE.Vector3();
    this.facingYaw = 0; // 0 = facing -Z

    this.radius = 0.42;
    this.height = 1.65;

    this.onGround = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.walkCycle = 0;
    this.stepTimer = 0;
    this.externalPush = new THREE.Vector3();

    this.dead = false;
    this.ragdollSpin = new THREE.Vector3();
    this.briefcaseDetached = false;
    this.briefcaseVel = new THREE.Vector3();
    this.briefcaseRotVel = new THREE.Vector3();

    this._buildMesh();
  }

  _buildMesh() {
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: '#ffcfb3', roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.9 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
    const tieMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.75 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });
    const caseMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.55 });

    // Legs
    this.legL = new THREE.Group();
    this.legL.position.set(-0.16, 0.62, 0);
    const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.24), pantsMat);
    legMeshL.position.y = -0.31;
    legMeshL.castShadow = true;
    this.legL.add(legMeshL);
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), shoeMat);
    shoeL.position.set(0, -0.58, -0.05);
    shoeL.castShadow = true;
    this.legL.add(shoeL);
    this.bodyPivot.add(this.legL);

    this.legR = new THREE.Group();
    this.legR.position.set(0.16, 0.62, 0);
    const legMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.24), pantsMat);
    legMeshR.position.y = -0.31;
    legMeshR.castShadow = true;
    this.legR.add(legMeshR);
    const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), shoeMat);
    shoeR.position.set(0, -0.58, -0.05);
    shoeR.castShadow = true;
    this.legR.add(shoeR);
    this.bodyPivot.add(this.legR);

    // Torso
    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.36), shirtMat);
    this.torso.position.y = 0.96;
    this.torso.castShadow = true;
    this.bodyPivot.add(this.torso);

    // Red commuter tie (front is -Z)
    this.tie = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.05), tieMat);
    this.tie.position.set(0, 0.96, -0.2);
    this.bodyPivot.add(this.tie);

    // Arms
    this.armL = new THREE.Group();
    this.armL.position.set(-0.4, 1.22, 0);
    const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.2), shirtMat);
    armMeshL.position.y = -0.24;
    armMeshL.castShadow = true;
    this.armL.add(armMeshL);
    this.bodyPivot.add(this.armL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.4, 1.22, 0);
    const armMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.2), shirtMat);
    armMeshR.position.y = -0.24;
    armMeshR.castShadow = true;
    this.armR.add(armMeshR);
    this.bodyPivot.add(this.armR);

    // Briefcase (attached to right hand, detaches hilariously on death!)
    this.briefcase = new THREE.Group();
    const caseBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.52), caseMat);
    caseBox.castShadow = true;
    this.briefcase.add(caseBox);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.2), shoeMat);
    handle.position.y = 0.22;
    this.briefcase.add(handle);
    this._attachBriefcase();

    // Head
    this.head = new THREE.Group();
    this.head.position.set(0, 1.54, 0);
    const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), skinMat);
    headBox.castShadow = true;
    this.head.add(headBox);

    // Hair tuft
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.52), hairMat);
    hairTop.position.y = 0.24;
    hairTop.castShadow = true;
    this.head.add(hairTop);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.14), hairMat);
    hairBack.position.set(0, 0.08, 0.22);
    this.head.add(hairBack);

    // Eyes (facing -Z)
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.05), eyeMat);
    eyeL.position.set(-0.11, 0.03, -0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    this.head.add(eyeL, eyeR);

    this.bodyPivot.add(this.head);

    // Blob shadow disc for readable jump depth!
    this.blobShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 16),
      new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.28 })
    );
    this.blobShadow.rotation.x = -Math.PI / 2;
    this.blobShadow.position.y = 0.02;
    this.scene.add(this.blobShadow);

    this.scene.add(this.root);
  }

  _attachBriefcase() {
    if (this.briefcase.parent) this.briefcase.parent.remove(this.briefcase);
    this.briefcase.position.set(0.06, -0.62, -0.02);
    this.briefcase.rotation.set(0, 0, 0);
    this.armR.add(this.briefcase);
    this.briefcaseDetached = false;
  }

  respawn(spawnPos) {
    this.dead = false;
    this.pos.copy(spawnPos);
    this.vel.set(0, 0, 0);
    this.externalPush.set(0, 0, 0);
    this.facingYaw = 0;
    this.onGround = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.walkCycle = 0;
    this.bodyPivot.rotation.set(0, 0, 0);
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.scale.set(1, 1, 1);
    this._attachBriefcase();
    this._syncMesh();
  }

  launchDeath(launchVel, spinVel) {
    if (this.dead) return;
    this.dead = true;
    this.onGround = false;
    this.vel.copy(launchVel);
    this.ragdollSpin.copy(spinVel);

    // Detach briefcase to fly separately!
    const worldPos = new THREE.Vector3();
    this.briefcase.getWorldPosition(worldPos);
    this.armR.remove(this.briefcase);
    this.scene.add(this.briefcase);
    this.briefcase.position.copy(worldPos);
    this.briefcaseDetached = true;
    this.briefcaseVel.set(
      launchVel.x * 0.7 + (Math.random() - 0.5) * 6,
      Math.max(6, launchVel.y * 0.85 + 3),
      launchVel.z * 0.7 + (Math.random() - 0.5) * 6
    );
    this.briefcaseRotVel.set(
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 14
    );
  }

  requestJump() {
    this.jumpBuffer = 0.14;
  }

  update(dt, input, cameraYaw, hasGroundFn, solidBoxes = []) {
    if (this.dead) {
      // Ragdoll tumble physics
      this.vel.y -= 28 * dt;
      this.pos.addScaledVector(this.vel, dt);
      this.bodyPivot.rotation.x += this.ragdollSpin.x * dt;
      this.bodyPivot.rotation.y += this.ragdollSpin.y * dt;
      this.bodyPivot.rotation.z += this.ragdollSpin.z * dt;

      // Briefcase physics
      if (this.briefcaseDetached) {
        this.briefcaseVel.y -= 24 * dt;
        this.briefcase.position.addScaledVector(this.briefcaseVel, dt);
        if (this.briefcase.position.y < 0.22 && this.briefcase.position.x > -12 && this.briefcase.position.x < 12) {
          this.briefcase.position.y = 0.22;
          this.briefcaseVel.y *= -0.45;
          this.briefcaseVel.x *= 0.7;
          this.briefcaseVel.z *= 0.7;
        }
        this.briefcase.rotation.x += this.briefcaseRotVel.x * dt;
        this.briefcase.rotation.y += this.briefcaseRotVel.y * dt;
        this.briefcase.rotation.z += this.briefcaseRotVel.z * dt;
      }

      this.blobShadow.visible = false;
      this._syncMesh();
      return;
    }

    // Input direction relative to camera yaw (supports keyboard + analog touch joystick)
    let ix = input.joyX || 0;
    let iz = input.joyZ || 0;
    if (input.left) ix -= 1;
    if (input.right) ix += 1;
    if (input.forward) iz -= 1;
    if (input.backward) iz += 1;

    const rawMag = Math.hypot(ix, iz);
    const moving = rawMag > 0.08;
    const clampedMag = Math.min(1, rawMag);
    const sprinting = (input.sprint || rawMag >= 0.85) && moving;
    const maxSpeed = (sprinting ? 9.8 : 6.7) * (rawMag > 0.08 ? Math.max(0.45, clampedMag) : 1);

    let moveX = 0;
    let moveZ = 0;
    if (moving) {
      ix /= rawMag;
      iz /= rawMag;
      const cos = Math.cos(cameraYaw);
      const sin = Math.sin(cameraYaw);
      moveX = ix * cos + iz * sin;
      moveZ = -ix * sin + iz * cos;
    }

    const accel = this.onGround ? 44 : 24;
    const targetVx = moveX * maxSpeed + this.externalPush.x;
    const targetVz = moveZ * maxSpeed + this.externalPush.z;
    this.vel.x += (targetVx - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (targetVz - this.vel.z) * Math.min(1, accel * dt);
    this.externalPush.set(0, 0, 0);

    // Coyote time & jump buffer
    if (this.onGround) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    }

    if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      this.vel.y = 10.6;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.bodyPivot.scale.set(0.84, 1.22, 0.84);
      sfx.jump();
      this.particles.burst({
        pos: new THREE.Vector3(this.pos.x, this.pos.y + 0.08, this.pos.z),
        count: 6,
        color: 0xe2e8f0,
        speed: 2.5,
        upSpeed: 1.8,
        size: 0.16,
        life: 0.3,
        gravity: 5,
      });
    }

    // Gravity
    this.vel.y -= 28.5 * dt;

    // Horizontal step + curb clamps
    const prevY = this.pos.y;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    // Soft sidewalk curb walls (keep player inside walkway unless falling in pit)
    if (this.pos.y >= -0.4) {
      this.pos.x = Math.max(-COURSE.LANE_HALF + 0.3, Math.min(COURSE.LANE_HALF - 0.3, this.pos.x));
      this.pos.z = Math.min(4.8, Math.max(this.minZ, this.pos.z));
    }

    // Resolve static solid boxes (e.g. planter cover boxes in Wind Tunnel)
    for (const box of solidBoxes) {
      if (this.pos.y < box.maxY && this.pos.y + this.height > box.minY) {
        const closestX = Math.max(box.minX, Math.min(this.pos.x, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(this.pos.z, box.maxZ));
        const dx = this.pos.x - closestX;
        const dz = this.pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < this.radius * this.radius) {
          const dist = Math.sqrt(distSq) || 0.001;
          const push = this.radius - dist;
          this.pos.x += (dx / dist) * push;
          this.pos.z += (dz / dist) * push;
        }
      }
    }

    // Vertical step + ground check
    this.pos.y += this.vel.y * dt;

    const supported = hasGroundFn(this.pos.x, this.pos.z);
    if (supported && prevY >= -0.18 && this.pos.y <= 0 && this.vel.y <= 0) {
      if (!this.onGround && this.vel.y < -5) {
        this.bodyPivot.scale.set(1.18, 0.82, 1.18);
        sfx.footstep(true);
      }
      this.pos.y = 0;
      this.vel.y = 0;
      this.onGround = true;
    } else if (!supported || this.pos.y > 0.02) {
      this.onGround = false;
    }

    // Smoothly return squash/stretch to (1,1,1)
    this.bodyPivot.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, 14 * dt));

    // Rotate character smoothly toward movement direction
    const horizSpeed = Math.hypot(moveX, moveZ);
    if (horizSpeed > 0.05) {
      const desiredYaw = Math.atan2(-moveX, -moveZ);
      let diff = desiredYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, 15 * dt);
    }

    // Limb animation
    const speedMag = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && speedMag > 0.4) {
      const rate = sprinting ? 17 : 12.5;
      this.walkCycle += dt * rate;
      const swing = Math.sin(this.walkCycle) * (sprinting ? 0.85 : 0.6);
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.85;
      this.armR.rotation.x = swing * 0.45;
      this.bodyPivot.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.09;
      this.bodyPivot.rotation.x = sprinting ? -0.14 : -0.05;

      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        sfx.footstep(sprinting);
        this.stepTimer = sprinting ? 0.22 : 0.31;
        if (sprinting) {
          this.particles.burst({
            pos: new THREE.Vector3(this.pos.x, 0.06, this.pos.z),
            count: 2,
            color: 0xd6d3d1,
            speed: 1.5,
            upSpeed: 1.2,
            size: 0.13,
            life: 0.25,
            gravity: 3,
          });
        }
      }
    } else if (!this.onGround) {
      this.legL.rotation.x = 0.45;
      this.legR.rotation.x = -0.35;
      this.armL.rotation.x = -0.7;
      this.armR.rotation.x = -0.5;
      this.bodyPivot.position.y = 0;
      this.bodyPivot.rotation.x = 0;
    } else {
      this.legL.rotation.x *= 0.8;
      this.legR.rotation.x *= 0.8;
      this.armL.rotation.x *= 0.8;
      this.armR.rotation.x *= 0.8;
      this.bodyPivot.position.y *= 0.8;
      this.bodyPivot.rotation.x *= 0.8;
    }

    // Update ground blob shadow
    this.blobShadow.visible = supported && this.pos.y >= -0.2;
    if (this.blobShadow.visible) {
      this.blobShadow.position.set(this.pos.x, 0.025, this.pos.z);
      const s = Math.max(0.35, 1 - this.pos.y * 0.18);
      this.blobShadow.scale.setScalar(s);
    }

    this._syncMesh();
  }

  _syncMesh() {
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.facingYaw;
  }
}

