import { soundManager } from '../audio/SoundManager.js';

export class WaveManager {
    constructor(mapConfig) {
        this.mapConfig = mapConfig;
        this.totalWaves = mapConfig.waves.length;
        this.currentWave = 1;
        this.spawnQueue = [];
        this.spawnTimer = 0;
        this.spawnInterval = 1.4;
        this.waveActive = false;
    }

    startWave(waveNumber) {
        this.currentWave = waveNumber;
        const waveDef = this.mapConfig.waves[waveNumber - 1];
        this.spawnInterval = waveDef.spawnInterval;
        this.spawnQueue = [];

        waveDef.enemies.forEach((group) => {
            for (let i = 0; i < group.count; i++) {
                this.spawnQueue.push(group.type);
            }
        });

        // Mélange aléatoire (sauf le Boss qui apparaît dès le début de la vague 5)
        this.spawnQueue.sort((a, b) => (a === 'house_boss' ? -1 : b === 'house_boss' ? 1 : Math.random() - 0.5));

        if (waveDef.isBossWave) {
            soundManager.playBossRoar();
        }

        this.spawnTimer = 0.4;
        this.waveActive = true;
    }

    update(dt, aliveCount, spawnCallback) {
        if (!this.waveActive) return false;

        if (this.spawnQueue.length > 0) {
            this.spawnTimer -= dt;
            if (this.spawnTimer <= 0) {
                const type = this.spawnQueue.shift();
                const points = this.mapConfig.spawnPoints;
                const pt = points[Math.floor(Math.random() * points.length)];
                spawnCallback(type, pt);
                this.spawnTimer = this.spawnInterval;
            }
        } else if (aliveCount === 0) {
            this.waveActive = false;
            return true; // Vague terminée !
        }

        return false;
    }

    get remainingCount() {
        return this.spawnQueue.length;
    }
}