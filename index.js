const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs');
const path = require('path');
const http = require('http');

require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const config = require('./config.json');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMembers
    ]
});

const tempChannels = new Map();

client.commands = new Map();
const commandFiles = fs.readdirSync('./commands').filter(file => file.endsWith('.js'));
for (const file of commandFiles) {
    const filePath = path.join(__dirname, 'commands', file);
    try {
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
        } else {
            console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
        }
    } catch (error) {
        console.error(`[ERROR] Failed to load command file ${filePath}:`, error);
    }
}

const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));
for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const eventName = file.split('.')[0];
    const eventHandler = require(filePath);
    client.on(eventName, (...args) => {
        try {
            return eventHandler(client, ...args);
        } catch (err) {
            console.warn(`[Event Error] ${eventName}:`, err?.message || err);
        }
    });
}

// Maintenance: clean stale temp channels and delete empty ones defensively
async function runMaintenance() {
    const tempPath = './tempChannels.json';
    if (!fs.existsSync(tempPath)) return;
    let data;
    try {
        data = JSON.parse(fs.readFileSync(tempPath, 'utf8')) || {};
    } catch { data = {}; }

    let changed = false;
    for (const guildId of Object.keys(data)) {
        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;

        for (const channelId of Object.keys(data[guildId] || {})) {
            try {
                const channel = await guild.channels.fetch(channelId).catch(() => null);
                if (!channel) {
                    delete data[guildId][channelId];
                    changed = true;
                    continue;
                }
                // If channel exists but is empty, delete it and clean state
                if (channel.members && channel.members.size === 0) {
                    try {
                        await channel.delete();
                    } catch (err) {
                        const code = err?.rawError?.code || err?.code;
                        if (code !== 10003 && code !== 50013) {
                            console.warn('[maintenance] delete channel failed:', err?.message || err);
                        }
                    }
                    delete data[guildId][channelId];
                    changed = true;
                }
            } catch (e) {
                // On any error, drop the entry to avoid repeated noise
                delete data[guildId][channelId];
                changed = true;
            }
        }

        // Clean empty guild buckets
        if (Object.keys(data[guildId] || {}).length === 0) {
            delete data[guildId];
            changed = true;
        }
    }

    if (changed) {
        try {
            fs.writeFileSync(tempPath, JSON.stringify(data, null, 4));
        } catch (e) {
            console.warn('[maintenance] failed to persist tempChannels.json');
        }
    }
}

client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}!`);
    console.log('Developper: Janine')

    if (fs.existsSync('./tempChannels.json')) {
        try {
            const data = fs.readFileSync('./tempChannels.json', 'utf8');
            const parsedData = JSON.parse(data);
            for (const guildId in parsedData) {
                for (const channelId in parsedData[guildId]) {
                    tempChannels.set(channelId, parsedData[guildId][channelId]);
                }
            }
        } catch (e) {
            console.warn('[tempChannels] Failed to load/parse tempChannels.json:', e?.message || e);
        }
    }
    // Kick off an immediate cleanup and schedule periodic maintenance
    runMaintenance().catch(() => {});
    setInterval(() => runMaintenance().catch(() => {}), 5 * 60 * 1000);
});

client.on('messageCreate', async message => {
    if (!message.content.startsWith(config.prefix) || message.author.bot) return;
    if (!message.guild) return; // Ignore DMs

    const args = message.content.slice(config.prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    try {
        await command.execute(message, args, client);
    } catch (error) {
        const code = error?.rawError?.code || error?.code;
        // Suppress noisy Unknown Channel errors globally
        if (code === 10003) return;
        console.warn('[Command Error]', error?.message || error);
        try { await message.reply('An error occurred while trying to execute this command!'); } catch {}
    }
});

// Global safety nets: don't crash the process on unexpected errors
process.on('uncaughtException', (err) => {
    console.error('[uncaughtException]', err);
});
process.on('unhandledRejection', (reason) => {
    console.error('[unhandledRejection]', reason);
});

// Discord client-level error visibility
client.on('error', (err) => console.warn('[Client error]', err?.message || err));
client.on('shardError', (err) => console.warn('[Shard error]', err?.message || err));
client.on('shardDisconnect', (event, id) => console.warn(`[Shard disconnect] id=${id}`));
client.on('invalidated', async () => {
    console.warn('[Client invalidated] attempting relogin...');
    await safeLogin();
});

// Simple keep-alive HTTP server for hosts that require a web process
const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
    if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end('OK');
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('alive');
});
server.listen(PORT, () => console.log(`[keep-alive] Listening on :${PORT}`));

// Resilient login with retry/backoff
let loginAttempts = 0;
async function safeLogin() {
    if (!process.env.TOKEN || String(process.env.TOKEN).trim() === '') {
        console.error('[startup] Missing TOKEN in environment. Ensure your .env file has a line like:\nTOKEN=YOUR_BOT_TOKEN');
        return; // Do not keep retrying without a token
    }
    try {
        await client.login(process.env.TOKEN)
        loginAttempts = 0;
    } catch (e) {
        loginAttempts += 1;
        const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(loginAttempts, 5))); // up to 30s
        console.warn(`[Login failed] attempt ${loginAttempts}, retrying in ${delay}ms`, e?.message || e);
        setTimeout(safeLogin, delay);
    }
}

safeLogin();
