// server.js (NodeJS WebSocket server for LAN multiplayer)
// Requires 'ws': run `npm install ws`

const WebSocket = require('ws');
// Use the environment variable PORT provided by Render, or fallback to 8080 for local development
const PORT = process.env.PORT || 8080; 
const wss = new WebSocket.Server({ port: PORT });

let nextId = 1;
const clients = new Map();
const playersState = new Map();

console.log(`Bob Busters WebSocket server running on port ${PORT}`);

wss.on('connection', ws => {
  const id = nextId++;
  clients.set(ws, id);
  playersState.set(id, null);

  ws.send(JSON.stringify({ type: 'welcome', id }));

  console.log(`Player ${id} connected`);

  ws.on('message', msg => {
    let data;
    try {
      data = JSON.parse(msg);
    } catch { return; }

    if (data.type === 'join') {
      playersState.set(id, data);
      broadcastPlayerStates();
    } else if (data.type === 'playerUpdate') {
      if (data.data) {
        playersState.set(id, data.data);
        broadcastPlayerStates();
      }
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    playersState.delete(id);
    broadcast({ type:'playerLeft', id });
    console.log(`Player ${id} disconnected`);
  });

  ws.on('error', () => {}); // ignore
});

function broadcast(msgObj) {
  const msg = JSON.stringify(msgObj);
  for(const ws of clients.keys()) {
    if(ws.readyState === WebSocket.OPEN) ws.send(msg);
  }
}

function broadcastPlayerStates() {
  for (const [ws, id] of clients.entries()) {
    if(ws.readyState === WebSocket.OPEN){
      for (const [pid, state] of playersState.entries()) {
        if(pid !== id && state){
          ws.send(JSON.stringify({ type:'playerUpdate', id: pid, data: state }));
        }
      }
    }
  }
}
