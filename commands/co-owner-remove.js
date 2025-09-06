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
        name: 'co-owner-remove',
        aliases: ['coremove']
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const targetUser = message.mentions.members.first() || message.guild.members.cache.get(args[0]);

        if (!targetUser) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Please mention a user or provide their ID to remove as co-owner.')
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

        const tempChannelsData = readTempChannels();
        const channelData = tempChannelsData[guildId]?.[voiceChannel.id];

        // Check if the user is the owner of the channel
        if (!channelData || channelData.owner !== userId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be the owner of this voice channel to remove co-owners.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Prevent removing the main owner
        if (targetUser.id === channelData.owner) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You cannot remove the main owner as a co-owner.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if there are any co-owners to remove
        if (!channelData.coOwners || channelData.coOwners.length === 0) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ There are no co-owners to remove from this channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if target user is a co-owner
        const coOwnerIndex = channelData.coOwners.indexOf(targetUser.id);
        if (coOwnerIndex === -1) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription(`➜ <@${targetUser.id}> is not a co-owner of this channel.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Remove user from co-owners
        channelData.coOwners.splice(coOwnerIndex, 1);
        tempChannelsData[guildId][voiceChannel.id] = channelData;

        if (saveTempChannels(tempChannelsData)) {
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setDescription(`➜ Successfully removed <@${targetUser.id}> as a co-owner of this channel.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        } else {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Failed to remove co-owner. Please try again.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    }
};
