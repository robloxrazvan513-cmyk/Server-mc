const mineflayer = require('mineflayer');

const config = {
  host: process.env.MC_HOST,
  port: Number(process.env.MC_PORT || 25565),
  username: process.env.BOT_USERNAME || 'HunterNetwork_Bot',
  password: process.env.BOT_PASSWORD,
  auth: (process.env.MC_AUTH || 'offline').toLowerCase(),
  version: process.env.MC_VERSION || false,
  registerIfNeeded: process.env.NLOGIN_REGISTER === 'true',
  reconnectMs: Number(process.env.RECONNECT_MS || 10000)
};

if (!config.host) {
  console.error('Lipseste MC_HOST. Completeaza variabilele de mediu.');
  process.exit(1);
}
if (!config.password) {
  console.error('Lipseste BOT_PASSWORD. Seteaza parola contului botului in variabilele private.');
  process.exit(1);
}

let bot;
let reconnectTimer;
let stopping = false;
let authenticated = false;
let lastAction = 0;

function startBot() {
  console.log(`[HunterNetwork_Bot] Conectare la ${config.host}:${config.port}...`);
  authenticated = false;

  bot = mineflayer.createBot({
    host: config.host,
    port: config.port,
    username: config.username,
    auth: config.auth,
    version: config.version || undefined,
    hideErrors: false
  });

  bot.once('login', () => console.log('[HunterNetwork_Bot] Conectat. Astept nLogin...'));

  bot.on('message', (jsonMsg) => {
    const message = jsonMsg.toString().toLowerCase();
    if (authenticated) return;

    // Raspunde doar la solicitari explicite de autentificare/inregistrare.
    if (/\\/(login|log|l)\\b|\\b(login|autentific|parola|password)\\b/.test(message)) {
      setTimeout(() => {
        if (!bot || !bot.player || authenticated) return;
        bot.chat(`/login ${config.password}`);
        console.log('[HunterNetwork_Bot] Comanda /login trimisa.');
      }, 1200);
    } else if (config.registerIfNeeded && /\\/(register|reg)\\b|\\b(register|inregistr|înregistr)\\b/.test(message)) {
      setTimeout(() => {
        if (!bot || !bot.player || authenticated) return;
        bot.chat(`/register ${config.password} ${config.password}`);
        console.log('[HunterNetwork_Bot] Comanda /register trimisa.');
      }, 1200);
    }

    if (/successfully logged|logged in|te-ai autentificat|autentificare reusita|autentificare reușită|bine ai venit|welcome back/.test(message)) {
      authenticated = true;
      console.log('[HunterNetwork_Bot] Autentificare confirmata.');
    }
  });

  bot.on('spawn', () => {
    console.log('[HunterNetwork_Bot] Spawn. Verific daca serverul cere login.');
    // Unele configuratii nLogin nu afiseaza promptul in acelasi format;
    // nu trimitem parola pana nu vedem o solicitare explicita.
  });

  bot.on('kicked', (reason) => console.log('[HunterNetwork_Bot] Deconectat de server:', reason));
  bot.on('error', (err) => console.error('[HunterNetwork_Bot] Eroare:', err.message));
  bot.on('end', () => {
    console.log('[HunterNetwork_Bot] Conexiune inchisa.');
    if (!stopping) {
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(startBot, config.reconnectMs);
    }
  });

  // Miscari discrete numai dupa confirmarea autentificarii.
  const activity = setInterval(() => {
    if (!bot || !bot.entity || !authenticated) return;
    const now = Date.now();
    if (now - lastAction < 15000) return;
    lastAction = now;
    const action = Math.floor(Math.random() * 3);
    if (action === 0) {
      bot.setControlState('sneak', true);
      setTimeout(() => bot && bot.setControlState('sneak', false), 700);
    } else if (action === 1) {
      bot.setControlState('jump', true);
      setTimeout(() => bot && bot.setControlState('jump', false), 350);
    } else {
      bot.look(bot.entity.yaw + (Math.random() - 0.5), bot.entity.pitch, true).catch(() => {});
    }
  }, 5000);
  bot.once('end', () => clearInterval(activity));
}

process.on('SIGINT', () => {
  stopping = true;
  clearTimeout(reconnectTimer);
  if (bot) bot.quit('Bot oprit');
  process.exit(0);
});

startBot();