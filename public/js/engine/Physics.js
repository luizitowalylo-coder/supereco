/**
 * SuperEco - Physics Helpers
 */

const Physics = {
    GRAVITY: 800, // px/s^2
    TERMINAL_VELOCITY: 600,
    
    rectOverlap(r1, r2) {
        return r1.x < r2.x + r2.w &&
               r1.x + r1.w > r2.x &&
               r1.y < r2.y + r2.h &&
               r1.y + r1.h > r2.y;
    },

    /**
     * Resolves collision for an entity against a list of static rectangles (tiles).
     * Modifies entity position and velocity.
     */
    resolveAABB(entity, rects, dt) {
        entity.onGround = false;

        // X movement
        entity.x += entity.vx * dt;
        for (const rect of rects) {
            if (this.rectOverlap(entity, rect)) {
                if (entity.vx > 0) entity.x = rect.x - entity.w;
                else if (entity.vx < 0) entity.x = rect.x + rect.w;
                entity.vx = 0;
            }
        }

        // Y movement
        entity.y += entity.vy * dt;
        for (const rect of rects) {
            if (this.rectOverlap(entity, rect)) {
                if (entity.vy > 0) {
                    entity.y = rect.y - entity.h;
                    entity.onGround = true;
                } else if (entity.vy < 0) {
                    entity.y = rect.y + rect.h;
                }
                entity.vy = 0;
            }
        }
    }
};
