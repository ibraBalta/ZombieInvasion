import * as THREE from 'three';
import { ZOMBIE_TYPES } from '../config/zombies.js';
import { soundManager } from '../audio/SoundManager.js';

export class Zombie {
    constructor(scene, typeId, pos, waveNumber) {
        this.scene = scene;
        const cfg = ZOMBIE_TYPES[typeId];
        this.cfg = cfg;
        this.typeId = typeId;
        this.isBoss = cfg.isBoss;

        const hpScale = 1 + (waveNumber - 1) * 0.12;
        this.maxHp = Math.round(cfg.hp * hpScale);
        this.hp = this.maxHp;
        this.speed = cfg.speed;
        this.damage = cfg.damage;
        this.attackRate = cfg.attackRate;
        this.radius = cfg.radius;
        this.reward = cfg.reward;

        this.attackCooldown = 0;
        this.hitFlashTimer = 0;
        this.knockbackVel = new THREE.Vector3();
        this.walkPhase = Math.random() * Math.PI * 2;
        this.dead = false;

        this.waypoints = [];
        this.repathTimer = Math.random() * 0.25;
        this.stuckTimer = 0;
        this.lastCheckPos = new THREE.Vector3(pos.x, 0, pos.z);
        this.groanTimer = 2 + Math.random() * 6;

        this._buildMesh(cfg);
        this.root.position.set(pos.x, 0, pos.z);
    }

    _buildMesh(cfg) {
        this.root = new THREE.Group();
        const s = cfg.scale;

        this.skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor, roughness: 0.8 });
        this.shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirtColor, roughness: 0.85 });
        const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pantsColor, roughness: 0.9 });

        const legGeo = new THREE.BoxGeometry(0.2 * s, 0.68 * s, 0.22 * s);
        this.leftLeg = new THREE.Mesh(legGeo, pantsMat);
        this.leftLeg.position.set(-0.14 * s, 0.34 * s, 0);
        this.root.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(legGeo, pantsMat);
        this.rightLeg.position.set(0.14 * s, 0.34 * s, 0);
        this.root.add(this.rightLeg);

        this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.54 * s, 0.7 * s, 0.32 * s), this.shirtMat);
        this.torso.position.y = 1.0 * s;
        this.torso.rotation.x = 0.18;
        this.torso.castShadow = true;
        this.root.add(this.torso);

        this.head = new THREE.Mesh(new THREE.BoxGeometry(0.36 * s, 0.36 * s, 0.36 * s), this.skinMat);
        this.head.position.set(0, 1.54 * s, 0.1 * s);
        this.head.castShadow = true;
        this.root.add(this.head);

        const eyeMat = new THREE.MeshBasicMaterial({ color: cfg.isBoss ? 0xfacc15 : 0xef4444 });
        const eyeGeo = new THREE.BoxGeometry(0.06 * s, 0.05 * s, 0.05 * s);
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.08 * s, 1.56 * s, 0.28 * s);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        rightEye.position.set(0.08 * s, 1.56 * s, 0.28 * s);
        this.root.add(leftEye, rightEye);

        const armGeo = new THREE.BoxGeometry(0.15 * s, 0.15 * s, 0.56 * s);
        this.leftArm = new THREE.Mesh(armGeo, this.skinMat);
        this.leftArm.position.set(-0.34 * s, 1.2 * s, 0.28 * s);
        this.rightArm = new THREE.Mesh(armGeo, this.skinMat);
        this.rightArm.position.set(0.34 * s, 1.2 * s, 0.28 * s);
        this.root.add(this.leftArm, this.rightArm);

        if (!cfg.isBoss) {
            this.hpBarGroup = new THREE.Group();
            this.hpBarGroup.position.set(0, 2.05 * s, 0);
            this.hpBarGroup.visible = false;

            const bg = new THREE.Mesh(
                new THREE.PlaneGeometry(0.8, 0.1),
                new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
            );
            this.hpFillMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(0.76, 0.07),
                new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
            );
            this.hpFillMesh.position.z = 0.01;
            this.hpBarGroup.add(bg, this.hpFillMesh);
            this.root.add(this.hpBarGroup);
        }

        this.scene.add(this.root);
    }

    update(dt, player, allZombies, mapBuilder, camera) {
        if (this.dead) return false;

        if (this.attackCooldown > 0) this.attackCooldown -= dt;

        this.groanTimer -= dt;
        if (this.groanTimer <= 0) {
            this.groanTimer = 6 + Math.random() * 10;
            if (Math.random() < 0.28) {
                soundManager.playZombieGroan();
            }
        }

        if (this.hitFlashTimer > 0) {
            this.hitFlashTimer -= dt;
            this.skinMat.emissive.setHex(this.hitFlashTimer > 0 ? 0x15803d : 0x000000);
            this.shirtMat.emissive.setHex(this.hitFlashTimer > 0 ? 0x166534 : 0x000000);
        }

        this.root.position.addScaledVector(this.knockbackVel, dt);
        this.knockbackVel.multiplyScalar(Math.pow(0.04, dt));

        const playerPos = player.root.position;
        const distToPlayer = Math.hypot(playerPos.x - this.root.position.x, playerPos.z - this.root.position.z);

        this.repathTimer -= dt;
        if (this.repathTimer <= 0) {
            this.repathTimer = 0.35;
            this.waypoints = mapBuilder.findPath(this.root.position, playerPos);
        }

        this.stuckTimer += dt;
        if (this.stuckTimer >= 0.45) {
            const moved = this.root.position.distanceTo(this.lastCheckPos);
            if (moved < 0.18 && distToPlayer > this.radius + player.radius + 0.3) {
                this.waypoints = mapBuilder.findPath(this.root.position, playerPos);
                const perpAngle = this.root.rotation.y + (Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2);
                this.root.position.x += Math.sin(perpAngle) * 0.22;
                this.root.position.z += Math.cos(perpAngle) * 0.22;
            }
            this.lastCheckPos.copy(this.root.position);
            this.stuckTimer = 0;
        }

        let targetX = playerPos.x;
        let targetZ = playerPos.z;

        if (!mapBuilder.hasClearLineOfSight(this.root.position, playerPos, this.radius * 0.85)) {
            while (this.waypoints.length > 1) {
                const wpDist = Math.hypot(this.waypoints[0].x - this.root.position.x, this.waypoints[0].z - this.root.position.z);
                if (wpDist < 0.55) {
                    this.waypoints.shift();
                } else {
                    break;
                }
            }
            if (this.waypoints.length > 0) {
                targetX = this.waypoints[0].x;
                targetZ = this.waypoints[0].z;
            }
        }

        const toTargetX = targetX - this.root.position.x;
        const toTargetZ = targetZ - this.root.position.z;
        const distToTarget = Math.hypot(toTargetX, toTargetZ);

        if (distToTarget > 0.001) {
            let dirX = toTargetX / distToTarget;
            let dirZ = toTargetZ / distToTarget;

            for (let i = 0; i < allZombies.length; i++) {
                const other = allZombies[i];
                if (other === this || other.dead) continue;
                const dx = this.root.position.x - other.root.position.x;
                const dz = this.root.position.z - other.root.position.z;
                const minDist = this.radius + other.radius + 0.06;
                const dSq = dx * dx + dz * dz;
                if (dSq > 0.0001 && dSq < minDist * minDist) {
                    const d = Math.sqrt(dSq);
                    const push = ((minDist - d) / minDist) * 2.2;
                    dirX += (dx / d) * push;
                    dirZ += (dz / d) * push;
                }
            }

            const norm = Math.hypot(dirX, dirZ) || 1;
            dirX /= norm;
            dirZ /= norm;

            const stopDist = this.radius + player.radius + 0.16;
            if (distToPlayer > stopDist) {
                this.root.position.x += dirX * this.speed * dt;
                this.root.position.z += dirZ * this.speed * dt;
            } else if (this.attackCooldown <= 0) {
                this.attackCooldown = 1 / this.attackRate;
                player.takeDamage(this.damage);
                this.leftArm.rotation.x = -0.65;
                this.rightArm.rotation.x = -0.65;
            }

            const desiredAngle = Math.atan2(dirX, dirZ);
            let angleDiff = desiredAngle - this.root.rotation.y;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            this.root.rotation.y += angleDiff * Math.min(1, dt * 10);
        }

        // Les zombies ne sont pas bloqués par le mur invisible périmétrique
        mapBuilder.resolveCircleCollision(this.root.position, this.radius, false);

        this.walkPhase += dt * (this.speed * 2.6);
        this.leftLeg.rotation.x = Math.sin(this.walkPhase) * 0.5;
        this.rightLeg.rotation.x = -Math.sin(this.walkPhase) * 0.5;
        this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, Math.sin(this.walkPhase) * 0.12, dt * 8);
        this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -Math.sin(this.walkPhase) * 0.12, dt * 8);

        if (this.hpBarGroup && this.hpBarGroup.visible) {
            this.hpBarGroup.quaternion.copy(camera.quaternion);
        }

        return true;
    }

    takeDamage(amount, dirX, dirZ, knockbackForce) {
        this.hp -= amount;
        this.hitFlashTimer = 0.09;

        const kbResist = this.isBoss ? 0.18 : 1.0;
        this.knockbackVel.x += dirX * knockbackForce * kbResist;
        this.knockbackVel.z += dirZ * knockbackForce * kbResist;

        if (this.hpBarGroup) {
            this.hpBarGroup.visible = true;
            const ratio = Math.max(0, this.hp / this.maxHp);
            this.hpFillMesh.scale.x = Math.max(0.001, ratio);
            this.hpFillMesh.position.x = -(1 - ratio) * 0.38;
        }

        if (this.hp <= 0) {
            this.dead = true;
            return true;
        }
        return false;
    }

    dispose() {
        this.scene.remove(this.root);
    }
}