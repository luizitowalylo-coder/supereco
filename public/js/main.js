/**
 * SuperEco - Main Entry Point
 * Manages the game state, loop, and scene transitions.
 */





// Characters




class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Internal resolution (fixed aspect ratio)
        this.width = 1280;
        this.height = 720;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.state = 'INITIALIZING'; // INITIALIZING, LOGIN, REGISTER, MENU, CHAR_SELECT, LEVEL_SELECT, PLAYING, SORTING, PAUSED, GAMEOVER
        this.lastTime = 0;
        
        // User Session
        this.user = null;
        
        // Components
        this.assets = new AssetLoader();
        this.input = new Input();
        this.camera = new Camera(this.width, this.height);
        
        // Level & Player data
        this.world = null;
        this.player = null;
        this.characterId = null;
        this.levelId = null;

        // Start menu music on first interaction anywhere
        window.addEventListener('click', () => {
            if (this.state === 'MENU' && AudioManager.sounds['menu-music'] && AudioManager.sounds['menu-music'].paused) {
                AudioManager.play('menu-music', true, 0.3);
            }
        }, { once: true });
        
        // UI Messages
        this.message = '';
        this.messageColor = 'white';
        this.messageTimer = 0;

        // Menu Navigation
        this.menuIndex = 0;
        this.menuCooldown = 0;
        
        // Virtual Keyboard
        this.kbIndex = 0;
        this.kbRow = 0;
        this.kbCol = 0;
        this.kbVisible = false;
        this.kbLowercase = false;
        this.focusedInput = null;
        this.kbLayout = [
            ['1','2','3','4','5','6','7','8','9','0'],
            ['Q','W','E','R','T','Y','U','I','O','P'],
            ['A','S','D','F','G','H','J','K','L'],
            ['Z','X','C','V','B','N','M','_','@','.'],
            ['BACKSPACE', 'SPACE', 'DONE']
        ];

        this.init();
    }

    async init() {
        console.log("SuperEco Initializing...");
        
        this.assets.onProgress = (percent) => {
            const fill = document.getElementById('loading-fill');
            const text = document.getElementById('loading-text');
            if (fill) fill.style.width = `${percent}%`;
            if (text) text.innerText = `Limpando o mundo... ${Math.round(percent)}%`;
        };

        try {
            await this.assets.loadAll();
            // Check session
            const response = await fetch('/api/session');
            const data = await response.json();
            
            if (data.authenticated) {
                this.user = data.user;
                // Load persistent lives from DB
                this.persistentLives = this.user.current_lives;
                this.setState('MENU');
            } else {
                this.setState('LOGIN');
            }
        } catch (err) {
            console.error("Initialization failed:", err);
            this.setState('LOGIN');
        }

        requestAnimationFrame((t) => this.loop(t));
    }

    setState(newState) {
        const oldState = this.state;
        console.log(`State change: ${oldState} -> ${newState}`);
        this.state = newState;
        
        // ONLY reset menu selection if we are actually CHANGING screens
        // This prevents the cursor from jumping to the first button when refreshing the same UI (like Settings)
        if (oldState !== newState) {
            this.menuIndex = 0;
        }

        // Music & Menu Management
        const menuStatesList = ['MENU', 'CHAR_SELECT', 'LEVEL_SELECT', 'RANKING', 'LOGIN', 'REGISTER', 'GAMEOVER', 'VICTORY', 'SETTINGS'];
        const isNewMenu = menuStatesList.includes(newState);
        const isOldMenu = menuStatesList.includes(oldState);

        // Manage Menu Music
        if (isNewMenu && newState !== 'GAMEOVER' && newState !== 'VICTORY') {
            AudioManager.play('menu-music', true, 0.3);
        }

        // If we are LEAVING the menu group and entering game (PLAYING)
        if (isOldMenu && newState === 'PLAYING') {
            AudioManager.stop('menu-music');
        }

        // If we are LEAVING a level and going back to menu
        if (oldState === 'PLAYING' && isNewMenu) {
            AudioManager.stopAll(); // This stops level music
        }

        if (isNewMenu) {
            // Only play if it's not already playing (avoids restarts)
            const menuMusic = AudioManager.sounds['menu-music'];
            if (menuMusic && menuMusic.paused) {
                AudioManager.play('menu-music', true, 0.3);
            }
        }
        
        this.updateUI();
    }

    updateUI() {
        const overlay = document.getElementById('screen-overlay');
        const menuContent = document.getElementById('menu-content');
        const hud = document.getElementById('hud');
        const pauseMenu = document.getElementById('pause-menu');
        
        overlay.classList.add('hidden');
        hud.classList.add('hidden');
        if (pauseMenu) pauseMenu.classList.add('hidden');

        switch(this.state) {
            case 'LOGIN':
                // Set level 1 background behind the menu
                const bgLogin = document.getElementById('game-bg');
                if (bgLogin) {
                    bgLogin.className = 'bg-level-1';
                    bgLogin.style.backgroundImage = '';
                }
                
                overlay.classList.remove('hidden');
                menuContent.innerHTML = `
                    <h1 class="game-title" style="font-size: 3rem;">Super<span>Eco</span></h1>
                    <h2 style="font-family: 'Press Start 2P', cursive; font-size: 1rem; margin-bottom: 20px; color: var(--light);">Acessar Conta</h2>
                    <div style="display: flex; flex-direction: column; gap: 15px; width: 300px; margin: 0 auto 20px auto;">
                        <input type="text" id="login-user" placeholder="Usuário" class="pixel-input">
                        <input type="password" id="login-pass" placeholder="Senha" class="pixel-input">
                    </div>
                    <div id="login-error" style="color: var(--danger); font-family: 'Press Start 2P', cursive; font-size: 0.7rem; margin-bottom: 10px; height: 10px;"></div>
                    <button class="btn btn-primary" id="btn-login-submit">ENTRAR</button>
                    <button class="btn btn-secondary" id="btn-go-register" style="margin-top: 10px; font-size: 0.8rem;">CRIAR NOVA CONTA</button>
                `;
                
                document.getElementById('btn-go-register').onclick = () => this.setState('REGISTER');
                document.getElementById('btn-login-submit').onclick = async () => {
                    const u = document.getElementById('login-user').value;
                    const p = document.getElementById('login-pass').value;
                    const errDiv = document.getElementById('login-error');
                    
                    if(!u || !p) { errDiv.innerText = "Preencha tudo!"; return; }
                    
                    try {
                        const res = await fetch('/api/login', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ username: u, password: p })
                        });
                        const data = await res.json();
                        if(res.ok) {
                            this.user = data.user;
                            this.setState('MENU');
                        } else {
                            errDiv.innerText = data.error;
                        }
                    } catch(e) { errDiv.innerText = "Erro de conexão"; }
                };
                break;

            case 'REGISTER':
                // Set level 1 background behind the menu
                const bgReg = document.getElementById('game-bg');
                if (bgReg) {
                    bgReg.className = 'bg-level-1';
                    bgReg.style.backgroundImage = '';
                }

                overlay.classList.remove('hidden');
                menuContent.innerHTML = `
                    <h1 class="game-title" style="font-size: 3rem;">Super<span>Eco</span></h1>
                    <h2 style="font-family: 'Press Start 2P', cursive; font-size: 1rem; margin-bottom: 20px; color: var(--light);">Nova Conta</h2>
                    <div style="display: flex; flex-direction: column; gap: 15px; width: 300px; margin: 0 auto 20px auto;">
                        <input type="text" id="reg-user" placeholder="Usuário" class="pixel-input">
                        <input type="password" id="reg-pass" placeholder="Senha" class="pixel-input">
                    </div>
                    <div id="reg-error" style="color: var(--danger); font-family: 'Press Start 2P', cursive; font-size: 0.7rem; margin-bottom: 10px; height: 10px;"></div>
                    <button class="btn btn-primary" id="btn-reg-submit">REGISTRAR</button>
                    <button class="btn btn-secondary" id="btn-go-login" style="margin-top: 10px; font-size: 0.8rem;">VOLTAR PARA LOGIN</button>
                `;
                
                document.getElementById('btn-go-login').onclick = () => this.setState('LOGIN');
                document.getElementById('btn-reg-submit').onclick = async () => {
                    const u = document.getElementById('reg-user').value;
                    const p = document.getElementById('reg-pass').value;
                    const errDiv = document.getElementById('reg-error');
                    
                    if(!u || !p) { errDiv.innerText = "Preencha tudo!"; return; }
                    
                    try {
                        const res = await fetch('/api/register', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ username: u, password: p })
                        });
                        const data = await res.json();
                        if(res.ok) {
                            this.user = data.user;
                            this.setState('MENU');
                        } else {
                            errDiv.innerText = data.error;
                        }
                    } catch(e) { errDiv.innerText = "Erro de conexão"; }
                };
                break;

            case 'MENU':
                // Set level 1 background behind the menu
                const bg = document.getElementById('game-bg');
                if (bg) {
                    bg.className = 'bg-level-1';
                    bg.style.backgroundImage = '';
                }

                overlay.classList.remove('hidden');
                const totalScore = this.user ? Number(this.user.total_score || 0) : 0;
                menuContent.innerHTML = `
                    <h1 class="game-title">Super<span>Eco</span></h1>
                    <div class="user-info" style="margin-bottom: 20px; font-family: 'Press Start 2P', cursive; color: var(--light); font-size: 0.8rem;">
                        <p>JOGADOR: ${this.user ? this.user.username : 'GUEST'}</p>
                        <p style="margin-top: 10px;">SCORE: ${String(totalScore).padStart(6, '0')}</p>
                    </div>
                    <button class="btn btn-primary" id="btn-start">INICIAR JOGO</button>
                    <button class="btn btn-primary" id="btn-ranking">RANKING MUNDIAL</button>
                    <button class="btn btn-secondary" id="btn-settings">CONFIGURAÇÕES</button>
                    <button class="btn btn-secondary" id="btn-logout" style="margin-top: 20px; font-size: 0.8rem; background-color: #a00;">SAIR DA CONTA</button>
                `;
                document.getElementById('btn-start').onclick = () => {
                    AudioManager.play('menu-music', true, 0.3);
                    this.setState('CHAR_SELECT');
                };
                document.getElementById('btn-ranking').onclick = () => this.setState('RANKING');
                document.getElementById('btn-settings').onclick = () => this.setState('SETTINGS');
                document.getElementById('btn-logout').onclick = async () => {
                    await fetch('/api/logout', { method: 'POST' });
                    this.user = null;
                    this.setState('LOGIN');
                };
                break;
                
            case 'CHAR_SELECT':
                overlay.classList.remove('hidden');
                menuContent.innerHTML = `
                    <h2 style="font-family: 'Press Start 2P', cursive; font-size: 1.2rem; margin-bottom: 30px;">Escolha seu Herói</h2>
                    <div class="char-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin: 20px 0;">
                        <button class="btn btn-primary btn-char" data-char="ze">
                            <span>ZÉ</span>
                            <img src="./texturas/ze.png" class="char-preview">
                        </button>
                        <button class="btn btn-primary btn-char" data-char="michael">
                            <span>MICHAEL</span>
                            <img src="./texturas/michael.png" class="char-preview">
                        </button>
                        <button class="btn btn-primary btn-char" data-char="sandro">
                            <span>SANDRO</span>
                            <img src="./texturas/sandro.png" class="char-preview">
                        </button>
                        <button class="btn btn-primary btn-char" data-char="anielle">
                            <span>ANIELLE</span>
                            <img src="./texturas/anielle.png" class="char-preview">
                        </button>
                    </div>
                    <button class="btn btn-secondary" id="btn-back-main" style="margin-top: 10px;">VOLTAR</button>
                `;
                document.querySelectorAll('.btn-char').forEach(btn => {
                    btn.onclick = () => this.selectCharacter(btn.dataset.char);
                });
                document.getElementById('btn-back-main').onclick = () => this.setState('MENU');
                break;

            case 'LEVEL_SELECT':
                overlay.classList.remove('hidden');
                
                const max = this.user ? this.user.max_level : 1;
                
                menuContent.innerHTML = `
                    <h2 style="font-family: 'Press Start 2P', cursive; font-size: 1.2rem; margin-bottom: 30px;">Escolha a Fase</h2>
                    <div class="level-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin: 20px 0;">
                        <button class="btn btn-primary btn-level" data-level="1">
                            <div class="level-thumb thumb-level-1"></div>
                            <span>Fase 1</span>
                        </button>
                        <button class="btn ${max >= 2 ? 'btn-primary' : 'btn-secondary'} btn-level" data-level="2" ${max >= 2 ? '' : 'disabled style="opacity: 0.5; cursor: not-allowed;"'}>
                            <div class="level-thumb thumb-level-2"></div>
                            <span>Fase 2${max >= 2 ? '' : ' 🔒'}</span>
                        </button>
                        <button class="btn ${max >= 3 ? 'btn-primary' : 'btn-secondary'} btn-level" data-level="3" ${max >= 3 ? '' : 'disabled style="opacity: 0.5; cursor: not-allowed;"'}>
                            <div class="level-thumb thumb-level-3"></div>
                            <span>Fase 3${max >= 3 ? '' : ' 🔒'}</span>
                        </button>
                        <button class="btn ${max >= 4 ? 'btn-primary' : 'btn-secondary'} btn-level" data-level="4" ${max >= 4 ? '' : 'disabled style="opacity: 0.5; cursor: not-allowed;"'}>
                            <div class="level-thumb thumb-level-4"></div>
                            <span>Fase 4${max >= 4 ? '' : ' 🔒'}</span>
                        </button>
                    </div>
                    <button class="btn btn-secondary" id="btn-back-char" style="margin-top: 10px;">VOLTAR</button>
                `;
                document.querySelectorAll('.btn-level:not([disabled])').forEach(btn => {
                    btn.onclick = () => this.startLevel(btn.dataset.level);
                });
                document.getElementById('btn-back-char').onclick = () => this.setState('CHAR_SELECT');
                break;

            case 'SETTINGS':
                overlay.classList.remove('hidden');
                menuContent.innerHTML = `
                    <h2 style="font-family: 'Press Start 2P', cursive; font-size: 1.2rem; margin-bottom: 30px;">Configurações</h2>
                    <div class="settings-list" style="width: 100%; display: flex; flex-direction: column; gap: 20px;">
                        
                        <div class="setting-row" style="display: flex; align-items: center; justify-content: space-between; background: rgba(0,0,0,0.5); padding: 10px; border: 2px solid #555;">
                            <span style="font-family: 'Press Start 2P', cursive; font-size: 0.7rem;">MÚSICA: ${Math.round(AudioManager.musicVolume * 100)}%</span>
                            <div style="display: flex; gap: 10px;">
                                <button class="btn btn-primary" id="mus-minus" style="width: 40px; padding: 5px; margin: 0;">-</button>
                                <button class="btn btn-primary" id="mus-plus" style="width: 40px; padding: 5px; margin: 0;">+</button>
                            </div>
                        </div>

                        <div class="setting-row" style="display: flex; align-items: center; justify-content: space-between; background: rgba(0,0,0,0.5); padding: 10px; border: 2px solid #555;">
                            <span style="font-family: 'Press Start 2P', cursive; font-size: 0.7rem;">EFEITOS: ${Math.round(AudioManager.sfxVolume * 100)}%</span>
                            <div style="display: flex; gap: 10px;">
                                <button class="btn btn-primary" id="sfx-minus" style="width: 40px; padding: 5px; margin: 0;">-</button>
                                <button class="btn btn-primary" id="sfx-plus" style="width: 40px; padding: 5px; margin: 0;">+</button>
                            </div>
                        </div>

                        <button class="btn ${AudioManager.musicEnabled ? 'btn-primary' : 'btn-secondary'}" id="btn-mute-music">
                            ${AudioManager.musicEnabled ? 'MUTAR MÚSICA' : 'ATIVAR MÚSICA'}
                        </button>
                        
                        <button class="btn ${AudioManager.sfxEnabled ? 'btn-primary' : 'btn-secondary'}" id="btn-mute-sfx">
                            ${AudioManager.sfxEnabled ? 'MUTAR EFEITOS' : 'ATIVAR EFEITOS'}
                        </button>

                    </div>
                    <button class="btn btn-secondary" id="btn-back-main" style="margin-top: 20px;">VOLTAR</button>
                `;

                document.getElementById('mus-minus').onclick = () => {
                    AudioManager.setMusicVolume(AudioManager.musicVolume - 0.1);
                    this.setState('SETTINGS'); // Refresh UI
                };
                document.getElementById('mus-plus').onclick = () => {
                    AudioManager.setMusicVolume(AudioManager.musicVolume + 0.1);
                    this.setState('SETTINGS');
                };
                document.getElementById('sfx-minus').onclick = () => {
                    AudioManager.setSfxVolume(AudioManager.sfxVolume - 0.1);
                    this.setState('SETTINGS');
                };
                document.getElementById('sfx-plus').onclick = () => {
                    AudioManager.setSfxVolume(AudioManager.sfxVolume + 0.1);
                    this.setState('SETTINGS');
                };
                document.getElementById('btn-mute-music').onclick = () => {
                    AudioManager.toggleMusic();
                    this.setState('SETTINGS');
                };
                document.getElementById('btn-mute-sfx').onclick = () => {
                    AudioManager.toggleSfx();
                    this.setState('SETTINGS');
                };
                document.getElementById('btn-back-main').onclick = () => this.setState('MENU');
                break;

            case 'GAMEOVER':
                overlay.classList.remove('hidden');
                menuContent.innerHTML = `
                    <h1 class="game-title" style="color: var(--danger); font-size: 3rem;">GAME<span>OVER</span></h1>
                    <p style="font-family: 'Press Start 2P', cursive; font-size: 0.8rem; margin-bottom: 30px; line-height: 1.6;">O mundo ainda precisa de você!</p>
                    <button class="btn btn-primary" id="btn-retry">TENTAR NOVAMENTE</button>
                    <button class="btn btn-secondary" id="btn-main-menu">MENU PRINCIPAL</button>
                `;
                AudioManager.stopAll();
                AudioManager.play('gameover', false, 0.8);
                document.getElementById('btn-retry').onclick = () => {
                    // Reset lives to what they were when the level started
                    this.persistentLives = this.livesAtLevelStart;
                    this.startLevel(this.levelId);
                };
                document.getElementById('btn-main-menu').onclick = () => this.setState('MENU');
                break;

            case 'VICTORY':
                overlay.classList.remove('hidden');
                
                const nextLvl = Number(this.levelId) + 1;
                const levelScore = this.player ? this.player.score : 0;
                
                if (this.user) {
                    if (nextLvl > this.user.max_level && nextLvl <= 4) {
                        this.user.max_level = nextLvl;
                    }
                    this.user.total_score = Number(this.user.total_score || 0) + Number(levelScore);
                    
                    // Salvar no banco
                    fetch('/api/progress', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            level: nextLvl,
                            score: Number(levelScore)
                        })
                    }).catch(console.error);
                }

                // Save Health to SQL
                this.saveHealth();

                menuContent.innerHTML = `
                    <h1 class="game-title" style="color: #2ecc71; font-size: 2.5rem;">Nível<span> Completado!</span></h1>
                    <p style="font-family: 'Press Start 2P', cursive; font-size: 0.8rem; margin-bottom: 30px; line-height: 1.6;">Você limpou todo o ambiente!</p>
                    ${this.levelId < 4 ? `<button class="btn btn-primary" id="btn-next">PRÓXIMA FASE</button>` : ''}
                    <button class="btn btn-secondary" id="btn-main-menu">MENU PRINCIPAL</button>
                `;
                AudioManager.stopAll();
                AudioManager.play('victory', false, 0.8);
                if (document.getElementById('btn-next')) {
                    document.getElementById('btn-next').onclick = () => this.startLevel(String(nextLvl));
                }
                document.getElementById('btn-main-menu').onclick = () => this.setState('MENU');
                break;

            case 'RANKING':
                overlay.classList.remove('hidden');
                menuContent.innerHTML = `
                    <h2 style="font-family: 'Press Start 2P', cursive; color: #f1c40f; margin-bottom: 20px; font-size: 1.2rem;">RANKING MUNDIAL</h2>
                    <div id="ranking-list" style="max-height: 300px; overflow-y: auto; text-align: left; font-family: 'Press Start 2P', cursive; font-size: 0.7rem; color: #fff; margin-bottom: 20px; border: 4px solid #333; background: #000; padding: 10px;">
                        Carregando melhores jogadores...
                    </div>
                    <button class="btn btn-secondary" id="btn-back-menu">VOLTAR</button>
                `;
                
                fetch('/api/ranking')
                    .then(res => {
                        if (!res.ok) throw new Error('Ranking fetch failed');
                        return res.json();
                    })
                    .then(data => {
                        console.log("Ranking data received:", data);
                        const list = document.getElementById('ranking-list');
                        if (!data || !Array.isArray(data) || data.length === 0) {
                            list.innerHTML = "<p style='text-align:center'>Nenhum jogador ainda!</p>";
                        } else {
                            list.innerHTML = data.map((u, i) => `
                                <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 2px solid #333; ${i === 0 ? 'color: #f1c40f;' : ''}">
                                    <span>#${i+1} ${u.username || 'Anon'}</span>
                                    <span>${String(Number(u.total_score || 0)).padStart(6, '0')}</span>
                                </div>
                            `).join('');
                        }
                    })
                    .catch(err => {
                        console.error(err);
                        const list = document.getElementById('ranking-list');
                        if (list) list.innerHTML = "<p style='text-align:center; color: var(--danger)'>Erro ao carregar ranking!</p>";
                    });

                document.getElementById('btn-back-menu').onclick = () => this.setState('MENU');
                break;

            case 'PAUSED':
                document.getElementById('pause-menu').classList.remove('hidden');
                document.getElementById('btn-resume').onclick = () => this.setState('PLAYING');
                document.getElementById('btn-restart').onclick = () => this.startLevel(this.levelId);
                document.getElementById('btn-quit').onclick = () => this.setState('MENU');
                break;

            case 'PLAYING':
                hud.classList.remove('hidden');
                document.getElementById('pause-menu').classList.add('hidden');
                break;
        }
    }

    isWorldClean(requireEnemies = false) {
        if (!this.world) return false;
        
        const itemsLeft = this.world.items.some(i => i.active);
        const inventoryLeft = this.player.inventory.some(slot => slot.type !== null);
        
        let enemiesLeft = false;
        if (requireEnemies) {
            enemiesLeft = this.world.enemies.some(e => e.active);
        }
        
        return !enemiesLeft && !itemsLeft && !inventoryLeft;
    }

    selectCharacter(charId) {
        this.characterId = charId;
        this.setState('LEVEL_SELECT');
    }

    startLevel(levelId) {
        this.levelId = levelId;
        
        AudioManager.stopAll();
        AudioManager.play('game-start', false, 0.6);
        AudioManager.play(`level${levelId}`, true, 0.15); // Play level music
        
        console.log(`Starting Level ${levelId} with ${this.characterId}`);
        
        // Save state at level start to allow retries
        this.livesAtLevelStart = this.persistentLives !== undefined ? this.persistentLives : 3;
        
        // Initialize World based on selection
        const levelClasses = { "1": Level1, "2": Level2, "3": Level3, "4": Level4 };
        const LevelClass = levelClasses[levelId] || Level1;
        this.world = new LevelClass(this);
        
        // Update Camera Bounds to match the new level
        this.camera.bounds.w = this.world.width;
        this.camera.bounds.h = this.world.height;
        
        // Initialize Player based on character selection
        const charClasses = { ze: Ze, michael: Michael, sandro: Sandro, anielle: Anielle };
        const CharClass = charClasses[this.characterId] || Ze;
        this.player = new CharClass(100, 100, this);
        
        this.camera.setTarget(this.player);
        this.setState('PLAYING');

        // Update CSS background
        const bg = document.getElementById('game-bg');
        if (bg) {
            // Limpa estilos inline que possam atrapalhar o CSS
            bg.style.backgroundImage = '';
            bg.style.backgroundSize = '';
            bg.style.backgroundPosition = '';
            
            bg.className = `bg-level-${levelId}`;
            
            // Apenas a Fase 2 usa imagem nas texturas, as outras usam CSS Pixel Art
            if (levelId == 2) {
                bg.style.backgroundImage = `url('./texturas/bg_2.png')`;
                bg.style.backgroundSize = 'cover';
                bg.style.backgroundPosition = 'center';
            }
        }
    }

    loop(timestamp) {
        const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1); // Cap dt to avoid huge jumps
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        this.input.update();

        // Handle Virtual Keyboard if visible
        if (this.kbVisible) {
            this.updateVirtualKeyboard(dt);
            return; // KB takes full focus
        }

        // Handle Menu Navigation if overlay is visible
        this.updateMenuNavigation(dt);

        if (this.state !== 'PLAYING') return;
        
        if (this.player) {
            this.player.update(dt, this);
        }
        
        if (this.world) {
            this.world.update(dt);
        }
        
        this.camera.update();
        
        // Update Parallax Background Variables
        const bg = document.getElementById('game-bg');
        if (bg && this.state === 'PLAYING') {
            const camX = this.camera.x;
            bg.style.setProperty('--scroll-sky', `-${camX * 0.1}px`);
            bg.style.setProperty('--scroll-clouds', `-${camX * 0.2 + (this.lastTime * 0.02)}px`);
            bg.style.setProperty('--scroll-trees', `-${camX * 0.5}px`);
            bg.style.setProperty('--scroll-ground', `-${camX * 1.0}px`);
        }
        
        // UI Updates
        if (this.player) {
            document.querySelector('#stat-lives .value').innerText = this.player.lives;
            document.querySelector('#stat-score .value').innerText = String(this.player.score).padStart(6, '0');
            
            // Trash count (how many slots are full)
            const totalItems = this.player.inventory.reduce((sum, slot) => sum + slot.count, 0);
            document.querySelector('#stat-trash .value').innerText = `${totalItems}`;

            // Inventory Bar Update
            const invBar = document.getElementById('inventory-bar');
            invBar.innerHTML = this.player.inventory.map((slot, index) => {
                const isSelected = this.player.selectedSlot === index;
                const itemClass = slot.type ? `item-${slot.type}` : '';
                const imagePath = slot.type ? `./texturas/trash_${slot.type}.png` : '';
                return `
                    <div class="inventory-slot ${isSelected ? 'selected' : ''} ${itemClass}">
                        <span class="slot-number">${index + 1}</span>
                        ${slot.type ? `
                            <img src="${imagePath}" class="item-texture" onerror="this.style.display='none'">
                            <span class="slot-count">x${slot.count}</span>
                        ` : ''}
                    </div>
                `;
            }).join('');
        }

        if (this.input.pause) {
            this.setState('PAUSED');
        }

        // Update message timer
        if (this.messageTimer > 0) {
            this.messageTimer -= dt;
        }
    }

    showMessage(text, color = 'white') {
        this.message = text;
        this.messageColor = color;
        this.messageTimer = 3.0; // Show for 3 seconds
    }

    updateMenuNavigation(dt) {
        const menuStates = ['MENU', 'CHAR_SELECT', 'LEVEL_SELECT', 'GAMEOVER', 'VICTORY', 'RANKING', 'PAUSED', 'LOGIN', 'REGISTER', 'SETTINGS'];
        if (!menuStates.includes(this.state)) return;

        const container = (this.state === 'PAUSED') ? document.getElementById('pause-menu') : document.getElementById('screen-overlay');
        if (!container || container.classList.contains('hidden')) return;

        // Find all focusable elements (buttons and inputs)
        const elements = Array.from(container.querySelectorAll('button:not([disabled]), input'));
        if (elements.length === 0) return;

        // Input Cooldown to prevent rapid scrolling
        if (this.menuCooldown > 0) {
            this.menuCooldown -= dt;
        }

        const v = this.input.vertical;
        const h = this.input.horizontal;

        // Detect Grid Layout (Char, Level, and Settings rows often have 2 columns/buttons)
        let cols = 1;
        if (container.querySelector('.char-grid') || container.querySelector('.level-grid') || container.querySelector('.settings-list')) {
            cols = 2;
        }

        if (this.menuCooldown <= 0) {
            if (v !== 0 || h !== 0) {
                // Determine direction
                if (h !== 0) {
                    this.menuIndex += h;
                } else if (v !== 0) {
                    this.menuIndex += v * cols;
                }

                // Wrap around
                if (this.menuIndex < 0) this.menuIndex = elements.length - 1;
                if (this.menuIndex >= elements.length) this.menuIndex = 0;

                this.menuCooldown = 0.2; // 200ms cooldown
            }
        }

        // Apply visual selection
        elements.forEach((el, i) => {
            if (i === this.menuIndex) el.classList.add('selected');
            else el.classList.remove('selected');
        });

        // Confirm (A Button / Enter)
        if (this.input.confirm) {
            const selectedEl = elements[this.menuIndex];
            if (selectedEl) {
                // Only show virtual keyboard if it's a GAMEPAD confirm (GP_0)
                // If it's a keyboard ENTER, let the user type normally
                const isGamepad = this.input.gamepad !== null && navigator.getGamepads()[this.input.gamepad]?.buttons[0].pressed;
                
                if (selectedEl.tagName === 'INPUT') {
                    if (isGamepad) {
                        this.showVirtualKeyboard(selectedEl);
                    } else {
                        selectedEl.focus();
                    }
                } else {
                    selectedEl.click();
                }
                this.input.clear();
            }
        }
    }

    showVirtualKeyboard(input, resetPos = true) {
        this.focusedInput = input;
        this.kbVisible = true;
        if (resetPos) {
            this.kbRow = 0;
            this.kbCol = 0;
        }
        const kbDiv = document.getElementById('virtual-keyboard');
        const kbContent = document.getElementById('kb-content');
        
        kbDiv.classList.add('active');
        
        // Render keys
        kbContent.innerHTML = `
            <div style="color: var(--accent); font-family: 'Press Start 2P', cursive; font-size: 0.6rem; margin-bottom: 15px; text-align: center;">
                [X] APAGAR | [Y] ESPAÇO | [LS] ${this.kbLowercase ? 'MAIÚSCULO' : 'MINÚSCULO'} | [START] PRONTO
            </div>
            ${this.kbLayout.map((row, rIdx) => `
                <div class="kb-row">
                    ${row.map((key, kIdx) => {
                        const flatIdx = this.getFlatKbIdx(rIdx, kIdx);
                        let cls = 'kb-key';
                        if (key === 'BACKSPACE' || key === 'DONE') cls += ' wide';
                        if (key === 'SPACE') cls += ' extra-wide';
                        
                        let displayKey = key;
                        if (key.length === 1 && this.kbLowercase) displayKey = key.toLowerCase();
                        if (key === 'BACKSPACE') displayKey = '⌫';

                        return `<div class="${cls}" data-key="${key}" id="kb-key-${flatIdx}">${displayKey}</div>`;
                    }).join('')}
                </div>
            `).join('')}
        `;
    }

    getFlatKbIdx(r, k) {
        let idx = 0;
        for (let i = 0; i < r; i++) idx += this.kbLayout[i].length;
        return idx + k;
    }

    updateVirtualKeyboard(dt) {
        if (this.menuCooldown > 0) {
            this.menuCooldown -= dt;
        }

        const v = this.input.vertical;
        const h = this.input.horizontal;

        if (this.menuCooldown <= 0 && (v !== 0 || h !== 0)) {
            if (v !== 0) {
                this.kbRow += v;
                if (this.kbRow < 0) this.kbRow = this.kbLayout.length - 1;
                if (this.kbRow >= this.kbLayout.length) this.kbRow = 0;
                // Clamp column to new row length
                const rowLen = this.kbLayout[this.kbRow].length;
                if (this.kbCol >= rowLen) this.kbCol = rowLen - 1;
            }
            if (h !== 0) {
                this.kbCol += h;
                const rowLen = this.kbLayout[this.kbRow].length;
                if (this.kbCol < 0) this.kbCol = rowLen - 1;
                if (this.kbCol >= rowLen) this.kbCol = 0;
            }

            this.menuCooldown = 0.15;
        }

        // Highlight
        document.querySelectorAll('.kb-key').forEach((key, i) => {
            if (i === this.getFlatKbIdx(this.kbRow, this.kbCol)) key.classList.add('selected');
            else key.classList.remove('selected');
        });

        // Select Key (A / Enter)
        if (this.input.confirm) {
            this.handleKeyAction(this.kbLayout[this.kbRow][this.kbCol]);
            this.input.clear();
        }

        // Shortcuts
        if (this.input.interact) { // X
            this.handleKeyAction('BACKSPACE');
            this.input.clear();
        }
        if (this.input.deposit) { // Y
            this.handleKeyAction('SPACE');
            this.input.clear();
        }
        if (this.input.pause) { // Start
            this.handleKeyAction('DONE');
            this.input.clear();
        }

        // Toggle Case (LS)
        if (this.input.stickClick) {
            this.kbLowercase = !this.kbLowercase;
            this.showVirtualKeyboard(this.focusedInput, false); // Keep current row/col
            this.input.clear();
        }
    }

    handleKeyAction(key) {
        if (key === 'DONE') {
            this.kbVisible = false;
            document.getElementById('virtual-keyboard').classList.remove('active');
        } else if (key === 'BACKSPACE') {
            this.focusedInput.value = this.focusedInput.value.slice(0, -1);
        } else if (key === 'SPACE') {
            this.focusedInput.value += ' ';
        } else {
            let char = key;
            if (char.length === 1 && this.kbLowercase) char = char.toLowerCase();
            this.focusedInput.value += char;
        }
    }

    getItemEmoji(type) {
        const emojis = { glass: '🍶', paper: '📄', plastic: '🥤', metal: '🥫' };
        return emojis[type] || '❓';
    }

    async saveHealth() {
        if (!this.user) return;
        
        try {
            await fetch('/api/save-health', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    current_lives: this.persistentLives
                })
            });
            console.log("Health saved to SQL");
        } catch (e) {
            console.error("Failed to save health:", e);
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        if (this.state === 'PLAYING') {
            this.ctx.save();
            this.camera.apply(this.ctx);
            
            // Draw Level
            if (this.world) {
                this.world.draw(this.ctx, this.assets, this.camera);
            }
            
            // Draw Player
            if (this.player) {
                this.player.draw(this.ctx, this.assets);
            }
            
            this.ctx.restore();

            // Draw On-Screen Message
            if (this.messageTimer > 0) {
                this.ctx.save();
                this.ctx.font = 'bold 24px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                this.ctx.fillRect(this.width / 2 - 300, 50, 600, 40);
                this.ctx.fillStyle = this.messageColor;
                this.ctx.strokeStyle = 'black';
                this.ctx.lineWidth = 2;
                this.ctx.strokeText(this.message, this.width / 2, 80);
                this.ctx.fillText(this.message, this.width / 2, 80);
                this.ctx.restore();
            }
        }
    }
}

// Global game instance
window.game = new Game();
