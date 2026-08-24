const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const rooms = new Map();

app.use(express.static("public"));

function id() {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

function broadcast(room, message, except) {
  for (const client of room.clients) {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  }
}

wss.on("connection", (ws) => {
  ws.userId = id();

  ws.on("message", raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === "join") {
      const roomId = String(msg.room || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
      if (!roomId) return;

      if (!rooms.has(roomId)) rooms.set(roomId, { clients: new Set() });
      const room = rooms.get(roomId);

      ws.room = roomId;
      ws.name = String(msg.name || "Convidado").slice(0, 24);
      room.clients.add(ws);

      ws.send(JSON.stringify({
        type: "joined",
        id: ws.userId,
        room: roomId,
        owner: room.clients.size === 1
      }));

      broadcast(room, { type: "user-joined", id: ws.userId, name: ws.name }, ws);
    }

    if (msg.type === "signal" && ws.room) {
      const room = rooms.get(ws.room);
      if (!room) return;
      for (const client of room.clients) {
        if (client.userId === msg.to && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ type: "signal", from: ws.userId, data: msg.data }));
        }
      }
    }

    if (msg.type === "chat" && ws.room) {
      const room = rooms.get(ws.room);
      if (room) broadcast(room, {
        type: "chat",
        id: ws.userId,
        name: ws.name,
        text: String(msg.text || "").slice(0, 500)
      });
    }
  });

  ws.on("close", () => {
    if (!ws.room) return;
    const room = rooms.get(ws.room);
    if (!room) return;
    room.clients.delete(ws);
    broadcast(room, { type: "user-left", id: ws.userId });
    if (!room.clients.size) rooms.delete(ws.room);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`4NBU Play rodando em http://localhost:${PORT}`));
