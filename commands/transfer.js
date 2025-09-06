const fs = require('fs');
const { EmbedBuilder } = require('discord.js');
const { logChannelModified } = require('../utils/logger');

module.exports = {
    data: { name: 'transfer' },
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;
        const voiceChannel = message.member.voice.channel;

        if (!voiceChannel) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must be in a voice channel to transfer ownership!')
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
                .setDescription('➜ An internal error occurred while trying to read channel data.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        const channelData = tempChannelsData[guildId]?.[channel.id];
        if (!channelData) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ This is not a temporary channel, or it is not managed by the bot.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        if (channelData.owner !== userId) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You are not the owner of this temporary channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Get target user either by mention or by ID
        let targetMember;
        if (args[0]) {
            targetMember = message.mentions.members.first() || await message.guild.members.fetch(args[0]).catch(() => null);
        }

        if (!targetMember) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ You must mention a user or provide their ID to transfer ownership to.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        if (targetMember.voice.channel?.id !== channel.id) {
            const embed = new EmbedBuilder()
                .setColor('#ff0000')
                .setDescription('➜ The user must be in the same voice channel.')
                .setTimestamp();
            return message.reply({ embeds: [embed] });
        }

        // Update owner in data
        channelData.owner = targetMember.id;
        fs.writeFileSync(tempChannelsPath, JSON.stringify(tempChannelsData, null, 4), 'utf8');

        // Update permissions
        await channel.permissionOverwrites.edit(userId, { Connect: false }); // old owner loses access
        await channel.permissionOverwrites.edit(targetMember.id, { Connect: true }); // new owner gets access

        // Re-send the control panel message with new owner
        const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
        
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

        // Send new control panel message with new owner
        const controlPanel = createControlPanelEmbed(targetMember);
        const buttons = createControlButtons();
        await channel.send({ content: `${targetMember}`, embeds: [controlPanel], components: buttons });

        // Log ownership transfer
        await logChannelModified(message.guild, channel, 'Ownership Transferred', message.member, `Ownership transferred from ${message.member.displayName} to ${targetMember.displayName}`);

        // Confirmation messages
        const embedSuccess = new EmbedBuilder()
            .setColor('#b500ba')
            .setDescription(`➜ Ownership of the channel has been transferred to <@${targetMember.id}>.`)
            .setTimestamp();
        await message.reply({ embeds: [embedSuccess] });

        const embedDM = new EmbedBuilder()
            .setColor('#b500ba')
            .setDescription(`➜ You are now the owner of the voice channel: **${channel.name}**.`)
            .setTimestamp();
        await targetMember.send({ embeds: [embedDM] });
    },
};
