const fs = require('fs');
const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'name',
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const voiceChannel = message.member.voice.channel;

        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ You must be in a temporary voice channel to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Fetch fresh to avoid cache issues
        const channel = await message.guild.channels.fetch(voiceChannel.id).catch(() => null);
        if (!channel || channel.type !== 2) { // 2 = GuildVoice
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Unable to manage this channel right now. Please try again.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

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

        if (!tempChannelsData[guildId]?.[channel.id]) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channelData = tempChannelsData[guildId][channel.id];
        const isOwner = userId === channelData.owner;
        const isCoOwner = channelData.coOwners?.includes(userId);
        
        if (!isOwner && !isCoOwner) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Only the channel owner or co-owners can change the channel name.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const newName = args.join(' ');
        if (!newName) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Please provide a new name for the channel!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Preserve lock emoji if present in the current name
        const lockEmoji = '🕊️';
        const currentName = channel.name;
        const startsWithLock = currentName.startsWith(lockEmoji);
        const finalName = startsWithLock ? `${lockEmoji} ${newName}` : newName;

        try {
            await channel.setName(finalName);
            
            const embed = new EmbedBuilder()
                .setColor("#b500ba")
                .setDescription(`➜ The channel name has been changed to **${finalName}** successfully!`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        } catch (error) {
            console.error('Failed to change channel name:', error);
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ There was an error trying to change the channel name. Make sure the name is not too long or inappropriate.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
