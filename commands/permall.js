const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'permall',
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const channel = message.member.voice.channel;

        // Not in a voice channel
        if (!channel) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ You must be in a temporary voice channel to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Read temp channels data
        const tempChannelsPath = './tempChannels.json';
        let tempChannelsData;
        try {
            tempChannelsData = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
        } catch (error) {
            console.error('Failed to read tempChannels.json:', error);
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ An internal error occurred.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Not a temp channel
        if (!tempChannelsData[guildId]?.[channel.id]) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Not owner
        const channelOwnerId = tempChannelsData[guildId][channel.id].owner;
        if (userId !== channelOwnerId) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Only the channel owner can use this command.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Give Connect permission to all members in the channel
            const membersInChannel = channel.members;
            for (const [memberId] of membersInChannel) {
                await channel.permissionOverwrites.edit(memberId, { Connect: true });
            }

            const embed = new EmbedBuilder()
                .setColor("#b500ba")
                .setDescription('➜ Permission to join the channel has been granted to all members currently in the voice channel!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Failed to grant permission to all members:', error);
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ There was an error trying to grant permissions.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
