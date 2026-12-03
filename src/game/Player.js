import * as THREE from 'three';
import { WEAPONS } from '../config/weapons.js';
import { soundManager } from '../audio/SoundManager.js';

export class Player {
    constructor(scene) {
        this.scene = scene;
        this.radius = 0.42;

        this.maxHp = 100;
        this.hp = 100;
        this.baseSpeed = 6.4;
        this.cash = 0;
        this.upgradeLevels = {
            damage: 0,
            fireRate: 0,
            reloadSpeed: 0,
            maxHp: 0,
            moveSpeed: 0,
            shotgun: 0
        };

        this.unlockedWeapons = ['pistol'];
        this.currentWeaponId = 'pistol';
        this.ammoByWeapon = {
            pistol: WEAPONS.pistol.magSize,
            shotgun: WEAPONS.shotgun.magSize
        };

        this.fireCooldown = 0;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.reloadDuration = 1;
        this.invulnTimer = 0;
        this.walkCycle = 0;
        this.idleTimer = 0;
        this.recoilOffset = 0;

        this._buildMesh();
    }

    _buildMesh() {
        this.root = new THREE.Group();

        // Matériaux PBR réalistes
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ab7f, roughness: 0.62 });
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x231712, roughness: 0.88 });
        const shirtMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
        const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.12 });
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
        const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 });
        const bootMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.45, metalness: 0.15 });
        const gunSteelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.82, roughness: 0.25 });
        const gunPolymerMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.2, roughness: 0.6 });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.65 });

        // === JAMBES ARTICULÉES (Cuisse + Genou + Botte) ===
        const createLeg = (sideX) => {
            const hipPivot = new THREE.Group();
            hipPivot.position.set(sideX, 0.82, 0);

            const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26, 6, 10), pantsMat);
            thigh.position.y = -0.18;
            thigh.castShadow = true;
            hipPivot.add(thigh);

            const kneePivot = new THREE.Group();
            kneePivot.position.set(0, -0.38, 0);
            hipPivot.add(kneePivot);

            const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.24, 6, 10), pantsMat);
            calf.position.y = -0.16;
            calf.castShadow = true;
            kneePivot.add(calf);

            const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.16, 10), bootMat);
            bootShaft.position.set(0, -0.32, 0.01);
            bootShaft.castShadow = true;
            kneePivot.add(bootShaft);

            const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.09, 0.31), bootMat);
            bootSole.position.set(0, -0.39, 0.05);
            bootSole.castShadow = true;
            kneePivot.add(bootSole);

            return { hipPivot, kneePivot };
        };

        this.leftLeg = createLeg(-0.14);
        this.rightLeg = createLeg(0.14);
        this.root.add(this.leftLeg.hipPivot, this.rightLeg.hipPivot);

        // === BASSIN & CEINTURON ===
        this.upperBody = new THREE.Group();
        this.upperBody.position.y = 0.84;
        this.root.add(this.upperBody);

        const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.18, 12), pantsMat);
        pelvis.scale.set(1.15, 1, 0.78);
        pelvis.position.y = 0.06;
        pelvis.castShadow = true;
        this.upperBody.add(pelvis);

        const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 12), strapMat);
        belt.scale.set(1.16, 1, 0.8);
        belt.position.y = 0.13;
        this.upperBody.add(belt);

        const buckle = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.065, 0.04),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
        );
        buckle.position.set(0, 0.13, 0.18);
        this.upperBody.add(buckle);

        // === TORSE & GILET TACTIQUE ===
        const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.52, 12), shirtMat);
        chest.scale.set(1.18, 1, 0.76);
        chest.position.y = 0.4;
        chest.castShadow = true;
        this.upperBody.add(chest);

        const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.235, 0.44, 12), vestMat);
        vest.scale.set(1.18, 1, 0.84);
        vest.position.y = 0.41;
        vest.castShadow = true;
        this.upperBody.add(vest);

        [-0.12, 0.12].forEach((px) => {
            const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.07), strapMat);
            pouch.position.set(px, 0.34, 0.21);
            this.upperBody.add(pouch);

            const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.26), strapMat);
            strap.position.set(px * 1.25, 0.65, 0);
            this.upperBody.add(strap);
        });

        const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.14), vestMat);
        backpack.position.set(0, 0.42, -0.22);
        backpack.castShadow = true;
        this.upperBody.add(backpack);

        // === COU & TÊTE SCULPTÉE ===
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 10), skinMat);
        neck.position.y = 0.7;
        this.upperBody.add(neck);

        this.headGroup = new THREE.Group();
        this.headGroup.position.set(0, 0.88, 0.01);
        this.upperBody.add(this.headGroup);

        const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), skinMat);
        cranium.scale.set(0.92, 1.08, 0.98);
        cranium.castShadow = true;
        this.headGroup.add(cranium);

        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.065, 6), skinMat);
        nose.rotation.x = Math.PI / 2;
        nose.position.set(0, -0.01, 0.185);
        this.headGroup.add(nose);

        [-0.17, 0.17].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), skinMat);
            ear.scale.set(0.5, 1, 0.8);
            ear.position.set(ex, 0, 0);
            this.headGroup.add(ear);
        });

        const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
        [-0.062, 0.062].forEach((eyeX) => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeWhiteMat);
            eye.position.set(eyeX, 0.025, 0.165);
            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), pupilMat);
            pupil.position.set(eyeX, 0.025, 0.182);
            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.02), hairMat);
            brow.position.set(eyeX, 0.055, 0.17);
            this.headGroup.add(eye, pupil, brow);
        });

        const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.192, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
        hairTop.scale.set(0.95, 1.06, 1.02);
        hairTop.position.set(0, 0.025, -0.01);
        hairTop.castShadow = true;
        this.headGroup.add(hairTop);

        // === BRAS & ARMES DÉTAILLÉES ===
        this.weaponPivot = new THREE.Group();
        this.weaponPivot.position.set(0.24, 0.52, 0.06);
        this.upperBody.add(this.weaponPivot);

        const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), shirtMat);
        this.weaponPivot.add(rightShoulder);

        const rightUpperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.22, 6, 8), shirtMat);
        rightUpperArm.rotation.x = Math.PI / 2 - 0.15;
        rightUpperArm.position.set(0, -0.04, 0.15);
        this.weaponPivot.add(rightUpperArm);

        const rightForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 6, 8), skinMat);
        rightForearm.rotation.x = Math.PI / 2;
        rightForearm.position.set(-0.04, -0.06, 0.36);
        this.weaponPivot.add(rightForearm);

        const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), shirtMat);
        leftShoulder.position.set(-0.48, 0, 0);
        this.weaponPivot.add(leftShoulder);

        const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 6, 8), skinMat);
        leftArm.rotation.x = Math.PI / 2;
        leftArm.rotation.z = -0.46;
        leftArm.position.set(-0.27, -0.07, 0.32);
        this.weaponPivot.add(leftArm);

        // --- Modèle 3D : Pistolet Tactique 9mm ---
        this.pistolMesh = new THREE.Group();
        this.pistolMesh.position.set(-0.05, -0.03, 0.5);

        const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.07), gunPolymerMat);
        pGrip.rotation.x = -0.22;
        pGrip.position.set(0, -0.06, 0.02);

        const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.065, 0.28), gunSteelMat);
        pSlide.position.set(0, 0.02, 0.12);

        const pBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.06, 8), gunSteelMat);
        pBarrel.rotation.x = Math.PI / 2;
        pBarrel.position.set(0, 0.025, 0.27);

        const pLightPod = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.11), gunPolymerMat);
        pLightPod.position.set(0, -0.025, 0.18);

        this.pistolMesh.add(pGrip, pSlide, pBarrel, pLightPod);
        this.weaponPivot.add(this.pistolMesh);

        // --- Modèle 3D : Fusil à Pompe 12-Gauge ---
        this.shotgunMesh = new THREE.Group();
        this.shotgunMesh.position.set(-0.05, -0.03, 0.44);
        this.shotgunMesh.visible = false;

        const sStock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.28), woodMat);
        sStock.rotation.x = -0.14;
        sStock.position.set(0, -0.04, -0.08);

        const sReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.085, 0.24), gunSteelMat);
        sReceiver.position.set(0, 0.01, 0.14);

        const sBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8), gunSteelMat);
        sBarrel.rotation.x = Math.PI / 2;
        sBarrel.position.set(0, 0.035, 0.48);

        const sTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), gunSteelMat);
        sTube.rotation.x = Math.PI / 2;
        sTube.position.set(0, 0.0, 0.44);

        const sPump = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.2, 10), woodMat);
        sPump.rotation.x = Math.PI / 2;
        sPump.position.set(0, -0.005, 0.42);

        this.shotgunMesh.add(sStock, sReceiver, sBarrel, sTube, sPump);
        this.weaponPivot.add(this.shotgunMesh);

        this.muzzlePoint = new THREE.Object3D();
        this.muzzlePoint.position.set(-0.05, 0.0, 0.85);
        this.weaponPivot.add(this.muzzlePoint);

        this.flashlight = new THREE.SpotLight(0xfffbeb, 3.4, 24, Math.PI / 5.2, 0.45, 1.05);
        this.flashlight.position.set(-0.05, -0.02, 0.72);
        this.flashlight.target.position.set(-0.05, -0.45, 8.5);
        this.flashlight.castShadow = true;
        this.flashlight.shadow.mapSize.width = 512;
        this.flashlight.shadow.mapSize.height = 512;
        this.weaponPivot.add(this.flashlight);
        this.weaponPivot.add(this.flashlight.target);

        this.scene.add(this.root);
    }

    _syncWeaponModel() {
        const isShotgun = this.currentWeaponId === 'shotgun';
        this.pistolMesh.visible = !isShotgun;
        this.shotgunMesh.visible = isShotgun;
        this.muzzlePoint.position.z = isShotgun ? 1.16 : 0.82;
    }

    get weapon() {
        return WEAPONS[this.currentWeaponId];
    }

    get damageMultiplier() {
        return 1 + this.upgradeLevels.damage * 0.18;
    }

    get fireRateMultiplier() {
        return 1 + this.upgradeLevels.fireRate * 0.15;
    }

    get reloadMultiplier() {
        return 1 + this.upgradeLevels.reloadSpeed * 0.2;
    }

    get speed() {
        return this.baseSpeed * (1 + this.upgradeLevels.moveSpeed * 0.1);
    }

    resetForSpawn(spawnPos) {
        this.root.position.set(spawnPos.x, 0, spawnPos.z);
        this.hp = this.maxHp;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.invulnTimer = 1.0;
        this._syncWeaponModel();
        Object.keys(this.ammoByWeapon).forEach((wId) => {
            this.ammoByWeapon[wId] = WEAPONS[wId].magSize;
        });
    }

    switchWeapon(weaponId) {
        if (!this.unlockedWeapons.includes(weaponId) || this.currentWeaponId === weaponId) return;
        this.currentWeaponId = weaponId;
        this.isReloading = false;
        this.reloadTimer = 0;
        this._syncWeaponModel();
        soundManager.playWeaponSwitch();
    }

    startReload(isAuto = false) {
        if (this.isReloading) return;
        const maxMag = this.weapon.magSize;
        if (this.ammoByWeapon[this.currentWeaponId] >= maxMag) return;

        this.isReloading = true;
        this.reloadDuration = this.weapon.reloadTime / this.reloadMultiplier;
        this.reloadTimer = this.reloadDuration;

        // En auto-reload (juste après le dernier tir), on décale de 0.22s pour que la détonation n'étouffe pas le "toc"
        const soundDelay = isAuto ? Math.min(0.22, this.reloadDuration * 0.35) : 0;
        soundManager.playReload(soundDelay);
    }

    update(dt, moveInput, aimPoint, mapBuilder) {
        if (this.fireCooldown > 0) this.fireCooldown -= dt;
        if (this.invulnTimer > 0) this.invulnTimer -= dt;

        this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, dt * 18);
        this.weaponPivot.position.z = 0.06 - this.recoilOffset;
        this.weaponPivot.rotation.x = this.isReloading ? 0.35 : -this.recoilOffset * 0.7;

        if (this.isReloading) {
            this.reloadTimer -= dt;
            if (this.reloadTimer <= 0) {
                this.isReloading = false;
                this.ammoByWeapon[this.currentWeaponId] = this.weapon.magSize;
            }
        }

        let mx = moveInput.x;
        let mz = moveInput.z;
        const len = Math.hypot(mx, mz);
        if (len > 0) {
            mx /= len;
            mz /= len;
            this.root.position.x += mx * this.speed * dt;
            this.root.position.z += mz * this.speed * dt;
            mapBuilder.resolveCircleCollision(this.root.position, this.radius);

            this.walkCycle += dt * 13.5;
            const swing = Math.sin(this.walkCycle);
            this.leftLeg.hipPivot.rotation.x = swing * 0.62;
            this.rightLeg.hipPivot.rotation.x = -swing * 0.62;

            this.leftLeg.kneePivot.rotation.x = Math.max(0, -swing) * 0.75;
            this.rightLeg.kneePivot.rotation.x = Math.max(0, swing) * 0.75;

            this.upperBody.position.y = 0.84 + Math.abs(Math.cos(this.walkCycle)) * 0.04;
            this.upperBody.rotation.x = 0.07;
        } else {
            this.idleTimer += dt * 2.5;
            this.leftLeg.hipPivot.rotation.x = THREE.MathUtils.lerp(this.leftLeg.hipPivot.rotation.x, 0, dt * 12);
            this.rightLeg.hipPivot.rotation.x = THREE.MathUtils.lerp(this.rightLeg.hipPivot.rotation.x, 0, dt * 12);
            this.leftLeg.kneePivot.rotation.x = THREE.MathUtils.lerp(this.leftLeg.kneePivot.rotation.x, 0, dt * 12);
            this.rightLeg.kneePivot.rotation.x = THREE.MathUtils.lerp(this.rightLeg.kneePivot.rotation.x, 0, dt * 12);
            this.upperBody.position.y = 0.84 + Math.sin(this.idleTimer) * 0.012;
            this.upperBody.rotation.x = THREE.MathUtils.lerp(this.upperBody.rotation.x, 0.02, dt * 10);
        }

        if (aimPoint) {
            const angle = Math.atan2(aimPoint.x - this.root.position.x, aimPoint.z - this.root.position.z);
            this.root.rotation.y = angle;
        }
    }

    tryFire() {
        if (this.isReloading || this.fireCooldown > 0) return null;

        const currentAmmo = this.ammoByWeapon[this.currentWeaponId];
        if (currentAmmo <= 0) {
            soundManager.playEmptyClick();
            this.startReload(false);
            return null;
        }

        const w = this.weapon;
        this.ammoByWeapon[this.currentWeaponId] = currentAmmo - 1;
        this.fireCooldown = 1 / (w.fireRate * this.fireRateMultiplier);
        this.recoilOffset = w.id === 'shotgun' ? 0.16 : 0.09;

        soundManager.playShot(w.id, w.pitchScale);

        const muzzleWorld = new THREE.Vector3();
        this.muzzlePoint.getWorldPosition(muzzleWorld);

        const baseAngle = this.root.rotation.y;
        const shots = [];

        for (let i = 0; i < w.pellets; i++) {
            const spreadAngle = baseAngle + (Math.random() - 0.5) * w.spread;
            shots.push({
                origin: muzzleWorld.clone(),
                dirX: Math.sin(spreadAngle),
                dirZ: Math.cos(spreadAngle),
                damage: Math.round(w.damage * this.damageMultiplier),
                range: w.range,
                knockback: w.knockback
            });
        }

        if (this.ammoByWeapon[this.currentWeaponId] === 0) {
            this.startReload(true);
        }

        return shots;
    }

    takeDamage(amount) {
        if (this.invulnTimer > 0 || this.hp <= 0) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.invulnTimer = 0.45;
        soundManager.playPlayerHurt();
        return true;
    }
}