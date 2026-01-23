import * as THREE from 'three';

export class World {
    constructor(scene) {
        this.scene = scene;
        this.colliders = []; // Array of { box: Box3, y: number }
        this.portals = []; // Array of { x, z, radius, targetMap, targetPos }
        this.meshes = []; // Keep track of meshes to clear them
        this.generate('default');
    }

    clear() {
        this.meshes.forEach(mesh => {
            if (mesh.geometry) mesh.geometry.dispose();
            if (mesh.material) {
                if (Array.isArray(mesh.material)) {
                    mesh.material.forEach(m => m.dispose());
                } else {
                    mesh.material.dispose();
                }
            }
            this.scene.remove(mesh);
        });
        this.meshes = [];
        this.colliders = [];
        this.portals = [];
    }

    generate(mapType = 'default') {
        this.clear();

        if (mapType === 'default') {
            this.generateDefaultMap();
        } else if (mapType === 'green') {
            this.generateGreenMap();
        }
    }

    generateDefaultMap() {
        // Floor
        const floorGeo = new THREE.PlaneGeometry(150, 150);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 }); // SaddleBrown
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);
        this.meshes.push(floor);

        // Floor Collider (Ground level 0)
        this.colliders.push({
            minX: -75, maxX: 75,
            minZ: -75, maxZ: 75,
            height: 0
        });

        // Grid Helper
        const grid = new THREE.GridHelper(150, 150);
        this.scene.add(grid);
        this.meshes.push(grid);

        // --- Protrusion (Portal to Green) ---
        // Right edge is X=75. Let's add a 10x30 platform at X=80, Z=0.
        const protGeo = new THREE.BoxGeometry(10, 1, 30);
        const protMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
        const prot = new THREE.Mesh(protGeo, protMat);
        prot.position.set(80, -0.5, 0); // Flush with val 0
        prot.receiveShadow = true;
        this.scene.add(prot);
        this.meshes.push(prot);

        this.colliders.push({
            minX: 75, maxX: 85,
            minZ: -15, maxZ: 15,
            height: 0
        });

        // Portal trigger
        this.portals.push({
            x: 80,
            z: 0,
            radius: 15.0, // Widen trigger
            targetMap: 'green',
            targetPos: new THREE.Vector3(-40, 0, 0)
        });

        // --- Mountain Generation ---
        const mountainZ = -30;
        const xOffset = -45;

        // 1. Steep Stairs
        for (let i = 1; i <= 4; i++) {
            const h = i * 3.0;
            const stepGeo = new THREE.BoxGeometry(6, h, 12);
            const stepMat = new THREE.MeshStandardMaterial({ color: 0xA0522D });
            const step = new THREE.Mesh(stepGeo, stepMat);

            const xPos = (-6 - ((4 - i) * 6)) + xOffset;

            step.position.set(xPos, h / 2, mountainZ);
            step.castShadow = true;
            step.receiveShadow = true;
            this.scene.add(step);
            this.meshes.push(step);

            this.colliders.push({
                minX: xPos - 3, maxX: xPos + 3,
                minZ: mountainZ - 6, maxZ: mountainZ + 6,
                height: h
            });
        }

        // 2. Shallow Stairs
        for (let i = 1; i <= 20; i++) {
            const h = i * 0.75;
            const stepGeo = new THREE.BoxGeometry(6, h, 12);
            const stepMat = new THREE.MeshStandardMaterial({ color: 0xCD853F });
            const step = new THREE.Mesh(stepGeo, stepMat);

            const xPos = (0 + ((20 - i) * 6)) + xOffset;

            step.position.set(xPos, h / 2, mountainZ);
            step.castShadow = true;
            step.receiveShadow = true;
            this.scene.add(step);
            this.meshes.push(step);

            this.colliders.push({
                minX: xPos - 3, maxX: xPos + 3,
                minZ: mountainZ - 6, maxZ: mountainZ + 6,
                height: h
            });
        }
    }

    generateGreenMap() {
        // Green Floor
        const floorGeo = new THREE.PlaneGeometry(100, 100);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x228B22 }); // ForestGreen
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);
        this.meshes.push(floor);

        this.colliders.push({
            minX: -50, maxX: 50,
            minZ: -50, maxZ: 50,
            height: 0
        });

        // Portal back to default (Left edge)
        // Protrusion at Left edge X=-50
        const protGeo = new THREE.BoxGeometry(10, 1, 10);
        const protMat = new THREE.MeshStandardMaterial({ color: 0x228B22 });
        const prot = new THREE.Mesh(protGeo, protMat);
        prot.position.set(-55, -0.5, 0);
        prot.receiveShadow = true;
        this.scene.add(prot);
        this.meshes.push(prot);

        this.colliders.push({
            minX: -60, maxX: -50,
            minZ: -5, maxZ: 5,
            height: 0
        });

        this.portals.push({
            x: -55,
            z: 0,
            radius: 2.0,
            targetMap: 'default',
            targetPos: new THREE.Vector3(60, 0, 0)
        });

        // Some decor for Green Map
        const cubeGeo = new THREE.BoxGeometry(5, 5, 5);
        const cubeMat = new THREE.MeshStandardMaterial({ color: 0x006400 });
        const cube = new THREE.Mesh(cubeGeo, cubeMat);
        cube.position.set(0, 2.5, -20);
        cube.castShadow = true;
        this.scene.add(cube);
        this.meshes.push(cube);

        this.colliders.push({
            minX: -2.5, maxX: 2.5,
            minZ: -22.5, maxZ: -17.5,
            height: 5.0
        });
    }

    getGroundHeight(x, z) {
        // Find highest ground below (or at) this position
        let highestY = -Infinity;

        for (const c of this.colliders) {
            if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) {
                if (c.height > highestY) {
                    highestY = c.height;
                }
            }
        }

        return highestY === -Infinity ? -100 : highestY; // Return low value if void
    }

    /**
     * 動的に障害物を追加する
     * @param {number} x 中心X座標
     * @param {number} z 中心Z座標
     * @param {number} width 幅 (X軸)
     * @param {number} depth 奥行き (Z軸)
     * @param {number} height 高さ (Y軸)
     */
    getGroundInfo(x, z) {
        // Find highest ground and its properties
        let highestY = -Infinity;
        let isWall = false;

        for (const c of this.colliders) {
            if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) {
                if (c.height > highestY) {
                    highestY = c.height;
                    isWall = c.isWall || false;
                }
            }
        }

        return { height: highestY === -Infinity ? -100 : highestY, isWall };
    }

    /**
     * 動的に障害物を追加する
     * @param {number} x 中心X座標
     * @param {number} z 中心Z座標
     * @param {number} width 幅 (X軸)
     * @param {number} depth 奥行き (Z軸)
     * @param {number} height 高さ (Y軸)
     * @param {boolean} isWall 登り判定を無効にする「壁」かどうか
     */
    addObstacle(x, z, width, depth, height, isWall = false) {
        const collider = {
            minX: x - width / 2,
            maxX: x + width / 2,
            minZ: z - depth / 2,
            maxZ: z + depth / 2,
            height: height,
            isWall: isWall
        };
        this.colliders.push(collider);
        return collider;
    }
}
