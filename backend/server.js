import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: 3000 });

const clients = new Map();
const users = new Map();
let nextId = 1;

wss.on('connection', (ws) => {
  const id = String(nextId++);
  clients.set(id, ws);
  console.log(`Client ${id} connected`);

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      console.log('Received:', data);

      if (data.type === 'register') {
        const name = data.name.trim();

        const nameExists = Array.from(users.values()).some(u => u.name === name);
        if (nameExists) {
          ws.send(JSON.stringify({
            type: 'registration_error',
            message: 'Никнейм уже занят'
          }));
          return;
        }

        users.set(id, { id, name });
        ws.send(JSON.stringify({
          type: 'registration_success',
          user: { id, name }
        }));

        broadcast({
          type: 'user_joined',
          user: { id, name }
        });

        broadcastUserList();
        return;
      }

      if (data.type === 'send' && data.message) {
        const user = users.get(id);
        if (user) {
          broadcast({
            type: 'message',
            user: { id: user.id, name: user.name },
            message: data.message,
            timestamp: new Date().toISOString()
          });
        }
      }
    } catch (e) {
      console.error('Error processing message:', e);
    }
  });

  ws.on('close', () => {
    const user = users.get(id);
    if (user) {
      users.delete(id);
      broadcast({
        type: 'user_left',
        userId: id
      });
      broadcastUserList();
      console.log(`User ${user.name} (${id}) disconnected`);
    }
    clients.delete(id);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

function broadcast(data) {
  const message = JSON.stringify(data);
  for (const [id, ws] of clients) {
    if (ws.readyState === 1) { // OPEN
      ws.send(message);
    }
  }
}

function broadcastUserList() {
  const userList = Array.from(users.values());
  broadcast({
    type: 'user_list',
    users: userList
  });
}

console.log('Chat WebSocket server running on ws://localhost:3000');