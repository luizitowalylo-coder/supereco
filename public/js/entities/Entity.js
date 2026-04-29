/**
 * SuperEco - Base Entity
 */

class Entity {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.vx = 0;
        this.vy = 0;
        this.sprite = null;
        this.flipX = false;
        this.active = true;
    }

    update(dt, world) {
        // To be overridden
    }

    clampPosition(world) {
        if (this.x < 0) this.x = 0;
        if (this.x > world.width - this.w) this.x = world.width - this.w;
    }

    drawShadow(ctx) {
        if (!this.active) return;
        
        ctx.save();
        // Shadow stays at the bottom center of the entity's footprint
        ctx.translate(this.x + this.w / 2, this.y + this.h);
        
        // Simple heuristic for height: if we have a yOffset (like TrashItem) or if we are a Player jumping
        let heightOffset = 0;
        if (this.yOffset) heightOffset = Math.abs(this.yOffset);
        // For physics entities, we can't easily tell the ground distance here without more info,
        // but we can scale based on vy if we want, or just keep it simple.
        
        const scale = Math.max(0.2, 1.0 - (heightOffset / 50));
        const shadowW = this.w * 0.8 * scale;
        const shadowH = 10 * scale;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 0, shadowW / 2, shadowH / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    draw(ctx, assets) {
        if (!this.active) return;
        
        // Draw shadow first
        this.drawShadow(ctx);

        ctx.save();
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        if (this.flipX) ctx.scale(-1, 1);
        
        if (this.sprite && assets.get(this.sprite)) {
            const img = assets.get(this.sprite);
            ctx.drawImage(img, -this.w / 2, -this.h / 2, this.w, this.h);
        } else {
            // Fallback visualization if sprite is missing
            ctx.fillStyle = 'magenta';
            ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 1;
            ctx.strokeRect(-this.w / 2, -this.h / 2, this.w, this.h);
        }
        
        ctx.restore();
    }

    checkCollision(other) {
        return this.x < other.x + other.w &&
               this.x + this.w > other.x &&
               this.y < other.y + other.h &&
               this.y + this.h > other.y;
    }

    get midX() { return this.x + this.w / 2; }
    get midY() { return this.y + this.h / 2; }
}
