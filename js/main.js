// Main Game Entry Point
document.addEventListener('DOMContentLoaded', () => {
    // Initialize game
    initGame();
});

let scene, camera, renderer, controls;
let player, weaponSystem, enemyManager, gameMode;
let clock, stats;
let isGameRunning = false;

function initGame() {
    // Simulate loading progress
    simulateLoading();

    // Setup event listeners for menu buttons
    setupMenuListeners();

    // Initialize game when a mode is selected
    EventBus.on('startGame', (mode) => {
        startGame(mode);
    });
}

function simulateLoading() {
    let progress = 0;
    const progressFill = document.querySelector('.progress-fill');
    const loadingText = document.querySelector('.loading-text');

    const interval = setInterval(() => {
        progress += 10;
        progressFill.style.width = `${progress}%`;

        if (progress <= 30) {
            loadingText.textContent = 'Loading 3D engine...';
        } else if (progress <= 60) {
            loadingText.textContent = 'Loading game assets...';
        } else if (progress <= 90) {
            loadingText.textContent = 'Initializing game systems...';
        } else {
            loadingText.textContent = 'Ready!';
            clearInterval(interval);

            // Show start menu after delay
            setTimeout(() => {
                document.getElementById('loadingScreen').style.display = 'none';
                document.getElementById('startMenu').classList.remove('hidden');
            }, 500);
        }
    }, 200);
}

function setupMenuListeners() {
    // Start buttons
    document.getElementById('btnCampaign').addEventListener('click', () => {
        document.getElementById('startMenu').classList.add('hidden');
        EventBus.emit('startGame', 'campaign');
    });

    document.getElementById('btnBomb').addEventListener('click', () => {
        document.getElementById('startMenu').classList.add('hidden');
        EventBus.emit('startGame', 'bomb');
    });

    document.getElementById('btnTeamDeathmatch').addEventListener('click', () => {
        document.getElementById('startMenu').classList.add('hidden');
        EventBus.emit('startGame', 'team');
    });

    // Settings button
    document.getElementById('btnSettings').addEventListener('click', () => {
        alert('Settings would go here!\n\nMouse Sensitivity: Adjust in config.js\nGraphics: Three.js WebGL\nControls: WASD + Mouse');
    });

    // Instructions button
    document.getElementById('btnInstructions').addEventListener('click', () => {
        alert('HOW TO PLAY:\n\nMOVEMENT: WASD keys\nLOOK: Mouse\nSHOOT: Left mouse button\nRELOAD: R key\nINTERACT: E key\nSWITCH WEAPONS: 1, 2, 3\nPAUSE: ESC key\n\nOBJECTIVES:\n- Campaign: Eliminate all enemies\n- Bomb Mode: Plant/defuse bomb\n- Team Deathmatch: Eliminate enemy team');
    });

    // Pause menu buttons
    document.getElementById('btnResume').addEventListener('click', () => {
        if (gameMode) gameMode.resumeGame();
    });

    document.getElementById('btnRestart').addEventListener('click', () => {
        if (gameMode) {
            gameMode.restartRound();
            document.getElementById('pauseMenu').classList.add('hidden');
        }
    });

    document.getElementById('btnMainMenu').addEventListener('click', () => {
        stopGame();
        document.getElementById('pauseMenu').classList.add('hidden');
        document.getElementById('startMenu').classList.remove('hidden');
    });

    // Game over buttons
    document.getElementById('btnPlayAgain').addEventListener('click', () => {
        if (gameMode) {
            gameMode.restartRound();
        }
    });

    document.getElementById('btnGameOverMenu').addEventListener('click', () => {
        stopGame();
        document.getElementById('startMenu').classList.remove('hidden');
    });

    // ESC key for pause
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Escape' && isGameRunning) {
            if (GAME_STATE.isPaused) {
                if (gameMode) gameMode.resumeGame();
            } else {
                if (gameMode) gameMode.pauseGame();
            }
        }
    });
}

function startGame(mode) {
    // Initialize Three.js
    initThreeJS();

    // Create game systems
    player = new Player(camera, scene);
    weaponSystem = new WeaponSystem(scene);
    enemyManager = new EnemyManager(scene);
    gameMode = new GameMode(scene, player, enemyManager, weaponSystem);

    // Start the selected mode
    gameMode.startMode(mode);

    // Show game UI
    document.getElementById('gameUI').classList.remove('hidden');

    // Start game loop
    isGameRunning = true;
    clock = new THREE.Clock();
    animate();

    // Initialize stats (optional)
    initStats();
}

function initThreeJS() {
    // Create scene
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x111122, 10, 200);

    // Create camera
    const aspect = window.innerWidth / window.innerHeight;
    camera = new THREE.PerspectiveCamera(CONFIG.FOV, aspect, CONFIG.NEAR_PLANE, CONFIG.FAR_PLANE);

    // Create renderer
    const canvas = document.getElementById('gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = CONFIG.SHADOWS;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Create controls
    controls = new THREE.PointerLockControls(camera, canvas);
    scene.add(controls.getObject());

    // Request pointer lock on click
    canvas.addEventListener('click', () => {
        if (isGameRunning && !GAME_STATE.isPaused && !GAME_STATE.isGameOver) {
            canvas.requestPointerLock();
        }
    });

    // Handle pointer lock change
    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement === canvas) {
            // Pointer locked
            controls.enabled = true;
        } else {
            // Pointer unlocked
            controls.enabled = false;
        }
    });

    // Add lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    // Handle window resize
    window.addEventListener('resize', onWindowResize);
}

function initStats() {
    // Optional: Add stats.js for performance monitoring
    try {
        stats = new Stats();
        stats.showPanel(0); // 0: fps, 1: ms, 2: mb, 3+: custom
        document.body.appendChild(stats.dom);
        stats.dom.style.position = 'absolute';
        stats.dom.style.top = '10px';
        stats.dom.style.left = '10px';
        stats.dom.style.zIndex = '100';
    } catch (e) {
        // Stats.js not available
        console.log('Stats.js not available');
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    if (!isGameRunning) return;

    requestAnimationFrame(animate);

    // Update stats
    if (stats) stats.begin();

    // Calculate delta time
    const deltaTime = clock.getDelta();

    // Update game systems
    if (!GAME_STATE.isPaused) {
        player.update(deltaTime);
        weaponSystem.update(deltaTime);
        enemyManager.update(deltaTime, player.position);
        gameMode.update(deltaTime);
    }

    // Render scene
    renderer.render(scene, camera);

    // Update stats
    if (stats) stats.end();
}

function stopGame() {
    isGameRunning = false;

    // Clean up
    if (controls) {
        controls.dispose();
    }

    if (renderer) {
        renderer.dispose();
    }

    // Remove event listeners
    window.removeEventListener('resize', onWindowResize);

    // Clear scene
    if (scene) {
        while (scene.children.length > 0) {
            scene.remove(scene.children[0]);
        }
    }

    // Hide game UI
    document.getElementById('gameUI').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('pauseMenu').classList.add('hidden');

    // Exit pointer lock
    document.exitPointerLock();
}

// Handle page visibility change
document.addEventListener('visibilitychange', () => {
    if (document.hidden && isGameRunning && !GAME_STATE.isPaused) {
        // Auto-pause when tab loses focus
        if (gameMode) gameMode.pauseGame();
    }
});

// Prevent context menu on right click
document.addEventListener('contextmenu', (e) => {
    if (isGameRunning) e.preventDefault();
});

// Export for debugging
window.GAME = {
    scene, camera, player, weaponSystem, enemyManager, gameMode,
    CONFIG, GAME_STATE, INPUT, EventBus
};