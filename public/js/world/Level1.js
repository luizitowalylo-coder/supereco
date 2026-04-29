/**
 * SuperEco - Level 1 (O Parque)
 */
class Level1 extends BaseLevel {
    constructor(game) {
        super(game);
        this.width = 4000;
        this.init();
    }

    init() {
        // Ground
        for (let i = 0; i < 84; i++) {
            this.tiles.push({ x: i * 48, y: 624, w: 48, h: 96, sprite: 'tile_ground_1' });
        }
        
        this.width = 84 * 48; // 4032px
        
        // Platforms
        this.tiles.push({ x: 400, y: 450, w: 144, h: 32, sprite: 'tile_platform_1' });
        this.tiles.push({ x: 700, y: 350, w: 144, h: 32, sprite: 'tile_platform_1' });
        this.tiles.push({ x: 1200, y: 450, w: 144, h: 32, sprite: 'tile_platform_1' });

        // Items
        this.items.push(new TrashItem(450, 430, 'glass'));
        this.items.push(new TrashItem(750, 330, 'paper'));
        this.items.push(new TrashItem(1050, 430, 'plastic'));
        this.items.push(new TrashItem(1500, 580, 'metal'));

        // Enemies
        for (let i = 0; i < 8; i++) {
            this.enemies.push(new Crawler(800 + (i * 300), 576));
        }

        // More items
        for (let i = 0; i < 15; i++) {
            const types = ['glass', 'paper', 'plastic', 'metal'];
            this.items.push(new TrashItem(600 + (i * 200), 570, types[i % 4]));
        }

        // Recycling Bins at the end
        const binX = 3500;
        this.addBin(new RecyclingBin(binX, 528, 'glass'));
        this.addBin(new RecyclingBin(binX + 80, 528, 'paper'));
        this.addBin(new RecyclingBin(binX + 160, 528, 'plastic'));
        this.addBin(new RecyclingBin(binX + 240, 528, 'metal'));
    }
}
