const fs = require('fs');
const { PermissionsBitField, EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'hide',
        description: 'Enable or disable hiding your voice channel.',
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

        // Only Administrators can use this command
        if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            const Embed = new EmbedBuilder()
            .setColor("#ff0000")
            .setDescription('➜ Only administrators can use this command!')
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

        const hideStatusPath = './hideStatus.json';
        let hideData = {};

        if (fs.existsSync(hideStatusPath)) {
            try {
                const rawData = fs.readFileSync(hideStatusPath, 'utf8');
                hideData = rawData.trim().length ? JSON.parse(rawData) : {};
            } catch (err) {
                console.error('[HIDE] Failed to read hideStatus.json:', err);
                hideData = {};
            }
        }

        const isEnabled = status === 'on';
        hideData[voiceChannel.id] = isEnabled;

        try {
            fs.writeFileSync(hideStatusPath, JSON.stringify(hideData, null, 4), 'utf8');
        } catch (err) {
            console.error('[HIDE] Failed to write hideStatus.json:', err);
            const Embed = new EmbedBuilder()
            .setColor("#ff0000")
            .setDescription('➜ Error saving changes.')
            .setTimestamp()
            return message.reply({embeds: [Embed]});
        }

        try {
            if (isEnabled) {
                // Hide channel for everyone
                await voiceChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
                    ViewChannel: false,
                });

                // Allow all admins to see the channel
                const adminRoles = message.guild.roles.cache.filter(r => r.permissions.has(PermissionsBitField.Flags.Administrator));
                for (const role of adminRoles.values()) {
                    await voiceChannel.permissionOverwrites.edit(role, {
                        ViewChannel: true,
                    });
                }

                const Embed = new EmbedBuilder()
                .setColor("#b500ba")
                .setDescription('➜ Voice channel is now hidden. Only admins can see it.')
                .setTimestamp()
                return message.reply({embeds: [Embed]});
            } else {
                // Show channel for everyone
                await voiceChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
                    ViewChannel: true,
                });

                // Reset admin roles overwrite
                const adminRoles = message.guild.roles.cache.filter(r => r.permissions.has(PermissionsBitField.Flags.Administrator));
                for (const role of adminRoles.values()) {
                    await voiceChannel.permissionOverwrites.edit(role, {
                        ViewChannel: null,
                    });
                }

                const Embed = new EmbedBuilder()
                    .setColor("#ff0000")
                    .setDescription('➜ Voice channel is now visible to everyone.')
                    .setTimestamp()
                return message.reply({embeds: [Embed]});
            }
        } catch (err) {
            console.error('[HIDE] Failed to update channel permissions:', err);

            const Embed = new EmbedBuilder()
            .setColor("#ff0000")
            .setDescription('➜ Error updating channel permissions.')
            .setTimestamp()
            return message.reply({embeds: [Embed]});
        }
    },
};
