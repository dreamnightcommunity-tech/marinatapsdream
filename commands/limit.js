const fs = require('fs');
const { PermissionsBitField, EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'limit',
    },
    async execute(message, args, client) {
        // Get the ID of the guild and the user.
        const guildId = message.guild.id;
        const userId = message.author.id;
        const voiceChannel = message.member.voice.channel;

        // Check if the user is in a voice channel.
        if (!voiceChannel) {
            const Embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ You must be in a temporary voice channel to use this command!')
                .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        // Fetch the latest state of the voice channel to avoid caching issues.
        const channel = await message.guild.channels.fetch(voiceChannel.id);

        // Check if the channel is a temporary channel managed by the bot.
        const tempChannelsPath = './tempChannels.json';
        let tempChannelsData;
        try {
            tempChannelsData = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
        } catch (error) {
            console.error('Failed to read tempChannels.json:', error);
            const Embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ An internal error occurred.')
                .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        if (!tempChannelsData[guildId]?.[channel.id]) {
            const Embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
                .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        // Check if the user is the owner of the temporary channel.
        const channelOwnerId = tempChannelsData[guildId][channel.id].owner;
        if (userId !== channelOwnerId) {
            const Embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Only the channel owner can set the user limit.')
                .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        // Get the new limit from the arguments.
        const newLimit = parseInt(args[0]);

        // Check if a valid number was provided.
        if (isNaN(newLimit) || newLimit < 0 || newLimit > 99) {
            const Embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Please provide a valid number between 0 and 99 for the user limit.')
                .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        try {
            await channel.setUserLimit(newLimit);

            const Embed = new EmbedBuilder()
                .setColor(newLimit === 0 ? "#b500ba" : "#b500ba")
                .setDescription(
                    newLimit === 0
                        ? '➜ The user limit has been removed. There is no limit now.'
                        : `➜ The user limit has been set to **${newLimit}** successfully!`
                )
                .setTimestamp();

            return message.reply({ embeds: [Embed] });

        } catch (error) {
            console.error('Failed to set user limit:', error);

            const ErrorEmbed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('❌ There was an error trying to set the user limit. Please try again.')
                .setTimestamp();

            return message.reply({ embeds: [ErrorEmbed] });
        }

    },
};