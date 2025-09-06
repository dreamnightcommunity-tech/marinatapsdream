// const { EmbedBuilder } = require('discord.js');
// const fs = require('fs');

// // Send log message to configured log channel
// async function sendLog(guild, logData) {
//     try {
//         const config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));
//         const guildConfig = config.guilds[guild.id];
        
//         if (!guildConfig?.logChannelId) return;
        
//         const logChannel = await guild.channels.fetch(guildConfig.logChannelId);
//         if (!logChannel) return;
        
//         const embed = new EmbedBuilder()
//             .setColor(logData.color || '#b500ba')
//             .setTitle(logData.title || 'Channel Log')
//             .setDescription(logData.description)
//             .setTimestamp()
//             .setFooter({ text: 'Marina One Tap Logger' });
            
//         if (logData.fields) {
//             embed.addFields(logData.fields);
//         }
        
//         await logChannel.send({ embeds: [embed] });
        
//     } catch (error) {
//         console.error('Failed to send log:', error);
//     }
// }

// // Log channel creation
// async function logChannelCreated(guild, channel, user) {
//     await sendLog(guild, {
//         color: '#00ff00',
//         title: '📢 Channel Created',
//         description: `A new temporary voice channel has been created`,
//         fields: [
//             { name: 'Channel', value: channel.name, inline: true },
//             { name: 'Owner', value: user.displayName, inline: true },
//             { name: 'Channel ID', value: channel.id, inline: true }
//         ]
//     });
// }

// // Log channel deletion
// async function logChannelDeleted(guild, channelName, ownerName) {
//     await sendLog(guild, {
//         color: '#ff0000',
//         title: '🗑️ Channel Deleted',
//         description: `A temporary voice channel has been deleted`,
//         fields: [
//             { name: 'Channel', value: channelName, inline: true },
//             { name: 'Owner', value: ownerName, inline: true }
//         ]
//     });
// }

// // Log channel modification
// async function logChannelModified(guild, channel, action, user, details) {
//     await sendLog(guild, {
//         color: '#ffa500',
//         title: `⚙️ Channel ${action}`,
//         description: `Channel settings have been modified`,
//         fields: [
//             { name: 'Channel', value: channel.name, inline: true },
//             { name: 'Action', value: action, inline: true },
//             { name: 'User', value: user.displayName, inline: true },
//             { name: 'Details', value: details, inline: false }
//         ]
//     });
// }

// // Log member actions
// async function logMemberAction(guild, channel, action, targetUser, executor) {
//     await sendLog(guild, {
//         color: '#4169e1',
//         title: `👤 Member ${action}`,
//         description: `A member action has been performed`,
//         fields: [
//             { name: 'Channel', value: channel.name, inline: true },
//             { name: 'Action', value: action, inline: true },
//             { name: 'Target', value: targetUser.displayName, inline: true },
//             { name: 'Executor', value: executor.displayName, inline: true }
//         ]
//     });
// }

// module.exports = {
//     sendLog,
//     logChannelCreated,
//     logChannelDeleted,
//     logChannelModified,
//     logMemberAction
// }; 













const { EmbedBuilder } = require('discord.js');
const fs = require('fs');

// Send log message to configured log channel
async function sendLog(guild, logData) {
    try {
        const config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));
        const guildConfig = config.guilds[guild.id];
        
        if (!guildConfig?.logChannelId) return;
        
        const logChannel = await guild.channels.fetch(guildConfig.logChannelId);
        if (!logChannel) return;
        
        const embed = new EmbedBuilder()
            .setColor(logData.color || '#b500ba')
            .setTitle(logData.title || 'Channel Log')
            .setDescription(logData.description)
            .setTimestamp()
            .setFooter({ text: 'Marina One Tap Logger' });

        // Add executor/target avatar if provided
        if (logData.avatarUrl) {
            embed.setThumbnail(logData.avatarUrl);
        }

        // Add fields if provided
        if (logData.fields) {
            embed.addFields(logData.fields);
        }

        // Add action date and duration if provided
        const extraFields = [];
        if (logData.date) extraFields.push({ name: 'Date', value: logData.date, inline: true });
        if (logData.duration) extraFields.push({ name: 'Duration', value: logData.duration, inline: true });

        if (extraFields.length > 0) embed.addFields(extraFields);

        await logChannel.send({ embeds: [embed] });
        
    } catch (error) {
        console.error('Failed to send log:', error);
    }
}

// Log channel creation
async function logChannelCreated(guild, channel, user) {
    await sendLog(guild, {
        color: '#00ff00',
        title: '📢 Channel Created',
        description: `A new temporary voice channel has been created`,
        fields: [
            { name: 'Channel', value: channel.name, inline: true },
            { name: 'Owner', value: user.displayName, inline: true },
            { name: 'Channel ID', value: channel.id, inline: true }
        ],
        avatarUrl: user.displayAvatarURL({ dynamic: true }),
        date: new Date().toLocaleString()
    });
}

// Log channel deletion
async function logChannelDeleted(guild, channelName, owner) {
    // owner يمكن أن يكون Member أو string
    let ownerName = 'Unknown';
    let avatarUrl = guild.iconURL({ dynamic: true }); // صورة عامة للسيرفر إذا لم تتوفر

    if (owner) {
        if (typeof owner === 'string') {
            ownerName = owner;
        } else if (owner.displayName) {
            ownerName = owner.displayName;
            avatarUrl = owner.displayAvatarURL({ dynamic: true });
        }
    }

    await sendLog(guild, {
        color: '#ff0000',
        title: '🗑️ Channel Deleted',
        description: `A temporary voice channel has been deleted`,
        fields: [
            { name: 'Channel', value: channelName, inline: true },
            { name: 'Owner', value: ownerName, inline: true }
        ],
        avatarUrl: avatarUrl,
        date: new Date().toLocaleString()
    });
}

// Log channel modification
async function logChannelModified(guild, channel, action, user, details, duration) {
    await sendLog(guild, {
        color: '#ffa500',
        title: `⚙️ Channel ${action}`,
        description: `Channel settings have been modified`,
        fields: [
            { name: 'Channel', value: channel.name, inline: true },
            { name: 'Action', value: action, inline: true },
            { name: 'User', value: user.displayName, inline: true },
            { name: 'Details', value: details, inline: false }
        ],
        avatarUrl: user.displayAvatarURL({ dynamic: true }),
        date: new Date().toLocaleString(),
        duration: duration || null
    });
}

// Log member actions
async function logMemberAction(guild, channel, action, targetUser, executor, duration) {
    await sendLog(guild, {
        color: '#4169e1',
        title: `👤 Member ${action}`,
        description: `A member action has been performed`,
        fields: [
            { name: 'Channel', value: channel.name, inline: true },
            { name: 'Action', value: action, inline: true },
            { name: 'Target', value: targetUser.displayName, inline: true },
            { name: 'Executor', value: executor.displayName, inline: true }
        ],
        avatarUrl: executor.displayAvatarURL({ dynamic: true }),
        date: new Date().toLocaleString(),
        duration: duration || null
    });
}

module.exports = {
    sendLog,
    logChannelCreated,
    logChannelDeleted,
    logChannelModified,
    logMemberAction
};
