import * as THREE from 'three';

export class ItemEntity {
    constructor(scene, position, assetManager, texturePath, name = 'Item') {
        this.scene = scene;
        this.name = name;
        this.isCollected = false;

        // Initial Position
        this.position = position.clone();

        // Create Mesh
        const geometry = new THREE.PlaneGeometry(1.5, 1.5);
        const texture = assetManager.loadTexture(texturePath);
        const material = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            side: THREE.DoubleSide,
            alphaTest: 0.5
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(this.position);
        this.mesh.position.y = 1.0; // Floating slightly above ground

        // Shadow (Paper style: simple dark circle)
        const shadowGeo = new THREE.PlaneGeometry(1.2, 1.2);
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.3
        });
        this.shadow = new THREE.Mesh(shadowGeo, shadowMat);
        this.shadow.rotation.x = -Math.PI / 2;
        this.shadow.position.y = 0.05; // Just above ground
        this.mesh.add(this.shadow);

        this.scene.add(this.mesh);

        // Animation vars
        this.floatTime = 0;
    }

    update(deltaTime, camera) {
        if (this.isCollected) return;

        // Floating animation
        this.floatTime += deltaTime * 2;
        this.mesh.position.y = 1.0 + Math.sin(this.floatTime) * 0.2;

        // Billboard effect (Face camera, but only Y-axis rotation usually for paper Mario style? 
        // Or full billboard? Let's do Y-axis billboard to keep it upright)
        if (camera) {
            this.mesh.rotation.y = Math.atan2(
                camera.position.x - this.mesh.position.x,
                camera.position.z - this.mesh.position.z
            );
        }
    }

    checkInteraction(player, inputManager, messageSystem, soundManager, inventory) {
        if (this.isCollected) return;

        const dist = this.mesh.position.distanceTo(player.position);

        // Interaction Range
        // Interaction Range (Auto-pickup on touch)
        // Expanded to 2.5 to cover full character body collisions
        if (dist < 2.5) {
            this.collect(inventory, messageSystem, soundManager);
        }
    }

    collect(inventory, messageSystem, soundManager) {
        this.isCollected = true;
        this.scene.remove(this.mesh);

        // Add to inventory
        // Check if item exists
        const existing = inventory.find(i => i.name === this.name);
        if (existing) {
            existing.count++;
        } else {
            inventory.push({ name: this.name, count: 1 });
        }

        // Feedback
        messageSystem.show(`${this.name}を手に入れた！`);
        if (soundManager) soundManager.playSE('select'); // Or a 'get item' sound if we had one

        console.log(`[Item] Collected ${this.name}`);
    }
}
