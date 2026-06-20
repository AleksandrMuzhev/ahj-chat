[![Build and Deploy](https://github.com/AleksandrMuzhev/ahj-chat/actions/workflows/web.yml/badge.svg)](https://github.com/AleksandrMuzhev/ahj-chat/actions/workflows/web.yml)

# Чат на WebSockets

Real-time чат с использованием WebSockets. Фронтенд на чистом JS, бэкенд на Node.js + ws.

## Функциональность

- Регистрация с выбором никнейма
- Отправка и получение сообщений в реальном времени
- Список онлайн-пользователей
- Системные уведомления о подключении/отключении
- Автоматическое переподключение при обрыве соединения
- Собственные сообщения выделяются цветом

## Локальный запуск

### 1. Клонирование репозитория
```bash
git clone https://github.com/AleksandrMuzhev/ahj-chat.git
cd ahj-chat
```

### 2. Запуск бэкенда (WebSocket сервер)
```bash
cd backend
npm install
npm start
# Сервер запустится на ws://localhost:3000
```

### 3. Запуск фронтенда (в новом терминале)
```bash
cd frontend 
npm install
npm start
# Приложение откроется на http://localhost:9000
```

### 4. Открыть в браузере
Перейдите на `http://localhost:9000`, введите никнейм и начните общение!

## Структура проекта

```
ahj-chat/
├── frontend/          # Фронтенд (деплой на GitHub Pages)
│   ├── src/
│   ├── webpack.config.js
│   └── package.json
├── backend/           # Бэкенд (WebSocket сервер)
│   ├── server.js
│   └── package.json
├── .github/workflows/ # CI/CD
└── README.md
```

## Деплой

- **Фронтенд**: автоматически деплоится на GitHub Pages при пуше в ветку `main`
- **Бэкенд**: разворачивается на Render (для production)

## Ссылки

- [GitHub Pages](https://AleksandrMuzhev.github.io/ahj-chat/)