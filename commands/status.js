const { EmbedBuilder } = require('discord.js');
const fs = require('fs');

module.exports = {
    data: {
        name: 'status',
    },
    async execute(message, args) {
        // Read config file directly
        const fs = require('fs');
        const configPath = './config.json';
        
        let config = { guilds: {} };
        if (fs.existsSync(configPath)) {
            try {
                const configData = fs.readFileSync(configPath, 'utf8');
                config = JSON.parse(configData);
            } catch (err) {
                console.error('Error reading config.json:', err);
            }
        }
        
        const guildId = message.guild.id;
        const guildConfig = config.guilds?.[guildId];
        
        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('🔍 System Status Check')
            .setTimestamp();

        // Check if guild is configured
        if (!guildConfig) {
            embed.setColor('#ff0000')
                .addFields(
                    { name: '❌ Guild Configuration', value: 'This server is not configured for temp channels', inline: false },
                    { name: '💡 Solution', value: `Use \`${config.prefix} set-temp-channel <channel_id>\` to configure`, inline: false }
                );
            return message.reply({ embeds: [embed] });
        }

        // Check main channel
        const mainChannelId = guildConfig.mainChannelId;
        const mainChannel = message.guild.channels.cache.get(mainChannelId);
        
        if (!mainChannel) {
            embed.setColor('#ff0000')
                .addFields(
                    { name: '❌ Main Channel', value: `Channel ID ${mainChannelId} not found`, inline: false },
                    { name: '💡 Solution', value: `Use \`${config.prefix} set-temp-channel <channel_id>\` to set a valid channel`, inline: false }
                );
            return message.reply({ embeds: [embed] });
        }

        // Check bot permissions
        const botMember = message.guild.members.cache.get(message.client.user.id);
        const requiredPermissions = [
            'ManageChannels',
            'MoveMembers',
            'ViewChannel',
            'SendMessages'
        ];
        
        const missingPermissions = requiredPermissions.filter(perm => 
            !botMember.permissions.has(perm)
        );

        if (missingPermissions.length > 0) {
            embed.setColor('#ff0000')
                .addFields(
                    { name: '❌ Bot Permissions', value: `Missing: ${missingPermissions.join(', ')}`, inline: false },
                    { name: '💡 Solution', value: 'Give the bot administrator permissions or the required permissions', inline: false }
                );
            return message.reply({ embeds: [embed] });
        }

        // Check temp channels data
        const tempChannelsPath = './tempChannels.json';
        let tempChannelsData = {};
        if (fs.existsSync(tempChannelsPath)) {
            try {
                tempChannelsData = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
            } catch (err) {
                console.error('Error reading tempChannels.json:', err);
            }
        }

        const guildTempChannels = tempChannelsData[guildId] || {};
        const activeTempChannels = Object.keys(guildTempChannels).length;

        embed.addFields(
            { name: '✅ Guild Configuration', value: 'Server is properly configured', inline: true },
            { name: '✅ Main Channel', value: `${mainChannel.name} (${mainChannelId})`, inline: true },
            { name: '✅ Bot Permissions', value: 'All required permissions granted', inline: true },
            { name: '📊 Active Temp Channels', value: `${activeTempChannels} channels`, inline: true }
        );

        // List active temp channels
        if (activeTempChannels > 0) {
            const channelList = Object.entries(guildTempChannels).map(([channelId, data]) => {
                const channel = message.guild.channels.cache.get(channelId);
                const owner = message.guild.members.cache.get(data.owner);
                return `• ${channel ? channel.name : 'Unknown'} (Owner: ${owner ? owner.displayName : 'Unknown'})`;
            }).join('\n');
            
            embed.addFields({ name: '📋 Active Channels', value: channelList, inline: false });
        }

        message.reply({ embeds: [embed] });
    },
};
