require("dotenv").config();
const express = require("express");
const session = require("express-session");
const mineflayer = require("mineflayer");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const DASHBOARD_PASSWORD = process.env.DASHBOARD_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
const BRIDGE_TOKEN = process.env.BRIDGE_TOKEN || "";

if (!DASHBOARD_PASSWORD || !SESSION_SECRET) {
  console.error("Set DASHBOARD_PASSWORD and SESSION_SECRET in your environment.");
  process.exit(1);
}

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));
app.use(session({
  name: "servermc.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "..", "public")));

const config = {
  host: process.env.MC_HOST || "15.235.165.77",
  port: Number(process.env.MC_PORT || 12701),
  username: process.env.BOT_USERNAME || "HunterNetwork_Bot",
  version: process.env.MC_VERSION || "auto",
  auth: process.env.MC_AUTH || "offline",
  reconnectSeconds: Math.max(5, Number(process.env.RECONNECT_SECONDS || 20))
};
let bot = null;
let reconnectTimer = null;
let wantedOnline = false;
let status = "offline";
let lastError = "";
let joinedAt = null;
let logs = [];
let attempts = 0;
let minecraftHeartbeat = null;

function log(message) {
  const line = { time: new Date().toISOString(), message: String(message).slice(0, 500) };
  logs.push(line);
  if (logs.length > 150) logs.shift();
  console.log(line.time, line.message);
}
function publicState() {
  const heartbeat = minecraftHeartbeat && (Date.now() - Date.parse(minecraftHeartbeat.receivedAt) <= 90000)
    ? minecraftHeartbeat
    : (minecraftHeartbeat ? { ...minecraftHeartbeat, online: false } : null);
  return {
    status, wantedOnline, lastError, joinedAt, attempts,
    config: { ...config },
    players: bot?.players ? Object.keys(bot.players) : [],
    minecraftHeartbeat: heartbeat,
    logs: logs.slice(-80)
  };
}
function scheduleReconnect() {
  if (!wantedOnline || reconnectTimer) return;
  status = "reconnecting";
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectBot();
  }, config.reconnectSeconds * 1000);
}
function connectBot() {
  if (!wantedOnline || bot) return;
  attempts += 1;
  status = "connecting";
  lastError = "";
  log(`Connecting to ${config.host}:${config.port} as ${config.username} (attempt ${attempts})`);
  try {
    bot = mineflayer.createBot({
      host: config.host,
      port: config.port,
      username: config.username,
      version: config.version === "auto" ? false : config.version,
      auth: config.auth
    });
    const currentBot = bot;
    currentBot.once("spawn", () => {
      if (bot !== currentBot) return;
      status = "online";
      joinedAt = new Date().toISOString();
      log("Bot joined the Minecraft world.");
    });
    currentBot.on("kicked", reason => {
      lastError = typeof reason === "string" ? reason : JSON.stringify(reason);
      log(`Kicked: ${lastError}`);
    });
    currentBot.on("error", error => {
      lastError = error.message || String(error);
      log(`Connection error: ${lastError}`);
    });
    currentBot.once("end", reason => {
      log(`Disconnected: ${reason || "connection ended"}`);
      if (bot === currentBot) bot = null;
      joinedAt = null;
      if (wantedOnline) scheduleReconnect();
      else status = "offline";
    });
  } catch (error) {
    lastError = error.message;
    log(`Could not start bot: ${lastError}`);
    bot = null;
    scheduleReconnect();
  }
}
function requireLogin(req, res, next) {
  if (req.session?.authenticated) return next();
  return res.status(401).json({ error: "Autentificare necesară." });
}
app.post("/api/login", (req, res) => {
  if (req.body?.password !== DASHBOARD_PASSWORD) {
    return res.status(401).json({ error: "Parolă incorectă." });
  }
  req.session.authenticated = true;
  res.json({ ok: true });
});
app.post("/api/logout", requireLogin, (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
app.get("/api/state", requireLogin, (_req, res) => res.json(publicState()));
app.post("/api/minecraft/heartbeat", (req, res) => {
  if (!BRIDGE_TOKEN) return res.status(503).json({ error: "Bridge token is not configured." });
  const supplied = String(req.get("x-servermc-token") || "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(BRIDGE_TOKEN);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "Invalid bridge token." });
  }
  const body = req.body || {};
  const onlinePlayers = Number(body.onlinePlayers);
  const maxPlayers = Number(body.maxPlayers);
  if (typeof body.online !== "boolean" ||
      !Number.isInteger(onlinePlayers) || onlinePlayers < 0 || onlinePlayers > 100000 ||
      !Number.isInteger(maxPlayers) || maxPlayers < 0 || maxPlayers > 100000) {
    return res.status(400).json({ error: "Invalid heartbeat payload." });
  }
  minecraftHeartbeat = {
    online: body.online,
    serverName: String(body.serverName || "Minecraft Server").slice(0, 64),
    version: String(body.version || "Unknown").slice(0, 64),
    onlinePlayers,
    maxPlayers,
    receivedAt: new Date().toISOString()
  };
  res.json({ ok: true });
});
app.post("/api/config", requireLogin, (req, res) => {
  if (wantedOnline || bot) return res.status(409).json({ error: "Oprește botul înainte să modifici setările." });
  const body = req.body || {};
  const host = String(body.host || "").trim();
  const username = String(body.username || "").trim();
  const version = String(body.version || "auto").trim();
  const auth = String(body.auth || "offline");
  const port = Number(body.port);
  const reconnectSeconds = Number(body.reconnectSeconds);
  if (!host || host.length > 253 || !/^[a-zA-Z0-9._:-]+$/.test(host)) return res.status(400).json({ error: "Adresa serverului nu este validă." });
  if (!Number.isInteger(port) || port < 1 || port > 65535) return res.status(400).json({ error: "Portul trebuie să fie între 1 și 65535." });
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return res.status(400).json({ error: "Numele botului trebuie să aibă 3–16 caractere: litere, cifre sau _." });
  if (version.length > 20 || !["offline", "microsoft"].includes(auth)) return res.status(400).json({ error: "Setările de versiune sau autentificare nu sunt valide." });
  config.host = host;
  config.port = port;
  config.username = username;
  config.version = version || "auto";
  config.auth = auth;
  config.reconnectSeconds = Number.isFinite(reconnectSeconds) ? Math.min(300, Math.max(5, reconnectSeconds)) : 20;
  log("Configuration updated from dashboard.");
  res.json({ ok: true, config: { ...config } });
});
app.post("/api/start", requireLogin, (_req, res) => {
  if (wantedOnline) return res.json({ ok: true, message: "Botul este deja pornit." });
  wantedOnline = true;
  attempts = 0;
  connectBot();
  res.json({ ok: true, message: "Pornirea botului a fost cerută." });
});
app.post("/api/stop", requireLogin, (_req, res) => {
  wantedOnline = false;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = null;
  const oldBot = bot;
  bot = null;
  if (oldBot) oldBot.quit("Oprit din panoul Server-mc");
  status = "offline";
  joinedAt = null;
  log("Bot stopped from dashboard.");
  res.json({ ok: true });
});
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "..", "public", "index.html")));
app.listen(PORT, "0.0.0.0", () => log(`Server-mc dashboard listening on port ${PORT}`));
