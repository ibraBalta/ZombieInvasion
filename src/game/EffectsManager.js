import * as THREE from 'three';

export class EffectsManager {
    constructor(scene, mapBuilder = null) {
        this.scene = scene;
        this.mapBuilder = mapBuilder;
        this.tracers = [];
        this.rings = [];
        this.particles = [];
        this.decals = [];
        this.maxDecals = 260;

        this.muzzleLight = new THREE.PointLight(0xffb703, 0, 10);
        this.scene.add(this.muzzleLight);
        this.muzzleTimer = 0;

        this.decalGeo = new THREE.CircleGeometry(0.32, 10);
        this.decalGeo.rotateX(-Math.PI / 2);
        this.decalMat = new THREE.MeshBasicMaterial({
            color: 0x15803d,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -8,
            polygonOffsetUnits: -8
        });
    }

    spawnBulletTracer(start, end) {
        this.muzzleLight.color.setHex(0xffb703);
        this.muzzleLight.position.copy(start);
        this.muzzleLight.intensity = 4.5;
        this.muzzleTimer = 0.045;

        const points = [start.clone(), end.clone()];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({
            color: 0xfef08a,
            transparent: true,
            opacity: 0.9
        });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);
        this.tracers.push({ line, life: 0.06, maxLife: 0.06 });
    }

    spawnExplosion(pos, radius) {
        this.muzzleLight.color.setHex(0xf97316);
        this.muzzleLight.position.set(pos.x, 1.4, pos.z);
        this.muzzleLight.intensity = 9.0;
        this.muzzleTimer = 0.14;

        const surfaceY = this.mapBuilder
            ? this.mapBuilder.getMaxSurfaceHeightInRadius(pos.x, pos.z, radius * 0.6)
            : 0.02;

        const ringGeo = new THREE.RingGeometry(0.25, 0.65, 28);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xfb923c,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -9,
            polygonOffsetUnits: -9
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(pos.x, surfaceY + 0.02, pos.z);
        ring.renderOrder = 11;
        this.scene.add(ring);
        this.rings.push({ mesh: ring, maxRadius: radius, life: 0.34, maxLife: 0.34 });

        const colors = [0xf97316, 0xfacc15, 0xef4444, 0x334155];
        for (let i = 0; i < 22; i++) {
            const mesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.14, 0.14, 0.14),
                new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
            );
            mesh.position.set(pos.x, 0.45, pos.z);
            this.scene.add(mesh);

            const angle = Math.random() * Math.PI * 2;
            const spd = 3.5 + Math.random() * (radius * 2.2);
            this.particles.push({
                mesh,
                vx: Math.cos(angle) * spd,
                vy: 3.2 + Math.random() * 5.0,
                vz: Math.sin(angle) * spd,
                life: 0.35 + Math.random() * 0.25
            });
        }
    }

    spawnImpact(pos, isFlesh) {
        const count = isFlesh ? 7 : 4;
        const color = isFlesh ? 0x22c55e : 0xfbbf24;

        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.08, 0.08, 0.08),
                new THREE.MeshBasicMaterial({ color })
            );
            mesh.position.copy(pos);
            this.scene.add(mesh);

            const angle = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 4.5;
            this.particles.push({
                mesh,
                vx: Math.cos(angle) * spd,
                vy: 1.8 + Math.random() * 3.0,
                vz: Math.sin(angle) * spd,
                life: 0.28 + Math.random() * 0.15
            });
        }

        if (isFlesh) {
            this._addBloodDecal(pos.x, pos.z);
        }
    }

    _addBloodDecal(x, z) {
        const dx = x + (Math.random() - 0.5) * 0.35;
        const dz = z + (Math.random() - 0.5) * 0.35;
        const scale = 0.65 + Math.random() * 0.9;
        const radius = 0.32 * scale;

        const surfaceY = this.mapBuilder
            ? this.mapBuilder.getMaxSurfaceHeightInRadius(dx, dz, radius)
            : 0.02;

        const decal = new THREE.Mesh(this.decalGeo, this.decalMat);
        decal.scale.set(scale, 1, scale);
        decal.position.set(dx, surfaceY + 0.012, dz);
        decal.renderOrder = 10;
        decal.updateMatrix();
        decal.matrixAutoUpdate = false;
        this.scene.add(decal);
        this.decals.push(decal);

        if (this.decals.length > this.maxDecals) {
            const oldest = this.decals.shift();
            this.scene.remove(oldest);
        }
    }

    update(dt) {
        if (this.muzzleTimer > 0) {
            this.muzzleTimer -= dt;
            if (this.muzzleTimer <= 0) this.muzzleLight.intensity = 0;
        }

        for (let i = this.tracers.length - 1; i >= 0; i--) {
            const t = this.tracers[i];
            t.life -= dt;
            t.line.material.opacity = Math.max(0, t.life / t.maxLife);
            if (t.life <= 0) {
                this.scene.remove(t.line);
                t.line.geometry.dispose();
                t.line.material.dispose();
                this.tracers.splice(i, 1);
            }
        }

        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.life -= dt;
            const progress = 1 - Math.max(0, r.life / r.maxLife);
            const scale = Math.max(0.2, progress * r.maxRadius * 1.55);
            r.mesh.scale.set(scale, 1, scale);
            r.mesh.material.opacity = (1 - progress) * 0.85;
            if (r.life <= 0) {
                this.scene.remove(r.mesh);
                r.mesh.geometry.dispose();
                r.mesh.material.dispose();
                this.rings.splice(i, 1);
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            p.vy -= 14 * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y = Math.max(0.04, p.mesh.position.y + p.vy * dt);
            p.mesh.position.z += p.vz * dt;
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                p.mesh.geometry.dispose();
                p.mesh.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }

    clearDecals() {
        this.decals.forEach((d) => this.scene.remove(d));
        this.decals = [];
    }
}