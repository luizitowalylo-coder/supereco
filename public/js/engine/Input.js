/**
 * SuperEco - Input Manager
 * Handles keyboard events and state.
 */

class Input {
    constructor() {
        this.keys = new Set();
        this.justPressed = new Set();
        
        // Gamepad State
        this.gamepad = null;
        this.prevButtons = [];

        window.addEventListener('keydown', (e) => {
            if (!this.keys.has(e.code)) {
                this.justPressed.add(e.code);
            }
            this.keys.add(e.code);
            
            if (['ArrowUp', 'ArrowDown', 'Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });

        window.addEventListener("gamepadconnected", (e) => {
            console.log("Gamepad connected:", e.gamepad.id);
            this.gamepad = e.gamepad.index;
        });
    }

    update() {
        if (this.gamepad !== null) {
            const gp = navigator.getGamepads()[this.gamepad];
            if (gp) {
                // Check just pressed buttons
                gp.buttons.forEach((btn, i) => {
                    if (btn.pressed && (!this.prevButtons[i])) {
                        this.justPressed.add('GP_' + i);
                    }
                    this.prevButtons[i] = btn.pressed;
                });
            }
        }
    }

    isDown(code) {
        if (this.keys.has(code)) return true;
        
        // Gamepad checks
        if (this.gamepad !== null) {
            const gp = navigator.getGamepads()[this.gamepad];
            if (gp) {
                if (code === 'GP_LEFT' && (gp.axes[0] < -0.3 || gp.buttons[14].pressed)) return true;
                if (code === 'GP_RIGHT' && (gp.axes[0] > 0.3 || gp.buttons[15].pressed)) return true;
            }
        }
        return false;
    }

    isPressed(code) {
        if (this.justPressed.has(code)) {
            this.justPressed.delete(code);
            return true;
        }
        return false;
    }

    get horizontal() {
        if (this.isDown('ArrowLeft') || this.isDown('KeyA') || this.isDown('GP_LEFT')) return -1;
        if (this.isDown('ArrowRight') || this.isDown('KeyD') || this.isDown('GP_RIGHT')) return 1;
        return 0;
    }

    get vertical() {
        if (this.isDown('ArrowUp') || this.isDown('KeyW') || (this.gamepad !== null && (navigator.getGamepads()[this.gamepad].axes[1] < -0.3 || navigator.getGamepads()[this.gamepad].buttons[12].pressed))) return -1;
        if (this.isDown('ArrowDown') || this.isDown('KeyS') || (this.gamepad !== null && (navigator.getGamepads()[this.gamepad].axes[1] > 0.3 || navigator.getGamepads()[this.gamepad].buttons[13].pressed))) return 1;
        return 0;
    }

    get jump() {
        return this.isPressed('ArrowUp') || this.isPressed('KeyW') || this.isPressed('KeyZ') || this.isPressed('GP_0'); // Button A
    }

    get attack() {
        return this.isPressed('Space') || this.isPressed('GP_7'); // RT (Right Trigger)
    }

    get interact() {
        return this.isPressed('KeyF') || this.isPressed('GP_2'); // Button X (Collect)
    }

    get deposit() {
        return this.isPressed('KeyR') || this.isPressed('GP_3'); // Button Y (Deposit)
    }

    get prevSlot() {
        return this.isPressed('KeyQ') || this.isPressed('GP_4'); // LB
    }

    get nextSlot() {
        return this.isPressed('KeyE') || this.isPressed('GP_5'); // RB
    }

    get confirm() {
        return this.isPressed('Enter') || this.isPressed('GP_0');
    }

    get pause() {
        return this.isPressed('Escape') || this.isPressed('GP_9'); // Start
    }

    get stickClick() {
        return this.isPressed('GP_10'); // L3 (Left Stick Click)
    }

    clear() {
        this.justPressed.clear();
    }
}
