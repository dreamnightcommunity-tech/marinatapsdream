const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: { name: 'set-channel-log' },
    async execute(message, args, client) {
        // Check if user has admin permissions
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You need Administrator permissions to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if channel is mentioned
        const mentionedChannel = message.mentions.channels.first();
        if (!mentionedChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please mention a channel: `.v set-channel-log #channel`')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if mentioned channel is a text channel
        if (mentionedChannel.type !== 0) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please mention a text channel!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Update config.json
            const configPath = './config.json';
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            
            if (!config.guilds[message.guild.id]) {
                config.guilds[message.guild.id] = {};
            }
            
            config.guilds[message.guild.id].logChannelId = mentionedChannel.id;
            
            fs.writeFileSync(configPath, JSON.stringify(config, null, 4));

            const embed = new EmbedBuilder()
                .setColor('#b500ba')
                .setDescription(`➜ Log channel has been set to ${mentionedChannel}`)
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Failed to set log channel:', error);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ An error occurred while setting the log channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
}; 