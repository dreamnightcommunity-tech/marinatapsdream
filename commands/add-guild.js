const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'add-guild',
    },
    async execute(message, args) {
        // Check admin permission
        if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You do not have permission to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channelId = args[0];
        if (!channelId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please provide the ID of the voice channel.\nExample: `.v add-guild 123456789012345678`')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const configPath = './config.json';
        try {
            let config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            if (!config.guilds) config.guilds = {};
            
            const guildId = message.guild.id;
            config.guilds[guildId] = { mainChannelId: channelId };

            fs.writeFileSync(configPath, JSON.stringify(config, null, 4));

            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('✅ Guild Added Successfully')
                .setDescription(`This server has been configured for temp channels!`)
                .addFields(
                    { name: 'Server ID', value: guildId, inline: true },
                    { name: 'Main Channel ID', value: channelId, inline: true },
                    { name: 'Status', value: '✅ Active', inline: true }
                )
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        } catch (err) {
            console.error(err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ There was an error saving the configuration!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
