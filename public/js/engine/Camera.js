/**
 * SuperEco - Camera
 * Follows target with smoothing and clamps to world bounds.
 */

class Camera {
    constructor(viewportWidth, viewportHeight) {
        this.vw = viewportWidth;
        this.vh = viewportHeight;
        this.x = 0;
        this.y = 0;
        this.target = null;
        this.lerp = 0.1;
        this.bounds = { x: 0, y: 0, w: 5000, h: 720 };
    }

    setTarget(entity) {
        this.target = entity;
        if (entity) {
            this.x = entity.x - this.vw / 2;
            this.y = entity.y - this.vh / 2;
        }
    }

    update() {
        if (!this.target) return;

        const targetX = this.target.x + this.target.w / 2 - this.vw / 2;
        const targetY = this.target.y + this.target.h / 2 - this.vh / 2;

        this.x += (targetX - this.x) * this.lerp;
        this.y += (targetY - this.y) * this.lerp;

        // Clamp to bounds
        this.x = Math.max(this.bounds.x, Math.min(this.x, this.bounds.x + this.bounds.w - this.vw));
        this.y = Math.max(this.bounds.y, Math.min(this.y, this.bounds.y + this.bounds.h - this.vh));
    }

    apply(ctx) {
        ctx.translate(-Math.round(this.x), -Math.round(this.y));
    }
}
