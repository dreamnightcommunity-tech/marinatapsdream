const fs = require('fs');
const { PermissionsBitField, EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'sb',
        description: 'Enable or disable the soundboard for your voice channel.',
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

        const status = args[0]?.toLowerCase();
        if (status !== 'on' && status !== 'off') {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please provide a valid status: `on` or `off`.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const soundboardStatusPath = './soundboardStatus.json';
        let soundboardData = {};

        if (fs.existsSync(soundboardStatusPath)) {
            try {
                soundboardData = JSON.parse(fs.readFileSync(soundboardStatusPath, 'utf8'));
            } catch (err) {
                console.error('[SB] Failed to read soundboardStatus.json:', err);
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ Internal error reading data.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }
        }

        const isEnabled = status === 'on';
        soundboardData[voiceChannel.id] = isEnabled;

        try {
            fs.writeFileSync(soundboardStatusPath, JSON.stringify(soundboardData, null, 4), 'utf8');
        } catch (err) {
            console.error('[SB] Failed to write soundboardStatus.json:', err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Error saving changes.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            await voiceChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
                UseSoundboard: isEnabled,
            });
        } catch (err) {
            console.error('[SB] Failed to update channel permissions:', err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Error updating channel permissions.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const embed = new EmbedBuilder()
            .setColor('#b500ba')
            .setDescription(isEnabled
                ? '➜ Soundboard has been **enabled** for your voice channel.'
                : '➜ Soundboard has been **disabled** for your voice channel.')
            .setTimestamp();
        return message.reply({ embeds: [embed] });
    },
};
