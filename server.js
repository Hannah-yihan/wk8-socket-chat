/**
 * WK8 — Realtime Chat App
 * Node + Express + Socket.io
 *
 * Server-side broadcasts:
 *   - "chat message"   -> a new message from any client is pushed to every tab
 *   - "system notice"  -> join / leave events
 *   - "online users"   -> live list of connected users
 *   - "typing"         -> someone is typing
 */

const path = require("path");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Serve everything inside /public
app.use(express.static(path.join(__dirname, "public")));

// Health check (handy for Railway)
app.get("/health", (req, res) => res.json({ status: "ok", uptime: process.uptime() }));

// Track connected users: socket.id -> { name, color }
const users = new Map();

const PALETTE = [
  "#ff6b6b", "#f7b731", "#4ecdc4", "#5f27cd",
  "#45aaf2", "#fd9644", "#26de81", "#a55eea"
];

function pickColor() {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

function userList() {
  return Array.from(users.entries()).map(([id, u]) => ({ id, name: u.name, color: u.color }));
}

io.on("connection", (socket) => {
  console.log(`[connect] ${socket.id}`);

  // ---- Receive: client tells us who they are -------------------------
  socket.on("user join", (payload) => {
    const name = String((payload && payload.name) || "").trim().slice(0, 24) || "Anonymous";
    users.set(socket.id, { name, color: pickColor() });

    // emit (server -> all clients)
    io.emit("online users", userList());
    io.emit("system notice", { text: `${name} joined the chat`, type: "join" });
  });

  // ---- Receive: a chat message ---------------------------------------
  socket.on("chat message", (payload) => {
    const user = users.get(socket.id) || { name: "Anonymous", color: "#888" };
    const text = String((payload && payload.text) || "").trim().slice(0, 500);
    if (!text) return;

    const message = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      name: user.name,
      color: user.color,
      text,
      time: Date.now()
    };

    // emit (server -> all clients), so every open tab updates in realtime
    io.emit("chat message", message);
  });

  // ---- Receive: typing indicator -------------------------------------
  socket.on("typing", (isTyping) => {
    const user = users.get(socket.id);
    if (!user) return;
    socket.broadcast.emit("typing", { name: user.name, isTyping: Boolean(isTyping) });
  });

  // ---- Disconnect -----------------------------------------------------
  socket.on("disconnect", () => {
    const user = users.get(socket.id);
    users.delete(socket.id);
    console.log(`[disconnect] ${socket.id}`);
    io.emit("online users", userList());
    if (user) io.emit("system notice", { text: `${user.name} left the chat`, type: "leave" });
  });
});

server.listen(PORT, () => {
  console.log(`WK8 chat app running at http://localhost:${PORT}`);
});
