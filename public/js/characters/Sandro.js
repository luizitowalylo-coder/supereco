/**
 * SuperEco - Sandro (Character)
 * Attack: Minibikes
 */



class Sandro extends Player {
    constructor(x, y, game) {
        super(x, y, 'sandro', game);
    }

    spawnProjectile(game) {
        const direction = this.flipX ? -1 : 1;
        const vx = 450 * direction; // Bikes are a bit slower but maybe hit harder?
        const proj = new Projectile(this.midX - 12, this.midY - 12, vx, 'bike');
        game.world.addProjectile(proj);
    }
}
