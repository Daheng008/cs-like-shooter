// Game Configuration
const CONFIG = {
    // Graphics
    FOV: 75,
    NEAR_PLANE: 0.1,
    FAR_PLANE: 1000,
    SHADOWS: true,

    // Player
    PLAYER_HEIGHT: 1.7,
    PLAYER_SPEED: 5.0,
    PLAYER_JUMP_FORCE: 8.0,
    PLAYER_GRAVITY: 20.0,
    MOUSE_SENSITIVITY: 0.002,

    // Weapons
    WEAPONS: {
        pistol: {
            name: "Pistol",
            damage: 25,
            fireRate: 300, // ms between shots
            maxAmmo: 60,
            clipSize: 12,
            reloadTime: 1500, // ms
            spread: 0.02,
            range: 100,
            color: 0xAAAAAA
        },
        rifle: {
            name: "Assault Rifle",
            damage: 15,
            fireRate: 100,
            maxAmmo: 180,
            clipSize: 30,
            reloadTime: 2000,
            spread: 0.05,
            range: 200,
            color: 0x2ECC71
        },
        shotgun: {
            name: "Shotgun",
            damage: 40,
            fireRate: 800,
            maxAmmo: 48,
            clipSize: 8,
            reloadTime: 3000,
            spread: 0.15,
            range: 50,
            color: 0xE74C3C
        }
    },

    // Enemies
    ENEMY_SPEED: 3.0,
    ENEMY_DAMAGE: 10,
    ENEMY_ATTACK_RANGE: 5.0,
    ENEMY_ATTACK_COOLDOWN: 1000, // ms
    ENEMY_HEALTH: 100,

    // Game Modes
    ROUND_TIME: 150, // seconds
    BOMB_PLANT_TIME: 5000, // ms
    BOMB_DEFUSE_TIME: 8000, // ms
    BOMB_EXPLODE_TIME: 45000, // ms

    // Map
    MAP_SIZE: 50,
    WALL_HEIGHT: 4,
    WALL_COLOR: 0x34495E,
    FLOOR_COLOR: 0x2C3E50,

    // Colors
    COLORS: {
        ct: 0x3498DB, // Counter-Terrorist Blue
        t: 0xE74C3C,  // Terrorist Red
        neutral: 0x95A5A6,
        bomb: 0xF1C40F,
        health: 0x2ECC71,
        ammo: 0x9B59B6
    }
};

// Game State
let GAME_STATE = {
    currentMode: null, // 'campaign', 'bomb', 'team'
    isPaused: false,
    isGameOver: false,
    roundTime: CONFIG.ROUND_TIME,
    scoreCT: 0,
    scoreT: 0,
    playerKills: 0,
    playerDeaths: 0,
    bombsPlanted: 0,
    bombPlanted: false,
    bombDefused: false,
    bombExploded: false
};

// Input State
const INPUT = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
    shoot: false,
    reload: false,
    interact: false
};

// Export for Node.js (if used)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CONFIG, GAME_STATE, INPUT };
}