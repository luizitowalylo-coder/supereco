/**
 * SuperEco - Recycling Bin
 */
class RecyclingBin extends Entity {
    constructor(x, y, type) {
        super(x, y, 64, 96);
        this.type = type; // glass, paper, plastic, metal
        this.sprite = `bin_${type}`;
    }

    update(dt, game) {
        // Check if player is near and interacting
        if (game.player && game.player.checkCollision(this)) {
            if (game.input.deposit) {
                const selectedSlot = game.player.inventory[game.player.selectedSlot];
                const isInventoryEmpty = game.player.inventory.every(slot => slot.type === null);

                if (selectedSlot.type) {
                    this.deposit(game.player, game);
                } else if (isInventoryEmpty) {
                    // Try to finish mission if inventory is COMPLETELY empty
                    this.finishMission(game);
                } else {
                    // Selected slot is empty but others are not
                    console.log("Empty slot selected, but inventory still has items!");
                    game.showMessage("Esvazie todo seu inventário primeiro!", "#f1c40f");
                }
            }
        }
    }

    deposit(player, game) {
        const selectedSlot = player.inventory[player.selectedSlot];
        
        if (selectedSlot.type === this.type) {
            // Success! Multiply score by count
            const count = selectedSlot.count;
            player.score += 50 * count;
            console.log(`Correct! Deposited ${count} ${this.type} items.`);
            
            // Clear the stack
            selectedSlot.type = null;
            selectedSlot.count = 0;
        } else {
            // Failure! Instant Game Over
            console.log(`Wrong bin! Expected ${this.type}, got ${selectedSlot.type}`);
            game.setState('GAMEOVER');
        }
    }

    finishMission(game) {
        if (game.isWorldClean()) {
            game.setState('VICTORY');
        } else {
            console.log("Mission failed: Map is still dirty!");
            game.showMessage("Ainda há lixo espalhado pelo mundo!", "#e74c3c");
        }
    }

    draw(ctx, assets) {
        ctx.save();
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        
        if (this.sprite && assets.get(this.sprite)) {
            const img = assets.get(this.sprite);
            ctx.drawImage(img, -this.w / 2, -this.h / 2, this.w, this.h);
        } else {
            const colors = { glass: '#27ae60', paper: '#2980b9', plastic: '#c0392b', metal: '#f1c40f' };
            ctx.fillStyle = colors[this.type] || 'gray';
            ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
            
            ctx.fillStyle = 'white';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.type.toUpperCase(), 0, 0);
        }
        
        // Draw interaction indicator if player is near
        if (window.game && window.game.player && window.game.player.checkCollision(this)) {
            ctx.fillStyle = 'white';
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            
            const selectedSlot = window.game.player.inventory[window.game.player.selectedSlot];
            const isInventoryEmpty = window.game.player.inventory.every(slot => slot.type === null);
            
            let label = '[Y] DEPOSITAR';
            if (!selectedSlot.type) {
                label = isInventoryEmpty ? '[Y] FINALIZAR MISSÃO' : 'SELECIONE O LIXO (LB/RB)';
            }
            
            ctx.strokeText(label, 0, -60);
            ctx.fillText(label, 0, -60);
        }

        ctx.restore();
    }
}
