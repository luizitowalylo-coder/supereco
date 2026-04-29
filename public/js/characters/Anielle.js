/**
 * SuperEco - Anielle (Character)
 * Attack: Dumbbells (Halteres)
 */



class Anielle extends Player {
    constructor(x, y, game) {
        super(x, y, 'anielle', game);
    }

    spawnProjectile(game) {
        const direction = this.flipX ? -1 : 1;
        const vx = 400 * direction; // Heavier halteres
        const proj = new Projectile(this.midX - 12, this.midY - 12, vx, 'slime');
        game.world.addProjectile(proj);
    }
}
