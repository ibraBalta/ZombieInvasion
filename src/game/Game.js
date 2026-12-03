import * as THREE from 'three';
import {MAP_01_HOUSE} from '../config/maps/map01_house.js';
import {getWeaponStats, TOOLS, WEAPONS} from '../config/weapons.js';
import {MapBuilder} from './MapBuilder.js';
import {Player} from './Player.js';
import {Zombie} from './Zombie.js';
import {EffectsManager} from './EffectsManager.js';
import {WaveManager} from './WaveManager.js';
import {UIManager} from '../ui/UIManager.js';
import {DevTools} from '../debug/DevTools.js';
import {soundManager} from '../audio/SoundManager.js';
import {cgSDK} from '../sdk/CrazyGamesManager.js';

export class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.state = 'PLAYING';
        this.lastTime = 0;
        this.shakeIntensity = 0;
        this.activeGrenades = [];

        this._initThree();
        this._initEntities();
        this._initInputs();
        this._loadProgress();

        this.ui = new UIManager({
            onUpgradeItem: (category, itemId, cost) => this._handleUpgradeItem(category, itemId, cost),
            onToggleEquipWeapon: (weaponId) => this._handleToggleEquipWeapon(weaponId),
            onToggleEquipTool: (toolId) => this._handleToggleEquipTool(toolId),
            onSelectWeaponSlot: (slotIndex) => {
                if (this.state === 'PLAYING') this.player.switchWeaponSlot(slotIndex);
            },
            onThrowTool: () => {
                if (this.state === 'PLAYING') this._throwPlayerTool();
            },
            onOpenDeathShop: () => {
                this.ui.openUpgradeShop(this.player, this.checkpointWave, { fromDeath: true });
            },
            onNextWave: () => this._startWave(this.waveManager.currentWave + 1),
            onRestartCheckpoint: () => this._restartAtCheckpoint()
        });

        this.devTools = new DevTools(this);

        this._startWave(this.checkpointWave);
        cgSDK.gameplayStart();

        this.lastTime = performance.now();
        requestAnimationFrame((t) => this._loop(t));
    }

    _initThree() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0b0f17);
        this.scene.fog = new THREE.FogExp2(0x0b0f17, 0.014);

        this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 1.5, 110);
        this.cameraOffset = new THREE.Vector3(0, 18.0, 12.5);
        this.camera.position.copy(this.cameraOffset);

        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const ambient = new THREE.AmbientLight(0x94a3b8, 0.58);
        this.scene.add(ambient);

        const moonLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
        moonLight.position.set(-14, 24, 12);
        this.scene.add(moonLight);

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    _initEntities() {
        this.currentMap = MAP_01_HOUSE;
        this.mapBuilder = new MapBuilder(this.scene);
        this.mapBuilder.build(this.currentMap);

        this.player = new Player(this.scene);
        this.effects = new EffectsManager(this.scene, this.mapBuilder);
        this.waveManager = new WaveManager(this.currentMap);
        this.zombies = [];

        const reticleGeo = new THREE.RingGeometry(0.18, 0.28, 20);
        reticleGeo.rotateX(-Math.PI / 2);
        this.reticle = new THREE.Mesh(
            reticleGeo,
            new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.78,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -10,
                polygonOffsetUnits: -10
            })
        );
        this.reticle.position.y = 0.04;
        this.reticle.renderOrder = 12;
        this.scene.add(this.reticle);
    }

    _initInputs() {
        this.keys = { up: false, down: false, left: false, right: false };
        this.mouseNDC = new THREE.Vector2();
        this.raycaster = new THREE.Raycaster();
        this.aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1);
        this.aimWorldPoint = new THREE.Vector3();
        this.isMouseDown = false;

        const unlockAudio = () => soundManager.unlock();

        window.addEventListener('keydown', (e) => {
            unlockAudio();
            switch (e.code) {
                case 'KeyW':
                case 'KeyZ':
                case 'ArrowUp':
                    this.keys.up = true;
                    break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.down = true;
                    break;
                case 'KeyA':
                case 'KeyQ':
                case 'ArrowLeft':
                    this.keys.left = true;
                    break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = true;
                    break;
                case 'KeyR':
                    if (this.state === 'PLAYING') this.player.startReload();
                    break;
                case 'Digit1':
                    if (this.state === 'PLAYING') this.player.switchWeaponSlot(0);
                    break;
                case 'Digit2':
                    if (this.state === 'PLAYING') this.player.switchWeaponSlot(1);
                    break;
                case 'Digit3':
                    if (this.state === 'PLAYING') this.player.switchWeaponSlot(2);
                    break;
                case 'KeyG':
                case 'Space':
                    if (this.state === 'PLAYING') this._throwPlayerTool();
                    break;
            }
        });

        window.addEventListener('keyup', (e) => {
            switch (e.code) {
                case 'KeyW':
                case 'KeyZ':
                case 'ArrowUp':
                    this.keys.up = false;
                    break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.down = false;
                    break;
                case 'KeyA':
                case 'KeyQ':
                case 'ArrowLeft':
                    this.keys.left = false;
                    break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = false;
                    break;
            }
        });

        window.addEventListener('mousemove', (e) => {
            this.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        window.addEventListener(
            'wheel',
            (e) => {
                if (this.state === 'PLAYING' && Math.abs(e.deltaY) > 0) {
                    this.player.cycleWeapon(e.deltaY > 0 ? 1 : -1);
                }
            },
            { passive: true }
        );

        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

        this.canvas.addEventListener('mousedown', (e) => {
            unlockAudio();
            if (e.button === 0) {
                this.isMouseDown = true;
            } else if (e.button === 2 && this.state === 'PLAYING') {
                this._throwPlayerTool();
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 0) {
                this.isMouseDown = false;
            }
        });
    }

    get checkpointWave() {
        return Math.floor((this.waveManager.currentWave - 1) / 5) * 5 + 1;
    }

    _saveProgress() {
        cgSDK.saveData('deadhouse_save_v2', {
            cash: this.player.cash,
            characterLevels: this.player.characterLevels,
            weaponLevels: this.player.weaponLevels,
            toolLevels: this.player.toolLevels,
            equippedWeapons: this.player.equippedWeapons,
            equippedTools: this.player.equippedTools,
            maxHp: this.player.maxHp,
            checkpointWave: this.checkpointWave
        });
    }

    _loadProgress() {
        const saved = cgSDK.loadData('deadhouse_save_v2');
        if (saved) {
            this.player.cash = saved.cash ?? 0;
            this.player.characterLevels = { ...this.player.characterLevels, ...saved.characterLevels };
            this.player.weaponLevels = { ...this.player.weaponLevels, ...saved.weaponLevels };
            if ((this.player.weaponLevels.knife || 0) < 1) this.player.weaponLevels.knife = 1;
            this.player.toolLevels = { ...this.player.toolLevels, ...saved.toolLevels };
            this.player.equippedWeapons =
                Array.isArray(saved.equippedWeapons) && saved.equippedWeapons.length > 0
                    ? saved.equippedWeapons.slice(0, 3)
                    : ['knife'];
            this.player.equippedTools = Array.isArray(saved.equippedTools) ? saved.equippedTools.slice(0, 2) : [];
            this.player.maxHp = saved.maxHp ?? 100;
            this.player.currentWeaponId = this.player.equippedWeapons[0];
            this.player.refillAllAmmo();
            this.waveManager.currentWave = saved.checkpointWave ?? 1;
        }
    }

    resetFullGame() {
        try {
            if (window.CrazyGames?.SDK?.environment !== 'disabled' && window.CrazyGames?.SDK?.data) {
                window.CrazyGames.SDK.data.removeItem('deadhouse_save_v2');
                window.CrazyGames.SDK.data.removeItem('deadhouse_save_v1');
            }
            localStorage.removeItem('deadhouse_save_v2');
            localStorage.removeItem('deadhouse_save_v1');
        } catch (_) {}

        this.player.cash = 0;
        this.player.maxHp = 100;
        this.player.hp = 100;
        this.player.characterLevels = { maxHp: 0, moveSpeed: 0 };
        this.player.weaponLevels = { knife: 1, pistol: 0, shotgun: 0 };
        this.player.toolLevels = { grenade: 0 };
        this.player.equippedWeapons = ['knife'];
        this.player.equippedTools = [];
        this.player.currentWeaponId = 'knife';
        this.player.refillAllAmmo();
        this.player._syncWeaponModel();

        this.ui.els.shopModal.classList.remove('active');
        this.ui.els.endModal.classList.remove('active');
        this.effects.clearDecals();
        this._saveProgress();
        this._startWave(1);
    }

    _startWave(waveNum) {
        this.zombies.forEach((z) => z.dispose());
        this.zombies = [];
        this._clearActiveGrenades();

        if (waveNum === this.checkpointWave) {
            this.player.resetForSpawn(this.currentMap.playerSpawn);
        } else {
            this.player.refillAllAmmo();
            this.player.isReloading = false;
            this.player.toolCooldown = 0;
            if (!this.player.equippedWeapons.includes(this.player.currentWeaponId)) {
                this.player.currentWeaponId = this.player.equippedWeapons[0] || 'knife';
            }
            this.player._syncWeaponModel();
        }

        this.waveManager.startWave(waveNum);
        this.state = 'PLAYING';
        cgSDK.setGameContext({ level: 1, wave: waveNum });
        cgSDK.gameplayStart();
    }

    _restartAtCheckpoint() {
        const targetWave = this.checkpointWave;
        this.effects.clearDecals();
        this._startWave(targetWave);
    }

    completeCurrentWave() {
        this.zombies.forEach((z) => z.dispose());
        this.zombies = [];
        this._clearActiveGrenades();

        soundManager.playWaveClear();
        cgSDK.gameplayStop();
        this._saveProgress();

        if (this.waveManager.currentWave >= this.waveManager.totalWaves) {
            this.state = 'ENDED';
            cgSDK.reportProgress(100);
            cgSDK.happytime();
            this.waveManager.currentWave = 1;
            this._saveProgress();
            this.ui.showEndScreen(true, 1);
        } else {
            this.state = 'SHOP';
            this.ui.openUpgradeShop(this.player, this.waveManager.currentWave + 1);
        }
    }

    _handleUpgradeItem(category, itemId, cost) {
        if (this.player.cash < cost) return false;

        if (category === 'character') {
            const currentLvl = this.player.characterLevels[itemId] || 0;
            if (currentLvl >= 10) return false;
            this.player.cash -= cost;
            this.player.characterLevels[itemId] = currentLvl + 1;

            if (itemId === 'maxHp') {
                this.player.maxHp += 25;
                this.player.hp = this.player.maxHp;
            }
        } else if (category === 'weapons') {
            const cfg = WEAPONS[itemId];
            const currentLvl = this.player.weaponLevels[itemId] || 0;
            if (!cfg || currentLvl >= cfg.maxLevel) return false;

            this.player.cash -= cost;
            const nextLvl = currentLvl + 1;
            this.player.weaponLevels[itemId] = nextLvl;

            if (currentLvl === 0 && !this.player.equippedWeapons.includes(itemId) && this.player.equippedWeapons.length < 3) {
                this.player.equippedWeapons.push(itemId);
                this.player.currentWeaponId = itemId;
                this.player._syncWeaponModel();
            }

            const newStats = getWeaponStats(itemId, nextLvl);
            this.player.ammoByWeapon[itemId] = newStats.magSize;
        } else if (category === 'tools') {
            const cfg = TOOLS[itemId];
            const currentLvl = this.player.toolLevels[itemId] || 0;
            if (!cfg || currentLvl >= cfg.maxLevel) return false;

            this.player.cash -= cost;
            this.player.toolLevels[itemId] = currentLvl + 1;

            if (currentLvl === 0 && !this.player.equippedTools.includes(itemId) && this.player.equippedTools.length < 2) {
                this.player.equippedTools.push(itemId);
            }
        } else {
            return false;
        }

        soundManager.playCash();
        this._saveProgress();
        return true;
    }

    _handleToggleEquipWeapon(weaponId) {
        const ok = this.player.toggleEquipWeapon(weaponId);
        if (ok) {
            soundManager.playWeaponSwitch();
            this._saveProgress();
        }
        return ok;
    }

    _handleToggleEquipTool(toolId) {
        const ok = this.player.toggleEquipTool(toolId);
        if (ok) {
            soundManager.playWeaponSwitch();
            this._saveProgress();
        }
        return ok;
    }

    _firePlayerWeapon() {
        const attack = this.player.tryFire();
        if (!attack) return;

        // 1. Coup de couteau (corps à corps, sans effet visuel blanc)
        if (attack.type === 'melee') {
            this.shakeIntensity = Math.min(0.24, this.shakeIntensity + 0.06);

            const forwardX = Math.sin(attack.angle);
            const forwardZ = Math.cos(attack.angle);
            const cosHalfArc = Math.cos(attack.arc * 0.55);
            let hitAny = false;

            for (let i = 0; i < this.zombies.length; i++) {
                const z = this.zombies[i];
                if (z.dead) continue;

                const dx = z.root.position.x - attack.origin.x;
                const dz = z.root.position.z - attack.origin.z;
                const dist = Math.hypot(dx, dz);
                if (dist > attack.range + z.radius) continue;

                const dirX = dist > 0.001 ? dx / dist : forwardX;
                const dirZ = dist > 0.001 ? dz / dist : forwardZ;
                const dot = dirX * forwardX + dirZ * forwardZ;

                if (dot >= cosHalfArc || dist < 0.9) {
                    const wallDist = this.mapBuilder.raycastWall(
                        new THREE.Vector3(attack.origin.x, 1.0, attack.origin.z),
                        dirX,
                        dirZ,
                        dist
                    );
                    if (wallDist < dist - 0.15) continue;

                    hitAny = true;
                    const hitPos = new THREE.Vector3(z.root.position.x, 1.0, z.root.position.z);
                    this.effects.spawnImpact(hitPos, true);

                    const killed = z.takeDamage(attack.damage, dirX, dirZ, attack.knockback);
                    if (killed) {
                        this.player.cash += z.reward;
                        if (z.isBoss) cgSDK.happytime();
                    }
                }
            }

            if (hitAny) {
                soundManager.playHitFlesh();
            }
            return;
        }

        // 2. Tir d'arme à feu
        this.shakeIntensity = Math.min(
            0.32,
            this.shakeIntensity + (this.player.currentWeaponId === 'shotgun' ? 0.22 : 0.085)
        );

        attack.shots.forEach((shot) => {
            let hitDist = this.mapBuilder.raycastWall(shot.origin, shot.dirX, shot.dirZ, shot.range);
            let hitZombie = null;

            for (let i = 0; i < this.zombies.length; i++) {
                const z = this.zombies[i];
                if (z.dead) continue;

                const toZx = z.root.position.x - shot.origin.x;
                const toZz = z.root.position.z - shot.origin.z;
                const proj = toZx * shot.dirX + toZz * shot.dirZ;
                if (proj < 0 || proj > hitDist) continue;

                const perpSq = toZx * toZx + toZz * toZz - proj * proj;
                if (perpSq <= z.radius * z.radius) {
                    hitDist = proj;
                    hitZombie = z;
                }
            }

            const endPoint = new THREE.Vector3(
                shot.origin.x + shot.dirX * hitDist,
                shot.origin.y,
                shot.origin.z + shot.dirZ * hitDist
            );
            this.effects.spawnBulletTracer(shot.origin, endPoint);

            if (hitZombie) {
                soundManager.playHitFlesh();
                this.effects.spawnImpact(endPoint, true);

                const killed = hitZombie.takeDamage(shot.damage, shot.dirX, shot.dirZ, shot.knockback);
                if (killed) {
                    this.player.cash += hitZombie.reward;
                    if (hitZombie.isBoss) {
                        cgSDK.happytime();
                    }
                }
            } else if (hitDist < shot.range) {
                soundManager.playHitWall();
                this.effects.spawnImpact(endPoint, false);
            }
        });
    }

    _throwPlayerTool() {
        const thrown = this.player.tryThrowTool(this.aimWorldPoint);
        if (!thrown) return;

        const mesh = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.24, 10),
            new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.5, metalness: 0.3 })
        );
        const led = new THREE.Mesh(
            new THREE.SphereGeometry(0.05, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0xef4444 })
        );
        led.position.y = 0.14;
        mesh.add(body, led);
        mesh.position.copy(thrown.startPos);
        this.scene.add(mesh);

        const warnGeo = new THREE.RingGeometry(thrown.stats.radius - 0.12, thrown.stats.radius, 28);
        warnGeo.rotateX(-Math.PI / 2);
        const warnMesh = new THREE.Mesh(
            warnGeo,
            new THREE.MeshBasicMaterial({
                color: 0xef4444,
                transparent: true,
                opacity: 0.42,
                side: THREE.DoubleSide,
                depthWrite: false
            })
        );
        const groundY = this.mapBuilder.getMaxSurfaceHeightInRadius(thrown.targetPos.x, thrown.targetPos.z, 0.3) + 0.02;
        warnMesh.position.set(thrown.targetPos.x, groundY, thrown.targetPos.z);
        this.scene.add(warnMesh);

        this.activeGrenades.push({
            mesh,
            warnMesh,
            startPos: thrown.startPos,
            targetPos: new THREE.Vector3(thrown.targetPos.x, groundY + 0.12, thrown.targetPos.z),
            stats: thrown.stats,
            elapsed: 0,
            fuseTime: thrown.stats.fuseTime
        });
    }

    _updateGrenades(dt) {
        for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
            const g = this.activeGrenades[i];
            g.elapsed += dt;
            const t = Math.min(1, g.elapsed / g.fuseTime);

            const arcHeight =
                t < 0.65 ? Math.sin((t / 0.65) * Math.PI) * 2.4 : Math.sin(((t - 0.65) / 0.35) * Math.PI) * 0.45;
            g.mesh.position.lerpVectors(g.startPos, g.targetPos, Math.min(1, t * 1.15));
            g.mesh.position.y += arcHeight;
            g.mesh.rotation.x += dt * 11;
            g.mesh.rotation.z += dt * 8;
            g.warnMesh.material.opacity = 0.25 + Math.abs(Math.sin(g.elapsed * 18)) * 0.45;

            if (g.elapsed >= g.fuseTime) {
                this._detonateGrenade(g);
                this.scene.remove(g.mesh);
                this.scene.remove(g.warnMesh);
                g.warnMesh.geometry.dispose();
                g.warnMesh.material.dispose();
                this.activeGrenades.splice(i, 1);
            }
        }
    }

    _detonateGrenade(g) {
        soundManager.playExplosion();
        this.effects.spawnExplosion(g.targetPos, g.stats.radius);
        this.shakeIntensity = Math.min(0.5, this.shakeIntensity + 0.42);

        for (let i = 0; i < this.zombies.length; i++) {
            const z = this.zombies[i];
            if (z.dead) continue;

            const dx = z.root.position.x - g.targetPos.x;
            const dz = z.root.position.z - g.targetPos.z;
            const dist = Math.hypot(dx, dz);

            if (dist <= g.stats.radius + z.radius) {
                const falloff = Math.max(0.55, 1 - (dist / (g.stats.radius + z.radius)) * 0.45);
                const dmg = Math.round(g.stats.damage * falloff);
                const dirX = dist > 0.01 ? dx / dist : 0;
                const dirZ = dist > 0.01 ? dz / dist : 1;

                this.effects.spawnImpact(new THREE.Vector3(z.root.position.x, 1.0, z.root.position.z), true);
                const killed = z.takeDamage(dmg, dirX, dirZ, 12.0);
                if (killed) {
                    this.player.cash += z.reward;
                    if (z.isBoss) cgSDK.happytime();
                }
            }
        }
    }

    _clearActiveGrenades() {
        this.activeGrenades.forEach((g) => {
            this.scene.remove(g.mesh);
            this.scene.remove(g.warnMesh);
            g.warnMesh.geometry.dispose();
            g.warnMesh.material.dispose();
        });
        this.activeGrenades = [];
    }

    _loop(now) {
        requestAnimationFrame((t) => this._loop(t));

        const dt = Math.min((now - this.lastTime) / 1000, 0.1);
        this.lastTime = now;

        if (this.state === 'PLAYING') {
            this._updatePlaying(dt);
        }

        this.effects.update(dt);
        this.renderer.render(this.scene, this.camera);
    }

    _updatePlaying(dt) {
        const moveVec = {
            x: (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0) + this.ui.touchMoveVec.x,
            z: (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0) + this.ui.touchMoveVec.z
        };

        if (cgSDK.deviceType !== 'desktop' && this.ui.touchAimVec.active) {
            this.aimWorldPoint.set(
                this.player.root.position.x + this.ui.touchAimVec.x * 6,
                1.1,
                this.player.root.position.z + this.ui.touchAimVec.z * 6
            );
            this.isMouseDown = true;
        } else {
            if (cgSDK.deviceType !== 'desktop') this.isMouseDown = false;
            this.raycaster.setFromCamera(this.mouseNDC, this.camera);
            this.raycaster.ray.intersectPlane(this.aimPlane, this.aimWorldPoint);
        }

        const reticleY =
            this.mapBuilder.getMaxSurfaceHeightInRadius(this.aimWorldPoint.x, this.aimWorldPoint.z, 0.3) + 0.022;
        this.reticle.position.set(this.aimWorldPoint.x, reticleY, this.aimWorldPoint.z);

        this.player.update(dt, moveVec, this.aimWorldPoint, this.mapBuilder);
        this._updateGrenades(dt);

        if (this.isMouseDown) {
            this._firePlayerWeapon();
        }

        const waveCleared = this.waveManager.update(dt, this.zombies.length, (type, spawnPt) => {
            const z = new Zombie(this.scene, type, spawnPt, this.waveManager.currentWave);
            this.zombies.push(z);
        });

        let activeBoss = null;
        for (let i = this.zombies.length - 1; i >= 0; i--) {
            const z = this.zombies[i];
            if (z.dead) {
                z.dispose();
                this.zombies.splice(i, 1);
                continue;
            }
            if (z.isBoss) activeBoss = z;
            z.update(dt, this.player, this.zombies, this.mapBuilder, this.camera);
        }

        this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
        const shakeX = (Math.random() - 0.5) * this.shakeIntensity;
        const shakeZ = (Math.random() - 0.5) * this.shakeIntensity;

        const targetCamX = this.player.root.position.x * 0.78 + this.cameraOffset.x + shakeX;
        const targetCamZ = this.player.root.position.z * 0.78 + this.cameraOffset.z + shakeZ;
        this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetCamX, dt * 7);
        this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetCamZ, dt * 7);
        this.camera.lookAt(
            this.player.root.position.x * 0.78,
            0.5,
            this.player.root.position.z * 0.78
        );

        const totalRemaining = this.zombies.length + this.waveManager.remainingCount;
        this.ui.updateHUD(
            this.player,
            this.waveManager.currentWave,
            this.waveManager.totalWaves,
            totalRemaining,
            activeBoss
        );

        if (this.player.hp <= 0) {
            this.state = 'ENDED';
            cgSDK.gameplayStop();
            this._saveProgress();
            this.ui.showEndScreen(false, this.checkpointWave);
            return;
        }

        if (waveCleared) {
            this.completeCurrentWave();
        }
    }
}