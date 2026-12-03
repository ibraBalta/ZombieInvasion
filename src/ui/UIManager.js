import { CHARACTER_UPGRADES } from '../config/upgrades.js';
import {
    WEAPONS,
    WEAPON_LIST,
    TOOLS,
    TOOL_LIST,
    getWeaponStats,
    getToolStats
} from '../config/weapons.js';
import { cgSDK } from '../sdk/CrazyGamesManager.js';

const ITEM_SVGS = {
    knife: `
    <svg viewBox="0 0 96 44" class="item-svg">
      <path d="M8 25 L30 25 L30 19 L8 19 C6 19 5 20.5 5 22 C5 23.5 6 25 8 25 Z" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
      <rect x="30" y="14" width="5" height="16" rx="1.5" fill="#64748b"/>
      <path d="M35 17 L82 17 L91 22 L76 26 L35 26 Z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.2"/>
      <line x1="40" y1="20" x2="72" y2="20" stroke="#94a3b8" stroke-width="1.5"/>
    </svg>`,
    pistol: `
    <svg viewBox="0 0 96 44" class="item-svg">
      <path d="M22 22 L28 38 L38 38 L34 22 Z" fill="#334155" stroke="#64748b" stroke-width="1.4"/>
      <rect x="20" y="11" width="54" height="11" rx="2" fill="#94a3b8" stroke="#cbd5e1" stroke-width="1.2"/>
      <rect x="74" y="13" width="8" height="6" rx="1" fill="#475569"/>
      <rect x="44" y="22" width="18" height="5" rx="1" fill="#1e293b"/>
    </svg>`,
    shotgun: `
    <svg viewBox="0 0 96 44" class="item-svg">
      <path d="M4 26 L22 20 L25 27 L8 34 Z" fill="#92400e" stroke="#b45309" stroke-width="1.2"/>
      <rect x="22" y="16" width="24" height="10" rx="2" fill="#475569" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="46" y="16" width="46" height="4.5" rx="1" fill="#cbd5e1"/>
      <rect x="46" y="22" width="38" height="3.5" rx="1" fill="#64748b"/>
      <rect x="52" y="21" width="16" height="6" rx="1.5" fill="#92400e"/>
    </svg>`,
    grenade: `
    <svg viewBox="0 0 96 44" class="item-svg">
      <rect x="42" y="6" width="12" height="6" rx="1.5" fill="#94a3b8"/>
      <path d="M54 8 L63 13 L60 17 L52 11 Z" fill="#cbd5e1"/>
      <circle cx="38" cy="11" r="4" fill="none" stroke="#facc15" stroke-width="2"/>
      <ellipse cx="48" cy="26" rx="12" ry="14" fill="#4d7c0f" stroke="#a3e635" stroke-width="1.5"/>
      <line x1="37" y1="22" x2="59" y2="22" stroke="#1a2e05" stroke-width="2"/>
      <line x1="37" y1="30" x2="59" y2="30" stroke="#1a2e05" stroke-width="2"/>
      <line x1="48" y1="12" x2="48" y2="40" stroke="#1a2e05" stroke-width="2"/>
    </svg>`,
    maxHp: `
    <svg viewBox="0 0 96 44" class="item-svg">
      <path d="M48 38 C48 38 26 26 26 14 C26 8 31 5 36 5 C41 5 45 8 48 12 C51 8 55 5 60 5 C65 5 70 8 70 14 C70 26 48 38 48 38 Z" fill="#ef4444" stroke="#fca5a5" stroke-width="1.6"/>
      <rect x="45" y="13" width="6" height="14" rx="1" fill="#ffffff"/>
      <rect x="41" y="17" width="14" height="6" rx="1" fill="#ffffff"/>
    </svg>`,
    moveSpeed: `
    <svg viewBox="0 0 96 44" class="item-svg">
      <path d="M26 10 L42 10 L45 24 L68 27 C72 28 74 31 74 35 L24 35 Z" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.5"/>
      <line x1="10" y1="18" x2="22" y2="18" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="6" y1="25" x2="20" y2="25" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="12" y1="32" x2="21" y2="32" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`
};

export class UIManager {
    constructor(callbacks) {
        this.callbacks = callbacks;
        this.root = document.getElementById('ui-root');
        this.activeShopTab = 'weapons';
        this.currentPlayer = null;
        this.currentNextWave = 2;
        this.isDeathShop = false;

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
          Move: WASD / ZQSD &bull; Shoot/Slash: LMB &bull; Grenade: RMB / G &bull; Reload: R &bull; Switch: 1-3 / Wheel
        </div>

        <div class="hud-right-stack">
          <div id="hud-slots-bar" class="hud-slots-bar"></div>
          <div class="hud-box weapon-box">
            <div id="weapon-name" class="weapon-name">Combat Knife</div>
            <div id="ammo-text" class="ammo-count">MELEE</div>
            <div id="reload-bg" class="reload-bar-bg"><div id="reload-fill" class="reload-bar-fill"></div></div>
          </div>
        </div>
      </div>

      <div id="shop-modal" class="modal-overlay">
        <div class="modal-card shop-modal-card">
          <div class="shop-header">
            <div>
              <div id="shop-title" class="modal-title">WAVE CLEARED!</div>
              <div class="modal-subtitle">Upgrade your gear & customize your combat loadout</div>
            </div>
            <div id="shop-cash" class="shop-cash-badge">$0</div>
          </div>

          <div class="loadout-panel">
            <div class="loadout-group">
              <div class="loadout-label">EQUIPPED WEAPONS (<span id="weapon-slot-count">1</span>/3)</div>
              <div id="equipped-weapons-row" class="loadout-slots"></div>
            </div>
            <div class="loadout-group">
              <div class="loadout-label">EQUIPPED TOOLS (<span id="tool-slot-count">0</span>/2)</div>
              <div id="equipped-tools-row" class="loadout-slots"></div>
            </div>
          </div>

          <div class="shop-tabs">
            <button class="shop-tab-btn" data-tab="character">CHARACTER</button>
            <button class="shop-tab-btn active" data-tab="weapons">WEAPONS</button>
            <button class="shop-tab-btn" data-tab="tools">TOOLS</button>
          </div>

          <div id="upgrade-grid" class="upgrade-grid"></div>

          <button id="next-wave-btn" class="primary-btn">START NEXT WAVE</button>
        </div>
      </div>

      <div id="end-modal" class="modal-overlay">
        <div class="modal-card">
          <div id="end-title" class="modal-title">YOU DIED</div>
          <div id="end-sub" class="modal-subtitle">You keep all your upgrades & weapons!</div>
          <div class="end-actions">
            <button id="death-shop-btn" class="secondary-btn">UPGRADE SHOP</button>
            <button id="retry-btn" class="primary-btn">RESTART FROM WAVE 1</button>
          </div>
        </div>
      </div>

      <button id="touch-grenade" class="touch-grenade-btn">GRENADE</button>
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
            hudSlotsBar: document.getElementById('hud-slots-bar'),
            weaponName: document.getElementById('weapon-name'),
            ammoText: document.getElementById('ammo-text'),
            reloadBg: document.getElementById('reload-bg'),
            reloadFill: document.getElementById('reload-fill'),
            shopModal: document.getElementById('shop-modal'),
            shopTitle: document.getElementById('shop-title'),
            shopCash: document.getElementById('shop-cash'),
            weaponSlotCount: document.getElementById('weapon-slot-count'),
            toolSlotCount: document.getElementById('tool-slot-count'),
            equippedWeaponsRow: document.getElementById('equipped-weapons-row'),
            equippedToolsRow: document.getElementById('equipped-tools-row'),
            upgradeGrid: document.getElementById('upgrade-grid'),
            nextWaveBtn: document.getElementById('next-wave-btn'),
            endModal: document.getElementById('end-modal'),
            endTitle: document.getElementById('end-title'),
            endSub: document.getElementById('end-sub'),
            deathShopBtn: document.getElementById('death-shop-btn'),
            retryBtn: document.getElementById('retry-btn'),
            touchGrenade: document.getElementById('touch-grenade')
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

        this.root.querySelectorAll('.shop-tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.activeShopTab = btn.dataset.tab;
                this.root.querySelectorAll('.shop-tab-btn').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this._renderShopContent();
            });
        });

        this.els.nextWaveBtn.addEventListener('click', () => {
            this.els.shopModal.classList.remove('active');
            if (this.isDeathShop) {
                this.isDeathShop = false;
                this.callbacks.onRestartCheckpoint();
            } else {
                this.callbacks.onNextWave();
            }
        });

        this.els.deathShopBtn.addEventListener('click', () => {
            this.els.endModal.classList.remove('active');
            this.callbacks.onOpenDeathShop();
        });

        this.els.retryBtn.addEventListener('click', () => {
            this.els.endModal.classList.remove('active');
            this.callbacks.onRestartCheckpoint();
        });

        this.els.touchGrenade.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.callbacks.onThrowTool();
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

        const slotsSignature = `${player.equippedWeapons.join(',')}|${player.currentWeaponId}|${player.equippedTools.join(',')}|${Math.ceil(player.toolCooldown * 10)}`;
        if (this._lastSlotsSignature !== slotsSignature) {
            this._lastSlotsSignature = slotsSignature;
            let slotsHtml = '';

            player.equippedWeapons.forEach((wId, idx) => {
                const w = WEAPONS[wId];
                const active = player.currentWeaponId === wId ? 'active' : '';
                slotsHtml += `
          <button class="hud-slot-pill ${active}" data-slot="${idx}">
            <span class="slot-key">${idx + 1}</span>
            <span class="slot-short">${w.id.toUpperCase()}</span>
          </button>`;
            });

            if (player.activeTool) {
                const ready = player.toolCooldown <= 0;
                const label = ready ? 'GRENADE READY' : `GRENADE ${player.toolCooldown.toFixed(1)}s`;
                slotsHtml += `
          <div class="hud-slot-pill tool ${ready ? 'ready' : 'cooldown'}">
            <span class="slot-key">RMB</span>
            <span class="slot-short">${label}</span>
          </div>`;
            }

            this.els.hudSlotsBar.innerHTML = slotsHtml;
            this.els.hudSlotsBar.querySelectorAll('[data-slot]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.callbacks.onSelectWeaponSlot(Number(btn.dataset.slot));
                });
            });
        }

        if (cgSDK.deviceType !== 'desktop') {
            if (player.activeTool) {
                this.els.touchGrenade.classList.add('active');
                this.els.touchGrenade.disabled = player.toolCooldown > 0;
                this.els.touchGrenade.textContent =
                    player.toolCooldown > 0 ? `${player.toolCooldown.toFixed(1)}s` : 'GRENADE';
            } else {
                this.els.touchGrenade.classList.remove('active');
            }
        }

        const w = player.weapon;
        this.els.weaponName.textContent = `${w.name} (LV ${w.level})`;

        if (w.type === 'melee') {
            this.els.ammoText.textContent = 'MELEE';
            this.els.reloadBg.classList.remove('active');
        } else {
            const ammo = player.ammoByWeapon[player.currentWeaponId];
            const maxMag = w.magSize;
            this.els.ammoText.textContent = player.isReloading ? 'RELOADING...' : `${ammo} / ${maxMag}`;

            if (player.isReloading) {
                this.els.reloadBg.classList.add('active');
                const pct = 100 - (player.reloadTimer / player.reloadDuration) * 100;
                this.els.reloadFill.style.width = `${pct}%`;
            } else {
                this.els.reloadBg.classList.remove('active');
            }
        }

        this.els.muteBtn.textContent = cgSDK.isMuted ? 'SOUND: OFF' : 'SOUND: ON';
    }

    openUpgradeShop(player, targetWaveNumber, options = {}) {
        this.currentPlayer = player;
        this.currentNextWave = targetWaveNumber;
        this.isDeathShop = Boolean(options.fromDeath);

        if (this.isDeathShop) {
            this.els.shopTitle.textContent = 'ARMORY & UPGRADES';
            this.els.nextWaveBtn.textContent = `RESTART AT WAVE ${targetWaveNumber}`;
        } else {
            this.els.shopTitle.textContent = 'WAVE CLEARED!';
            this.els.nextWaveBtn.textContent =
                targetWaveNumber === 5 ? 'START BOSS WAVE (WAVE 5)' : `START WAVE ${targetWaveNumber}`;
        }

        this._renderShopContent();
        this.els.shopModal.classList.add('active');
    }

    _renderShopContent() {
        const player = this.currentPlayer;
        if (!player) return;

        this.els.shopCash.textContent = `CASH: $${player.cash}`;
        this.els.weaponSlotCount.textContent = `${player.equippedWeapons.length}`;
        this.els.toolSlotCount.textContent = `${player.equippedTools.length}`;

        this.els.equippedWeaponsRow.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const wId = player.equippedWeapons[i];
            const slot = document.createElement('div');
            if (wId) {
                const w = WEAPONS[wId];
                const lvl = player.weaponLevels[wId] || 1;
                const canUnequip = player.equippedWeapons.length > 1;
                slot.className = `loadout-slot filled ${canUnequip ? 'clickable' : ''}`;
                slot.title = canUnequip ? 'Click to unequip' : 'At least 1 weapon must stay equipped';
                slot.innerHTML = `
          <span class="slot-badge">[${i + 1}]</span>
          ${ITEM_SVGS[wId]}
          <span class="slot-title">${w.name}</span>
          <span class="slot-lvl">LV ${lvl}</span>
        `;
                if (canUnequip) {
                    slot.addEventListener('click', () => {
                        if (this.callbacks.onToggleEquipWeapon(wId)) {
                            this._renderShopContent();
                        }
                    });
                }
            } else {
                slot.className = 'loadout-slot empty';
                slot.innerHTML = `<span class="slot-badge">[${i + 1}]</span><span class="slot-empty-txt">EMPTY SLOT</span>`;
            }
            this.els.equippedWeaponsRow.appendChild(slot);
        }

        this.els.equippedToolsRow.innerHTML = '';
        for (let i = 0; i < 2; i++) {
            const tId = player.equippedTools[i];
            const slot = document.createElement('div');
            if (tId) {
                const t = TOOLS[tId];
                const lvl = player.toolLevels[tId] || 1;
                slot.className = 'loadout-slot filled clickable';
                slot.title = 'Click to unequip';
                slot.innerHTML = `
          <span class="slot-badge">[${i === 0 ? 'RMB' : 'T2'}]</span>
          ${ITEM_SVGS[tId]}
          <span class="slot-title">${t.name}</span>
          <span class="slot-lvl">LV ${lvl}</span>
        `;
                slot.addEventListener('click', () => {
                    if (this.callbacks.onToggleEquipTool(tId)) {
                        this._renderShopContent();
                    }
                });
            } else {
                slot.className = 'loadout-slot empty';
                slot.innerHTML = `<span class="slot-badge">[${i === 0 ? 'RMB' : 'T2'}]</span><span class="slot-empty-txt">EMPTY SLOT</span>`;
            }
            this.els.equippedToolsRow.appendChild(slot);
        }

        this.els.upgradeGrid.innerHTML = '';

        if (this.activeShopTab === 'character') {
            CHARACTER_UPGRADES.forEach((upg) => {
                const lvl = player.characterLevels[upg.id] || 0;
                const isMax = lvl >= upg.maxLevel;
                const cost = Math.round(upg.baseCost * Math.pow(upg.costMult, lvl));

                const statPreview =
                    upg.id === 'maxHp'
                        ? `HP: <b>${player.maxHp}</b> ${isMax ? '' : `→ <span class="stat-next">${player.maxHp + 25}</span>`}`
                        : `Speed: <b>${Math.round(100 + lvl * 8)}%</b> ${isMax ? '' : `→ <span class="stat-next">${Math.round(100 + (lvl + 1) * 8)}%</span>`}`;

                const card = document.createElement('div');
                card.className = 'upgrade-card';
                card.innerHTML = `
          <div class="card-top">
            <span class="upgrade-lvl">${isMax ? 'MAX LEVEL' : `LVL ${lvl} / ${upg.maxLevel}`}</span>
            <div class="card-art">${ITEM_SVGS[upg.id]}</div>
            <h4>${upg.name}</h4>
            <p>${upg.desc}</p>
            <div class="stat-preview">${statPreview}</div>
          </div>
          <div class="card-actions">
            <button class="buy-btn" ${isMax || player.cash < cost ? 'disabled' : ''}>
              ${isMax ? 'MAXED (10/10)' : `UPGRADE ($${cost})`}
            </button>
          </div>
        `;

                card.querySelector('.buy-btn').addEventListener('click', () => {
                    if (this.callbacks.onUpgradeItem('character', upg.id, cost)) {
                        this._renderShopContent();
                    }
                });

                this.els.upgradeGrid.appendChild(card);
            });
        } else if (this.activeShopTab === 'weapons') {
            WEAPON_LIST.forEach((w) => {
                const lvl = player.weaponLevels[w.id] || 0;
                const isUnlocked = lvl > 0;
                const isMax = lvl >= w.maxLevel;
                const isEquipped = player.equippedWeapons.includes(w.id);
                const cost = Math.round(w.baseCost * Math.pow(w.costMult, lvl));

                const curStats = getWeaponStats(w.id, Math.max(1, lvl));
                const nextStats = getWeaponStats(w.id, Math.min(w.maxLevel, Math.max(1, lvl) + 1));

                let statsHtml;
                if (w.type === 'melee') {
                    statsHtml = `
            <div>Damage: <b>${curStats.damage}</b> ${isUnlocked && !isMax ? `→ <span class="stat-next">${nextStats.damage}</span>` : ''}</div>
            <div>Attack Speed: <b>${curStats.fireRate}/s</b> ${isUnlocked && !isMax ? `→ <span class="stat-next">${nextStats.fireRate}/s</span>` : ''}</div>
          `;
                } else {
                    statsHtml = `
            <div>Damage: <b>${curStats.damage}${w.pellets > 1 ? `x${w.pellets}` : ''}</b> ${isUnlocked && !isMax ? `→ <span class="stat-next">${nextStats.damage}${w.pellets > 1 ? `x${w.pellets}` : ''}</span>` : ''}</div>
            <div>Fire Rate: <b>${curStats.fireRate}/s</b> ${isUnlocked && !isMax ? `→ <span class="stat-next">${nextStats.fireRate}/s</span>` : ''}</div>
            <div>Magazine: <b>${curStats.magSize}</b> ${isUnlocked && !isMax ? `→ <span class="stat-next">${nextStats.magSize}</span>` : ''}</div>
          `;
                }

                const canEquipAction =
                    isUnlocked && (isEquipped ? player.equippedWeapons.length > 1 : player.equippedWeapons.length < 3);

                const card = document.createElement('div');
                card.className = `upgrade-card ${isEquipped ? 'equipped-card' : ''}`;
                card.innerHTML = `
          <div class="card-top">
            <span class="upgrade-lvl">${!isUnlocked ? 'LOCKED' : isMax ? 'MAX (LVL 5)' : `LVL ${lvl} / ${w.maxLevel}`}</span>
            <div class="card-art">${ITEM_SVGS[w.id]}</div>
            <h4>${w.name}</h4>
            <div class="stat-preview">${statsHtml}</div>
          </div>
          <div class="card-actions">
            ${
                    isUnlocked
                        ? `<button class="equip-btn ${isEquipped ? 'is-equipped' : ''}" ${!canEquipAction ? 'disabled' : ''}>
                    ${isEquipped ? 'EQUIPPED' : player.equippedWeapons.length >= 3 ? 'SLOTS FULL' : 'EQUIP'}
                  </button>`
                        : ''
                }
            <button class="buy-btn" ${isMax || player.cash < cost ? 'disabled' : ''}>
              ${!isUnlocked ? `UNLOCK ($${cost})` : isMax ? 'MAXED' : `UPGRADE ($${cost})`}
            </button>
          </div>
        `;

                const equipBtn = card.querySelector('.equip-btn');
                if (equipBtn) {
                    equipBtn.addEventListener('click', () => {
                        if (this.callbacks.onToggleEquipWeapon(w.id)) {
                            this._renderShopContent();
                        }
                    });
                }

                card.querySelector('.buy-btn').addEventListener('click', () => {
                    if (this.callbacks.onUpgradeItem('weapons', w.id, cost)) {
                        this._renderShopContent();
                    }
                });

                this.els.upgradeGrid.appendChild(card);
            });
        } else if (this.activeShopTab === 'tools') {
            TOOL_LIST.forEach((t) => {
                const lvl = player.toolLevels[t.id] || 0;
                const isUnlocked = lvl > 0;
                const isMax = lvl >= t.maxLevel;
                const isEquipped = player.equippedTools.includes(t.id);
                const cost = Math.round(t.baseCost * Math.pow(t.costMult, lvl));

                const curStats = getToolStats(t.id, Math.max(1, lvl));
                const nextStats = getToolStats(t.id, Math.min(t.maxLevel, Math.max(1, lvl) + 1));

                const statsHtml = `
          <div>Blast Damage: <b>${curStats.damage}</b> ${isUnlocked && !isMax ? `→ <span class="stat-next">${nextStats.damage}</span>` : ''}</div>
          <div>Blast Radius: <b>${curStats.radius}m</b> ${isUnlocked && !isMax ? `→ <span class="stat-next">${nextStats.radius}m</span>` : ''}</div>
          <div>Cooldown: <b>${t.cooldown}s</b></div>
        `;

                const canEquipAction = isUnlocked && (isEquipped || player.equippedTools.length < 2);

                const card = document.createElement('div');
                card.className = `upgrade-card ${isEquipped ? 'equipped-card' : ''}`;
                card.innerHTML = `
          <div class="card-top">
            <span class="upgrade-lvl">${!isUnlocked ? 'LOCKED' : isMax ? 'MAX (LVL 5)' : `LVL ${lvl} / ${t.maxLevel}`}</span>
            <div class="card-art">${ITEM_SVGS[t.id]}</div>
            <h4>${t.name}</h4>
            <div class="stat-preview">${statsHtml}</div>
          </div>
          <div class="card-actions">
            ${
                    isUnlocked
                        ? `<button class="equip-btn ${isEquipped ? 'is-equipped' : ''}" ${!canEquipAction ? 'disabled' : ''}>
                    ${isEquipped ? 'EQUIPPED' : player.equippedTools.length >= 2 ? 'SLOTS FULL' : 'EQUIP'}
                  </button>`
                        : ''
                }
            <button class="buy-btn" ${isMax || player.cash < cost ? 'disabled' : ''}>
              ${!isUnlocked ? `UNLOCK ($${cost})` : isMax ? 'MAXED' : `UPGRADE ($${cost})`}
            </button>
          </div>
        `;

                const equipBtn = card.querySelector('.equip-btn');
                if (equipBtn) {
                    equipBtn.addEventListener('click', () => {
                        if (this.callbacks.onToggleEquipTool(t.id)) {
                            this._renderShopContent();
                        }
                    });
                }

                card.querySelector('.buy-btn').addEventListener('click', () => {
                    if (this.callbacks.onUpgradeItem('tools', t.id, cost)) {
                        this._renderShopContent();
                    }
                });

                this.els.upgradeGrid.appendChild(card);
            });
        }
    }

    showEndScreen(isVictory, checkpointWave) {
        if (isVictory) {
            this.els.endTitle.textContent = 'HOUSE CLEARED!';
            this.els.endTitle.style.color = '#4ade80';
            this.els.endSub.textContent = 'Boss defeated! Replay Level 1 with all your upgrades & weapons.';
            this.els.deathShopBtn.style.display = 'none';
            this.els.retryBtn.textContent = 'PLAY AGAIN (WAVE 1)';
        } else {
            this.els.endTitle.textContent = 'YOU DIED';
            this.els.endTitle.style.color = '#ef4444';
            this.els.endSub.textContent = `Checkpoint active: You keep all upgrades & restart at Wave ${checkpointWave}.`;
            this.els.deathShopBtn.style.display = 'inline-block';
            this.els.retryBtn.textContent = `RESTART AT WAVE ${checkpointWave}`;
        }
        this.els.endModal.classList.add('active');
    }
}