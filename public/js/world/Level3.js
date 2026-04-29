/**
 * SuperEco - Level 3 (A Praia)
 */
class Level3 extends BaseLevel {
    constructor(game) {
        super(game);
        this.width = 5000;
        this.init();
    }

    init() {
        // Islands (Smaller and more frequent gaps)
        for (let j = 0; j < 8; j++) {
            const startX = j * 800;
            const islandWidth = j === 0 ? 15 : 6; // First island is larger
            for (let i = 0; i < islandWidth; i++) {
                this.tiles.push({ x: startX + (i * 48), y: 624, w: 48, h: 96, sprite: 'tile_ground_3' });
            }
            
            // Add enemies on islands
            if (j > 0) {
                this.enemies.push(new Crawler(startX + 100, 576));
                if (j % 2 === 0) this.enemies.push(new Crawler(startX + 200, 576));
            }

            // More items on islands
            const types = ['glass', 'paper', 'plastic', 'metal'];
            this.items.push(new TrashItem(startX + 150, 570, types[j % 4]));
            this.items.push(new TrashItem(startX + 50, 570, types[(j+1) % 4]));
        }

        // Complex Floating platforms
        for (let j = 0; j < 7; j++) {
            const midX = (j * 800) + 400;
            // Double platforms (one high, one low)
            this.tiles.push({ x: midX, y: 450, w: 144, h: 32, sprite: 'tile_platform_3' });
            this.tiles.push({ x: midX + 150, y: 300, w: 144, h: 32, sprite: 'tile_platform_3' });
            
            // Items on platforms
            this.items.push(new TrashItem(midX + 40, 400, 'plastic'));
            this.items.push(new TrashItem(midX + 190, 250, 'metal'));

            // Enemies on platforms
            if (j % 2 === 0) {
                this.enemies.push(new Crawler(midX + 20, 402));
            }
        }

        // Mini-Boss Arena (Large final island)
        const arenaX = 5500;
        for (let i = 0; i < 50; i++) { // More ground!
            this.tiles.push({ x: arenaX + (i * 48), y: 624, w: 48, h: 96, sprite: 'tile_ground_3' });
        }

        // Mini-Boss in the Arena
        this.boss = new Boss(arenaX + 400, 496);
        this.enemies.push(this.boss);

        // Recycling Bins at the end of the Arena
        const binX = arenaX + 800;
        this.addBin(new RecyclingBin(binX, 528, 'glass'));
        this.addBin(new RecyclingBin(binX + 80, 528, 'paper'));
        this.addBin(new RecyclingBin(binX + 160, 528, 'plastic'));
        this.addBin(new RecyclingBin(binX + 240, 528, 'metal'));
        
        this.width = arenaX + 1500; 
        this.cameraLockX = arenaX + 400; 
    }

    update(dt) {
        super.update(dt);
        
        // Boss Warning Logic
        if (this.boss && this.boss.active && this.game.player) {
            const dist = Math.abs(this.boss.x - this.game.player.x);
            const warningEl = document.getElementById('boss-warning');
            
            if (dist < 1500 && !this.warningShown) {
                warningEl.classList.remove('hidden');
                this.warningShown = true;
                // Auto hide after 3 seconds
                setTimeout(() => {
                    warningEl.classList.add('hidden');
                }, 3500);
            }
        }

        // Camera locking logic (Smooth approach)
        if (this.game.camera.x > this.cameraLockX) {
            // Permanently restrict camera width to the lock point + screen width
            this.game.camera.bounds.w = this.cameraLockX + this.game.camera.vw;
        }
    }
}
