import { soundManager } from '../audio/SoundManager.js';

export class DevTools {
    constructor(game) {
        this.game = game;
        this.isOpen = false;
        this._mountUI();
        this._bindShortcut();
        window.devTools = this;
    }

    _mountUI() {
        this.container = document.createElement('div');
        this.container.className = 'devtools-wrap';
        this.container.innerHTML = `
      <button id="dev-toggle-btn" class="dev-toggle-btn" title="Toggle DevTools (F2)">DEV</button>
      <div id="dev-panel" class="dev-panel">
        <div class="dev-panel-title">DEV TOOLS</div>
        <button id="dev-add-cash" class="dev-action-btn cash">+ $1,000</button>
        <button id="dev-skip-wave" class="dev-action-btn skip">SKIP WAVE</button>
        <button id="dev-reset-game" class="dev-action-btn reset">RESET GAME</button>
      </div>
    `;

        document.body.appendChild(this.container);

        this.toggleBtn = document.getElementById('dev-toggle-btn');
        this.panel = document.getElementById('dev-panel');

        this.toggleBtn.addEventListener('click', () => this.toggle());
        document.getElementById('dev-add-cash').addEventListener('click', () => this.addCash(1000));
        document.getElementById('dev-skip-wave').addEventListener('click', () => this.skipWave());
        document.getElementById('dev-reset-game').addEventListener('click', () => this.resetGame());
    }

    _bindShortcut() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'F2') {
                e.preventDefault();
                this.toggle();
            }
        });
    }

    toggle() {
        this.isOpen = !this.isOpen;
        this.panel.classList.toggle('active', this.isOpen);
    }

    addCash(amount = 1000) {
        this.game.player.cash += amount;
        soundManager.playCash();
        this.game._saveProgress();

        if (this.game.ui.els.shopModal.classList.contains('active')) {
            this.game.ui._renderShopContent();
        }
        this.game.ui.updateHUD(
            this.game.player,
            this.game.waveManager.currentWave,
            this.game.waveManager.totalWaves,
            this.game.zombies.length + this.game.waveManager.remainingCount,
            null
        );
    }

    skipWave() {
        if (this.game.state === 'PLAYING') {
            this.game.completeCurrentWave();
        } else if (this.game.state === 'SHOP') {
            this.game.ui.els.shopModal.classList.remove('active');
            this.game._startWave(this.game.waveManager.currentWave + 1);
        }
    }

    resetGame() {
        this.game.resetFullGame();
    }
}