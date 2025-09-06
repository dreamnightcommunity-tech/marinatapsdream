const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');

// Function to read config file
function readConfig() {
    try {
        const configPath = './config.json';
        if (fs.existsSync(configPath)) {
            const configData = fs.readFileSync(configPath, 'utf8');
            return JSON.parse(configData);
        } else {
            console.error('[CONFIG] config.json file not found');
            return { guilds: {} };
        }
    } catch (error) {
        console.error('[CONFIG] Error reading config.json:', error);
        return { guilds: {} };
    }
}

module.exports = {
    data: {
        name: 'top',
        description: 'Move your voice channel below the main temporary channel.',
    },
    async execute(message, args, client) {
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a voice channel to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check owner or admin
        const tempChannelsPath = './tempChannels.json';
        let tempChannels = {};
        if (fs.existsSync(tempChannelsPath)) {
            try {
                tempChannels = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
            } catch (err) {
                console.error('Failed to read tempChannels.json:', err);
            }
        }

        const guildId = message.guild.id;
        const channelData = tempChannels[guildId]?.[voiceChannel.id];
        const isOwner = channelData ? channelData.owner === message.author.id : false;

        if (!isOwner && !message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Only the channel owner or an administrator can use this command.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Read config file
            const config = readConfig();
            const mainChannelId = config.guilds[guildId]?.mainChannelId;
            if (!mainChannelId) {
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ Main channel ID is not set in the config.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }

            const mainChannel = await message.guild.channels.fetch(mainChannelId);
            if (!mainChannel) {
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ The main temporary channel could not be found.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }

            // Move channel below main
            const mainPosition = mainChannel.position;
            await voiceChannel.setPosition(mainPosition + 1);

            const embed = new EmbedBuilder()
                .setColor('#b500ba')
                .setDescription(`➜ Your voice channel **${voiceChannel.name}** has been moved below the main temporary channel.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        } catch (err) {
            console.error('Failed to move channel below main channel:', err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ There was an error trying to move your channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
