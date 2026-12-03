import * as THREE from 'three';
import {getToolStats, getWeaponStats, WEAPONS} from '../config/weapons.js';
import {soundManager} from '../audio/SoundManager.js';

export class Player {
    constructor(scene) {
        this.scene = scene;
        this.radius = 0.42;

        this.maxHp = 100;
        this.hp = 100;
        this.baseSpeed = 6.4;
        this.cash = 0;

        // Progression (Character max 10, Weapons max 5, Tools max 5)
        this.characterLevels = {
            maxHp: 0,
            moveSpeed: 0
        };

        // Level 0 = locked, 1..5 = unlocked & upgraded
        this.weaponLevels = {
            knife: 1,
            pistol: 0,
            shotgun: 0
        };

        this.toolLevels = {
            grenade: 0
        };

        // Loadout (max 3 weapons, max 2 tools)
        this.equippedWeapons = ['knife'];
        this.equippedTools = [];

        this.currentWeaponId = 'knife';
        this.ammoByWeapon = {
            knife: 0,
            pistol: getWeaponStats('pistol', 1).magSize,
            shotgun: getWeaponStats('shotgun', 1).magSize
        };

        this.fireCooldown = 0;
        this.meleeSwingTimer = 0;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.reloadDuration = 1;
        this.toolCooldown = 0;
        this.invulnTimer = 0;
        this.walkCycle = 0;
        this.idleTimer = 0;
        this.recoilOffset = 0;

        this._buildMesh();
        this._syncWeaponModel();
    }

    _buildMesh() {
        this.root = new THREE.Group();

        const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ab7f, roughness: 0.62 });
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x231712, roughness: 0.88 });
        const shirtMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
        const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.12 });
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
        const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 });
        const bootMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.45, metalness: 0.15 });
        const gunSteelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.82, roughness: 0.25 });
        const bladeSteelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
        const gunPolymerMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.2, roughness: 0.6 });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.65 });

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

        // === BRAS & ARMES ===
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

        // --- Modèle 3D : Couteau de Combat ---
        this.knifeMesh = new THREE.Group();
        this.knifeMesh.position.set(-0.05, -0.04, 0.5);

        const kHandle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.16), gunPolymerMat);
        const kGuard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.025), gunSteelMat);
        kGuard.position.set(0, 0, 0.085);
        const kBlade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.048, 0.28), bladeSteelMat);
        kBlade.position.set(0, 0.005, 0.23);

        this.knifeMesh.add(kHandle, kGuard, kBlade);
        this.weaponPivot.add(this.knifeMesh);

        // --- Modèle 3D : Pistolet Tactique 9mm ---
        this.pistolMesh = new THREE.Group();
        this.pistolMesh.position.set(-0.05, -0.03, 0.5);
        this.pistolMesh.visible = false;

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
        this.knifeMesh.visible = this.currentWeaponId === 'knife';
        this.pistolMesh.visible = this.currentWeaponId === 'pistol';
        this.shotgunMesh.visible = this.currentWeaponId === 'shotgun';
        this.muzzlePoint.position.z =
            this.currentWeaponId === 'shotgun' ? 1.16 : this.currentWeaponId === 'pistol' ? 0.82 : 0.75;
    }

    get weapon() {
        const lvl = Math.max(1, this.weaponLevels[this.currentWeaponId] || 1);
        return getWeaponStats(this.currentWeaponId, lvl);
    }

    get activeTool() {
        if (this.equippedTools.length === 0) return null;
        const toolId = this.equippedTools[0];
        const lvl = Math.max(1, this.toolLevels[toolId] || 1);
        return getToolStats(toolId, lvl);
    }

    get speed() {
        return this.baseSpeed * (1 + this.characterLevels.moveSpeed * 0.08);
    }

    resetForSpawn(spawnPos) {
        this.root.position.set(spawnPos.x, 0, spawnPos.z);
        this.hp = this.maxHp;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.toolCooldown = 0;
        this.invulnTimer = 1.0;

        if (!this.equippedWeapons.includes(this.currentWeaponId)) {
            this.currentWeaponId = this.equippedWeapons[0] || 'knife';
        }
        this._syncWeaponModel();
        this.refillAllAmmo();
    }

    refillAllAmmo() {
        Object.keys(WEAPONS).forEach((wId) => {
            const lvl = Math.max(1, this.weaponLevels[wId] || 1);
            const stats = getWeaponStats(wId, lvl);
            this.ammoByWeapon[wId] = stats.magSize;
        });
    }

    toggleEquipWeapon(weaponId) {
        if ((this.weaponLevels[weaponId] || 0) <= 0) return false;
        const idx = this.equippedWeapons.indexOf(weaponId);
        if (idx !== -1) {
            if (this.equippedWeapons.length <= 1) return false; // Toujours garder au moins 1 arme équipée
            this.equippedWeapons.splice(idx, 1);
            if (this.currentWeaponId === weaponId) {
                this.currentWeaponId = this.equippedWeapons[0];
                this.isReloading = false;
                this._syncWeaponModel();
            }
            return true;
        }

        if (this.equippedWeapons.length >= 3) return false;
        this.equippedWeapons.push(weaponId);
        return true;
    }

    toggleEquipTool(toolId) {
        if ((this.toolLevels[toolId] || 0) <= 0) return false;
        const idx = this.equippedTools.indexOf(toolId);
        if (idx !== -1) {
            this.equippedTools.splice(idx, 1);
            return true;
        }

        if (this.equippedTools.length >= 2) return false;
        this.equippedTools.push(toolId);
        return true;
    }

    switchWeaponSlot(slotIndex) {
        const weaponId = this.equippedWeapons[slotIndex];
        if (!weaponId || this.currentWeaponId === weaponId) return;
        this.currentWeaponId = weaponId;
        this.isReloading = false;
        this.reloadTimer = 0;
        this._syncWeaponModel();
        soundManager.playWeaponSwitch();
    }

    cycleWeapon(dir = 1) {
        if (this.equippedWeapons.length <= 1) return;
        const idx = this.equippedWeapons.indexOf(this.currentWeaponId);
        const nextIdx = (idx + dir + this.equippedWeapons.length) % this.equippedWeapons.length;
        this.switchWeaponSlot(nextIdx);
    }

    startReload(isAuto = false) {
        if (this.weapon.type === 'melee' || this.isReloading) return;
        const maxMag = this.weapon.magSize;
        if (this.ammoByWeapon[this.currentWeaponId] >= maxMag) return;

        this.isReloading = true;
        this.reloadDuration = this.weapon.reloadTime;
        this.reloadTimer = this.reloadDuration;

        const soundDelay = isAuto ? Math.min(0.22, this.reloadDuration * 0.35) : 0;
        soundManager.playReload(soundDelay);
    }

    update(dt, moveInput, aimPoint, mapBuilder) {
        if (this.fireCooldown > 0) this.fireCooldown -= dt;
        if (this.toolCooldown > 0) this.toolCooldown -= dt;
        if (this.invulnTimer > 0) this.invulnTimer -= dt;
        if (this.meleeSwingTimer > 0) this.meleeSwingTimer = Math.max(0, this.meleeSwingTimer - dt);

        this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, dt * 18);
        this.weaponPivot.position.z = 0.06 - this.recoilOffset;

        if (this.currentWeaponId === 'knife' && this.meleeSwingTimer > 0) {
            const swingPhase = Math.sin((this.meleeSwingTimer / 0.18) * Math.PI);
            this.weaponPivot.rotation.y = swingPhase * 0.95;
            this.weaponPivot.rotation.x = -swingPhase * 0.25;
        } else {
            this.weaponPivot.rotation.y = THREE.MathUtils.lerp(this.weaponPivot.rotation.y, 0, dt * 20);
            this.weaponPivot.rotation.x = this.isReloading ? 0.35 : -this.recoilOffset * 0.7;
        }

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
            mapBuilder.resolveCircleCollision(this.root.position, this.radius, true);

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
            this.root.rotation.y = Math.atan2(aimPoint.x - this.root.position.x, aimPoint.z - this.root.position.z);
        }
    }

    tryFire() {
        if (this.isReloading || this.fireCooldown > 0) return null;

        const w = this.weapon;

        // Attaque au couteau (corps à corps)
        if (w.type === 'melee') {
            this.fireCooldown = 1 / w.fireRate;
            this.meleeSwingTimer = 0.18;
            this.recoilOffset = -0.14;
            soundManager.playKnifeSlash();

            return {
                type: 'melee',
                origin: this.root.position.clone(),
                angle: this.root.rotation.y,
                damage: w.damage,
                range: w.range,
                arc: w.arc,
                knockback: w.knockback
            };
        }

        // Attaque arme à feu
        const currentAmmo = this.ammoByWeapon[this.currentWeaponId];
        if (currentAmmo <= 0) {
            soundManager.playEmptyClick();
            this.startReload(false);
            return null;
        }

        this.ammoByWeapon[this.currentWeaponId] = currentAmmo - 1;
        this.fireCooldown = 1 / w.fireRate;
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
                damage: w.damage,
                range: w.range,
                knockback: w.knockback
            });
        }

        if (this.ammoByWeapon[this.currentWeaponId] === 0) {
            this.startReload(true);
        }

        return {
            type: 'ranged',
            shots
        };
    }

    tryThrowTool(aimPoint) {
        const tool = this.activeTool;
        if (!tool || this.toolCooldown > 0 || !aimPoint) return null;

        this.toolCooldown = tool.cooldown;
        soundManager.playGrenadeThrow();

        const dx = aimPoint.x - this.root.position.x;
        const dz = aimPoint.z - this.root.position.z;
        const dist = Math.hypot(dx, dz);
        const clampedDist = Math.min(tool.throwRange, Math.max(1.2, dist));
        const angle = dist > 0.01 ? Math.atan2(dx, dz) : this.root.rotation.y;

        return {
            startPos: new THREE.Vector3(this.root.position.x, 1.15, this.root.position.z),
            targetPos: new THREE.Vector3(
                this.root.position.x + Math.sin(angle) * clampedDist,
                0.15,
                this.root.position.z + Math.cos(angle) * clampedDist
            ),
            stats: tool
        };
    }

    takeDamage(amount) {
        if (this.invulnTimer > 0 || this.hp <= 0) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.invulnTimer = 0.45;
        soundManager.playPlayerHurt();
        return true;
    }
}