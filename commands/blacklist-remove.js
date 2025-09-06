const { EmbedBuilder } = require('discord.js');
const fs = require('fs');

// Function to read config file
function readConfig() {
    try {
        const configPath = './config.json';
        if (fs.existsSync(configPath)) {
            const configData = fs.readFileSync(configPath, 'utf8');
            return JSON.parse(configData);
        }
        return { guilds: {} };
    } catch (error) {
        console.error('[CONFIG] Error reading config:', error);
        return { guilds: {} };
    }
}

// Function to save config
function saveConfig(config) {
    try {
        fs.writeFileSync('./config.json', JSON.stringify(config, null, 4));
        return true;
    } catch (error) {
        console.error('[CONFIG] Error saving config:', error);
        return false;
    }
}

module.exports = {
    data: {
        name: 'bl-remove',
        aliases: ['bl-remove']
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const targetUser = message.mentions.members.first() || message.guild.members.cache.get(args[0]);

        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please mention a user or provide their ID to remove from blacklist.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const config = readConfig();

        // Ensure structures exist
        if (!config.guilds[guildId]) config.guilds[guildId] = {};
        if (!config.guilds[guildId].userBlacklists) config.guilds[guildId].userBlacklists = {};
        if (!Array.isArray(config.guilds[guildId].userBlacklists[userId])) config.guilds[guildId].userBlacklists[userId] = [];

        // Check if user is blacklisted by the message author
        if (!config.guilds[guildId].userBlacklists[userId].includes(targetUser.id)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription(`➜ <@${targetUser.id}> is not in YOUR blacklist (your channels only).`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Remove from the author's per-owner blacklist
        config.guilds[guildId].userBlacklists[userId] = config.guilds[guildId].userBlacklists[userId].filter(id => id !== targetUser.id);
        
        // Save config
        if (saveConfig(config)) {
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setDescription(`➜ Removed <@${targetUser.id}> from YOUR blacklist. They can join your channels again.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        } else {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Failed to update blacklist. Please try again.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    }
};
