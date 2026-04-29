/**
 * SuperEco - Trash Item (Collectible)
 */


class TrashItem extends Entity {
    constructor(x, y, type) {
        super(x, y, 32, 32);
        this.type = type; // glass, paper, plastic, metal
        this.sprite = type === 'shield' ? 'escudo_adm' : `trash_${type}`;
        this.oscillation = 0;
        this.yOffset = 0;
    }

    update(dt) {
        // Subtle floating animation
        this.oscillation += dt * 5;
        this.yOffset = Math.sin(this.oscillation) * 5;
    }

    draw(ctx, assets, player) {
        if (!this.active) return;
        
        // Draw shadow on ground
        this.drawShadow(ctx);
        
        ctx.save();
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2 + this.yOffset);
        
        // Draw sprite or fallback
        if (this.sprite && assets.get(this.sprite)) {
            const img = assets.get(this.sprite);
            ctx.drawImage(img, -this.w / 2, -this.h / 2, this.w, this.h);
        } else {
            const colors = { glass: 'green', paper: 'blue', plastic: 'red', metal: 'yellow' };
            ctx.fillStyle = colors[this.type] || 'white';
            ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        }

        // Draw 'F' indicator if player is near
        if (player && player.checkCollision(this)) {
            ctx.fillStyle = 'white';
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            const floatY = -30 + Math.sin(this.oscillation * 2) * 5;
            ctx.strokeText('[X]', 0, floatY);
            ctx.fillText('[X]', 0, floatY);
        }
        
        ctx.restore();
    }
}
