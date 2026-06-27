class Chat {
    constructor() {
        this.socket = null;
        this.currentUser = null;
        this.users = new Map();
        this.messages = [];
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectTimeout = null;
    }

    init() {
        this.showLoginModal();
    }

    showLoginModal() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'login-modal';
        modal.innerHTML = `
            <div class="modal">
                <h2>Вход в чат</h2>
                <div class="error" id="login-error"></div>
                <input type="text" id="username-input" placeholder="Введите никнейм..." maxlength="20">
                <button id="login-btn">Войти</button>
            </div>
        `;
        document.body.append(modal);

        const input = modal.querySelector('#username-input');
        const btn = modal.querySelector('#login-btn');
        const error = modal.querySelector('#login-error');

        const login = () => {
            const username = input.value.trim();
            if (!username) {
                error.textContent = 'Введите никнейм';
                return;
            }
            this.connect(username, error);
        };

        btn.addEventListener('click', login);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') login();
        });
        input.focus();
    }

    connect(username, errorElement) {
        this.currentUser = username;

        const isLocal = window.location.hostname === 'localhost';
        const wsUrl = isLocal
            ? 'ws://localhost:3000'
            : 'wss://ваш-бэкенд.onrender.com';
        this.socket = new WebSocket(wsUrl);

        this.socket.onopen = () => {
            console.log('WebSocket connected');
            this.isConnected = true;
            this.reconnectAttempts = 0;
            if (this.reconnectTimeout) {
                clearTimeout(this.reconnectTimeout);
                this.reconnectTimeout = null;
            }

            // Отправляем регистрацию
            const registerMessage = JSON.stringify({
                type: 'register',
                name: this.currentUser
            });
            console.log('Sending register:', registerMessage);
            this.socket.send(registerMessage);
        };

        this.socket.onmessage = (event) => {
            console.log('Raw message received:', event.data);
            try {
                const data = JSON.parse(event.data);
                console.log('Parsed message:', data);
                this.handleMessage(data);
            } catch (e) {
                console.error('Error parsing message:', e);
            }
        };

        this.socket.onclose = (event) => {
            console.log('WebSocket closed:', event.code, event.reason);
            this.isConnected = false;
            this.handleDisconnect();
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            if (errorElement) {
                errorElement.textContent = 'Ошибка подключения к серверу';
            }
        };
    }

    handleMessage(data) {
        switch (data.type) {
            case 'registration_success':
                this.handleRegistrationSuccess(data);
                break;
            case 'registration_error':
                this.handleRegistrationError(data);
                break;
            case 'user_list':
                this.handleUserList(data);
                break;
            case 'user_joined':
                this.handleUserJoined(data);
                break;
            case 'user_left':
                this.handleUserLeft(data);
                break;
            case 'message':
                this.handleNewMessage(data);
                break;
            default:
                console.log('Unknown message type:', data.type);
        }
    }

    handleRegistrationSuccess(data) {
        const modal = document.getElementById('login-modal');
        if (modal) modal.remove();

        this.createChatInterface();

        this.users.set(data.user.id, {
            id: data.user.id,
            name: this.currentUser,
            online: true
        });
    }

    handleRegistrationError(data) {
        const errorEl = document.getElementById('login-error');
        if (errorEl) {
            errorEl.textContent = data.message || 'Никнейм занят, выберите другой';
        }
    }

    handleUserList(data) {
        data.users.forEach(user => {
            this.users.set(user.id, {
                id: user.id,
                name: user.name,
                online: true
            });
        });
        this.updateUserList();
    }

    handleUserJoined(data) {
        this.users.set(data.user.id, {
            id: data.user.id,
            name: data.user.name,
            online: true
        });
        this.updateUserList();
        this.addSystemMessage(`${data.user.name} присоединился к чату`);
    }

    handleUserLeft(data) {
        const user = this.users.get(data.userId);
        if (user) {
            this.users.delete(data.userId);
            this.updateUserList();
            this.addSystemMessage(`${user.name} покинул чат`);
        }
    }

    handleNewMessage(data) {
        const isOwn = data.user.id === this.getCurrentUserId();
        this.addMessage(data.user.name, data.message, isOwn, data.timestamp);
    }

    getCurrentUserId() {
        for (const [id, user] of this.users) {
            if (user.name === this.currentUser && user.online) {
                return id;
            }
        }
        return null;
    }

    createChatInterface() {
        const container = document.createElement('div');
        container.className = 'chat-container active';
        container.id = 'chat-container';
        container.innerHTML = `
            <div class="users-panel">
                <h3>Участники</h3>
                <div id="users-list"></div>
            </div>
            <div class="chat-main">
                <div class="chat-header">Общий чат</div>
                <div class="messages-container" id="messages-container"></div>
                <div class="chat-input">
                    <input type="text" id="message-input" placeholder="Введите сообщение..." maxlength="500">
                    <button id="send-btn">Отправить</button>
                </div>
            </div>
        `;
        document.getElementById('app').append(container);

        const input = document.getElementById('message-input');
        const sendBtn = document.getElementById('send-btn');

        const sendMessage = () => {
            const text = input.value.trim();
            if (text && this.isConnected) {
                this.socket.send(JSON.stringify({
                    type: 'send',
                    message: text
                }));
                input.value = '';
                input.focus();
            }
        };

        sendBtn.addEventListener('click', sendMessage);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
        input.focus();
    }

    addMessage(sender, text, isOwn, timestamp) {
        const container = document.getElementById('messages-container');
        if (!container) return;

        const messageEl = document.createElement('div');
        messageEl.className = `message ${isOwn ? 'own' : ''}`;

        const time = timestamp ? new Date(timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();

        messageEl.innerHTML = `
            <div class="message-sender">${isOwn ? 'You' : sender}</div>
            <div class="message-bubble">
                <div class="message-text">${this.escapeHtml(text)}</div>
            </div>
            <div class="message-time">${time}</div>
        `;

        container.append(messageEl);
        container.scrollTop = container.scrollHeight;
    }

    addSystemMessage(text) {
        const container = document.getElementById('messages-container');
        if (!container) return;

        const msgEl = document.createElement('div');
        msgEl.className = 'system-message';
        msgEl.textContent = text;
        container.append(msgEl);
        container.scrollTop = container.scrollHeight;
    }

    updateUserList() {
        const container = document.getElementById('users-list');
        if (!container) return;

        container.innerHTML = '';
        const currentUserId = this.getCurrentUserId();

        for (const [id, user] of this.users) {
            if (!user.online) continue;

            const item = document.createElement('div');
            item.className = `user-item online${id === currentUserId ? ' current-user' : ''}`;
            item.textContent = user.name;
            container.append(item);
        }
    }

    handleDisconnect() {
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
        }

        this.reconnectAttempts++;
        if (this.reconnectAttempts <= this.maxReconnectAttempts) {
            this.addSystemMessage(`Попытка переподключения (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
            this.reconnectTimeout = setTimeout(() => {
                if (this.currentUser) {
                    this.connect(this.currentUser);
                }
            }, 3000);
        } else {
            this.addSystemMessage('Не удалось переподключиться. Обновите страницу.');
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

module.exports = Chat;