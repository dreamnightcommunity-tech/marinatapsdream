const fs = require('fs');
const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: { name: 'owner' },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const voiceChannel = message.member.voice.channel;

        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a voice channel to check the owner!')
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
                .setColor('#ff0000')
                .setDescription('➜ An internal error occurred while trying to read channel data.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channelData = tempChannelsData[guildId]?.[voiceChannel.id];
        if (!channelData) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Get owner member
        const ownerMember = await message.guild.members.fetch(channelData.owner).catch(() => null);
        const ownerName = ownerMember ? ownerMember.displayName : 'Unknown User';
        const ownerAvatar = ownerMember ? ownerMember.displayAvatarURL({ dynamic: true }) : null;

        const embed = new EmbedBuilder()
            .setColor('#7800C7')
            .setTitle(`Channel Owner Information`)
            .setDescription(`**Channel:** ${voiceChannel.name}`)
            .addFields(
                { name: '👑 Owner', value: `<@${channelData.owner}>`, inline: true },
                { name: '📝 Owner Name', value: ownerName, inline: true },
                { name: '🆔 Owner ID', value: channelData.owner, inline: true }
            )
            .setTimestamp();

        if (ownerAvatar) {
            embed.setThumbnail(ownerAvatar);
        }

        // Check if the current user is the owner
        if (message.author.id === channelData.owner) {
            embed.addFields({ name: '🎯 Status', value: 'You are the owner of this channel!', inline: false });
        } else {
            embed.addFields({ name: '🎯 Status', value: 'You are not the owner of this channel.', inline: false });
        }

        await message.reply({ embeds: [embed] });
    },
};
