export const WEAPONS = {
    knife: {
        id: 'knife',
        type: 'melee',
        name: 'Combat Knife',
        baseDamage: 40,
        damagePerLvl: 16,
        baseFireRate: 2.0,
        fireRatePerLvl: 0.3,
        range: 2.4,
        arc: 1.4,
        knockback: 5.5,
        maxLevel: 5,
        baseCost: 45,
        costMult: 1.55
    },
    pistol: {
        id: 'pistol',
        type: 'ranged',
        name: '9mm Tactical Pistol',
        baseDamage: 26,
        damagePerLvl: 8,
        baseFireRate: 3.3,
        fireRatePerLvl: 0.38,
        baseMagSize: 10,
        magPerLvl: 2,
        reloadTime: 1.15,
        pellets: 1,
        spread: 0.035,
        range: 26,
        knockback: 4.5,
        pitchScale: 1.05,
        maxLevel: 5,
        baseCost: 75,
        costMult: 1.55
    },
    shotgun: {
        id: 'shotgun',
        type: 'ranged',
        name: '12-Gauge Shotgun',
        baseDamage: 18,
        damagePerLvl: 5,
        baseFireRate: 1.15,
        fireRatePerLvl: 0.16,
        baseMagSize: 5,
        magPerLvl: 1,
        reloadTime: 1.5,
        pellets: 6,
        spread: 0.22,
        range: 15,
        knockback: 8.5,
        pitchScale: 0.72,
        maxLevel: 5,
        baseCost: 150,
        costMult: 1.6
    }
};

export const WEAPON_LIST = [WEAPONS.knife, WEAPONS.pistol, WEAPONS.shotgun];

export const TOOLS = {
    grenade: {
        id: 'grenade',
        name: 'Frag Grenade',
        baseDamage: 120,
        damagePerLvl: 50,
        baseRadius: 3.2,
        radiusPerLvl: 0.6,
        cooldown: 7.0,
        throwRange: 13.5,
        fuseTime: 1.1,
        maxLevel: 5,
        baseCost: 90,
        costMult: 1.55
    }
};

export const TOOL_LIST = [TOOLS.grenade];

export function getWeaponStats(weaponId, level = 1) {
    const cfg = WEAPONS[weaponId];
    const lvl = Math.max(1, Math.min(cfg.maxLevel, level));
    const step = lvl - 1;

    if (cfg.type === 'melee') {
        return {
            ...cfg,
            level: lvl,
            damage: Math.round(cfg.baseDamage + step * cfg.damagePerLvl),
            fireRate: Number((cfg.baseFireRate + step * cfg.fireRatePerLvl).toFixed(2)),
            magSize: 0
        };
    }

    return {
        ...cfg,
        level: lvl,
        damage: Math.round(cfg.baseDamage + step * cfg.damagePerLvl),
        fireRate: Number((cfg.baseFireRate + step * cfg.fireRatePerLvl).toFixed(2)),
        magSize: cfg.baseMagSize + step * cfg.magPerLvl
    };
}

export function getToolStats(toolId, level = 1) {
    const cfg = TOOLS[toolId];
    const lvl = Math.max(1, Math.min(cfg.maxLevel, level));
    const step = lvl - 1;

    return {
        ...cfg,
        level: lvl,
        damage: Math.round(cfg.baseDamage + step * cfg.damagePerLvl),
        radius: Number((cfg.baseRadius + step * cfg.radiusPerLvl).toFixed(2))
    };
}