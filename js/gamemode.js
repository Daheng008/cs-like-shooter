// Game Mode Logic
class GameMode {
    constructor(scene, player, enemyManager, weaponSystem) {
        this.scene = scene;
        this.player = player;
        this.enemyManager = enemyManager;
        this.weaponSystem = weaponSystem;

        // Bomb mode specific
        this.bombSite = null;
        this.bomb = null;
        this.bombPlanter = null;
        this.bombDefuser = null;
        this.bombTimer = 0;
        this.bombState = 'none'; // 'none', 'planting', 'planted', 'defusing', 'defused', 'exploded'

        // Round management
        this.roundTimer = CONFIG.ROUND_TIME;
        this.roundActive = false;

        // Event listeners
        EventBus.on('playerDied', this.onPlayerDied.bind(this));
        EventBus.on('interact', this.onInteract.bind(this));

        // Initialize map
        this.createMap();
    }

    createMap() {
        // Create ground
        const groundGeometry = new THREE.PlaneGeometry(CONFIG.MAP_SIZE, CONFIG.MAP_SIZE);
        const groundMaterial = new THREE.MeshPhongMaterial({
            color: CONFIG.FLOOR_COLOR,
            side: THREE.DoubleSide
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = Math.PI / 2;
        ground.position.y = -0.1;
        this.scene.add(ground);

        // Create walls around the map
        const wallHeight = CONFIG.WALL_HEIGHT;
        const halfSize = CONFIG.MAP_SIZE / 2;

        // North wall
        const northWall = Utils.createBox(CONFIG.MAP_SIZE, wallHeight, 1, CONFIG.WALL_COLOR);
        northWall.position.set(0, wallHeight / 2, -halfSize);
        this.scene.add(northWall);

        // South wall
        const southWall = Utils.createBox(CONFIG.MAP_SIZE, wallHeight, 1, CONFIG.WALL_COLOR);
        southWall.position.set(0, wallHeight / 2, halfSize);
        this.scene.add(southWall);

        // West wall
        const westWall = Utils.createBox(1, wallHeight, CONFIG.MAP_SIZE, CONFIG.WALL_COLOR);
        westWall.position.set(-halfSize, wallHeight / 2, 0);
        this.scene.add(westWall);

        // East wall
        const eastWall = Utils.createBox(1, wallHeight, CONFIG.MAP_SIZE, CONFIG.WALL_COLOR);
        eastWall.position.set(halfSize, wallHeight / 2, 0);
        this.scene.add(eastWall);

        // Create some interior walls for cover
        this.createInteriorWalls();

        // Create bomb site (for bomb mode)
        this.createBombSite();
    }

    createInteriorWalls() {
        const wallPositions = [
            { x: -10, z: -10, width: 3, depth: 8 },
            { x: 15, z: -5, width: 5, depth: 3 },
            { x: -5, z: 15, width: 10, depth: 3 },
            { x: 10, z: 10, width: 3, depth: 6 },
            { x: -20, z: 5, width: 8, depth: 3 }
        ];

        wallPositions.forEach(pos => {
            const wall = Utils.createBox(pos.width, CONFIG.WALL_HEIGHT, pos.depth, 0x5D6D7E);
            wall.position.set(pos.x, CONFIG.WALL_HEIGHT / 2, pos.z);
            this.scene.add(wall);
        });
    }

    createBombSite() {
        // Create bomb site visual
        const siteGeometry = new THREE.CylinderGeometry(2, 2, 0.2, 16);
        const siteMaterial = new THREE.MeshPhongMaterial({
            color: CONFIG.COLORS.bomb,
            transparent: true,
            opacity: 0.5
        });
        this.bombSite = new THREE.Mesh(siteGeometry, siteMaterial);
        this.bombSite.position.set(0, 0.1, -15);
        this.scene.add(this.bombSite);

        // Create bomb model (hidden initially)
        const bombGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.6, 8);
        const bombMaterial = new THREE.MeshPhongMaterial({ color: 0xFF0000 });
        this.bomb = new THREE.Mesh(bombGeometry, bombMaterial);
        this.bomb.visible = false;
        this.scene.add(this.bomb);
    }

    startMode(mode) {
        GAME_STATE.currentMode = mode;
        GAME_STATE.isGameOver = false;
        this.roundActive = true;
        this.roundTimer = CONFIG.ROUND_TIME;

        // Reset player
        this.player.reset();

        // Reset bomb
        if (this.bomb) {
            this.bomb.visible = false;
        }
        this.bombState = 'none';
        this.bombTimer = 0;

        // Spawn enemies
        this.enemyManager.spawnEnemies();

        // Update UI
        Utils.updateScoreboard();
        Utils.showMessage(`Starting ${this.getModeName(mode)} mode!`);

        // Emit event
        EventBus.emit('roundStart');
    }

    getModeName(mode) {
        switch (mode) {
            case 'campaign': return 'Single Player Campaign';
            case 'bomb': return 'Bomb Defusal';
            case 'team': return 'Team Deathmatch';
            default: return 'Unknown Mode';
        }
    }

    update(deltaTime) {
        if (!this.roundActive || GAME_STATE.isPaused) return;

        // Update round timer
        this.roundTimer -= deltaTime;
        GAME_STATE.roundTime = Math.max(0, this.roundTimer);
        Utils.updateUI('roundTimer', Utils.formatTime(this.roundTimer));

        // Check round end conditions
        this.checkRoundEnd();

        // Update bomb if planted
        if (this.bombState === 'planted') {
            this.updateBomb(deltaTime);
        }

        // Check bullet collisions
        this.weaponSystem.checkBulletCollisions(this.enemyManager.getAliveEnemies());
    }

    checkRoundEnd() {
        // Time runs out
        if (this.roundTimer <= 0) {
            this.endRound('time');
            return;
        }

        // Player dies
        if (this.player.health <= 0) {
            this.endRound('player_death');
            return;
        }

        // All enemies dead (for campaign and team modes)
        const aliveEnemies = this.enemyManager.getAliveEnemies();
        if (aliveEnemies.length === 0) {
            if (GAME_STATE.currentMode === 'campaign' || GAME_STATE.currentMode === 'team') {
                this.endRound('all_enemies_dead');
            }
            return;
        }

        // Bomb exploded
        if (this.bombState === 'exploded') {
            this.endRound('bomb_exploded');
            return;
        }

        // Bomb defused
        if (this.bombState === 'defused') {
            this.endRound('bomb_defused');
            return;
        }
    }

    updateBomb(deltaTime) {
        this.bombTimer -= deltaTime;

        // Update bomb visual (pulse)
        if (this.bomb) {
            const scale = 1 + 0.2 * Math.sin(Date.now() * 0.01);
            this.bomb.scale.set(scale, scale, scale);
        }

        // Check for explosion
        if (this.bombTimer <= 0) {
            this.explodeBomb();
        }
    }

    onInteract(data) {
        if (!this.roundActive || GAME_STATE.isPaused) return;

        const playerPos = this.player.position;
        const bombSitePos = this.bombSite.position;

        // Check if player is near bomb site
        const distance = Utils.distance2D(
            playerPos.x, playerPos.z,
            bombSitePos.x, bombSitePos.z
        );

        if (distance < 3) {
            // Player can plant/defuse bomb
            if (this.bombState === 'none') {
                this.startPlantingBomb();
            } else if (this.bombState === 'planted') {
                this.startDefusingBomb();
            }
        }
    }

    startPlantingBomb() {
        if (this.bombState !== 'none') return;

        this.bombState = 'planting';
        Utils.showMessage('Planting bomb...');

        // Simulate planting time
        setTimeout(() => {
            if (this.bombState === 'planting') {
                this.plantBomb();
            }
        }, CONFIG.BOMB_PLANT_TIME);
    }

    plantBomb() {
        this.bombState = 'planted';
        this.bombTimer = CONFIG.BOMB_EXPLODE_TIME / 1000; // Convert to seconds

        // Show bomb
        if (this.bomb) {
            this.bomb.position.copy(this.bombSite.position);
            this.bomb.position.y = 1;
            this.bomb.visible = true;
        }

        GAME_STATE.bombPlanted = true;
        GAME_STATE.bombsPlanted++;
        Utils.showMessage('Bomb has been planted!', 5000);
        Utils.updateUI('statBombs', GAME_STATE.bombsPlanted);

        // Update UI
        document.getElementById('roundTimer').style.color = '#e74c3c';
    }

    startDefusingBomb() {
        if (this.bombState !== 'planted') return;

        this.bombState = 'defusing';
        Utils.showMessage('Defusing bomb...');

        // Simulate defusing time
        setTimeout(() => {
            if (this.bombState === 'defusing') {
                this.defuseBomb();
            }
        }, CONFIG.BOMB_DEFUSE_TIME);
    }

    defuseBomb() {
        this.bombState = 'defused';

        // Hide bomb
        if (this.bomb) {
            this.bomb.visible = false;
        }

        GAME_STATE.bombDefused = true;
        Utils.showMessage('Bomb has been defused! Counter-Terrorists win!', 5000);

        // Update UI
        document.getElementById('roundTimer').style.color = '#2ecc71';
    }

    explodeBomb() {
        this.bombState = 'exploded';

        // Hide bomb
        if (this.bomb) {
            this.bomb.visible = false;
        }

        // Create explosion effect
        this.createExplosion();

        // Kill all nearby enemies and player
        const explosionPos = this.bombSite.position;
        const explosionRadius = 15;

        // Check player
        const playerDist = Utils.distance2D(
            this.player.position.x, this.player.position.z,
            explosionPos.x, explosionPos.z
        );
        if (playerDist < explosionRadius) {
            this.player.takeDamage(100);
        }

        // Check enemies
        const enemies = this.enemyManager.getAliveEnemies();
        for (const enemy of enemies) {
            const enemyDist = Utils.distance2D(
                enemy.position.x, enemy.position.z,
                explosionPos.x, explosionPos.z
            );
            if (enemyDist < explosionRadius) {
                enemy.takeDamage(100);
            }
        }

        GAME_STATE.bombExploded = true;
        Utils.showMessage('Bomb exploded! Terrorists win!', 5000);
    }

    createExplosion() {
        // Create explosion light
        const light = new THREE.PointLight(0xFF5500, 10, 50);
        light.position.copy(this.bombSite.position);
        light.position.y = 5;
        this.scene.add(light);

        // Create explosion particles
        const particleCount = 100;
        const particles = new THREE.Group();

        for (let i = 0; i < particleCount; i++) {
            const size = Utils.random(0.1, 0.5);
            const geometry = new THREE.SphereGeometry(size, 4, 4);
            const material = new THREE.MeshBasicMaterial({
                color: Utils.random(0xFF0000, 0xFFFF00)
            });

            const particle = new THREE.Mesh(geometry, material);
            particle.position.copy(this.bombSite.position);

            // Random direction
            const angle = Math.random() * Math.PI * 2;
            const speed = Utils.random(5, 20);
            particle.userData.velocity = new THREE.Vector3(
                Math.cos(angle) * speed,
                Math.random() * speed,
                Math.sin(angle) * speed
            );

            particle.userData.life = 1.0;
            particles.add(particle);
        }

        this.scene.add(particles);

        // Animate particles
        const animate = () => {
            let allDead = true;

            for (const particle of particles.children) {
                if (particle.userData.life > 0) {
                    allDead = false;
                    particle.userData.life -= 0.02;

                    particle.position.x += particle.userData.velocity.x * 0.05;
                    particle.position.y += particle.userData.velocity.y * 0.05;
                    particle.position.z += particle.userData.velocity.z * 0.05;

                    particle.userData.velocity.y -= 0.5; // Gravity

                    particle.scale.multiplyScalar(0.95);
                    particle.material.opacity = particle.userData.life;
                }
            }

            if (!allDead) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(particles);
                this.scene.remove(light);
            }
        };

        animate();
    }

    onPlayerDied() {
        // Round doesn't immediately end on player death in all modes
        if (GAME_STATE.currentMode === 'campaign') {
            this.endRound('player_death');
        }
    }

    endRound(reason) {
        this.roundActive = false;

        let title = '';
        let message = '';

        switch (reason) {
            case 'time':
                title = 'TIME OUT';
                message = 'Round time has expired!';
                break;
            case 'player_death':
                title = 'MISSION FAILED';
                message = 'You have been eliminated!';
                break;
            case 'all_enemies_dead':
                title = 'MISSION COMPLETE';
                message = 'All enemies eliminated!';
                break;
            case 'bomb_exploded':
                title = 'TERRORISTS WIN';
                message = 'Bomb exploded!';
                break;
            case 'bomb_defused':
                title = 'COUNTER-TERRORISTS WIN';
                message = 'Bomb defused!';
                break;
        }

        // Update game over screen
        document.getElementById('gameOverTitle').textContent = title;
        document.getElementById('statKills').textContent = GAME_STATE.playerKills;
        document.getElementById('statDeaths').textContent = GAME_STATE.playerDeaths;
        document.getElementById('statBombs').textContent = GAME_STATE.bombsPlanted;
        document.getElementById('statTime').textContent = Utils.formatTime(CONFIG.ROUND_TIME - this.roundTimer);

        // Show game over screen after delay
        setTimeout(() => {
            this.showGameOverScreen();
        }, 2000);

        EventBus.emit('roundEnd', { reason, title, message });
    }

    showGameOverScreen() {
        document.getElementById('gameOverScreen').classList.remove('hidden');
        document.getElementById('gameUI').classList.add('hidden');
    }

    restartRound() {
        // Reset game state
        GAME_STATE.scoreCT = 0;
        GAME_STATE.scoreT = 0;
        GAME_STATE.playerKills = 0;
        GAME_STATE.playerDeaths = 0;
        GAME_STATE.bombsPlanted = 0;
        GAME_STATE.bombPlanted = false;
        GAME_STATE.bombDefused = false;
        GAME_STATE.bombExploded = false;
        GAME_STATE.isGameOver = false;

        // Hide game over screen
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('gameUI').classList.remove('hidden');

        // Reset timer color
        document.getElementById('roundTimer').style.color = 'white';

        // Start new round
        this.startMode(GAME_STATE.currentMode);
    }

    pauseGame() {
        GAME_STATE.isPaused = true;
        document.getElementById('pauseMenu').classList.remove('hidden');
    }

    resumeGame() {
        GAME_STATE.isPaused = false;
        document.getElementById('pauseMenu').classList.add('hidden');
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameMode;
}