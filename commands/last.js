const { EmbedBuilder, ChannelType } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'last',
    },
    async execute(message, args, client) {
        const voiceChannel = message.member.voice.channel;

        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a voice channel to use this command.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if the channel is in a category
        if (!voiceChannel.parent) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ This channel is not in a category.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Get all channels in the category
            const channels = voiceChannel.parent.children.cache
                .filter(c => c.type === ChannelType.GuildVoice)
                .sort((a, b) => a.rawPosition - b.rawPosition);

            // Find the current channel
            const currentChannel = channels.find(c => c.id === voiceChannel.id);
            if (!currentChannel) {
                throw new Error('Channel not found in category');
            }

            // Get the last position
            const lastPosition = Math.max(...channels.map(c => c.rawPosition));
            
            // If already at the bottom
            if (currentChannel.rawPosition === lastPosition) {
                const embed = new EmbedBuilder()
                    .setColor('#ffcc00')
                    .setDescription('➜ This channel is already at the bottom of the category.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }

            // Move the channel to the bottom
            await currentChannel.setPosition(lastPosition + 1, { reason: 'Moved to bottom by command' });

            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setDescription('➜ Channel moved to the bottom of the category.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error moving channel:', error);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ An error occurred while moving the channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    }
};
