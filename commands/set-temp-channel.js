const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'set-temp-channel',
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
            const config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription(`➜ Please provide the ID of the voice channel.\nExample: \`${config.prefix} set-temp-channel 123456789012345678\``)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const configPath = './config.json';
        try {
            let config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            if (!config.guilds) config.guilds = {};
            config.guilds[message.guild.id] = { mainChannelId: channelId };

            fs.writeFileSync(configPath, JSON.stringify(config, null, 4));

            const embed = new EmbedBuilder()
                .setColor('#b500ba')
                .setDescription(`➜ Voice channel with ID **${channelId}** has been set as the temporary channel creator for this server.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        } catch (err) {
            console.error(err);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ There was an error saving the channel ID!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
