/**
 * SuperEco - Asset Loader
 * Loads PNG textures and provides fallback for missing files.
 */

class AssetLoader {
    constructor() {
        this.images = {};
        this.total = 0;
        this.loaded = 0;
        this.onProgress = null;

        // List of all textures needed for the game
        this.manifest = [
            'ze.png', 'michael.png', 'sandro.png', 'anielle.png',
            'nota.png', 'formula.png', 'bike.png', 'slime.png',
            'monstro.png', 'miniboss.png', 'escudo_adm.png',
            'trash_glass.png', 'trash_paper.png', 'trash_plastic.png', 'trash_metal.png',
            'tile_ground_1.png', 'tile_platform_1.png',
            'tile_ground_2.png', 'tile_platform_2.png',
            'tile_ground_3.png', 'tile_platform_3.png',
            'tile_ground_4.png', 'tile_platform_4.png',
            'bin_glass.png', 'bin_paper.png', 'bin_plastic.png', 'bin_metal.png',
            'bg_1.png', 'bg_2.png', 'bg_3.png', 'bg_4.png'
        ];
    }

    async loadAll() {
        this.total = this.manifest.length;
        const promises = this.manifest.map(filename => this.loadTexture(filename));
        return Promise.all(promises);
    }

    async loadTexture(filename) {
        const name = filename.split('.')[0];
        const path = `./texturas/${filename}`;

        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                this.images[name] = img;
                this.updateProgress();
                resolve(img);
            };
            img.onerror = () => {
                console.warn(`Texture not found: ${path}. Creating fallback.`);
                this.images[name] = this.createFallback(name);
                this.updateProgress();
                resolve(this.images[name]);
            };
            img.src = path;
        });
    }

    updateProgress() {
        this.loaded++;
        if (this.onProgress) {
            this.onProgress((this.loaded / this.total) * 100);
        }
    }

    createFallback(name) {
        // Create a 48x48 colored square as fallback
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');

        // Generate a deterministic color based on name
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        const color = `hsl(${Math.abs(hash % 360)}, 70%, 60%)`;

        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 48, 48);
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.strokeRect(4, 4, 40, 40);

        // Add text label
        ctx.fillStyle = 'white';
        ctx.font = '8px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(name.substring(0, 8), 24, 28);

        return canvas;
    }

    get(name) {
        return this.images[name];
    }
}
