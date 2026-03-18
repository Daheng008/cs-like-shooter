// Enemy AI System
class Enemy {
    constructor(scene, x, z, isTerrorist = true) {
        this.scene = scene;
        this.position = new THREE.Vector3(x, 0, z);
        this.velocity = new THREE.Vector3();
        this.target = null;
        this.isTerrorist = isTerrorist; // true = terrorist, false = counter-terrorist
        this.teamColor = isTerrorist ? CONFIG.COLORS.t : CONFIG.COLORS.ct;

        // Stats
        this.health = CONFIG.ENEMY_HEALTH;
        this.maxHealth = CONFIG.ENEMY_HEALTH;
        this.speed = CONFIG.ENEMY_SPEED;
        this.damage = CONFIG.ENEMY_DAMAGE;
        this.attackRange = CONFIG.ENEMY_ATTACK_RANGE;
        this.attackCooldown = 0;
        this.isAlive = true;

        // AI State
        this.state = 'patrol'; // 'patrol', 'chase', 'attack', 'flee'
        this.patrolTarget = this.getRandomPatrolPoint();
        this.lastPlayerPosition = null;

        // Visual
        this.createVisual();

        // Add to scene
        this.scene.add(this.mesh);
        if (this.healthBar) this.scene.add(this.healthBar);
    }

    createVisual() {
        // Create enemy group
        this.mesh = new THREE.Group();

        // Body (cylinder)
        const bodyGeometry = new THREE.CylinderGeometry(0.4, 0.4, 1.8, 8);
        const bodyMaterial = new THREE.MeshPhongMaterial({ color: this.teamColor });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 0.9;
        this.mesh.add(body);

        // Head (sphere)
        const headGeometry = new THREE.SphereGeometry(0.3, 8, 8);
        const headMaterial = new THREE.MeshPhongMaterial({
            color: this.isTerrorist ? 0x222222 : 0x444444
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 1.9;
        this.mesh.add(head);

        // Weapon (box)
        const weaponGeometry = new THREE.BoxGeometry(0.6, 0.1, 0.1);
        const weaponMaterial = new THREE.MeshPhongMaterial({ color: 0x666666 });
        const weapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
        weapon.position.set(0.4, 1.2, 0);
        this.mesh.add(weapon);

        // Health bar
        const healthBarGeometry = new THREE.PlaneGeometry(1, 0.1);
        const healthBarMaterial = new THREE.MeshBasicMaterial({
            color: 0x00FF00,
            side: THREE.DoubleSide
        });
        this.healthBar = new THREE.Mesh(healthBarGeometry, healthBarMaterial);
        this.healthBar.position.y = 2.5;

        // Set position
        this.mesh.position.copy(this.position);
        this.healthBar.position.copy(this.position);
        this.healthBar.position.y = 2.5;
    }

    getRandomPatrolPoint() {
        const halfSize = CONFIG.MAP_SIZE / 2 - 5;
        return new THREE.Vector3(
            Utils.random(-halfSize, halfSize),
            0,
            Utils.random(-halfSize, halfSize)
        );
    }

    update(deltaTime, playerPosition) {
        if (!this.isAlive) return;

        // Update attack cooldown
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime * 1000;
        }

        // Update AI state
        this.updateAI(playerPosition);

        // Move based on state
        switch (this.state) {
            case 'patrol':
                this.patrol(deltaTime);
                break;
            case 'chase':
                this.chase(playerPosition, deltaTime);
                break;
            case 'attack':
                this.attack(playerPosition, deltaTime);
                break;
            case 'flee':
                this.flee(playerPosition, deltaTime);
                break;
        }

        // Apply gravity and ground collision
        this.velocity.y -= CONFIG.PLAYER_GRAVITY * deltaTime;
        this.position.y += this.velocity.y * deltaTime;

        if (this.position.y <= 0) {
            this.position.y = 0;
            this.velocity.y = 0;
        }

        // Update visuals
        this.mesh.position.copy(this.position);
        if (this.healthBar) {
            this.healthBar.position.copy(this.position);
            this.healthBar.position.y = 2.5;
            this.healthBar.lookAt(this.mesh.position.clone().add(new THREE.Vector3(0, 10, 0)));
        }
    }

    updateAI(playerPosition) {
        const distanceToPlayer = Utils.distance2D(
            this.position.x, this.position.z,
            playerPosition.x, playerPosition.z
        );

        // State transitions
        if (distanceToPlayer < 15 && this.canSeePlayer(playerPosition)) {
            this.lastPlayerPosition = playerPosition.clone();
            if (distanceToPlayer <= this.attackRange) {
                this.state = 'attack';
            } else {
                this.state = 'chase';
            }
        } else if (this.state === 'chase' || this.state === 'attack') {
            // Lost sight of player
            if (this.lastPlayerPosition) {
                // Go to last known position
                if (Utils.distance2D(
                    this.position.x, this.position.z,
                    this.lastPlayerPosition.x, this.lastPlayerPosition.z
                ) < 1) {
                    this.state = 'patrol';
                    this.patrolTarget = this.getRandomPatrolPoint();
                    this.lastPlayerPosition = null;
                }
            } else {
                this.state = 'patrol';
                this.patrolTarget = this.getRandomPatrolPoint();
            }
        }

        // Flee if health low
        if (this.health < this.maxHealth * 0.3 && this.state !== 'flee') {
            this.state = 'flee';
        }
    }

    canSeePlayer(playerPosition) {
        // Simple line-of-sight check (ignoring walls for now)
        const dx = playerPosition.x - this.position.x;
        const dz = playerPosition.z - this.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        // Check if player is within view cone
        const direction = new THREE.Vector2(dx, dz).normalize();
        const enemyForward = new THREE.Vector2(1, 0); // Simplified forward

        const dot = direction.dot(enemyForward);
        const angle = Math.acos(dot);

        return distance < 20 && angle < Math.PI / 3; // 60 degree field of view
    }

    patrol(deltaTime) {
        const direction = new THREE.Vector3()
            .subVectors(this.patrolTarget, this.position)
            .normalize();

        this.position.x += direction.x * this.speed * deltaTime;
        this.position.z += direction.z * this.speed * deltaTime;

        // Rotate towards patrol target
        this.mesh.lookAt(new THREE.Vector3(
            this.patrolTarget.x,
            this.position.y,
            this.patrolTarget.z
        ));

        // Check if reached patrol target
        if (Utils.distance2D(
            this.position.x, this.position.z,
            this.patrolTarget.x, this.patrolTarget.z
        ) < 1) {
            this.patrolTarget = this.getRandomPatrolPoint();
        }
    }

    chase(playerPosition, deltaTime) {
        const direction = new THREE.Vector3()
            .subVectors(playerPosition, this.position)
            .normalize();

        this.position.x += direction.x * this.speed * deltaTime;
        this.position.z += direction.z * this.speed * deltaTime;

        // Rotate towards player
        this.mesh.lookAt(new THREE.Vector3(
            playerPosition.x,
            this.position.y,
            playerPosition.z
        ));
    }

    attack(playerPosition, deltaTime) {
        // Stop moving when attacking
        const direction = new THREE.Vector3()
            .subVectors(playerPosition, this.position)
            .normalize();

        // Rotate towards player
        this.mesh.lookAt(new THREE.Vector3(
            playerPosition.x,
            this.position.y,
            playerPosition.z
        ));

        // Attack if cooldown ready
        if (this.attackCooldown <= 0) {
            this.performAttack(playerPosition);
            this.attackCooldown = CONFIG.ENEMY_ATTACK_COOLDOWN;
        }
    }

    flee(playerPosition, deltaTime) {
        const direction = new THREE.Vector3()
            .subVectors(this.position, playerPosition)
            .normalize();

        this.position.x += direction.x * this.speed * 1.5 * deltaTime;
        this.position.z += direction.z * this.speed * 1.5 * deltaTime;

        // Rotate away from player
        this.mesh.lookAt(new THREE.Vector3(
            this.position.x + direction.x,
            this.position.y,
            this.position.z + direction.z
        ));

        // Stop fleeing if far enough
        if (Utils.distance2D(
            this.position.x, this.position.z,
            playerPosition.x, playerPosition.z
        ) > 30) {
            this.state = 'patrol';
            this.patrolTarget = this.getRandomPatrolPoint();
        }
    }

    performAttack(playerPosition) {
        // Emit attack event
        EventBus.emit('enemyAttacked', {
            enemy: this,
            position: this.position.clone(),
            target: playerPosition,
            damage: this.damage
        });

        // Create muzzle flash
        const weaponPos = this.position.clone();
        weaponPos.y += 1.2;
        weaponPos.x += 0.4;

        const direction = new THREE.Vector3()
            .subVectors(playerPosition, weaponPos)
            .normalize();

        EventBus.emit('weaponFired', {
            weapon: 'rifle',
            position: weaponPos,
            direction: direction,
            damage: this.damage,
            spread: 0.1,
            range: 50
        });

        // Check if hit player (simplified)
        const distance = Utils.distance(
            weaponPos.x, weaponPos.y, weaponPos.z,
            playerPosition.x, playerPosition.y, playerPosition.z
        );

        if (distance < 20) {
            EventBus.emit('playerDamaged', this.damage);
        }
    }

    takeDamage(amount) {
        this.health -= amount;
        this.health = Utils.clamp(this.health, 0, this.maxHealth);

        // Update health bar
        if (this.healthBar) {
            const scale = this.health / this.maxHealth;
            this.healthBar.scale.x = scale;

            // Change color based on health
            if (scale > 0.5) {
                this.healthBar.material.color.setHex(0x00FF00);
            } else if (scale > 0.2) {
                this.healthBar.material.color.setHex(0xFFFF00);
            } else {
                this.healthBar.material.color.setHex(0xFF0000);
            }
        }

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.isAlive = false;
        this.mesh.visible = false;
        if (this.healthBar) this.healthBar.visible = false;

        EventBus.emit('enemyDied', this);

        // Remove from scene after delay
        setTimeout(() => {
            if (this.mesh.parent) this.scene.remove(this.mesh);
            if (this.healthBar && this.healthBar.parent) this.scene.remove(this.healthBar);
        }, 5000);
    }

    revive() {
        this.isAlive = true;
        this.health = this.maxHealth;
        this.mesh.visible = true;
        if (this.healthBar) {
            this.healthBar.visible = true;
            this.healthBar.scale.x = 1;
            this.healthBar.material.color.setHex(0x00FF00);
        }
        this.state = 'patrol';
        this.patrolTarget = this.getRandomPatrolPoint();
    }
}

class EnemyManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = [];
        this.maxEnemies = 10;

        // Listen to events
        EventBus.on('enemyDied', this.onEnemyDied.bind(this));
        EventBus.on('roundStart', this.spawnEnemies.bind(this));
    }

    spawnEnemies() {
        // Clear existing enemies
        this.clear();

        // Spawn new enemies based on game mode
        let terroristCount = 5;
        let ctCount = 0;

        if (GAME_STATE.currentMode === 'team') {
            terroristCount = 5;
            ctCount = 5;
        } else if (GAME_STATE.currentMode === 'bomb') {
            terroristCount = 8;
            ctCount = 8;
        } else if (GAME_STATE.currentMode === 'campaign') {
            terroristCount = 10;
        }

        // Spawn terrorists
        for (let i = 0; i < terroristCount; i++) {
            const pos = Utils.randomMapPosition(CONFIG.MAP_SIZE);
            const enemy = new Enemy(this.scene, pos.x, pos.z, true);
            this.enemies.push(enemy);
        }

        // Spawn counter-tererrorists
        for (let i = 0; i < ctCount; i++) {
            const pos = Utils.randomMapPosition(CONFIG.MAP_SIZE);
            const enemy = new Enemy(this.scene, pos.x, pos.z, false);
            this.enemies.push(enemy);
        }
    }

    update(deltaTime, playerPosition) {
        for (const enemy of this.enemies) {
            if (enemy.isAlive) {
                enemy.update(deltaTime, playerPosition);
            }
        }
    }

    onEnemyDied(enemy) {
        // Increase player kills if enemy was killed by player
        // (this would need tracking of damage source)
        GAME_STATE.playerKills++;
        Utils.updateUI('statKills', GAME_STATE.playerKills);

        // Update team scores
        if (enemy.isTerrorist) {
            GAME_STATE.scoreCT++;
        } else {
            GAME_STATE.scoreT++;
        }

        Utils.updateScoreboard();
    }

    getAliveEnemies() {
        return this.enemies.filter(enemy => enemy.isAlive);
    }

    clear() {
        for (const enemy of this.enemies) {
            if (enemy.mesh.parent) this.scene.remove(enemy.mesh);
            if (enemy.healthBar && enemy.healthBar.parent) this.scene.remove(enemy.healthBar);
        }
        this.enemies = [];
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Enemy, EnemyManager };
}