const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'debug-config',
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

        const configPath = './config.json';
        
        if (!fs.existsSync(configPath)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Config File Not Found')
                .setDescription('config.json file does not exist!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            const configData = fs.readFileSync(configPath, 'utf8');
            const config = JSON.parse(configData);
            
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('🔍 Config Debug Info')
                .setDescription('Configuration file contents:')
                .addFields(
                    { name: 'File Exists', value: '✅ Yes', inline: true },
                    { name: 'File Size', value: `${configData.length} characters`, inline: true },
                    { name: 'Current Guild', value: message.guild.id, inline: true },
                    { name: 'Configured Guilds', value: Object.keys(config.guilds || {}).length.toString(), inline: true },
                    { name: 'Guild Status', value: config.guilds?.[message.guild.id] ? '✅ Configured' : '❌ Not Configured', inline: true }
                )
                .setTimestamp();

            // Add guild list
            if (config.guilds && Object.keys(config.guilds).length > 0) {
                const guildList = Object.entries(config.guilds).map(([guildId, guildConfig]) => {
                    const isCurrent = guildId === message.guild.id ? ' (Current)' : '';
                    return `• ${guildId}${isCurrent}: ${guildConfig.mainChannelId}`;
                }).join('\n');
                
                embed.addFields({ name: 'Guild List', value: guildList, inline: false });
            } else {
                embed.addFields({ name: 'Guild List', value: 'No guilds configured', inline: false });
            }

            // Add raw config data
            embed.addFields({ 
                name: 'Raw Config Data', 
                value: '```json\n' + JSON.stringify(config, null, 2).substring(0, 1000) + '```', 
                inline: false 
            });

            return message.reply({ embeds: [embed] });
        } catch (err) {
            console.error('Error reading config:', err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Config Error')
                .setDescription(`Error reading config.json: ${err.message}`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
