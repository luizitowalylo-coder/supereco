/**
 * SuperEco - Audio Manager
 */
const AudioManager = {
    sounds: {},
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 0.3,
    sfxVolume: 0.5,
    initialized: false,

    init() {
        if (this.initialized) return;
        
        const audioFiles = {
            'game-start': 'audios/game-start.mp3',
            'gameover': 'audios/gameover.mp3',
            'jump': 'audios/jump.mp3',
            'menu-music': 'audios/menu-music.mp3',
            'power-up': 'audios/power-up.mp3',
            'tiro': 'audios/tiro.mp3',
            'victory': 'audios/victory.mp3',
            'collect': 'audios/collect.mp3',
            'dano': 'audios/dano.mp3',
            'hit': 'audios/hit.mp3',
            'walk': 'audios/walk.mp3',
            'level1': 'audios/level1.mp3',
            'level2': 'audios/level2.mp3',
            'level3': 'audios/level3.mp3',
            'level4': 'audios/level4.mp3'
        };

        for (const [key, path] of Object.entries(audioFiles)) {
            const audio = new Audio(path);
            this.sounds[key] = audio;
        }
        
        this.initialized = true;
    },

    isMusic(key) {
        return ['menu-music', 'level1', 'level2', 'level3', 'level4'].includes(key);
    },

    play(key, loop = false, volume = 1.0, overlap = true) {
        if (!this.initialized) this.init();
        
        const isMusic = this.isMusic(key);
        if (!this.sfxEnabled && !isMusic) return;
        if (!this.musicEnabled && isMusic) return;

        const baseVolume = isMusic ? this.musicVolume : this.sfxVolume;
        const finalVolume = volume * baseVolume;

        const audio = this.sounds[key];
        if (audio) {
            audio.loop = loop;
            audio.volume = finalVolume;
            
            if (!loop) {
                if (overlap && audio.currentTime > 0 && !audio.paused) {
                    const clone = audio.cloneNode();
                    clone.volume = finalVolume;
                    clone.play().catch(e => {});
                    return;
                }
                audio.currentTime = 0;
            }
            
            audio.play().catch(e => {
                console.warn(`Áudio não pôde tocar (${key}). Interação do usuário necessária.`);
            });
        }
    },

    setMusicVolume(vol) {
        this.musicVolume = Math.max(0, Math.min(1, vol));
        // Update currently playing music
        for (const [key, audio] of Object.entries(this.sounds)) {
            if (this.isMusic(key)) audio.volume = this.musicVolume;
        }
    },

    setSfxVolume(vol) {
        this.sfxVolume = Math.max(0, Math.min(1, vol));
    },

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (!this.musicEnabled) {
            for (const key of Object.keys(this.sounds)) {
                if (this.isMusic(key)) this.stop(key);
            }
        }
    },

    toggleSfx() {
        this.sfxEnabled = !this.sfxEnabled;
    },

    stop(key) {
        if (!this.initialized) return;
        const audio = this.sounds[key];
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
    },
    
    stopAll() {
        if (!this.initialized) return;
        for (const audio of Object.values(this.sounds)) {
            audio.pause();
            audio.currentTime = 0;
        }
    }
};
