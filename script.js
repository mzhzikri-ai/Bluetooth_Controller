<<<<<<< HEAD
const USERNAME = "AdminKeren";
const PASSWORD = "12345";
=======
const USERNAME = "Boss";
const PASSWORD = "robot123";
>>>>>>> 97155e7b74acd452f3cd98032c3046beee90bccd

const SERVICE = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const WRITE = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";

const COMMANDS = {
  F: "Maju",
  B: "Mundur",
  L: "Kiri",
  R: "Kanan",
  S: "Stop",
};

const KEYBOARD = {
  ArrowUp: "F",
  ArrowDown: "B",
  ArrowLeft: "L",
  ArrowRight: "R",
  " ": "S",
};

const loginView = document.getElementById("loginView");
const appView = document.getElementById("appView");
const loginForm = document.getElementById("loginForm");
const userInput = document.getElementById("userInput");
const passInput = document.getElementById("passInput");
const loginMsg = document.getElementById("loginMsg");
const logoutBtn = document.getElementById("logoutBtn");
const chip = document.getElementById("chip");
const chipText = document.getElementById("chipText");
const connText = document.getElementById("connText");
const connectBtn = document.getElementById("connectBtn");
const disconnectBtn = document.getElementById("disconnectBtn");
const reconnectBtn = document.getElementById("reconnectBtn");
const lastName = document.getElementById("lastName");
const lastCode = document.getElementById("lastCode");
const logBox = document.getElementById("log");
const clearBtn = document.getElementById("clearBtn");
const pad = document.getElementById("pad");

const keys = {};
const held = new Set();

let device = null;
let writeChar = null;
let queue = Promise.resolve();
let manualDisconnect = false;

function showEmpty() {
  const row = document.createElement("p");
  row.className = "empty";
  row.textContent = "Belum ada aktivitas.";
  logBox.appendChild(row);
}

function log(text, type = "") {
  const empty = logBox.querySelector(".empty");
  if (empty) empty.remove();
  const row = document.createElement("p");
  const time = document.createElement("time");
  time.textContent = new Date().toTimeString().slice(0, 8);
  if (type) row.className = type;
  row.append(time, text);
  logBox.appendChild(row);
  logBox.scrollTop = logBox.scrollHeight;
}

function setConnected(on, name = "") {
  chip.classList.toggle("on", on);
  chipText.textContent = on ? "Terhubung" : "Terputus";
  connText.textContent = on ? "Terhubung ke " + name : "Belum terhubung";
  connectBtn.disabled = on;
  disconnectBtn.disabled = !on;
}

function isConnected() {
  return Boolean(device && writeChar && device.gatt.connected);
}

function errorText(err) {
  if (err.name === "NotFoundError") {
    return "Tidak ada micro:bit yang dipilih atau tidak ditemukan.";
  }
  if (err.name === "SecurityError") {
    return "Bluetooth diblokir. Buka lewat localhost atau https.";
  }
  if (err.name === "NetworkError") {
    return "Gagal terhubung ke micro:bit. Coba lagi.";
  }
  return err.message;
}

function clearHeld() {
  held.forEach((cmd) => keys[cmd].classList.remove("active"));
  held.clear();
}

function onDisconnected() {
  writeChar = null;
  clearHeld();
  setConnected(false);
  if (manualDisconnect) {
    reconnectBtn.hidden = true;
    log("Koneksi diputus.");
  } else {
    reconnectBtn.hidden = false;
    log("Koneksi terputus tiba-tiba. Robot dihentikan.", "error");
  }
  manualDisconnect = false;
}

async function openGatt() {
  const server = await device.gatt.connect();
  const service = await server.getPrimaryService(SERVICE);
  writeChar = await service.getCharacteristic(WRITE);
  setConnected(true, device.name);
  reconnectBtn.hidden = true;
}

async function reconnect() {
  if (!device) return;
  reconnectBtn.disabled = true;
  log("Mencoba menghubungkan ulang...");
  try {
    await openGatt();
    log("Terhubung kembali ke " + device.name + ".", "ok");
  } catch (err) {
    log(errorText(err), "error");
  }
  reconnectBtn.disabled = false;
}

async function connect() {
  if (!navigator.bluetooth) {
    log("Web Bluetooth tidak didukung. Gunakan Chrome atau Edge.", "error");
    return;
  }
  connectBtn.disabled = true;
  log("Mencari micro:bit...");
  try {
    device = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: "BBC micro:bit" }],
      optionalServices: [SERVICE],
    });
    device.addEventListener("gattserverdisconnected", onDisconnected);
    await openGatt();
    log("Terhubung ke " + device.name + ".", "ok");
  } catch (err) {
    connectBtn.disabled = false;
    log(errorText(err), "error");
  }
}
function send(cmd) {
  if (!isConnected()) {
    log("Perintah " + cmd + " ditolak: belum terhubung.", "error");
    return Promise.resolve(false);
  }
  const data = new TextEncoder().encode(cmd + "\n");
  const job = queue
    .then(() => writeChar.writeValue(data))
    .then(() => {
      lastName.textContent = COMMANDS[cmd];
      lastCode.textContent = cmd;
      log("Kirim " + cmd + " (" + COMMANDS[cmd] + ")", "ok");
      return true;
    })
    .catch((err) => {
      log("Gagal mengirim perintah: " + err.message, "error");
      return false;
    });
  queue = job;
  return job;
}

async function disconnect() {
  if (!isConnected()) return;
  manualDisconnect = true;
  await send("S");
  device.gatt.disconnect();
}

function press(cmd) {
  if (held.has(cmd)) return;
  held.add(cmd);
  keys[cmd].classList.add("active");
  send(cmd);
}

function release(cmd) {
  if (!held.has(cmd)) return; 
  held.delete(cmd);
  keys[cmd].classList.remove("active");
  if (cmd !== "S" && isConnected()) send("S");
}

document.querySelectorAll(".key").forEach((btn) => {
  const cmd = btn.dataset.cmd;
  keys[cmd] = btn;
  btn.addEventListener("pointerdown", (e) => {
    btn.setPointerCapture(e.pointerId);
    press(cmd);
  });
  btn.addEventListener("pointerup", () => release(cmd));
  btn.addEventListener("pointercancel", () => release(cmd));
});

document.addEventListener("keydown", (e) => {
  const cmd = KEYBOARD[e.key];
  if (!cmd || appView.hidden) return;
  e.preventDefault();
  if (!e.repeat) press(cmd);
});

document.addEventListener("keyup", (e) => {
  const cmd = KEYBOARD[e.key];
  if (cmd) release(cmd);
});

window.addEventListener("blur", () => [...held].forEach(release));

pad.addEventListener("contextmenu", (e) => e.preventDefault());
connectBtn.addEventListener("click", connect);
reconnectBtn.addEventListener("click", reconnect);
disconnectBtn.addEventListener("click", disconnect);

clearBtn.addEventListener("click", () => {
  logBox.textContent = "";
  showEmpty();
});

function showApp(on) {
  loginView.hidden = on;
  appView.hidden = !on;
}

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (userInput.value.trim() === USERNAME && passInput.value === PASSWORD) {
    sessionStorage.setItem("login", "1");
    loginMsg.textContent = "";
    passInput.value = "";
    showApp(true);
    log("Login berhasil.", "ok");
  } else {
    loginMsg.textContent = "Username atau password salah.";
  }
});

logoutBtn.addEventListener("click", async () => {
  await disconnect();
  sessionStorage.removeItem("login");
  log("Logout.");
  showApp(false);
});

showApp(sessionStorage.getItem("login") === "1");
showEmpty();

if (!navigator.bluetooth) {
  log("Web Bluetooth tidak didukung. Gunakan Chrome atau Edge.", "error");
}