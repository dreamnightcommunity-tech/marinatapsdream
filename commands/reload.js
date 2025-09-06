const { PermissionsBitField, EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'reload',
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

        try {
            // Read config file directly
            const fs = require('fs');
            const configPath = './config.json';
            
            if (!fs.existsSync(configPath)) {
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ config.json file not found!')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }
            
            const configData = fs.readFileSync(configPath, 'utf8');
            const config = JSON.parse(configData);
            
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('🔄 Configuration Reloaded')
                .setDescription('Configuration has been reloaded successfully!')
                .addFields(
                    { name: 'Configured Guilds', value: Object.keys(config.guilds || {}).length.toString(), inline: true },
                    { name: 'Current Guild', value: message.guild.id, inline: true },
                    { name: 'Status', value: config.guilds?.[message.guild.id] ? '✅ Configured' : '❌ Not Configured', inline: true }
                )
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        } catch (err) {
            console.error(err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ There was an error reloading the configuration!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
