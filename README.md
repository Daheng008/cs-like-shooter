# CS-Like Shooter - HTML5/JavaScript Edition

A 3D first-person shooter game inspired by Counter-Strike, built with Three.js and pure JavaScript. Playable directly in your web browser.

![Game Screenshot](https://via.placeholder.com/800x450/2C3E50/FFFFFF?text=CS-Like+Shooter+Game)

## Features

- **Three Game Modes**:
  - Single Player Campaign: Eliminate all enemy terrorists
  - Bomb Mode: Classic CS bomb defusal (plant/defuse)
  - Team Deathmatch: Counter-Terrorists vs Terrorists

- **Core Gameplay**:
  - First-person 3D movement and shooting
  - Multiple weapons (Pistol, Assault Rifle, Shotgun)
  - Enemy AI with patrol, chase, attack, and flee behaviors
  - Health, ammo, and reloading systems
  - Interactive bomb mechanics (planting/defusing)

- **Technical Features**:
  - Pure HTML5/JavaScript with Three.js for 3D rendering
  - No game engine required - runs directly in browser
  - Responsive design with crosshair and HUD
  - Particle effects for shooting and explosions
  - Dynamic lighting and shadows

## How to Play

1. **Controls**:
   - `WASD` - Move forward/backward/left/right
   - `Mouse` - Look around
   - `Left Click` - Shoot
   - `R` - Reload
   - `E` - Interact (plant/defuse bomb)
   - `1, 2, 3` - Switch weapons
   - `ESC` - Pause game

2. **Objectives**:
   - **Campaign**: Eliminate all terrorist enemies
   - **Bomb Mode**: As Terrorist: plant bomb at site; As CT: defuse planted bomb
   - **Team Deathmatch**: Eliminate all enemies from opposing team

## Quick Start

1. **Open the game**:
   ```bash
   # Simply open index.html in a modern web browser
   # Or use a local server:
   python -m http.server 8000
   # Then visit http://localhost:8000
   ```

2. **No installation required** - all dependencies are loaded from CDN

3. **Click the canvas** to lock mouse pointer and start playing

## Project Structure

```
cs-like-shooter/
├── index.html          # Main HTML file
├── css/
│   └── style.css      # Game styles and UI
├── js/
│   ├── config.js      # Game configuration and constants
│   ├── utils.js       # Utility functions and event system
│   ├── player.js      # Player movement and controls
│   ├── weapon.js      # Weapon and bullet system
│   ├── enemy.js       # Enemy AI and behavior
│   ├── gamemode.js    # Game mode logic (campaign, bomb, team)
│   └── main.js        # Game initialization and main loop
├── assets/            # (Optional) Textures, models, sounds
├── models/            # (Optional) 3D models
├── sounds/            # (Optional) Audio files
└── README.md          # This file
```

## Development

### Prerequisites
- Modern web browser with WebGL support (Chrome, Firefox, Edge)
- Basic understanding of JavaScript and Three.js

### Adding New Features

1. **New Weapons**:
   Edit `CONFIG.WEAPONS` in `js/config.js` to add new weapons

2. **New Maps**:
   Modify `createMap()` function in `js/gamemode.js`

3. **New Game Modes**:
   Extend the `GameMode` class in `js/gamemode.js`

4. **New Enemy Types**:
   Extend the `Enemy` class in `js/enemy.js`

### Building/Customizing
This game uses only vanilla JavaScript and Three.js from CDN. To customize:

1. Download Three.js locally for offline use
2. Add your own 3D models to the `models/` folder
3. Add sound effects using Howler.js or similar library
4. Add textures for more realistic visuals

## Browser Compatibility

- Chrome 60+ (recommended)
- Firefox 55+
- Edge 79+
- Safari 11+

**Note**: Requires WebGL 2.0 support for best performance.

## Performance Tips

1. Reduce `CONFIG.MAP_SIZE` in `config.js` for better performance on low-end devices
2. Disable shadows by setting `CONFIG.SHADOWS = false`
3. Reduce enemy count in `EnemyManager.spawnEnemies()`
4. Use simpler geometries for enemies and bullets

## Known Issues

- Collision detection is basic (sphere-based)
- Enemy line-of-sight doesn't consider walls
- No multiplayer support (single-player only)
- Limited sound effects (visual only)
- Mobile touch controls not implemented

## Future Enhancements

- [ ] Multiplayer support with WebSockets
- [ ] More detailed 3D models and textures
- [ ] Sound effects and background music
- [ ] Weapon customization and attachments
- [ ] More maps and game modes
- [ ] Player progression and unlockables
- [ ] Mobile touch controls
- [ ] VR support

## Credits

- **Three.js** - 3D JavaScript library
- **Font Awesome** - Icons
- **Counter-Strike** - Inspiration for gameplay mechanics

## License

This project is provided for educational purposes. Feel free to modify and distribute.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support

For issues and questions:
1. Check the browser console for errors
2. Ensure WebGL is enabled in your browser
3. Try disabling browser extensions

---

**Enjoy the game!** If you like this project, consider giving it a star on GitHub!