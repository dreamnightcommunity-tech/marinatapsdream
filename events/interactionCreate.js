// const { PermissionsBitField, ChannelType, ActionRowBuilder, UserSelectMenuBuilder, EmbedBuilder } = require('discord.js');
// const fs = require('fs');
// const config = require('../config.json');

// module.exports = async (client, interaction) => {
//     if (interaction.isButton()) {
//         const { customId, guildId, member, channel } = interaction;
//         const tempChannelsPath = './tempChannels.json';
//         let tempChannels = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));

//         const channelData = tempChannels[guildId]?.[channel.id];
//         if (!channelData) return;

//         // Check if user is owner or co-owner
//         const isOwner = member.user.id === channelData.owner;
//         const isCoOwner = channelData.coOwners?.includes(member.user.id);

//         if (!isOwner && !isCoOwner) {

//                     // Add 🔒 to channel name if not present
//                     if (!channel.name.startsWith('🔒')) {
//                         await channel.setName(`🔒 ${channel.name}`);
//                     }

//                     await interaction.editReply({ content: 'Channel has been locked for everyone except the owner!' });
//                     break;

//                 case 'unlock_channel':
//                     await updatePermissionsExcludingOwner('Connect', true);

//                     // Remove 🔒 from channel name if present
//                     if (channel.name.startsWith('🔒 ')) {
//                         await channel.setName(channel.name.replace('🔒 ', ''));
//                     }

//                     await interaction.editReply({ content: 'Channel has been unlocked for everyone!' });
//                     break;

//                 case 'vedio_off':
//                     await updatePermissionsExcludingOwner('Stream', false);
//                     await interaction.editReply({ content: 'Video streaming disabled for everyone except the owner.' });
//                     break;

//                 case 'vedio_on':
//                     await updatePermissionsExcludingOwner('Stream', true);
//                     await interaction.editReply({ content: 'Video streaming enabled for everyone!' });
//                     break;

//                 case 'activity_off':
//                     await updatePermissionsExcludingOwner('UseEmbeddedActivities', false);
//                     await interaction.editReply({ content: 'Embedded Activities disabled for everyone except the owner.' });
//                     break;

//                 case 'activity_on':
//                     await updatePermissionsExcludingOwner('UseEmbeddedActivities', true);
//                     await interaction.editReply({ content: 'Embedded Activities enabled for everyone!' });
//                     break;

//                 case 'volume_off':
//                     await updatePermissionsExcludingOwner('UseSoundboard', false);
//                     await interaction.editReply({ content: 'Soundboard disabled for everyone except the owner.' });
//                     break;

//                 case 'volume_on':
//                     await updatePermissionsExcludingOwner('UseSoundboard', true);
//                     await interaction.editReply({ content: 'Soundboard enabled for everyone!' });
//                     break;

//                 case 'transfer_ownership':
//                     const userSelectRow = new ActionRowBuilder()
//                         .addComponents(
//                             new UserSelectMenuBuilder()
//                                 .setCustomId('transfer_ownership_select')
//                                 .setPlaceholder('Select a member to transfer ownership to...')
//                                 .setMinValues(1)
//                                 .setMaxValues(1)
//                         );
//                     await interaction.editReply({
//                         content: 'Please select a member to transfer ownership.',
//                         components: [userSelectRow]
//                     });
//                     break;
//             }
//         } catch (err) {
//             console.error('Failed to handle button interaction:', err);
//             await interaction.editReply({ content: 'An error occurred while trying to perform this action!' });
//         }
//     }

//     if (interaction.isUserSelectMenu()) {
//         if (interaction.customId === 'transfer_ownership_select') {
//             const { guildId, channel, values } = interaction;
//             const tempChannelsPath = './tempChannels.json';
//             let tempChannels = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));

//             const channelData = tempChannels[guildId]?.[channel.id];
//             if (!channelData) return interaction.reply({ content: 'This is not a temporary channel.', ephemeral: true });

//             const newOwnerId = values[0];
//             const oldOwnerId = channelData.owner;

//             if (newOwnerId === oldOwnerId) {
//                 return interaction.reply({ content: 'You are already the owner of this channel!', ephemeral: true });
//             }

//             await interaction.deferReply({ ephemeral: true });

//             try {
//                 // Remove management permissions from old owner but keep connect
//                 await channel.permissionOverwrites.edit(oldOwnerId, {
//                     ManageChannels: null,
//                     MoveMembers: null,
//                     MuteMembers: null,
//                     DeafenMembers: null,
//                     Connect: true
//                 });

//                 // Give new owner full permissions
//                 await channel.permissionOverwrites.edit(newOwnerId, {
//                     ManageChannels: true,
//                     MoveMembers: true,
//                     MuteMembers: true,
//                     DeafenMembers: true,
//                     Connect: true,
//                     Stream: true,
//                     UseEmbeddedActivities: true,
//                     UseSoundboard: true
//                 });

//                 // Update tempChannels.json
//                 channelData.owner = newOwnerId;
//                 fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannels, null, 4));

//                 await interaction.editReply({ content: `Ownership has been transferred to <@${newOwnerId}>.`, components: [] });
//             } catch (err) {
//                 console.error('Failed to transfer ownership:', err);
//                 await interaction.editReply({ content: 'An error occurred while trying to transfer ownership!' });
//             }
//         }
//     }
// };












const { PermissionsBitField, ActionRowBuilder, UserSelectMenuBuilder, EmbedBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const fs = require('fs');

module.exports = async (client, interaction) => {
    const tempChannelsPath = './tempChannels.json';

    if (!interaction.isButton() && !interaction.isUserSelectMenu()) return;

    // Handle Help pagination buttons globally (not tied to temp channels)
    if (interaction.isButton() && interaction.customId.startsWith('help:')) {
        const parts = interaction.customId.split(':'); // [help, action, page]
        const action = parts[1];
        const currentPage = parseInt(parts[2] || '0', 10) || 0;

        // Define the same commands list as in commands/help.js
        const commands = [
            { name: '<a:__:1407414433596047492> .v help', value: '↪ Shows this list of available commands.' },
            { name: '<a:__:1407414433596047492> .v name', value: '↪ Change name your temp voice.' },
            { name: '<a:__:1407414433596047492> .v lock', value: '↪ Locks the voice channel to prevent other members from joining.' },
            { name: '<a:__:1407414433596047492> .v unlock', value: '↪ Unlocks the voice channel to allow everyone to join.' },
            { name: '<a:__:1407414433596047492> .v premit <@member> [id]', value: '↪ Grants a specific member permission to join the channel even if it\'s locked.' },
            { name: '<a:__:1407414433596047492> .v permall', value: '↪ Grants all members currently in the channel permission to join.' },
            { name: '<a:__:1407414433596047492> .v limit <number>', value: '↪ Sets a maximum limit on the number of members who can join the channel.' },
            { name: '<a:__:1407414433596047492> .v reject <@member> [id]', value: '↪ Kicks a member from the channel and prevents them from joining again.' },
            { name: '<a:__:1407414433596047492> .v owner', value: '↪ Shows the current channel owner information.' },
            { name: '<a:__:1407414433596047492> .v claim', value: '↪ Claims ownership of the channel if the current owner has left the server.' },
            { name: '<a:__:1407414433596047492> .v transfer <@member> [id]', value: '↪ Transfers ownership of the channel to another member.' },
            { name: '<a:__:1407414433596047492> .v co-owner-add <@member>', value: '↪ Adds a co-owner to help manage the channel.' },
            { name: '<a:__:1407414433596047492> .v co-owner-remove <@member>', value: '↪ Removes a co-owner from the channel.' },
            { name: '<a:__:1407414433596047492> .v sb <on|off>', value: '↪ Enables or disables the Soundboard in the channel.' },
            { name: '<a:__:1407414433596047492> .v activity <on|off>', value: '↪ Enables or disables Embedded Activities in the channel.' },
            { name: '<a:__:1407414433596047492> .v vedio <on|off>', value: '↪ Enables or disables video and live streaming in the channel.' },
            { name: '<a:__:1407414433596047492> .v set-channel-log #channel', value: '↪ Sets the log channel for tracking all channel activities (Admin only).' },
            { name: '<a:__:1407414433596047492> .v bl <@member> [id]', value: '↪ Adds a member to the blacklist, preventing them from joining your temporary channels.' },
            { name: '<a:__:1407414433596047492> .v bl-remove <@member> [id]', value: '↪ Removes a member from the blacklist.' },
            { name: '<a:__:1407414433596047492> .v bl-list', value: '↪ Shows the list of users you blacklisted from YOUR channels only.' },
            { name: '<a:__:1407414433596047492> .v reject-channel <#channel>', value: '↪ Sets a channel where blacklisted users will be moved (Admin only).' },
        ];

        const pageSize = 10;
        const totalPages = Math.max(1, Math.ceil(commands.length / pageSize));
        let page = currentPage;
        if (action === 'next') page = Math.min(totalPages - 1, currentPage + 1);
        if (action === 'prev') page = Math.max(0, currentPage - 1);

        const slice = commands.slice(page * pageSize, page * pageSize + pageSize);

        const helpEmbed = new EmbedBuilder()
            .setColor('#b500ba')
            .setTitle('<a:pnl_danceUwU:1407325831419924582> Temporary Voice Channel Commands')
            .setDescription('Here is a list of all commands you can use in temporary voice channels.')
            .addFields(slice.map(c => ({ name: c.name, value: c.value, inline: false })))
            .setFooter({ text: `Page ${page + 1}/${totalPages}` });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`help:prev:${page}`).setEmoji('<a:60622hellokittydance:1407182117468639303>').setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
            new ButtonBuilder().setCustomId(`help:next:${page}`).setEmoji('<a:60622hellokittydance:1407182117468639303>').setStyle(ButtonStyle.Secondary).setDisabled(page >= totalPages - 1)
        );

        return interaction.update({ embeds: [helpEmbed], components: [row] }).catch(() => {});
    }

    let tempChannels = fs.existsSync(tempChannelsPath)
        ? JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'))
        : {};

    const { guildId, member, channel } = interaction;
    const channelData = tempChannels[guildId]?.[channel.id];
    if (!channelData) return;

    // Check if user is owner or co-owner
    const isOwner = member.user.id === channelData.owner;
    const isCoOwner = channelData.coOwners?.includes(member.user.id);

    if (interaction.isButton() && !isOwner && !isCoOwner) {
        return interaction.reply({ content: 'Only the channel owner or co-owners can use these buttons!', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // Update permissions helper
    const updatePermissions = async () => {
        // Update owner permissions
        await channel.permissionOverwrites.edit(channelData.owner, {
            Connect: true,
            Stream: true,
            UseEmbeddedActivities: true,
            UseSoundboard: true,
            ViewChannel: true,
            Speak: true
        });

        // Update co-owners permissions
        if (channelData.coOwners) {
            for (const coOwnerId of channelData.coOwners) {
                await channel.permissionOverwrites.edit(coOwnerId, {
                    Connect: true,
                    Stream: true,
                    UseEmbeddedActivities: true,
                    UseSoundboard: true,
                    ViewChannel: true,
                    Speak: true
                }).catch(console.error);
            }
        }
    };

    try {
        if (interaction.isButton()) {
            switch (interaction.customId) {
                case 'lock_channel':
                    await channel.permissionOverwrites.edit(guildId, { Connect: false });
                    const lockEmoji = '🕊️';
                    if (!channel.name.startsWith(lockEmoji)) {
                        await channel.setName(`${lockEmoji} ${channel.name}`);
                    }
                    channelData.locked = true;
                    await updatePermissions();
                    break;
                case 'unlock_channel':
                    await channel.permissionOverwrites.edit(guildId, { Connect: true });
                    channelData.locked = false;
                    await updatePermissions();
                    break;
                case 'video_off':
                    await channel.permissionOverwrites.edit(guildId, { Stream: false });
                    await updatePermissions();
                    break;
                case 'video_on':
                    await channel.permissionOverwrites.edit(guildId, { Stream: true });
                    await updatePermissions();
                    break;
                case 'activity_off':
                    await channel.permissionOverwrites.edit(guildId, { UseEmbeddedActivities: false });
                    await updatePermissions();
                    break;
                case 'activity_on':
                    await channel.permissionOverwrites.edit(guildId, { UseEmbeddedActivities: true });
                    await updatePermissions();
                    break;
                case 'soundboard_off':
                    await channel.permissionOverwrites.edit(guildId, { UseSoundboard: false });
                    await updatePermissions();
                    break;
                case 'soundboard_on':
                    await channel.permissionOverwrites.edit(guildId, { UseSoundboard: true });
                    await updatePermissions();
                    break;
                case 'transfer_ownership':
                    const userSelectRow = new ActionRowBuilder().addComponents(
                        new UserSelectMenuBuilder()
                            .setCustomId('transfer_ownership_select')
                            .setPlaceholder('Select a member to transfer ownership to...')
                            .setMinValues(1)
                            .setMaxValues(1)
                    );
                    return interaction.editReply({ content: 'Select a member to transfer ownership.', components: [userSelectRow] });
            }

            fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannels, null, 4));
            await interaction.editReply({ content: 'Action executed successfully!', components: [] });
        }

        // Transfer ownership
        if (interaction.isUserSelectMenu() && interaction.customId === 'transfer_ownership_select') {
            const newOwnerId = interaction.values[0];
            const oldOwnerId = channelData.owner;
            if (newOwnerId === oldOwnerId) return interaction.editReply({ content: 'You are already the owner!', components: [] });

            await channel.permissionOverwrites.edit(oldOwnerId, {
                Connect: true,
                Stream: true,
                UseEmbeddedActivities: true,
                UseSoundboard: true
            });

            await channel.permissionOverwrites.edit(newOwnerId, {
                Connect: true,
                Stream: true,
                UseEmbeddedActivities: true,
                UseSoundboard: true
            });

            channelData.owner = newOwnerId;
            fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannels, null, 4));

            // Re-send the control panel message with new owner
            const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
            
            // Create control panel embed
            function createControlPanelEmbed(user) {
                return new EmbedBuilder()
                    .setColor('#7800C7')
                    .setTitle(`Welcome to ${user.displayName}'s Room!`)
                    .setDescription(`• If you want support or anything, you can contact the developer <@1108845317132124321>.\n\nEnjoy managing your voice channels with me!`)
                    .setImage('https://ik.imagekit.io/gwqqjru7p/onetap.gif?updatedAt=1755271990900')
                    .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                    .addFields(
                        { name: 'Channel Owner', value: user.displayName, inline: true },
                        { name: 'Commands', value: '.v help', inline: true }
                    )
                    .setTimestamp()
                    .setFooter({ text: `Created for ${user.displayName}` });
            }

            // Create control panel buttons
            function createControlButtons() {
                const row1 = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder().setCustomId('lock_channel').setEmoji('1405506748248494150').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId('unlock_channel').setEmoji('1405506750400040991').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId('video_off').setEmoji('1405506740958531706').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId('video_on').setEmoji('1405506738568036474').setStyle(ButtonStyle.Secondary)
                    );

                const row2 = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder().setCustomId('activity_on').setEmoji('1405506727478034503').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId('activity_off').setEmoji('1405506730280091669').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId('soundboard_on').setEmoji('1405506732519591936').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId('soundboard_off').setEmoji('1405506735573176451').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId('transfer_ownership').setEmoji('1405506724680699954').setStyle(ButtonStyle.Secondary)
                    );

                return [row1, row2];
            }

            // Delete old control panel messages to avoid duplicates
            try {
                const messages = await channel.messages.fetch({ limit: 10 });
                const botMessages = messages.filter(msg => msg.author.id === client.user.id && msg.embeds.length > 0);
                if (botMessages.size > 0) {
                    await channel.bulkDelete(botMessages);
                }
            } catch (error) {
                console.log('Could not delete old messages:', error);
            }

            // Get the new owner
            const newOwner = await interaction.guild.members.fetch(newOwnerId).catch(() => null);
            
            if (newOwner) {
                // Send new control panel message with new owner
                const controlPanel = createControlPanelEmbed(newOwner);
                const buttons = createControlButtons();
                await channel.send({ content: `${newOwner}`, embeds: [controlPanel], components: buttons });
            }

            await interaction.editReply({ content: `Ownership transferred to <@${newOwnerId}>.`, components: [] });
        }
    } catch (err) {
        console.error(err);
        await interaction.editReply({ content: 'An error occurred!' });
    }
};

