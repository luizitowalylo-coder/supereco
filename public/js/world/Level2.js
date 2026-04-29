/**
 * SuperEco - Level 2 (A Cidade)
 */
class Level2 extends BaseLevel {
    constructor(game) {
        super(game);
        this.width = 4500;
        this.init();
    }

    init() {
        // Ground Section 1 (Starting area)
        for (let i = 0; i < 25; i++) {
            this.tiles.push({ x: i * 48, y: 624, w: 48, h: 96, sprite: 'tile_ground_2' });
        }
        
        // Gap with platforms (The Skyline Bridge)
        for (let i = 0; i < 8; i++) {
            const px = 1200 + (i * 250);
            this.tiles.push({ x: px, y: 450, w: 144, h: 32, sprite: 'tile_platform_2' });
            this.tiles.push({ x: px + 100, y: 250, w: 96, h: 32, sprite: 'tile_platform_2' });
            
            // Add items on these platforms
            const types = ['plastic', 'metal', 'paper', 'glass'];
            this.items.push(new TrashItem(px + 10, 400, types[i % 4]));
            this.items.push(new TrashItem(px + 60, 400, types[(i+1) % 4]));
            this.items.push(new TrashItem(px + 110, 200, types[(i+2) % 4]));
            
            // Add enemies to some platforms (patrolling)
            if (i % 3 === 0) {
                this.enemies.push(new Crawler(px + 20, 402)); // Inverted y for ground check
            }
        }

        // Ground Section 2 (The Plaza)
        for (let i = 65; i < 110; i++) {
            this.tiles.push({ x: i * 48, y: 624, w: 48, h: 96, sprite: 'tile_ground_2' });
        }

        // More ground enemies in both sections
        for (let i = 0; i < 22; i++) {
            const ex = 400 + (i * 220);
            if (ex < 1100 || (ex > 3100 && ex < 5200)) {
                this.enemies.push(new Crawler(ex, 576));
            }
        }

        // High platforms in the Plaza section
        for (let i = 0; i < 6; i++) {
            const platformX = 3500 + (i * 350);
            this.tiles.push({ x: platformX, y: 400, w: 144, h: 32, sprite: 'tile_platform_2' });
            this.tiles.push({ x: platformX + 100, y: 200, w: 144, h: 32, sprite: 'tile_platform_2' });
            
            // More trash and enemies here
            this.items.push(new TrashItem(platformX + 40, 350, 'glass'));
            this.items.push(new TrashItem(platformX + 140, 150, 'plastic'));
            
            if (i % 2 === 0) {
                this.enemies.push(new Crawler(platformX + 10, 352));
            }
        }

        // Recycling Bins at the end of the Plaza
        const binX = 5000;
        this.addBin(new RecyclingBin(binX, 528, 'glass'));
        this.addBin(new RecyclingBin(binX + 80, 528, 'paper'));
        this.addBin(new RecyclingBin(binX + 160, 528, 'plastic'));
        this.addBin(new RecyclingBin(binX + 240, 528, 'metal'));

        // Final Ground extension
        for (let i = 110; i < 115; i++) {
            this.tiles.push({ x: i * 48, y: 624, w: 48, h: 96, sprite: 'tile_ground_2' });
        }

        this.width = 115 * 48; // 5520 (Ending shortly after bins)
    }
}
