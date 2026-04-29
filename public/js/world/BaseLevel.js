/**
 * SuperEco - Level Manager
 */



class BaseLevel {
    constructor(game) {
        this.game = game;
        this.tiles = [];
        this.enemies = [];
        this.items = [];
        this.projectiles = [];
        
        this.width = 5000;
        this.height = 720;
        this.bins = [];
    }

    init() {
        // To be overridden by subclasses
    }

    addItem(item) {
        this.items.push(item);
    }

    addBin(bin) {
        this.bins.push(bin);
    }

    getColliders() {
        return this.tiles;
    }

    addProjectile(p) {
        this.projectiles.push(p);
    }

    update(dt) {
        // Update items
        this.items.forEach(item => {
            if (item.active) item.update(dt);
        });

        // Update bins
        this.bins.forEach(bin => bin.update(dt, this.game));

        // Update projectiles
        this.projectiles = this.projectiles.filter(p => p.active);
        this.projectiles.forEach(p => p.update(dt, this.game));

        // Update enemies
        this.enemies.forEach(enemy => {
            if (enemy.active) enemy.update(dt, this.game);
        });

        // Check item collection (Requires F key)
        const isInteracting = this.game.input.interact;
        if (this.game.player) {
            this.items.forEach(item => {
                if (item.active && this.game.player.checkCollision(item)) {
                    // Item shows 'F' indicator in its draw method
                    if (isInteracting) {
                        this.game.player.collectTrash(item);
                    }
                }
            });
        }
    }

    draw(ctx, assets, camera) {
        // Draw tiles
        this.tiles.forEach(tile => {
            const img = assets.get(tile.sprite);
            if (img) {
                ctx.drawImage(img, tile.x, tile.y, tile.w, tile.h);
            } else {
                ctx.fillStyle = '#555';
                ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
            }
        });

        // Draw bins
        this.bins.forEach(bin => bin.draw(ctx, assets));

        // Draw items
        this.items.forEach(item => item.draw(ctx, assets, this.game.player));

        // Draw enemies
        this.enemies.forEach(enemy => enemy.draw(ctx, assets));

        // Draw projectiles
        this.projectiles.forEach(p => p.draw(ctx, assets));
    }
}
