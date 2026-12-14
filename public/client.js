/* =========================================================
   WK8 — Realtime Chat (client)
   Client-side .emit() calls satisfy the assignment requirement:
     socket.emit("user join", { name })
     socket.emit("chat message", { text })
     socket.emit("typing", true / false)
   ========================================================= */

const socket = io();

// ---------- DOM ----------
const modal      = document.getElementById("modal");
const joinForm   = document.getElementById("joinForm");
const nameInput  = document.getElementById("nameInput");
const joinError  = document.getElementById("joinError");

const form       = document.getElementById("form");
const input      = document.getElementById("input");
const sendBtn    = document.getElementById("sendBtn");
const messages   = document.getElementById("messages");
const typingHint = document.getElementById("typingHint");
const userListEl = document.getElementById("userList");
const onlineCount= document.getElementById("onlineCount");
const statusDot  = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const clearBtn   = document.getElementById("clearBtn");

// ---------- State ----------
let myName = "";
let myId = "";
let joined = false;
let typingTimer = null;
const typingUsers = new Set();

// ---------- Helpers ----------
const initials = (name) =>
  name.trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

function timeLabel(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function avatarEl(name, color) {
  const el = document.createElement("div");
  el.className = "avatar";
  el.style.background = color || "#8b98a9";
  el.textContent = initials(name || "?");
  return el;
}

function scrollToBottom() {
  messages.scrollTop = messages.scrollHeight;
}

function setStatus(state, text) {
  statusDot.className = "dot" + (state ? " " + state : "");
  statusText.textContent = text;
}

function renderTyping() {
  const names = Array.from(typingUsers);
  if (!names.length) {
    typingHint.classList.remove("show");
    typingHint.textContent = "";
    return;
  }
  const label =
    names.length === 1
      ? `${names[0]} is typing…`
      : names.length === 2
      ? `${names[0]} and ${names[1]} are typing…`
      : `${names.length} people are typing…`;
  typingHint.textContent = label;
  typingHint.classList.add("show");
}

function renderUsers(users) {
  userListEl.innerHTML = "";
  onlineCount.textContent = users.length;

  users.forEach((u) => {
    const li = document.createElement("li");
    li.appendChild(avatarEl(u.name, u.color));

    const span = document.createElement("span");
    span.textContent = u.name;
    li.appendChild(span);

    if (u.id === myId) {
      const me = document.createElement("span");
      me.className = "me";
      me.textContent = "you";
      li.appendChild(me);
    }
    userListEl.appendChild(li);
  });
}

function addMessage(msg) {
  const wrap = document.createElement("div");
  wrap.className = "msg" + (msg.name === myName ? " mine" : "");

  wrap.appendChild(avatarEl(msg.name, msg.color));

  const bubbleWrap = document.createElement("div");
  bubbleWrap.className = "bubble-wrap";

  const meta = document.createElement("div");
  meta.className = "meta";
  const nameEl = document.createElement("span");
  nameEl.className = "name";
  nameEl.textContent = msg.name;
  const timeEl = document.createElement("span");
  timeEl.textContent = timeLabel(msg.time);
  meta.append(nameEl, timeEl);

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = msg.text;

  bubbleWrap.append(meta, bubble);
  wrap.appendChild(bubbleWrap);
  messages.appendChild(wrap);
  scrollToBottom();
}

function addNotice(text) {
  const el = document.createElement("div");
  el.className = "notice";
  el.textContent = text;
  messages.appendChild(el);
  scrollToBottom();
}

// ---------- Join flow ----------
joinForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    joinError.textContent = "Please enter a name to continue.";
    return;
  }
  myName = name;
  joined = true;

  // CLIENT -> SERVER emit #1
  // (if the socket is still connecting, the "connect" handler below sends it instead)
  if (socket.connected) socket.emit("user join", { name });

  modal.classList.add("hidden");
  input.disabled = false;
  sendBtn.disabled = false;
  input.focus();
});

// ---------- Send message ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  // CLIENT -> SERVER emit #2
  socket.emit("chat message", { text });

  // stop typing indicator once sent
  socket.emit("typing", false);
  clearTimeout(typingTimer);

  input.value = "";
  input.focus();
});

// ---------- Typing indicator ----------
input.addEventListener("input", () => {
  socket.emit("typing", true);
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => socket.emit("typing", false), 1200);
});

// ---------- Clear view (local only) ----------
clearBtn.addEventListener("click", () => {
  messages.innerHTML = "";
  addNotice("Your local view was cleared — other tabs are unaffected.");
});

// ---------- Server -> client events ----------
socket.on("connect", () => {
  myId = socket.id;
  setStatus("online", "Connected · realtime");
  // announce ourselves once connected, and re-announce after a reconnect
  if (joined) socket.emit("user join", { name: myName });
});

socket.on("disconnect", () => {
  setStatus("offline", "Disconnected — trying to reconnect…");
  input.disabled = true;
  sendBtn.disabled = true;
});

socket.on("chat message", addMessage);

socket.on("system notice", (data) => addNotice(data.text));

socket.on("online users", renderUsers);

socket.on("typing", ({ name, isTyping }) => {
  if (name === myName) return;
  if (isTyping) typingUsers.add(name);
  else typingUsers.delete(name);
  renderTyping();
});

// ---------- Welcome ----------
setStatus("", "Connecting…");

/* Optional shortcut for testing two tabs:
   http://localhost:3000/?name=Alice   -> joins automatically as Alice */
(function autoJoinFromUrl() {
  const preset = new URLSearchParams(location.search).get("name");
  if (preset) {
    nameInput.value = preset;
    joinForm.requestSubmit();
  } else {
    setTimeout(() => nameInput.focus(), 300);
  }
})();
