/**
 * SuperEco - Base Enemy
 */



class Enemy extends Entity {
    constructor(x, y, sprite) {
        super(x, y, 48, 48);
        this.sprite = sprite;
        this.health = 2;
        this.speed = 100;
        this.direction = 1;
        this.vx = this.speed;
        this.vy = 0;
        
        // Trash dropping mechanics
        this.trashInterval = 3.0 + Math.random() * 5.0;
        this.trashTimer = this.trashInterval;
        this.trashDropped = 0;
        this.maxTrash = 3;
    }

    update(dt, game) {
        const { world } = game;
        if (!this.active) return;

        // Trash spawning logic
        this.trashTimer -= dt;
        if (this.trashTimer <= 0 && this.trashDropped < this.maxTrash) {
            if (this.spawnTrash(world)) {
                this.trashDropped++;
            }
            this.trashTimer = this.trashInterval;
        }

        // Gravity
        this.vy += Physics.GRAVITY * dt;
        if (this.vy > Physics.TERMINAL_VELOCITY) this.vy = Physics.TERMINAL_VELOCITY;

        // Patrol Movement
        this.vx = this.speed * this.direction;
        this.flipX = this.direction < 0;

        // Physics Resolution (Collision with ground/platforms)
        Physics.resolveAABB(this, world.getColliders(), dt);

        // Edge detection (for patrolling)
        // Check a point slightly in front and BELOW the enemy
        const frontX = this.direction > 0 ? this.x + this.w : this.x;
        const checkRect = { x: frontX, y: this.y + this.h + 2, w: 2, h: 10 }; // Just 10px below
        
        let hasGroundAhead = false;
        for (const tile of world.tiles) {
            if (Physics.rectOverlap(checkRect, tile)) {
                hasGroundAhead = true;
                break;
            }
        }

        if (!hasGroundAhead || this.x <= 0 || this.x >= world.width - this.w) {
            this.direction *= -1;
        }

        // Check for side collisions with walls/other tiles
        // (Physics.resolveAABB already stops vx if there's a wall)
        // If we hit a wall (vx became 0 or changed), turn around
        // Since we force vx every frame, we check if x didn't change as expected
        // Simplified: if there's a tile directly in front
        const wallCheckRect = { x: this.direction > 0 ? this.x + this.w : this.x - 2, y: this.y + 5, w: 2, h: this.h - 10 };
        for (const tile of world.tiles) {
            if (Physics.rectOverlap(wallCheckRect, tile)) {
                this.direction *= -1;
                break;
            }
        }

        this.clampPosition(world);

        // Check player collision
        if (game.player && game.player.active && this.checkCollision(game.player)) {
            // If player falls on top
            if (game.player.vy > 0 && game.player.y < this.y) {
                this.takeDamage(2); // One-hit stomp
                game.player.vy = -300; // Bounce
            } else {
                game.player.takeDamage(game);
            }
        }
    }

    spawnTrash(world) {
        // Check if there is ground below this position
        let hasGround = false;
        const checkRect = { x: this.x + this.w / 2, y: this.y, w: 2, h: 1000 };
        for (const tile of world.tiles) {
            if (Physics.rectOverlap(checkRect, tile)) {
                hasGround = true;
                break;
            }
        }

        if (!hasGround) return false;

        const types = ['glass', 'paper', 'plastic', 'metal'];
        const type = types[Math.floor(Math.random() * types.length)];
        const trash = new TrashItem(this.x, this.y, type);
        world.addItem(trash);
        return true;
    }

    takeDamage(amount) {
        this.health -= amount;
        AudioManager.play('hit', false, 0.5);
        if (this.health <= 0) {
            this.active = false;
        }
    }

    checkCollision(other) {
        return this.x < other.x + other.w &&
               this.x + this.w > other.x &&
               this.y < other.y + other.h &&
               this.y + this.h > other.y;
    }
}
