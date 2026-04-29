/**
 * SuperEco - Crawler Enemy
 * Simple back and forth patrol.
 */


class Crawler extends Enemy {
    constructor(x, y) {
        super(x, y, 'monstro');
        this.speed = 80;
    }
}
