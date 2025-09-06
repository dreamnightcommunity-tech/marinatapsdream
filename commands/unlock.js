// const { PermissionsBitField, EmbedBuilder } = require('discord.js');
// const fs = require('fs');
// const { logChannelModified } = require('../utils/logger');

// module.exports = {
//     data: { name: 'unlock' },
//     async execute(message, args, client) {
//         const guildId = message.guild.id;
//         const userId = message.author.id;
//         const voiceChannel = message.member.voice.channel;

//         if (!voiceChannel) {
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ You must be in a temporary voice channel to use this command!')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed], ephemeral: true });
//         }

//         const channel = await message.guild.channels.fetch(voiceChannel.id);

//         const tempChannelsPath = './tempChannels.json';
//         let tempChannelsData;
//         try {
//             tempChannelsData = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
//         } catch (error) {
//             console.error('Failed to read tempChannels.json:', error);
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ An internal error occurred.')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed], ephemeral: true });
//         }

//         if (!tempChannelsData[guildId]?.[channel.id]) {
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed], ephemeral: true });
//         }

//         const channelOwnerId = tempChannelsData[guildId][channel.id].owner;
//         if (userId !== channelOwnerId) {
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ Only the channel owner can unlock the channel.')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed], ephemeral: true });
//         }

//         try {
//             // السماح للجميع بالاتصال مع الاحتفاظ بالإيموجي
//             await channel.permissionOverwrites.edit(message.guild.id, { Connect: true });

//             // تحديث حالة القفل
//             tempChannelsData[guildId][channel.id].locked = false;
//             fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4));

//             // Log channel unlock
//             await logChannelModified(message.guild, channel, 'Unlocked', message.member, 'Channel unlocked for everyone');

//             const embedSuccess = new EmbedBuilder()
//                 .setColor('#b500ba')
//                 .setDescription(`➜ Channel **${channel.name}** has been unlocked!`)
//                 .setTimestamp();
//             await message.channel.send({ embeds: [embedSuccess] });

//         } catch (error) {
//             console.error('Failed to unlock channel:', error);
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ There was an error trying to unlock the channel.')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed], ephemeral: true });
//         }
//     },
// };









const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const { logChannelModified } = require('../utils/logger');

module.exports = {
    data: { name: 'unlock' },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const voiceChannel = message.member.voice.channel;

        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a temporary voice channel to use this command!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channel = await message.guild.channels.fetch(voiceChannel.id);

        const tempChannelsPath = './tempChannels.json';
        let tempChannelsData;
        try {
            tempChannelsData = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
        } catch (error) {
            console.error('Failed to read tempChannels.json:', error);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ An internal error occurred.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        if (!tempChannelsData[guildId]?.[channel.id]) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channelData = tempChannelsData[guildId][channel.id];
        const isOwner = userId === channelData.owner;
        const isCoOwner = channelData.coOwners?.includes(userId);
        
        if (!isOwner && !isCoOwner) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ Only the channel owner or co-owners can unlock the channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Allow everyone to connect without removing lock emoji
            await channel.permissionOverwrites.edit(message.guild.id, { Connect: true });

            // Keep the lock emoji in the channel name if it exists
            const lockEmoji = '🕊️';
            const currentName = channel.name;
            // Don't change the name, just keep it as is to preserve the emoji
            // The emoji will stay in the name even when unlocked

            // Update lock status
            tempChannelsData[guildId][channel.id].locked = false;
            fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4));

            // Log channel unlock
            await logChannelModified(message.guild, channel, 'Unlocked', message.member, 'Channel unlocked for everyone');

            const embedSuccess = new EmbedBuilder()
                .setColor('#b500ba')
                .setDescription(`➜ Channel **${channel.name}** has been unlocked!`)
                .setTimestamp();
            await message.channel.send({ embeds: [embedSuccess] });

        } catch (error) {
            console.error('Failed to unlock channel:', error);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ There was an error trying to unlock the channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};


