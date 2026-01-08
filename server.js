const express = require('express');
const http = require('http');
const fs = require('fs');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

app.use(express.static('public'));

const users = {}; // socket.id -> username
const CHATLOG_FILE = 'chatlog.json';

// ---- TIME WITH DAY + DATE ----
function fullTimeNow() {
  const now = new Date();
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return `${days[now.getDay()]} ${now.getDate()}-${months[now.getMonth()]}-${now.getFullYear()} ` +
         `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`;
}

// ---- SAVE TO chatlog.json ----
function saveToChatLog(messageData) {
  let logs = [];

  if (fs.existsSync(CHATLOG_FILE)) {
    try {
      logs = JSON.parse(fs.readFileSync(CHATLOG_FILE, 'utf8'));
    } catch {
      logs = [];
    }
  }

  logs.push(messageData);

  fs.writeFileSync(CHATLOG_FILE, JSON.stringify(logs, null, 2));
}

// ---- SOCKET.IO ----
io.on('connection', socket => {

  socket.on('join', username => {
    users[socket.id] = username;
    socket.broadcast.emit('system', `${username} joined the chat`);
  });

  socket.on('chat message', msg => {
    const user = users[socket.id] || 'Guest';

    // ----- WHISPER COMMAND -----
    if (msg.startsWith('/whisper ') || msg.startsWith('/w ')) {
      const parts = msg.split(' ');
      const targetName = parts[1];
      const text = parts.slice(2).join(' ');

      if (!targetName || !text) {
        socket.emit('system', 'Usage: /whisper username message');
        return;
      }

      const targetSocketId = Object.keys(users)
        .find(id => users[id].toLowerCase() === targetName.toLowerCase());

      if (!targetSocketId) {
        socket.emit('system', `User "${targetName}" not found`);
        return;
      }

      const payload = {
        from: user,
        text,
        time: fullTimeNow()
      };

      io.to(targetSocketId).emit('whisper', payload);
      socket.emit('whisper', { ...payload, self: true });

      // save whisper
      saveToChatLog({
        user: `(whisper) ${user}`,
        text: `to ${targetName}: ${text}`,
        time: payload.time
      });

      return;
    }

    // ----- NORMAL MESSAGE -----
    const messageData = {
      user,
      text: msg,
      time: fullTimeNow()
    };

    io.emit('chat message', messageData);
    saveToChatLog(messageData);
  });

  socket.on('disconnect', () => {
    const user = users[socket.id];
    if (user) {
      socket.broadcast.emit('system', `${user} left the chat`);
      delete users[socket.id];
    }
  });
});

// ---- START SERVER ----
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
