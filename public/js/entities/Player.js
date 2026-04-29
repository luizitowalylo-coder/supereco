/**
 * SuperEco - Player Class
 */



class Player extends Entity {
    constructor(x, y, charId, game) {
        super(x, y, 48, 64);
        this.charId = charId;
        this.sprite = charId;
        this.game = game;
        
        // Stats
        this.speed = 350;
        this.jumpForce = -500;
        this.onGround = false;
        this.canDoubleJump = true;
        
        // Persistent Health
        this.lives = game.persistentLives !== undefined ? game.persistentLives : 3;
        this.maxLives = 6;
        
        // Inventory (4 Slots with Stacking)
        this.inventory = [
            { type: null, count: 0 },
            { type: null, count: 0 },
            { type: null, count: 0 },
            { type: null, count: 0 }
        ];
        this.selectedSlot = 0;
        this.score = 0;
        
        // State
        this.state = 'IDLE';
        this.lastGroundY = y + this.h;
        this.invincibilityTimer = 0;
        this.walkTimer = 0;
    }

    draw(ctx, assets) {
        // Flash effect when invincible
        if (this.invincibilityTimer > 0) {
            // Flash effect (periodically skip drawing)
            if (Math.floor(this.invincibilityTimer * 15) % 2 === 0) {
                return; 
            }
        }

        const img = assets.get(this.sprite);
        if (img) {
            ctx.save();
            if (this.flipX) {
                ctx.scale(-1, 1);
                ctx.drawImage(img, -this.x - this.w, this.y, this.w, this.h);
            } else {
                ctx.drawImage(img, this.x, this.y, this.w, this.h);
            }
            ctx.restore();
        }
    }

    update(dt, game) {
        const { input, world } = game;

        // Slot selection
        if (input.prevSlot) {
            this.selectedSlot = (this.selectedSlot - 1 + 4) % 4;
            console.log(`Slot: ${this.selectedSlot}`);
        }
        if (input.nextSlot) {
            this.selectedSlot = (this.selectedSlot + 1) % 4;
            console.log(`Slot: ${this.selectedSlot}`);
        }

        // Horizontal Movement
        this.vx = input.horizontal * this.speed;
        if (this.vx !== 0) this.flipX = this.vx < 0;

        // Gravity
        this.vy += Physics.GRAVITY * dt;
        if (this.vy > Physics.TERMINAL_VELOCITY) this.vy = Physics.TERMINAL_VELOCITY;

        // Jump
        if (input.jump) {
            if (this.onGround) {
                this.vy = this.jumpForce;
                this.onGround = false;
                this.canDoubleJump = true;
                AudioManager.play('jump', false, 0.4);
            } else if (this.canDoubleJump) {
                this.vy = this.jumpForce * 0.8;
                this.canDoubleJump = false;
                AudioManager.play('jump', false, 0.4);
            }
        }

        // Physics Resolution (against world tiles)
        Physics.resolveAABB(this, world.getColliders(), dt);

        // Update invincibility timer
        if (this.invincibilityTimer > 0) {
            this.invincibilityTimer -= dt;
        }

        // Lateral Bounds
        if (this.x < 0) this.x = 0;
        if (this.x > world.width - this.w) this.x = world.width - this.w;

        // Abyss Death
        if (this.y > world.height + 100) {
            this.lives = 0;
            this.takeDamage(game);
        }

        // Attack
        if (input.attack) {
            this.attack(game);
        }

        // Update animation state and play walk sound
        if (!this.onGround) {
            this.state = this.vy < 0 ? 'JUMPING' : 'FALLING';
        } else {
            this.state = Math.abs(this.vx) > 0 ? 'RUNNING' : 'IDLE';
            this.lastGroundY = this.y + this.h;
            
            // Play walk sound at intervals when running on ground
            if (this.state === 'RUNNING') {
                this.walkTimer -= dt;
                if (this.walkTimer <= 0) {
                    AudioManager.play('walk', false, 0.04, false); // Even lower volume
                    this.walkTimer = 0.35;
                }
            } else {
                this.walkTimer = 0;
                AudioManager.stop('walk');
            }
        }
    }

    drawShadow(ctx) {
        if (!this.active) return;
        
        ctx.save();
        // Shadow stays at the last known ground Y
        ctx.translate(this.x + this.w / 2, this.lastGroundY);
        
        const heightOffset = Math.abs(this.lastGroundY - (this.y + this.h));
        const scale = Math.max(0.1, 1.0 - (heightOffset / 200));
        const shadowW = this.w * 0.8 * scale;
        const shadowH = 10 * scale;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 0, shadowW / 2, shadowH / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    attack(game) {
        console.log(`${this.charId} attacking!`);
        this.spawnProjectile(game);
        AudioManager.play('tiro', false, 0.3);
    }

    spawnProjectile(game) {
        // To be overridden by subclasses or handled by char data
    }

    collectTrash(item) {
        if (!item.active) return;

        // Special Item: ADM Shield
        if (item.type === 'shield') {
            item.active = false;
            this.lives += 3;
            if (this.lives > this.maxLives) this.lives = this.maxLives;
            this.game.persistentLives = this.lives; // Persist updated lives
            
            // Show Notification
            const notifyEl = document.getElementById('shield-notification');
            if (notifyEl) {
                notifyEl.classList.remove('hidden');
                setTimeout(() => notifyEl.classList.add('hidden'), 5000);
            }

            AudioManager.play('power-up', false, 0.6);
            console.log("Collected ADM SHIELD! Extra lives granted.");
            return;
        }

        // 1. Try to find existing stack of same type
        const existingStack = this.inventory.find(slot => slot.type === item.type);
        
        let collected = false;
        if (existingStack) {
            existingStack.count++;
            this.score += 10;
            item.active = false;
            collected = true;
        } else {
            // 2. Try to find first empty slot
            const emptySlot = this.inventory.find(slot => slot.type === null);
            if (emptySlot) {
                emptySlot.type = item.type;
                emptySlot.count = 1;
                this.score += 10;
                item.active = false;
                collected = true;
            } else {
                console.log("Inventory full (no slots for new types)!");
            }
        }
        
        if (collected) {
            AudioManager.play('collect', false, 0.6);
        }
    }

    takeDamage(game) {
        if (this.invincibilityTimer > 0 && this.lives > 0) return;
        
        this.lives--;
        // Update persistent lives in the game state
        if (this.game) this.game.persistentLives = this.lives;
        
        console.log(`Player took damage! Lives: ${this.lives}`);
        AudioManager.play('dano', false, 0.7);
        
        this.invincibilityTimer = 1.5; // 1.5 seconds of flashing/invincibility
        
        // Simple knockback
        this.vy = -300;
        this.vx = this.flipX ? 300 : -300;
        
        if (this.lives <= 0) {
            this.active = false;
            if (this.game) this.game.setState('GAMEOVER');
        }
    }
}
