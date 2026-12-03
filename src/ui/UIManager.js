import { UPGRADES } from '../config/upgrades.js';
import { cgSDK } from '../sdk/CrazyGamesManager.js';

export class UIManager {
    constructor(callbacks) {
        this.callbacks = callbacks;
        this.root = document.getElementById('ui-root');
        this.touchMoveVec = { x: 0, z: 0 };
        this.touchAimVec = { x: 0, z: 0, active: false };
        this._render();
        this._bindEvents();
    }

    _render() {
        this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-box">
          <div class="stat-row">
            <strong>HP</strong>
            <div class="hp-bar-bg"><div id="hp-fill" class="hp-bar-fill"></div></div>
            <span id="hp-text">100/100</span>
          </div>
          <div class="stat-row">
            <span id="cash-text" class="cash-text">$0</span>
          </div>
        </div>

        <div class="hud-box wave-panel">
          <div id="wave-title" class="wave-title">WAVE 1 / 5</div>
          <div id="wave-sub" class="wave-sub">Zombies left: 0</div>
          <div id="boss-wrap" class="boss-bar-wrap">
            <div id="boss-name" class="boss-name">BOSS</div>
            <div class="boss-bar-bg"><div id="boss-fill" class="boss-bar-fill"></div></div>
          </div>
        </div>

        <div class="top-right-controls">
          <button id="mute-btn" class="icon-btn">SOUND: ON</button>
        </div>
      </div>

      <div class="hud-bottom">
        <div id="controls-hint" class="controls-hint">
          Move: WASD / ZQSD / Arrows &bull; Aim & Shoot: Mouse &bull; Reload: R &bull; Weapons: 1 / 2
        </div>
        <div class="hud-box weapon-box">
          <div id="weapon-name" class="weapon-name">9mm Tactical Pistol</div>
          <div id="ammo-text" class="ammo-count">12 / 12</div>
          <div id="reload-bg" class="reload-bar-bg"><div id="reload-fill" class="reload-bar-fill"></div></div>
        </div>
      </div>

      <div id="shop-modal" class="modal-overlay">
        <div class="modal-card">
          <div class="modal-title">WAVE CLEARED!</div>
          <div id="shop-cash" class="modal-subtitle">Available Cash: $0</div>
          <div id="upgrade-grid" class="upgrade-grid"></div>
          <button id="next-wave-btn" class="primary-btn">START NEXT WAVE</button>
        </div>
      </div>

      <div id="end-modal" class="modal-overlay">
        <div class="modal-card">
          <div id="end-title" class="modal-title">YOU DIED</div>
          <div id="end-sub" class="modal-subtitle">You keep all your upgrades & weapons!</div>
          <button id="retry-btn" class="primary-btn">RESTART FROM WAVE 1</button>
        </div>
      </div>

      <div id="touch-move" class="touch-zone"><div id="knob-move" class="touch-knob"></div></div>
      <div id="touch-aim" class="touch-zone"><div id="knob-aim" class="touch-knob"></div></div>
    `;

        this.els = {
            hpFill: document.getElementById('hp-fill'),
            hpText: document.getElementById('hp-text'),
            cashText: document.getElementById('cash-text'),
            waveTitle: document.getElementById('wave-title'),
            waveSub: document.getElementById('wave-sub'),
            bossWrap: document.getElementById('boss-wrap'),
            bossName: document.getElementById('boss-name'),
            bossFill: document.getElementById('boss-fill'),
            muteBtn: document.getElementById('mute-btn'),
            weaponName: document.getElementById('weapon-name'),
            ammoText: document.getElementById('ammo-text'),
            reloadBg: document.getElementById('reload-bg'),
            reloadFill: document.getElementById('reload-fill'),
            shopModal: document.getElementById('shop-modal'),
            shopCash: document.getElementById('shop-cash'),
            upgradeGrid: document.getElementById('upgrade-grid'),
            nextWaveBtn: document.getElementById('next-wave-btn'),
            endModal: document.getElementById('end-modal'),
            endTitle: document.getElementById('end-title'),
            endSub: document.getElementById('end-sub'),
            retryBtn: document.getElementById('retry-btn')
        };

        if (cgSDK.deviceType !== 'desktop') {
            document.getElementById('touch-move').classList.add('active');
            document.getElementById('touch-aim').classList.add('active');
            document.getElementById('controls-hint').style.display = 'none';
            this._setupTouchSticks();
        }
    }

    _bindEvents() {
        this.els.muteBtn.addEventListener('click', () => {
            const muted = cgSDK.toggleUserMute();
            this.els.muteBtn.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
        });

        this.els.nextWaveBtn.addEventListener('click', () => {
            this.els.shopModal.classList.remove('active');
            this.callbacks.onNextWave();
        });

        this.els.retryBtn.addEventListener('click', () => {
            this.els.endModal.classList.remove('active');
            this.callbacks.onRestartCheckpoint();
        });
    }

    _setupTouchSticks() {
        const bindStick = (zoneId, knobId, onUpdate) => {
            const zone = document.getElementById(zoneId);
            const knob = document.getElementById(knobId);
            const maxR = 38;

            const handleTouch = (e) => {
                e.preventDefault();
                const touch = e.targetTouches[0];
                if (!touch) return;
                const rect = zone.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                let dx = touch.clientX - cx;
                let dy = touch.clientY - cy;
                const dist = Math.hypot(dx, dy);
                if (dist > maxR) {
                    dx = (dx / dist) * maxR;
                    dy = (dy / dist) * maxR;
                }
                knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
                onUpdate(dx / maxR, dy / maxR, true);
            };

            const reset = () => {
                knob.style.transform = 'translate(-50%, -50%)';
                onUpdate(0, 0, false);
            };

            zone.addEventListener('touchstart', handleTouch, { passive: false });
            zone.addEventListener('touchmove', handleTouch, { passive: false });
            zone.addEventListener('touchend', reset);
            zone.addEventListener('touchcancel', reset);
        };

        bindStick('touch-move', 'knob-move', (nx, nz) => {
            this.touchMoveVec.x = nx;
            this.touchMoveVec.z = nz;
        });

        bindStick('touch-aim', 'knob-aim', (nx, nz, active) => {
            this.touchAimVec.x = nx;
            this.touchAimVec.z = nz;
            this.touchAimVec.active = active;
        });
    }

    updateHUD(player, waveNum, totalWaves, zombiesRemaining, activeBoss) {
        const hpPct = Math.max(0, (player.hp / player.maxHp) * 100);
        this.els.hpFill.style.width = `${hpPct}%`;
        this.els.hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
        this.els.cashText.textContent = `$${player.cash}`;

        this.els.waveTitle.textContent = `WAVE ${waveNum} / ${totalWaves}`;
        this.els.waveSub.textContent = `Zombies left: ${zombiesRemaining}`;

        if (activeBoss && !activeBoss.dead) {
            this.els.bossWrap.classList.add('active');
            this.els.bossName.textContent = activeBoss.cfg.name;
            this.els.bossFill.style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
        } else {
            this.els.bossWrap.classList.remove('active');
        }

        const ammo = player.ammoByWeapon[player.currentWeaponId];
        const maxMag = player.weapon.magSize;
        this.els.weaponName.textContent = player.weapon.name;
        this.els.ammoText.textContent = player.isReloading ? 'RELOADING...' : `${ammo} / ${maxMag}`;

        if (player.isReloading) {
            this.els.reloadBg.classList.add('active');
            const pct = 100 - (player.reloadTimer / player.reloadDuration) * 100;
            this.els.reloadFill.style.width = `${pct}%`;
        } else {
            this.els.reloadBg.classList.remove('active');
        }

        this.els.muteBtn.textContent = cgSDK.isMuted ? 'SOUND: OFF' : 'SOUND: ON';
    }

    openUpgradeShop(player, nextWaveNumber) {
        this.els.shopCash.textContent = `Available Cash: $${player.cash}`;
        this.els.nextWaveBtn.textContent =
            nextWaveNumber === 5 ? 'START BOSS WAVE (WAVE 5)' : `START WAVE ${nextWaveNumber}`;
        this.els.upgradeGrid.innerHTML = '';

        UPGRADES.forEach((upg) => {
            const lvl = player.upgradeLevels[upg.id] || 0;
            const isMax = lvl >= upg.maxLevel;
            const cost = Math.round(upg.baseCost * Math.pow(upg.costMult, lvl));

            const card = document.createElement('div');
            card.className = 'upgrade-card';
            card.innerHTML = `
        <div>
          <div class="upgrade-lvl">${isMax ? 'MAXED' : `LVL ${lvl} / ${upg.maxLevel}`}</div>
          <h4>${upg.name}</h4>
          <p>${upg.desc}</p>
        </div>
        <button class="buy-btn" ${isMax || player.cash < cost ? 'disabled' : ''}>
          ${isMax ? 'OWNED' : `BUY ($${cost})`}
        </button>
      `;

            card.querySelector('button').addEventListener('click', () => {
                if (this.callbacks.onBuyUpgrade(upg, cost)) {
                    this.openUpgradeShop(player, nextWaveNumber);
                }
            });

            this.els.upgradeGrid.appendChild(card);
        });

        this.els.shopModal.classList.add('active');
    }

    showEndScreen(isVictory, checkpointWave) {
        if (isVictory) {
            this.els.endTitle.textContent = 'HOUSE CLEARED!';
            this.els.endTitle.style.color = '#4ade80';
            this.els.endSub.textContent = 'Boss defeated! Replay Level 1 with all your upgrades & weapons.';
            this.els.retryBtn.textContent = 'PLAY AGAIN (WAVE 1)';
        } else {
            this.els.endTitle.textContent = 'YOU DIED';
            this.els.endTitle.style.color = '#ef4444';
            this.els.endSub.textContent = `Checkpoint active: You keep all upgrades & restart at Wave ${checkpointWave}.`;
            this.els.retryBtn.textContent = `RESTART AT WAVE ${checkpointWave}`;
        }
        this.els.endModal.classList.add('active');
    }
}