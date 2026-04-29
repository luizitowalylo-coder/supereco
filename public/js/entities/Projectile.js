/**
 * SuperEco - Projectile Entity
 */


class Projectile extends Entity {
    constructor(x, y, vx, sprite) {
        super(x, y, 24, 24);
        this.vx = vx;
        this.sprite = sprite;
        this.lifeTime = 2.0; // Seconds
    }

    update(dt, game) {
        this.x += this.vx * dt;
        this.lifeTime -= dt;
        if (this.lifeTime <= 0) this.active = false;

        // Check for collisions
        if (this.isEnemy) {
            if (game.player && game.player.active && this.checkCollision(game.player)) {
                game.player.takeDamage(game);
                this.active = false;
            }
        } else {
            for (const enemy of game.world.enemies) {
                if (enemy.active && this.checkCollision(enemy)) {
                    enemy.takeDamage(1);
                    this.active = false;
                    break;
                }
            }
        }
    }

    checkCollision(other) {
        return this.x < other.x + other.w &&
               this.x + this.w > other.x &&
               this.y < other.y + other.h &&
               this.y + this.h > other.y;
    }
}
