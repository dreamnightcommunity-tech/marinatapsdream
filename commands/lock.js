// const { PermissionsBitField, EmbedBuilder } = require('discord.js');
// const fs = require('fs');
// const { logChannelModified } = require('../utils/logger');

// module.exports = {
//     data: { name: 'lock' },
//     async execute(message, args, client) {
//         const guildId = message.guild.id;
//         const userId = message.author.id;
//         const voiceChannel = message.member.voice.channel;

//         if (!voiceChannel) {
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ You must be in a temporary voice channel to use this command!')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed] });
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
//             return message.reply({ embeds: [embed] });
//         }

//         if (!tempChannelsData[guildId]?.[channel.id]) {
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed] });
//         }

//         const channelOwnerId = tempChannelsData[guildId][channel.id].owner;
//         if (userId !== channelOwnerId) {
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ Only the channel owner can lock the channel.')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed] });
//         }

//         try {
//             // Deny 'Connect' for everyone except owner
//             await channel.permissionOverwrites.edit(message.guild.id, { Connect: false });
//             await channel.permissionOverwrites.edit(userId, { Connect: true });

//             const lockEmoji = '🕊️';
//             const currentName = channel.name;
//             if (!currentName.includes(lockEmoji)) {
//                 await channel.setName(`${lockEmoji} ${currentName}`);
//             }

//             tempChannelsData[guildId][channel.id].locked = true;
//             fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4));

//             // Log channel lock
//             await logChannelModified(message.guild, channel, 'Locked', message.member, 'Channel locked for everyone except owner');

//             const embedSuccess = new EmbedBuilder()
//                 .setColor('#b500ba')
//                 .setDescription(`➜ Channel **${channel.name}** has been locked for everyone except the owner!`)
//                 .setTimestamp();
//             return message.channel.send({ embeds: [embedSuccess] });

//         } catch (error) {
//             console.error('Failed to lock channel:', error);
//             const embed = new EmbedBuilder()
//                 .setColor('#ff0000')
//                 .setDescription('➜ There was an error trying to lock the channel.')
//                 .setTimestamp();
//             return message.reply({ embeds: [embed] });
//         }
//     },
// };








const { PermissionsBitField, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const { logChannelModified } = require('../utils/logger');

module.exports = {
    data: { name: 'lock' },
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
                .setDescription('➜ Only the channel owner or co-owners can lock the channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Deny 'Connect' for everyone except owner and co-owners
            await channel.permissionOverwrites.edit(message.guild.id, { Connect: false });
            
            // Allow owner and co-owners to connect
            await channel.permissionOverwrites.edit(channelData.owner, { Connect: true });
            
            // Allow all co-owners to connect
            if (channelData.coOwners) {
                for (const coOwnerId of channelData.coOwners) {
                    await channel.permissionOverwrites.edit(coOwnerId, { Connect: true });
                }
            }

            const lockEmoji = '🕊️';
            const currentName = channel.name;

            // Add lock emoji if not already present
            if (!currentName.startsWith(lockEmoji)) {
                await channel.setName(`${lockEmoji} ${currentName}`);
            }

            tempChannelsData[guildId][channel.id].locked = true;
            fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4));

            // Log channel lock
            await logChannelModified(message.guild, channel, 'Locked', message.member, 'Channel locked for everyone except owner');

            const embedSuccess = new EmbedBuilder()
                .setColor('#b500ba')
                .setDescription(`➜ Channel **${channel.name}** has been locked for everyone except the owner and co-owners!`)
                .setTimestamp();
            return message.channel.send({ embeds: [embedSuccess] });

        } catch (error) {
            console.error('Failed to lock channel:', error);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ There was an error trying to lock the channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
