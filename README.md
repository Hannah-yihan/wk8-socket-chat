# WK8 — Realtime Chat App

Week 8 homework: a Node + Express + Socket.io chat app with live data sharing between two browser tabs.

---

## How the assignment requirements are met

| Requirement | Where it lives |
|---|---|
| Node + Express app | `server.js` (`express()` + `http.createServer`) |
| Includes Socket.io | `server.js` (`new Server(server)`), `public/index.html` (`/socket.io/socket.io.js`) |
| At least one server-side `.emit()` | `server.js` → `io.emit("chat message", …)`, plus `io.emit("online users", …)`, `io.emit("system notice", …)` |
| At least one client-side `.emit()` | `public/client.js` → `socket.emit("user join")`, `socket.emit("chat message")`, `socket.emit("typing")` |
| Two tabs share data in realtime | Server broadcasts every message to **all** connected sockets, so both tabs update instantly |

---

## Project structure

```
WK8/
├── package.json
├── server.js            # Express server + Socket.io event handling
├── README.md
└── public/
    ├── index.html       # Chat UI (English)
    ├── style.css        # Dark theme styling
    └── client.js        # Socket.io client logic
```

---

## Run it locally

```bash
cd WK8
npm install
npm start
```

Then open <http://localhost:3000> in **two browser tabs**, join with two different names, and type in either one — both tabs update in realtime.

`npm start` uses `process.env.PORT || 3000`, so the same command works on Railway.

---

## Deploy to Railway

1. Push this folder to a GitHub repo (or run `railway init` inside the folder).
2. In Railway: **New Project → Deploy from GitHub repo** → pick the repo.
3. Railway auto-detects Node and runs `npm install` + `npm start`.
4. Open **Settings → Networking → Generate Domain** to get a public URL.
5. Paste that URL into the Weekly Homework Notion page.

No environment variables are required; Railway injects `PORT` automatically.

---

## Socket.io event reference

**Client → Server**

| Event | Payload | Purpose |
|---|---|---|
| `user join` | `{ name }` | Register the display name and color |
| `chat message` | `{ text }` | Send a new message |
| `typing` | `true` / `false` | Typing indicator |

**Server → Client**

| Event | Payload | Purpose |
|---|---|---|
| `chat message` | `{ id, name, color, text, time }` | Broadcast a new message to everyone |
| `online users` | `[{ id, name, color }]` | Refresh the online user list |
| `system notice` | `{ text, type }` | Join / leave announcements |
| `typing` | `{ name, isTyping }` | Show who is typing |

---

## Features

- Join screen with display name
- Real-time message broadcast across every open tab
- Live online-user list with the current user marked "you"
- Typing indicator
- Auto reconnect with status pill (connected / reconnecting)
- "Clear view" button (local only, does not affect other tabs)
- Responsive layout for narrow windows
- `/health` endpoint for deployment checks
