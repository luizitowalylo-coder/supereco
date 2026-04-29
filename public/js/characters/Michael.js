/**
 * SuperEco - Michael (Character)
 * Attack: Physics Formulas
 */



class Michael extends Player {
    constructor(x, y, game) {
        super(x, y, 'michael', game);
    }

    spawnProjectile(game) {
        const direction = this.flipX ? -1 : 1;
        const vx = 500 * direction;
        const proj = new Projectile(this.midX - 12, this.midY - 12, vx, 'formula');
        game.world.addProjectile(proj);
    }
}
