import { cgSDK } from '../sdk/CrazyGamesManager.js';

class SoundManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this.reverbNode = null;
        this.reverbGain = null;
        this.noiseBuffer = null;
    }

    unlock() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();

            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.value = -14;
            this.compressor.knee.value = 18;
            this.compressor.ratio.value = 6;
            this.compressor.attack.value = 0.003;
            this.compressor.release.value = 0.18;

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = cgSDK.isMuted ? 0 : 0.9;

            this.compressor.connect(this.masterGain);
            this.masterGain.connect(this.ctx.destination);

            this._createNoiseBuffer();
            this._createRoomReverb();
        }

        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    _createNoiseBuffer() {
        const sampleRate = this.ctx.sampleRate;
        const length = sampleRate * 2.0;
        this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + white * 0.029;
            b1 = 0.985 * b1 + white * 0.032;
            b2 = 0.950 * b2 + white * 0.048;
            data[i] = (b0 + b1 + b2 + white * 0.18) * 1.4;
        }
    }

    _createRoomReverb() {
        const sampleRate = this.ctx.sampleRate;
        const length = Math.floor(sampleRate * 0.42);
        const impulse = this.ctx.createBuffer(2, length, sampleRate);

        for (let ch = 0; ch < 2; ch++) {
            const channelData = impulse.getChannelData(ch);
            for (let i = 0; i < length; i++) {
                const decay = Math.pow(1 - i / length, 2.8);
                channelData[i] = (Math.random() * 2 - 1) * decay;
            }
        }

        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = impulse;

        this.reverbGain = this.ctx.createGain();
        this.reverbGain.gain.value = 0.28;

        this.reverbNode.connect(this.reverbGain);
        this.reverbGain.connect(this.compressor);
    }

    _canPlay() {
        if (cgSDK.isMuted) {
            if (this.masterGain) this.masterGain.gain.value = 0;
            return false;
        }
        if (!this.ctx) this.unlock();
        if (this.masterGain) this.masterGain.gain.value = 0.9;
        return this.ctx && this.ctx.state === 'running';
    }

    _routeOutput(node, wetAmount = 0.25) {
        node.connect(this.compressor);
        if (wetAmount > 0 && this.reverbNode) {
            const send = this.ctx.createGain();
            send.gain.value = wetAmount;
            node.connect(send);
            send.connect(this.reverbNode);
        }
    }

    _triggerSimpleClick(time, freqStart, freqEnd, duration, volume) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freqStart, time);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, time + duration);

        gain.gain.setValueAtTime(volume, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

        osc.connect(gain);
        this._routeOutput(gain, 0.08);
        osc.start(time);
        osc.stop(time + duration + 0.005);
    }

    _triggerToc(time, freqStart, freqEnd, duration, volume, filterFreq) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqStart, time);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, time + duration);

        gain.gain.setValueAtTime(volume, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

        osc.connect(gain);
        this._routeOutput(gain, 0.04);
        osc.start(time);
        osc.stop(time + duration + 0.005);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(filterFreq, time);
        filter.Q.value = 2.2;

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(volume * 0.45, time);
        nGain.gain.exponentialRampToValueAtTime(0.001, time + duration * 0.65);

        noise.connect(filter).connect(nGain);
        this._routeOutput(nGain, 0.04);
        noise.start(time, Math.random() * 0.5);
        noise.stop(time + duration + 0.005);
    }

    _triggerSubtleMechClick(time, { resonanceFreq, bodyFreq, volume }) {
        // Micro-impulsion d'impact métal contre métal (2 ms)
        const transient = this.ctx.createBufferSource();
        transient.buffer = this.noiseBuffer;

        const bandFilter = this.ctx.createBiquadFilter();
        bandFilter.type = 'bandpass';
        bandFilter.frequency.setValueAtTime(resonanceFreq, time);
        bandFilter.Q.value = 3.8;

        const tGain = this.ctx.createGain();
        tGain.gain.setValueAtTime(volume, time);
        tGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.016);

        transient.connect(bandFilter).connect(tGain);
        this._routeOutput(tGain, 0.04);
        transient.start(time, Math.random() * 0.6);
        transient.stop(time + 0.018);

        // Corps discret du loquet mécanique
        const bodyOsc = this.ctx.createOscillator();
        const bodyGain = this.ctx.createGain();
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(bodyFreq, time);
        bodyOsc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.42, time + 0.014);

        bodyGain.gain.setValueAtTime(volume * 0.55, time);
        bodyGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.015);

        bodyOsc.connect(bodyGain);
        this._routeOutput(bodyGain, 0.03);
        bodyOsc.start(time);
        bodyOsc.stop(time + 0.018);
    }

    playKnifeSlash() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1600, now);
        filter.frequency.exponentialRampToValueAtTime(520, now + 0.09);
        filter.Q.value = 1.8;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.35, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

        noise.connect(filter).connect(gain);
        this._routeOutput(gain, 0.12);
        noise.start(now, Math.random() * 0.4);
        noise.stop(now + 0.1);
    }

    playGrenadeThrow() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        this._triggerSimpleClick(now, 1850, 920, 0.028, 0.24);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(520, now + 0.03);
        filter.frequency.exponentialRampToValueAtTime(1150, now + 0.13);
        filter.Q.value = 1.4;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.24, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        noise.connect(filter).connect(gain);
        this._routeOutput(gain, 0.1);
        noise.start(now + 0.03, Math.random() * 0.4);
        noise.stop(now + 0.15);
    }

    playExplosion() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(115, now);
        sub.frequency.exponentialRampToValueAtTime(22, now + 0.42);
        subGain.gain.setValueAtTime(0.95, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        sub.connect(subGain);
        this._routeOutput(subGain, 0.35);
        sub.start(now);
        sub.stop(now + 0.46);

        const blastNoise = this.ctx.createBufferSource();
        blastNoise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(180, now + 0.52);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.85, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

        blastNoise.connect(filter).connect(nGain);
        this._routeOutput(nGain, 0.55);
        blastNoise.start(now);
        blastNoise.stop(now + 0.56);
    }

    playShot(weaponId = 'pistol', pitchScale = 1.0) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const isShotgun = weaponId === 'shotgun';

        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(isShotgun ? 135 : 175 * pitchScale, now);
        subOsc.frequency.exponentialRampToValueAtTime(28, now + (isShotgun ? 0.16 : 0.09));

        subGain.gain.setValueAtTime(isShotgun ? 0.85 : 0.6, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + (isShotgun ? 0.17 : 0.1));
        subOsc.connect(subGain);
        this._routeOutput(subGain, 0.2);
        subOsc.start(now);
        subOsc.stop(now + 0.18);

        const snapOsc = this.ctx.createOscillator();
        const snapGain = this.ctx.createGain();
        snapOsc.type = 'sawtooth';
        snapOsc.frequency.setValueAtTime(920 * pitchScale, now);
        snapOsc.frequency.exponentialRampToValueAtTime(140, now + 0.035);
        snapGain.gain.setValueAtTime(0.32, now);
        snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        snapOsc.connect(snapGain);
        this._routeOutput(snapGain, 0.15);
        snapOsc.start(now);
        snapOsc.stop(now + 0.045);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(isShotgun ? 950 : 1650 * pitchScale, now);
        filter.frequency.exponentialRampToValueAtTime(320, now + (isShotgun ? 0.24 : 0.15));
        filter.Q.value = isShotgun ? 0.55 : 0.85;

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(isShotgun ? 0.78 : 0.55, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + (isShotgun ? 0.26 : 0.16));

        noise.connect(filter).connect(noiseGain);
        this._routeOutput(noiseGain, isShotgun ? 0.5 : 0.35);
        noise.start(now);
        noise.stop(now + 0.28);
    }

    playEmptyClick() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        this._triggerSimpleClick(now, 1450, 420, 0.025, 0.22);
    }

    // Petit "clic - clic" réaliste et discret
    playReload(delay = 0) {
        if (!this._canPlay()) return;
        const t = this.ctx.currentTime + delay;

        this._triggerSubtleMechClick(t, {
            resonanceFreq: 2150,
            bodyFreq: 520,
            volume: 0.16
        });

        this._triggerSubtleMechClick(t + 0.135, {
            resonanceFreq: 2680,
            bodyFreq: 640,
            volume: 0.19
        });
    }

    playWeaponSwitch() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        this._triggerToc(now, 230, 74, 0.044, 0.32, 620);
    }

    playHitFlesh() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.065);
        oscGain.gain.setValueAtTime(0.32, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(oscGain);
        this._routeOutput(oscGain, 0.08);
        osc.start(now);
        osc.stop(now + 0.075);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(780, now);
        filter.Q.value = 1.4;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

        noise.connect(filter).connect(gain);
        this._routeOutput(gain, 0.08);
        noise.start(now);
        noise.stop(now + 0.07);
    }

    playHitWall() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const f = 1400 + Math.random() * 900;
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.45, now + 0.05);

        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(gain);
        this._routeOutput(gain, 0.18);
        osc.start(now);
        osc.stop(now + 0.06);
    }

    _playOrganicZombieVocal({ duration, basePitch, endPitch, volume, wet }) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        const breath = this.ctx.createBufferSource();
        breath.buffer = this.noiseBuffer;
        breath.loop = true;

        const throatFormant1 = this.ctx.createBiquadFilter();
        throatFormant1.type = 'bandpass';
        throatFormant1.frequency.setValueAtTime(310, now);
        throatFormant1.frequency.linearRampToValueAtTime(210, now + duration);
        throatFormant1.Q.value = 3.5;

        const throatFormant2 = this.ctx.createBiquadFilter();
        throatFormant2.type = 'bandpass';
        throatFormant2.frequency.setValueAtTime(680, now);
        throatFormant2.frequency.linearRampToValueAtTime(460, now + duration);
        throatFormant2.Q.value = 4.2;

        const vocalCord = this.ctx.createOscillator();
        vocalCord.type = 'sawtooth';
        vocalCord.frequency.setValueAtTime(basePitch, now);
        vocalCord.frequency.linearRampToValueAtTime(endPitch, now + duration);

        const raspLfo = this.ctx.createOscillator();
        const raspDepth = this.ctx.createGain();
        raspLfo.type = 'sine';
        raspLfo.frequency.value = 28 + Math.random() * 12;
        raspDepth.gain.value = 14;
        raspLfo.connect(raspDepth).connect(vocalCord.frequency);

        const vocalGain = this.ctx.createGain();
        vocalGain.gain.value = 0.45;
        vocalCord.connect(vocalGain);

        const breathGain = this.ctx.createGain();
        breathGain.gain.value = 0.85;
        breath.connect(breathGain);

        vocalGain.connect(throatFormant1);
        vocalGain.connect(throatFormant2);
        breathGain.connect(throatFormant1);
        breathGain.connect(throatFormant2);

        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(volume, now + Math.min(0.07, duration * 0.25));
        env.gain.exponentialRampToValueAtTime(0.001, now + duration);

        throatFormant1.connect(env);
        throatFormant2.connect(env);
        this._routeOutput(env, wet);

        breath.start(now, Math.random() * 0.8);
        vocalCord.start(now);
        raspLfo.start(now);

        breath.stop(now + duration + 0.02);
        vocalCord.stop(now + duration + 0.02);
        raspLfo.stop(now + duration + 0.02);
    }

    playZombieDeath() {}

    playZombieGroan() {}

    playBossRoar() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        this._playOrganicZombieVocal({
            duration: 1.15,
            basePitch: 56,
            endPitch: 28,
            volume: 0.65,
            wet: 0.45
        });

        const sub = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(62, now);
        sub.frequency.linearRampToValueAtTime(26, now + 1.15);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.45, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

        sub.connect(gain);
        this._routeOutput(gain, 0.35);
        sub.start(now);
        sub.stop(now + 1.18);
    }

    playPlayerHurt() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        const thudOsc = this.ctx.createOscillator();
        const thudGain = this.ctx.createGain();
        thudOsc.type = 'sine';
        thudOsc.frequency.setValueAtTime(105, now);
        thudOsc.frequency.exponentialRampToValueAtTime(34, now + 0.085);

        thudGain.gain.setValueAtTime(0.55, now);
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        thudOsc.connect(thudGain);
        this._routeOutput(thudGain, 0.1);
        thudOsc.start(now);
        thudOsc.stop(now + 0.095);

        const clothNoise = this.ctx.createBufferSource();
        clothNoise.buffer = this.noiseBuffer;

        const clothFilter = this.ctx.createBiquadFilter();
        clothFilter.type = 'bandpass';
        clothFilter.frequency.setValueAtTime(720 + Math.random() * 180, now);
        clothFilter.Q.value = 1.6;

        const clothGain = this.ctx.createGain();
        clothGain.gain.setValueAtTime(0.38, now);
        clothGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

        clothNoise.connect(clothFilter).connect(clothGain);
        this._routeOutput(clothGain, 0.1);
        clothNoise.start(now, Math.random() * 0.5);
        clothNoise.stop(now + 0.08);

        const gruntTime = now + 0.025;
        const gruntDur = 0.19;

        const breath = this.ctx.createBufferSource();
        breath.buffer = this.noiseBuffer;

        const formant1 = this.ctx.createBiquadFilter();
        formant1.type = 'bandpass';
        formant1.frequency.setValueAtTime(390, gruntTime);
        formant1.frequency.linearRampToValueAtTime(290, gruntTime + gruntDur);
        formant1.Q.value = 3.2;

        const formant2 = this.ctx.createBiquadFilter();
        formant2.type = 'bandpass';
        formant2.frequency.setValueAtTime(860, gruntTime);
        formant2.frequency.linearRampToValueAtTime(640, gruntTime + gruntDur);
        formant2.Q.value = 3.8;

        const voiceOsc = this.ctx.createOscillator();
        voiceOsc.type = 'sawtooth';
        const pitch = 112 + Math.random() * 14;
        voiceOsc.frequency.setValueAtTime(pitch, gruntTime);
        voiceOsc.frequency.linearRampToValueAtTime(pitch * 0.74, gruntTime + gruntDur);

        const voiceGain = this.ctx.createGain();
        voiceGain.gain.value = 0.28;
        voiceOsc.connect(voiceGain);

        const breathGain = this.ctx.createGain();
        breathGain.gain.value = 0.75;
        breath.connect(breathGain);

        voiceGain.connect(formant1);
        voiceGain.connect(formant2);
        breathGain.connect(formant1);
        breathGain.connect(formant2);

        const gruntEnv = this.ctx.createGain();
        gruntEnv.gain.setValueAtTime(0.001, gruntTime);
        gruntEnv.gain.linearRampToValueAtTime(0.32, gruntTime + 0.03);
        gruntEnv.gain.exponentialRampToValueAtTime(0.001, gruntTime + gruntDur);

        formant1.connect(gruntEnv);
        formant2.connect(gruntEnv);
        this._routeOutput(gruntEnv, 0.14);

        breath.start(gruntTime, Math.random() * 0.6);
        voiceOsc.start(gruntTime);
        breath.stop(gruntTime + gruntDur + 0.01);
        voiceOsc.stop(gruntTime + gruntDur + 0.01);
    }

    playWaveClear() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        [329.63, 440, 554.37, 659.25].forEach((freq, idx) => {
            const t = now + idx * 0.08;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.16, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
            osc.connect(gain);
            this._routeOutput(gain, 0.35);
            osc.start(t);
            osc.stop(t + 0.46);
        });
    }

    playCash() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        [1046.5, 1318.51].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.06);
            gain.gain.setValueAtTime(0.18, now + i * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2);
            osc.connect(gain);
            this._routeOutput(gain, 0.15);
            osc.start(now + i * 0.06);
            osc.stop(now + i * 0.06 + 0.21);
        });
    }
}

export const soundManager = new SoundManager();