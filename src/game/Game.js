import * as THREE from 'three';
import { MAP_01_HOUSE } from '../config/maps/map01_house.js';
import { MapBuilder } from './MapBuilder.js';
import { Player } from './Player.js';
import { Zombie } from './Zombie.js';
import { EffectsManager } from './EffectsManager.js';
import { WaveManager } from './WaveManager.js';
import { UIManager } from '../ui/UIManager.js';
import { soundManager } from '../audio/SoundManager.js';
import { cgSDK } from '../sdk/CrazyGamesManager.js';

export class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.state = 'PLAYING';
        this.lastTime = 0;
        this.shakeIntensity = 0;

        this._initThree();
        this._initEntities();
        this._initInputs();
        this._loadProgress();

        this.ui = new UIManager({
            onBuyUpgrade: (upg, cost) => this._handleBuyUpgrade(upg, cost),
            onNextWave: () => this._startWave(this.waveManager.currentWave + 1),
            onRestartCheckpoint: () => this._restartAtCheckpoint()
        });

        this._startWave(this.checkpointWave);
        cgSDK.gameplayStart();

        this.lastTime = performance.now();
        requestAnimationFrame((t) => this._loop(t));
    }

    _initThree() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0b0f17);
        this.scene.fog = new THREE.FogExp2(0x0b0f17, 0.014);

        // Plan proche à 1.5 (au lieu de 0.1) : multiplie par 15x la précision du depth-buffer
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
                    if (this.state === 'PLAYING') this.player.switchWeapon('pistol');
                    break;
                case 'Digit2':
                    if (this.state === 'PLAYING') this.player.switchWeapon('shotgun');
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

        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) {
                unlockAudio();
                this.isMouseDown = true;
            }
        });

        window.addEventListener('mouseup', () => {
            this.isMouseDown = false;
        });
    }

    get checkpointWave() {
        return Math.floor((this.waveManager.currentWave - 1) / 5) * 5 + 1;
    }

    _saveProgress() {
        cgSDK.saveData('deadhouse_save_v1', {
            cash: this.player.cash,
            upgradeLevels: this.player.upgradeLevels,
            unlockedWeapons: this.player.unlockedWeapons,
            maxHp: this.player.maxHp,
            checkpointWave: this.checkpointWave
        });
    }

    _loadProgress() {
        const saved = cgSDK.loadData('deadhouse_save_v1');
        if (saved) {
            this.player.cash = saved.cash ?? 0;
            this.player.upgradeLevels = { ...this.player.upgradeLevels, ...saved.upgradeLevels };
            this.player.unlockedWeapons = saved.unlockedWeapons ?? ['pistol'];
            this.player.maxHp = saved.maxHp ?? 100;
            this.waveManager.currentWave = saved.checkpointWave ?? 1;
        }
    }

    _startWave(waveNum) {
        this.zombies.forEach((z) => z.dispose());
        this.zombies = [];

        if (waveNum === this.checkpointWave) {
            this.player.resetForSpawn(this.currentMap.playerSpawn);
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

    _handleBuyUpgrade(upg, cost) {
        if (this.player.cash < cost) return false;
        this.player.cash -= cost;
        this.player.upgradeLevels[upg.id] = (this.player.upgradeLevels[upg.id] || 0) + 1;

        if (upg.id === 'maxHp') {
            this.player.maxHp += 25;
            this.player.hp = this.player.maxHp;
        } else if (upg.id === 'shotgun') {
            if (!this.player.unlockedWeapons.includes('shotgun')) {
                this.player.unlockedWeapons.push('shotgun');
            }
            this.player.switchWeapon('shotgun');
        }

        soundManager.playCash();
        this._saveProgress();
        return true;
    }

    _firePlayerWeapon() {
        const shots = this.player.tryFire();
        if (!shots) return;

        this.shakeIntensity = Math.min(
            0.32,
            this.shakeIntensity + (this.player.currentWeaponId === 'shotgun' ? 0.22 : 0.085)
        );

        shots.forEach((shot) => {
            const wallDist = this.mapBuilder.raycastWall(shot.origin, shot.dirX, shot.dirZ, shot.range);
            let hitDist = wallDist;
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
    }
}