/**
 * SuperEco - Zé (Character)
 * Attack: Musical Notes
 */



class Ze extends Player {
    constructor(x, y, game) {
        super(x, y, 'ze', game);
    }

    spawnProjectile(game) {
        const direction = this.flipX ? -1 : 1;
        const vx = 500 * direction;
        const proj = new Projectile(
            this.midX - 12, 
            this.midY - 12, 
            vx, 
            'nota'
        );
        game.world.addProjectile(proj);
    }
}
