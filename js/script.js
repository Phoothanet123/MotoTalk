const form = document.getElementById("chatForm");
const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const conversation = document.getElementById("conversation");
const chatHistory = [];

function appendMessage(role, text, extraClass = "") {
  welcome.hidden = true;
  const row = document.createElement("div");
  row.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  if (role === "user") {
    avatar.textContent = "YOU";
  } else {
    avatar.classList.add("bot-avatar");
    const mascot = document.createElement("img");
    mascot.src = "/assets/mech-x-mascot.webp";
    mascot.alt = "MECH-X";
    avatar.appendChild(mascot);
  }
  const bubble = document.createElement("div");
  bubble.className = `bubble ${extraClass}`;
  bubble.textContent = text;
  row.append(avatar, bubble);
  messages.appendChild(row);
  row.scrollIntoView({ behavior: "smooth", block: "end" });
  return bubble;
}

async function sendMessage(rawText) {
  const text = rawText.trim();
  if (!text || sendButton.disabled) return;

  appendMessage("user", text);
  chatHistory.push({ role: "user", content: text });
  input.value = "";
  input.style.height = "auto";
  sendButton.disabled = true;

  const loading = appendMessage("assistant", "MECH-X กำลังคิดคำตอบ...", "loading");
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: chatHistory })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "ไม่สามารถเชื่อมต่อ AI ได้");
    loading.classList.remove("loading");
    loading.textContent = data.reply;
    chatHistory.push({ role: "assistant", content: data.reply });
  } catch (error) {
    loading.classList.remove("loading");
    loading.textContent = `เกิดข้อผิดพลาด: ${error.message}`;
    chatHistory.pop();
  } finally {
    sendButton.disabled = false;
    input.focus();
    conversation.scrollTop = conversation.scrollHeight;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 135)}px`;
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
document.querySelectorAll(".prompt").forEach((button) => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt));
});
document.getElementById("newChat").addEventListener("click", () => {
  chatHistory.length = 0;
  messages.innerHTML = "";
  welcome.hidden = false;
  input.focus();
  document.getElementById("sidebar").classList.remove("open");
});
document.getElementById("mobileMenu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});
