class CrazyGamesManager {
    constructor() {
        this.isEnabled = false;
        this.deviceType = 'desktop';
        this.locale = 'en';
        this.userMuted = false;
    }

    async init() {
        if (!window.CrazyGames || !window.CrazyGames.SDK) {
            return false;
        }

        try {
            await window.CrazyGames.SDK.init();
            const env = window.CrazyGames.SDK.environment;
            this.isEnabled = env !== 'disabled';

            if (this.isEnabled) {
                const sys = window.CrazyGames.SDK.user.systemInfo;
                this.deviceType = sys?.device?.type || 'desktop';
                this.locale = sys?.locale || 'en';
            }
            return this.isEnabled;
        } catch (err) {
            console.warn('CrazyGames SDK init fallback:', err);
            this.isEnabled = false;
            return false;
        }
    }

    get isMuted() {
        if (this.isEnabled && window.CrazyGames?.SDK?.game?.settings?.muteAudio) {
            return true;
        }
        return this.userMuted;
    }

    toggleUserMute() {
        this.userMuted = !this.userMuted;
        return this.isMuted;
    }

    gameplayStart() {
        if (this.isEnabled) {
            window.CrazyGames.SDK.game.gameplayStart();
        }
    }

    gameplayStop() {
        if (this.isEnabled) {
            window.CrazyGames.SDK.game.gameplayStop();
        }
    }

    happytime() {
        if (this.isEnabled) {
            window.CrazyGames.SDK.game.happytime();
        }
    }

    setGameContext(ctx) {
        if (this.isEnabled && window.CrazyGames.SDK.game.setGameContext) {
            window.CrazyGames.SDK.game.setGameContext(ctx);
        }
    }

    reportProgress(percentage) {
        if (this.isEnabled && window.CrazyGames.SDK.game.reportGameCompletedPercentage) {
            window.CrazyGames.SDK.game.reportGameCompletedPercentage(Math.min(100, Math.max(0, percentage)));
        }
    }

    saveData(key, data) {
        try {
            const serialized = JSON.stringify(data);
            if (this.isEnabled) {
                window.CrazyGames.SDK.data.setItem(key, serialized);
            } else {
                localStorage.setItem(key, serialized);
            }
        } catch (e) {
            console.warn('Save failed:', e);
        }
    }

    loadData(key) {
        try {
            const raw = this.isEnabled
                ? window.CrazyGames.SDK.data.getItem(key)
                : localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }
}

export const cgSDK = new CrazyGamesManager();