const fs = require('fs');
const { PermissionsBitField, EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'activity',
        description: 'Enable or disable the activity for your voice channel.',
    },
    async execute(message, args, client) {
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) {
            const Embed = new EmbedBuilder()
            .setColor("#ff0000")
            .setDescription('➜ You must be in a voice channel to use this command!')
            .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        const status = args[0]?.toLowerCase();
        if (status !== 'on' && status !== 'off') {
            const Embed = new EmbedBuilder()
            .setColor("#ff0000")
            .setDescription('➜ Please provide a valid status: `on` or `off`.')
            .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        const activityStatusPath = './activityStatus.json';
        let activityData = {};

        // Read JSON safely
        if (fs.existsSync(activityStatusPath)) {
            try {
                const rawData = fs.readFileSync(activityStatusPath, 'utf8');
                if (rawData.trim().length) {
                    activityData = JSON.parse(rawData);
                } else {
                    activityData = {};
                }
            } catch (err) {
                console.error('[ACTIVITY] Failed to read activityStatus.json:', err);
                activityData = {}; // Fallback if parsing fails
            }
        }

        const isEnabled = status === 'on';
        activityData[voiceChannel.id] = isEnabled;

        // Save JSON
        try {
            fs.writeFileSync(activityStatusPath, JSON.stringify(activityData, null, 4), 'utf8');
        } catch (err) {
            console.error('[ACTIVITY] Failed to write activityStatus.json:', err);
            const Embed = new EmbedBuilder()
            .setColor("#ff0000")
            .setDescription('➜ Error saving changes.')
            .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        // Update channel permissions for everyone
        try {
            await voiceChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
                UseEmbeddedActivities: isEnabled,
            });
        } catch (err) {
            console.error('[ACTIVITY] Failed to update channel permissions:', err);
            const Embed = new EmbedBuilder()
            .setColor("#ff0000")
            .setDescription('➜ Error updating channel permissions.')
            .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        const responseMessage = isEnabled
            ? '➜ Activity has been enabled for this channel.'
            : '➜ Activity has been disabled for this channel.';

        const embed = new EmbedBuilder()
            .setColor(isEnabled ? '#b500ba' : '#FF0000')
            .setDescription(responseMessage)
            .setTimestamp();

        return message.reply({ embeds: [embed] });

    },
};
