// Player Class
class Player {
    constructor(camera, scene) {
        this.camera = camera;
        this.scene = scene;

        // Position and movement
        this.position = new THREE.Vector3(0, CONFIG.PLAYER_HEIGHT, 10);
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.isOnGround = false;

        // Stats
        this.health = 100;
        this.maxHealth = 100;
        this.currentWeapon = 'rifle';
        this.weapons = {
            pistol: { ammo: CONFIG.WEAPONS.pistol.maxAmmo, clip: CONFIG.WEAPONS.pistol.clipSize },
            rifle: { ammo: CONFIG.WEAPONS.rifle.maxAmmo, clip: CONFIG.WEAPONS.rifle.clipSize },
            shotgun: { ammo: CONFIG.WEAPONS.shotgun.maxAmmo, clip: CONFIG.WEAPONS.shotgun.clipSize }
        };

        // State
        this.isReloading = false;
        this.isShooting = false;
        this.shootCooldown = 0;
        this.reloadTimer = 0;

        // Visual representation (capsule)
        this.createVisual();

        // Set camera position
        this.camera.position.copy(this.position);

        // Initialize controls
        this.initControls();

        // Event listeners
        EventBus.on('weaponFired', this.onWeaponFired.bind(this));
        EventBus.on('reloadComplete', this.onReloadComplete.bind(this));
    }

    createVisual() {
        // Create a simple capsule for player visualization (optional)
        const group = new THREE.Group();

        // Body (cylinder)
        const bodyGeometry = new THREE.CylinderGeometry(0.3, 0.3, 1.5, 8);
        const bodyMaterial = new THREE.MeshPhongMaterial({
            color: CONFIG.COLORS.ct,
            transparent: true,
            opacity: 0.3
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 0.75;
        group.add(body);

        // Head (sphere)
        const headGeometry = new THREE.SphereGeometry(0.25, 8, 8);
        const headMaterial = new THREE.MeshPhongMaterial({
            color: CONFIG.COLORS.ct,
            transparent: true,
            opacity: 0.3
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 1.8;
        group.add(head);

        group.position.copy(this.position);
        this.visual = group;
        this.scene.add(this.visual);
    }

    initControls() {
        // Mouse look is handled by PointerLockControls
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            switch (e.code) {
                case 'KeyW': INPUT.forward = true; break;
                case 'KeyS': INPUT.backward = true; break;
                case 'KeyA': INPUT.left = true; break;
                case 'KeyD': INPUT.right = true; break;
                case 'Space': INPUT.jump = true; break;
                case 'KeyR': INPUT.reload = true; break;
                case 'KeyE': INPUT.interact = true; break;
                case 'Digit1': this.switchWeapon('pistol'); break;
                case 'Digit2': this.switchWeapon('rifle'); break;
                case 'Digit3': this.switchWeapon('shotgun'); break;
            }
        });

        document.addEventListener('keyup', (e) => {
            switch (e.code) {
                case 'KeyW': INPUT.forward = false; break;
                case 'KeyS': INPUT.backward = false; break;
                case 'KeyA': INPUT.left = false; break;
                case 'KeyD': INPUT.right = false; break;
                case 'Space': INPUT.jump = false; break;
                case 'KeyR': INPUT.reload = false; break;
                case 'KeyE': INPUT.interact = false; break;
            }
        });

        // Mouse input
        document.addEventListener('mousedown', (e) => {
            if (e.button === 0) { // Left click
                INPUT.shoot = true;
            }
        });

        document.addEventListener('mouseup', (e) => {
            if (e.button === 0) {
                INPUT.shoot = false;
            }
        });
    }

    switchWeapon(weaponName) {
        if (this.weapons[weaponName] && this.currentWeapon !== weaponName) {
            this.currentWeapon = weaponName;
            Utils.showMessage(`Switched to ${CONFIG.WEAPONS[weaponName].name}`);

            // Update UI
            document.getElementById('weaponName').textContent = CONFIG.WEAPONS[weaponName].name;
            document.getElementById('weaponIcon').className = weaponName === 'shotgun' ? 'fas fa-gun' :
                                                              weaponName === 'pistol' ? 'fas fa-gun' : 'fas fa-gun';

            this.updateAmmoUI();
        }
    }

    update(deltaTime) {
        if (GAME_STATE.isPaused || GAME_STATE.isGameOver) return;

        // Handle shooting
        if (INPUT.shoot && !this.isReloading && this.shootCooldown <= 0) {
            this.shoot();
        }

        // Handle reloading
        if (INPUT.reload && !this.isReloading) {
            this.startReload();
        }

        // Update cooldowns
        if (this.shootCooldown > 0) {
            this.shootCooldown -= deltaTime * 1000; // Convert to ms
        }

        if (this.isReloading) {
            this.reloadTimer -= deltaTime * 1000;
            if (this.reloadTimer <= 0) {
                this.completeReload();
            }
        }

        // Movement
        this.handleMovement(deltaTime);

        // Update camera position
        this.camera.position.copy(this.position);

        // Update visual position (for debugging)
        if (this.visual) {
            this.visual.position.copy(this.position);
        }
    }

    handleMovement(deltaTime) {
        // Get camera direction
        this.camera.getWorldDirection(this.direction);
        this.direction.y = 0;
        this.direction.normalize();

        // Calculate movement vector
        const moveVector = new THREE.Vector3();
        const rightVector = new THREE.Vector3();

        if (INPUT.forward) moveVector.add(this.direction);
        if (INPUT.backward) moveVector.sub(this.direction);

        // Right vector is perpendicular to direction
        rightVector.crossVectors(this.direction, new THREE.Vector3(0, 1, 0));

        if (INPUT.left) moveVector.sub(rightVector);
        if (INPUT.right) moveVector.add(rightVector);

        // Normalize if moving diagonally
        if (moveVector.lengthSq() > 0) {
            moveVector.normalize();

            // Apply speed
            moveVector.multiplyScalar(CONFIG.PLAYER_SPEED * deltaTime);

            // Simple collision check with map bounds
            const newX = this.position.x + moveVector.x;
            const newZ = this.position.z + moveVector.z;
            const halfSize = CONFIG.MAP_SIZE / 2;

            if (Math.abs(newX) < halfSize - 1) this.position.x = newX;
            if (Math.abs(newZ) < halfSize - 1) this.position.z = newZ;
        }

        // Jumping (simplified)
        if (INPUT.jump && this.isOnGround) {
            this.velocity.y = CONFIG.PLAYER_JUMP_FORCE;
            this.isOnGround = false;
        }

        // Gravity
        this.velocity.y -= CONFIG.PLAYER_GRAVITY * deltaTime;
        this.position.y += this.velocity.y * deltaTime;

        // Ground collision
        if (this.position.y <= CONFIG.PLAYER_HEIGHT) {
            this.position.y = CONFIG.PLAYER_HEIGHT;
            this.velocity.y = 0;
            this.isOnGround = true;
        }
    }

    shoot() {
        const weapon = CONFIG.WEAPONS[this.currentWeapon];
        const weaponState = this.weapons[this.currentWeapon];

        if (weaponState.clip <= 0) {
            this.startReload();
            return;
        }

        // Consume ammo
        weaponState.clip--;
        this.shootCooldown = weapon.fireRate;

        // Emit event
        EventBus.emit('weaponFired', {
            weapon: this.currentWeapon,
            position: this.camera.position.clone(),
            direction: this.direction.clone(),
            damage: weapon.damage,
            spread: weapon.spread,
            range: weapon.range
        });

        // Update UI
        this.updateAmmoUI();

        // Visual feedback (camera recoil)
        this.camera.rotation.x -= 0.01;
    }

    startReload() {
        const weaponState = this.weapons[this.currentWeapon];
        const weapon = CONFIG.WEAPONS[this.currentWeapon];

        if (weaponState.clip >= weapon.clipSize || weaponState.ammo <= 0) {
            return; // Already full clip or no ammo
        }

        this.isReloading = true;
        this.reloadTimer = weapon.reloadTime;
        Utils.showMessage('Reloading...');
    }

    completeReload() {
        const weaponState = this.weapons[this.currentWeapon];
        const weapon = CONFIG.WEAPONS[this.currentWeapon];

        const ammoNeeded = weapon.clipSize - weaponState.clip;
        const ammoAvailable = Math.min(ammoNeeded, weaponState.ammo);

        weaponState.clip += ammoAvailable;
        weaponState.ammo -= ammoAvailable;

        this.isReloading = false;
        this.reloadTimer = 0;

        EventBus.emit('reloadComplete');
        this.updateAmmoUI();
    }

    onWeaponFired(data) {
        // Could add muzzle flash, sound, etc.
    }

    onReloadComplete() {
        // Could play reload sound
    }

    updateAmmoUI() {
        const weaponState = this.weapons[this.currentWeapon];
        Utils.updateAmmo(weaponState.clip, weaponState.ammo);
    }

    takeDamage(amount) {
        this.health -= amount;
        this.health = Utils.clamp(this.health, 0, this.maxHealth);

        // Update UI
        Utils.updateHealthBar(this.health);

        // Check death
        if (this.health <= 0) {
            this.die();
        } else {
            // Visual feedback (screen red flash)
            EventBus.emit('playerDamaged', amount);
        }
    }

    die() {
        GAME_STATE.playerDeaths++;
        EventBus.emit('playerDied');
        Utils.showMessage('You died!', 5000);
    }

    heal(amount) {
        this.health += amount;
        this.health = Utils.clamp(this.health, 0, this.maxHealth);
        Utils.updateHealthBar(this.health);
    }

    giveAmmo(weaponType, amount) {
        if (this.weapons[weaponType]) {
            this.weapons[weaponType].ammo += amount;
            this.weapons[weaponType].ammo = Math.min(
                this.weapons[weaponType].ammo,
                CONFIG.WEAPONS[weaponType].maxAmmo
            );
            this.updateAmmoUI();
        }
    }

    reset() {
        this.health = this.maxHealth;
        this.position.set(0, CONFIG.PLAYER_HEIGHT, 10);
        this.velocity.set(0, 0, 0);

        // Reset weapons
        for (const weapon in this.weapons) {
            this.weapons[weapon] = {
                ammo: CONFIG.WEAPONS[weapon].maxAmmo,
                clip: CONFIG.WEAPONS[weapon].clipSize
            };
        }

        this.currentWeapon = 'rifle';
        this.isReloading = false;
        this.shootCooldown = 0;

        Utils.updateHealthBar(this.health);
        this.updateAmmoUI();
    }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Player;
}