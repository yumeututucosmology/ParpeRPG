import * as THREE from 'three';

export class GemBlock {
    constructor(scene, world, position, soundManager) {
        this.scene = scene;
        this.world = world;
        this.position = position.clone();
        this.soundManager = soundManager;
        this.isOpened = false;

        // Initial Box (Yellow)
        const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
        this.material = new THREE.MeshStandardMaterial({ color: 0xFFD700 }); // Gold
        this.mesh = new THREE.Mesh(geometry, this.material);

        // Add Collision
        if (this.world) {
            // x, z, width, depth, height, isWall
            this.world.addObstacle(this.position.x, this.position.z, 1.5, 1.5, 1.5, true);
        }

        // Slightly floating or on ground?
        // User said "Box". Mario blocks allow hitting from below, but this is top-down.
        // So hitting "side" or "front" with sword.
        // Position X:-10, Z:15. Y needs to be grounded or slightly floating.
        // Let's put it on ground (Y=0.75 for center) or floating (Y=3.0)?
        // Paper Mario usually has them floating. Let's start floating at height 2.5 (player can hit it?)
        // Or simply on ground like a chest? User said "Box" (Hako). Ground chest is common in RPGs.
        // But "Hit with B" (Attack) implies breaking or interacting. 
        // Let's place it on ground first. Height = 0.75 (Center) -> Y=0 (Base)
        this.mesh.position.copy(this.position);
        this.mesh.position.y += 0.75; // Center
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;

        this.scene.add(this.mesh);

        // Animation
        this.baseY = this.mesh.position.y;
        this.bounceTimer = 0;
        this.isBouncing = false;
    }

    checkProjectileCollision(projectiles) {
        if (!projectiles) return;
        projectiles.forEach(p => {
            if (p.isActive) {
                // Determine collision radius (Block 1.5/2 = 0.75 + Projectile ~0.4 = ~1.15)
                const dist = p.mesh.position.distanceTo(this.mesh.position);
                if (dist < 1.25) {
                    this.hit(null);
                    p.isActive = false;
                    p.mesh.visible = false;
                    // Dispose immediately or let update loop handle it? 
                    // Arrow.js handles disposal if set to inactive? No, Arrow.js disposes on timeout or ground hit.
                    // We should dispose it here manually to be safe or rely on Arrow logic modification.
                    // Arrow.js update loop: if (!this.isActive) return;
                    // So it won't run update logic.
                    // Let's call dispose if available.
                    if (p.dispose) p.dispose();
                }
            }
        });
    }

    update(deltaTime, player) {
        // Bounce Animation
        if (this.isBouncing) {
            this.bounceTimer += deltaTime * 10; // Speed
            const offset = Math.sin(this.bounceTimer) * 0.5;
            this.mesh.position.y = this.baseY + Math.max(0, offset);

            if (this.bounceTimer > Math.PI) {
                this.isBouncing = false;
                this.mesh.position.y = this.baseY;
            }
        }

        // Hit Detection (Sword)
        if (!this.isOpened && player.isAttacking && player.swordMesh) {
            // Check distance to sword tip/center
            // Sword is roughly 1-2 units in front of player
            // Ideally check OBB or simple distance to block center
            const dist = player.position.distanceTo(this.mesh.position);

            // If close enough and attacking
            if (dist < 2.5) {
                // Check if sword actually intersects? 
                // Simple distance check + Angle check is usually enough
                const toBlock = this.mesh.position.clone().sub(player.position).normalize();
                const facing = Math.sign(player.mesh.scale.x) || 1;
                const playerDir = new THREE.Vector3(facing, 0, 0); // Player faces X axis mostly?
                // Wait, Player faces X? 
                // In Player.js: if (moveDir.x < 0) this.mesh.scale.x = -Math.abs(...);

                // Let's just use distance for now for better feel
                this.hit(player);
            }
        }
    }

    hit(player) {
        // アニメーション中は連打不可
        if (this.isBouncing) return;

        this.isBouncing = true;
        this.bounceTimer = 0;
        // Reset reward check for this bounce
        this.rewardGiven = false;

        // Spawn Gem Effect
        this.spawnGem();

        // Sound
        if (this.soundManager) this.soundManager.playSE('gem');

        // Add Gem to Player Game State (Need access to Game or pass callback)
        // For now, let's assume we pass a callback or access global (ugly)
        // Ideally `hit` should return true or callback.
    }

    spawnGem() {
        // Simple visual gem popping up and fading
        const gemGeo = new THREE.OctahedronGeometry(0.5);
        const gemMat = new THREE.MeshStandardMaterial({ color: 0x00FFFF, transparent: true });
        const gem = new THREE.Mesh(gemGeo, gemMat);
        gem.position.copy(this.mesh.position);
        gem.position.y += 1.0;
        this.scene.add(gem);

        // Animate up and fade
        let timer = 0;
        const animateGem = () => {
            timer += 0.05;
            gem.position.y += 0.05;
            gem.rotation.y += 0.1;

            if (timer > 1.0) {
                gem.material.opacity -= 0.05;
            }

            if (gem.material.opacity <= 0) {
                this.scene.remove(gem);
                gem.geometry.dispose();
                gem.material.dispose();
            } else {
                requestAnimationFrame(animateGem);
            }
        };
        animateGem();
    }
}
