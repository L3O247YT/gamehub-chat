const socket = io();

// notifications
if ('Notification' in window) {
  Notification.requestPermission();
}

// device detection
function getDeviceName() {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('mobile')) return 'Phone';
  if (ua.includes('tablet')) return 'Tablet';
  return 'PC';
}

// username from login
const baseUser = localStorage.getItem('loggedUser') || 'Guest';
const device = getDeviceName();
const username = `${baseUser}-${device}`;

socket.emit('join', username);

// elements
const messagesDiv = document.getElementById('messages');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendChatBtn');

sendBtn.onclick = sendMessage;
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') sendMessage();
});

// Send message function
function sendMessage() {
  const msg = chatInput.value.trim();
  if (!msg) return;

  const lowerMsg = msg.toLowerCase();

  // Local commands first
  if (lowerMsg === '/konami') {
    showKonamiEasterEgg();
    chatInput.value = '';
    return;
  }

  if (lowerMsg.startsWith('/open ')) {
    const url = msg.slice(6).trim();
    openURL(url);
    chatInput.value = '';
    return;
  }

  // Otherwise send normal chat message
  socket.emit('chat message', msg);
  chatInput.value = '';
}

// Normal messages from server
socket.on('chat message', data => {
  addMessage(`[${data.time}] <b>${data.user}:</b> ${data.text}`);
  notifyIfClosed(data.user, data.text);
});

// Whispers
socket.on('whisper', data => {
  const prefix = data.self ? '(to whisper)' : '(whisper)';
  addMessage(
    `<span style="color:#b36bff">[${data.time}] ${prefix} <b>${data.from}:</b> ${data.text}</span>`
  );
});

// System messages
socket.on('system', msg => {
  addMessage(`<i style="color:#aaa">${msg}</i>`);
});

// Add message to chat window
function addMessage(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  div.style.padding = '6px';
  div.style.borderBottom = '1px solid #333';
  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Notifications if chat closed
function notifyIfClosed(user, msg) {
  const chat = document.getElementById('chatScreen');
  if (chat && chat.style.display === 'block') return;

  if (Notification.permission === 'granted') {
    new Notification(user, { body: msg });
  }
}

// === KONAMI EASTER EGG ===
function showKonamiEasterEgg() {
  addMessage('<span style="color:yellow"><b>🎉 Konami Code Activated! 🎉</b></span>');
  addMessage('<span style="color:yellow">You Found The Easter Egg!</span>');
}

// === OPEN URL COMMAND ===
function openURL(url) {
  if (!url) return;

  let finalURL = url;
  if (!/^https?:\/\//i.test(url)) {
    finalURL = 'https://' + url;
  }

  window.open(finalURL, '_blank');
  addMessage(`<i style="color:#ffa500">Opened URL: ${finalURL}</i>`);
}

// === DIGITAL CLOCK (top-right corner) ===
function updateGamehubClock() {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2,'0');
  const minutes = now.getMinutes().toString().padStart(2,'0');
  const seconds = now.getSeconds().toString().padStart(2,'0');
  const timeString = `${hours}:${minutes}:${seconds}`;
  
  const clockDiv = document.getElementById('gamehubClock');
  if(clockDiv) clockDiv.innerText = timeString;
}

setInterval(updateGamehubClock, 1000);
updateGamehubClock();
