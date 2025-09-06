const fs = require('fs');
const { EmbedBuilder, PermissionsBitField, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { logChannelModified } = require('../utils/logger');

module.exports = {
    data: { name: 'claim' },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const voiceChannel = message.member.voice.channel;

        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a voice channel to claim ownership!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Load temp channels data
        const tempChannelsPath = './tempChannels.json';
        let tempChannelsData;
        try {
            tempChannelsData = JSON.parse(fs.readFileSync(tempChannelsPath, 'utf8'));
        } catch (error) {
            console.error('Failed to read tempChannels.json:', error);
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ An internal error occurred while trying to read channel data.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channelData = tempChannelsData[guildId]?.[voiceChannel.id];
        if (!channelData) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if the user is already the owner
        if (channelData.owner === userId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You are already the owner of this channel!')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Check if current owner is in the voice channel
        const currentOwnerMember = voiceChannel.members.get(channelData.owner);
        if (currentOwnerMember) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ The current owner is still in the channel. You cannot claim ownership while they are present.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Fetch old owner from server (optional)
        let ownerMember = null;
        try {
            ownerMember = await message.guild.members.fetch(channelData.owner);
        } catch {
            ownerMember = null; // Member left server
        }

        const oldOwnerName = ownerMember ? ownerMember.displayName : 'Unknown User';
        const oldOwnerId = channelData.owner;

        // Update ownership
        channelData.owner = userId;
        fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4), 'utf8');

        // Update permissions in background
        if (oldOwnerId) {
            voiceChannel.permissionOverwrites.delete(oldOwnerId).catch(console.error);
        }
        voiceChannel.permissionOverwrites.edit(userId, {
            Connect: true,
            Stream: true,
            UseEmbeddedActivities: true,
            UseSoundboard: true,
            ManageChannels: true
        }).catch(console.error);

        // Create control panel embed
        function createControlPanelEmbed(user) {
            return new EmbedBuilder()
                .setColor('#7800C7')
                .setTitle(`Welcome to ${user.displayName}'s Room!`)
                .setDescription(`• If you want support, contact the developer <@1108845317132124321>.\n\nEnjoy managing your voice channel!`)
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'Channel Owner', value: user.displayName, inline: true },
                    { name: 'Commands', value: '.v help', inline: true }
                )
                .setTimestamp()
                .setFooter({ text: `Created for ${user.displayName}` });
        }

        // Create control buttons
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

        // Delete old control panel messages
        try {
            const messages = await voiceChannel.messages.fetch({ limit: 10 });
            const botMessages = messages.filter(msg => msg.author.id === client.user.id && msg.embeds.length > 0);
            if (botMessages.size > 0) {
                await voiceChannel.bulkDelete(botMessages).catch(() => {});
            }
        } catch (error) {
            console.log('Could not delete old messages:', error);
        }

        // Send new control panel
        const controlPanel = createControlPanelEmbed(message.member);
        const buttons = createControlButtons();
        await voiceChannel.send({ content: `${message.member}`, embeds: [controlPanel], components: buttons });

        // Log ownership claim
        await logChannelModified(message.guild, voiceChannel, 'Ownership Claimed', message.member, `Ownership claimed from ${oldOwnerName} to ${message.member.displayName}`);

        // Success message
        const embedSuccess = new EmbedBuilder()
            .setColor('#00ff00')
            .setDescription(`✅ Successfully claimed ownership!\n\nYou are now the owner of **${voiceChannel.name}**.\nPrevious owner: ${oldOwnerName}`)
            .setTimestamp();
        return message.reply({ embeds: [embedSuccess] });
    },
};
