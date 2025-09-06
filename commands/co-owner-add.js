const { EmbedBuilder } = require('discord.js');
const fs = require('fs');

// Function to read temp channels data
function readTempChannels() {
    try {
        const tempChannelsPath = './tempChannels.json';
        if (fs.existsSync(tempChannelsPath)) {
            const data = fs.readFileSync(tempChannelsPath, 'utf8');
            return JSON.parse(data);
        }
        return {};
    } catch (error) {
        console.error('Error reading temp channels:', error);
        return {};
    }
}

// Function to save temp channels data
function saveTempChannels(data) {
    try {
        fs.writeFileSync('./tempChannels.json', JSON.stringify(data, null, 4));
        return true;
    } catch (error) {
        console.error('Error saving temp channels:', error);
        return false;
    }
}

module.exports = {
    data: {
        name: 'co-owner-add',
        aliases: ['coadd']
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const targetUser = message.mentions.members.first() || message.guild.members.cache.get(args[0]);

        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please mention a user or provide their ID to add as co-owner.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        if (targetUser.id === userId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You cannot add yourself as a co-owner.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if the user is in a voice channel
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a voice channel to use this command.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Get channel data
        const tempChannels = readTempChannels();
        const channelData = tempChannels[guildId]?.[voiceChannel.id];

        // Check if the user is the owner of the channel
        if (!channelData || channelData.owner !== userId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be the owner of this voice channel to add co-owners.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Prevent adding the main owner as co-owner
        if (targetUser.id === channelData.owner) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ This user is already the main owner of the channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Initialize coOwners array if it doesn't exist
        if (!channelData.coOwners) {
            channelData.coOwners = [];
        }

        // Check if user is already a co-owner
        if (channelData.coOwners.includes(targetUser.id)) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription(`➜ <@${targetUser.id}> is already a co-owner of this channel.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Add user as co-owner
        channelData.coOwners.push(targetUser.id);
        tempChannels[guildId][voiceChannel.id] = channelData;

        if (saveTempChannels(tempChannels)) {
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setDescription(`➜ Successfully added <@${targetUser.id}> as a co-owner of this channel.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        } else {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Failed to add co-owner. Please try again.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    }
};
