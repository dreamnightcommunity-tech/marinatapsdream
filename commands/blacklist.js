const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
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

// Function to read temp channels data
function readTempChannels() {
    try {
        const tempChannelsPath = './tempChannels.json';
        if (fs.existsSync(tempChannelsPath)) {
            const data = fs.readFileSync(tempChannelsPath, 'utf8');
            return JSON.parse(data);
        }
        return {};
    } catch (error) {
        console.error('Error reading temp channels:', error);
        return {};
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

// Function to save temp channels data
function saveTempChannels(tempChannelsData) {
    try {
        fs.writeFileSync('./tempChannels.json', JSON.stringify(tempChannelsData, null, 4));
        return true;
    } catch (error) {
        console.error('Error saving temp channels:', error);
        return false;
    }
}

module.exports = {
    data: {
        name: 'bl',
        aliases: ['bl']
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const targetUser = message.mentions.members.first() || message.guild.members.cache.get(args[0]);

        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please mention a user or provide their ID to blacklist.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        if (targetUser.id === userId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You cannot blacklist yourself.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const config = readConfig();
        
        // Initialize guild config if it doesn't exist
        if (!config.guilds[guildId]) {
            config.guilds[guildId] = {};
        }

        // Initialize per-owner blacklists structure
        if (!config.guilds[guildId].userBlacklists) {
            config.guilds[guildId].userBlacklists = {};
        }

        // Initialize the author's blacklist array
        if (!Array.isArray(config.guilds[guildId].userBlacklists[userId])) {
            config.guilds[guildId].userBlacklists[userId] = [];
        }

        // Check if user is already blacklisted by this author
        if (config.guilds[guildId].userBlacklists[userId].includes(targetUser.id)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription(`➜ <@${targetUser.id}> is already in your blacklist (your channels only).`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Add to author's per-owner blacklist
            config.guilds[guildId].userBlacklists[userId].push(targetUser.id);
            
            // Save config
            if (!saveConfig(config)) {
                throw new Error('Failed to update blacklist');
            }

            // Get all channels data
            const tempChannelsData = readTempChannels();
            
            if (tempChannelsData[guildId]) {
                // Handle only channels owned by the command user (author)
                for (const [channelId, channelData] of Object.entries(tempChannelsData[guildId])) {
                    try {
                        // Fetch channel; if missing (deleted), clean up entry quietly
                        const channel = await message.guild.channels.fetch(channelId).catch(() => null);
                        if (!channel) {
                            // Remove stale channel record without noisy logging
                            delete tempChannelsData[guildId][channelId];
                            continue;
                        }

                        // If the channel is owned by the command user, block the blacklisted user
                        if (channelData.owner === userId) {
                            await channel.permissionOverwrites.edit(targetUser.id, {
                                ViewChannel: false,
                                Connect: false,
                                SendMessages: false
                            });
                            
                            // Kick the blacklisted user if they're in the channel
                            if (channel.members.has(targetUser.id)) {
                                await channel.members.get(targetUser.id).voice.disconnect('User has been blacklisted');
                            }
                        }
                    } catch (error) {
                        // Suppress noisy Unknown Channel (10003) errors, clean up entry instead
                        const code = error?.rawError?.code || error?.code;
                        if (code === 10003) {
                            delete tempChannelsData[guildId][channelId];
                            continue;
                        }
                        // Log concise warning for other unexpected errors
                        console.warn(`[BL] Minor issue on channel ${channelId}:`, error?.message || error);
                    }
                }
                // Save updated temp channels data (permissions changed)
                saveTempChannels(tempChannelsData);
            }
            
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setDescription(`✅ Blacklisted <@${targetUser.id}> for YOUR channels only. They cannot join your created channels, but can still join others' channels.`)
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('Error in blacklist command:', error);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('❌ Failed to update blacklist. Please try again.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    }
};
