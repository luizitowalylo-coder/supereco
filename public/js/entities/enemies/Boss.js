/**
 * SuperEco - Boss Entity
 */
class Boss extends Enemy {
    constructor(x, y) {
        super(x, y, 'miniboss');
        this.w = 128; // Big boss
        this.h = 128;
        this.health = 6; // 6 Hearts
        this.speed = 150;
        
        this.shootTimer = 2.0;
        this.spawnTimer = 5.0;
        this.trashTimer = 1.5;
        this.vy = 0;
    }

    update(dt, game) {
        const { world, player } = game;
        if (!this.active) return;

        // Activation distance
        const dist = player ? Math.abs(this.x - player.x) : 10000;
        if (dist > 1200) return;

        // Gravity
        this.vy += Physics.GRAVITY * dt;
        if (this.vy > Physics.TERMINAL_VELOCITY) this.vy = Physics.TERMINAL_VELOCITY;

        // Boss movement: Aggressive Targeting
        if (dist < 600) {
            // FOCUS PLAYER: Stop and face them
            this.vx = 0;
            this.direction = (player.x < this.x) ? -1 : 1;
        } else {
            // Patrol
            this.vx = this.speed * this.direction;
        }
        this.flipX = this.direction < 0;

        // Physics Resolution
        Physics.resolveAABB(this, world.getColliders(), dt);

        // Edge detection (Patrol Arena)
        const frontX = this.direction > 0 ? this.x + this.w : this.x;
        const checkRect = { x: frontX, y: this.y + this.h + 2, w: 2, h: 10 };
        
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

        this.clampPosition(world);

        // 1. Drop trash periodically
        this.trashTimer -= dt;
        if (this.trashTimer <= 0) {
            this.spawnTrash(world);
            this.trashTimer = 1.0 + Math.random();
        }

        // 2. Shoot trash at player (FASTER)
        this.shootTimer -= dt;
        if (this.shootTimer <= 0) {
            this.shootTrash(game);
            this.shootTimer = 1.2 + Math.random() * 1.0; 
        }

        // 3. Spawn minions (Crawlers)
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnMinion(world);
            this.spawnTimer = 5.0; // Faster minion spawning
        }

        // Check player collision
        if (game.player && game.player.active && this.checkCollision(game.player)) {
            // Player stomp logic
            if (game.player.vy > 0 && game.player.y < this.y + 20) {
                this.takeDamage(1);
                game.player.vy = -400; // Big bounce
            } else {
                game.player.takeDamage(game);
            }
        }
    }

    shootTrash(game) {
        if (!game.player) return;
        const dirX = game.player.x < this.x ? -1 : 1;
        const proj = new Projectile(this.x + this.w / 2, this.y + this.h / 2, dirX * 400, 'trash_plastic');
        // Custom flag to differentiate enemy projectiles
        proj.isEnemy = true; 
        game.world.addProjectile(proj);
        AudioManager.play('tiro', false, 0.4); // Added sound
    }

    spawnMinion(world) {
        console.log("Boss spawning minion!");
        const minion = new Crawler(this.x, this.y + this.h - 48);
        world.enemies.push(minion);
    }

    takeDamage(amount) {
        this.health -= amount;
        console.log(`Boss took damage! Health: ${this.health}`);
        if (this.health <= 0) {
            this.active = false;
            console.log("Boss Defeated!");
            
            const world = window.game.world;
            
            // Drop ADM Shield
            const shield = new TrashItem(this.x + this.w / 2, this.y + this.h - 48, 'shield');
            world.addItem(shield);

            // Boss drops a lot of items on death
            for (let i = 0; i < 10; i++) {
                this.spawnTrash(world);
            }
        }
    }
}
