/**
 * SuperEco - Level 4 (A Fábrica)
 */
class Level4 extends BaseLevel {
    constructor(game) {
        super(game);
        this.width = 6700;
        this.init();
    }

    init() {
        // Continuous floor
        for (let i = 0; i < 140; i++) {
            this.tiles.push({ x: i * 48, y: 624, w: 48, h: 96, sprite: 'tile_ground_4' });
        }

        // Complex platforming
        for (let i = 0; i < 10; i++) {
            this.tiles.push({ 
                x: 800 + (i * 400), 
                y: 500 - (i % 3 * 50), 
                w: 144, h: 32, 
                sprite: 'tile_platform_4' 
            });
            
            this.enemies.push(new Crawler(1000 + (i * 400), 576));
        }

        // Many items
        for (let i = 0; i < 30; i++) {
            const itemX = 500 + (i * 180);
            if (itemX < 5700) { // Keep them before the bins
                const types = ['glass', 'paper', 'plastic', 'metal'];
                this.items.push(new TrashItem(itemX, 570, types[i % 4]));
            }
        }

        // Even more enemies for the final level
        for (let i = 0; i < 10; i++) {
            this.enemies.push(new Crawler(1000 + (i * 400), 576));
        }

        // THE BOSS
        this.enemies.push(new Boss(4800, 500));

        // Recycling Bins at the end (moved slightly further)
        const binX = 5800;
        this.addBin(new RecyclingBin(binX, 528, 'glass'));
        this.addBin(new RecyclingBin(binX + 80, 528, 'paper'));
        this.addBin(new RecyclingBin(binX + 160, 528, 'plastic'));
        this.addBin(new RecyclingBin(binX + 240, 528, 'metal'));
    }
}
