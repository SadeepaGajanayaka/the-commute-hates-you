import * as THREE from 'three';

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.geoBox = new THREE.BoxGeometry(1, 1, 1);
    this.geoSphere = new THREE.OctahedronGeometry(0.6, 0);
  }

  burst({
    pos,
    count = 16,
    color = 0xffd23f,
    colors = null,
    speed = 6,
    upSpeed = 5,
    size = 0.22,
    life = 0.8,
    gravity = 16,
    shape = 'box',
    spread = 0.4,
  }) {
    const geo = shape === 'sphere' ? this.geoSphere : this.geoBox;
    for (let i = 0; i < count; i++) {
      const col = colors ? colors[i % colors.length] : color;
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        roughness: 0.6,
        emissive: col,
        emissiveIntensity: 0.12,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const s = size * (0.65 + Math.random() * 0.7);
      mesh.scale.setScalar(s);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * spread,
        pos.y + (Math.random() - 0.5) * spread,
        pos.z + (Math.random() - 0.5) * spread
      );
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      const vel = new THREE.Vector3(
        Math.cos(angle) * spd,
        upSpeed * (0.5 + Math.random() * 0.85),
        Math.sin(angle) * spd
      );
      const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel,
        rotVel,
        life,
        maxLife: life,
        gravity,
        baseScale: s,
      });
    }
  }

  spawnDirectional({
    pos,
    dir,
    count = 6,
    color = 0x38bdf8,
    speed = 11,
    size = 0.2,
    life = 0.45,
    gravity = 8,
  }) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3 });
      const mesh = new THREE.Mesh(this.geoSphere, mat);
      const s = size * (0.7 + Math.random() * 0.6);
      mesh.scale.setScalar(s);
      mesh.position.copy(pos).add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.3,
          (Math.random() - 0.5) * 0.3,
          (Math.random() - 0.5) * 0.3
        )
      );
      const vel = dir
        .clone()
        .normalize()
        .multiplyScalar(speed * (0.75 + Math.random() * 0.5))
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 2.2,
            (Math.random() - 0.3) * 2.0,
            (Math.random() - 0.5) * 2.2
          )
        );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel,
        rotVel: new THREE.Vector3(4, 5, 3),
        life,
        maxLife: life,
        gravity,
        baseScale: s,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      const frac = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.baseScale * frac);
    }
  }

  clear() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.material.dispose();
    }
    this.particles.length = 0;
  }
}

