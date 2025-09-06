const { EmbedBuilder } = require('discord.js');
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

module.exports = {
    data: {
        name: 'bl-list',
        aliases: ['bl-list', 'my-bl', 'blacklist-list']
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;

        const config = readConfig();
        const userList = config.guilds?.[guildId]?.userBlacklists?.[userId] || [];

        // Build display list
        let lines = [];
        for (const id of userList) {
            // Try to resolve username/display
            let tag = `<@${id}>`;
            try {
                const member = await message.guild.members.fetch(id);
                if (member) {
                    tag = `${member.user.tag} (${member})`;
                }
            } catch {}
            lines.push(`• ${tag}`);
        }

        const embed = new EmbedBuilder()
            .setColor('#b500ba')
            .setTitle("<a:pnl_danceUwU:1407325831419924582> Your Channels' Blacklist")
            .setDescription(
                userList.length === 0
                    ? 'No users are currently blacklisted from your channels.'
                    : lines.slice(0, 50).join('\n') // prevent overly long lists
            )
            .addFields(
                { name: '<a:On:1407182497803931779> Total', value: String(userList.length), inline: true }
            )
            .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `${message.member.displayName}` })
            .setTimestamp();

        return message.reply({ embeds: [embed] });
    }
};
