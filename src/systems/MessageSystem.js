export class MessageSystem {
    constructor() {
        this.isVisible = false;
        this.container = null;
        this.textElement = null;
        this.onClose = null;

        this.initUI();
    }

    initUI() {
        // Create container for the message window
        this.container = document.createElement('div');
        this.container.id = 'message-window';

        // CSS specific to message window
        // Retro RPG style: dark blue/black background, white border, monospaced font
        this.container.style.cssText = `
            position: absolute;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
            width: 80%;
            max-width: 800px;
            height: auto;
            min-height: 120px;
            background-color: rgba(255, 255, 255, 0.95);
            border: 4px solid #5d4037;
            border-radius: 16px;
            color: #5d4037;
            font-family: 'M PLUS Rounded 1c', sans-serif;
            font-weight: bold;
            font-size: 24px;
            padding: 24px 32px;
            box-sizing: border-box;
            display: none; /* Hidden by default */
            z-index: 2000; /* On top of everything */
            box-shadow: 0 10px 25px rgba(0,0,0,0.2);
            line-height: 1.6;
            letter-spacing: 0.05em;
        `;

        this.textElement = document.createElement('div');
        this.container.appendChild(this.textElement);

        document.body.appendChild(this.container);
    }

    show(text, onClose = null, options = {}) {
        this.textElement.innerText = text;
        this.container.style.display = 'block';
        this.isVisible = true;
        this.timer = 0; // 表示経過時間をリセット
        this.onClose = onClose; // コールバックを保存
        this.suppressCloseSound = !!options.suppressCloseSound;
    }

    update(deltaTime) {
        if (this.isVisible) {
            this.timer += deltaTime;
        }
    }

    canClose() {
        return this.isVisible && this.timer > 0.2; // 0.2秒経過しないと閉じられない
    }

    hide() {
        this.container.style.display = 'none';
        this.isVisible = false;

        // コールバックがあれば実行
        if (this.onClose) {
            this.onClose();
            this.onClose = null;
        }
    }
}
