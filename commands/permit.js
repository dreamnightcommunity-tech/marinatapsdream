const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'permit',
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const channel = message.member.voice.channel;

        // Not in voice channel
        if (!channel) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ You must be in a temporary voice channel to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Bot perms check
        const botMember = message.guild.members.me || await message.guild.members.fetchMe().catch(() => null);
        if (!botMember?.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ I need the Manage Channels permission to update channel permissions.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Read temp channels file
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

        // Get target member
        const targetArg = args[0];
        const targetMember = message.mentions.members.first()
            || (targetArg ? await message.guild.members.fetch(targetArg).catch(() => null) : null);

        if (!targetMember) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Please mention a valid member or provide their ID to grant permission.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Allow the member to connect
            await channel.permissionOverwrites.edit(targetMember, { Connect: true });

            const embed = new EmbedBuilder()
                .setColor("#b500ba")
                .setDescription(`➜ Permission to join the channel has been granted to ${targetMember}.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Failed to permit member:', error);
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ There was an error trying to grant permission.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
