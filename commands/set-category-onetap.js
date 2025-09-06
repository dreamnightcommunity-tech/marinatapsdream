const { EmbedBuilder, ChannelType } = require('discord.js');
const fs = require('fs');

// Function to read config file
function readConfig() {
    try {
        const configPath = './config.json';
        if (fs.existsSync(configPath)) {
            const configData = fs.readFileSync(configPath, 'utf8');
            return JSON.parse(configData);
        }
        return { guilds: {} };
    } catch (error) {
        console.error('[CONFIG] Error reading config:', error);
        return { guilds: {} };
    }
}

// Function to save config
function saveConfig(config) {
    try {
        fs.writeFileSync('./config.json', JSON.stringify(config, null, 4));
        return true;
    } catch (error) {
        console.error('[CONFIG] Error saving config:', error);
        return false;
    }
}

module.exports = {
    data: {
        name: 'set-category-onetap',
    },
    async execute(message, args, client) {
        // Check if user has administrator permissions
        if (!message.member.permissions.has('ADMINISTRATOR')) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You need administrator permissions to use this command.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const categoryId = args[0];
        if (!categoryId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please provide a category ID.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if the provided ID is a valid category
        const category = await message.guild.channels.fetch(categoryId).catch(() => null);
        if (!category || category.type !== ChannelType.GuildCategory) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please provide a valid category ID.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const config = readConfig();
        const guildId = message.guild.id;
        
        // Initialize guild config if it doesn't exist
        if (!config.guilds[guildId]) {
            config.guilds[guildId] = {};
        }

        // Update the category ID
        config.guilds[guildId].tempCategoryId = categoryId;
        
        // Save config
        if (saveConfig(config)) {
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setDescription(`➜ Temporary channels will now be created in the **${category.name}** category.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        } else {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Failed to update configuration. Please try again.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    }
};
