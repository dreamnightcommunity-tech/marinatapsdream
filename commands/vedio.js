const fs = require('fs');
const { PermissionsBitField, EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'video',
        description: 'Enable or disable video for your voice channel.',
    },
    async execute(message, args, client) {
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a voice channel to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed], ephemeral: true });
        }

        const status = args[0]?.toLowerCase();
        if (status !== 'on' && status !== 'off') {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please provide a valid status: `on` or `off`.')
                .setTimestamp();
            return message.reply({ embeds: [embed], ephemeral: true });
        }

        const videoStatusPath = './videoStatus.json';
        let videoData = {};

        if (fs.existsSync(videoStatusPath)) {
            try {
                const rawData = fs.readFileSync(videoStatusPath, 'utf8');
                videoData = rawData.trim().length ? JSON.parse(rawData) : {};
            } catch (err) {
                console.error('[VIDEO] Failed to read videoStatus.json:', err);
                videoData = {};
            }
        }

        const isEnabled = status === 'on';
        videoData[voiceChannel.id] = isEnabled;

        try {
            fs.writeFileSync(videoStatusPath, JSON.stringify(videoData, null, 4), 'utf8');
        } catch (err) {
            console.error('[VIDEO] Failed to write videoStatus.json:', err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Error saving changes.')
                .setTimestamp();
            return message.reply({ embeds: [embed], ephemeral: true });
        }

        try {
            await voiceChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
                Connect: true,
                ViewChannel: true,
                Stream: isEnabled,
            });
        } catch (err) {
            console.error('[VIDEO] Failed to update channel permissions:', err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Error updating channel permissions.')
                .setTimestamp();
            return message.reply({ embeds: [embed], ephemeral: true });
        }

        const embedSuccess = new EmbedBuilder()
            .setColor('#b500ba')
            .setDescription(`➜ Video has been ${isEnabled ? 'enabled' : 'disabled'} for this channel.`)
            .setTimestamp();

        return message.reply({ embeds: [embedSuccess] });
    },
};
