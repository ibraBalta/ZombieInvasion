export const MAP_01_HOUSE = {
    id: 'map01_house',
    name: 'Suburban Family House',
    width: 34,
    depth: 26,
    playerSpawn: { x: 0, z: 3.8 },

    // Limites intérieures de la maison (mur invisible uniquement pour le joueur)
    playerBounds: {
        minX: -16.725,
        maxX: 16.725,
        minZ: -12.725,
        maxZ: 12.725
    },

    // Revêtements de sol par pièce
    floorZones: [
        // Cuisine (Sud-Ouest) - Carrelage porcelaine
        { x: -11.5, z: 6.5, w: 11, d: 13, type: 'tile' },
        // Salle de bain (Nord-Centre) - Carrelage clair
        { x: 2.5, z: -10.1, w: 6.0, d: 5.8, type: 'tile_bath' },
        // Chambre principale (Nord-Est) - Moquette tissée
        { x: 11.25, z: -7.75, w: 11.5, d: 10.5, type: 'carpet' },
        // Garage (Sud-Est) - Dalle béton
        { x: 11.5, z: 5.25, w: 11, d: 15.5, type: 'concrete' }
    ],

    // Tapis décoratifs avec bordures
    rugs: [
        { x: -0.6, z: 4.9, w: 6.4, d: 4.6, color: 0x7f1d1d, borderColor: 0xd97706 },
        { x: -11.5, z: -6.5, w: 5.4, d: 4.2, color: 0x1e3a8a, borderColor: 0x93c5fd },
        { x: 12.2, z: -9.5, w: 4.4, d: 3.6, color: 0x3f3f46, borderColor: 0xa1a1aa }
    ],

    // Murs continus avec passages ouverts (aucune porte)
    walls: [
        // === MUR EXTÉRIEUR NORD (z = -13) ===
        { x: -15.5, z: -13, w: 3.0, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },
        // [Fenêtre Salle à manger x: -12.5, w: 3.0]
        { x: -7.25, z: -13, w: 7.5, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },
        // [Ouverture Patio Nord x: -2.1, w: 2.8]
        { x: 4.4, z: -13, w: 10.2, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },
        // [Fenêtre Chambre Nord x: 11.0, w: 3.0]
        { x: 14.75, z: -13, w: 4.5, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },

        // === MUR EXTÉRIEUR SUD (z = +13) ===
        { x: -15.25, z: 13, w: 3.5, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },
        // [Fenêtre Cuisine Sud x: -12.0, w: 3.0]
        { x: -6.0, z: 13, w: 9.0, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },
        // [Entrée Principale Sud x: 0, w: 3.0]
        { x: 5.5, z: 13, w: 8.0, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },
        // [Ouverture Garage Sud x: 11.75, w: 4.5]
        { x: 15.5, z: 13, w: 3.0, d: 0.55, h: 2.8, color: 0xede9e3, exterior: true },

        // === MUR EXTÉRIEUR OUEST (x = -17) ===
        { x: -17, z: -10.5, w: 0.55, d: 5.0, h: 2.8, color: 0xede9e3, exterior: true },
        // [Fenêtre Salle à manger Ouest z: -6.5, d: 3.0]
        { x: -17, z: -3.25, w: 0.55, d: 3.5, h: 2.8, color: 0xede9e3, exterior: true },
        // [Passage latéral Cuisine Ouest z: -0.2, d: 2.6]
        { x: -17, z: 7.05, w: 0.55, d: 11.9, h: 2.8, color: 0xede9e3, exterior: true },

        // === MUR EXTÉRIEUR EST (x = +17) ===
        { x: 17, z: -11.25, w: 0.55, d: 3.5, h: 2.8, color: 0xede9e3, exterior: true },
        // [Fenêtre Chambre Est z: -8.0, d: 3.0]
        { x: 17, z: -2.5, w: 0.55, d: 8.0, h: 2.8, color: 0xede9e3, exterior: true },
        // [Passage latéral Garage Est z: 2.8, d: 2.6]
        { x: 17, z: 8.55, w: 0.55, d: 8.9, h: 2.8, color: 0xede9e3, exterior: true },

        // === CLOISONS INTÉRIEURES ===
        { x: -6.0, z: -10.25, w: 0.4, d: 5.5, h: 2.65, color: 0xe2ddd5 },
        { x: -6.0, z: -0.4, w: 0.4, d: 7.8, h: 2.65, color: 0xe2ddd5 },
        { x: -6.0, z: 9.55, w: 0.4, d: 6.9, h: 2.65, color: 0xe2ddd5 },

        // Salle de bain
        { x: -0.5, z: -10.1, w: 0.4, d: 5.8, h: 2.65, color: 0xdbeafe },
        { x: 5.5, z: -10.1, w: 0.4, d: 5.8, h: 2.65, color: 0xdbeafe },
        { x: 3.95, z: -7.2, w: 3.1, d: 0.4, h: 2.65, color: 0xdbeafe },

        // Chambre principale
        { x: 5.5, z: -6.2, w: 0.4, d: 2.0, h: 2.65, color: 0xe2ddd5 },
        { x: 5.5, z: -2.65, w: 0.4, d: 0.3, h: 2.65, color: 0xe2ddd5 },
        { x: 11.25, z: -2.5, w: 11.5, d: 0.4, h: 2.65, color: 0xe2ddd5 },

        // Séparation Garage / Salon
        { x: 6.0, z: 0.5, w: 0.4, d: 6.0, h: 2.65, color: 0xe2ddd5 },
        { x: 6.0, z: 9.55, w: 0.4, d: 6.9, h: 2.65, color: 0xe2ddd5 }
    ],

    // Fenêtres architecturales (allège + rebord bois + vitre + volets extérieurs)
    windows: [
        { x: -12.5, z: -13, w: 3.0, d: 0.55 },
        { x: 11.0, z: -13, w: 3.0, d: 0.55 },
        { x: -12.0, z: 13, w: 3.0, d: 0.55 },
        { x: -17, z: -6.5, w: 0.55, d: 3.0 },
        { x: 17, z: -8.0, w: 0.55, d: 3.0 }
    ],

    // Seuils au sol uniquement (aucune porte)
    thresholds: [
        { x: -2.1, z: -13, w: 2.8, d: 0.55 },
        { x: 0, z: 13, w: 3.0, d: 0.55 },
        { x: 11.75, z: 13, w: 4.5, d: 0.55 },
        { x: -17, z: -0.2, w: 0.55, d: 2.6 },
        { x: 17, z: 2.8, w: 0.55, d: 2.6 }
    ],

    // Mobilier détaillé par pièce
    furniture: [
        // === SALON ===
        { type: 'sofa', x: -0.6, z: 2.3, w: 3.8, d: 1.25, h: 0.95, lowCover: true },
        { type: 'coffee_table', x: -0.6, z: 4.8, w: 2.2, d: 1.05, h: 0.48, lowCover: true },
        { type: 'tv_stand', x: -0.6, z: 8.2, w: 3.0, d: 0.75, h: 0.85, lowCover: true },
        { type: 'bookshelf', x: -5.35, z: 0.8, w: 0.65, d: 2.4, h: 1.95, lowCover: false },
        { type: 'floor_lamp', x: 1.85, z: 2.1, w: 0.55, d: 0.55, h: 1.75, lowCover: true },
        { type: 'plant', x: 5.1, z: 1.6, w: 0.75, d: 0.75, h: 1.35, lowCover: true },
        { type: 'plant', x: -5.1, z: 11.8, w: 0.75, d: 0.75, h: 1.35, lowCover: true },

        // === CUISINE ===
        { type: 'kitchen_counter', x: -16.05, z: 6.0, w: 1.15, d: 6.6, h: 0.95, lowCover: true },
        { type: 'fridge', x: -15.95, z: 11.2, w: 1.25, d: 1.35, h: 2.05, lowCover: false },
        { type: 'kitchen_island', x: -11.2, z: 6.8, w: 1.65, d: 3.8, h: 0.95, lowCover: true },

        // === SALLE À MANGER ===
        { type: 'dining_table', x: -11.5, z: -6.5, w: 3.4, d: 1.8, h: 0.85, lowCover: true },
        { type: 'sideboard', x: -11.5, z: -12.1, w: 3.2, d: 0.7, h: 1.05, lowCover: true },
        { type: 'plant', x: -15.8, z: -11.8, w: 0.75, d: 0.75, h: 1.4, lowCover: true },

        // === SALLE DE BAIN ===
        { type: 'bathtub', x: 2.5, z: -11.9, w: 2.6, d: 1.15, h: 0.72, lowCover: true },
        { type: 'vanity', x: 4.75, z: -9.1, w: 0.85, d: 1.9, h: 0.9, lowCover: true },
        { type: 'toilet', x: 0.4, z: -12.1, w: 0.7, d: 0.85, h: 0.78, lowCover: true },

        // === CHAMBRE PRINCIPALE ===
        { type: 'bed', x: 12.2, z: -9.8, w: 3.0, d: 2.6, h: 0.78, lowCover: true },
        { type: 'nightstand', x: 10.1, z: -11.8, w: 0.75, d: 0.75, h: 0.65, lowCover: true },
        { type: 'nightstand', x: 14.3, z: -11.8, w: 0.75, d: 0.75, h: 0.65, lowCover: true },
        { type: 'wardrobe', x: 7.0, z: -12.05, w: 2.4, d: 0.85, h: 2.1, lowCover: false },
        { type: 'plant', x: 15.9, z: -3.5, w: 0.75, d: 0.75, h: 1.35, lowCover: true },

        // === GARAGE ===
        { type: 'workbench', x: 11.5, z: -1.65, w: 4.6, d: 1.05, h: 0.95, lowCover: true },
        { type: 'crates', x: 7.3, z: -0.9, w: 1.6, d: 1.6, h: 1.35, lowCover: false },
        { type: 'car', x: 11.8, z: 5.5, w: 2.55, d: 4.6, h: 1.25, lowCover: true }
    ],

    // Points d'apparition extérieurs
    spawnPoints: [
        { x: -2.1, z: -15.5 },
        { x: 0, z: 15.8 },
        { x: 11.75, z: 16.0 },
        { x: -19.5, z: -0.2 },
        { x: 19.5, z: 2.8 }
    ],

    // Éclairage chaleureux par pièce + appliques extérieures
    lights: [
        { x: -0.6, y: 4.8, z: 4.5, color: 0xffedd5, intensity: 1.45, distance: 21 },
        { x: -11.5, y: 4.8, z: 6.2, color: 0xf0f9ff, intensity: 1.25, distance: 18 },
        { x: -11.5, y: 4.8, z: -6.5, color: 0xfef3c7, intensity: 1.15, distance: 17 },
        { x: 11.5, y: 4.8, z: -8.0, color: 0xfde68a, intensity: 1.2, distance: 17 },
        { x: 11.5, y: 4.8, z: 5.5, color: 0xe0f2fe, intensity: 1.15, distance: 18 },
        { x: 2.5, y: 4.5, z: -10.0, color: 0xf8fafc, intensity: 1.05, distance: 12 },
        { x: 0, y: 3.2, z: 14.2, color: 0xfbbf24, intensity: 0.9, distance: 11 },
        { x: -2.1, y: 3.2, z: -14.2, color: 0xfbbf24, intensity: 0.85, distance: 11 }
    ],

    // 5 Vagues (Vague 5 = Boss)
    waves: [
        {
            wave: 1,
            spawnInterval: 1.55,
            enemies: [{ type: 'walker', count: 8 }]
        },
        {
            wave: 2,
            spawnInterval: 1.3,
            enemies: [
                { type: 'walker', count: 10 },
                { type: 'runner', count: 4 }
            ]
        },
        {
            wave: 3,
            spawnInterval: 1.1,
            enemies: [
                { type: 'walker', count: 12 },
                { type: 'runner', count: 6 },
                { type: 'brute', count: 1 }
            ]
        },
        {
            wave: 4,
            spawnInterval: 0.95,
            enemies: [
                { type: 'walker', count: 14 },
                { type: 'runner', count: 8 },
                { type: 'brute', count: 2 }
            ]
        },
        {
            wave: 5,
            spawnInterval: 1.3,
            isBossWave: true,
            enemies: [
                { type: 'house_boss', count: 1 },
                { type: 'walker', count: 10 },
                { type: 'runner', count: 5 }
            ]
        }
    ]
};