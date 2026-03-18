// Weapon and Bullet System
class Bullet {
    constructor(position, direction, damage, range, spread = 0) {
        this.position = position.clone();
        this.direction = direction.clone();

        // Apply spread
        if (spread > 0) {
            this.direction.x += (Math.random() - 0.5) * spread;
            this.direction.y += (Math.random() - 0.5) * spread;
            this.direction.z += (Math.random() - 0.5) * spread;
            this.direction.normalize();
        }

        this.speed = 100;
        this.damage = damage;
        this.range = range;
        this.distanceTraveled = 0;
        this.isActive = true;

        // Visual representation
        this.createVisual();
    }

    createVisual() {
        const geometry = new THREE.SphereGeometry(0.05, 4, 4);
        const material = new THREE.MeshBasicMaterial({ color: 0xFFFF00 });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(this.position);
    }

    update(deltaTime) {
        if (!this.isActive) return;

        const moveDistance = this.speed * deltaTime;
        this.position.add(this.direction.clone().multiplyScalar(moveDistance));
        this.distanceTraveled += moveDistance;

        // Update visual
        if (this.mesh) {
            this.mesh.position.copy(this.position);
        }

        // Check range
        if (this.distanceTraveled >= this.range) {
            this.destroy();
        }

        // Check collision with walls (simplified)
        const halfSize = CONFIG.MAP_SIZE / 2;
        if (Math.abs(this.position.x) > halfSize || Math.abs(this.position.z) > halfSize) {
            this.destroy();
        }
    }

    destroy() {
        this.isActive = false;
        if (this.mesh && this.mesh.parent) {
            this.mesh.parent.remove(this.mesh);
        }
    }
}

class WeaponSystem {
    constructor(scene) {
        this.scene = scene;
        this.bullets = [];
        this.hitEffects = [];

        // Listen to weapon fired events
        EventBus.on('weaponFired', this.onWeaponFired.bind(this));
    }

    onWeaponFired(data) {
        // Create bullet
        const weaponConfig = CONFIG.WEAPONS[data.weapon];
        const bullet = new Bullet(
            data.position,
            data.direction,
            data.damage,
            data.range,
            data.spread
        );

        this.scene.add(bullet.mesh);
        this.bullets.push(bullet);

        // Muzzle flash effect
        this.createMuzzleFlash(data.position, data.direction);

        // Play sound (would need Howler.js or similar)
        // this.playGunSound(data.weapon);
    }

    createMuzzleFlash(position, direction) {
        // Create a small light at muzzle position
        const light = new THREE.PointLight(0xFFAA00, 2, 5);
        light.position.copy(position);
        this.scene.add(light);

        // Remove after short time
        setTimeout(() => {
            this.scene.remove(light);
        }, 50);

        // Also create particle effect
        this.createParticles(position, direction);
    }

    createParticles(position, direction) {
        const particleCount = 10;
        const particleGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = position.x;
            positions[i * 3 + 1] = position.y;
            positions[i * 3 + 2] = position.z;
        }

        particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const particleMaterial = new THREE.PointsMaterial({
            color: 0xFFAA00,
            size: 0.1,
            transparent: true,
            opacity: 0.8
        });

        const particles = new THREE.Points(particleGeometry, particleMaterial);
        this.scene.add(particles);

        // Animate particles
        const velocities = [];
        for (let i = 0; i < particleCount; i++) {
            velocities.push({
                x: (Math.random() - 0.5) * 10 + direction.x * 5,
                y: (Math.random() - 0.5) * 10 + direction.y * 5,
                z: (Math.random() - 0.5) * 10 + direction.z * 5,
                life: 1.0
            });
        }

        const animate = () => {
            let allDead = true;
            const positions = particles.geometry.attributes.position.array;

            for (let i = 0; i < particleCount; i++) {
                if (velocities[i].life > 0) {
                    allDead = false;
                    velocities[i].life -= 0.05;

                    positions[i * 3] += velocities[i].x * 0.05;
                    positions[i * 3 + 1] += velocities[i].y * 0.05;
                    positions[i * 3 + 2] += velocities[i].z * 0.05;
                }
            }

            particles.geometry.attributes.position.needsUpdate = true;

            if (!allDead) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(particles);
            }
        };

        animate();
    }

    createHitEffect(position, normal) {
        // Create hit decal or particle
        const geometry = new THREE.CircleGeometry(0.1, 8);
        const material = new THREE.MeshBasicMaterial({
            color: 0xFF0000,
            side: THREE.DoubleSide
        });

        const decal = new THREE.Mesh(geometry, material);
        decal.position.copy(position);
        decal.lookAt(position.clone().add(normal));
        decal.position.add(normal.clone().multiplyScalar(0.01));

        this.scene.add(decal);
        this.hitEffects.push(decal);

        // Remove after 5 seconds
        setTimeout(() => {
            this.scene.remove(decal);
            const index = this.hitEffects.indexOf(decal);
            if (index !== -1) this.hitEffects.splice(index, 1);
        }, 5000);
    }

    update(deltaTime) {
        // Update bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.update(deltaTime);

            if (!bullet.isActive) {
                this.bullets.splice(i, 1);
            }
        }
    }

    checkBulletCollisions(enemies) {
        for (const bullet of this.bullets) {
            if (!bullet.isActive) continue;

            // Check collision with enemies
            for (const enemy of enemies) {
                if (!enemy.isAlive) continue;

                const distance = Utils.distance(
                    bullet.position.x, bullet.position.y, bullet.position.z,
                    enemy.position.x, enemy.position.y, enemy.position.z
                );

                if (distance < 1.0) { // Enemy hit radius
                    enemy.takeDamage(bullet.damage);
                    bullet.destroy();

                    // Hit effect
                    const normal = new THREE.Vector3()
                        .subVectors(bullet.position, enemy.position)
                        .normalize();
                    this.createHitEffect(bullet.position, normal);

                    break;
                }
            }
        }
    }

    clear() {
        // Remove all bullets
        for (const bullet of this.bullets) {
            bullet.destroy();
        }
        this.bullets = [];

        // Remove all hit effects
        for (const effect of this.hitEffects) {
            this.scene.remove(effect);
        }
        this.hitEffects = [];
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Bullet, WeaponSystem };
}