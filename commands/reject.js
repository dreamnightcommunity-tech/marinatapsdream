const { PermissionsBitField, ChannelType, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const { logMemberAction } = require('../utils/logger');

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
        name: 'reject',
    },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const voiceChannel = message.member.voice.channel;
        
        // Check if the user wants to set a rejection channel
        if (args[0]?.toLowerCase() === 'set-channel') {
            if (!message.member.permissions.has('ADMINISTRATOR')) {
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ You need administrator permissions to set the rejection channel.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }
            
            const channelMention = args[1];
            if (!channelMention) {
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ Please mention a voice channel or provide its ID.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }
            
            // Extract channel ID from mention or use as is
            const channelId = channelMention.replace(/[<#>]/g, '');
            const targetChannel = await message.guild.channels.fetch(channelId).catch(() => null);
            
            if (!targetChannel || targetChannel.type !== ChannelType.GuildVoice) {
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ Please provide a valid voice channel.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }
            
            // Update config
            const config = readConfig();
            if (!config.guilds[guildId]) {
                config.guilds[guildId] = {};
            }
            
            config.guilds[guildId].rejectionChannelId = targetChannel.id;
            
            if (saveConfig(config)) {
                const embed = new EmbedBuilder()
                    .setColor('#00ff00')
                    .setDescription(`➜ Rejection channel set to: ${targetChannel.toString()}`)
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            } else {
                const embed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setDescription('➜ Failed to update configuration.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }
        }

        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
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
                .setColor("#ff0000")
                .setDescription('➜ An internal error occurred.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        if (!tempChannelsData[guildId]?.[channel.id]) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ This is not a temporary channel or it is not managed by the bot.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channelData = tempChannelsData[guildId][channel.id];
        const isOwner = userId === channelData.owner;
        const isCoOwner = channelData.coOwners?.includes(userId);
        
        if (!isOwner && !isCoOwner) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Only the channel owner or co-owners can use this command.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        if (!args.length && !message.mentions.members.size) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ Please mention at least one member or provide their IDs.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Process mentions and user IDs
        const targetMembers = new Set();
        
        // Process mentions first
        for (const member of message.mentions.members.values()) {
            if (member.id === channelData.owner && !isOwner) {
                const embed = new EmbedBuilder()
                    .setColor("#ff0000")
                    .setDescription('➜ You cannot reject the main owner of the channel.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }
            targetMembers.add(member);
        }

        // Process any additional user IDs
        for (const arg of args) {
            if (!/<@!?\d+>/.test(arg)) {
                const member = await message.guild.members.fetch(arg).catch(() => null);
                if (member && !(member.id === channelData.owner && !isOwner)) {
                    targetMembers.add(member);
                }
            }
        }

        if (targetMembers.size === 0) {
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ No valid members found to reject.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        try {
            // Read config file
            const config = readConfig();
            
            // First try to use the rejection channel, fall back to main channel if not set
            let targetChannelId = config.guilds[guildId]?.rejectionChannelId || 
                                 config.guilds[guildId]?.mainChannelId;
            
            if (!targetChannelId) {
                const embed = new EmbedBuilder()
                    .setColor("#ff0000")
                    .setDescription('➜ No target channel is configured for this server.\n' +
                                 'Use `.v reject set-channel #channel` to set a rejection channel.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }

            const targetChannel = await message.guild.channels.fetch(targetChannelId).catch(() => null);
            if (!targetChannel || targetChannel.type !== ChannelType.GuildVoice) {
                const embed = new EmbedBuilder()
                    .setColor("#ff0000")
                    .setDescription('➜ Configured rejection channel is invalid or not a voice channel.\n' +
                                 'Use `.v reject set-channel #channel` to update it.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }

            let movedCount = 0;
            for (const member of targetMembers) {
                if (member.voice.channel?.id !== channel.id) continue;

                await channel.permissionOverwrites.edit(member.id, { Connect: false });
                await member.voice.setChannel(targetChannel);
                
                // Log member rejection
                await logMemberAction(message.guild, channel, 'Rejected', member, message.member);
                
                movedCount++;
            }

            if (movedCount === 0) {
                const embed = new EmbedBuilder()
                    .setColor("#ff0000")
                    .setDescription('➜ No mentioned members are currently in your channel.')
                    .setTimestamp();
                return message.reply({ embeds: [embed] });
            }

            const embed = new EmbedBuilder()
                .setColor("#b500ba")
                .setDescription(`➜ Successfully rejected **${movedCount}** member(s) from your channel.`)
                .setTimestamp();
            return message.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error rejecting members:', error);
            const embed = new EmbedBuilder()
                .setColor("#ff0000")
                .setDescription('➜ An error occurred while performing this action.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }
    },
};
