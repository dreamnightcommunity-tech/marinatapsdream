const { EmbedBuilder } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'reject-channel',
        description: 'Sets the channel where blacklisted users will be moved',
        options: [
            {
                name: 'channel',
                type: 7, // CHANNEL type
                description: 'The channel where blacklisted users will be moved',
                required: true
            }
        ]
    },

    async execute(message, args, client) {
        // Check if user has admin permissions
        if (!message.member.permissions.has('ADMINISTRATOR')) {
            return message.reply('❌ You need administrator permissions to use this command.');
        }

        // Get channel from mention or ID
        let channel;
        const channelMention = message.mentions.channels.first();
        const channelId = args[0]?.match(/\d+/)?.[0];

        if (channelMention) {
            channel = channelMention;
        } else if (channelId) {
            try {
                channel = await message.guild.channels.fetch(channelId);
            } catch (error) {
                console.error('Error fetching channel:', error);
                return message.reply('❌ Could not find a channel with that ID.');
            }
        } else {
            return message.reply('❌ Please mention a channel or provide a channel ID.');
        }

        // Make sure it's a voice channel
        if (channel.type !== 2) { // 2 = GUILD_VOICE
            return message.reply('❌ The rejection channel must be a voice channel.');
        }

        // Update config
        const configPath = './config.json';
        let config = {};

        try {
            if (fs.existsSync(configPath)) {
                const configData = fs.readFileSync(configPath, 'utf8');
                config = configData ? JSON.parse(configData) : { guilds: {} };
            }

            if (!config.guilds) config.guilds = {};
            if (!config.guilds[message.guild.id]) config.guilds[message.guild.id] = {};

            // Save the rejection channel ID
            config.guilds[message.guild.id].rejectionChannelId = channel.id;

            fs.writeFileSync(configPath, JSON.stringify(config, null, 4));

            const successEmbed = new EmbedBuilder()
                .setColor('#00ff00')
                .setDescription(`✅ Successfully set ${channel} as the rejection channel.`);

            return message.reply({ embeds: [successEmbed] });
        } catch (error) {
            console.error('Error updating config:', error);
            return message.reply('❌ An error occurred while updating the configuration.');
        }
    },
};
