// Utility Functions
class Utils {
    // Random number between min and max
    static random(min, max) {
        return Math.random() * (max - min) + min;
    }

    // Random integer between min and max (inclusive)
    static randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // Clamp value between min and max
    static clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    // Linear interpolation
    static lerp(a, b, t) {
        return a + (b - a) * t;
    }

    // Distance between two 3D points
    static distance(x1, y1, z1, x2, y2, z2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dz = z2 - z1;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    // 2D distance (ignores y)
    static distance2D(x1, z1, x2, z2) {
        const dx = x2 - x1;
        const dz = z2 - z1;
        return Math.sqrt(dx * dx + dz * dz);
    }

    // Check if point is inside rectangle
    static pointInRect(px, pz, rx, rz, rw, rh) {
        return px >= rx && px <= rx + rw && pz >= rz && pz <= rz + rh;
    }

    // Format time in MM:SS
    static formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    // Show message on screen
    static showMessage(text, duration = 3000) {
        const messageEl = document.getElementById('messageText');
        if (!messageEl) return;

        messageEl.textContent = text;
        messageEl.style.opacity = '1';

        setTimeout(() => {
            messageEl.style.opacity = '0';
        }, duration);
    }

    // Update UI element
    static updateUI(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }

    // Update health bar
    static updateHealthBar(health) {
        const fill = document.getElementById('healthFill');
        const value = document.getElementById('healthValue');
        if (fill) fill.style.width = `${health}%`;
        if (value) value.textContent = Math.round(health);
    }

    // Update ammo counter
    static updateAmmo(current, total) {
        Utils.updateUI('currentAmmo', current);
        Utils.updateUI('totalAmmo', total);
    }

    // Update scoreboard
    static updateScoreboard() {
        Utils.updateUI('scoreCT', GAME_STATE.scoreCT);
        Utils.updateUI('scoreT', GAME_STATE.scoreT);
        Utils.updateUI('roundTimer', Utils.formatTime(GAME_STATE.roundTime));
    }

    // Create a simple box geometry with color
    static createBox(width, height, depth, color) {
        const geometry = new THREE.BoxGeometry(width, height, depth);
        const material = new THREE.MeshPhongMaterial({ color });
        return new THREE.Mesh(geometry, material);
    }

    // Create a cylinder
    static createCylinder(radius, height, color) {
        const geometry = new THREE.CylinderGeometry(radius, radius, height, 16);
        const material = new THREE.MeshPhongMaterial({ color });
        return new THREE.Mesh(geometry, material);
    }

    // Create a sphere
    static createSphere(radius, color) {
        const geometry = new THREE.SphereGeometry(radius, 16, 16);
        const material = new THREE.MeshPhongMaterial({ color });
        return new THREE.Mesh(geometry, material);
    }

    // Raycast from camera to find target
    static raycastFromCamera(camera, scene, distance = 100) {
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const intersects = raycaster.intersectObjects(scene.children, true);

        if (intersects.length > 0 && intersects[0].distance < distance) {
            return intersects[0];
        }
        return null;
    }

    // Generate random map position
    static randomMapPosition(size) {
        const halfSize = size / 2;
        return {
            x: Utils.random(-halfSize + 5, halfSize - 5),
            y: 0,
            z: Utils.random(-halfSize + 5, halfSize - 5)
        };
    }

    // Check collision between two objects
    static checkCollision(obj1, obj2, radius = 1.0) {
        const dx = obj2.position.x - obj1.position.x;
        const dz = obj2.position.z - obj1.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        return distance < radius;
    }
}

// Event emitter for game events
class EventEmitter {
    constructor() {
        this.events = {};
    }

    on(event, listener) {
        if (!this.events[event]) {
            this.events[event] = [];
        }
        this.events[event].push(listener);
    }

    off(event, listener) {
        if (!this.events[event]) return;
        const index = this.events[event].indexOf(listener);
        if (index !== -1) {
            this.events[event].splice(index, 1);
        }
    }

    emit(event, ...args) {
        if (!this.events[event]) return;
        this.events[event].forEach(listener => {
            listener(...args);
        });
    }
}

// Global event bus
const EventBus = new EventEmitter();

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Utils, EventEmitter, EventBus };
}