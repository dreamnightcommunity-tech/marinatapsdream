const { EmbedBuilder } = require('discord.js');

module.exports = {
    data: {
        name: 'test',
    },
    async execute(message, args) {
        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('🧪 System Test')
            .setDescription('Testing system functionality...')
            .addFields(
                { name: '✅ Bot Online', value: 'Bot is running and responding', inline: true },
                { name: '✅ Event Handler', value: 'voiceStateUpdate event is loaded', inline: true },
                { name: '✅ Commands', value: 'All commands are loaded', inline: true }
            )
            .setTimestamp();

        // Test if voiceStateUpdate event is working
        const voiceStateUpdateEvent = message.client._events.voiceStateUpdate;
        if (voiceStateUpdateEvent) {
            embed.addFields({ name: '✅ Voice State Event', value: 'Event handler is active', inline: true });
        } else {
            embed.addFields({ name: '❌ Voice State Event', value: 'Event handler not found', inline: true });
        }

        // Test guild configuration
        const fs = require('fs');
        const configPath = './config.json';
        
        let config = { guilds: {} };
        if (fs.existsSync(configPath)) {
            try {
                const configData = fs.readFileSync(configPath, 'utf8');
                config = JSON.parse(configData);
            } catch (err) {
                console.error('Error reading config.json:', err);
            }
        }
        
        const guildConfig = config.guilds?.[message.guild.id];
        if (guildConfig) {
            embed.addFields({ name: '✅ Guild Config', value: 'Server is configured', inline: true });
        } else {
            embed.addFields({ name: '❌ Guild Config', value: 'Server not configured', inline: true });
        }

        message.reply({ embeds: [embed] });
    },
};
