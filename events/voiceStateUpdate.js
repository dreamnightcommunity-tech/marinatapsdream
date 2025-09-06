const { PermissionsBitField, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
const fs = require('fs');
const { logChannelCreated, logChannelDeleted } = require('../utils/logger');

// In-memory locks to prevent duplicate creations/deletions due to rapid events
const creatingForMember = new Set();

// Function to read config file
function readConfig() {
    try {
        const configPath = './config.json';
        if (fs.existsSync(configPath)) {
            const configData = fs.readFileSync(configPath, 'utf8');
            return JSON.parse(configData);
        } else {
            console.error('[CONFIG] config.json file not found');
            return { guilds: {} };
        }
    } catch (error) {
        console.error('[CONFIG] Error reading config.json:', error);
        return { guilds: {} };
    }
}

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

// Remove channel data from JSON files
function removeChannelData(channelId) {
    const files = ['./activityStatus.json', './soundboardStatus.json', './videoStatus.json', './hideStatus.json'];
    files.forEach(path => {
        if (fs.existsSync(path)) {
            let data = {};
            try {
                const raw = fs.readFileSync(path, 'utf8');
                data = raw.trim().length ? JSON.parse(raw) : {};
            } catch { data = {}; }

            if (data[channelId] !== undefined) {
                delete data[channelId];
                fs.writeFileSync(path, JSON.stringify(data, null, 4));
            }
        }
    });
}

// Check if a user is blacklisted from a channel owner's channels (per-owner blacklist)
async function isUserBlacklisted(guildId, userId, channelOwnerId) {
    try {
        const config = readConfig();
        const guildConfig = config.guilds?.[guildId];
        if (!guildConfig) return false;

        // Per-owner blacklist structure: userBlacklists[ownerId] = [userIds]
        const ownerBlacklist = guildConfig.userBlacklists?.[channelOwnerId];
        const isOwnerBlacklisted = Array.isArray(ownerBlacklist) && ownerBlacklist.includes(userId);

        return !!isOwnerBlacklisted;
    } catch (error) {
        console.error('Error checking blacklist:', error);
        return false;
    }
}

// Check if a user is whitelisted for a channel owner's channels
async function isUserWhitelisted(guildId, userId, channelOwnerId) {
    try {
        const config = readConfig();
        const guildConfig = config.guilds?.[guildId];
        if (!guildConfig) return false;
        
        // Check if the user is in the channel owner's whitelist
        const isWhitelisted = guildConfig.whitelist?.[channelOwnerId]?.includes(userId);
        
        // Check if user is a co-owner of the channel
        const tempChannelsPath = './tempChannels.json';
        if (fs.existsSync(tempChannelsPath)) {
            const tempChannelsData = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
            const channelData = Object.values(tempChannelsData[guildId] || {}).find(
                data => data.owner === channelOwnerId || data.coOwners?.includes(userId)
            );
            
            if (channelData) {
                return true; // User is a co-owner
            }
        }
        
        return !!isWhitelisted;
    } catch (error) {
        console.error('Error checking whitelist:', error);
        return false;
    }
}

// Main event
module.exports = async (client, oldState, newState) => {
    const guildId = newState.guild?.id || oldState.guild?.id;
    if (!guildId) return;

    const config = readConfig();
    const guildConfig = config.guilds?.[guildId];
    if (!guildConfig) return;

    const mainChannelId = guildConfig.mainChannelId;
    if (!mainChannelId) return;

    const tempChannelsPath = './tempChannels.json';
    let tempChannelsData = fs.existsSync(tempChannelsPath)
        ? JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'))
        : {};
    if (!tempChannelsData[guildId]) tempChannelsData[guildId] = {};

    // User joins a channel
    if (newState.channelId && !oldState.channelId) {
        const channelId = newState.channelId;
        const userId = newState.member.id;
        
        // Check if this is a temporary channel with an owner
        if (tempChannelsData[guildId][channelId]) {
            const channelOwnerId = tempChannelsData[guildId][channelId].owner;
            const isLocked = tempChannelsData[guildId][channelId].isLocked;
            
            // Check if user is the owner, a co-owner, or whitelisted
            if (userId !== channelOwnerId) {
                const isCoOwner = tempChannelsData[guildId][channelId]?.coOwners?.includes(userId);
                const isWhitelisted = await isUserWhitelisted(guildId, userId, channelOwnerId);
                
                // If channel is locked and user is not whitelisted/co-owner, prevent joining
                if (isLocked && !isWhitelisted && !isCoOwner) {
                    // Move user back to their previous channel or disconnect them
                    const previousChannel = oldState.channel;
                    if (previousChannel) {
                        await newState.member.voice.setChannel(previousChannel, 'Channel is locked');
                    } else {
                        await newState.member.voice.disconnect('Channel is locked');
                    }
                    
                    // Send a message to the user
                    try {
                        await newState.member.send({
                            embeds: [new EmbedBuilder()
                                .setColor('#ff0000')
                                .setDescription(`You cannot join this channel as it is locked.`)
                                .setTimestamp()
                            ]
                        });
                    } catch (error) {
                        console.error('Failed to send DM to user:', error);
                    }
                    return;
                }
                
                // Check if user is blacklisted (even if channel is unlocked)
                const isBlacklisted = await isUserBlacklisted(guildId, userId, channelOwnerId);
                if (isBlacklisted) {
                    await newState.member.voice.disconnect('You are blacklisted from this channel');
                    
                    try {
                        await newState.member.send({
                            embeds: [new EmbedBuilder()
                                .setColor('#ff0000')
                                .setDescription(`You have been blacklisted from joining this channel.`)
                                .setTimestamp()
                            ]
                        });
                    } catch (error) {
                        console.error('Failed to send DM to user:', error);
                    }
                    return;
                }
            }
            
            // Check if channel is locked
            if (isLocked) {
                // Check if user is whitelisted or co-owner
                const isWhitelisted = await isUserWhitelisted(guildId, userId, channelOwnerId);
                const isCoOwner = tempChannelsData[guildId][channelId]?.coOwners?.includes(userId);
                
                // If user is not whitelisted/co-owner and not the owner, prevent joining
                if (userId !== channelOwnerId && !isWhitelisted && !isCoOwner) {
                    // Move user back to their previous channel or disconnect them
                    const previousChannel = oldState.channel;
                    if (previousChannel) {
                        await newState.member.voice.setChannel(previousChannel, 'Channel is locked');
                    } else {
                        await newState.member.voice.disconnect('Channel is locked');
                    }
                    
                    // Send a message to the user
                    try {
                        await newState.member.send({
                            embeds: [new EmbedBuilder()
                                .setColor('#ff0000')
                                .setDescription(`You cannot join this channel as it is locked.`)
                                .setTimestamp()
                            ]
                        });
                    } catch (error) {
                        console.error('Failed to send DM to user:', error);
                    }
                    return;
                }
            }
            
            // Check if user is blacklisted
            const isBlacklisted = await isUserBlacklisted(guildId, userId, channelOwnerId);
            if (isBlacklisted) {
                // Get the rejection channel from config or use the main channel as fallback
                const rejectionChannelId = config.guilds[guildId]?.rejectionChannelId || 
                                        config.guilds[guildId]?.mainChannelId;
                
                if (rejectionChannelId) {
                    const rejectionChannel = await newState.guild.channels.fetch(rejectionChannelId).catch(() => null);
                    if (rejectionChannel) {
                        await newState.member.voice.setChannel(rejectionChannel, 'You are blacklisted from this channel');
                        
                        // Send a message to the user
                        try {
                            await newState.member.send({
                                embeds: [new EmbedBuilder()
                                    .setColor('#ff0000')
                                    .setDescription(`You have been blacklisted from joining this channel.`)
                                    .setTimestamp()
                                ]
                            });
                        } catch (error) {
                            console.error('Failed to send DM to user:', error);
                        }
                        return;
                    }
                }
                
                // If no rejection channel is set, just disconnect the user
                await newState.member.voice.disconnect('You are blacklisted from this channel');
                
                // Send a message to the user
                try {
                    await newState.member.send({
                        embeds: [new EmbedBuilder()
                            .setColor('#ff0000')
                            .setDescription(`You have been blacklisted from joining this channel.`)
                            .setTimestamp()
                        ]
                    });
                } catch (error) {
                    console.error('Failed to send DM to user:', error);
                }
                return;
            }
        }
    }

    // User joins main channel (only on transition) and create a temp channel
    if (newState.channelId === mainChannelId && oldState.channelId !== mainChannelId) {
        // Prevent duplicate creations per member
        if (creatingForMember.has(newState.id)) return;
        creatingForMember.add(newState.id);
        const botMember = newState.guild.members.cache.get(client.user.id);
        if (!botMember?.permissions.has(PermissionsBitField.Flags.ManageChannels)) return;

        // Re-validate the member is still in the main channel to avoid races
        const freshMember = await newState.guild.members.fetch(newState.id).catch(() => null);
        if (!freshMember || freshMember.voice.channelId !== mainChannelId) { creatingForMember.delete(newState.id); return; }

        const originChannel = await newState.guild.channels.fetch(mainChannelId).catch(() => null);
        if (!originChannel) { creatingForMember.delete(newState.id); return; }

        // Previously, we reused an existing temp channel for the owner if it still existed.
        // This caused users to be moved back to their old channel when trying to create a new one.
        // Behavior changed: always create a new temp channel when joining the main channel.
        // We still clean up any stale entries (channels that no longer exist) to keep data healthy.
        try {
            const ownedEntries = Object.entries(tempChannelsData[guildId] || {}).filter(([, data]) => data.owner === freshMember.user.id);
            for (const [chId] of ownedEntries) {
                const ch = await newState.guild.channels.fetch(chId).catch(() => null);
                if (!ch) {
                    delete tempChannelsData[guildId][chId];
                }
            }
            fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4));
        } catch {}

        const permissionOverwrites = originChannel.permissionOverwrites.cache.map(po => ({
            id: po.id,
            allow: po.allow.toArray(),
            deny: po.deny.toArray()
        }));

        try {
            const newVoiceChannel = await newState.guild.channels.create({
                name: `${freshMember.displayName}'s Room`,
                type: ChannelType.GuildVoice,
                parent: originChannel.parent,
                bitrate: originChannel.bitrate,
                userLimit: originChannel.userLimit,
                permissionOverwrites
            });

            // Attempt to move; user may have left in the meantime
            try {
                if ((freshMember.voice.channelId || null) === mainChannelId) {
                    await freshMember.voice.setChannel(newVoiceChannel);
                } else {
                    // User left before move; clean up the created channel
                    await newVoiceChannel.delete().catch(() => {});
                    creatingForMember.delete(newState.id);
                    return;
                }
            } catch (moveErr) {
                const code = moveErr?.rawError?.code || moveErr?.code;
                if (code === 40032) {
                    // Target user not connected; delete orphan channel silently
                    await newVoiceChannel.delete().catch(() => {});
                    creatingForMember.delete(newState.id);
                    return;
                }
                throw moveErr;
            }

            const controlPanel = createControlPanelEmbed(freshMember);
            const buttons = createControlButtons();

            await newVoiceChannel.send({ content: `${freshMember}`, embeds: [controlPanel], components: buttons });

            tempChannelsData[guildId][newVoiceChannel.id] = {
                owner: freshMember.user.id,
                isLocked: false,
                isHidden: false,
                originChannelId: originChannel.id
            };

            fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4));

            await logChannelCreated(newState.guild, newVoiceChannel, freshMember);
        } catch (err) {
            console.error('[VOICE STATE UPDATE] Failed to create/manage channel:', err);
        } finally {
            creatingForMember.delete(newState.id);
        }
    }

    // User leaves temp channel
    if (oldState.channelId && tempChannelsData[guildId]?.[oldState.channelId]) {
        try {
            // Fetch channel fresh to ensure accurate member count (no delay; delete instantly)
            const channel = await oldState.guild.channels.fetch(oldState.channelId).catch(() => null);
            if (!channel) return;

            if (channel.members.size === 0) {
                const channelName = channel.name;
                const ownerId = tempChannelsData[guildId][channel.id].owner;
                const owner = await oldState.guild.members.fetch(ownerId).catch(() => null);
                const ownerName = owner ? owner.displayName : 'Unknown';

                try {
                    await channel.delete().catch(err => {
                        const code = err?.rawError?.code || err?.code;
                        if (code !== 10003) throw err; // ignore Unknown Channel
                    });
                    delete tempChannelsData[guildId][channel.id];
                    fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4));
                    removeChannelData(channel.id);

                    await logChannelDeleted(oldState.guild, channelName, ownerName);
                } catch (err) {
                    console.error('[VOICE STATE UPDATE] Failed to delete channel:', err);
                }
            }
        } catch (e) {
            console.error('[VOICE STATE UPDATE] Cleanup check failed:', e);
        }
    }
};