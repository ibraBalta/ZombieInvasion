import * as THREE from 'three';

export class MapBuilder {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group();
        this.scene.add(this.group);
        this.colliders = [];
        this.surfaces = [];

        this.cellSize = 0.65;
        this.gridMinX = -22;
        this.gridMaxX = 22;
        this.gridMinZ = -18;
        this.gridMaxZ = 18;
        this.cols = Math.ceil((this.gridMaxX - this.gridMinX) / this.cellSize);
        this.rows = Math.ceil((this.gridMaxZ - this.gridMinZ) / this.cellSize);
        this.walkableGrid = [];
    }

    _registerSurface(x, z, w, d, topY) {
        this.surfaces.push({
            minX: x - w / 2,
            maxX: x + w / 2,
            minZ: z - d / 2,
            maxZ: z + d / 2,
            topY
        });
    }

    getSurfaceHeight(x, z) {
        let maxY = -0.06;
        for (let i = 0; i < this.surfaces.length; i++) {
            const s = this.surfaces[i];
            if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
                if (s.topY > maxY) maxY = s.topY;
            }
        }
        return maxY;
    }

    getMaxSurfaceHeightInRadius(x, z, radius = 0.35) {
        let maxY = this.getSurfaceHeight(x, z);
        const offsets = [
            [radius, 0],
            [-radius, 0],
            [0, radius],
            [0, -radius],
            [radius * 0.7, radius * 0.7],
            [-radius * 0.7, radius * 0.7],
            [radius * 0.7, -radius * 0.7],
            [-radius * 0.7, -radius * 0.7]
        ];
        for (let i = 0; i < offsets.length; i++) {
            const h = this.getSurfaceHeight(x + offsets[i][0], z + offsets[i][1]);
            if (h > maxY) maxY = h;
        }
        return maxY;
    }

    _createWoodTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#6b4732';
        ctx.fillRect(0, 0, 256, 256);

        const planks = 8;
        const h = 256 / planks;
        const tones = ['#734d36', '#65422d', '#7d543c', '#5e3c28'];
        for (let i = 0; i < planks; i++) {
            ctx.fillStyle = tones[i % tones.length];
            ctx.fillRect(0, i * h, 256, h - 2);

            ctx.fillStyle = 'rgba(42, 23, 12, 0.22)';
            ctx.fillRect((i * 53) % 180, i * h + 6, 110, 2);
            ctx.fillRect((i * 97 + 40) % 170, i * h + 18, 85, 1.5);

            const jointX = ((i * 79) % 210) + 20;
            ctx.fillStyle = '#3b2314';
            ctx.fillRect(jointX, i * h, 2, h);
            ctx.fillRect(0, (i + 1) * h - 2, 256, 2);
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(11, 9);
        return tex;
    }

    _createTileTexture(c1, c2, grout, repeatX, repeatY) {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = grout;
        ctx.fillRect(0, 0, 128, 128);

        const half = 64;
        ctx.fillStyle = c1;
        ctx.fillRect(2, 2, half - 4, half - 4);
        ctx.fillRect(half + 2, half + 2, half - 4, half - 4);

        ctx.fillStyle = c2;
        ctx.fillRect(half + 2, 2, half - 4, half - 4);
        ctx.fillRect(2, half + 2, half - 4, half - 4);

        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(5, 5, half - 14, 6);
        ctx.fillRect(half + 5, half + 5, half - 14, 6);

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        return tex;
    }

    _createConcreteTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, 0, 256, 256);

        for (let i = 0; i < 1100; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
            ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
        }

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, 254, 254);

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 4);
        return tex;
    }

    _createCarpetTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#5c554e';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 700; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#6b635b' : '#4a443e';
            ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(6, 5);
        return tex;
    }

    _createGrassTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#162919';
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 1400; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#1e3822' : '#101f13';
            ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(16, 16);
        return tex;
    }

    build(mapConfig) {
        this.clear();

        // === HIÉRARCHIE D'ALTITUDES STRICTES (Zéro chevauchement / Zéro scintillement) ===
        // -0.060 : Pelouse extérieure
        // -0.015 : Haut du soubassement pierre extérieur
        // -0.025 : Allée principale (z > 15.25)
        // -0.005 : Haut de l'allée béton garage (z > 13.28)
        //  0.000 : Parquet principal de la maison
        //  0.010 : Haut du porche d'entrée Sud
        //  0.012 : Sols des pièces (carrelage, moquette, béton garage)
        //  0.020 : Bordures des tapis & terrasse bois arrière
        //  0.026 : Intérieur des tapis
        //  0.036 : Haut des seuils de portes/entrées

        // 1. Pelouse extérieure (y = -0.060)
        const outsideFloor = new THREE.Mesh(
            new THREE.PlaneGeometry(95, 95),
            new THREE.MeshStandardMaterial({ map: this._createGrassTexture(), roughness: 0.95 })
        );
        outsideFloor.rotation.x = -Math.PI / 2;
        outsideFloor.position.y = -0.06;
        outsideFloor.receiveShadow = true;
        this.group.add(outsideFloor);
        this._registerSurface(0, 0, 95, 95, -0.06);

        // Soubassement pierre extérieur (de y = -0.065 à y = -0.015, strictement sous y = 0)
        const foundation = new THREE.Mesh(
            new THREE.BoxGeometry(mapConfig.width + 0.9, 0.05, mapConfig.depth + 0.9),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
        );
        foundation.position.y = -0.04;
        this.group.add(foundation);

        // Porche d'entrée principale Sud (z: 13.28 -> 15.28, topY = 0.010)
        const porch = new THREE.Mesh(
            new THREE.BoxGeometry(4.6, 0.04, 2.0),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 })
        );
        porch.position.set(0, -0.01, 14.28);
        porch.receiveShadow = true;
        this.group.add(porch);
        this._registerSurface(0, 14.28, 4.6, 2.0, 0.01);

        // Allée principale Sud (commence après le porche à z = 15.28 -> 21.8, topY = -0.025)
        const frontWalk = new THREE.Mesh(
            new THREE.PlaneGeometry(3.4, 6.52),
            new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
        );
        frontWalk.rotation.x = -Math.PI / 2;
        frontWalk.position.set(0, -0.025, 18.54);
        frontWalk.receiveShadow = true;
        this.group.add(frontWalk);
        this._registerSurface(0, 18.54, 3.4, 6.52, -0.025);

        // Bordures en pierre de l'allée principale
        [-1.8, 1.8].forEach((bx) => {
            const curb = new THREE.Mesh(
                new THREE.BoxGeometry(0.18, 0.06, 6.4),
                new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
            );
            curb.position.set(bx, 0.005, 18.54);
            this.group.add(curb);
        });

        // Allée béton du Garage (commence après le seuil Sud à z = 13.32 -> 21.5, topY = -0.005)
        const driveway = new THREE.Mesh(
            new THREE.BoxGeometry(5.6, 0.04, 8.18),
            new THREE.MeshStandardMaterial({ map: this._createConcreteTexture(), roughness: 0.88 })
        );
        driveway.position.set(11.75, -0.025, 17.41);
        driveway.receiveShadow = true;
        this.group.add(driveway);
        this._registerSurface(11.75, 17.41, 5.6, 8.18, -0.005);

        // Terrasse bois arrière Nord (commence après le seuil Nord à z = -13.32 -> -17.32, topY = 0.020)
        const backDeck = new THREE.Mesh(
            new THREE.BoxGeometry(7.8, 0.06, 4.0),
            new THREE.MeshStandardMaterial({ map: this._createWoodTexture(), roughness: 0.78 })
        );
        backDeck.position.set(-2.1, -0.01, -15.32);
        backDeck.receiveShadow = true;
        this.group.add(backDeck);
        this._registerSurface(-2.1, -15.32, 7.8, 4.0, 0.02);

        // Aménagement extérieur
        this._buildExteriorLandscaping();

        // 2. Parquet principal de la maison (y = 0.000)
        const mainFloor = new THREE.Mesh(
            new THREE.PlaneGeometry(mapConfig.width, mapConfig.depth),
            new THREE.MeshStandardMaterial({ map: this._createWoodTexture(), roughness: 0.62, metalness: 0.04 })
        );
        mainFloor.rotation.x = -Math.PI / 2;
        mainFloor.position.y = 0.0;
        mainFloor.receiveShadow = true;
        this.group.add(mainFloor);
        this._registerSurface(0, 0, mapConfig.width, mapConfig.depth, 0.0);

        // 3. Revêtements de sol par pièce (y = 0.012)
        (mapConfig.floorZones || []).forEach((zone) => {
            let mat;
            if (zone.type === 'tile') {
                mat = new THREE.MeshStandardMaterial({
                    map: this._createTileTexture('#e2e8f0', '#cbd5e1', '#64748b', 6, 7),
                    roughness: 0.36
                });
            } else if (zone.type === 'tile_bath') {
                mat = new THREE.MeshStandardMaterial({
                    map: this._createTileTexture('#f1f5f9', '#dbeafe', '#94a3b8', 5, 5),
                    roughness: 0.3
                });
            } else if (zone.type === 'carpet') {
                mat = new THREE.MeshStandardMaterial({ map: this._createCarpetTexture(), roughness: 0.92 });
            } else {
                mat = new THREE.MeshStandardMaterial({ map: this._createConcreteTexture(), roughness: 0.86 });
            }

            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(zone.w, zone.d), mat);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.set(zone.x, 0.012, zone.z);
            mesh.receiveShadow = true;
            this.group.add(mesh);
            this._registerSurface(zone.x, zone.z, zone.w, zone.d, 0.012);
        });

        // 4. Tapis avec bordure tissée (bordure y = 0.020, tapis y = 0.026)
        (mapConfig.rugs || []).forEach((r) => {
            if (r.borderColor) {
                const border = new THREE.Mesh(
                    new THREE.PlaneGeometry(r.w + 0.24, r.d + 0.24),
                    new THREE.MeshStandardMaterial({ color: r.borderColor, roughness: 0.88 })
                );
                border.rotation.x = -Math.PI / 2;
                border.position.set(r.x, 0.02, r.z);
                border.receiveShadow = true;
                this.group.add(border);
            }

            const rug = new THREE.Mesh(
                new THREE.PlaneGeometry(r.w, r.d),
                new THREE.MeshStandardMaterial({ color: r.color, roughness: 0.9 })
            );
            rug.rotation.x = -Math.PI / 2;
            rug.position.set(r.x, 0.026, r.z);
            rug.receiveShadow = true;
            this.group.add(rug);
            this._registerSurface(r.x, r.z, r.w + 0.24, r.d + 0.24, 0.026);
        });

        // 5. Murs avec plinthes et couronnement
        mapConfig.walls.forEach((w) => this._addWall(w));

        // 6. Fenêtres architecturales
        (mapConfig.windows || []).forEach((win) => this._addWindow(win));

        // 7. Seuils d'entrées (bottom y = 0.014 -> top y = 0.036, zéro chevauchement)
        (mapConfig.thresholds || []).forEach((th) => {
            const thresh = new THREE.Mesh(
                new THREE.BoxGeometry(th.w, 0.022, th.d),
                new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.35, roughness: 0.55 })
            );
            thresh.position.set(th.x, 0.025, th.z);
            thresh.receiveShadow = true;
            this.group.add(thresh);
            this._registerSurface(th.x, th.z, th.w, th.d, 0.036);
        });

        // 8. Mobilier détaillé
        mapConfig.furniture.forEach((f) => this._addDetailedFurniture(f));

        // 9. Lumières intérieures & lanternes extérieures
        mapConfig.lights.forEach((l) => {
            const pt = new THREE.PointLight(l.color, l.intensity, l.distance);
            pt.position.set(l.x, l.y, l.z);
            this.group.add(pt);
        });

        this._addWallLantern(-1.9, 2.2, 13.38);
        this._addWallLantern(1.9, 2.2, 13.38);
        this._addWallLantern(-3.9, 2.2, -13.38);

        // 10. Optimisation CPU : figer les matrices des objets statiques
        this.group.traverse((obj) => {
            if (obj.isMesh) {
                obj.updateMatrix();
                obj.matrixAutoUpdate = false;
            }
        });

        // 11. Grille de navigation A*
        this._buildNavGrid();
    }

    _addWallLantern(x, y, z) {
        const bracket = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.28, 0.16),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
        );
        bracket.position.set(x, y, z);
        this.group.add(bracket);

        const bulb = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.16, 0.1),
            new THREE.MeshStandardMaterial({
                color: 0xfef3c7,
                emissive: 0xfbbf24,
                emissiveIntensity: 1.6
            })
        );
        bulb.position.set(x, y - 0.04, z + (z > 0 ? 0.06 : -0.06));
        this.group.add(bulb);
    }

    _buildExteriorLandscaping() {
        const bushMat = new THREE.MeshStandardMaterial({ color: 0x1e4620, roughness: 0.88 });
        const flowerColors = [0xf43f5e, 0xfbbf24, 0xa855f7, 0xfb7185];
        const planterMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });

        const beds = [
            { x: -6.4, z: 14.0, w: 4.2, d: 1.0 },
            { x: 5.5, z: 14.0, w: 3.8, d: 1.0 },
            { x: -8.2, z: -14.0, w: 4.0, d: 1.0 },
            { x: 5.2, z: -14.0, w: 4.4, d: 1.0 }
        ];

        beds.forEach((b, idx) => {
            const soil = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.14, b.d), planterMat);
            soil.position.set(b.x, 0.04, b.z);
            this.group.add(soil);

            const count = Math.floor(b.w * 2.5);
            for (let i = 0; i < count; i++) {
                const fx = b.x - b.w / 2 + 0.3 + (i / count) * (b.w - 0.5);
                const fz = b.z + (i % 2 === 0 ? -0.18 : 0.18);
                const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), bushMat);
                shrub.position.set(fx, 0.25, fz);
                this.group.add(shrub);

                const bloom = new THREE.Mesh(
                    new THREE.SphereGeometry(0.09, 6, 6),
                    new THREE.MeshStandardMaterial({
                        color: flowerColors[(idx + i) % flowerColors.length],
                        roughness: 0.6
                    })
                );
                bloom.position.set(fx, 0.45, fz);
                this.group.add(bloom);
            }
        });

        const bushes = [
            [-15.5, 14.3], [-9.2, 14.3], [8.2, 14.3],
            [-15.5, -14.3], [15.5, -14.3],
            [-18.3, -10.5], [-18.3, 6.0], [-18.3, 10.5],
            [18.3, -11.0], [18.3, -3.5], [18.3, 9.5]
        ];
        bushes.forEach(([bx, bz]) => {
            const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), bushMat);
            bush.scale.set(1.2, 0.85, 1.1);
            bush.position.set(bx, 0.48, bz);
            bush.castShadow = true;
            this.group.add(bush);
        });

        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2312, roughness: 0.9 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x143618, roughness: 0.85 });
        const trees = [
            [-23, -16], [-24, 8], [23, -15], [24, 12], [-12, -20], [14, -20]
        ];
        trees.forEach(([tx, tz]) => {
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 2.6, 8), trunkMat);
            trunk.position.set(tx, 1.25, tz);
            trunk.castShadow = true;
            this.group.add(trunk);

            const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.85, 1), leafMat);
            crown.position.set(tx, 3.15, tz);
            crown.castShadow = true;
            this.group.add(crown);
        });
    }

    _addWall(w) {
        const wallMesh = new THREE.Mesh(
            new THREE.BoxGeometry(w.w, w.h, w.d),
            new THREE.MeshStandardMaterial({ color: w.color, roughness: 0.78 })
        );
        wallMesh.position.set(w.x, w.h / 2 + 0.013, w.z);
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        this.group.add(wallMesh);

        const baseboard = new THREE.Mesh(
            new THREE.BoxGeometry(w.w + 0.04, 0.14, w.d + 0.04),
            new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.72 })
        );
        baseboard.position.set(w.x, 0.083, w.z);
        this.group.add(baseboard);

        const capMesh = new THREE.Mesh(
            new THREE.BoxGeometry(w.w + 0.03, 0.08, w.d + 0.03),
            new THREE.MeshStandardMaterial({ color: w.exterior ? 0x334155 : 0x475569, roughness: 0.65 })
        );
        capMesh.position.set(w.x, w.h + 0.033, w.z);
        this.group.add(capMesh);

        this.colliders.push({
            minX: w.x - w.w / 2,
            maxX: w.x + w.w / 2,
            minZ: w.z - w.d / 2,
            maxZ: w.z + w.d / 2,
            lowCover: false
        });
    }

    _addWindow(win) {
        const sillHeight = 0.92;
        const totalHeight = 2.8;
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 });
        const shutterMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.7 });
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xede9e3, roughness: 0.78 });
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0xbae6fd,
            transparent: true,
            opacity: 0.34,
            roughness: 0.12,
            metalness: 0.35
        });

        const sillWall = new THREE.Mesh(new THREE.BoxGeometry(win.w, sillHeight, win.d), wallMat);
        sillWall.position.set(win.x, sillHeight / 2 + 0.013, win.z);
        sillWall.castShadow = true;
        sillWall.receiveShadow = true;
        this.group.add(sillWall);

        const ledge = new THREE.Mesh(new THREE.BoxGeometry(win.w + 0.1, 0.08, win.d + 0.14), frameMat);
        ledge.position.set(win.x, sillHeight + 0.033, win.z);
        this.group.add(ledge);

        const isHorizontal = win.w > win.d;
        const glassW = isHorizontal ? win.w - 0.16 : 0.06;
        const glassD = isHorizontal ? 0.06 : win.d - 0.16;
        const glassH = 1.35;
        const glass = new THREE.Mesh(new THREE.BoxGeometry(glassW, glassH, glassD), glassMat);
        glass.position.set(win.x, sillHeight + glassH / 2 + 0.053, win.z);
        this.group.add(glass);

        const vMullion = new THREE.Mesh(
            new THREE.BoxGeometry(isHorizontal ? 0.07 : win.w * 0.7, glassH, isHorizontal ? win.d * 0.7 : 0.07),
            frameMat
        );
        vMullion.position.set(win.x, sillHeight + glassH / 2 + 0.053, win.z);
        this.group.add(vMullion);

        const hMullion = new THREE.Mesh(
            new THREE.BoxGeometry(isHorizontal ? win.w - 0.12 : win.w * 0.7, 0.06, isHorizontal ? win.d * 0.7 : win.d - 0.12),
            frameMat
        );
        hMullion.position.set(win.x, sillHeight + glassH / 2 + 0.053, win.z);
        this.group.add(hMullion);

        if (isHorizontal) {
            const outZ = win.z + (win.z > 0 ? 0.31 : -0.31);
            [-1, 1].forEach((side) => {
                const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.45, glassH + 0.1, 0.06), shutterMat);
                shutter.position.set(win.x + side * (win.w / 2 + 0.25), sillHeight + glassH / 2 + 0.053, outZ);
                this.group.add(shutter);
            });
        } else {
            const outX = win.x + (win.x > 0 ? 0.31 : -0.31);
            [-1, 1].forEach((side) => {
                const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.06, glassH + 0.1, 0.45), shutterMat);
                shutter.position.set(outX, sillHeight + glassH / 2 + 0.053, win.z + side * (win.d / 2 + 0.25));
                this.group.add(shutter);
            });
        }

        const headerH = totalHeight - (sillHeight + glassH);
        const header = new THREE.Mesh(new THREE.BoxGeometry(win.w, headerH, win.d), wallMat);
        header.position.set(win.x, totalHeight - headerH / 2 + 0.013, win.z);
        this.group.add(header);

        this.colliders.push({
            minX: win.x - win.w / 2,
            maxX: win.x + win.w / 2,
            minZ: win.z - win.d / 2,
            maxZ: win.z + win.d / 2,
            lowCover: true
        });
    }

    _addDetailedFurniture(f) {
        const floorOffset = this.getMaxSurfaceHeightInRadius(f.x, f.z, Math.max(f.w, f.d) * 0.45) + 0.004;
        const container = new THREE.Group();
        container.position.set(f.x, floorOffset, f.z);

        const addPart = (w, h, d, x, y, z, color, roughness = 0.75, metalness = 0.05, receiveShadow = true) => {
            const m = new THREE.Mesh(
                new THREE.BoxGeometry(w, h, d),
                new THREE.MeshStandardMaterial({ color, roughness, metalness })
            );
            m.position.set(x, y, z);
            m.castShadow = true;
            m.receiveShadow = receiveShadow;
            container.add(m);
            return m;
        };

        switch (f.type) {
            case 'sofa': {
                addPart(f.w, 0.42, f.d, 0, 0.21, 0, 0x334155, 0.88);
                [-1.15, 0, 1.15].forEach((cx) => {
                    addPart(1.08, 0.14, f.d - 0.24, cx, 0.45, 0.08, 0x475569, 0.9);
                });
                addPart(f.w, 0.56, 0.28, 0, 0.64, -f.d / 2 + 0.14, 0x1e293b, 0.88);
                addPart(0.28, 0.64, f.d, -f.w / 2 + 0.14, 0.32, 0, 0x1e293b, 0.88);
                addPart(0.28, 0.64, f.d, f.w / 2 - 0.14, 0.32, 0, 0x1e293b, 0.88);
                addPart(0.45, 0.36, 0.16, -1.35, 0.62, -0.25, 0xd97706, 0.85);
                addPart(0.45, 0.36, 0.16, 1.35, 0.62, -0.25, 0xb91c1c, 0.85);
                break;
            }
            case 'coffee_table': {
                addPart(f.w, 0.08, f.d, 0, f.h - 0.04, 0, 0x78350f, 0.52);
                addPart(f.w - 0.3, 0.02, f.d - 0.3, 0, f.h + 0.012, 0, 0xbae6fd, 0.15, 0.3);
                addPart(0.42, 0.03, 0.3, -0.35, f.h + 0.038, 0.05, 0xf8fafc, 0.7);
                const lx = f.w / 2 - 0.12;
                const lz = f.d / 2 - 0.12;
                [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
                    addPart(0.1, f.h - 0.08, 0.1, px, (f.h - 0.08) / 2, pz, 0x451a03, 0.65);
                });
                break;
            }
            case 'dining_table': {
                addPart(f.w, 0.1, f.d, 0, f.h - 0.05, 0, 0x78350f, 0.55);
                addPart(f.w - 0.2, 0.015, 0.45, 0, f.h + 0.012, 0, 0xfef3c7, 0.85);
                const lx = f.w / 2 - 0.14;
                const lz = f.d / 2 - 0.14;
                [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
                    addPart(0.12, f.h - 0.1, 0.12, px, (f.h - 0.1) / 2, pz, 0x451a03, 0.65);
                });
                [-0.85, 0.85].forEach((cx) => {
                    [-1, 1].forEach((sideZ) => {
                        const cz = sideZ * (f.d / 2 + 0.14);
                        addPart(0.55, 0.08, 0.5, cx, 0.46, cz, 0x92400e, 0.65);
                        addPart(0.55, 0.52, 0.08, cx, 0.74, cz + sideZ * 0.22, 0x78350f, 0.65);
                    });
                });
                break;
            }
            case 'tv_stand': {
                addPart(f.w, 0.54, f.d, 0, 0.27, 0, 0x3f2e21, 0.6);
                addPart(f.w * 0.76, 0.92, 0.08, 0, 1.05, 0, 0x090d16, 0.25, 0.4);
                const screen = addPart(f.w * 0.72, 0.82, 0.02, 0, 1.05, -0.055, 0x1e3a8a, 0.2, 0.2);
                screen.material.emissive.setHex(0x1d4ed8);
                screen.material.emissiveIntensity = 0.5;
                [-f.w * 0.42, f.w * 0.42].forEach((sx) => {
                    addPart(0.22, 0.36, 0.22, sx, 0.72, 0, 0x18181b, 0.4, 0.3);
                });
                break;
            }
            case 'kitchen_counter': {
                addPart(f.w, f.h - 0.08, f.d, 0, (f.h - 0.08) / 2, 0, 0x334155, 0.65);
                addPart(f.w + 0.08, 0.08, f.d + 0.08, 0, f.h - 0.04, 0, 0xf8fafc, 0.3, 0.1);
                addPart(0.65, 0.03, 0.95, 0.05, f.h + 0.018, -1.4, 0x94a3b8, 0.25, 0.8);
                addPart(0.08, 0.26, 0.08, -0.25, f.h + 0.14, -1.4, 0xe2e8f0, 0.2, 0.9);
                addPart(0.75, 0.03, 0.95, 0.05, f.h + 0.018, 1.4, 0x0f172a, 0.3, 0.5);
                [[-0.12, 1.15], [0.22, 1.15], [-0.12, 1.65], [0.22, 1.65]].forEach(([bx, bz]) => {
                    addPart(0.22, 0.02, 0.22, bx, f.h + 0.044, bz, 0x475569, 0.4, 0.6);
                });
                break;
            }
            case 'kitchen_island': {
                addPart(f.w - 0.35, f.h - 0.08, f.d, -0.15, (f.h - 0.08) / 2, 0, 0x334155, 0.65);
                addPart(f.w + 0.06, 0.08, f.d + 0.08, 0, f.h - 0.04, 0, 0xf8fafc, 0.3, 0.1);
                [-1.1, 0, 1.1].forEach((sz) => {
                    addPart(0.42, 0.07, 0.42, f.w / 2 - 0.12, 0.66, sz, 0x78350f, 0.55);
                    addPart(0.08, 0.64, 0.08, f.w / 2 - 0.12, 0.32, sz, 0x18181b, 0.4, 0.7);
                });
                break;
            }
            case 'fridge': {
                addPart(f.w, f.h, f.d, 0, f.h / 2, 0, 0xcbd5e1, 0.28, 0.7);
                addPart(0.05, f.h - 0.1, 0.04, f.w / 2 + 0.03, f.h / 2, 0, 0x475569, 0.4);
                addPart(0.06, 0.72, 0.07, f.w / 2 + 0.05, 1.22, -0.22, 0x94a3b8, 0.2, 0.85);
                addPart(0.06, 0.72, 0.07, f.w / 2 + 0.05, 1.22, 0.22, 0x94a3b8, 0.2, 0.85);
                break;
            }
            case 'bed': {
                addPart(f.w, 0.34, f.d, 0, 0.17, 0, 0x451a03, 0.65);
                addPart(f.w + 0.1, 1.15, 0.16, 0, 0.58, -f.d / 2 + 0.08, 0x3f2312, 0.65);
                addPart(f.w - 0.14, 0.24, f.d - 0.2, 0, 0.45, 0.04, 0xf8fafc, 0.85);
                addPart(f.w - 0.1, 0.27, f.d * 0.64, 0, 0.47, f.d * 0.17, 0x1e40af, 0.85);
                addPart(f.w - 0.1, 0.28, 0.32, 0, 0.48, -f.d * 0.14, 0x93c5fd, 0.85);
                addPart(0.88, 0.15, 0.52, -0.68, 0.63, -f.d * 0.33, 0xffffff, 0.8);
                addPart(0.88, 0.15, 0.52, 0.68, 0.63, -f.d * 0.33, 0xffffff, 0.8);
                break;
            }
            case 'nightstand': {
                addPart(f.w, f.h, f.d, 0, f.h / 2, 0, 0x451a03, 0.65);
                addPart(0.12, 0.22, 0.12, 0, f.h + 0.11, 0, 0x94a3b8, 0.3, 0.6);
                const shade = addPart(0.28, 0.22, 0.28, 0, f.h + 0.28, 0, 0xfef3c7, 0.7);
                shade.material.emissive.setHex(0xf59e0b);
                shade.material.emissiveIntensity = 0.65;
                break;
            }
            case 'floor_lamp': {
                // Pied lourd surélevé de 6mm au-dessus du parquet et sans auto-ombrage plat
                addPart(0.36, 0.07, 0.36, 0, 0.041, 0, 0x1e293b, 0.55, 0.5, false);
                addPart(0.06, f.h - 0.3, 0.06, 0, (f.h - 0.3) / 2 + 0.04, 0, 0x334155, 0.45, 0.6, false);
                const shade = addPart(0.38, 0.32, 0.38, 0, f.h - 0.14, 0, 0xfef3c7, 0.75, 0, false);
                shade.material.emissive.setHex(0xfbbf24);
                shade.material.emissiveIntensity = 0.7;
                break;
            }
            case 'plant': {
                addPart(0.44, 0.42, 0.44, 0, 0.21, 0, 0x9a3412, 0.75);
                addPart(0.38, 0.06, 0.38, 0, 0.44, 0, 0x291d18, 0.9);
                const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
                [
                    [0, 0.85, 0, 0.34],
                    [-0.16, 0.72, 0.12, 0.24],
                    [0.16, 0.74, -0.1, 0.25],
                    [0.05, 1.05, 0.06, 0.22]
                ].forEach(([lx, ly, lz, r]) => {
                    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
                    leaf.position.set(lx, ly, lz);
                    leaf.castShadow = true;
                    container.add(leaf);
                });
                break;
            }
            case 'bathtub': {
                addPart(f.w, f.h, f.d, 0, f.h / 2, 0, 0xf8fafc, 0.22, 0.1);
                addPart(f.w - 0.28, 0.05, f.d - 0.28, 0, f.h - 0.1, 0, 0x7dd3fc, 0.12);
                addPart(0.12, 0.22, 0.12, -f.w / 2 + 0.2, f.h + 0.08, 0, 0xe2e8f0, 0.2, 0.9);
                break;
            }
            case 'vanity': {
                addPart(f.w, f.h - 0.08, f.d, 0, (f.h - 0.08) / 2, 0, 0x475569, 0.65);
                addPart(f.w + 0.06, 0.08, f.d + 0.06, 0, f.h - 0.04, 0, 0xf8fafc, 0.25);
                addPart(0.55, 0.04, 0.7, 0, f.h + 0.022, 0, 0xe2e8f0, 0.2, 0.5);
                break;
            }
            case 'toilet': {
                addPart(0.52, 0.42, 0.62, 0, 0.21, 0.08, 0xf8fafc, 0.25);
                addPart(0.48, 0.46, 0.24, 0, 0.55, -0.26, 0xf8fafc, 0.25);
                break;
            }
            case 'sideboard':
            case 'bookshelf':
            case 'wardrobe': {
                addPart(f.w, f.h, f.d, 0, f.h / 2, 0, 0x5c3a21, 0.65);
                addPart(f.w + 0.06, 0.06, f.d + 0.06, 0, f.h + 0.035, 0, 0x3f2312, 0.65);
                break;
            }
            case 'car': {
                addPart(f.w - 0.15, 0.62, f.d, 0, 0.46, 0, 0x991b1b, 0.3, 0.6);
                addPart(f.w - 0.35, 0.52, f.d * 0.52, 0, 1.0, -0.15, 0x7f1d1d, 0.3, 0.6);
                addPart(f.w - 0.32, 0.44, f.d * 0.48, 0, 1.0, -0.15, 0x0f172a, 0.15, 0.4);
                addPart(f.w - 0.1, 0.22, 0.22, 0, 0.32, f.d / 2 - 0.02, 0x18181b, 0.5);
                addPart(f.w - 0.1, 0.22, 0.22, 0, 0.32, -f.d / 2 + 0.02, 0x18181b, 0.5);
                [-0.82, 0.82].forEach((hx) => {
                    const lamp = addPart(0.36, 0.14, 0.08, hx, 0.54, f.d / 2 + 0.03, 0xfef9c3, 0.2);
                    lamp.material.emissive.setHex(0xfef08a);
                    lamp.material.emissiveIntensity = 0.5;
                });
                [-f.w / 2 + 0.04, f.w / 2 - 0.04].forEach((wx) => {
                    [-1.38, 1.38].forEach((wz) => {
                        addPart(0.24, 0.62, 0.62, wx, 0.31, wz, 0x090d16, 0.85);
                    });
                });
                break;
            }
            case 'workbench': {
                addPart(f.w, f.h, f.d, 0, f.h / 2, 0, 0x713f12, 0.72);
                addPart(f.w * 0.38, 0.32, 0.55, -0.9, f.h + 0.16, 0, 0xdc2626, 0.35, 0.55);
                addPart(0.65, 0.18, 0.45, 0.8, f.h + 0.09, 0, 0x334155, 0.4, 0.7);
                break;
            }
            default: {
                addPart(f.w, f.h, f.d, 0, f.h / 2, 0, f.color || 0x64748b, 0.75);
                break;
            }
        }

        this.group.add(container);

        this.colliders.push({
            minX: f.x - f.w / 2,
            maxX: f.x + f.w / 2,
            minZ: f.z - f.d / 2,
            maxZ: f.z + f.d / 2,
            lowCover: f.lowCover ?? true
        });
    }

    _buildNavGrid() {
        const agentMargin = 0.42;
        this.walkableGrid = new Array(this.rows);

        for (let r = 0; r < this.rows; r++) {
            this.walkableGrid[r] = new Array(this.cols);
            const wz = this.gridMinZ + (r + 0.5) * this.cellSize;

            for (let c = 0; c < this.cols; c++) {
                const wx = this.gridMinX + (c + 0.5) * this.cellSize;
                let blocked = false;

                for (let i = 0; i < this.colliders.length; i++) {
                    const box = this.colliders[i];
                    if (
                        wx > box.minX - agentMargin &&
                        wx < box.maxX + agentMargin &&
                        wz > box.minZ - agentMargin &&
                        wz < box.maxZ + agentMargin
                    ) {
                        blocked = true;
                        break;
                    }
                }
                this.walkableGrid[r][c] = !blocked;
            }
        }
    }

    _worldToGrid(x, z) {
        const c = Math.max(0, Math.min(this.cols - 1, Math.floor((x - this.gridMinX) / this.cellSize)));
        const r = Math.max(0, Math.min(this.rows - 1, Math.floor((z - this.gridMinZ) / this.cellSize)));
        return { c, r };
    }

    _gridToWorld(c, r) {
        return {
            x: this.gridMinX + (c + 0.5) * this.cellSize,
            z: this.gridMinZ + (r + 0.5) * this.cellSize
        };
    }

    _findNearestWalkable(c, r) {
        if (this.walkableGrid[r]?.[c]) return { c, r };
        for (let radius = 1; radius <= 5; radius++) {
            for (let dr = -radius; dr <= radius; dr++) {
                for (let dc = -radius; dc <= radius; dc++) {
                    const nr = r + dr;
                    const nc = c + dc;
                    if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.walkableGrid[nr][nc]) {
                        return { c: nc, r: nr };
                    }
                }
            }
        }
        return { c, r };
    }

    hasClearLineOfSight(fromPos, toPos, clearance = 0.38) {
        const dx = toPos.x - fromPos.x;
        const dz = toPos.z - fromPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.01) return true;

        const dirX = dx / dist;
        const dirZ = dz / dist;

        for (let i = 0; i < this.colliders.length; i++) {
            const box = this.colliders[i];
            const minX = box.minX - clearance;
            const maxX = box.maxX + clearance;
            const minZ = box.minZ - clearance;
            const maxZ = box.maxZ + clearance;

            const t1 = (minX - fromPos.x) / (dirX || 1e-8);
            const t2 = (maxX - fromPos.x) / (dirX || 1e-8);
            const t3 = (minZ - fromPos.z) / (dirZ || 1e-8);
            const t4 = (maxZ - fromPos.z) / (dirZ || 1e-8);

            const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
            const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));

            if (tmax >= 0 && tmin <= tmax && tmin >= 0 && tmin < dist) {
                return false;
            }
        }
        return true;
    }

    findPath(startPos, targetPos) {
        if (this.hasClearLineOfSight(startPos, targetPos, 0.4)) {
            return [{ x: targetPos.x, z: targetPos.z }];
        }

        const rawStart = this._worldToGrid(startPos.x, startPos.z);
        const rawGoal = this._worldToGrid(targetPos.x, targetPos.z);
        const start = this._findNearestWalkable(rawStart.c, rawStart.r);
        const goal = this._findNearestWalkable(rawGoal.c, rawGoal.r);

        const totalNodes = this.cols * this.rows;
        const gScore = new Float32Array(totalNodes).fill(Infinity);
        const fScore = new Float32Array(totalNodes).fill(Infinity);
        const cameFrom = new Int32Array(totalNodes).fill(-1);
        const closed = new Uint8Array(totalNodes);

        const startIdx = start.r * this.cols + start.c;
        const goalIdx = goal.r * this.cols + goal.c;

        gScore[startIdx] = 0;
        fScore[startIdx] = Math.hypot(goal.c - start.c, goal.r - start.r);

        const open = [startIdx];

        const dirs = [
            [1, 0, 1],
            [-1, 0, 1],
            [0, 1, 1],
            [0, -1, 1],
            [1, 1, 1.414],
            [1, -1, 1.414],
            [-1, 1, 1.414],
            [-1, -1, 1.414]
        ];

        let iterations = 0;
        while (open.length > 0 && iterations < 1800) {
            iterations++;

            let bestPos = 0;
            for (let i = 1; i < open.length; i++) {
                if (fScore[open[i]] < fScore[open[bestPos]]) {
                    bestPos = i;
                }
            }

            const currentIdx = open[bestPos];
            open[bestPos] = open[open.length - 1];
            open.pop();

            if (currentIdx === goalIdx) {
                return this._reconstructSmoothedPath(cameFrom, currentIdx, startPos, targetPos);
            }

            closed[currentIdx] = 1;
            const cr = Math.floor(currentIdx / this.cols);
            const cc = currentIdx % this.cols;

            for (let d = 0; d < dirs.length; d++) {
                const [dc, dr, cost] = dirs[d];
                const nc = cc + dc;
                const nr = cr + dr;

                if (nc < 0 || nc >= this.cols || nr < 0 || nr >= this.rows) continue;
                if (!this.walkableGrid[nr][nc]) continue;

                if (dc !== 0 && dr !== 0) {
                    if (!this.walkableGrid[cr][nc] || !this.walkableGrid[nr][cc]) continue;
                }

                const nIdx = nr * this.cols + nc;
                if (closed[nIdx]) continue;

                const tentativeG = gScore[currentIdx] + cost;
                if (tentativeG < gScore[nIdx]) {
                    cameFrom[nIdx] = currentIdx;
                    gScore[nIdx] = tentativeG;
                    fScore[nIdx] = tentativeG + Math.hypot(goal.c - nc, goal.r - nr);
                    if (!open.includes(nIdx)) {
                        open.push(nIdx);
                    }
                }
            }
        }

        return [{ x: targetPos.x, z: targetPos.z }];
    }

    _reconstructSmoothedPath(cameFrom, currentIdx, startPos, targetPos) {
        const rawPoints = [];
        let curr = currentIdx;
        while (curr !== -1) {
            const r = Math.floor(curr / this.cols);
            const c = curr % this.cols;
            rawPoints.push(this._gridToWorld(c, r));
            curr = cameFrom[curr];
        }
        rawPoints.reverse();
        rawPoints.push({ x: targetPos.x, z: targetPos.z });

        const smoothed = [];
        let anchor = { x: startPos.x, z: startPos.z };
        let i = 0;

        while (i < rawPoints.length) {
            let furthest = i;
            for (let j = rawPoints.length - 1; j > i; j--) {
                if (this.hasClearLineOfSight(anchor, rawPoints[j], 0.4)) {
                    furthest = j;
                    break;
                }
            }
            smoothed.push(rawPoints[furthest]);
            anchor = rawPoints[furthest];
            i = furthest + 1;
        }

        return smoothed;
    }

    resolveCircleCollision(pos, radius) {
        for (let i = 0; i < this.colliders.length; i++) {
            const c = this.colliders[i];
            const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
            const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));

            const dx = pos.x - closestX;
            const dz = pos.z - closestZ;
            const distSq = dx * dx + dz * dz;

            if (distSq < radius * radius) {
                const dist = Math.sqrt(distSq);
                if (dist > 0.0001) {
                    const overlap = radius - dist;
                    pos.x += (dx / dist) * overlap;
                    pos.z += (dz / dist) * overlap;
                } else {
                    pos.z += radius;
                }
            }
        }
    }

    raycastWall(origin, dirX, dirZ, maxDist) {
        let closestT = maxDist;
        for (let i = 0; i < this.colliders.length; i++) {
            const c = this.colliders[i];
            if (c.lowCover) continue;

            const t1 = (c.minX - origin.x) / (dirX || 1e-8);
            const t2 = (c.maxX - origin.x) / (dirX || 1e-8);
            const t3 = (c.minZ - origin.z) / (dirZ || 1e-8);
            const t4 = (c.maxZ - origin.z) / (dirZ || 1e-8);

            const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
            const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));

            if (tmax >= 0 && tmin <= tmax && tmin >= 0 && tmin < closestT) {
                closestT = tmin;
            }
        }
        return closestT;
    }

    clear() {
        while (this.group.children.length > 0) {
            this.group.remove(this.group.children[0]);
        }
        this.colliders = [];
        this.surfaces = [];
    }
}